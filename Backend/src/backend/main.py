from fastapi import FastAPI, Depends, HTTPException, Query
from sqlalchemy import text, select, or_, func
from .database import engine
from sqlalchemy.orm import Session
import secrets
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import IntegrityError
from fastapi.security import OAuth2PasswordRequestForm
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo
import os

from .database import get_db
from .models import Customer, Account, Transaction, User, AuditLog
from .schemas import CustomerCreate, CustomerRead, AccountCreate, AccountRead, DepositCreate, WithdrawalCreate, TransactionRead, TransferCreate, CustomerUpdate, AccountUpdate, Token, StaffUserCreate, StaffUserRead, StaffUserRoleUpdate, PasswordChange, AuditLogPageRead, TransactionReversalCreate
from .security import create_access_token, verify_password, get_current_user, require_admin, hash_password

INDIA_TIMEZONE = ZoneInfo("Asia/Kolkata")

app = FastAPI(title="Banking System App")

frontend_origin = os.getenv("FRONTEND_ORIGIN")

allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

if frontend_origin:
    allowed_origins.append(frontend_origin.rstrip("/"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post(
    "/transactions/{transaction_id}/reverse",
    response_model=TransactionRead,
    status_code=201,
)
def reverse_transaction(
    transaction_id: int,
    reversal_data: TransactionReversalCreate,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    original = db.scalar(
        select(Transaction)
        .where(Transaction.id == transaction_id)
        .with_for_update()
    )

    if original is None:
        raise HTTPException(status_code=404, detail="Transaction not found")

    if original.reversal_of_transaction_id is not None:
        raise HTTPException(
            status_code=409,
            detail="A reversal transaction cannot itself be reversed",
        )

    existing_reversal = db.scalar(
        select(Transaction.id)
        .where(Transaction.reversal_of_transaction_id == original.id)
        .limit(1)
    )
    if existing_reversal is not None:
        raise HTTPException(
            status_code=409,
            detail="This transaction has already been reversed",
        )

    # Set the reverse movement: money leaves the original recipient
    # and goes back to the original sender.
    if original.transaction_type == "deposit":
        reverse_from_id = original.to_account_id
        reverse_to_id = None
    elif original.transaction_type == "withdrawal":
        reverse_from_id = None
        reverse_to_id = original.from_account_id
    elif original.transaction_type == "transfer":
        reverse_from_id = original.to_account_id
        reverse_to_id = original.from_account_id
    else:
        raise HTTPException(
            status_code=409,
            detail="This transaction type cannot be reversed",
        )

    affected_account_ids = {
        account_id
        for account_id in (original.from_account_id, original.to_account_id)
        if account_id is not None
    }

    accounts = db.scalars(
        select(Account)
        .where(Account.id.in_(affected_account_ids))
        .order_by(Account.id)
        .with_for_update()
    ).all()
    accounts_by_id = {account.id: account for account in accounts}

    if len(accounts_by_id) != len(affected_account_ids):
        raise HTTPException(
            status_code=409,
            detail="Could not find all accounts for this transaction",
        )

    if any(not account.is_active for account in accounts):
        raise HTTPException(
            status_code=409,
            detail="Cannot reverse a transaction involving a closed account",
        )

    if (
        reverse_from_id is not None
        and accounts_by_id[reverse_from_id].balance < original.amount
    ):
        raise HTTPException(
            status_code=409,
            detail="The account receiving the original funds no longer has enough balance",
        )

    if reverse_from_id is not None:
        accounts_by_id[reverse_from_id].balance -= original.amount

    if reverse_to_id is not None:
        accounts_by_id[reverse_to_id].balance += original.amount

    reversal = Transaction(
        transaction_type="reversal",
        amount=original.amount,
        from_account_id=reverse_from_id,
        to_account_id=reverse_to_id,
        created_by_user_id=current_admin.id,
        reversal_of_transaction_id=original.id,
    )
    db.add(reversal)

    try:
        db.flush()

        db.add(
            AuditLog(
                actor_user_id=current_admin.id,
                action="transaction.reversed",
                target_type="transaction",
                target_id=original.id,
                details={
                    "reversal_transaction_id": reversal.id,
                    "reason": reversal_data.reason.strip(),
                },
            )
        )

        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This transaction may already have been reversed",
        ) from exc

    db.refresh(reversal)
    return reversal

@app.get(
    "/audit-logs",
    response_model=AuditLogPageRead,
    dependencies=[Depends(require_admin)],
)
def list_audit_logs(
    db: Session = Depends(get_db),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=100),
):
    total = db.scalar(select(func.count(AuditLog.id))) or 0

    statement = (
        select(AuditLog)
        .order_by(AuditLog.created_at.desc())
        .offset(offset)
        .limit(limit)
    )
    items = db.scalars(statement).all()

    return {"items": items, "total": total}

@app.patch("/users/me/password")
def change_my_password(password_data: PasswordChange, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not verify_password(password_data.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400,detail="Current password is incorrect")

    current_user.hashed_password = hash_password(password_data.new_password)
    current_user.token_version += 1

    db.add(
    AuditLog(
        actor_user_id=current_user.id,
        action="staff.password_changed",
        target_type="user",
        target_id=current_user.id,
        )
    )

    db.commit()

    new_access_token = create_access_token({
        "sub": current_user.username,
        "ver": current_user.token_version
    })

    return {
        "message": "Password updated",
        "access_token": new_access_token,
        "token_type": "bearer"
            }

    

@app.patch("/users/{user_id}/role", response_model=StaffUserRead)
def update_staff_role(
    user_id: int,
    role_data: StaffUserRoleUpdate,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    staff_user = db.get(User, user_id)

    if staff_user is None:
        raise HTTPException(status_code=404, detail="Staff user not found")

    if staff_user.role == role_data.role:
        return staff_user

    if staff_user.id == current_admin.id and role_data.role != "admin":
        raise HTTPException(
            status_code=400,
            detail="You cannot remove your own admin role",
        )

    if (
        staff_user.is_active
        and staff_user.role == "admin"
        and role_data.role != "admin"
    ):
        active_admin_count = db.scalar(
            select(func.count(User.id)).where(
                User.role == "admin",
                User.is_active.is_(True),
            )
        )

        if active_admin_count <= 1:
            raise HTTPException(
                status_code=409,
                detail="Cannot demote the last active admin",
            )

    old_role = staff_user.role
    staff_user.role = role_data.role

    db.add(
        AuditLog(
            actor_user_id=current_admin.id,
            action="staff.role_changed",
            target_type="user",
            target_id=staff_user.id,
            details={
                "old_role": old_role,
                "new_role": role_data.role,
            },
        )
    )

    db.commit()
    db.refresh(staff_user)
    return staff_user

@app.patch("/users/{user_id}/activate", response_model=StaffUserRead)
def activate_staff_user(
    user_id: int,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    staff_user = db.get(User, user_id)

    if staff_user is None:
        raise HTTPException(status_code=404, detail="Staff user not found")

    if staff_user.is_active:
        return staff_user

    staff_user.is_active = True

    db.add(
        AuditLog(
            actor_user_id=current_admin.id,
            action="staff.activated",
            target_type="user",
            target_id=staff_user.id,
            details={
                "old_is_active": False,
                "new_is_active": True,
            },
        )
    )

    db.commit()
    db.refresh(staff_user)
    return staff_user


@app.patch("/users/{user_id}/deactivate", response_model=StaffUserRead)
def deactivate_staff_user(
    user_id: int,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    staff_user = db.get(User, user_id)

    if staff_user is None:
        raise HTTPException(status_code=404, detail="Staff user not found")

    if not staff_user.is_active:
        return staff_user

    if staff_user.id == current_admin.id:
        raise HTTPException(
            status_code=400,
            detail="You cannot deactivate your own account",
        )

    if staff_user.role == "admin":
        active_admin_count = db.scalar(
            select(func.count(User.id)).where(
                User.role == "admin",
                User.is_active.is_(True),
            )
        )

        if active_admin_count <= 1:
            raise HTTPException(
                status_code=409,
                detail="Cannot deactivate the last active admin",
            )

    staff_user.is_active = False

    db.add(
        AuditLog(
            actor_user_id=current_admin.id,
            action="staff.deactivated",
            target_type="user",
            target_id=staff_user.id,
            details={
                "old_is_active": True,
                "new_is_active": False,
            },
        )
    )

    db.commit()
    db.refresh(staff_user)
    return staff_user

@app.post("/users", response_model=StaffUserRead, status_code=201)
def create_staff_user(
    user_data: StaffUserCreate,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    staff_user = User(
        username=user_data.username,
        hashed_password=hash_password(user_data.password),
        role=user_data.role,
        is_active=True
    )

    db.add(staff_user)

    try:
        # Assign the new user an ID before creating the audit entry.
        db.flush()

        db.add(
            AuditLog(
                actor_user_id=current_admin.id,
                action="staff.created",
                target_type="user",
                target_id=staff_user.id,
                details={
                    "username": staff_user.username,
                    "role": staff_user.role,
                },
            )
        )

        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A staff user with this username already exists",
        ) from exc

    db.refresh(staff_user)
    return staff_user

@app.get(
    "/users",
    response_model=list[StaffUserRead],
    dependencies=[Depends(require_admin)],
)
def list_staff_users(db: Session = Depends(get_db)):
    return db.scalars(select(User).order_by(User.username)).all()

@app.post("/token", response_model=Token)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    user = db.scalar(
        select(User).where(User.username == form_data.username)
    )

    if user is None or not verify_password(
        form_data.password,
        user.hashed_password
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"}
        )

    if not user.is_active:
        raise HTTPException(status_code=403, detail="User is inactive")

    access_token = create_access_token({"sub": user.username, "ver": user.token_version})

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }

@app.get("/")
def read_root():
    return {"message":"Banking API is running"}

@app.get("/db_check")
def check_database():
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return {"database": "connected"}

@app.post("/customers", response_model=CustomerRead, status_code=201)
def create_customer(
    customer_data: CustomerCreate,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    customer = Customer(**customer_data.model_dump())
    db.add(customer)

    try:
        # Assign the customer ID before creating the audit entry.
        db.flush()

        db.add(
            AuditLog(
                actor_user_id=current_admin.id,
                action="customer.created",
                target_type="customer",
                target_id=customer.id,
            )
        )

        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A customer with this email already exists",
        ) from exc

    db.refresh(customer)
    return customer

@app.get("/customers/{customer_id}", response_model=CustomerRead, dependencies=[Depends(require_admin)])
def get_customer(customer_id: int, db: Session = Depends(get_db)):
    customer = db.get(Customer,customer_id)

    if customer is None:
        raise HTTPException(status_code=404, detail="Customer not found")

    return customer

@app.delete("/customers/{customer_id}")
def delete_customer(
    customer_id: int,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    customer = db.get(Customer, customer_id)

    if customer is None:
        raise HTTPException(status_code=404, detail="Customer not found")

    account = db.scalar(
        select(Account.id)
        .where(Account.customer_id == customer_id)
        .limit(1)
    )

    if account is not None:
        raise HTTPException(
            status_code=409,
            detail="Cannot delete a customer who still has an account",
        )

    db.add(
        AuditLog(
            actor_user_id=current_admin.id,
            action="customer.deleted",
            target_type="customer",
            target_id=customer.id,
        )
    )

    db.delete(customer)
    db.commit()

    return {"message": "Customer deleted"}

@app.get("/customers", response_model=list[CustomerRead], dependencies=[Depends(require_admin)])
def list_customers(db: Session = Depends(get_db)):
    customers = db.scalars(select(Customer)).all()

    return customers

@app.post("/accounts", response_model=AccountRead, status_code=201)
def create_account(
    account_data: AccountCreate,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    customer = db.get(Customer, account_data.customer_id)

    if customer is None:
        raise HTTPException(status_code=404, detail="Customer not found")

    account = Account(
        account_number=f"{secrets.randbelow(10**16):016d}",
        account_type=account_data.account_type,
        customer_id=customer.id,
    )
    db.add(account)

    try:
        # Assign the account ID before creating its audit entry.
        db.flush()

        db.add(
            AuditLog(
                actor_user_id=current_admin.id,
                action="account.created",
                target_type="account",
                target_id=account.id,
                details={
                    "account_type": account.account_type,
                    "customer_id": customer.id,
                },
            )
        )

        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Could not create the account because of a database conflict",
        ) from exc

    db.refresh(account)
    return account

@app.get("/accounts", response_model= list[AccountRead])
def list_accounts(
        db: Session = Depends(get_db),
        current_user: User = Depends(get_current_user)
    ):
    accounts = db.scalars(select(Account)).all()

    return accounts

@app.get("/accounts/{account_id}", response_model=AccountRead, dependencies=[Depends(get_current_user)])
def get_account(account_id: int, db: Session = Depends(get_db)):
    account = db.get(Account, account_id)

    if account is None:
        raise HTTPException(status_code=404, detail="Account not found")

    return account

@app.put("/accounts/{account_id}", response_model=AccountRead)
def update_account(
    account_id: int,
    account_data: AccountUpdate,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    account = db.get(Account, account_id)

    if account is None:
        raise HTTPException(status_code=404, detail="Account not found")

    if account.account_type == account_data.account_type:
        return account

    old_account_type = account.account_type
    account.account_type = account_data.account_type

    db.add(
        AuditLog(
            actor_user_id=current_admin.id,
            action="account.type_changed",
            target_type="account",
            target_id=account.id,
            details={
                "old_account_type": old_account_type,
                "new_account_type": account_data.account_type,
            },
        )
    )

    db.commit()
    db.refresh(account)
    return account

@app.delete("/accounts/{account_id}")
def delete_account(
    account_id: int,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    account = db.get(Account, account_id)

    if account is None:
        raise HTTPException(status_code=404, detail="Account not found")

    if account.balance != 0:
        raise HTTPException(
            status_code=409,
            detail="Cannot delete an account with a non-zero balance",
        )

    transaction = db.scalar(
        select(Transaction.id)
        .where(
            or_(
                Transaction.from_account_id == account_id,
                Transaction.to_account_id == account_id,
            )
        )
        .limit(1)
    )

    if transaction is not None:
        raise HTTPException(
            status_code=409,
            detail="Cannot delete an account with transaction history",
        )

    db.add(
        AuditLog(
            actor_user_id=current_admin.id,
            action="account.deleted",
            target_type="account",
            target_id=account.id,
            details={
                "account_type": account.account_type,
                "customer_id": account.customer_id,
                "was_active": account.is_active,
            },
        )
    )

    db.delete(account)
    db.commit()

    return {"message": "Account deleted"}

@app.post("/accounts/{account_id}/deposit", response_model=TransactionRead, status_code=201)
def deposit_to_account(account_id: int,deposit_data: DepositCreate,db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    account = db.scalar(select(Account).where(Account.id == account_id).with_for_update())
    if account is None:
        raise HTTPException(status_code=404, detail="Account not found")

    if not account.is_active:
        raise HTTPException(status_code=409, detail="Account is closed")

    account.balance += deposit_data.amount

    transaction = Transaction(
        transaction_type="deposit",
        amount = deposit_data.amount,
        to_account_id= account.id,
        created_by_user_id= current_user.id
    )

    db.add(transaction)
    db.commit()
    db.refresh(transaction)

    return transaction

@app.post("/accounts/{account_id}/withdrawal", response_model=TransactionRead, status_code=201)
def withdraw_from_account(account_id: int, withdrawal_data: WithdrawalCreate, db : Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    account = db.scalar(select(Account).where(account_id == Account.id).with_for_update())
    if account is None:
        raise HTTPException(status_code=404, detail="Account not found")

    if not account.is_active:
        raise HTTPException(status_code=409, detail="Account is closed")

    if account.balance < withdrawal_data.amount:
        raise HTTPException(status_code=400, detail="Insufficient funds")

    account.balance -= withdrawal_data.amount

    transaction = Transaction(
        transaction_type = "withdrawal",
        amount = withdrawal_data.amount,
        from_account_id = account.id,
        created_by_user_id = current_user.id
    )

    db.add(transaction)
    db.commit()
    db.refresh(transaction)

    return transaction

@app.get(
    "/accounts/{account_id}/transactions",
    response_model=list[TransactionRead],
    dependencies=[Depends(get_current_user)],
)
def list_account_transactions(
    account_id: int,
    start_date: date | None = None,
    end_date: date | None = None,
    db: Session = Depends(get_db),
):
    account = db.get(Account, account_id)

    if account is None:
        raise HTTPException(status_code=404, detail="Account not found")

    if start_date and end_date and start_date > end_date:
        raise HTTPException(
            status_code=400,
            detail="start_date cannot be after end_date",
        )

    statement = (
        select(Transaction)
        .where(
            or_(
                Transaction.from_account_id == account_id,
                Transaction.to_account_id == account_id,
            )
        )
        .order_by(Transaction.created_at.desc())
    )

    if start_date:
        start_at = datetime.combine(
            start_date,
            time.min,
            tzinfo=INDIA_TIMEZONE,
        )
        statement = statement.where(Transaction.created_at >= start_at)

    if end_date:
        end_exclusive = datetime.combine(
            end_date + timedelta(days=1),
            time.min,
            tzinfo=INDIA_TIMEZONE,
        )
        statement = statement.where(Transaction.created_at < end_exclusive)

    return db.scalars(statement).all()

@app.post("/accounts/{account_id}/transfer", response_model=TransactionRead, status_code=201)
def transfer_to_account(account_id:int,transfer_data: TransferCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    receiver_id = transfer_data.to_account_id

    if account_id == receiver_id:
        raise HTTPException(
            status_code=400,
            detail="Cannot transfer to the same account"
        )

    accounts = db.scalars(
        select(Account)
        .where(Account.id.in_([account_id,receiver_id]))
        .order_by(Account.id)
        .with_for_update()
    ).all()

    accounts_by_id = {account.id: account for account in accounts}

    sender = accounts_by_id.get(account_id)
    receiver = accounts_by_id.get(receiver_id)
    
    if sender is None:
        raise HTTPException(status_code=404, detail="Sender Account not found")

    if receiver is None:
        raise HTTPException(status_code=404, detail="Receiver Account not found")

    if not sender.is_active or not receiver.is_active:
        raise HTTPException(
        status_code=409,
        detail="Cannot transfer to or from a closed account",
        )

    if sender.balance < transfer_data.amount:
        raise HTTPException(status_code=400, detail="Insufficient funds")

    sender.balance -= transfer_data.amount
    receiver.balance += transfer_data.amount

    transaction = Transaction(
        transaction_type = "transfer",
        amount = transfer_data.amount,
        from_account_id = sender.id,
        to_account_id = receiver.id,
        created_by_user_id = current_user.id
    )

    db.add(transaction)
    db.commit()
    db.refresh(transaction)

    return transaction

@app.post("/accounts/{account_id}/close", response_model=AccountRead)
def close_account(
    account_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin),
):
    account = db.scalar(
        select(Account)
        .where(Account.id == account_id)
        .with_for_update()
    )

    if account is None:
        raise HTTPException(status_code=404, detail="Account not found")

    if not account.is_active:
        raise HTTPException(status_code=409, detail="Account is already closed")

    if account.balance != 0:
        raise HTTPException(
            status_code=409,
            detail="The account balance must be zero before closing",
        )

    account.is_active = False

    audit_entry = AuditLog(
        actor_user_id=current_admin.id,
        action="account.closed",
        target_type="account",
        target_id=account.id,
    )
    db.add(audit_entry)

    db.commit()
    db.refresh(account)

    return account

@app.put("/customers/{customer_id}", response_model=CustomerRead)
def update_customer(
    customer_id: int,
    customer_data: CustomerUpdate,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    customer = db.get(Customer, customer_id)

    if customer is None:
        raise HTTPException(status_code=404, detail="Customer not found")

    changed_fields = []

    if customer.full_name != customer_data.full_name:
        changed_fields.append("full_name")

    if customer.email != customer_data.email:
        changed_fields.append("email")

    if customer.phone_number != customer_data.phone_number:
        changed_fields.append("phone_number")

    if not changed_fields:
        return customer

    customer.full_name = customer_data.full_name
    customer.email = customer_data.email
    customer.phone_number = customer_data.phone_number

    db.add(
        AuditLog(
            actor_user_id=current_admin.id,
            action="customer.updated",
            target_type="customer",
            target_id=customer.id,
            details={"changed_fields": changed_fields},
        )
    )

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A customer with this email already exists",
        ) from exc

    db.refresh(customer)
    return customer

@app.get("/transactions/{transaction_id}", response_model=TransactionRead, dependencies=[Depends(get_current_user)])
def get_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
):
    transaction = db.get(Transaction, transaction_id)

    if transaction is None:
        raise HTTPException(status_code=404, detail="Transaction not found")

    return transaction

@app.get("/users/me")
def read_current_user(current_user: User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "username": current_user.username,
        "role": current_user.role
    }

