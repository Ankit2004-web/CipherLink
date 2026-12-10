import { getStickerById } from "./stickerPacks";

/**
 * Wire payload stored encrypted in message text (metadata only, no binary).
 * @typedef {Object} StickerPayload
 * @property {1} v
 * @property {"sticker"} kind
 * @property {string} id
 * @property {string} packId
 * @property {string} url
 * @property {string} [name]
 * @property {boolean} animated
 */

/**
 * @param {import("./stickerPacks").Sticker | Object} sticker
 * @returns {string}
 */
export function serializeStickerPayload(sticker) {
  /** @type {StickerPayload} */
  const payload = {
    v: 1,
    kind: "sticker",
    id: sticker.id,
    packId: sticker.packId,
    url: sticker.url,
    name: sticker.name || undefined,
    animated: Boolean(sticker.isAnimated),
  };
  return JSON.stringify(payload);
}

/**
 * @param {string | null | undefined} text
 * @returns {StickerPayload | null}
 */
export function parseStickerPayload(text) {
  if (!text || typeof text !== "string") return null;
  const trimmed = text.trim();
  if (!trimmed.startsWith("{")) return null;
  try {
    const data = JSON.parse(trimmed);
    if (!data || data.kind !== "sticker" || !data.id || !data.url) return null;
    return {
      v: 1,
      kind: "sticker",
      id: String(data.id),
      packId: String(data.packId || ""),
      url: String(data.url),
      name: data.name ? String(data.name) : undefined,
      animated: Boolean(data.animated),
    };
  } catch {
    return null;
  }
}

/**
 * Resolve display info for a sticker message (structured or legacy emoji).
 * @param {{ text?: string, msg_type?: string }} msg
 */
export function resolveStickerMessage(msg) {
  const payload = parseStickerPayload(msg?.text);
  if (payload) {
    const catalog = getStickerById(payload.id);
    return {
      mode: "image",
      id: payload.id,
      packId: payload.packId,
      url: payload.url,
      name: payload.name || catalog?.name || "Sticker",
      isAnimated: payload.animated,
      label: `${payload.name || catalog?.name || "Sticker"} sticker`,
    };
  }
  const emoji = String(msg?.text || "").trim();
  if (emoji) {
    return {
      mode: "emoji",
      id: null,
      packId: null,
      url: null,
      name: emoji,
      isAnimated: false,
      label: "Sticker",
      emoji,
    };
  }
  return null;
}

/** Chat-list / reply preview text for stickers. */
export function stickerPreviewText(text) {
  const payload = parseStickerPayload(text);
  if (payload) return `🎭 ${payload.name || "Sticker"}`;
  const t = String(text || "").trim();
  if (t && t.length <= 8 && !t.startsWith("{")) return t;
  return "🎭 Sticker";
}
