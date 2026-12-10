const STORAGE_KEY = "cipherlink-sticker-prefs";
const MAX_RECENT = 24;

/**
 * @typedef {Object} StickerPrefs
 * @property {string[]} recentIds
 * @property {string[]} favoriteIds
 */

/** @returns {StickerPrefs} */
function readPrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      recentIds: Array.isArray(raw.recentIds) ? raw.recentIds.filter(Boolean) : [],
      favoriteIds: Array.isArray(raw.favoriteIds) ? raw.favoriteIds.filter(Boolean) : [],
    };
  } catch {
    return { recentIds: [], favoriteIds: [] };
  }
}

/** @param {StickerPrefs} prefs */
function writePrefs(prefs) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        recentIds: prefs.recentIds.slice(0, MAX_RECENT),
        favoriteIds: prefs.favoriteIds,
      })
    );
  } catch {
    /* ignore quota */
  }
}

export function getRecentStickerIds() {
  return readPrefs().recentIds;
}

export function getFavoriteStickerIds() {
  return readPrefs().favoriteIds;
}

/** @param {string} stickerId */
export function pushRecentSticker(stickerId) {
  if (!stickerId) return getRecentStickerIds();
  const prefs = readPrefs();
  prefs.recentIds = [stickerId, ...prefs.recentIds.filter((id) => id !== stickerId)].slice(
    0,
    MAX_RECENT
  );
  writePrefs(prefs);
  return prefs.recentIds;
}

/** @param {string} stickerId */
export function isFavoriteSticker(stickerId) {
  return getFavoriteStickerIds().includes(stickerId);
}

/** @param {string} stickerId */
export function toggleFavoriteSticker(stickerId) {
  if (!stickerId) return getFavoriteStickerIds();
  const prefs = readPrefs();
  if (prefs.favoriteIds.includes(stickerId)) {
    prefs.favoriteIds = prefs.favoriteIds.filter((id) => id !== stickerId);
  } else {
    prefs.favoriteIds = [stickerId, ...prefs.favoriteIds];
  }
  writePrefs(prefs);
  return prefs.favoriteIds;
}
