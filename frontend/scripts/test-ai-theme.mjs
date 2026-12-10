import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  adjustLightness,
  buildGradient,
  contrastRatio,
  ensureContrast,
  formatHsl,
  formatRgb,
  hslToHex,
  isValidHex,
  normalizeHex,
  parseColor,
  relativeLuminance,
  rgbToHex,
} from "../src/shared/theme/colorUtils.js";
import {
  applyOverridesToTokens,
  canAddColor,
  canRemoveColor,
  deriveAiThemeTokens,
  resolveOverrideValues,
  sanitizeAiTheme,
  validateAiThemeDraft,
} from "../src/shared/theme/aiTheme.js";
import {
  classifyTokenRole,
  colorMatchesFamily,
  contrastRequirement,
  getSuggestedColors,
  usageSummary,
} from "../src/shared/theme/colorSuggestions.js";
import {
  pageUsageStats,
  searchPageTokens,
  tokensForPage,
} from "../src/shared/theme/themeCatalog.js";

describe("colorUtils", () => {
  it("normalizes hex values", () => {
    assert.equal(normalizeHex("#abc"), "#AABBCC");
    assert.equal(normalizeHex("6C63FF"), "#6C63FF");
    assert.equal(normalizeHex("nope"), null);
    assert.equal(isValidHex("#00C6FF"), true);
  });

  it("computes luminance and contrast", () => {
    assert.ok(relativeLuminance("#FFFFFF") > relativeLuminance("#000000"));
    assert.ok(contrastRatio("#000000", "#FFFFFF") > 20);
    assert.ok(contrastRatio(ensureContrast("#FFFF00", "#FFFFFF"), "#FFFFFF") >= 4.2);
  });

  it("builds gradients in color order", () => {
    const g = buildGradient(["#6C63FF", "#00C6FF", "#FF6B9D"], 135);
    assert.match(g, /#6C63FF.*#00C6FF.*#FF6B9D/);
    assert.ok(adjustLightness("#6C63FF", 0.2));
  });

  it("parses HEX, RGB, and HSL into the same 24-bit sRGB space", () => {
    assert.equal(parseColor("#6C63FF"), "#6C63FF");
    assert.equal(parseColor("rgb(108, 99, 255)"), "#6C63FF");
    assert.equal(parseColor("rgba(108, 99, 255, 0.5)"), "#6C63FF");
    assert.equal(rgbToHex(0, 0, 0), "#000000");
    assert.equal(rgbToHex(255, 255, 255), "#FFFFFF");
    assert.match(formatRgb("#6C63FF"), /^rgb\(108, 99, 255\)$/);
    assert.match(formatHsl("#6C63FF"), /^hsl\(\d+, \d+%, \d+%\)$/);
    assert.equal(parseColor(formatRgb("#112233")), "#112233");
    assert.ok(parseColor(hslToHex(200, 50, 40)));
    assert.equal(parseColor("not-a-color"), null);
  });
});

describe("aiTheme validation", () => {
  it("requires 2-5 colors for gradient and 1 for solid", () => {
    assert.equal(validateAiThemeDraft({ mode: "gradient", colors: ["#6C63FF"] }).ok, false);
    assert.equal(validateAiThemeDraft({ mode: "gradient", colors: ["#6C63FF", "#00C6FF"] }).ok, true);
    assert.equal(
      validateAiThemeDraft({
        mode: "gradient",
        colors: ["#111111", "#222222", "#333333", "#444444", "#555555", "#666666"],
      }).ok,
      false
    );
    assert.equal(validateAiThemeDraft({ mode: "solid", colors: ["#6C63FF"] }).ok, true);
    assert.equal(validateAiThemeDraft({ mode: "solid", colors: ["#6C63FF", "#00C6FF"] }).ok, false);
  });

  it("enforces add/remove rules", () => {
    assert.equal(canAddColor("gradient", ["#1", "#2"]), true);
    assert.equal(canAddColor("gradient", ["#1", "#2", "#3", "#4", "#5"]), false);
    assert.equal(canAddColor("solid", ["#1"]), false);
    assert.equal(canRemoveColor("gradient", ["#1", "#2"]), false);
    assert.equal(canRemoveColor("gradient", ["#1", "#2", "#3"]), true);
  });

  it("sanitizes invalid payloads", () => {
    assert.equal(sanitizeAiTheme(null), null);
    assert.equal(sanitizeAiTheme({ mode: "gradient", colors: ["bad"] }), null);
    const solid = sanitizeAiTheme({ mode: "solid", colors: ["#abc"] });
    assert.equal(solid.mode, "solid");
    assert.deepEqual(solid.colors, ["#AABBCC"]);
    assert.deepEqual(solid.overrides, {});
  });
});

describe("aiTheme derivation", () => {
  it("derives semantic tokens for solid and gradient", () => {
    const solid = deriveAiThemeTokens({ mode: "solid", colors: ["#6C63FF"] });
    assert.equal(solid.theme.mode, "solid");
    assert.ok(solid.tokens["--cl-primary"]);
    assert.ok(solid.tokens["--color-primary"]);
    assert.ok(solid.tokens["--cl-grad"]);
    assert.ok(["light", "dark"].includes(solid.baseMode));

    const gradient = deriveAiThemeTokens({
      mode: "gradient",
      colors: ["#6C63FF", "#00C6FF", "#FF6B9D"],
    });
    assert.match(gradient.gradient, /#6C63FF.*#00C6FF.*#FF6B9D/);
    assert.equal(gradient.tokens["--color-gradient"], gradient.gradient);
  });

  it("handles extreme colors without throwing", () => {
    const white = deriveAiThemeTokens({ mode: "solid", colors: ["#FFFFFF"] });
    const black = deriveAiThemeTokens({ mode: "solid", colors: ["#000000"] });
    assert.ok(white.tokens["--cl-text"]);
    assert.ok(black.tokens["--cl-text"]);
    assert.ok(contrastRatio(white.tokens["--cl-text"], white.tokens["--cl-pane"]) >= 3);
  });
});

describe("aiTheme persistence helpers", () => {
  it("falls back safely on invalid saved theme data", () => {
    assert.equal(sanitizeAiTheme({ mode: "gradient", colors: [] }), null);
    assert.equal(sanitizeAiTheme({ mode: "nope", colors: ["#6C63FF"] }), null);
    assert.equal(sanitizeAiTheme({ mode: "solid", colors: ["zzz"] }), null);
    const fallback = sanitizeAiTheme({ mode: "gradient", colors: ["#6C63FF", "#00C6FF"] });
    assert.equal(fallback.mode, "gradient");
    assert.deepEqual(fallback.colors, ["#6C63FF", "#00C6FF"]);
    assert.deepEqual(fallback.overrides, {});
  });

  it("allows 2 through 5 gradient colors and blocks a 6th add", () => {
    const two = ["#111111", "#222222"];
    const five = ["#111111", "#222222", "#333333", "#444444", "#555555"];
    assert.equal(validateAiThemeDraft({ mode: "gradient", colors: two }).ok, true);
    assert.equal(validateAiThemeDraft({ mode: "gradient", colors: [...two, "#333333"] }).ok, true);
    assert.equal(validateAiThemeDraft({ mode: "gradient", colors: five }).ok, true);
    assert.equal(canAddColor("gradient", five), false);
    assert.equal(canRemoveColor("gradient", two), false);
  });

  it("lets component tokens inherit global primary until customized", () => {
    const derived = deriveAiThemeTokens({ mode: "solid", colors: ["#6C63FF"] });
    const inherited = resolveOverrideValues(derived.tokens, {});
    assert.equal(inherited["login.signIn"], inherited["global.primary"]);
    const custom = resolveOverrideValues(derived.tokens, { "login.signIn": "#2563EB" });
    assert.equal(custom["login.signIn"], "#2563EB");
    assert.notEqual(custom["login.signIn"], custom["global.primary"]);
    const applied = applyOverridesToTokens(derived.tokens, { "chat.send": "#06B6D4" });
    assert.equal(applied.values["chat.send"], "#06B6D4");
    assert.notEqual(applied.tokens["--cl-primary"], "#06B6D4");
  });
});

describe("context-aware color suggestions", () => {
  it("classifies tokens by role", () => {
    assert.equal(classifyTokenRole("chat.bubbleOut"), "bubbleOut");
    assert.equal(classifyTokenRole("login.signIn"), "button");
    assert.equal(classifyTokenRole("global.text"), "text");
    assert.equal(classifyTokenRole("global.error"), "error");
    assert.equal(contrastRequirement("text"), 4.5);
  });

  it("recommends different families for light and dark", () => {
    const values = {
      "global.primary": "#6C63FF",
      "global.secondary": "#00C6FF",
      "global.background": "#15112A",
      "global.surface": "#231C40",
      "global.text": "#FAF8FF",
    };
    const dark = getSuggestedColors({
      appearanceMode: "dark",
      token: "chat.bubbleOut",
      values,
      palette: ["#6C63FF", "#00C6FF"],
    });
    const light = getSuggestedColors({
      appearanceMode: "light",
      token: "chat.bubbleOut",
      values: { ...values, "global.background": "#F8FAFC", "global.surface": "#FFFFFF", "global.text": "#111827" },
      palette: ["#4F46E5", "#0284C7"],
    });
    assert.equal(dark.mode, "dark");
    assert.equal(light.mode, "light");
    assert.ok(dark.groups.some((g) => g.id === "suggested" && g.colors.length));
    assert.ok(light.groups.some((g) => g.id === "suggested" && g.colors.length));
    assert.notDeepEqual(dark.groups[0].colors, light.groups[0].colors);
  });

  it("keeps text suggestions readable against the surface", () => {
    const result = getSuggestedColors({
      appearanceMode: "dark",
      token: "global.text",
      values: {
        "global.background": "#15112A",
        "global.surface": "#231C40",
        "global.primary": "#6C63FF",
        "global.text": "#FAF8FF",
      },
    });
    const textGroup = result.groups.find((g) => g.id === "suggested");
    assert.ok(textGroup.colors.length);
    textGroup.colors.forEach((hex) => {
      assert.ok(contrastRatio(hex, "#231C40") >= 3);
    });
  });

  it("filters families and reports usage", () => {
    assert.equal(colorMatchesFamily("#2563EB", "Blue"), true);
    assert.equal(colorMatchesFamily("#FAF8FF", "White"), true);
    const usage = usageSummary("global.primary", { "login.signIn": "#2563EB" });
    assert.ok(usage.count >= 1);
    assert.ok(!usage.using.some((token) => token.id === "login.signIn"));
  });

  it("accepts componentType/tokenType and family filters", () => {
    const outgoing = getSuggestedColors({
      appearanceMode: "dark",
      componentType: "message",
      tokenType: "outgoingBackground",
      backgroundColor: "#15112A",
      existingPalette: ["#6C63FF", "#00C6FF"],
    });
    assert.equal(outgoing.role, "bubbleOut");
    assert.ok(outgoing.groups.some((group) => group.id === "suggested" && group.colors.length));

    const blue = getSuggestedColors({
      appearanceMode: "dark",
      token: "chat.bubbleOut",
      family: "Blue",
      backgroundColor: "#15112A",
    });
    const suggested = blue.groups.find((group) => group.id === "suggested");
    assert.ok(suggested.colors.length);
    suggested.colors.forEach((hex) => {
      assert.equal(colorMatchesFamily(hex, "Blue"), true);
    });
  });
});

describe("page-wise component inventory", () => {
  it("lists real login and chat components without inventing unused pages", () => {
    const loginIds = tokensForPage("login").map((token) => token.id);
    assert.ok(loginIds.includes("login.signIn"));
    assert.ok(loginIds.includes("login.username"));
    assert.ok(loginIds.includes("login.heroTitle"));
    assert.ok(loginIds.includes("login.feature"));
    assert.ok(!loginIds.includes("chat.bubbleOut"));

    const chatIds = tokensForPage("chat").map((token) => token.id);
    assert.ok(chatIds.includes("chat.bubbleOut"));
    assert.ok(chatIds.includes("nav.settings"));
    assert.ok(chatIds.includes("chat.send"));
    assert.ok(!chatIds.includes("login.signIn"));
  });

  it("recalculates custom vs inherited counts from overrides", () => {
    const before = pageUsageStats("chat", {});
    const after = pageUsageStats("chat", { "chat.bubbleOut": "#FF4D8D" });
    assert.ok(before.components > 10);
    assert.equal(after.custom, before.custom + 1);
    assert.equal(after.inherited, before.inherited - 1);
    assert.equal(after.components, before.components);
  });

  it("keeps outgoing message independent from Primary unless linked", () => {
    const derived = deriveAiThemeTokens({
      mode: "solid",
      colors: ["#7C3AED"],
      overrides: { "chat.bubbleOut": "#FF4D8D" },
    });
    const merged = applyOverridesToTokens(derived.tokens, { "chat.bubbleOut": "#FF4D8D" });
    assert.equal(merged.values["chat.bubbleOut"], "#FF4D8D");
    assert.notEqual(merged.values["global.primary"], "#FF4D8D");
    assert.equal(merged.tokens["--cl-bubble-mine"], "#FF4D8D");
    assert.notEqual(merged.tokens["--cl-primary"], "#FF4D8D");
  });

  it("searches page components without leaking other pages", () => {
    const hits = searchPageTokens("outgoing", "chat").map((token) => token.id);
    assert.ok(hits.includes("chat.bubbleOut"));
    assert.ok(!hits.includes("login.signIn"));
    const settings = tokensForPage("settings").map((token) => token.id);
    assert.ok(settings.includes("settings.logout"));
    assert.ok(settings.includes("nav.settings"));
  });
});
