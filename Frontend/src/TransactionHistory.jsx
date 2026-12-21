import { useEffect, useState } from "react";
import { getAccountTransactions, reverseTransaction } from "./api";


function TransactionHistory({ accountId, refreshTrigger, accessToken, isAdmin, onTransactionComplete }) {
    const [transactions, setTransactions] = useState([]);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const [transactiontype, setTransactionType] = useState("all")
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [reversalTargetId, setReversalTargetId] = useState(null);
    const [reversalReason, setReversalReason] = useState("");
    const [reversalError, setReversalError] = useState("");
    const [reversalMessage, setReversalMessage] = useState("");
    const [reversalLoading, setReversalLoading] = useState(false);


    useEffect(() => {
        setLoading(true);
        setError("");

        getAccountTransactions(accountId, accessToken, startDate, endDate)
            .then(setTransactions)
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
    }, [accountId, refreshTrigger, accessToken, startDate, endDate]);

    const filteredTransactions = transactions.filter(
        (transactions) =>
            transactiontype === "all" ||
            transactions.transaction_type === transactiontype
    )

    const accountNumber = Number(accountId);

    const totalMoneyIn = transactions.reduce(
        (total, transaction) =>
            transaction.to_account_id === accountNumber
                ? total + Number(transaction.amount)
                : total,
        0
    );

    const totalMoneyOut = transactions.reduce(
        (total, transaction) =>
            transaction.from_account_id === accountNumber
                ? total + Number(transaction.amount)
                : total,
        0
    );

    function downloadStatementCsv() {
        const rows = [
            [
                "Transaction ID",
                "Type",
                "Amount",
                "From Account ID",
                "To Account ID",
                "Date",
            ],
            ...filteredTransactions.map((transaction) => [
                transaction.id,
                transaction.transaction_type,
                transaction.amount,
                transaction.from_account_id ?? "",
                transaction.to_account_id ?? "",
                new Date(transaction.created_at).toISOString(),
            ]),
        ];

        const csv = rows
            .map((row) =>
                row
                    .map((value) => `"${String(value).replaceAll('"', '""')}"`)
                    .join(",")
            )
            .join("\r\n");

        const file = new Blob([csv], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(file);
        const link = document.createElement("a");

        link.href = url;
        link.download = `account-${accountId}-statement.csv`;
        link.click();

        URL.revokeObjectURL(url);
    }

    async function handleReverse(event, transaction) {
        event.preventDefault();
        setReversalError("");
        setReversalMessage("");

        const reason = reversalReason.trim();

        if (reason.length < 5) {
            setReversalError("Enter a reason with at least 5 characters.");
            return;
        }

        const confirmed = window.confirm(
            `Reverse transaction ${transaction.id} for ₹${transaction.amount}? ` +
            "This creates a new transaction and keeps the original in history."
        );

        if (!confirmed) return;

        setReversalLoading(true);

        try {
            const reversal = await reverseTransaction(
                transaction.id,
                reason,
                accessToken
            );

            setReversalMessage(
                `Transaction ${transaction.id} was reversed. New transaction ID: ${reversal.id}.`
            );
            setReversalTargetId(null);
            setReversalReason("");
            onTransactionComplete();
        } catch (err) {
            setReversalError(err.message);
        } finally {
            setReversalLoading(false);
        }
    }

    return (

        <section className="transaction-history">
            <h3>Transaction History</h3>

            <label>
                From date
                <input
                    type="date"
                    value={startDate}
                    max={endDate || undefined}
                    onChange={(event) => setStartDate(event.target.value)}
                />
            </label>

            <label>
                To date
                <input
                    type="date"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(event) => setEndDate(event.target.value)}
                />
            </label>

            <label>
                Filter by type
                <select
                    value={transactiontype}
                    onChange={(event) => setTransactionType(event.target.value)}
                >
                    <option value="all">All types</option>
                    <option value="deposit">Deposits</option>
                    <option value="withdrawal">Withdrawals</option>
                    <option value="transfer">Transfers</option>
                    <option value="reversal">Reversals</option>
                </select>
            </label>

            <div className="statement-summary">
                <p>
                    Money in: ₹
                    {totalMoneyIn.toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                    })}
                </p>

                <p>
                    Money out: ₹
                    {totalMoneyOut.toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                    })}
                </p>
            </div>

            <button
                type="button"
                onClick={downloadStatementCsv}
                disabled={loading || filteredTransactions.length === 0}
            >
                Download CSV
            </button>

            {loading && <p>Loading transactions...</p>}
            {error && <p role="alert">{error}</p>}
            {!loading && !error && filteredTransactions.length === 0 && (
                <p>
                    {transactions.length === 0
                        ? "No transactions yet."
                        : "No transactions match this type."}
                </p>
            )}

            {reversalMessage && <p>{reversalMessage}</p>}
            {reversalError && <p role="alert">{reversalError}</p>}

            <ul className="transaction-list">
                {filteredTransactions.map((transaction) => {
                    const moneyIn = transaction.to_account_id === accountNumber;
                    const typeLabel =
                        transaction.transaction_type === "reversal"
                            ? `Reversal of transaction #${transaction.reversal_of_transaction_id}`
                            : transaction.transaction_type;

                    return (
                        <li
                            className="transaction-item"
                            key={transaction.id}
                        >
                            <div className="transaction-row-top">
                                <span
                                    className={`transaction-icon ${moneyIn ? "money-in" : "money-out"}`}
                                    aria-hidden="true"
                                >
                                    {moneyIn ? "↓" : "↑"}
                                </span>

                                <div className="transaction-title">
                                    <strong>{typeLabel}</strong>
                                    <span>
                                        Transaction #{transaction.id} · {moneyIn ? "Money in" : "Money out"}
                                    </span>
                                </div>

                                <strong className={`transaction-amount ${moneyIn ? "amount-in" : "amount-out"}`}>
                                    {moneyIn ? "+" : "−"}₹
                                    {Number(transaction.amount).toLocaleString("en-IN", {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                    })}
                                </strong>
                            </div>

                            <div className="transaction-row-meta">
                                <time dateTime={transaction.created_at}>
                                    {new Date(transaction.created_at).toLocaleString("en-IN", {
                                        dateStyle: "medium",
                                        timeStyle: "short",
                                    })}
                                </time>

                                {transaction.created_by && (
                                    <span>Processed by {transaction.created_by.username}</span>
                                )}
                            </div>

                            {isAdmin && transaction.transaction_type !== "reversal" && (
                                reversalTargetId === transaction.id ? (
                                    <form
                                        className="transaction-reversal-form"
                                        onSubmit={(event) => handleReverse(event, transaction)}
                                    >
                                        <label>
                                            Reason for reversal
                                            <input
                                                value={reversalReason}
                                                onChange={(event) => setReversalReason(event.target.value)}
                                                minLength={5}
                                                maxLength={250}
                                                required
                                            />
                                        </label>

                                        <button type="submit" disabled={reversalLoading}>
                                            {reversalLoading ? "Reversing..." : "Confirm reversal"}
                                        </button>

                                        <button
                                            type="button"
                                            disabled={reversalLoading}
                                            onClick={() => {
                                                setReversalTargetId(null);
                                                setReversalReason("");
                                                setReversalError("");
                                            }}
                                        >
                                            Cancel
                                        </button>
                                    </form>
                                ) : (
                                    <button
                                        className="transaction-reverse-button"
                                        type="button"
                                        onClick={() => {
                                            setReversalTargetId(transaction.id);
                                            setReversalError("");
                                            setReversalMessage("");
                                        }}
                                    >
                                        Reverse transaction
                                    </button>
                                )
                            )}
                        </li>
                    );
                })}
            </ul>
        </section>
    )
}

export default TransactionHistory;