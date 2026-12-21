import { useState } from "react";
import { createStaffUser } from "./api";

function StaffUserForm({ accessToken, onStaffUserCreated }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("teller");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    try {
      const staffUser = await createStaffUser(
        { username, password, role },
        accessToken
      );

      onStaffUserCreated()
      setMessage(`Created ${staffUser.username} (${staffUser.role})`);
      setUsername("");
      setPassword("");
      setRole("teller");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="page-card">
      <h2>Create Staff User</h2>

      <form onSubmit={handleSubmit}>
        <label>
          Username
          <input
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            minLength={3}
            maxLength={50}
            required
          />
        </label>

        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            autoComplete="new-password"
            required
          />
        </label>

        <label>
          Role
          <select value={role} onChange={(event) => setRole(event.target.value)}>
            <option value="teller">Teller</option>
            <option value="admin">Admin</option>
          </select>
        </label>

        <button type="submit">Create Staff User</button>
      </form>

      {message && <p>{message}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

export default StaffUserForm;