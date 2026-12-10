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
        className="cl-nc-avatar"
        src={api.mediaUrl(contact.avatar_media_id)}
        alt=""
      />
    );
  }
  return (
    <span
      className="cl-nc-avatar"
      style={{
        background: `linear-gradient(145deg, hsl(${hue} 62% 52%), hsl(${(hue + 28) % 360} 58% 42%))`,
      }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

export default function NewChatModal({ open, contacts, onClose, onStartChat }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!open) return undefined;
    setQuery("");
    setSelected(null);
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

  const selectedContact =
    (contacts || []).find((c) => c.username === selected) || null;
  const canStart = Boolean(selectedContact);

  function handleClose() {
    setQuery("");
    setSelected(null);
    onClose?.();
  }

  function handleStart() {
    if (!selectedContact) return;
    onStartChat?.(selectedContact);
  }

  return (
    <div className="cl-modal cl-nc-modal" role="dialog" aria-modal="true" aria-labelledby="cl-nc-title">
      <button type="button" className="cl-menu-scrim cl-nc-scrim" onClick={handleClose} aria-label="Close" />

      <div className="cl-nc-panel">
        <aside className="cl-nc-hero">
          <button type="button" className="cl-nc-back" onClick={handleClose} aria-label="Close new chat">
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

          <div className="cl-nc-hero-copy">
            <h2 id="cl-nc-title">
              New <span>chat</span>
            </h2>
            <p>
              Start a private conversation
              <br />
              with someone from your contacts.
            </p>
          </div>

          <div className="cl-nc-illustration" aria-hidden="true">
            <span className="cl-nc-blob cl-nc-blob-a" />
            <span className="cl-nc-blob cl-nc-blob-b" />
            <span className="cl-nc-blob cl-nc-blob-c" />
            <div className="cl-nc-bubbles">
              <span className="cl-nc-bubble b1" />
              <span className="cl-nc-bubble b2" />
              <span className="cl-nc-dot d1" />
              <span className="cl-nc-dot d2" />
              <span className="cl-nc-dot d3" />
            </div>
          </div>

          <p className="cl-nc-quote">
            Good conversations
            <br />
            make better days ♡
          </p>
        </aside>

        <div className="cl-nc-card">
          <div className="cl-nc-search">
            <SearchIcon />
            <label className="sr-only" htmlFor="cl-nc-search">
              Search people
            </label>
            <input
              id="cl-nc-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (canStart) handleStart();
                }
              }}
              placeholder="Search people..."
              autoComplete="off"
              spellCheck={false}
              autoFocus
            />
            {query ? (
              <button
                type="button"
                className="cl-nc-search-clear"
                onClick={() => setQuery("")}
                aria-label="Clear search"
              >
                ✕
              </button>
            ) : null}
          </div>

          <div className="cl-nc-list" role="listbox" aria-label="Contacts" aria-multiselectable="false">
            {filtered.map((c) => {
              const name = c.display_name || c.username;
              const isSelected = selected === c.username;
              return (
                <button
                  key={c.id || c.username}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`cl-nc-row${isSelected ? " selected" : ""}`}
                  onClick={() => setSelected(c.username)}
                >
                  <ContactAvatar contact={c} />
                  <span className="cl-nc-name">{name}</span>
                  <span className={`cl-nc-check${isSelected ? " on" : ""}`} aria-hidden="true">
                    {isSelected ? (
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
                </button>
              );
            })}
            {!filtered.length ? (
              <p className="cl-nc-empty" role="status">
                {contacts?.length ? "No people found" : "No other users yet."}
              </p>
            ) : null}
          </div>

          <button
            type="button"
            className="cl-nc-submit"
            disabled={!canStart}
            onClick={handleStart}
          >
            <span>Start chat</span>
            <svg className="cl-nc-arrow" viewBox="0 0 24 24" aria-hidden="true">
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
      </div>
    </div>
  );
}
