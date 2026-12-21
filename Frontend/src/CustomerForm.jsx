import { useState } from "react";
import { createCustomer } from "./api";

function CustomerForm({onCustomerCreated, accessToken}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber,setPhoneNumber] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handlesubmit(event) {
    event.preventDefault();
    setMessage("")
    setError("")

    try {
        const customer = await createCustomer({
            full_name: fullName,
            email,
            phone_number: phoneNumber || null
        }, accessToken);

        onCustomerCreated();
        setMessage(`Created${customer.full_name} (ID: ${customer.id})`)
        setFullName("")
        setEmail("")
        setPhoneNumber("")
    } catch (err) {
        setError(err.message)
    }
  }

  return (
    <section className="page-card">
        <h2>Create Customer</h2>
        <form onSubmit={handlesubmit}>
            <label>
                Full Name
                <input
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    required
                />
            </label>

            <label>
                Email
                <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                />
            </label>

            <label>
                Phone Number
                <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(event) => setPhoneNumber(event.target.value)}
                />
            </label>
            <button type="submit">Create Customer</button>
        </form>

        {message && <p>{message}</p>}
        {error && <p role="alert">{error}</p>}
    </section>
  )
}
export default CustomerForm;
