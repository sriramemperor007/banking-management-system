import { useState } from "react";
import { withdrawFromAccount } from "./api";
import { useParams } from "react-router";

function WithdrawalForm({ onTransactionComplete, accessToken }) {
  const {accountId} = useParams();

  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    try {
      await withdrawFromAccount(Number(accountId), Number(amount), accessToken);
      setMessage("Withdrawal successful");
      setAmount("");
      onTransactionComplete();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="page-card">
      <label>
        Withdrawal amount
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          required
        />
      </label>

      <button type="submit">Withdraw</button>
      {message && <p>{message}</p>}
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

export default WithdrawalForm;