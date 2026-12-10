import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, "preview-qa");
const BASE = process.env.CIPHERLINK_URL || "http://127.0.0.1:5000";

mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  channel: process.env.PW_CHANNEL || "msedge",
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1440, height: 980 } });

async function shot(name) {
  const path = join(OUT, `${name}.png`);
  await page.screenshot({ path, fullPage: false });
  console.log("saved", path);
}

try {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle", timeout: 30000 });
  await page.waitForSelector(".login-page, .cl-login-card", { timeout: 15000 });
  await shot("01-production-login");

  await page.locator("#username, input[autocomplete='username']").first().fill("alice");
  await page.locator("#password, input[type='password']").first().fill("alice123");
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForSelector(".cl-chat, .cl-rail", { timeout: 20000 });
  await shot("02-production-chat");

  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByText("Appearance", { exact: true }).click();
  await page.waitForSelector(".cl-ai-page-tabs, .cl-ai-preview-iframe", { timeout: 20000 });
  await shot("03-studio-login-preview");

  const frame = page.frameLocator(".cl-ai-preview-iframe");
  await frame.locator(".login-page, .cl-login-card").first().waitFor({ timeout: 15000 });
  const loginHasHero = await frame.locator(".cl-login-card, .login-page").count();
  console.log("preview login real nodes:", loginHasHero);

  for (const [tab, selector] of [
    ["Chat", ".cl-chat .cl-rail, .cl-chat-shell"],
    ["Calls", ".cl-wa-calls, .cl-chat-shell"],
    ["Status", ".cl-wa-status, .cl-chat-shell"],
    ["Settings", ".cl-settings, .cl-set-nav, .cl-chat-shell"],
  ]) {
    await page.getByRole("tab", { name: tab, exact: true }).click();
    await frame.locator(selector).first().waitFor({ timeout: 20000 });
    await page.waitForTimeout(600);
    await shot(`04-preview-${tab.toLowerCase()}`);
    const hasRail = await frame.locator(".cl-rail").count();
    const hasPane = await frame.locator(".cl-pane, .cl-settings, .cl-set-nav").count();
    console.log(`preview ${tab}: rail=${hasRail} pane=${hasPane}`);
    if (hasRail < 1) throw new Error(`${tab} preview is missing the production nav rail`);
  }

  console.log("Live preview is rendering production CipherLink UI.");
} finally {
  await browser.close();
}
