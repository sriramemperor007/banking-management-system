import { useEffect, useState } from "react";
import { getStaffUsers, deactivateStaffUser, activateStaffUser, updateStaffRole } from "./api";

function StaffUserList({ accessToken, refreshTrigger, currentUserId }) {
    const [staffUsers, setStaffUsers] = useState([]);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const [actionError, setActionError] = useState("")

    useEffect(() => {
        if (!accessToken) return;

        setLoading(true);
        setError("");

        getStaffUsers(accessToken)
            .then(setStaffUsers)
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
    }, [accessToken, refreshTrigger]);

    async function handleDeactivate(staffUser) {
        const confirmed = window.confirm(
            `Deactivate ${staffUser.username}? They will lose access to the app`
        )

        if (!confirmed) return;

        try {
            const updatedUser = await deactivateStaffUser(staffUser.id, accessToken);

            setStaffUsers((currentUsers) =>
                currentUsers.map((user) =>
                    user.id === updatedUser.id ? updatedUser : user
                )
            )
        } catch (err) {
            setActionError(err.message)
        }
    }

    async function handleActivate(staffUser) {
        setActionError("")

        try {
            const updatedUser = await activateStaffUser(staffUser.id, accessToken)

            setStaffUsers((currentUsers) =>
                currentUsers.map((user) =>
                    user.id === updatedUser.id ? updatedUser : user
                )
            )
        } catch (err) {
            setActionError(err.message)
        }
    }

    async function handleRoleChange(staffUser, newRole) {
        setActionError("")

        try {
            const updatedUser = await updateStaffRole(staffUser.id, newRole, accessToken)

            setStaffUsers((currentUsers) =>
                currentUsers.map((user) =>
                    user.id === updatedUser.id ? updatedUser : user
                )
            )
        } catch (err) {
            setActionError(err.message)
        }
    }

    return (
        <section className="staff-panel">
            <h2>Staff Users</h2>

            {loading && <p>Loading staff users...</p>}
            {error && <p role="alert">{error}</p>}
            {actionError && <p role="alert">{actionError}</p>}

            {!loading && !error && staffUsers.length === 0 && (
                <p>No staff users found.</p>
            )}

            {!loading && !error && staffUsers.length > 0 && (
                <ul className="staff-user-list">
                    {staffUsers.map((staffUser) => (
                        <li key={staffUser.id} className="staff-user-card">
                            <div className="staff-user-heading">
                                <span className="staff-avatar" aria-hidden="true">
                                    {staffUser.username.slice(0, 1).toUpperCase()}
                                </span>

                                <div className="staff-user-name-block">
                                    <h3 className="staff-user-name">{staffUser.username}</h3>

                                    <span
                                        className={`staff-status ${staffUser.is_active ? "is-active" : "is-inactive"
                                            }`}
                                    >
                                        <span className="staff-status-dot" />
                                        {staffUser.is_active ? "Active" : "Inactive"}
                                    </span>
                                </div>
                            </div>
                            <select
                                value={staffUser.role}
                                disabled={staffUser.id === currentUserId}
                                onChange={(event) =>
                                    handleRoleChange(staffUser, event.target.value)
                                }
                                aria-label={`Role for ${staffUser.username}`}
                            >
                                <option value="teller">Teller</option>
                                <option value="admin">Admin</option>
                            </select>
                            {staffUser.is_active && staffUser.id !== currentUserId && (
                                <button
                                    className="staff-user-actions"
                                    type="button"
                                    onClick={() => handleDeactivate(staffUser)}
                                >
                                    Deactivate
                                </button>
                            )}
                            {!staffUser.is_active && (
                                <button
                                    type="button"
                                    onClick={() => handleActivate(staffUser)}
                                    className="staff-user-actions"
                                >
                                    Activate
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

export default StaffUserList;