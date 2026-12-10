/** Lightweight color helpers for AI Theme Studio (no external deps). */

const HEX_RE = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function normalizeHex(input) {
  if (typeof input !== "string") return null;
  const m = input.trim().match(HEX_RE);
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return `#${h.toUpperCase()}`;
}

export function isValidHex(input) {
  return normalizeHex(input) != null;
}

export function hexToRgb(hex) {
  const n = normalizeHex(hex);
  if (!n) return null;
  return {
    r: parseInt(n.slice(1, 3), 16),
    g: parseInt(n.slice(3, 5), 16),
    b: parseInt(n.slice(5, 7), 16),
  };
}

export function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;
}

export function relativeLuminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const lin = [rgb.r, rgb.g, rgb.b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export function contrastRatio(a, b) {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

export function mixHex(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  if (!A || !B) return normalizeHex(a) || "#000000";
  const u = Math.max(0, Math.min(1, t));
  return rgbToHex(A.r + (B.r - A.r) * u, A.g + (B.g - A.g) * u, A.b + (B.b - A.b) * u);
}

/** amount in -1..1 — positive lightens toward white, negative darkens toward black */
export function adjustLightness(hex, amount) {
  if (amount >= 0) return mixHex(hex, "#FFFFFF", amount);
  return mixHex(hex, "#000000", -amount);
}

export function readableOn(bgHex, light = "#FAF8FF", dark = "#171126") {
  const bg = normalizeHex(bgHex) || "#000000";
  return contrastRatio(bg, light) >= contrastRatio(bg, dark) ? light : dark;
}

export function ensureContrast(fg, bg, minRatio = 4.2) {
  let color = normalizeHex(fg) || "#FFFFFF";
  const base = normalizeHex(bg) || "#000000";
  if (contrastRatio(color, base) >= minRatio) return color;
  const target = readableOn(base);
  for (let i = 1; i <= 8; i += 1) {
    color = mixHex(color, target, i / 8);
    if (contrastRatio(color, base) >= minRatio) return color;
  }
  return target;
}

export function buildGradient(colors, angle = 135, options = {}) {
  return buildGradientCss({
    colors,
    type: options.type || "linear",
    angle: options.angle ?? angle,
    position: options.position,
  });
}

/** Build CSS gradient string (linear, radial, or conic). */
export function buildGradientCss({ colors, type = "linear", angle = 135, position = "center" }) {
  const list = (colors || []).map((c) => normalizeHex(c)).filter(Boolean);
  if (!list.length) return "linear-gradient(135deg, #8B5CFF, #6C3BFF)";
  const stops = list.length === 1 ? `${list[0]}, ${list[0]}` : list.join(", ");
  const kind = type === "radial" ? "radial" : type === "conic" || type === "angular" ? "conic" : "linear";
  if (kind === "radial") {
    const at = position === "corner" ? "circle at top left" : "circle at center";
    return `radial-gradient(${at}, ${stops})`;
  }
  if (kind === "conic") {
    return `conic-gradient(from ${angle}deg at 50% 50%, ${stops})`;
  }
  return `linear-gradient(${angle}deg, ${stops})`;
}

/** HSV helpers for 2D saturation/value picker (h: 0–360, s/v: 0–100). */
export function hexToHsv(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      default:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }
  const s = max === 0 ? 0 : (d / max) * 100;
  const v = max * 100;
  return { h: Math.round(h * 360), s: Math.round(s), v: Math.round(v) };
}

export function hsvToHex(h, s, v) {
  const H = ((Number(h) % 360) + 360) % 360;
  const S = Math.max(0, Math.min(100, Number(s))) / 100;
  const V = Math.max(0, Math.min(100, Number(v))) / 100;
  if (S === 0) {
    const n = Math.round(V * 255);
    return rgbToHex(n, n, n);
  }
  const c = V * S;
  const x = c * (1 - Math.abs(((H / 60) % 2) - 1));
  const m = V - c;
  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (H < 60) {
    rp = c;
    gp = x;
  } else if (H < 120) {
    rp = x;
    gp = c;
  } else if (H < 180) {
    gp = c;
    bp = x;
  } else if (H < 240) {
    gp = x;
    bp = c;
  } else if (H < 300) {
    rp = x;
    bp = c;
  } else {
    rp = c;
    bp = x;
  }
  return rgbToHex((rp + m) * 255, (gp + m) * 255, (bp + m) * 255);
}

/** Blend fg over bg; alpha 0–1. Returns opaque hex. */
export function compositeOver(fgHex, bgHex, alpha) {
  const a = Math.max(0, Math.min(1, Number(alpha)));
  if (a >= 1) return normalizeHex(fgHex) || fgHex;
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);
  if (!fg || !bg) return normalizeHex(fgHex) || "#000000";
  return rgbToHex(
    fg.r * a + bg.r * (1 - a),
    fg.g * a + bg.g * (1 - a),
    fg.b * a + bg.b * (1 - a)
  );
}

export function averageLuminance(colors) {
  const list = (colors || []).map((c) => normalizeHex(c)).filter(Boolean);
  if (!list.length) return 0;
  return list.reduce((sum, c) => sum + relativeLuminance(c), 0) / list.length;
}

/** Convert sRGB 0–255 to HSL (h: 0–360, s/l: 0–100). */
export function rgbToHsl(r, g, b) {
  const R = Math.max(0, Math.min(255, Number(r))) / 255;
  const G = Math.max(0, Math.min(255, Number(g))) / 255;
  const B = Math.max(0, Math.min(255, Number(b))) / 255;
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  switch (max) {
    case R:
      h = ((G - B) / d + (G < B ? 6 : 0)) / 6;
      break;
    case G:
      h = ((B - R) / d + 2) / 6;
      break;
    default:
      h = ((R - G) / d + 4) / 6;
      break;
  }
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

/** HSL (h: 0–360, s/l: 0–100) → sRGB hex. */
export function hslToHex(h, s, l) {
  const H = ((Number(h) % 360) + 360) % 360;
  const S = Math.max(0, Math.min(100, Number(s))) / 100;
  const L = Math.max(0, Math.min(100, Number(l))) / 100;
  if (S === 0) {
    const v = Math.round(L * 255);
    return rgbToHex(v, v, v);
  }
  const hue2rgb = (p, q, t) => {
    let T = t;
    if (T < 0) T += 1;
    if (T > 1) T -= 1;
    if (T < 1 / 6) return p + (q - p) * 6 * T;
    if (T < 1 / 2) return q;
    if (T < 2 / 3) return p + (q - p) * (2 / 3 - T) * 6;
    return p;
  };
  const q = L < 0.5 ? L * (1 + S) : L + S - L * S;
  const p = 2 * L - q;
  const hk = H / 360;
  const r = hue2rgb(p, q, hk + 1 / 3);
  const g = hue2rgb(p, q, hk);
  const b = hue2rgb(p, q, hk - 1 / 3);
  return rgbToHex(r * 255, g * 255, b * 255);
}

export function hexToHsl(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  return rgbToHsl(rgb.r, rgb.g, rgb.b);
}

export function formatRgb(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return "rgb(108, 99, 255)";
  return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
}

export function formatHsl(hex) {
  const hsl = hexToHsl(hex);
  if (!hsl) return "hsl(244, 100%, 69%)";
  return `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
}

/**
 * Parse any supported color string into a normalized HEX (#RRGGBB).
 * Accepts: #RGB, #RRGGBB, rgb()/rgba(), hsl()/hsla(), and bare hex digits.
 * Covers the full 24-bit sRGB space (16,777,216 colors).
 */
export function parseColor(input) {
  if (typeof input !== "string") return null;
  const raw = input.trim();
  if (!raw) return null;

  const asHex = normalizeHex(raw);
  if (asHex) return asHex;

  const rgbMatch = raw.match(
    /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*[\d.%]+)?\s*\)$/i
  );
  if (rgbMatch) {
    return rgbToHex(Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3]));
  }

  const hslMatch = raw.match(
    /^hsla?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)%?\s*[,\s]\s*([\d.]+)%?(?:\s*[,/]\s*[\d.%]+)?\s*\)$/i
  );
  if (hslMatch) {
    return hslToHex(Number(hslMatch[1]), Number(hslMatch[2]), Number(hslMatch[3]));
  }

  return null;
}
