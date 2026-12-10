/**
 * CipherLink sticker catalog — original placeholder assets (not WA/TG packs).
 * Asset URLs use the Vite base path (/static/react/).
 */

const BASE = "/static/react/stickers";

/**
 * @typedef {Object} Sticker
 * @property {string} id
 * @property {string} packId
 * @property {string} [name]
 * @property {string} url
 * @property {string} [thumbnailUrl]
 * @property {boolean} isAnimated
 * @property {string[]} [tags]
 * @property {string} [emoji]
 */

/**
 * @typedef {Object} StickerPack
 * @property {string} id
 * @property {string} name
 * @property {string} [description]
 * @property {string} thumbnail
 * @property {Sticker[]} stickers
 */

/** @type {Record<string, [string, string, string][]>} id, emoji, name */
const PACK_DEFS = {
  funny: [
    ["laugh", "😂", "Laughing"],
    ["rofl", "🤣", "ROFL"],
    ["grin", "😆", "Grin"],
    ["wink", "😜", "Wink"],
    ["zany", "🤪", "Zany"],
    ["cool", "😎", "Cool"],
    ["nerd", "🤓", "Nerd"],
    ["party", "🥳", "Party"],
    ["angry", "😤", "Frustrated"],
    ["crylaugh", "😅", "Sweat laugh"],
    ["silly", "😝", "Silly"],
    ["smirk", "😏", "Smirk"],
  ],
  love: [
    ["heart", "❤️", "Red heart"],
    ["spark", "💖", "Sparkling heart"],
    ["kiss", "😘", "Blow kiss"],
    ["blush", "🥰", "Loved"],
    ["cupid", "💘", "Cupid"],
    ["gift", "💝", "Gift heart"],
    ["two", "💕", "Two hearts"],
    ["pulse", "💗", "Growing heart"],
    ["orange", "🧡", "Orange heart"],
    ["purple", "💜", "Purple heart"],
    ["white", "🤍", "White heart"],
    ["broken", "💔", "Broken heart"],
  ],
  emotions: [
    ["sob", "😭", "Sobbing"],
    ["plead", "🥺", "Pleading"],
    ["sad", "😢", "Crying"],
    ["wow", "😮", "Surprised"],
    ["think", "🤔", "Thinking"],
    ["sleepy", "😴", "Sleepy"],
    ["yawn", "🥱", "Yawn"],
    ["hot", "🥵", "Hot"],
    ["cold", "🥶", "Cold"],
    ["dizzy", "😵", "Dizzy"],
    ["explode", "🤯", "Mind blown"],
    ["relief", "😮‍💨", "Exhale"],
  ],
  attitude: [
    ["flex", "💪", "Flex"],
    ["smug", "😎", "Smug"],
    ["fire", "🔥", "Fire"],
    ["king", "👑", "Crown"],
    ["swagger", "🕺", "Swagger"],
    ["boss", "🫡", "Salute"],
    ["sideeye", "🙄", "Side eye"],
    ["nope", "🙅", "Nope"],
    ["shrug", "🤷", "Shrug"],
    ["mic", "🎤", "Mic drop"],
    ["hundred", "💯", "Hundred"],
    ["ok", "👌", "OK"],
  ],
  reactions: [
    ["thumbsup", "👍", "Thumbs up"],
    ["thumbsdown", "👎", "Thumbs down"],
    ["clap", "👏", "Clap"],
    ["pray", "🙏", "Pray"],
    ["eyes", "👀", "Eyes"],
    ["check", "✅", "Check"],
    ["cross", "❌", "Cross"],
    ["star", "⭐", "Star"],
    ["sparkles", "✨", "Sparkles"],
    ["wave", "👋", "Wave"],
    ["handshake", "🤝", "Handshake"],
    ["point", "👉", "Point"],
  ],
  animals: [
    ["cat", "🐱", "Cat"],
    ["dog", "🐶", "Dog"],
    ["fox", "🦊", "Fox"],
    ["panda", "🐼", "Panda"],
    ["bunny", "🐰", "Bunny"],
    ["bear", "🐻", "Bear"],
    ["lion", "🦁", "Lion"],
    ["frog", "🐸", "Frog"],
    ["monkey", "🙈", "See-no-evil"],
    ["chick", "🐤", "Chick"],
    ["unicorn", "🦄", "Unicorn"],
    ["dragon", "🐲", "Dragon"],
  ],
  celebration: [
    ["tada", "🎉", "Party popper"],
    ["balloon", "🎈", "Balloon"],
    ["confetti", "🎊", "Confetti"],
    ["cake", "🎂", "Cake"],
    ["giftbox", "🎁", "Gift"],
    ["champagne", "🥂", "Cheers"],
    ["fireworks", "🎆", "Fireworks"],
    ["ribbon", "🎀", "Ribbon"],
    ["trophy", "🏆", "Trophy"],
    ["medal", "🏅", "Medal"],
    ["sparkler", "🎇", "Sparkler"],
    ["horn", "🥳", "Celebrate"],
  ],
  developer: [
    ["laptop", "💻", "Laptop"],
    ["bug", "🐛", "Bug"],
    ["rocket", "🚀", "Rocket"],
    ["gear", "⚙️", "Gear"],
    ["brain", "🧠", "Brain"],
    ["bot", "🤖", "Robot"],
    ["link", "🔗", "Link"],
    ["lock", "🔐", "Lock"],
    ["terminal", "⌨️", "Keyboard"],
    ["coffee", "☕", "Coffee"],
    ["bulb", "💡", "Idea"],
    ["package", "📦", "Package"],
  ],
};

const PACK_META = {
  funny: { name: "Funny", description: "Laughs and silly faces", thumbnail: "😂" },
  love: { name: "Love", description: "Hearts and affection", thumbnail: "❤️" },
  emotions: { name: "Emotions", description: "Feelings and moods", thumbnail: "😭" },
  attitude: { name: "Attitude", description: "Confidence and vibes", thumbnail: "😎" },
  reactions: { name: "Reactions", description: "Quick reactions", thumbnail: "🔥" },
  animals: { name: "Cute Animals", description: "Adorable animals", thumbnail: "🐱" },
  celebration: { name: "Celebration", description: "Party and cheers", thumbnail: "🎉" },
  developer: { name: "Developer", description: "Code and coffee", thumbnail: "💻" },
};

/** Virtual pack ids used by the picker (not in STICKER_PACKS). */
export const VIRTUAL_PACK = {
  recent: "recent",
  favorites: "favorites",
};

function buildSticker(packId, sid, emoji, name) {
  const url = `${BASE}/${packId}/${sid}.svg`;
  const tags = [
    name.toLowerCase(),
    packId,
    sid,
    emoji,
    ...name.toLowerCase().split(/\s+/),
  ];
  return {
    id: `${packId}_${sid}`,
    packId,
    name,
    url,
    thumbnailUrl: url,
    isAnimated: false,
    tags,
    emoji,
  };
}

/** @type {StickerPack[]} */
export const STICKER_PACKS = Object.keys(PACK_DEFS).map((packId) => {
  const meta = PACK_META[packId];
  return {
    id: packId,
    name: meta.name,
    description: meta.description,
    thumbnail: meta.thumbnail,
    stickers: PACK_DEFS[packId].map(([sid, emoji, name]) =>
      buildSticker(packId, sid, emoji, name)
    ),
  };
});

/** Flat index of all stickers by id */
export const STICKER_BY_ID = Object.fromEntries(
  STICKER_PACKS.flatMap((p) => p.stickers.map((s) => [s.id, s]))
);

export function getStickerById(id) {
  return STICKER_BY_ID[id] || null;
}

export function getPackById(id) {
  return STICKER_PACKS.find((p) => p.id === id) || null;
}

/**
 * Local catalog search. Swap this for an API later without rewriting the picker.
 * @param {string} query
 * @param {{ packs?: StickerPack[] }} [opts]
 * @returns {Sticker[]}
 */
export function searchStickers(query, opts = {}) {
  const packs = opts.packs || STICKER_PACKS;
  const q = String(query || "")
    .trim()
    .toLowerCase();
  if (!q) return [];
  const out = [];
  for (const pack of packs) {
    for (const sticker of pack.stickers) {
      const hay = [
        sticker.name,
        sticker.id,
        sticker.packId,
        pack.name,
        ...(sticker.tags || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (hay.includes(q)) out.push(sticker);
    }
  }
  return out;
}
