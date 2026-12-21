const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

async function authenticatedFetch(url, token, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${token}`
    }
  })

  if (response.status === 401) {
    window.dispatchEvent(new Event("auth-expired"))
  }

  return response
}

export async function createCustomer(customer, token) {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/customers`,
    token,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(customer),
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Could not create customer (${response.status})`
    );
  }

  return data;
}

export async function getAccounts(token) {
    
  const response = await authenticatedFetch(
    `${API_BASE_URL}/accounts`,
    token
  )

    if (!response.ok) {
        throw new Error(`Could not load accounts (${response.status})`);
    }

    return response.json();
}

export async function getCustomers(token) {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/customers`,
      token
    );

    const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Could not load customers (${response.status})`
    );
  }
  return data;
}

export async function createAccount(account, token) {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/accounts`,
    token,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(account),
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Could not create account (${response.status})`
    );
  }

  return data;
}

export async function depositToAccount(accountId, amount, token) {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/accounts/${accountId}/deposit`,
    token,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ amount }),
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Deposit failed (${response.status})`
    );
  }

  return data;
}

export async function withdrawFromAccount(accountId, amount, token) {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/accounts/${accountId}/withdrawal`,
    token,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ amount }),
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Withdrawal failed (${response.status})`
    );
  }

  return data;
}

export async function transferBetweenAccounts(
  fromAccountId,
  toAccountId,
  amount,
  token
) {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/accounts/${fromAccountId}/transfer`,
    token,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to_account_id: Number(toAccountId),
        amount,
      }),
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Transfer failed (${response.status})`
    );
  }

  return data;
}

export async function getAccountTransactions(
  accountId,
  token,
  startDate = "",
  endDate = ""
) {
  const query = new URLSearchParams();

  if (startDate) {
    query.set("start_date", startDate);
  }

  if (endDate) {
    query.set("end_date", endDate);
  }

  const queryString = query.toString();
  const url = `${API_BASE_URL}/accounts/${accountId}/transactions${
    queryString ? `?${queryString}` : ""
  }`;

  const response = await authenticatedFetch(url, token);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Could not load transactions (${response.status})`
    );
  }

  return data;
}

export async function updateCustomer(customerId, customer, token) {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/customers/${customerId}`,
    token,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(customer),
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Could not update customer (${response.status})`
    );
  }

  return data;
}

export async function closeAccount(accountId, token) {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/accounts/${accountId}/close`,
    token,
    {
      method: "POST",
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Could not close account (${response.status})`
    );
  }

  return data;
}

export async function deleteCustomer(customerId, token) {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/customers/${customerId}`,
    token,
    {
      method: "DELETE",
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Could not delete customer (${response.status})`
    );
  }

  return data;
}

export async function deleteAccount(accountId, token) {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/accounts/${accountId}`,
    token,
    {
      method: "DELETE",
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Could not delete account (${response.status})`
    );
  }

  return data;
}

export async function updateAccount(accountId, account, token) {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/accounts/${accountId}`,
    token,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(account),
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Could not update account (${response.status})`
    );
  }

  return data;
}

export async function getCustomer(customerId, token) {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/customers/${customerId}`,
    token
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Could not load customer (${response.status})`
    );
  }

  return data;
}

export async function login(username,password) {
  const formData = new URLSearchParams()
  formData.append("username",username)
  formData.append("password",password)

  const response = await fetch(`${API_BASE_URL}/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: formData
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
  const detail = data?.detail;

  const message =
    typeof detail === "string"
      ? detail
      : Array.isArray(detail)
        ? detail.map((item) => item.msg ?? JSON.stringify(item)).join(", ")
        : `Login failed (${response.status})`;

  throw new Error(message);
}

  return data
}

export async function getCurrentUser(token) {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/users/me`,
    token
  )

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Could not load current user (${response.status})`
    )
  }
  return data
}

export async function createStaffUser(staffUser, token) {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/users`,
    token,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(staffUser),
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Could not create staff user (${response.status})`
    );
  }

  return data;
}

export async function getStaffUsers(token) {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/users`,
    token
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Could not load staff users (${response.status})`
    );
  }

  return data;
}

export async function deactivateStaffUser(userId, token) {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/users/${userId}/deactivate`,
    token,
    {
      method: "PATCH",
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Could not deactivate staff user (${response.status})`
    );
  }

  return data;
}

export async function activateStaffUser(userId, token) {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/users/${userId}/activate`,
    token,
    {
      method: "PATCH",
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Could not activate staff user (${response.status})`
    );
  }

  return data;
}

export async function updateStaffRole(userId, role, token) {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/users/${userId}/role`,
    token,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ role }),
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Could not update staff role (${response.status})`
    );
  }
  return data;
}

export async function changeMyPassword(
  currentPassword,
  newPassword,
  token
) {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/users/me/password`,
    token,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
      }),
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Could not change password (${response.status})`
    );
  }

  return data;
}

export async function getAuditLogs(token, offset = 0, limit = 100) {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/audit-logs?offset=${offset}&limit=${limit}`,
    token
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Could not load audit logs (${response.status})`
    );
  }

  return data;
}

export async function reverseTransaction(transactionId, reason, token) {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/transactions/${transactionId}/reverse`,
    token,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ reason }),
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Could not reverse transaction (${response.status})`
    );
  }

  return data;
}