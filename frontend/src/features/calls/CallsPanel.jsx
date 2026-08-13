import { useEffect, useState } from "react";
import { api } from "@/shared/api/client";
import { formatTime } from "@/features/chat/utils";

export default function CallsPanel({ onCall }) {
  const [calls, setCalls] = useState([]);
  const [contacts, setContacts] = useState([]);

  useEffect(() => {
    api.callHistory().then((d) => setCalls(d.calls || [])).catch(() => {});
    api.contacts().then((d) => setContacts(d.contacts || [])).catch(() => {});
  }, []);

  return (
    <div className="cl-calls-panel">
      <header className="cl-panel-header">
        <h2>Calls</h2>
        <p>Voice & video over encrypted signaling.</p>
      </header>

      <div className="cl-call-contacts">
        {contacts.map((c) => (
          <div key={c.id} className="cl-call-contact-row">
            <strong>{c.display_name || c.username}</strong>
            <div>
              <button type="button" onClick={() => onCall?.(c.username, "audio")}>Voice</button>
              <button type="button" onClick={() => onCall?.(c.username, "video")}>Video</button>
            </div>
          </div>
        ))}
      </div>

      <h3 className="cl-section-label">Recent</h3>
      <div className="cl-call-history">
        {calls.map((c) => (
          <div key={c.id} className="cl-call-row">
            <div>
              <strong>{c.caller} → {c.callee}</strong>
              <span>{c.media} · {c.status}</span>
            </div>
            <time>{formatTime(c.started_at)}</time>
          </div>
        ))}
        {!calls.length ? <p className="cl-empty-hint">No calls yet.</p> : null}
      </div>
    </div>
  );
}
