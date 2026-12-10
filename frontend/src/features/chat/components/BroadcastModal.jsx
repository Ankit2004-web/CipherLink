import { useEffect, useMemo, useState } from "react";
import { api } from "@/shared/api/client";
import { avatarHue, initials } from "../utils";
import { SearchIcon } from "@/shared/icons";

function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .trim();
}

function ContactAvatar({ contact }) {
  const name = contact.display_name || contact.username;
  const hue = avatarHue(contact.username);
  if (contact.avatar_media_id) {
    return (
      <img
        className="cl-bc-avatar"
        src={api.mediaUrl(contact.avatar_media_id)}
        alt=""
      />
    );
  }
  return (
    <span
      className="cl-bc-avatar"
      style={{
        background: `linear-gradient(145deg, hsl(${hue} 62% 52%), hsl(${(hue + 28) % 360} 58% 42%))`,
      }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

export default function BroadcastModal({
  open,
  contacts,
  text,
  setText,
  targets,
  setTargets,
  onClose,
  onSubmit,
}) {
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    setQuery("");
    setBusy(false);
    return undefined;
  }, [open]);

  const filtered = useMemo(() => {
    const list = contacts || [];
    const q = normalize(query);
    if (!q) {
      return [...list].sort((a, b) =>
        String(a.display_name || a.username || "").localeCompare(
          String(b.display_name || b.username || ""),
          undefined,
          { sensitivity: "base" }
        )
      );
    }
    return list
      .filter((c) => {
        const name = normalize(c.display_name);
        const user = normalize(c.username);
        return name.includes(q) || user.includes(q);
      })
      .sort((a, b) =>
        String(a.display_name || a.username || "").localeCompare(
          String(b.display_name || b.username || ""),
          undefined,
          { sensitivity: "base" }
        )
      );
  }, [contacts, query]);

  if (!open) return null;

  const selectedCount = (targets || []).length;
  // Match prior validation: disable only when no recipients; message uses HTML `required`.
  const canSend = selectedCount > 0 && !busy;

  function toggleTarget(username) {
    setTargets((prev) =>
      prev.includes(username) ? prev.filter((u) => u !== username) : [...prev, username]
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!canSend) return;
    setBusy(true);
    try {
      await onSubmit?.(e);
    } finally {
      setBusy(false);
    }
  }

  function handleClose() {
    setQuery("");
    onClose?.();
  }

  return (
    <div className="cl-modal cl-bc-modal" role="dialog" aria-modal="true" aria-labelledby="cl-bc-title">
      <button type="button" className="cl-menu-scrim cl-bc-scrim" onClick={handleClose} aria-label="Close" />

      <form className="cl-bc-panel" onSubmit={handleSubmit}>
        <aside className="cl-bc-hero">
          <button type="button" className="cl-bc-back" onClick={handleClose} aria-label="Close broadcast">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M15.5 5.5 9 12l6.5 6.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <div className="cl-bc-hero-copy">
            <h2 id="cl-bc-title">
              Broadcast
              <span> list</span>
            </h2>
            <p>Send a single message to multiple people.</p>
          </div>

          <div className="cl-bc-illustration" aria-hidden="true">
            <span className="cl-bc-blob cl-bc-blob-a" />
            <span className="cl-bc-blob cl-bc-blob-b" />
            <span className="cl-bc-blob cl-bc-blob-c" />
            <div className="cl-bc-art">
              <span className="cl-bc-orbit o1" />
              <span className="cl-bc-orbit o2" />
              <span className="cl-bc-megaphone">
                <svg viewBox="0 0 24 24">
                  <path
                    d="M4.5 14.5v-5L19 5.5v13L4.5 14.5Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M4.5 9.5v5c0 1.4 1.1 2.5 2.5 2.5h.8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span className="cl-bc-person p1" />
              <span className="cl-bc-person p2" />
              <span className="cl-bc-person p3" />
              <span className="cl-bc-dot d1" />
              <span className="cl-bc-dot d2" />
              <span className="cl-bc-dot d3" />
            </div>
          </div>

          <p className="cl-bc-quote">
            A single message
            <br />
            can reach many ♡
          </p>
        </aside>

        <div className="cl-bc-card">
          <div className="cl-bc-card-head">
            <div>
              <h3>Broadcast list</h3>
              <p>Select multiple people to add to your broadcast list.</p>
            </div>
            <div className="cl-bc-head-actions">
              <span className="cl-bc-count" aria-live="polite">
                {selectedCount} selected
              </span>
              <button type="button" className="cl-bc-close" onClick={handleClose} aria-label="Close">
                ✕
              </button>
            </div>
          </div>

          <label className="cl-bc-message">
            <span className="sr-only">Broadcast message</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Message to many chats"
              required
              rows={2}
            />
          </label>

          <div className="cl-bc-search">
            <SearchIcon />
            <label className="sr-only" htmlFor="cl-bc-search">
              Search people
            </label>
            <input
              id="cl-bc-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.preventDefault();
              }}
              placeholder="Search people..."
              autoComplete="off"
              spellCheck={false}
            />
            {query ? (
              <button
                type="button"
                className="cl-bc-search-clear"
                onClick={() => setQuery("")}
                aria-label="Clear search"
              >
                ✕
              </button>
            ) : null}
          </div>

          <div className="cl-bc-list" role="listbox" aria-label="Contacts" aria-multiselectable="true">
            {filtered.map((c) => {
              const name = c.display_name || c.username;
              const checked = targets.includes(c.username);
              return (
                <button
                  key={c.id || c.username}
                  type="button"
                  role="option"
                  aria-selected={checked}
                  className={`cl-bc-row${checked ? " selected" : ""}`}
                  onClick={() => toggleTarget(c.username)}
                >
                  <span className={`cl-bc-check${checked ? " on" : ""}`} aria-hidden="true">
                    {checked ? (
                      <svg viewBox="0 0 24 24">
                        <path
                          d="M5.5 12.5 10 17l8.5-9"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ) : null}
                  </span>
                  <ContactAvatar contact={c} />
                  <span className="cl-bc-name">{name}</span>
                </button>
              );
            })}
            {!filtered.length ? (
              <p className="cl-bc-empty" role="status">
                {contacts?.length ? "No people found" : "No other users yet."}
              </p>
            ) : null}
          </div>

          <button type="submit" className="cl-bc-submit" disabled={!canSend}>
            <span>{busy ? "Sending…" : "Send broadcast →"}</span>
            <svg className="cl-bc-arrow" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M5 12h12.5M13 6.5 18.5 12 13 17.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </form>
    </div>
  );
}
