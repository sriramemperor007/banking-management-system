import { Link } from "react-router";
import { useEffect, useState } from "react";
import { getCustomers, deleteCustomer } from "./api";

function CustomerList({ refreshTrigger, accessToken }) {
  const [actionError, setActionError] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [customers, setCustomers] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadCustomers() {
      try {
        const data = await getCustomers(accessToken);
        setCustomers(data);
      } catch (err) {
        setError(err.message);
      }
    }
    loadCustomers();
  }, [refreshTrigger, accessToken]);

  async function handleDeleteCustomer(customerId) {
    const confirmed = window.confirm("Delete this customer?");
    if (!confirmed) return;

    setActionError("")

    try {
      await deleteCustomer(customerId, accessToken);
      setCustomers((currentCustomers) =>
        currentCustomers.filter((customer) => customer.id !== customerId)
      )
    } catch (err) {
      setActionError(err.message)
    }
  }

  if (error) {
    return <p role="alert">{error}</p>;
  }

  const filteredCustomers = customers.filter((customer) => {
    const search = searchTerm.trim().toLowerCase();

    return (
      customer.full_name.toLowerCase().includes(search) ||
      customer.email.toLowerCase().includes(search) ||
      (customer.phone_number ?? "").toLowerCase().includes(search)
    )
  })

  return (
    <section className="customer-list-page">
      <h2>Customers</h2>

      {actionError && <p role="alert">{actionError}</p>}

      <input
        type="search"
        placeholder="Search name, email, or phone"
        value={searchTerm}
        onChange={(event) => setSearchTerm(event.target.value)}
      />

      {filteredCustomers.length === 0 ? (
        <p>
          {searchTerm.trim()
            ? "No matching customers."
            : "No customers found."}
        </p>
      ) : (
        filteredCustomers.map((customer) => (
          <article className="customer-card" key={customer.id}>
            <div className="customer-details">
              <h3>{customer.full_name}</h3>
              <p>Email: {customer.email}</p>
              <p>Phone: {customer.phone_number ?? "Not provided"}</p>
            </div>

            <div className="customer-actions">
              <Link
                className="customer-edit-button"
                to={`/customers/${customer.id}/edit`}
              >
                Edit
              </Link>
              <button
                className="delete-button"
                type="button"
                onClick={() => handleDeleteCustomer(customer.id)}
              >
                Delete
              </button>
            </div>
          </article>
        ))
      )}
    </section>
  );
}

export default CustomerList;
