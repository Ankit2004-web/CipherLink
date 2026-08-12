import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/shared/api/client";

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function ChatPage({ user, onLogout }) {
  const navigate = useNavigate();
  const [contacts, setContacts] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function loadContacts() {
    const data = await api.contacts();
    setContacts(data.contacts || []);
  }

  async function loadMessages(contact, silent = false) {
    if (!contact) return;
    try {
      const data = await api.messages(contact);
      setMessages(data.messages || []);
      if (!silent) setError("");
    } catch (err) {
      if (!silent) setError(err.message);
    }
  }

  useEffect(() => {
    loadContacts().catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!active) return undefined;
    loadMessages(active);
    const timer = setInterval(() => loadMessages(active, true), 2000);
    return () => clearInterval(timer);
  }, [active]);

  const subtitle = useMemo(() => {
    if (!active) return "Messages are encrypted before they are stored.";
    return `${messages.length} encrypted message(s) · syncing live`;
  }, [active, messages.length]);

  async function handleLogout() {
    await api.logout();
    onLogout();
    navigate("/login");
  }

  async function handleSend(e) {
    e.preventDefault();
    if (!active || !text.trim()) return;
    setSending(true);
    try {
      await api.send(active, text.trim());
      setText("");
      await loadMessages(active);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="chat-page">
      <div className="app-shell">
        <aside className="rail">
          <div className="rail-top">
            <div className="rail-brand">
              <span className="logo-mark sm">CL</span>
              <div>
                <strong>CipherLink</strong>
                <span>{user.username}</span>
              </div>
            </div>
            <button type="button" className="text-btn" onClick={handleLogout}>
              Logout
            </button>
          </div>

          <div className="rail-section">
            <div className="rail-label">
              <span>People</span>
              <button type="button" className="text-btn" onClick={() => loadContacts()}>
                Refresh
              </button>
            </div>
            <ul className="people">
              {contacts.length === 0 ? (
                <li className="empty">No other users yet. Ask someone to register.</li>
              ) : (
                contacts.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      className={`person ${active === c.username ? "active" : ""}`}
                      onClick={() => setActive(c.username)}
                    >
                      <span className="avatar">{c.username.slice(0, 1).toUpperCase()}</span>
                      <span className="person-meta">
                        <span className="person-name">{c.username}</span>
                        <span className="person-sub">Encrypted chat</span>
                      </span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
          <div className="rail-foot">
            © {new Date().getFullYear()} CipherLink. All rights reserved.
          </div>
        </aside>

        <section className="workspace">
          <header className="workspace-head">
            <div>
              <h1>{active || "Select a conversation"}</h1>
              <p>{subtitle}</p>
            </div>
            <div className="status-chip">
              <i /> Connected
            </div>
          </header>

          <div className="thread">
            {error ? <div className="alert">{error}</div> : null}
            {!active ? (
              <div className="empty-thread">
                <h3>Your secure inbox</h3>
                <p>Pick a contact on the left to start a private conversation.</p>
              </div>
            ) : messages.length === 0 ? (
              <div className="empty-thread">
                <h3>No messages yet</h3>
                <p>
                  Say hello to <strong>{active}</strong>. It will be encrypted automatically.
                </p>
              </div>
            ) : (
              messages.map((m) => (
                <article key={m.id} className={`bubble ${m.mine ? "mine" : "theirs"}`}>
                  <span className="meta">
                    {m.mine ? "You" : m.sender} · {formatTime(m.created_at)}
                  </span>
                  <p>{m.text}</p>
                </article>
              ))
            )}
          </div>

          <form className="composer" onSubmit={handleSend}>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write a message…"
              disabled={!active || sending}
            />
            <button className="btn primary" type="submit" disabled={!active || sending || !text.trim()}>
              Send
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
