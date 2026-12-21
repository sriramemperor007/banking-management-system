import { useEffect, useState } from "react";
import { getAuditLogs } from "./api";

function AuditLogPage({ accessToken }) {
    const [auditLogs, setAuditLogs] = useState([]);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const [actionFilter, setActionFilter] = useState("all");
    const [offset, setOffset] = useState(0);
    const pageSize = 100;
    const [totalLogs, setTotalLogs] = useState(0);
    const [filterOpen, setFilterOpen] = useState(false);

    useEffect(() => {
        async function loadAuditLogs() {
            try {
                const data = await getAuditLogs(accessToken, offset, pageSize);
                setAuditLogs(data.items);
                setTotalLogs(data.total);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }

        loadAuditLogs();
    }, [accessToken, offset]);

    const actionDescriptions = {
        "staff.created": "created",
        "staff.activated": "activated",
        "staff.deactivated": "deactivated",
        "staff.role_changed": "changed the role for",
        "account.closed": "closed",
        "account.type_changed": "changed the type for",
        "customer.created": "created",
        "customer.updated": "updated",
        "customer.deleted": "deleted",
        "account.created": "created",
        "account.deleted": "deleted",
        "staff.password_changed": "changed the password for",

    };

    const filteredAuditLogs = auditLogs.filter(
        (log) => actionFilter === "all" || log.action === actionFilter
    );

    return (
        <main className="dashboard-content">
            <section className="panel audit-panel">
                <header className="audit-heading">
                    <div>
                        <p className="eyebrow">SECURITY &amp; ACTIVITY</p>
                        <h2>Audit log</h2>
                        <p className="audit-subtitle">
                            Review staff and banking activity.
                        </p>
                    </div>

                    <span className="audit-total">
                        {totalLogs} {totalLogs === 1 ? "record" : "records"}
                    </span>
                </header>

                <div className="audit-toolbar">
                    <div className="audit-filter">
                        <span className="audit-filter-label">Filter by action</span>

                        <div className="audit-custom-select">
                            <button
                                type="button"
                                className={`audit-select-trigger ${filterOpen ? "is-open" : ""}`}
                                aria-expanded={filterOpen}
                                onClick={() => setFilterOpen((open) => !open)}
                            >
                                <span>
                                    {actionFilter === "all" ? "All actions" : actionFilter}
                                </span>
                                <span className="audit-select-chevron" aria-hidden="true">⌄</span>
                            </button>

                            {filterOpen && (
                                <div className="audit-select-menu" role="listbox" aria-label="Filter by action">
                                    {[
                                        "all",
                                        ...[...new Set(auditLogs.map((log) => log.action))].sort(),
                                    ].map((action) => (
                                        <button
                                            key={action}
                                            type="button"
                                            role="option"
                                            aria-selected={actionFilter === action}
                                            className={`audit-select-option ${actionFilter === action ? "is-selected" : ""
                                                }`}
                                            onClick={() => {
                                                setActionFilter(action);
                                                setFilterOpen(false);
                                            }}
                                        >
                                            <span>{action === "all" ? "All actions" : action}</span>
                                            {actionFilter === action && <span aria-hidden="true">✓</span>}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <span className="audit-page-count">
                        Page {offset / pageSize + 1}
                    </span>
                </div>

                {loading && <p className="audit-status">Loading audit records...</p>}
                {error && <p className="audit-error" role="alert">{error}</p>}

                {!loading && !error && auditLogs.length === 0 && (
                    <p className="audit-empty">No audit records found.</p>
                )}

                {!loading && !error && auditLogs.length > 0 && (
                    <>
                        {filteredAuditLogs.length === 0 ? (
                            <p className="audit-empty">No records match this action.</p>
                        ) : (
                            <div className="audit-list">
                                {filteredAuditLogs.map((log) => (
                                    <article className="audit-record" key={log.id}>
                                        <div className="audit-record-mark" aria-hidden="true">
                                            {(log.actor?.username ?? "?").charAt(0).toUpperCase()}
                                        </div>

                                        <div className="audit-record-content">
                                            <div className="audit-record-topline">
                                                <strong className="audit-actor">
                                                    {log.actor?.username ?? "Unknown user"}
                                                </strong>
                                                <span className="audit-actor-id">
                                                    ID {log.actor?.id ?? "—"}
                                                </span>
                                                <span className="audit-action-badge">
                                                    {log.action}
                                                </span>
                                            </div>

                                            <p className="audit-description">
                                                {actionDescriptions[log.action] ?? log.action}{" "}
                                                <strong>{log.target_type}</strong>
                                                {" "}ID {log.target_id}
                                            </p>

                                            <time className="audit-timestamp">
                                                {new Date(log.created_at).toLocaleString()}
                                            </time>

                                            {log.details && (
                                                <details className="audit-details">
                                                    <summary>View details</summary>
                                                    <pre>{JSON.stringify(log.details, null, 2)}</pre>
                                                </details>
                                            )}
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}

                        <nav className="pagination-controls audit-pagination" aria-label="Audit log pages">
                            <button
                                type="button"
                                onClick={() =>
                                    setOffset((current) => Math.max(0, current - pageSize))
                                }
                                disabled={offset === 0 || loading}
                            >
                                Previous
                            </button>

                            <span className="audit-page-indicator">
                                <small>PAGE</small>
                                <strong>{offset / pageSize + 1}</strong>
                                <small>OF {Math.max(1, Math.ceil(totalLogs / pageSize))}</small>
                            </span>

                            <button
                                type="button"
                                onClick={() => setOffset((current) => current + pageSize)}
                                disabled={offset + pageSize >= totalLogs || loading}
                            >
                                Next
                            </button>
                        </nav>
                    </>
                )}
            </section>
        </main>
    );
}

export default AuditLogPage;