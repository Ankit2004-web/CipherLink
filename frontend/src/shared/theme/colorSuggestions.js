import {
  adjustLightness,
  contrastRatio,
  ensureContrast,
  hexToHsl,
  hslToHex,
  mixHex,
  normalizeHex,
  relativeLuminance,
} from "./colorUtils.js";
import {
  TOKEN_BY_ID,
  contrastAgainstTokenId,
  inferTokenRole,
  pageIdForToken,
  PREVIEW_PAGES,
  roleFromTypes,
  usageForToken,
} from "./themeCatalog.js";

const FAMILY_HUE = {
  Red: [345, 15],
  Orange: [16, 45],
  Yellow: [46, 65],
  Green: [66, 150],
  Teal: [151, 175],
  Cyan: [176, 195],
  Blue: [196, 230],
  Indigo: [231, 255],
  Purple: [256, 285],
  Violet: [270, 300],
  Pink: [301, 344],
  Magenta: [286, 330],
  Brown: [15, 45],
  Gray: null,
  Black: null,
  White: null,
};

function uniqueHex(list) {
  const seen = new Set();
  const out = [];
  list.forEach((hex) => {
    const n = normalizeHex(hex);
    if (!n || seen.has(n)) return;
    seen.add(n);
    out.push(n);
  });
  return out;
}

function hueInRange(h, range) {
  if (!range) return true;
  const [a, b] = range;
  if (a > b) return h >= a || h <= b;
  return h >= a && h <= b;
}

export function matchesColorFamily(hex, family) {
  if (!family || family === "All") return true;
  const n = normalizeHex(hex);
  if (!n) return false;
  const hsl = hexToHsl(n);
  const L = relativeLuminance(n);
  if (family === "Black") return L < 0.08;
  if (family === "White") return L > 0.85;
  if (family === "Gray") return (hsl?.s || 0) < 14;
  if (family === "Brown") return hueInRange(hsl?.h || 0, FAMILY_HUE.Brown) && (hsl?.l || 0) < 48 && (hsl?.s || 0) < 60;
  const range = FAMILY_HUE[family];
  if (!range) return true;
  return hueInRange(hsl?.h || 0, range) && (hsl?.s || 0) >= 18;
}

function contrastMinForRole(role) {
  if (role === "text" || role === "onBubble") return 4.5;
  if (role === "muted" || role === "icon" || role === "link") return 3;
  if (role === "button" || role === "primary" || role === "accent") return 3;
  if (role === "border") return 1.2;
  return 0;
}

function roleSatLight(role, isLight) {
  if (role === "background") return { s: isLight ? 16 : 24, l: isLight ? 96 : 10 };
  if (role === "surface") return { s: isLight ? 12 : 22, l: isLight ? 98 : 16 };
  if (role === "text") return { s: 16, l: isLight ? 12 : 94 };
  if (role === "muted" || role === "onBubble") return { s: 14, l: isLight ? 42 : 74 };
  if (role === "border") return { s: 14, l: isLight ? 86 : 28 };
  if (role === "bubbleIn") return { s: isLight ? 22 : 28, l: isLight ? 94 : 18 };
  if (role === "error") return { s: 78, l: isLight ? 46 : 62 };
  if (role === "warning") return { s: 86, l: isLight ? 48 : 58 };
  if (role === "success") return { s: 72, l: isLight ? 40 : 58 };
  if (role === "icon") return { s: isLight ? 48 : 56, l: isLight ? 38 : 72 };
  return { s: isLight ? 74 : 80, l: isLight ? 46 : 62 };
}

function familySeeds(family, role, isLight) {
  if (!family || family === "All") return [];
  if (family === "Black") return isLight && role === "text" ? ["#111111", "#171717", "#0F172A"] : ["#0B0B0B", "#111111", "#171717"];
  if (family === "White") return ["#FFFFFF", "#F8FAFC", "#F1F5F9", "#FAF8FF"];
  if (family === "Gray") {
    return isLight
      ? role === "text"
        ? ["#1F2937", "#334155", "#374151"]
        : ["#E5E7EB", "#D1D5DB", "#CBD5E1"]
      : role === "text"
        ? ["#F8FAFC", "#E2E8F0", "#CBD5E1"]
        : ["#334155", "#475569", "#64748B"];
  }
  const range = FAMILY_HUE[family];
  if (!range) return [];
  const [a, b] = range;
  const mid = a > b ? (a + ((360 - a + b) / 2)) % 360 : Math.round((a + b) / 2);
  const hues = a > b ? [a, 8, mid] : [a, mid, b];
  const { s, l } = roleSatLight(role, isLight);
  return hues.flatMap((h) => [
    hslToHex(h, s, l),
    hslToHex(h, Math.min(92, s + 10), Math.min(92, l + 6)),
    hslToHex(h, Math.max(18, s - 8), Math.max(8, l - 6)),
  ]);
}

function roleSeeds(role, isLight) {
  if (role === "background") {
    return isLight
      ? ["#F8F7FB", "#F4F6FB", "#F7F3FF", "#F3FAF8", "#F8F5F2", "#EEF2FF", "#F8FAFC"]
      : ["#0B0812", "#100C19", "#0F172A", "#111827", "#15112A", "#0C1222", "#1A1025"];
  }
  if (role === "surface") {
    return isLight
      ? ["#FFFFFF", "#F8FAFC", "#F5F3FF", "#F0FDFA", "#FFF7ED"]
      : ["#171121", "#1E1B4B", "#1E293B", "#21182E", "#1A2234"];
  }
  if (role === "text") {
    return isLight
      ? ["#171126", "#0F172A", "#111827", "#1E293B", "#1F1633"]
      : ["#FAF8FF", "#F8FAFC", "#F1F5F9", "#E2E8F0", "#EEF2FF"];
  }
  if (role === "muted" || role === "onBubble") {
    return isLight
      ? ["#64748B", "#6B7280", "#71677F", "#475569"]
      : ["#B9AEC7", "#94A3B8", "#CBD5E1", "#A8A3C7", "#9CA3AF"];
  }
  if (role === "border") {
    return isLight
      ? ["#E2E8F0", "#DED7E8", "#E5E7EB", "#DDD6FE", "#C7D2FE"]
      : ["#332541", "#334155", "#3F3A5A", "#1E293B", "#312E81"];
  }
  if (role === "error") return isLight ? ["#DC2626", "#E11D48", "#B91C1C", "#BE123C"] : ["#FB7185", "#F43F5E", "#F87171", "#FF6B6B"];
  if (role === "warning") return isLight ? ["#D97706", "#EA580C", "#F59E0B"] : ["#FBBF24", "#F59E0B", "#FB923C", "#FACC15"];
  if (role === "success") return isLight ? ["#059669", "#16A34A", "#0D9488"] : ["#34D399", "#4ADE80", "#2DD4BF", "#6EE7B7"];
  if (role === "bubbleIn") {
    return isLight ? ["#EEF2FF", "#F1F5F9", "#F5F3FF", "#ECFEFF"] : ["#21182E", "#1E293B", "#312E81", "#1E3A4C"];
  }
  if (role === "bubbleOut" || role === "button" || role === "primary" || role === "accent" || role === "link") {
    return isLight
      ? ["#4F46E5", "#2563EB", "#7C3AED", "#0D9488", "#059669", "#6D28D9", "#DB2777"]
      : ["#818CF8", "#60A5FA", "#A78BFA", "#22D3EE", "#34D399", "#F472B6", "#C084FC", "#38BDF8"];
  }
  if (role === "icon") {
    return isLight ? ["#4F46E5", "#334155", "#0F766E", "#6D28D9"] : ["#A5B4FC", "#94A3B8", "#67E8F9", "#C4B5FD"];
  }
  return isLight ? ["#4F46E5", "#2563EB", "#0D9488"] : ["#818CF8", "#22D3EE", "#A78BFA"];
}

function popularFor(role, isLight) {
  const base = isLight
    ? ["#4F46E5", "#2563EB", "#7C3AED", "#0D9488", "#DB2777", "#EA580C"]
    : ["#7C3AED", "#6366F1", "#06B6D4", "#22D3EE", "#A855F7", "#EC4899"];
  if (role === "error") return isLight ? ["#DC2626", "#E11D48"] : ["#F43F5E", "#FB7185"];
  if (role === "success") return isLight ? ["#059669", "#16A34A"] : ["#34D399", "#22C55E"];
  if (role === "warning") return isLight ? ["#D97706", "#F59E0B"] : ["#FBBF24", "#FB923C"];
  if (role === "text" || role === "background" || role === "border" || role === "surface") return roleSeeds(role, isLight);
  return base;
}

function harmonyFromPalette(palette, isLight, role) {
  const colors = (palette || []).map((c) => normalizeHex(c)).filter(Boolean);
  const out = [];
  colors.forEach((hex) => {
    const hsl = hexToHsl(hex);
    if (!hsl) return;
    const targetL =
      role === "background"
        ? isLight
          ? 96
          : 10
        : role === "text"
          ? isLight
            ? 12
            : 94
          : role === "border"
            ? isLight
              ? 86
              : 28
            : role === "muted"
              ? isLight
                ? 42
                : 72
              : isLight
                ? Math.min(52, Math.max(38, hsl.l))
                : Math.min(68, Math.max(52, hsl.l));
    const sat =
      role === "background" || role === "surface" || role === "border"
        ? Math.min(28, hsl.s)
        : Math.max(42, hsl.s);
    out.push(hslToHex(hsl.h, sat, targetL));
    out.push(hslToHex((hsl.h + 28) % 360, sat, targetL));
    out.push(hslToHex((hsl.h + 180) % 360, sat, targetL));
    out.push(hslToHex((hsl.h + 332) % 360, sat, targetL));
    out.push(mixHex(hex, isLight ? "#FFFFFF" : "#0B0812", role === "background" ? 0.86 : 0.18));
    out.push(adjustLightness(hex, isLight ? -0.12 : 0.18));
  });
  return uniqueHex(out);
}

function passesContrast(hex, against, role) {
  const min = contrastMinForRole(role);
  if (!against || min <= 0) return true;
  return contrastRatio(hex, against) >= min;
}

function scoreCandidate(hex, { role, isLight, against, palette }) {
  let score = 0;
  const hsl = hexToHsl(hex);
  const L = relativeLuminance(hex);
  if (against) {
    const c = contrastRatio(hex, against);
    if (c >= contrastMinForRole(role)) score += 8;
    else score -= 12;
    score += Math.min(6, c);
  }
  if (role === "background") score += isLight ? L * 10 : (1 - L) * 10;
  if (role === "text") score += isLight ? (1 - L) * 10 : L * 10;
  if (role === "button" || role === "primary" || role === "bubbleOut") {
    score += (hsl?.s || 0) > 40 ? 4 : 0;
    score += isLight ? (L > 0.18 && L < 0.55 ? 4 : 0) : L > 0.28 && L < 0.72 ? 4 : 0;
  }
  const primary = palette?.[0];
  if (primary) {
    const ph = hexToHsl(primary);
    if (ph && hsl) {
      const dh = Math.min(Math.abs(ph.h - hsl.h), 360 - Math.abs(ph.h - hsl.h));
      score += dh < 40 ? 5 : dh < 80 ? 2 : 0;
    }
  }
  return score;
}

export function contrastReport(color, against) {
  const hex = normalizeHex(color);
  const bg = normalizeHex(against);
  if (!hex || !bg) return { ratio: 0, readable: false, label: "—" };
  const ratio = contrastRatio(hex, bg);
  const readable = ratio >= 4.5;
  return {
    ratio,
    readable: ratio >= 3,
    aa: readable,
    label: `${ratio.toFixed(1)}:1`,
    status: ratio >= 4.5 ? "Readable" : ratio >= 3 ? "Large text OK" : "Low contrast",
    ok: ratio >= 4.5,
    warn: ratio < 3,
  };
}

function resolveToken(token, componentType, tokenType) {
  if (token && typeof token === "object") return token;
  if (typeof token === "string" && TOKEN_BY_ID[token]) return TOKEN_BY_ID[token];
  const role = roleFromTypes(componentType, tokenType);
  if (role) return { id: tokenType || componentType || "custom", label: tokenType || componentType, role };
  return token;
}

function contrastFix(list, against, role) {
  const min = contrastMinForRole(role);
  if (!against || min <= 0) return uniqueHex(list);
  return uniqueHex(
    list.map((hex) => {
      const n = normalizeHex(hex);
      if (!n) return null;
      if (contrastRatio(n, against) >= min) return n;
      if (role === "text" || role === "onBubble" || role === "muted" || role === "icon" || role === "link") {
        return ensureContrast(n, against, min);
      }
      return n;
    })
  ).filter((hex) => passesContrast(hex, against, role) || role === "background" || role === "surface");
}

export function getSuggestedColors({
  appearanceMode = "dark",
  token = null,
  componentType,
  tokenType,
  backgroundColor,
  contrastAgainst,
  existingPalette,
  palette: paletteArg,
  currentColor,
  family = "All",
  recents = [],
  values = {},
  state,
} = {}) {
  const resolved = resolveToken(token, componentType, tokenType);
  const role = inferTokenRole(resolved, { componentType, tokenType }) || "accent";
  const isLight = appearanceMode === "light";
  const against = normalizeHex(
    contrastAgainst ||
      backgroundColor ||
      values[contrastAgainstTokenId(resolved)] ||
      values["global.background"]
  );
  const palette = uniqueHex(existingPalette || paletteArg || []);
  const filter = (list) =>
    contrastFix(
      uniqueHex(list).filter((hex) => matchesColorFamily(hex, family)),
      against,
      role
    );

  const seeds = [...familySeeds(family, role, isLight), ...roleSeeds(role, isLight)];
  const suggested = filter(seeds);
  const match = filter(harmonyFromPalette(palette.length ? palette : suggested, isLight, role));
  const popular = filter(popularFor(role, isLight));
  const recommended = filter([
    ...suggested,
    ...match,
    currentColor,
    ...palette.map((c) => adjustLightness(c, isLight ? -0.08 : 0.16)),
  ]);

  const smartPool = uniqueHex([...suggested, ...match, ...recommended, ...popular]);
  const smart = smartPool
    .map((hex) => ({
      hex,
      score:
        scoreCandidate(hex, { role, isLight, against, palette }) +
        (state === "active" || state === "hover" ? (hexToHsl(hex)?.s || 0) / 20 : 0),
      contrast: against ? contrastRatio(hex, against) : 0,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);

  const reasons = [];
  if (palette[0]) reasons.push("Works well with your primary color");
  if (against) reasons.push("Good contrast");
  reasons.push(isLight ? "Fits light theme" : "Fits dark theme");
  if (palette.length > 1) reasons.push("Matches current palette");

  const current = normalizeHex(currentColor);
  const currentContrast = current && against ? contrastReport(current, against) : null;
  const mode = isLight ? "light" : "dark";

  return {
    appearanceMode: mode,
    mode,
    role,
    against,
    currentContrast,
    reasons,
    groups: [
      {
        id: "suggested",
        title: isLight ? "Suggested for Light" : "Suggested for Dark",
        colors: suggested.slice(0, 8),
      },
      {
        id: "smart",
        title: "Smart Suggestions",
        colors: smart.map((item) => item.hex),
        meta: smart,
      },
      { id: "match", title: "Match my theme", colors: match.slice(0, 8) },
      { id: "recommended", title: "Recommended", colors: recommended.slice(0, 8) },
      { id: "popular", title: "Popular", colors: popular.slice(0, 8) },
      { id: "palette", title: "From Current Palette", colors: filter(palette).slice(0, 8) },
      { id: "recent", title: "Recent", colors: filter(recents).slice(0, 8) },
    ].filter((group) => group.colors.length),
  };
}

export function palettesForMode(palettes, appearanceMode) {
  const isLight = appearanceMode === "light";
  return [...(palettes || [])].sort((a, b) => {
    const la = averageLuminance(a.colors);
    const lb = averageLuminance(b.colors);
    return isLight ? lb - la : la - lb;
  });
}

export function averageLuminance(colors) {
  const list = (colors || []).map((c) => normalizeHex(c)).filter(Boolean);
  if (!list.length) return 0.5;
  return list.reduce((sum, hex) => sum + relativeLuminance(hex), 0) / list.length;
}

export const COLOR_FAMILY_FILTERS = [
  "All",
  "Red",
  "Orange",
  "Yellow",
  "Green",
  "Teal",
  "Cyan",
  "Blue",
  "Indigo",
  "Purple",
  "Violet",
  "Pink",
  "Magenta",
  "Brown",
  "Gray",
  "Black",
  "White",
];

const RECENT_KEY = "cipherlink-ai-recent-colors";

export function loadRecentColors() {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(raw) ? uniqueHex(raw).slice(0, 12) : [];
  } catch {
    return [];
  }
}

export function pushRecentColor(hex, previous) {
  const next = uniqueHex([hex, ...(previous || loadRecentColors())]).slice(0, 12);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  return next;
}

export { inferTokenRole as classifyTokenRole };
export const colorMatchesFamily = matchesColorFamily;
export const describeContrast = contrastReport;
export const rankPresets = palettesForMode;

export function contrastRequirement(role) {
  if (role === "text" || role === "onBubble") return 4.5;
  if (role === "muted" || role === "icon" || role === "link") return 3;
  if (role === "button" || role === "primary" || role === "accent") return 3;
  if (role === "border") return 1.2;
  return 0;
}

export function paletteFitsMode(colors, mode) {
  const lum = averageLuminance(colors);
  return mode === "light" ? lum >= 0.32 : lum <= 0.48;
}

export function pageLabelForToken(tokenId) {
  if (!tokenId || String(tokenId).startsWith("global.")) return "Global";
  const page = pageIdForToken(tokenId);
  return PREVIEW_PAGES.find((item) => item.id === page)?.label || page || "App";
}

export function usageSummary(tokenId, overrides = {}) {
  const using = usageForToken(tokenId, overrides);
  const pages = [...new Set(using.map((token) => pageLabelForToken(token.id)))];
  return { count: using.length, using, pages };
}
