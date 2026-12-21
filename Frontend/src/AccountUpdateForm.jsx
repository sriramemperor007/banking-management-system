import { useState,useEffect } from "react";
import { updateAccount } from "./api";
import { useNavigate,useParams } from "react-router";

function AccountUpdateForm({accounts, loading, onUpdated, accessToken}) {
    const {accountId} = useParams()
    const navigate = useNavigate()

    const account = accounts.find(
        (item) => item.id === Number(accountId)
    )
    const [accountType, setAccountType] = useState(account.account_type);
    const [error,setError] = useState("")

    useEffect(() => {
        if (account) {
            setAccountType(account.account_type)
        }
    }, [account])

    if (loading) return <p>Loading account...</p>
    if (!account) return <p>Account not found.</p>

    async function handleSubmit(event) {
        event.preventDefault()
        setError("")

        try {
            const updatedAccount = await updateAccount(account.id, {
                account_type: accountType
            }, accessToken)
            onUpdated(updatedAccount)
            navigate("/")
        } catch (err) {
            setError(err.message)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="page-card">
            <label>
                Account Type
                <select
                    value={accountType}
                    onChange={(event) => setAccountType(event.target.value)}
                >
                    <option value={"savings"}>Savings</option>
                    <option value={"current"}>Current</option>
                </select>
            </label>

            {error && <p role="alert">{error}</p>}

            <button type="submit">Save Changes</button>
            <button type="button" onClick={() => navigate("/")}>Cancel</button>
        </form>
    )
}
export default AccountUpdateForm;