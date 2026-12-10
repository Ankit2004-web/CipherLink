import {
  adjustLightness,
  averageLuminance,
  buildGradient,
  contrastRatio,
  ensureContrast,
  isValidHex,
  mixHex,
  normalizeHex,
  readableOn,
  relativeLuminance,
  parseColor,
  formatRgb,
  formatHsl,
  hexToRgb,
  rgbToHex,
  hexToHsl,
  hslToHex
} from "./colorUtils.js";

export const AI_THEME_STORAGE_KEY = "cipherlink-ai-theme";
export const AI_THEME_PREV_KEY = "cipherlink-ai-theme-prev";

import { ALL_TOKENS, TOKEN_BY_ID, cssVarForToken } from "./themeCatalog.js";

export const DEFAULT_AI_THEME = {
  mode: "gradient",
  colors: ["#6C63FF", "#00C6FF"],
  gradientType: "linear",
  gradientAngle: 135,
  gradientRadialPosition: "center",
  overrides: {},
};

const GRADIENT_TYPES = new Set(["linear", "radial", "conic", "angular"]);
const TOKEN_IDS = new Set(ALL_TOKENS.map((item) => item.id));
const GLOBAL_CORE_MAP = {
  "global.primary": ["--cl-primary", "--primary", "--color-primary"],
  "global.secondary": ["--color-secondary"],
  "global.accent": ["--cl-accent", "--color-accent"],
  "global.background": ["--cl-bg", "--page-bg", "--color-background"],
  "global.surface": ["--cl-pane", "--surface", "--color-surface"],
  "global.text": ["--cl-text", "--ink", "--color-text"],
  "global.text2": ["--cl-text-2", "--color-text-secondary"],
  "global.muted": ["--cl-muted", "--muted", "--color-text-muted"],
  "global.border": ["--cl-border", "--line", "--color-border"],
  "global.error": ["--cl-danger"],
};

export function sanitizeOverrides(raw) {
  if (!raw || typeof raw !== "object") return {};
  const out = {};
  Object.entries(raw).forEach(([id, value]) => {
    if (!TOKEN_IDS.has(id)) return;
    const hex = parseColor(value) || normalizeHex(value);
    if (hex) out[id] = hex;
  });
  return out;
}

function normalizeGradientType(value) {
  if (value === "angular") return "conic";
  return GRADIENT_TYPES.has(value) ? value : "linear";
}

export const AI_THEME_VAR_KEYS = [
  "--cl-primary",
  "--cl-primary-hover",
  "--cl-primary-soft",
  "--cl-theme-top",
  "--cl-theme-mid",
  "--cl-theme-bot",
  "--cl-theme-deep",
  "--cl-bg",
  "--cl-bg-2",
  "--cl-pane",
  "--cl-rail",
  "--cl-main",
  "--cl-hover",
  "--cl-active",
  "--cl-selected",
  "--cl-purple",
  "--cl-violet",
  "--cl-accent",
  "--cl-border",
  "--cl-input-border",
  "--cl-text",
  "--cl-text-2",
  "--cl-muted",
  "--cl-placeholder",
  "--cl-badge",
  "--cl-grad",
  "--cl-grad-soft",
  "--cl-bubble-mine",
  "--cl-bubble-theirs",
  "--cl-on-bubble-mine",
  "--cl-on-bubble-mine-meta",
  "--cl-thread-bg",
  "--cl-composer-bg",
  "--cl-day-bg",
  "--cl-elevated",
  "--cl-icon",
  "--cl-icon-strong",
  "--cl-menu-bg",
  "--cl-secondary-btn-bg",
  "--cl-secondary-btn-text",
  "--cl-secondary-btn-border",
  "--primary",
  "--primary-hover",
  "--primary-soft",
  "--page-bg",
  "--surface",
  "--surface-2",
  "--ink",
  "--muted",
  "--line",
  "--theme-grad",
  "--color-primary",
  "--color-primary-hover",
  "--color-primary-active",
  "--color-secondary",
  "--color-accent",
  "--color-background",
  "--color-background-secondary",
  "--color-surface",
  "--color-surface-hover",
  "--color-surface-active",
  "--color-text",
  "--color-text-secondary",
  "--color-text-muted",
  "--color-border",
  "--color-border-subtle",
  "--color-gradient",
];

export function sanitizeAiTheme(raw) {
  if (!raw || typeof raw !== "object") return null;
  const mode = raw.mode === "solid" ? "solid" : raw.mode === "gradient" ? "gradient" : null;
  if (!mode) return null;
  const colors = Array.isArray(raw.colors)
    ? raw.colors.map((c) => parseColor(c) || normalizeHex(c)).filter(Boolean)
    : [];
  const gradientType = normalizeGradientType(raw.gradientType);
  const gradientAngle =
    typeof raw.gradientAngle === "number" && Number.isFinite(raw.gradientAngle)
      ? Math.max(0, Math.min(360, Math.round(raw.gradientAngle)))
      : DEFAULT_AI_THEME.gradientAngle;
  const gradientRadialPosition =
    raw.gradientRadialPosition === "corner" ? "corner" : "center";

  const overrides = sanitizeOverrides(raw.overrides);
  if (mode === "solid") {
    if (!colors.length) return null;
    return { mode: "solid", colors: [colors[0]], overrides };
  }
  if (colors.length < 2 || colors.length > 5) return null;
  return {
    mode: "gradient",
    colors: colors.slice(0, 5),
    gradientType,
    gradientAngle,
    gradientRadialPosition,
    overrides,
  };
}

export function loadAiTheme() {
  try {
    const parsed = JSON.parse(localStorage.getItem(AI_THEME_STORAGE_KEY) || "null");
    return sanitizeAiTheme(parsed) || { ...DEFAULT_AI_THEME, colors: [...DEFAULT_AI_THEME.colors] };
  } catch {
    return { ...DEFAULT_AI_THEME, colors: [...DEFAULT_AI_THEME.colors] };
  }
}

export function saveAiTheme(theme) {
  const clean = sanitizeAiTheme(theme);
  if (!clean) return false;
  try {
    localStorage.setItem(AI_THEME_STORAGE_KEY, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}

export function validateAiThemeDraft(draft) {
  const mode = draft?.mode === "solid" ? "solid" : "gradient";
  const colors = Array.isArray(draft?.colors)
    ? draft.colors.map((c) => parseColor(c) || normalizeHex(c)).filter(Boolean)
    : [];
  const gradientType = normalizeGradientType(draft?.gradientType);
  const gradientAngle =
    typeof draft?.gradientAngle === "number" && Number.isFinite(draft.gradientAngle)
      ? Math.max(0, Math.min(360, Math.round(draft.gradientAngle)))
      : DEFAULT_AI_THEME.gradientAngle;

  if (mode === "solid") {
    if (colors.length !== 1) {
      return { ok: false, error: "Solid mode needs exactly one color.", colors, mode };
    }
    return {
      ok: true,
      theme: { mode, colors, overrides: sanitizeOverrides(draft?.overrides) },
      colors,
      mode,
    };
  }
  if (colors.length < 2) {
    return { ok: false, error: "Choose 2–5 colors for Gradient mode.", colors, mode };
  }
  if (colors.length > 5) {
    return { ok: false, error: "Gradient mode allows at most 5 colors.", colors, mode };
  }
  const gradientRadialPosition =
    draft?.gradientRadialPosition === "corner" ? "corner" : "center";
  return {
    ok: true,
    theme: {
      mode,
      colors,
      gradientType,
      gradientAngle,
      gradientRadialPosition,
      overrides: sanitizeOverrides(draft?.overrides),
    },
    colors,
    mode,
  };
}

export function hasLowContrastRisk(colors) {
  return (colors || [])
    .map((c) => parseColor(c) || normalizeHex(c))
    .filter(Boolean)
    .some((c) => {
      const L = relativeLuminance(c);
      return L > 0.85 || L < 0.08;
    });
}

export function deriveAiThemeTokens(theme, options = {}) {
  const clean = sanitizeAiTheme(theme) || DEFAULT_AI_THEME;
  const colors = clean.colors.map((c) => parseColor(c) || normalizeHex(c)).filter(Boolean);
  const primaryRaw = colors[0] || "#6C63FF";
  const secondary = colors[1] || mixHex(primaryRaw, "#FF45B5", 0.35);
  const tertiary = colors[2] || secondary;
  const autoBase = averageLuminance(colors) > 0.62 ? "light" : "dark";
  const baseMode =
    options.forceBaseMode === "light" || options.forceBaseMode === "dark"
      ? options.forceBaseMode
      : autoBase;

  let primary = primaryRaw;
  if (baseMode === "light" && relativeLuminance(primary) > 0.72) primary = adjustLightness(primary, -0.35);
  if (baseMode === "dark" && relativeLuminance(primary) < 0.18) primary = adjustLightness(primary, 0.35);

  const primaryHover =
    baseMode === "light" ? adjustLightness(primary, -0.12) : adjustLightness(primary, 0.14);
  const primaryActive =
    baseMode === "light" ? adjustLightness(primary, -0.2) : adjustLightness(primary, 0.08);

  const gradOpts = {
    type: clean.gradientType || "linear",
    angle: clean.gradientAngle ?? 135,
    position: clean.gradientRadialPosition || "center",
  };
  const gradient =
    clean.mode === "gradient"
      ? buildGradient(colors, gradOpts.angle, gradOpts)
      : buildGradient([primary, primaryHover], gradOpts.angle, gradOpts);
  const softMix = baseMode === "light" ? "#FFFFFF" : "#100C19";
  const gradientSoft =
    clean.mode === "gradient"
      ? buildGradient(
          colors.map((c) => mixHex(c, softMix, 0.82)),
          gradOpts.angle,
          gradOpts
        )
      : buildGradient(
          [mixHex(primary, softMix, 0.85), mixHex(primaryHover, softMix, 0.85)],
          gradOpts.angle,
          gradOpts
        );

  let tokens;
  if (baseMode === "light") {
    const bg = mixHex("#F8F7FB", primary, 0.06);
    const bg2 = mixHex("#F6F3FA", primary, 0.08);
    const pane = "#FFFFFF";
    const text = ensureContrast("#171126", pane);
    const text2 = ensureContrast(mixHex("#514765", primary, 0.08), pane, 3.5);
    const muted = ensureContrast("#71677F", pane, 3);
    const border = mixHex("#DED7E8", primary, 0.12);
    const soft = mixHex("#F0EAFE", primary, 0.25);
    const onMine = ensureContrast(readableOn(primary), primary);
    tokens = makeTokenSet({
      primary,
      primaryHover,
      primaryActive,
      secondary,
      tertiary,
      colors,
      gradient,
      gradientSoft,
      bg,
      bg2,
      pane,
      rail: pane,
      text,
      text2,
      muted,
      border,
      soft,
      hover: mixHex(soft, "#FFFFFF", 0.35),
      bubbleMine: clean.mode === "gradient" ? gradient : primary,
      bubbleTheirs: mixHex(bg2, secondary, 0.12),
      onMine,
      onMineMeta: mixHex(onMine, primary, 0.25),
      elevated: pane,
      iconStrong: primary,
      secondaryBtnText: ensureContrast(primaryActive, soft),
      secondaryBtnBorder: mixHex(border, primary, 0.2),
    });
  } else {
    const bg = mixHex("#0B0812", primary, 0.1);
    const bg2 = mixHex("#100C19", primary, 0.12);
    const pane = mixHex("#171121", primary, 0.14);
    const elevated = mixHex("#21182E", primary, 0.16);
    const text = ensureContrast("#FAF8FF", pane);
    const text2 = ensureContrast("#B9AEC7", pane, 3);
    const muted = ensureContrast("#B9AEC7", pane, 2.8);
    const border = mixHex("#332541", primary, 0.2);
    const soft = mixHex("#281B3D", primary, 0.35);
    const onMine = ensureContrast(readableOn(primary), primary);
    tokens = makeTokenSet({
      primary,
      primaryHover,
      primaryActive,
      secondary,
      tertiary,
      colors,
      gradient,
      gradientSoft,
      bg,
      bg2,
      pane,
      rail: bg2,
      text,
      text2,
      muted,
      border,
      soft,
      hover: mixHex(soft, "#FFFFFF", 0.08),
      bubbleMine: primary,
      bubbleTheirs: elevated,
      onMine,
      onMineMeta: mixHex(onMine, "#FFFFFF", 0.2),
      elevated,
      iconStrong: primaryHover,
      secondaryBtnText: ensureContrast(text, soft),
      secondaryBtnBorder: border,
    });
  }

  const warning =
    hasLowContrastRisk(colors) || contrastRatio(tokens["--cl-text"], tokens["--cl-pane"]) < 4.2
      ? "Some colors may have low contrast."
      : "";

  return { baseMode, tokens, gradient: tokens["--cl-grad"], warning, theme: clean };
}

function makeTokenSet(p) {
  const tokens = {
    "--cl-primary": p.primary,
    "--cl-primary-hover": p.primaryHover,
    "--cl-primary-soft": p.soft,
    "--cl-theme-top": p.colors[0] || p.primary,
    "--cl-theme-mid": p.colors[1] || p.primary,
    "--cl-theme-bot": p.colors[2] || p.primaryHover,
    "--cl-theme-deep": p.primaryActive,
    "--cl-bg": p.bg,
    "--cl-bg-2": p.bg2,
    "--cl-pane": p.pane,
    "--cl-rail": p.rail,
    "--cl-main": p.bg,
    "--cl-hover": p.hover,
    "--cl-active": p.soft,
    "--cl-selected": p.soft,
    "--cl-purple": p.primary,
    "--cl-violet": p.primaryHover,
    "--cl-accent": p.tertiary,
    "--cl-border": p.border,
    "--cl-input-border": p.border,
    "--cl-text": p.text,
    "--cl-text-2": p.text2,
    "--cl-muted": p.muted,
    "--cl-placeholder": p.muted,
    "--cl-badge": p.primary,
    "--cl-danger": "#FF6B8A",
    "--cl-online": "#3CFF9A",
    "--cl-cyan": "#35E7FF",
    "--cl-warning": "#F59E0B",
    "--cl-grad": p.gradient,
    "--cl-grad-soft": p.gradientSoft,
    "--cl-bubble-mine": p.bubbleMine,
    "--cl-bubble-theirs": p.bubbleTheirs,
    "--cl-on-bubble-mine": p.onMine,
    "--cl-on-bubble-mine-meta": p.onMineMeta,
    "--cl-thread-bg": p.bg,
    "--cl-composer-bg": p.pane,
    "--cl-day-bg": p.elevated,
    "--cl-elevated": p.elevated,
    "--cl-icon": p.text2,
    "--cl-icon-strong": p.iconStrong,
    "--cl-menu-bg": p.elevated,
    "--cl-secondary-btn-bg": p.soft,
    "--cl-secondary-btn-text": p.secondaryBtnText,
    "--cl-secondary-btn-border": p.secondaryBtnBorder,
    "--primary": p.primary,
    "--primary-hover": p.primaryHover,
    "--primary-soft": p.soft,
    "--page-bg": p.bg,
    "--surface": p.pane,
    "--surface-2": p.bg2,
    "--ink": p.text,
    "--muted": p.muted,
    "--line": p.border,
    "--theme-grad": p.gradient,
    "--color-primary": p.primary,
    "--color-primary-hover": p.primaryHover,
    "--color-primary-active": p.primaryActive,
    "--color-secondary": p.secondary,
    "--color-accent": p.tertiary,
    "--color-background": p.bg,
    "--color-background-secondary": p.bg2,
    "--color-surface": p.pane,
    "--color-surface-hover": p.hover,
    "--color-surface-active": p.soft,
    "--color-text": p.text,
    "--color-text-secondary": p.text2,
    "--color-text-muted": p.muted,
    "--color-border": p.border,
    "--color-border-subtle": mixHex(p.border, p.pane, 0.4),
    "--color-gradient": p.gradient,
  };
  return tokens;
}

export function resolveOverrideValues(derivedTokens, overrides = {}) {
  const values = {};
  ALL_TOKENS.forEach((token) => {
    const custom = overrides[token.id];
    if (custom) {
      values[token.id] = custom;
      return;
    }
    if (token.inherit && values[token.inherit]) {
      values[token.id] = values[token.inherit];
      return;
    }
    if (token.derivedFrom && derivedTokens?.[token.derivedFrom]) {
      values[token.id] = derivedTokens[token.derivedFrom];
      return;
    }
    values[token.id] = derivedTokens?.["--cl-primary"] || "#6C63FF";
  });
  return values;
}

const COMPONENT_VAR_MAP = {
  "chat.bubbleOut": ["--cl-bubble-mine"],
  "chat.bubbleIn": ["--cl-bubble-theirs"],
  "chat.bubbleOutText": ["--cl-on-bubble-mine"],
  "chat.timeOut": ["--cl-on-bubble-mine-meta"],
  "chat.composer": ["--cl-composer-bg"],
  "chat.wallpaper": ["--cl-thread-bg"],
  "nav.rail": ["--cl-rail"],
  "nav.icon": ["--cl-icon"],
  "nav.badge": ["--cl-badge"],
};

export function applyOverridesToTokens(derivedTokens, overrides = {}) {
  const tokens = { ...(derivedTokens || {}) };
  const values = resolveOverrideValues(tokens, overrides);
  Object.entries(GLOBAL_CORE_MAP).forEach(([id, keys]) => {
    if (!overrides[id] || !values[id]) return;
    keys.forEach((key) => {
      tokens[key] = values[id];
    });
  });
  Object.entries(COMPONENT_VAR_MAP).forEach(([id, keys]) => {
    if (!overrides[id] || !values[id]) return;
    keys.forEach((key) => {
      tokens[key] = values[id];
    });
  });
  ALL_TOKENS.forEach((token) => {
    tokens[cssVarForToken(token.id)] = values[token.id];
  });
  return { tokens, values };
}

export function applyAiThemeVars(tokens, root = typeof document !== "undefined" ? document.documentElement : null) {
  if (!root || !tokens) return;
  Object.entries(tokens).forEach(([key, value]) => {
    if (value != null) root.style.setProperty(key, String(value));
  });
  root.setAttribute("data-ai-theme", "on");
}

export function clearAiThemeVars(root = typeof document !== "undefined" ? document.documentElement : null) {
  if (!root) return;
  AI_THEME_VAR_KEYS.forEach((key) => root.style.removeProperty(key));
  ALL_TOKENS.forEach((token) => root.style.removeProperty(cssVarForToken(token.id)));
  root.removeAttribute("data-ai-theme");
}

export function canAddColor(mode, colors) {
  return mode === "gradient" && (colors?.length || 0) < 5;
}

export function canRemoveColor(mode, colors) {
  return mode === "gradient" && (colors?.length || 0) > 2;
}

export {
  isValidHex,
  normalizeHex,
  buildGradient,
  parseColor,
  formatRgb,
  formatHsl,
  hexToRgb,
  rgbToHex,
  hexToHsl,
  hslToHex,
};
