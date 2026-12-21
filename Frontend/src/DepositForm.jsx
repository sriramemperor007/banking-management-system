import { useState } from "react";
import { depositToAccount } from "./api";
import { useParams } from "react-router";

function DepositForm({ onTransactionComplete, accessToken }) {
  const {accountId} = useParams();
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    try {
      await depositToAccount(Number(accountId), Number(amount), accessToken);
      onTransactionComplete();
      setMessage("Deposit successful");
      setAmount("");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="page-card">
      <label>
        Deposit amount
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          required
        />
      </label>

      <button type="submit">Deposit</button>
      {message && <p>{message}</p>}
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

export default DepositForm;