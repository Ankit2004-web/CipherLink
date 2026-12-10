import { memo } from "react";
import { formatClock } from "../utils";
import { api } from "@/shared/api/client";
import MessageStatus from "./MessageStatus.jsx";
import StickerMessage from "../stickers/StickerMessage.jsx";
import { stickerPreviewText } from "../stickers/stickerPayload";
import VoiceNotePlayer from "./VoiceNotePlayer.jsx";
import { parseVoicePayload } from "../utils/voicePayload";

function MessageBubble({ msg, onContext }) {
  const status = msg.status || "sent";
  const starred = !!msg.starred;
  const reactions = msg.reactions || [];
  const msgType = msg.msg_type || "text";
  const mediaSrc = msg.media_id ? api.mediaUrl(msg.media_id) : null;
  const isSticker = msgType === "sticker" && !msg.deleted;
  const isAudio = msgType === "audio" && mediaSrc && !msg.deleted;

  return (
    <div
      className={`cl-msg ${msg.mine ? "mine" : "theirs"}${msg.deleted ? " deleted" : ""}${status === "pending" ? " pending" : ""}${isSticker ? " cl-msg-is-sticker" : ""}${isAudio ? " cl-msg-is-audio" : ""}`}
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
          <span className="cl-msg-reply-text">
            {msg.reply_msg_type === "sticker"
              ? stickerPreviewText(msg.reply_preview)
              : msg.reply_preview}
          </span>
        </div>
      ) : null}

      {msgType === "image" && mediaSrc && !msg.deleted ? (
        <a href={mediaSrc} target="_blank" rel="noreferrer" className="cl-msg-media">
          <img src={mediaSrc} alt={msg.media_name || "image"} />
        </a>
      ) : null}

      {isAudio ? (
        <VoiceNotePlayer
          src={mediaSrc}
          seed={msg.media_id || msg.id}
          mine={msg.mine}
          durationHint={parseVoicePayload(msg.text)?.duration || 0}
        />
      ) : null}

      {msgType === "file" && mediaSrc && !msg.deleted ? (
        <a className="cl-msg-file" href={mediaSrc} download={msg.media_name}>
          📎 {msg.media_name || "File"}
          {msg.media_size ? <small>{Math.round(msg.media_size / 1024)} KB</small> : null}
        </a>
      ) : null}

      {isSticker ? <StickerMessage msg={msg} /> : null}

      {msgType === "gif" && msg.text && !msg.deleted ? (
        <a href={msg.text} target="_blank" rel="noreferrer" className="cl-msg-media cl-msg-gif">
          <img src={msg.text} alt="GIF" loading="lazy" />
        </a>
      ) : null}

      {(msgType === "text" ||
        msg.deleted ||
        (msg.text && !["sticker", "image", "audio", "file", "gif"].includes(msgType))) && (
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

      {reactions.length ? (
        <div className="cl-msg-reactions">
          {Object.entries(
            reactions.reduce((acc, r) => {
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
        {starred ? <span className="cl-star">★</span> : null}
        <time>{formatClock(msg.created_at)}</time>
        <MessageStatus status={status} mine={msg.mine} />
      </div>
    </div>
  );
}

export default memo(MessageBubble);
