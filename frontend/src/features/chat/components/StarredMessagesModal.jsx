import { useMemo } from "react";
import { api } from "@/shared/api/client";
import { avatarHue, dayKey, formatClock, formatDayLabel, initials } from "../utils";
import { StarOutlineIcon } from "@/shared/icons";

function ContactAvatar({ contact, username, displayName }) {
  const name = displayName || username || "?";
  const hue = avatarHue(username || name);
  if (contact?.avatar_media_id) {
    return (
      <img
        className="cl-sm-avatar"
        src={api.mediaUrl(contact.avatar_media_id)}
        alt=""
      />
    );
  }
  return (
    <span
      className="cl-sm-avatar"
      style={{
        background: `linear-gradient(145deg, hsl(${hue} 62% 52%), hsl(${(hue + 28) % 360} 58% 42%))`,
      }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

function formatCardStamp(iso) {
  const day = formatDayLabel(iso);
  const clock = formatClock(iso);
  if (day && clock) return `${day}, ${clock}`;
  return day || clock || "";
}

function buildSections(messages) {
  const sections = [];
  let currentKey = null;
  let current = null;
  for (const m of messages || []) {
    const key = dayKey(m.created_at) || "unknown";
    if (key !== currentKey) {
      currentKey = key;
      current = {
        key,
        label: formatDayLabel(m.created_at) || "Saved",
        items: [],
      };
      sections.push(current);
    }
    current.items.push(m);
  }
  return sections;
}

export default function StarredMessagesModal({
  open,
  messages,
  contacts,
  onClose,
  onOpenMessage,
}) {
  const contactByUser = useMemo(() => {
    const map = new Map();
    for (const c of contacts || []) {
      if (c?.username) map.set(c.username, c);
    }
    return map;
  }, [contacts]);

  const sections = useMemo(() => buildSections(messages), [messages]);
  const count = (messages || []).length;

  if (!open) return null;

  return (
    <div
      className="cl-modal cl-sm-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cl-sm-title"
    >
      <button
        type="button"
        className="cl-menu-scrim cl-sm-scrim"
        onClick={onClose}
        aria-label="Close"
      />

      <div className="cl-sm-shell">
        <div className="cl-sm-glow" aria-hidden="true" />
        <div className="cl-sm-stars" aria-hidden="true">
          <span className="s1" />
          <span className="s2" />
          <span className="s3" />
        </div>

        <div className="cl-sm-canvas">
          <header className="cl-sm-header">
            <button
              type="button"
              className="cl-sm-back"
              onClick={onClose}
              aria-label="Close starred messages"
            >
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

            <div className="cl-sm-brand">
              <div className="cl-sm-emblem" aria-hidden="true">
                <StarOutlineIcon />
              </div>
              <div className="cl-sm-titles">
                <h2 id="cl-sm-title">Starred messages</h2>
                <p>Keep the messages that matter close.</p>
              </div>
            </div>
          </header>

          <div className="cl-sm-meta">
            <span className="cl-sm-count">
              {count} saved {count === 1 ? "message" : "messages"}
            </span>
          </div>

          <div className="cl-sm-scroll">
            {count ? (
              sections.map((section) => (
                <section key={section.key} className="cl-sm-section">
                  <div className="cl-sm-day">
                    <span>{section.label}</span>
                    <i />
                  </div>
                  <div className="cl-sm-cards">
                    {section.items.map((m) => {
                      const peer = contactByUser.get(m.contact);
                      const name = m.display_name || m.contact;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          className="cl-sm-card"
                          onClick={() => onOpenMessage?.(m)}
                        >
                          <div className="cl-sm-card-top">
                            <ContactAvatar
                              contact={peer}
                              username={m.contact}
                              displayName={name}
                            />
                            <div className="cl-sm-card-head">
                              <strong>{name}</strong>
                              <time dateTime={m.created_at}>
                                {formatCardStamp(m.created_at)}
                              </time>
                            </div>
                            <span className="cl-sm-star" title="Starred" aria-hidden="true">
                              <StarOutlineIcon />
                            </span>
                          </div>

                          <p className="cl-sm-text">{m.text}</p>

                          <span className="cl-sm-context">
                            From {name}&apos;s chat
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))
            ) : (
              <div className="cl-sm-empty" role="status">
                <div className="cl-sm-empty-star" aria-hidden="true">
                  <StarOutlineIcon />
                </div>
                <h3>No starred messages yet</h3>
                <p>Save important messages and they&apos;ll appear here.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
