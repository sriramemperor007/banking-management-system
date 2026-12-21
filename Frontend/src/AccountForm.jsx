import { useEffect, useState } from "react";
import { createAccount, getCustomers } from "./api";

function AccountForm({onAccountCreated, accessToken}) {
  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState("");
  const [accountType, setAccountType] = useState("savings");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

    useEffect(() => {
        if (!accessToken) return

        getCustomers(accessToken).then(setCustomers).catch((err) => setError(err.message))
    }, [accessToken])

    async function handlesubmit(event) {
        event.preventDefault()
        setMessage("")
        setError("")
        try {
            const account = await createAccount({
                customer_id: Number(customerId),
                account_type: accountType
            }, accessToken)

            onAccountCreated();
            setMessage(`Account created: ${account.account_number}`)
        } catch (err) {
            setError(err.message)
        }
    }

    return (
        <section className="page-card">
            <h2>Open an account</h2>

            {customers.length === 0 ? (
                <p>Create a customer before opening a account.</p>
                ) : (
                    <form onSubmit={handlesubmit}>
                        <label>
                            Customer
                            <select
                                value={customerId}
                                onChange={(event) => setCustomerId(event.target.value)}
                                required
                            >
                                <option value="">Select a customer</option>
                                {customers.map((customer) => (
                                    <option key={customer.id} value={customer.id}>
                                        {customer.full_name} - ID {customer.id}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label>
                            Account Type
                            <select
                                value={accountType}
                                onChange={(event) => setAccountType(event.target.value)}
                            >
                                <option value="savings">Savings</option>
                                <option value="current">Current</option>
                            </select>
                        </label>

                        <button type="submit">Create Account</button>
                    </form>
                )}
                {message && <p>{message}</p>}
                {error && <p role="alert">{error}</p>}
        </section>
    )
}
export default AccountForm;