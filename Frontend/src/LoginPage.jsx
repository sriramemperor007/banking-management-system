import { useState } from "react";
import { login } from "./api";
import { useNavigate } from "react-router";

function LoginPage({ onLoginSuccess }) {
    const [username, setUsername] = useState("")
    const [password, setPassword] = useState("")
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()

    async function handleSubmit(event) {
        event.preventDefault()
        setError("")
        setLoading(true)

        try {
            const data = await login(username, password)
            onLoginSuccess(data.access_token)
            navigate("/")
        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <section className="login-card">

            <div className="login-brand">
                <span className="login-brand-mark">
                    <span className="rupee-glyph">₹</span>
                </span>
                <div>
                    <strong>Banking App</strong>
                    <span>Secure staff access</span>
                </div>
            </div>

            <h2>Staff Login</h2>

            <form onSubmit={handleSubmit} className="login-form">
                <label>
                    Username
                    <input
                        value={username}
                        onChange={(event) => setUsername(event.target.value)}
                        autoComplete="username"
                        required
                    />
                </label>

                <label>
                    Password
                    <input
                        type="password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        autoComplete="current-password"
                        required
                    />
                </label>

                {error && <p role="alert">{error}</p>}

                <button type="submit" disabled={loading}>
                    {loading ? "Signing in..." : "Sign in"}
                </button>

            </form>
        </section>
    )
}
export default LoginPage;