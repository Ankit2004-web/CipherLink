import { useEffect, useState } from "react";
import { api } from "@/shared/api/client";
import { avatarHue, initials } from "@/features/chat/utils";

export default function StatusPanel() {
  const [statuses, setStatuses] = useState([]);
  const [text, setText] = useState("");
  const [active, setActive] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    const data = await api.statuses();
    setStatuses(data.statuses || []);
  }

  useEffect(() => {
    load().catch((e) => setError(e.message));
    const t = setInterval(() => load().catch(() => {}), 8000);
    return () => clearInterval(t);
  }, []);

  async function publish(e) {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      await api.createStatus({ kind: "text", body: text.trim() });
      setText("");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="cl-status-panel">
      <header className="cl-panel-header">
        <h2>Status</h2>
        <p>Updates disappear after 24 hours.</p>
      </header>

      <form className="cl-status-compose" onSubmit={publish}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Share a status update…"
          maxLength={280}
        />
        <button type="submit">Post</button>
      </form>

      {error ? <p className="cl-error">{error}</p> : null}

      <div className="cl-status-list">
        {statuses.map((s) => (
          <button
            key={s.user_id}
            type="button"
            className={`cl-status-ring${s.mine ? " mine" : ""}`}
            onClick={() => setActive(s)}
          >
            <span
              className="cl-avatar"
              style={{ background: `hsl(${avatarHue(s.username)} 55% 42%)` }}
            >
              {initials(s.display_name || s.username)}
            </span>
            <div>
              <strong>{s.mine ? "My status" : s.display_name || s.username}</strong>
              <span>{s.items.length} update{s.items.length === 1 ? "" : "s"}</span>
            </div>
          </button>
        ))}
        {!statuses.length ? <p className="cl-empty-hint">No status updates yet.</p> : null}
      </div>

      {active ? (
        <div className="cl-status-viewer">
          <button type="button" className="cl-menu-scrim" onClick={() => setActive(null)} />
          <div className="cl-status-card">
            <h3>{active.display_name || active.username}</h3>
            {active.items.map((item) => (
              <div key={item.id} className="cl-status-item">
                {item.kind === "image" && item.media_id ? (
                  <img src={api.mediaUrl(item.media_id)} alt="" />
                ) : (
                  <p>{item.body}</p>
                )}
                <small>{new Date(item.created_at).toLocaleString()}</small>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
