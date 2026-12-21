import { Link, useParams } from "react-router";
import TransactionHistory from "./TransactionHistory";

function TransactionHistoryPage({
  accessToken,
  refreshTrigger,
  isAdmin,
  onTransactionComplete,
}) {
  const { accountId } = useParams();

  return (
    <main className="dashboard-content">
      <section className="panel">
        <Link className="account-action" to="/accounts">
          ← Back to accounts
        </Link>

        <TransactionHistory
          accountId={Number(accountId)}
          refreshTrigger={refreshTrigger}
          accessToken={accessToken}
          isAdmin={isAdmin}
          onTransactionComplete={onTransactionComplete}
        />
      </section>
    </main>
  );
}

export default TransactionHistoryPage;