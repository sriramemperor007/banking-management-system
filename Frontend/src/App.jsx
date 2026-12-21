import { useEffect, useState } from "react";
import { Link, NavLink, Route, Routes, useNavigate, Navigate, Outlet, useLocation } from "react-router";
import { getAccounts, closeAccount, deleteAccount, getCurrentUser } from "./api";
import CustomerForm from "./CustomerForm";
import AccountForm from "./AccountForm";
import DepositForm from "./DepositForm";
import WithdrawalForm from "./WithdrawalForm";
import TransferForm from "./TransferForm";
import TransactionHistory from "./TransactionHistory";
import AccountUpdateForm from "./AccountUpdateForm";
import CustomersPage from "./CustomersPage";
import CustomerUpdateForm from "./CustomerUpdateForm";
import LoginPage from "./LoginPage";
import StaffUserForm from "./StaffUserForm";
import StaffUserList from "./StaffUserList";
import PasswordChangeForm from "./PasswordChangeForm";
import AuditLogPage from "./AuditLogPage";
import TransactionHistoryPage from "./TransactionHistoryPage";
import "./App.css";

function RequireAuth({ accessToken }) {
  return accessToken
    ? <Outlet />
    : <Navigate to="/login" replace />
}

function RequireAdmin({ currentUser }) {
  if (!currentUser) {
    return <p>Loading permissions...</p>;
  }

  return currentUser.role === "admin"
    ? <Outlet />
    : <Navigate to="/" replace />;
}

function App() {
  const [accountsRefresh, setAccountsRefresh] = useState(0);
  const [accounts, setAccounts] = useState([]);
  const [transactionsRefresh, setTransactionsRefresh] = useState(0);
  const [customerRefresh, setCustomerRefresh] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [accessToken, setAccessToken] = useState("")
  const [currentUser, setCurrentUser] = useState(null)
  const [staffRefresh, setStaffRefresh] = useState(0)
  const isAdmin = currentUser?.role === "admin"

  const navigate = useNavigate()
  const location = useLocation()
  const isLoginPage = location.pathname === "/login"

  function handleLogout() {
    setAccessToken("")
    setAccounts([])
    navigate("/login")
  }

  useEffect(() => {
    if (!accessToken) {
      setCurrentUser(null)
      return
    }

    getCurrentUser(accessToken)
      .then(setCurrentUser)
      .catch((err) => setError(err.message))
  }, [accessToken])

  useEffect(() => {
    function handleAuthExpired() {
      setAccessToken("")
      setAccounts([])
      navigate("/login", { replace: true })
    }

    window.addEventListener("auth-expired", handleAuthExpired);

    return () => {
      window.removeEventListener("auth-expired", handleAuthExpired)
    }
  }, [navigate])

  useEffect(() => {
    if (!accessToken) return;

    getAccounts(accessToken)
      .then(setAccounts)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [accountsRefresh, accessToken]);

  function handleTransactionComplete() {
    setAccountsRefresh((value) => value + 1)
    setTransactionsRefresh((value) => value + 1)
  }

  function handleAccountUpdated(updatedAccount) {
    setAccounts((currentAccounts) =>
      currentAccounts.map((account) =>
        account.id === updatedAccount.id ? updatedAccount : account
      )
    );
  }

  async function handleDeleteAccount(accountId) {
    const confirmed = window.confirm(
      "Permanently delete this account? Only an unused account can be deleted."
    );

    if (!confirmed) return;

    try {
      await deleteAccount(accountId, accessToken);
      setError("");
      setAccountsRefresh((value) => value + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCloseAccount(accountId) {
    const confirmed = window.confirm(
      "Close this account? Its transaction history will be kept."
    );

    if (!confirmed) return;

    try {
      await closeAccount(accountId, accessToken);
      setError("");
      setAccountsRefresh((value) => value + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  const totalBalance = accounts.reduce(
    (total, account) => total + Number(account.balance),
    0
  );

  return (
    <div className={isLoginPage ? "login-layout" : "bank-layout"}>
      {!isLoginPage && (
        <aside className="sidebar">
          <div className="brand">
            <span className="brand-mark">B</span>
            <span>Banking App</span>
          </div>

          <nav>
            <NavLink className="nav-item" to="/" end>
              Overview
            </NavLink>
            <NavLink className="nav-item" to="/accounts">
              Accounts
            </NavLink>
            <NavLink className="nav-item" to="/password/change">
              Change Password
            </NavLink>
            {isAdmin && (
              <NavLink className="nav-item" to="/customers">
                Customers
              </NavLink>
            )}
            {isAdmin && (
              <NavLink className="nav-item" to="/staff">
                Staff users
              </NavLink>
            )}
            {isAdmin && (
              <NavLink className="nav-item" to="/staff/new">
                Create Staff User
              </NavLink>
            )}
            {isAdmin && (
              <NavLink className="nav-item" to="/audit-logs">
                Audit Log
              </NavLink>
            )}
          </nav>

          <div className="sidebar-footer">Personal banking</div>
        </aside>
      )}

      <div className={isLoginPage ? "login-area" : "dashboard-area"}>
        {!isLoginPage && (
          <header className="topbar">
            <div>
              <p className="eyebrow">PERSONAL BANKING</p>
              <h1 id="overview">Overview</h1>
            </div>
            <span className="profile-badge">
              {currentUser ? (
                <>
                  <span className="profile-username">{currentUser.username}</span>
                  <span className={`role-badge role-${currentUser.role}`}>
                    {currentUser.role}
                  </span>
                </>
              ) : (
                "My Account"
              )}
            </span>
            <button
              className="logout-button"
              type="button"
              onClick={handleLogout}
            >
              <span aria-hidden="true">↪</span>
              Log out
            </button>
          </header>
        )}

        <Routes>

          <Route
            path="/login"
            element={
              <LoginPage
                onLoginSuccess={(token) => setAccessToken(token)}
              />
            }
          />

          <Route element={<RequireAuth accessToken={accessToken} />}>

            <Route element={<RequireAdmin currentUser={currentUser} />}>

              <Route
                path="/audit-logs"
                element={<AuditLogPage accessToken={accessToken} />}
              />

              <Route
                path="/staff"
                element={
                  <main className="dashboard-content">
                    <StaffUserList
                      accessToken={accessToken}
                      refreshTrigger={staffRefresh}
                      currentUserId={currentUser?.id}
                    />
                  </main>
                }
              />

              <Route
                path="/staff/new"
                element={
                  <main className="dashboard-content">
                    <StaffUserForm
                      accessToken={accessToken}
                      onStaffUserCreated={() =>
                        setStaffRefresh((value) => value + 1)
                      }
                    />
                  </main>
                }
              />

              <Route
                path="/customers/:customerId/edit"
                element={
                  <CustomerUpdateForm
                    onUpdated={() => setCustomerRefresh((value) => value + 1)}
                    accessToken={accessToken}
                  />
                }
              />

              <Route
                path="/customers"
                element={<CustomersPage
                  refreshTrigger={customerRefresh}
                  accessToken={accessToken}
                />}
              />

              <Route
                path="/customers/new"
                element={
                  <main className="dashboard-content">
                    <CustomerForm
                      onCustomerCreated={() =>
                        setCustomerRefresh((value) => value + 1)
                      }
                      accessToken={accessToken}
                    />
                  </main>
                }
              />

              <Route
                path="/accounts/new"
                element={
                  <main className="dashboard-content">
                    <AccountForm
                      accessToken={accessToken}
                      onAccountCreated={() =>
                        setAccountsRefresh((value) => value + 1)
                      }
                    />
                  </main>
                }
              />

              <Route
                path="/accounts/:accountId/edit"
                element={
                  <AccountUpdateForm
                    accounts={accounts}
                    loading={loading}
                    onUpdated={handleAccountUpdated}
                    accessToken={accessToken}
                  />
                }
              />
            </Route>

            <Route
              path="/accounts/:accountId/transactions"
              element={
                <TransactionHistoryPage
                  accessToken={accessToken}
                  refreshTrigger={transactionsRefresh}
                  isAdmin={isAdmin}
                  onTransactionComplete={handleTransactionComplete}
                />
              }
            />

            <Route
              path="/accounts"
              element={<section className="panel accounts-panel" id="accounts">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">YOUR MONEY</p>
                    <h2>Accounts</h2>
                  </div>
                  <span>{accounts.length} total</span>
                </div>

                {isAdmin && (
                  <p>
                    <Link className="create-account-button" to="/accounts/new">
                      <span aria-hidden="true">+</span>
                      Create an account
                    </Link>
                  </p>
                )}


                {loading && <p>Loading accounts...</p>}
                {error && <p role="alert">{error}</p>}

                <div className="account-grid">
                  {accounts.map((account) => (
                    <article className="account-card" key={account.id}>
                      <div className="account-card-heading">
                        <span className="account-type">
                          {account.account_type}
                        </span>
                        <span>
                          •••• {account.account_number.slice(-4)}
                        </span>
                      </div>

                      <p className="account-label">Available balance</p>
                      <strong className="account-balance">
                        ₹
                        {Number(account.balance).toLocaleString("en-IN", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </strong>

                      <details>
                        <summary>
                          {account.is_active
                            ? "Manage account"
                            : "Account details"}
                        </summary>

                        {account.is_active ? (
                          <>

                            {isAdmin && (
                              <Link
                                className="account-action"
                                to={`/accounts/${account.id}/edit`}>
                                Edit Account Type
                              </Link>
                            )}

                            <Link
                              className="account-action"
                              to={`/accounts/${account.id}/deposit`}>
                              Deposit
                            </Link>

                            <Link
                              className="account-action"
                              to={`/accounts/${account.id}/withdrawal`}>
                              Withdraw
                            </Link>

                            <Link
                              className="account-action"
                              to={`/accounts/${account.id}/transfer`}>
                              Transfer
                            </Link>

                            {isAdmin && (
                              <button
                                className="account-close-button"
                                type="button"
                                disabled={Number(account.balance) !== 0}
                                onClick={() =>
                                  handleCloseAccount(account.id)
                                }
                              >
                                Close Account
                              </button>
                            )}
                          </>
                        ) : (
                          <p>
                            This account is closed. Its transaction history
                            is retained.
                          </p>
                        )}

                        {isAdmin && Number(account.balance) === 0 && (
                          <button
                            className="account-delete-button"
                            type="button"
                            onClick={() =>
                              handleDeleteAccount(account.id)
                            }
                          >
                            Delete Unused Account
                          </button>
                        )}

                        <Link
                          className="account-action"
                          to={`/accounts/${account.id}/transactions`}
                        >
                          View transaction history
                        </Link>

                      </details>
                    </article>
                  ))}
                </div>
              </section>}
            />

            <Route
              path="/password/change"
              element={
                <main className="dashboard-content">
                  <PasswordChangeForm
                    accessToken={accessToken}
                    onTokenRenewed={setAccessToken}
                  />
                </main>
              }
            />

            <Route
              path="/accounts/:accountId/withdrawal"
              element={
                <WithdrawalForm
                  onTransactionComplete={handleTransactionComplete}
                  accessToken={accessToken}
                />
              }
            />

            <Route
              path="/accounts/:accountId/deposit"
              element={
                <DepositForm
                  onTransactionComplete={handleTransactionComplete}
                  accessToken={accessToken}
                />
              }
            />

            <Route
              path="/accounts/:accountId/transfer"
              element={
                <TransferForm
                  accounts={accounts}
                  onTransactionComplete={handleTransactionComplete}
                  accessToken={accessToken}
                />
              }
            />



            <Route
              path="*"
              element={
                <main className="dashboard-content">
                  <section className="balance-card">
                    <div>
                      <p>Total balance</p>
                      <strong>
                        ₹
                        {totalBalance.toLocaleString("en-IN", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </strong>
                      <span>Across {accounts.length} accounts</span>
                    </div>
                    <span className="balance-mark">₹</span>
                  </section>

                  <div className="dashboard-columns">

                    {isAdmin && (
                      <aside className="side-panels">
                        <section className="panel">
                          <h2>Customer management</h2>
                          <p>
                            <Link to="/customers">View customers</Link>
                          </p>
                          <p>
                            <Link to="/customers/new">Create a customer</Link>
                          </p>
                        </section>

                        <section className="panel overview-account-actions">
                          <div>
                            <p className="eyebrow">ACCOUNT MANAGEMENT</p>
                            <h2>Manage your accounts</h2>

                          </div>

                          <div className="overview-account-links">
                            <Link className="manage-accounts-link" to="/accounts">
                              Manage accounts
                            </Link>

                            {isAdmin && (
                              <Link className="create-account-button" to="/accounts/new">
                                <span aria-hidden="true">+</span>
                                Create an account
                              </Link>
                            )}
                          </div>
                        </section>

                      </aside>
                    )}

                  </div>
                </main>
              }
            />
          </Route>
        </Routes>
      </div>
    </div>
  );
}

export default App;