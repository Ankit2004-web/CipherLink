export default function ChatOverflowMenu({
  muted,
  isSelf = false,
  onClose,
  onContactInfo,
  onSearch,
  onSelectMessages,
  onMute,
  onDisappear,
  onFavorite,
  onAddToList,
  onCloseChat,
  onSendCallLink,
  onGroupCall,
  onReport,
  onBlock,
  onClearChat,
  onDeleteChat,
}) {
  return (
    <div className="cl-overflow">
      <button type="button" className="cl-menu-scrim soft" aria-label="Close menu" onClick={onClose} />
      <div className="cl-overflow-menu" role="menu">
        <section>
          <button type="button" role="menuitem" onClick={onContactInfo}>
            <span className="cl-overflow-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M12 10.5V17M12 7.5h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            </span>
            {isSelf ? "Chat info" : "Contact info"}
          </button>
          <button type="button" role="menuitem" onClick={onSearch}>
            <span className="cl-overflow-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.7" /><path d="M16.2 16.2 20 20" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
            </span>
            Search
          </button>
          <button type="button" role="menuitem" onClick={onSelectMessages}>
            <span className="cl-overflow-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="m8.2 12 2.4 2.4 5.2-5.2" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
            Select messages
          </button>
          <button type="button" role="menuitem" className="has-chevron" onClick={onMute}>
            <span className="cl-overflow-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M12 4.5a5.5 5.5 0 0 1 5.5 5.5v2.2l1.3 2.1H5.2L6.5 12.2V10A5.5 5.5 0 0 1 12 4.5Z" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M10 18.5a2 2 0 0 0 4 0M5 5l14 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </span>
            <span>{muted ? "Unmute notifications" : "Mute notifications"}</span>
            <span className="cl-overflow-chevron" aria-hidden="true">›</span>
          </button>
          <button type="button" role="menuitem" onClick={onDisappear}>
            <span className="cl-overflow-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="12 8" /><path d="M12 8v4l2.5 1.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </span>
            Disappearing messages
          </button>
          <button type="button" role="menuitem" onClick={onFavorite}>
            <span className="cl-overflow-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M12 20s-6.5-3.8-8.5-8A4.8 4.8 0 0 1 12 6.2 4.8 4.8 0 0 1 20.5 12c-2 4.2-8.5 8-8.5 8Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
            </span>
            Add to Favorites
          </button>
          <button type="button" role="menuitem" onClick={onAddToList}>
            <span className="cl-overflow-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24"><rect x="4.5" y="5" width="15" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" /><circle cx="9" cy="10" r="1.6" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M12.5 9.5h4M12.5 12.5h4M7.5 15.5h9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
            </span>
            Add to list
          </button>
          <button type="button" role="menuitem" onClick={onCloseChat}>
            <span className="cl-overflow-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="m9 9 6 6M15 9l-6 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
            </span>
            Close chat
          </button>
        </section>

        {!isSelf ? (
          <section>
            <button type="button" role="menuitem" onClick={onSendCallLink}>
              <span className="cl-overflow-ico" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M10 13a4 4 0 0 0 5.7.4l2-2a4 4 0 0 0-5.6-5.6l-1.1 1.1" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><path d="M14 11a4 4 0 0 0-5.7-.4l-2 2a4 4 0 0 0 5.6 5.6l1.1-1.1" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
              </span>
              Send call link
            </button>
            <button type="button" role="menuitem" onClick={onGroupCall}>
              <span className="cl-overflow-ico" aria-hidden="true">
                <svg viewBox="0 0 24 24"><circle cx="9" cy="9" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M4.8 17c.6-2.2 2.3-3.4 4.2-3.4s3.6 1.2 4.2 3.4M16 8v5M13.5 10.5H18.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
              </span>
              New group call
            </button>
          </section>
        ) : null}

        <section>
          {!isSelf ? (
            <>
              <button type="button" role="menuitem" onClick={onReport}>
                <span className="cl-overflow-ico" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="M8 18V8.5l2.2 1.4L12.5 8l2.3 1.9L17 8.5V18H8Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><path d="M7 18h11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                </span>
                Report
              </button>
              <button type="button" role="menuitem" onClick={onBlock}>
                <span className="cl-overflow-ico" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="m6.5 6.5 11 11" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
                </span>
                Block
              </button>
            </>
          ) : null}
          <button type="button" role="menuitem" onClick={onClearChat}>
            <span className="cl-overflow-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M8.5 12h7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
            </span>
            Clear chat
          </button>
          <button type="button" role="menuitem" onClick={onDeleteChat}>
            <span className="cl-overflow-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M8 8h8l-.7 11.2a1.5 1.5 0 0 1-1.5 1.4h-3.6a1.5 1.5 0 0 1-1.5-1.4L8 8Z" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M6.5 8h11M10 8V6.5A1.5 1.5 0 0 1 11.5 5h1A1.5 1.5 0 0 1 14 6.5V8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </span>
            Delete chat
          </button>
        </section>
      </div>
    </div>
  );
}
