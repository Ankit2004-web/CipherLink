/** Wallpaper helpers — presets + custom media-backed wallpapers. */

export const WALLPAPER_PRESETS = [
  { id: "default", label: "Default" },
  { id: "aurora", label: "Aurora" },
  { id: "night", label: "Night" },
  { id: "mint", label: "Mint" },
  { id: "ember", label: "Ember" },
];

export const WALLPAPER_PRESET_IDS = new Set(WALLPAPER_PRESETS.map((w) => w.id));

export const WALLPAPER_ACCEPT = "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";
export const WALLPAPER_MAX_BYTES = 8 * 1024 * 1024;
export const WALLPAPER_PROMPT_MAX = 500;

const CUSTOM_RE = /^custom:(\d+)$/i;

export function parseCustomWallpaperId(value) {
  const m = String(value || "").trim().match(CUSTOM_RE);
  return m ? Number(m[1]) : null;
}

export function customWallpaperValue(mediaId) {
  const id = Number(mediaId);
  if (!Number.isFinite(id) || id <= 0) return null;
  return `custom:${id}`;
}

export function wallpaperCssClass(value) {
  if (parseCustomWallpaperId(value) != null) return "custom";
  const id = String(value || "default");
  return WALLPAPER_PRESET_IDS.has(id) ? id : "default";
}

export function wallpaperLabel(value) {
  if (parseCustomWallpaperId(value) != null) return "Custom";
  return WALLPAPER_PRESETS.find((w) => w.id === (value || "default"))?.label || "Default";
}

export function sanitizeWallpaperValue(value) {
  if (parseCustomWallpaperId(value) != null) return String(value).trim();
  const id = String(value || "default");
  return WALLPAPER_PRESET_IDS.has(id) ? id : "default";
}

export function validateWallpaperPrompt(prompt) {
  const text = String(prompt || "").trim();
  if (!text) return { ok: false, error: "Please describe the wallpaper you want to create." };
  if (text.length < 3) {
    return { ok: false, error: "Please enter a slightly longer wallpaper description." };
  }
  if (text.length > WALLPAPER_PROMPT_MAX) {
    return {
      ok: false,
      error: `Wallpaper description is too long (max ${WALLPAPER_PROMPT_MAX} characters).`,
    };
  }
  return { ok: true, prompt: text };
}

export function validateWallpaperFile(file) {
  if (!file) return { ok: false, error: "Please select a supported image file." };
  const type = String(file.type || "").toLowerCase();
  const name = String(file.name || "").toLowerCase();
  const allowedMime = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
  const allowedExt = [".jpg", ".jpeg", ".png", ".webp"];
  const mimeOk = allowedMime.includes(type);
  const extOk = allowedExt.some((ext) => name.endsWith(ext));
  if (!mimeOk && !extOk) {
    return { ok: false, error: "Please select a supported image file." };
  }
  if (file.size > WALLPAPER_MAX_BYTES) {
    return { ok: false, error: "Image is too large. Please choose a smaller image." };
  }
  return { ok: true };
}
