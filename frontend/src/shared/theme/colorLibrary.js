import { hslToHex, normalizeHex } from "./colorUtils.js";

export const COLOR_LIBRARY_CATEGORIES = [
  "All",
  "Reds",
  "Oranges",
  "Yellows",
  "Greens",
  "Teals",
  "Cyans",
  "Blues",
  "Indigos",
  "Purples",
  "Violets",
  "Magentas",
  "Pinks",
  "Browns",
  "Grays",
  "Neutrals",
  "Pastels",
  "Neons",
  "Earth Tones",
];

const CURATED = [
  ["#FFEBEE", "Pastels"],
  ["#FFCDD2", "Pastels"],
  ["#EF5350", "Reds"],
  ["#C62828", "Reds"],
  ["#FF5722", "Oranges"],
  ["#FF9800", "Oranges"],
  ["#FFC107", "Yellows"],
  ["#FFEB3B", "Neons"],
  ["#CDDC39", "Neons"],
  ["#8BC34A", "Greens"],
  ["#4CAF50", "Greens"],
  ["#009688", "Teals"],
  ["#26A69A", "Teals"],
  ["#00BCD4", "Cyans"],
  ["#00ACC1", "Cyans"],
  ["#2196F3", "Blues"],
  ["#1565C0", "Blues"],
  ["#3F51B5", "Indigos"],
  ["#303F9F", "Indigos"],
  ["#673AB7", "Purples"],
  ["#512DA8", "Purples"],
  ["#7E57C2", "Violets"],
  ["#9575CD", "Violets"],
  ["#E91E63", "Magentas"],
  ["#C2185B", "Magentas"],
  ["#F48FB1", "Pinks"],
  ["#F06292", "Pinks"],
  ["#795548", "Browns"],
  ["#5D4037", "Earth Tones"],
  ["#8D6E63", "Earth Tones"],
  ["#9E9E9E", "Grays"],
  ["#616161", "Grays"],
  ["#37474F", "Neutrals"],
  ["#263238", "Neutrals"],
  ["#39FF14", "Neons"],
  ["#FF10F0", "Neons"],
  ["#00FFFF", "Neons"],
  ["#FFD700", "Neons"],
];

function classifyHue(h, s, l) {
  if (s < 12 && l > 8 && l < 92) {
    if (l > 85) return "Pastels";
    if (l < 25) return "Neutrals";
    return "Grays";
  }
  if (s >= 85 && l >= 45 && l <= 65) return "Neons";
  if (s <= 35 && l >= 55 && l <= 88) return "Pastels";
  if (h >= 15 && h < 45 && l < 45 && s < 55) return "Earth Tones";
  if (h >= 15 && h < 45 && s < 45) return "Browns";
  if (h < 15 || h >= 350) return "Reds";
  if (h < 38) return "Oranges";
  if (h < 55) return "Yellows";
  if (h < 85) return "Greens";
  if (h < 100) return "Teals";
  if (h < 125) return "Cyans";
  if (h < 155) return "Blues";
  if (h < 185) return "Indigos";
  if (h < 210) return "Purples";
  if (h < 235) return "Violets";
  if (h < 285) return "Magentas";
  if (h < 330) return "Pinks";
  return "Reds";
}

function generateSwatches() {
  const seen = new Set();
  const out = [];

  function push(hex, category, name) {
    const n = normalizeHex(hex);
    if (!n || seen.has(n)) return;
    seen.add(n);
    out.push({ hex: n, category, name: name || n });
  }

  CURATED.forEach(([hex, cat]) => push(hex, cat));

  for (let h = 0; h < 360; h += 10) {
    for (const s of [92, 78, 64, 50, 36]) {
      for (const l of [18, 28, 38, 48, 58, 68, 78]) {
        const hex = hslToHex(h, s, l);
        push(hex, classifyHue(h, s, l));
      }
    }
  }

  for (let l = 5; l <= 95; l += 7) {
    push(hslToHex(0, 0, l), l > 85 ? "Pastels" : l < 20 ? "Neutrals" : "Grays");
  }

  return out;
}

export const COLOR_LIBRARY = generateSwatches();

export const QUICK_PALETTES = [
  {
    id: "default",
    label: "Default",
    mode: "gradient",
    colors: ["#6C63FF", "#00C6FF", "#FF45B5"],
    gradientType: "linear",
    gradientAngle: 135,
  },
  {
    id: "ocean",
    label: "Ocean",
    mode: "gradient",
    colors: ["#0F2027", "#203A43", "#2C5364", "#00C6FF"],
    gradientType: "linear",
    gradientAngle: 160,
  },
  {
    id: "sunset",
    label: "Sunset",
    mode: "gradient",
    colors: ["#FF512F", "#F09819", "#FF45B5"],
    gradientType: "linear",
    gradientAngle: 120,
  },
  {
    id: "forest",
    label: "Forest",
    mode: "gradient",
    colors: ["#134E5E", "#71B280", "#22C55E"],
    gradientType: "linear",
    gradientAngle: 145,
  },
  {
    id: "royal",
    label: "Royal",
    mode: "gradient",
    colors: ["#141E30", "#6C63FF", "#512DA8"],
    gradientType: "linear",
    gradientAngle: 135,
  },
  {
    id: "pastel",
    label: "Pastel",
    mode: "gradient",
    colors: ["#FFD6E8", "#C4B5FD", "#A5F3FC", "#BBF7D0"],
    gradientType: "linear",
    gradientAngle: 120,
  },
  {
    id: "monochrome",
    label: "Monochrome",
    mode: "gradient",
    colors: ["#1A1A2E", "#4A4A68", "#9AA3B5", "#E8EAEF"],
    gradientType: "linear",
    gradientAngle: 180,
  },
  {
    id: "neon",
    label: "Neon",
    mode: "gradient",
    colors: ["#39FF14", "#00FFFF", "#FF10F0", "#FFD700"],
    gradientType: "linear",
    gradientAngle: 90,
  },
];

export const GRADIENT_PRESETS = [
  { id: "aurora", label: "Aurora", colors: ["#6C63FF", "#00C6FF", "#FF45B5"], type: "linear", angle: 135 },
  { id: "sunset", label: "Sunset", colors: ["#FF512F", "#F09819"], type: "linear", angle: 120 },
  { id: "ocean", label: "Ocean", colors: ["#0F2027", "#203A43", "#2C5364"], type: "linear", angle: 160 },
  { id: "forest", label: "Forest", colors: ["#134E5E", "#71B280"], type: "linear", angle: 145 },
  { id: "candy", label: "Candy", colors: ["#FC466B", "#3F5EFB"], type: "linear", angle: 90 },
  { id: "midnight", label: "Midnight", colors: ["#141E30", "#243B55"], type: "radial", angle: 0 },
  { id: "prism", label: "Prism", colors: ["#FF0080", "#7928CA", "#0070F3", "#00DFD8"], type: "conic", angle: 0 },
  { id: "ember", label: "Ember", colors: ["#FF416C", "#FF4B2B"], type: "linear", angle: 45 },
  { id: "mint", label: "Mint", colors: ["#11998E", "#38EF7D"], type: "linear", angle: 135 },
  { id: "slate", label: "Slate", colors: ["#334155", "#64748B", "#94A3B8"], type: "linear", angle: 180 },
];
