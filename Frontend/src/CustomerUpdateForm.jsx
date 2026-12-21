import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import { updateCustomer, getCustomer } from "./api";

function CustomerUpdateForm({ onUpdated, accessToken }) {
    const { customerId } = useParams()
    const navigate = useNavigate()

    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("")
    const [phoneNumber, setPhoneNumber] = useState("")
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadCustomer() {
            try {
                const customer = await getCustomer(Number(customerId), accessToken);
                setFullName(customer.full_name);
                setEmail(customer.email);
                setPhoneNumber(customer.phone_number ?? "");
            } catch (err) {
                setError(err.message)
            } finally {
                setLoading(false);
            }
        }
        loadCustomer()
    }, [customerId])

    async function handlesubmit(event) {
        event.preventDefault();
        setError("");
        try {
            const updatedCustomer = await updateCustomer(Number(customerId), {
                full_name: fullName,
                email,
                phone_number: phoneNumber || null
            },accessToken
        )
            onUpdated(updatedCustomer);
            navigate("/customers")
        } catch (err) {
            setError(err.message)
        }
    }

    if (loading) {
        return <p>Loading customer...</p>
    }

    if (error && !fullName) {
        return <p role="alert">{error}</p>
    }

    return (
        <section className="page-card">
            <h2>Edit Customer</h2>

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

                {error && <p role="alert">{error}</p>}

                <button type="submit">Save Changes</button>
                <button type="button" onClick={() => navigate("/customers")}>Cancel</button>

            </form>
        </section>
    )
}

export default CustomerUpdateForm;