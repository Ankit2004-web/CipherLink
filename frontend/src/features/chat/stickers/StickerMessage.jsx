import { resolveStickerMessage } from "./stickerPayload";

/**
 * Bubble-free sticker render for chat transcripts.
 */
export default function StickerMessage({ msg }) {
  const sticker = resolveStickerMessage(msg);
  if (!sticker) return null;

  if (sticker.mode === "emoji") {
    return (
      <p className="cl-msg-sticker cl-msg-sticker-emoji" aria-label={sticker.label}>
        {sticker.emoji}
      </p>
    );
  }

  return (
    <figure className="cl-msg-sticker cl-msg-sticker-image">
      <img
        src={sticker.url}
        alt={sticker.label}
        loading="lazy"
        decoding="async"
        draggable={false}
      />
    </figure>
  );
}
