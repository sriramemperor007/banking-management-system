import { useParams } from "react-router";
import DepositForm from "./DepositForm";

function DepositPage({ onTransactionComplete }) {
  const { accountId } = useParams();

  return (
    <main className="dashboard-content">
      <DepositForm
        accountId={Number(accountId)}
        onTransactionComplete={onTransactionComplete}
      />
    </main>
  );
}

export default DepositPage;