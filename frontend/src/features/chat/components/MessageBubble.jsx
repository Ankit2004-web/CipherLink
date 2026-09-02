import { formatClock } from "../utils";
import { api } from "@/shared/api/client";

function Ticks({ status, mine }) {
  if (!mine) return null;
  const read = status === "read";
  const double = status === "delivered" || status === "read";
  return (
    <span className={`cl-ticks${read ? " read" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 16 11" width="16" height="11">
        <path
          d="M1.1 5.8 3.7 8.4 9.8 1.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {double ? (
          <path
            d="M5.4 5.8 8 8.4 14.1 1.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
      </svg>
    </span>
  );
}

export default function MessageBubble({ msg, onContext }) {
  const mediaSrc = msg.media_id ? api.mediaUrl(msg.media_id) : null;

  return (
    <div
      className={`cl-msg ${msg.mine ? "mine" : "theirs"}${msg.deleted ? " deleted" : ""}`}
      onContextMenu={
        onContext
          ? (e) => {
              e.preventDefault();
              onContext(msg, e.clientX, e.clientY);
            }
          : undefined
      }
      onDoubleClick={
        onContext ? (e) => onContext(msg, e.clientX, e.clientY) : undefined
      }
    >
      {msg.forwarded ? <div className="cl-msg-forwarded">Forwarded</div> : null}
      {msg.reply_preview ? (
        <div className="cl-msg-reply-quote">
          <span className="cl-msg-reply-label">Reply</span>
          <span className="cl-msg-reply-text">{msg.reply_preview}</span>
        </div>
      ) : null}

      {msg.msg_type === "image" && mediaSrc && !msg.deleted ? (
        <a href={mediaSrc} target="_blank" rel="noreferrer" className="cl-msg-media">
          <img src={mediaSrc} alt={msg.media_name || "image"} />
        </a>
      ) : null}

      {msg.msg_type === "audio" && mediaSrc && !msg.deleted ? (
        <audio className="cl-msg-audio" controls src={mediaSrc} />
      ) : null}

      {msg.msg_type === "file" && mediaSrc && !msg.deleted ? (
        <a className="cl-msg-file" href={mediaSrc} download={msg.media_name}>
          📎 {msg.media_name || "File"}
          {msg.media_size ? <small>{Math.round(msg.media_size / 1024)} KB</small> : null}
        </a>
      ) : null}

      {msg.msg_type === "sticker" && !msg.deleted ? (
        <p className="cl-msg-sticker" aria-label="Sticker">
          {msg.text}
        </p>
      ) : null}

      {msg.msg_type === "gif" && msg.text && !msg.deleted ? (
        <a href={msg.text} target="_blank" rel="noreferrer" className="cl-msg-media cl-msg-gif">
          <img src={msg.text} alt="GIF" loading="lazy" />
        </a>
      ) : null}

      {(msg.msg_type === "text" || msg.deleted || (msg.text && !["sticker", "image", "audio", "file", "gif"].includes(msg.msg_type))) && (
        <p className="cl-msg-text">
          {msg.deleted
            ? "This message was deleted"
            : String(msg.text || "")
                .split(/(https?:\/\/[^\s]+)/g)
                .map((part, i) =>
                  /^https?:\/\//.test(part) ? (
                    <a key={i} href={part} target="_blank" rel="noreferrer">
                      {part}
                    </a>
                  ) : (
                    <span key={i}>{part}</span>
                  )
                )}
        </p>
      )}

      {msg.reactions?.length ? (
        <div className="cl-msg-reactions">
          {Object.entries(
            msg.reactions.reduce((acc, r) => {
              acc[r.emoji] = (acc[r.emoji] || 0) + 1;
              return acc;
            }, {})
          ).map(([emoji, count]) => (
            <span key={emoji}>
              {emoji}
              {count > 1 ? count : ""}
            </span>
          ))}
        </div>
      ) : null}

      <div className="cl-msg-meta">
        {msg.starred ? <span className="cl-star">★</span> : null}
        <time>{formatClock(msg.created_at)}</time>
        <Ticks status={msg.status} mine={msg.mine} />
      </div>
    </div>
  );
}
