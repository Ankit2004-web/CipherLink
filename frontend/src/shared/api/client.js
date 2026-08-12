async function request(url, options = {}) {
  const res = await fetch(url, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Request failed");
  }
  return data;
}

export const api = {
  me: () => request("/api/auth/me"),
  login: (username, password) =>
    request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  register: (username, password, confirm) =>
    request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, password, confirm }),
    }),
  logout: () => request("/api/auth/logout", { method: "POST" }),
  googleConfig: () => request("/api/auth/google/config"),
  googleLogin: (credential) =>
    request("/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential }),
    }),
  contacts: () => request("/api/contacts"),
  messages: (contact) => request(`/api/messages/${encodeURIComponent(contact)}`),
  send: (contact, text) =>
    request("/api/send", {
      method: "POST",
      body: JSON.stringify({ contact, text }),
    }),
};
