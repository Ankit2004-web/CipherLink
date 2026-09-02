import { useEffect, useMemo, useState } from "react";
import { api } from "@/shared/api/client";
import { avatarHue, formatTime, initials } from "@/features/chat/utils";

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M8.2 4.8c.5-.5 1.3-.5 1.7 0l1.4 1.4c.4.4.5 1.1.2 1.6l-.8 1.3a1.4 1.4 0 0 0 .2 1.7l2.3 2.3a1.4 1.4 0 0 0 1.7.2l1.3-.8c.5-.3 1.2-.2 1.6.2l1.4 1.4c.5.5.5 1.3 0 1.7l-1.1 1.1c-.6.6-1.5.9-2.4.7-2.2-.4-4.8-2-7.1-4.3S5.4 9.2 5 7c-.2-.9.1-1.8.7-2.4l1.1-1.1Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  );
}

function VideoIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3.5" y="7" width="11.5" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M15 10.2 20 7.5v9l-5-2.7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

function CallArrow({ outgoing, missed }) {
  return (
    <svg className={`cl-wa-call-arrow${missed ? " missed" : ""}${outgoing ? " out" : " in"}`} viewBox="0 0 16 16" aria-hidden="true">
      {outgoing ? (
        <path d="M4 12 12 4M6.2 4H12v5.8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M12 4 4 12M9.8 12H4V6.2" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

export default function CallsPanel({ user, onCall }) {
  const [calls, setCalls] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    api.callHistory().then((d) => setCalls(d.calls || [])).catch(() => {});
    api.contacts().then((d) => setContacts(d.contacts || [])).catch(() => {});
  }, []);

  const me = user?.username || "";

  const filteredContacts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        (c.username || "").toLowerCase().includes(q) ||
        (c.display_name || "").toLowerCase().includes(q)
    );
  }, [contacts, query]);

  function peerOf(call) {
    if (call.caller === me) return call.callee;
    return call.caller;
  }

  return (
    <div className="cl-wa-calls">
      <header className="cl-wa-pane-top">
        <h2>Calls</h2>
        <div className="cl-wa-pane-actions">
          <button type="button" className="cl-icon-btn" title="New call" aria-label="New call" onClick={() => setPickerOpen(true)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8.2 4.8c.5-.5 1.3-.5 1.7 0l1.4 1.4c.4.4.5 1.1.2 1.6l-.8 1.3a1.4 1.4 0 0 0 .2 1.7l2.3 2.3a1.4 1.4 0 0 0 1.7.2l1.3-.8c.5-.3 1.2-.2 1.6.2l1.4 1.4c.5.5.5 1.3 0 1.7l-1.1 1.1c-.6.6-1.5.9-2.4.7-2.2-.4-4.8-2-7.1-4.3S5.4 9.2 5 7c-.2-.9.1-1.8.7-2.4l1.1-1.1Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M17.5 5.5v4M15.5 7.5h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>

      <button type="button" className="cl-wa-create-call" onClick={() => setPickerOpen(true)}>
        <span className="cl-wa-create-call-ico">
          <PhoneIcon />
        </span>
        <span>
          <strong>Create call link</strong>
          <small>Share a link for your CipherLink call</small>
        </span>
      </button>

      <h3 className="cl-wa-section">Recent</h3>

      <div className="cl-wa-list">
        {calls.map((c) => {
          const peer = peerOf(c);
          const outgoing = c.caller === me;
          const missed = c.status === "reject" || c.status === "ringing";
          const media = c.media === "video" ? "video" : "audio";
          return (
            <div key={c.id || `${c.started_at}-${peer}`} className="cl-wa-row">
              <span className="cl-wa-avatar" style={{ background: `hsl(${avatarHue(peer)} 55% 42%)` }}>
                {initials(peer)}
              </span>
              <div className="cl-wa-row-main">
                <strong className={missed ? "missed" : ""}>{peer}</strong>
                <span className="cl-wa-row-sub">
                  <CallArrow outgoing={outgoing} missed={missed} />
                  {formatTime(c.started_at)}
                  {" · "}
                  {media}
                  {c.status && c.status !== "active" ? ` · ${c.status}` : ""}
                </span>
              </div>
              <button
                type="button"
                className="cl-wa-redial"
                title={media === "video" ? "Video call" : "Voice call"}
                aria-label={media === "video" ? "Video call" : "Voice call"}
                onClick={() => onCall?.(peer, media)}
              >
                {media === "video" ? <VideoIcon /> : <PhoneIcon />}
              </button>
            </div>
          );
        })}
        {!calls.length ? (
          <div className="cl-wa-empty">
            <p>No recent calls</p>
            <button type="button" className="cl-wa-empty-btn" onClick={() => setPickerOpen(true)}>
              Start a call
            </button>
          </div>
        ) : null}
      </div>

      {pickerOpen ? (
        <div className="cl-wa-picker">
          <button type="button" className="cl-menu-scrim" aria-label="Close" onClick={() => setPickerOpen(false)} />
          <div className="cl-wa-picker-sheet">
            <header>
              <h3>Select contact</h3>
              <button type="button" onClick={() => setPickerOpen(false)} aria-label="Close">✕</button>
            </header>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or username"
              autoFocus
            />
            <div className="cl-wa-picker-list">
              {filteredContacts.map((c) => (
                <div key={c.id} className="cl-wa-row">
                  <span className="cl-wa-avatar" style={{ background: `hsl(${avatarHue(c.username)} 55% 42%)` }}>
                    {initials(c.display_name || c.username)}
                  </span>
                  <div className="cl-wa-row-main">
                    <strong>{c.display_name || c.username}</strong>
                    <span className="cl-wa-row-sub">@{c.username}</span>
                  </div>
                  <button type="button" className="cl-wa-redial" title="Voice" onClick={() => { setPickerOpen(false); onCall?.(c.username, "audio"); }}>
                    <PhoneIcon />
                  </button>
                  <button type="button" className="cl-wa-redial" title="Video" onClick={() => { setPickerOpen(false); onCall?.(c.username, "video"); }}>
                    <VideoIcon />
                  </button>
                </div>
              ))}
              {!filteredContacts.length ? <p className="cl-empty-hint">No contacts found</p> : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
