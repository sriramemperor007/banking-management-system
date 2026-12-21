import {Link} from "react-router"
import CustomerList  from "./CustomerList"

function CustomersPage({ refreshTrigger, accessToken}) {
    return (
        <main className="dashboard-content">
            <div className="panel-heading">
                <div>
                    <p className="eyebrow">CUSTOMER MANAGEMENT</p>
                    <h1>Customers</h1>
                </div>

                <Link to="/customers/new">Create Customer</Link>
            </div>
            <CustomerList 
                accessToken={accessToken}
                refreshTrigger={refreshTrigger} 
            />
        </main>
    )
}

export default CustomersPage;