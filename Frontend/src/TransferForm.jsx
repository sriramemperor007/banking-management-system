import { useState } from "react";
import { transferBetweenAccounts } from "./api";
import { useParams } from "react-router";

function TransferForm({ accounts, onTransactionComplete, accessToken}) {
    const {accountId} = useParams();
    const [toAccountId,setToAccountId] = useState("")
    const [amount,setAmount] = useState("")
    const [message,setMessage] = useState("")
    const [error,setError] = useState("")

    async function handlesubmit(event) {
        event.preventDefault()
        setMessage("")
        setError("")

        try {
            const transaction = await transferBetweenAccounts(Number(accountId),Number(toAccountId),Number(amount), accessToken);
            onTransactionComplete();
            setMessage(`Transfer successful (transaction ${transaction.id})`)
            setAmount("")
            setToAccountId("")
        } catch (err) {
            setError(err.message)
        }
    }

    const otherAccounts = accounts.filter(
        (account) => account.id !== accountId
    )

    return (
        <form onSubmit={handlesubmit} className="page-card">
            <label>
                Send to
                <select
                    value={toAccountId}
                    onChange={(event) => setToAccountId(event.target.value)}
                    required
                >
                    <option value="">Select Receiver Account</option>
                    {otherAccounts.map((account) => (
                        <option key={account.id} value={account.id}>
                            {account.account_type} - {account.account_number}
                        </option>
                    ))}
                </select>
            </label>

            <label>
                Transfer amount
                <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    required
                />
            </label>

            <button type="submit" disabled={otherAccounts.length === 0}>
                Transfer
            </button>
            {message && <p>{message}</p>}
            {error && <p role="alert">{error}</p>}
        </form>
    )
}
export default TransferForm;