from pydantic import BaseModel, EmailStr, Field, model_validator
from typing import Literal
from decimal import Decimal
from pydantic import ConfigDict
from datetime import datetime

class CustomerCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    phone_number: str | None = None

class CustomerUpdate(CustomerCreate):
    pass

class AccountCreate(BaseModel):
    account_type: Literal["savings", "current"]
    customer_id: int = Field(gt=0)

class AccountUpdate(BaseModel):
    account_type: Literal["savings", "current"]

class TranscationCreate(BaseModel):
    transaction_type: Literal["deposit", "withdrawal", "transfer"]
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    from_account_id: int | None = None
    to_account_id: int | None = None

    @model_validator(mode="after")
    def check_accounts(self):
        if self.transaction_type == "deposit":
            valid = self.from_account_id is None and self.to_account_id is not None
        elif self.transaction_type == "withdrawal":
            valid = self.to_account_id is None and self.from_account_id is not None
        else:
            valid = (
                self.from_account_id is not None
                and self.to_account_id is not None
                and self.from_account_id != self.to_account_id
            )


        if not valid:
            raise ValueError("Account IDs do not match the transaction type")

        return self

class CustomerRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: EmailStr
    phone_number : str | None = None

class AccountRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    account_number: str
    account_type: str
    balance: Decimal
    customer_id: int
    is_active: bool

class TransactionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    transaction_type: str
    amount: Decimal
    created_at: datetime
    from_account_id: int | None
    to_account_id: int | None
    created_by_user_id: int | None
    created_by: TransactionActorRead | None = None
    reversal_of_transaction_id: int | None = None

class DepositCreate(BaseModel):
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)

class WithdrawalCreate(BaseModel):
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)

class TransferCreate(BaseModel):
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    to_account_id: int = Field(gt=0)

class Token(BaseModel):
    access_token: str
    token_type: str

class StaffUserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=8)
    role: Literal["admin", "teller"] = "teller"

class StaffUserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    role: Literal["admin", "teller"]
    is_active: bool

class StaffUserRoleUpdate(BaseModel):
    role: Literal["admin", "teller"]

class PasswordChange(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8)

class TransactionActorRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str

class AuditLogRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    actor_user_id: int
    action: str
    target_type: str
    target_id: int
    created_at: datetime
    details: dict | None = None
    actor: AuditActorRead

class AuditActorRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str

class AuditLogPageRead(BaseModel):
    items: list[AuditLogRead]
    total: int

class TransactionReversalCreate(BaseModel):
    reason: str = Field(min_length=5, max_length=250)