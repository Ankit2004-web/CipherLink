import { useEffect, useMemo, useState } from "react";
import { api } from "@/shared/api/client";
import { usePreviewSandbox } from "@/features/chat/components/ai-theme/preview/PreviewSandbox.jsx";
import { avatarHue, formatTime, initials } from "@/features/chat/utils";

export default function StatusPanel({ user }) {
  const preview = usePreviewSandbox();
  const [statuses, setStatuses] = useState(() => preview?.statuses || []);
  const [text, setText] = useState("");
  const [composeOpen, setComposeOpen] = useState(false);
  const [active, setActive] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [error, setError] = useState("");

  async function load() {
    if (preview?.enabled) {
      setStatuses(preview.statuses || []);
      return;
    }
    const data = await api.statuses();
    setStatuses(data.statuses || []);
  }

  useEffect(() => {
    load().catch((e) => setError(e.message));
    if (preview?.enabled) return undefined;
    const t = setInterval(() => load().catch(() => {}), 8000);
    return () => clearInterval(t);
  }, [preview]);

  const mine = useMemo(() => statuses.find((s) => s.mine), [statuses]);
  const others = useMemo(() => statuses.filter((s) => !s.mine), [statuses]);

  async function publish(e) {
    e.preventDefault();
    if (!text.trim()) return;
    if (preview?.enabled) {
      setText("");
      setComposeOpen(false);
      return;
    }
    try {
      await api.createStatus({ kind: "text", body: text.trim() });
      setText("");
      setComposeOpen(false);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  function openStatus(s, index = 0) {
    setActive(s);
    setActiveIndex(index);
  }

  function nextItem() {
    if (!active) return;
    if (activeIndex < active.items.length - 1) setActiveIndex((i) => i + 1);
    else setActive(null);
  }

  function prevItem() {
    if (!active) return;
    if (activeIndex > 0) setActiveIndex((i) => i - 1);
    else setActive(null);
  }

  const currentItem = active?.items?.[activeIndex];
  const meName = user?.username || "You";

  return (
    <div className="cl-wa-status">
      <header className="cl-wa-pane-top">
        <h2>Status</h2>
      </header>

      {error ? <p className="cl-error">{error}</p> : null}

      <button
        type="button"
        className="cl-wa-my-status"
        onClick={() => (mine ? openStatus(mine) : setComposeOpen(true))}
      >
        <span className="cl-wa-status-avatar-wrap mine">
          <span className="cl-wa-avatar" style={{ background: `hsl(${avatarHue(meName)} 55% 42%)` }}>
            {initials(mine?.display_name || meName)}
          </span>
          <span className="cl-wa-status-plus" aria-hidden="true">+</span>
        </span>
        <span className="cl-wa-row-main">
          <strong>My status</strong>
          <span className="cl-wa-row-sub">
            {mine?.items?.length
              ? `${mine.items.length} update${mine.items.length === 1 ? "" : "s"} · tap to view`
              : "Tap to add status update"}
          </span>
        </span>
      </button>

      {others.length ? (
        <>
          <h3 className="cl-wa-section">Recent updates</h3>
          <div className="cl-wa-list">
            {others.map((s) => (
              <button
                key={s.user_id}
                type="button"
                className="cl-wa-row as-btn"
                onClick={() => openStatus(s)}
              >
                <span className="cl-wa-status-avatar-wrap unread">
                  <span className="cl-wa-avatar" style={{ background: `hsl(${avatarHue(s.username)} 55% 42%)` }}>
                    {initials(s.display_name || s.username)}
                  </span>
                </span>
                <span className="cl-wa-row-main">
                  <strong>{s.display_name || s.username}</strong>
                  <span className="cl-wa-row-sub">
                    {s.items?.[0]?.created_at ? formatTime(s.items[0].created_at) : `${s.items?.length || 0} updates`}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="cl-wa-empty soft">
          <p>No status updates yet</p>
          <small>Status from your contacts will appear here</small>
        </div>
      )}

      <div className="cl-wa-fab-stack">
        <button type="button" className="cl-wa-fab secondary" title="Text status" aria-label="Text status" onClick={() => setComposeOpen(true)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 19h3.2L18.2 9l-3.2-3.2L5 15.8V19Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M13.8 7.2 16.8 10.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
        <button type="button" className="cl-wa-fab" title="New status" aria-label="New status" onClick={() => setComposeOpen(true)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 7v10M7 12h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {composeOpen ? (
        <div className="cl-wa-picker">
          <button type="button" className="cl-menu-scrim" aria-label="Close" onClick={() => setComposeOpen(false)} />
          <form className="cl-wa-picker-sheet" onSubmit={publish}>
            <header>
              <h3>Text status</h3>
              <button type="button" onClick={() => setComposeOpen(false)} aria-label="Close">✕</button>
            </header>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type a status…"
              maxLength={280}
              rows={5}
              autoFocus
            />
            <button type="submit" className="cl-wa-primary-btn" disabled={!text.trim()}>
              Post
            </button>
          </form>
        </div>
      ) : null}

      {active && currentItem ? (
        <div className="cl-wa-status-viewer">
          <button type="button" className="cl-menu-scrim dark" onClick={() => setActive(null)} aria-label="Close" />
          <div className="cl-wa-status-stage">
            <div className="cl-wa-status-progress">
              {active.items.map((item, i) => (
                <span key={item.id} className={i <= activeIndex ? "on" : ""} />
              ))}
            </div>
            <div className="cl-wa-status-head">
              <span className="cl-wa-avatar sm" style={{ background: `hsl(${avatarHue(active.username || meName)} 55% 42%)` }}>
                {initials(active.display_name || active.username || meName)}
              </span>
              <div>
                <strong>{active.mine ? "My status" : active.display_name || active.username}</strong>
                <small>{formatTime(currentItem.created_at)}</small>
              </div>
              <button type="button" onClick={() => setActive(null)} aria-label="Close">✕</button>
            </div>
            <button type="button" className="cl-wa-status-nav prev" onClick={prevItem} aria-label="Previous" />
            <button type="button" className="cl-wa-status-nav next" onClick={nextItem} aria-label="Next" />
            <div className="cl-wa-status-body">
              {currentItem.kind === "image" && currentItem.media_id ? (
                <img src={api.mediaUrl(currentItem.media_id)} alt="" />
              ) : (
                <p>{currentItem.body}</p>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
