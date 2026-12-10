import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  WALLPAPER_PRESET_IDS,
  customWallpaperValue,
  parseCustomWallpaperId,
  sanitizeWallpaperValue,
  validateWallpaperFile,
  validateWallpaperPrompt,
  wallpaperCssClass,
  wallpaperLabel,
} from "../src/shared/wallpaper/wallpaperUtils.js";

describe("wallpaperUtils", () => {
  it("recognizes presets and custom media wallpapers", () => {
    assert.equal(wallpaperCssClass("aurora"), "aurora");
    assert.equal(wallpaperCssClass("custom:42"), "custom");
    assert.equal(wallpaperCssClass("nope"), "default");
    assert.equal(parseCustomWallpaperId("custom:7"), 7);
    assert.equal(parseCustomWallpaperId("aurora"), null);
    assert.equal(customWallpaperValue(9), "custom:9");
    assert.equal(customWallpaperValue(0), null);
    assert.equal(sanitizeWallpaperValue("custom:3"), "custom:3");
    assert.equal(sanitizeWallpaperValue("bad"), "default");
    assert.equal(wallpaperLabel("custom:1"), "Custom");
    assert.ok(WALLPAPER_PRESET_IDS.has("default"));
  });

  it("validates prompts", () => {
    assert.equal(validateWallpaperPrompt("").ok, false);
    assert.equal(validateWallpaperPrompt("ab").ok, false);
    assert.equal(validateWallpaperPrompt("x".repeat(501)).ok, false);
    const ok = validateWallpaperPrompt("  neon city at night  ");
    assert.equal(ok.ok, true);
    assert.equal(ok.prompt, "neon city at night");
  });

  it("validates gallery files", () => {
    assert.equal(validateWallpaperFile(null).ok, false);
    assert.equal(
      validateWallpaperFile({ name: "a.gif", type: "image/gif", size: 100 }).ok,
      false
    );
    assert.equal(
      validateWallpaperFile({ name: "a.png", type: "image/png", size: 9 * 1024 * 1024 }).ok,
      false
    );
    assert.equal(
      validateWallpaperFile({ name: "a.webp", type: "image/webp", size: 1000 }).ok,
      true
    );
  });
});
