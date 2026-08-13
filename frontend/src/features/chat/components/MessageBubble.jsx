import { formatClock } from "../utils";
import { api } from "@/shared/api/client";

function Ticks({ status, mine }) {
  if (!mine) return null;
  if (status === "read") return <span className="cl-ticks read">✓✓</span>;
  if (status === "delivered") return <span className="cl-ticks">✓✓</span>;
  return <span className="cl-ticks">✓</span>;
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
        <div className="cl-msg-reply-quote">{msg.reply_preview}</div>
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

      {(msg.msg_type === "text" || msg.deleted || msg.text) && (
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
