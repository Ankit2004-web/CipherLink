import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, "register-qa");
const BASE = process.env.CIPHERLINK_URL || "http://127.0.0.1:5000";

mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  channel: process.env.PW_CHANNEL || "msedge",
  headless: true,
});

async function shot(page, name) {
  const path = join(OUT, `${name}.png`);
  await page.screenshot({ path, fullPage: false });
  console.log("saved", path);
}

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 980 } });
  await page.addInitScript(() => {
    localStorage.setItem("cipherlink-theme", "dark");
  });
  await page.goto(`${BASE}/register`, { waitUntil: "networkidle", timeout: 30000 });
  await page.waitForSelector(".register-page, .cl-reg-card", { timeout: 15000 });

  const hasHero = await page.locator(".cl-reg-hero").isVisible();
  const hasCard = await page.locator(".cl-reg-card").isVisible();
  const hasUser = await page.locator("#username").count();
  const hasEmail = await page.locator("#email").count();
  console.log("dark desktop", { hasHero, hasCard, hasUser, hasEmail });
  if (!hasHero || !hasCard || hasUser < 1) throw new Error("Dark desktop layout missing hero/card/username");
  if (hasEmail) throw new Error("Email field should not exist");
  await shot(page, "dark-1440");

  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForTimeout(200);
  await shot(page, "dark-1920");

  await page.setViewportSize({ width: 1024, height: 900 });
  await page.waitForTimeout(200);
  await shot(page, "dark-1024");

  await page.setViewportSize({ width: 768, height: 1024 });
  await page.waitForTimeout(200);
  const heroOnTablet = await page.locator(".cl-reg-hero").isVisible();
  console.log("dark 768 hero visible", heroOnTablet);
  if (!heroOnTablet) throw new Error("Tablet should keep a reduced hero");
  await shot(page, "dark-768");

  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(200);
  const heroOnMobile = await page.locator(".cl-reg-hero").isVisible();
  if (heroOnMobile) throw new Error("Hero should hide on mobile");
  await shot(page, "dark-375");

  await page.setViewportSize({ width: 1440, height: 980 });
  await page.getByRole("button", { name: "Light theme" }).click();
  await page.waitForTimeout(400);
  const theme = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  const heroOnLight = await page.locator(".cl-reg-hero").isVisible();
  const heading = await page.locator("#register-card-title").innerText();
  const badgeOnLight = await page.locator(".cl-reg-badge").isVisible();
  console.log("light desktop", { theme, heroOnLight, heading, badgeOnLight });
  if (theme !== "light") throw new Error("Theme did not switch to light");
  if (!heroOnLight) throw new Error("Light theme must keep the split hero");
  if (!badgeOnLight) throw new Error("Light theme must keep the encryption badge");
  if (heading !== "Create Account") throw new Error("Light heading should match dark copy");
  await shot(page, "light-1440");

  const boxes = await page.evaluate(() => {
    const take = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: Math.round(r.x),
        y: Math.round(r.y),
        w: Math.round(r.width),
        h: Math.round(r.height),
      };
    };
    return {
      hero: take(".cl-reg-hero"),
      card: take(".cl-reg-card"),
      illust: take(".cl-reg-illust"),
      features: take(".cl-reg-features"),
      badge: take(".cl-reg-badge"),
    };
  });
  await page.getByRole("button", { name: "Dark theme" }).click();
  await page.waitForTimeout(350);
  const darkBoxes = await page.evaluate(() => {
    const take = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: Math.round(r.x),
        y: Math.round(r.y),
        w: Math.round(r.width),
        h: Math.round(r.height),
      };
    };
    return {
      hero: take(".cl-reg-hero"),
      card: take(".cl-reg-card"),
      illust: take(".cl-reg-illust"),
      features: take(".cl-reg-features"),
      badge: take(".cl-reg-badge"),
    };
  });
  console.log("layout light", boxes);
  console.log("layout dark", darkBoxes);
  for (const key of Object.keys(boxes)) {
    const a = boxes[key];
    const b = darkBoxes[key];
    if (!a || !b) throw new Error(`Missing layout box for ${key}`);
    const dx = Math.abs(a.x - b.x);
    const dy = Math.abs(a.y - b.y);
    const dw = Math.abs(a.w - b.w);
    const dh = Math.abs(a.h - b.h);
    if (dx > 2 || dy > 2 || dw > 2 || dh > 2) {
      throw new Error(`${key} shifted between themes: light=${JSON.stringify(a)} dark=${JSON.stringify(b)}`);
    }
  }
  await page.getByRole("button", { name: "Light theme" }).click();
  await page.waitForTimeout(300);

  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(200);
  await shot(page, "light-375");

  await page.setViewportSize({ width: 1440, height: 980 });
  await page.getByRole("button", { name: "Create secure account" }).click();
  await page.waitForSelector(".cl-field-error", { timeout: 5000 });
  const errors = await page.locator(".cl-field-error").allInnerTexts();
  console.log("empty submit errors", errors);
  if (errors.length < 2) throw new Error("Expected validation errors");
  await shot(page, "validation");

  await page.locator("#username").fill("qa");
  await page.locator("#password").fill("secret12");
  await page.locator("#confirm").fill("secret12");
  await page.getByRole("button", { name: "Show password" }).first().click();
  const pwType = await page.locator("#password").getAttribute("type");
  if (pwType !== "text") throw new Error("Password visibility toggle failed");
  console.log("password visibility", pwType);

  const signIn = page.getByRole("link", { name: "Sign in" });
  const href = await signIn.getAttribute("href");
  if (!href || !href.includes("login")) throw new Error(`Sign in href unexpected: ${href}`);

  const stored = await page.locator("#username").inputValue();
  await page.getByRole("button", { name: "Dark theme" }).click();
  await page.waitForTimeout(300);
  const afterSwitch = await page.locator("#username").inputValue();
  if (stored !== afterSwitch) throw new Error("Theme switch cleared the form");
  console.log("theme switch preserved username", afterSwitch);

  console.log("Register page verification passed.");
} finally {
  await browser.close();
}
