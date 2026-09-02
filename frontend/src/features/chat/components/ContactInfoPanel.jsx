import { useEffect, useState } from "react";
import { api } from "@/shared/api/client";
import { avatarHue, initials } from "../utils";

export default function ContactInfoPanel({
  active,
  chatMeta,
  chatMedia,
  onClose,
  onVoice,
  onVideo,
  onSearch,
  onOpenGallery,
  onStarred,
  onMute,
  onDisappear,
  onFavorite,
  onClear,
  onToast,
}) {
  const name = active.display_name || active.username;
  const muted = !!chatMeta?.muted;
  const disappear = Number(chatMeta?.disappear_seconds || 0);
  const [note, setNote] = useState("");
  const [editingNote, setEditingNote] = useState(false);
  const [about, setAbout] = useState("");

  useEffect(() => {
    const key = `cl-note-${active.username}`;
    setNote(localStorage.getItem(key) || "");
    setEditingNote(false);
    if (active.kind === "group") {
      setAbout("Group chat");
      return;
    }
    api
      .profile(active.username)
      .then((d) => setAbout(d.profile?.about || d.profile?.display_name || ""))
      .catch(() => setAbout(""));
  }, [active.username, active.kind]);

  function saveNote() {
    localStorage.setItem(`cl-note-${active.username}`, note.trim());
    setEditingNote(false);
    onToast?.("Note saved");
  }

  const mediaPreview = (chatMedia || []).filter((m) => m.msg_type === "image").slice(0, 4);
  const mediaCount = (chatMedia || []).length;

  function disappearLabel() {
    if (!disappear) return "Off";
    if (disappear <= 86400) return "24 hours";
    if (disappear <= 604800) return "7 days";
    return "90 days";
  }

  return (
    <div className="cl-contact-panel">
      <button type="button" className="cl-menu-scrim" aria-label="Close" onClick={onClose} />
      <aside className="cl-contact-sheet" role="dialog" aria-label="Contact info">
        <header className="cl-contact-sheet-top">
          <button type="button" className="cl-contact-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>

        <div className="cl-contact-hero">
          <span
            className="cl-contact-hero-avatar"
            style={{ background: `hsl(${avatarHue(active.username)} 55% 42%)` }}
          >
            {active.kind === "group" ? "G" : initials(name)}
          </span>
          <h2>{name}</h2>
          <p className="cl-contact-handle">@{active.username}</p>
        </div>

        {active.kind !== "group" ? (
          <div className="cl-contact-quick">
            <button type="button" onClick={onVoice}>
              <span className="cl-contact-quick-ico" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M8.2 4.8c.5-.5 1.3-.5 1.7 0l1.4 1.4c.4.4.5 1.1.2 1.6l-.8 1.3a1.4 1.4 0 0 0 .2 1.7l2.3 2.3a1.4 1.4 0 0 0 1.7.2l1.3-.8c.5-.3 1.2-.2 1.6.2l1.4 1.4c.5.5.5 1.3 0 1.7l-1.1 1.1c-.6.6-1.5.9-2.4.7-2.2-.4-4.8-2-7.1-4.3S5.4 9.2 5 7c-.2-.9.1-1.8.7-2.4l1.1-1.1Z" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
              </span>
              Voice
            </button>
            <button type="button" onClick={onVideo}>
              <span className="cl-contact-quick-ico" aria-hidden="true">
                <svg viewBox="0 0 24 24"><rect x="3.5" y="7" width="11.5" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.7" /><path d="M15 10.2 20.5 7.5v9L15 13.8v-3.6Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg>
              </span>
              Video
            </button>
            <button type="button" onClick={onSearch}>
              <span className="cl-contact-quick-ico" aria-hidden="true">
                <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M16.2 16.2 20 20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
              </span>
              Search
            </button>
          </div>
        ) : null}

        <section className="cl-contact-block cl-contact-notes">
          {editingNote ? (
            <div className="cl-contact-note-edit">
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add notes about this contact…"
                rows={3}
              />
              <div className="cl-contact-note-actions">
                <button type="button" onClick={() => setEditingNote(false)}>Cancel</button>
                <button type="button" className="primary" onClick={saveNote}>Save</button>
              </div>
            </div>
          ) : (
            <button type="button" className="cl-contact-note-row" onClick={() => setEditingNote(true)}>
              <span>{note || about || "Add notes about this contact."}</span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16.8V20h3.2L17.8 9.4l-3.2-3.2L4 16.8Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><path d="m13.4 7.4 3.2 3.2" stroke="currentColor" strokeWidth="1.6" /></svg>
            </button>
          )}
        </section>

        <section className="cl-contact-block">
          <button type="button" className="cl-contact-row media-head" onClick={() => onOpenGallery?.("media")}>
            <span className="cl-contact-row-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24"><rect x="4" y="6" width="11" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" /><rect x="8" y="8.5" width="11" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
            </span>
            <span className="cl-contact-row-text">
              <strong>Media, links and docs</strong>
            </span>
            <em>{mediaCount}</em>
          </button>
          {mediaPreview.length ? (
            <div className="cl-contact-media-strip">
              {mediaPreview.map((m) => (
                <button
                  key={m.message_id}
                  type="button"
                  className="cl-contact-media-thumb"
                  onClick={() => onOpenGallery?.("media")}
                >
                  <img src={api.mediaUrl(m.media_id)} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          ) : (
            <p className="cl-contact-empty">No media yet</p>
          )}
        </section>

        <section className="cl-contact-block list">
          <button type="button" className="cl-contact-row" onClick={onStarred}>
            <span className="cl-contact-row-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="m12 4.5 2.1 4.3 4.7.7-3.4 3.3.8 4.7L12 15.3 7.8 17.5l.8-4.7-3.4-3.3 4.7-.7L12 4.5Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
            </span>
            <span className="cl-contact-row-text"><strong>Starred messages</strong></span>
          </button>

          <div className="cl-contact-row">
            <span className="cl-contact-row-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M12 4.5a5.5 5.5 0 0 1 5.5 5.5v2.2l1.3 2.1H5.2L6.5 12.2V10A5.5 5.5 0 0 1 12 4.5Z" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M10 18.5a2 2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </span>
            <span className="cl-contact-row-text"><strong>Mute notifications</strong></span>
            <label className="cl-toggle">
              <input
                type="checkbox"
                checked={muted}
                onChange={(e) => onMute?.(e.target.checked)}
              />
              <span />
            </label>
          </div>

          <button
            type="button"
            className="cl-contact-row"
            onClick={() => onDisappear?.(disappear ? 0 : 86400)}
          >
            <span className="cl-contact-row-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M12 8v4l2.5 1.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </span>
            <span className="cl-contact-row-text">
              <strong>Disappearing messages</strong>
              <small>{disappearLabel()}</small>
            </span>
          </button>

          <div className="cl-contact-row static">
            <span className="cl-contact-row-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M12 3.5 18 6v5c0 4.2-2.7 7.5-6 9-3.3-1.5-6-4.8-6-9V6l6-2.5Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
            </span>
            <span className="cl-contact-row-text">
              <strong>Advanced chat privacy</strong>
              <small>Off</small>
            </span>
          </div>

          <div className="cl-contact-row static">
            <span className="cl-contact-row-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24"><rect x="6" y="10" width="12" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M9 10V8a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
            </span>
            <span className="cl-contact-row-text">
              <strong>Encryption</strong>
              <small>Messages are end-to-end style encrypted.</small>
            </span>
          </div>
        </section>

        <section className="cl-contact-block list">
          <button type="button" className="cl-contact-row" onClick={onFavorite}>
            <span className="cl-contact-row-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M12 20s-6.5-3.8-8.5-8A4.8 4.8 0 0 1 12 6.2 4.8 4.8 0 0 1 20.5 12c-2 4.2-8.5 8-8.5 8Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
            </span>
            <span className="cl-contact-row-text"><strong>Add to Favorites</strong></span>
          </button>
          <button type="button" className="cl-contact-row" onClick={() => onToast?.("Lists coming soon")}>
            <span className="cl-contact-row-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24"><rect x="5" y="6" width="10" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><rect x="8" y="8.5" width="10" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
            </span>
            <span className="cl-contact-row-text"><strong>Add to list</strong></span>
          </button>
          <button type="button" className="cl-contact-row danger" onClick={onClear}>
            <span className="cl-contact-row-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M8.5 12h7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
            </span>
            <span className="cl-contact-row-text"><strong>Clear chat</strong></span>
          </button>
        </section>
      </aside>
    </div>
  );
}
