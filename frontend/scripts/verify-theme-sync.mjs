import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, "theme-sync-qa");
const BASE = process.env.CIPHERLINK_URL || "http://127.0.0.1:5000";
const TOL = 2;

mkdirSync(OUT, { recursive: true });

const VIEWPORTS = [
  { name: "1920", width: 1920, height: 1080 },
  { name: "1440", width: 1440, height: 980 },
  { name: "1280", width: 1280, height: 800 },
  { name: "1024", width: 1024, height: 768 },
  { name: "768", width: 768, height: 1024 },
  { name: "390", width: 390, height: 844 },
];

const PAGES = [
  {
    id: "login",
    path: "/login",
    wait: ".login-page .cl-login-card",
    selectors: [
      ".login-layout",
      ".login-hero",
      ".login-panel",
      ".cl-login-card",
      ".cl-login-icon",
      ".hero-preview--frame",
      ".hero-preview-bar",
      ".security-footer",
    ],
    mobileHidden: [".login-hero", ".hero-preview--frame"],
  },
  {
    id: "register",
    path: "/register",
    wait: ".register-page .cl-reg-card",
    selectors: [
      ".cl-reg-layout",
      ".cl-reg-hero",
      ".cl-reg-card",
      ".cl-reg-illust",
      ".cl-reg-features",
      ".cl-reg-badge",
      ".cl-reg-submit",
    ],
    mobileHidden: [".cl-reg-hero", ".cl-reg-illust", ".cl-reg-features"],
  },
  {
    id: "forgot",
    path: "/forgot-password",
    wait: ".login-page .login-card",
    selectors: [".forgot-panel", ".login-card", ".login-card-head", ".forgot-actions", ".security-footer"],
  },
  {
    id: "learn",
    path: "/learn/aes-256-gcm",
    wait: ".technique-page .technique-card",
    selectors: [".technique-topbar", ".technique-card", ".technique-badge", ".technique-related-grid"],
  },
];

function takeBoxes(selectors) {
  const take = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return { missing: true };
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") {
      return { hidden: true };
    }
    const r = el.getBoundingClientRect();
    return {
      x: Math.round(r.x),
      y: Math.round(r.y),
      w: Math.round(r.width),
      h: Math.round(r.height),
    };
  };
  const out = {};
  for (const sel of selectors) out[sel] = take(sel);
  return out;
}

function diffBoxes(light, dark, mobileHidden, viewportName) {
  const errors = [];
  const isMobile = Number(viewportName) <= 860;
  for (const sel of Object.keys(light)) {
    const a = light[sel];
    const b = dark[sel];
    if (isMobile && mobileHidden?.includes(sel)) continue;
    if (a?.hidden && b?.hidden) continue;
    if (a?.missing && b?.missing) continue;
    if (a?.missing || b?.missing) {
      errors.push(`${sel}: present in one theme only light=${JSON.stringify(a)} dark=${JSON.stringify(b)}`);
      continue;
    }
    if (Boolean(a?.hidden) !== Boolean(b?.hidden)) {
      errors.push(`${sel}: visibility mismatch light=${JSON.stringify(a)} dark=${JSON.stringify(b)}`);
      continue;
    }
    if (a.hidden) continue;
    for (const k of ["x", "y", "w", "h"]) {
      if (Math.abs(a[k] - b[k]) > TOL) {
        errors.push(`${sel} ${k}: light ${a[k]} vs dark ${b[k]}`);
      }
    }
  }
  return errors;
}

async function setTheme(page, theme) {
  await page.evaluate((next) => {
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("cipherlink-theme", next);
    } catch {
      /* ignore */
    }
  }, theme);
  await page.waitForTimeout(350);
}

async function shot(page, name) {
  const path = join(OUT, `${name}.png`);
  await page.screenshot({ path, fullPage: false });
  console.log("saved", path);
}

const browser = await chromium.launch({
  channel: process.env.PW_CHANNEL || "msedge",
  headless: true,
});

const failures = [];

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 980 } });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    localStorage.setItem("cipherlink-theme", "light");
  });

  for (const spec of PAGES) {
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`${BASE}${spec.path}`, { waitUntil: "networkidle", timeout: 30000 });
      await page.waitForSelector(spec.wait, { timeout: 15000 });

      await setTheme(page, "light");
      const lightBoxes = await page.evaluate(takeBoxes, spec.selectors);
      await shot(page, `${spec.id}-light-${vp.name}`);

      await setTheme(page, "dark");
      const darkBoxes = await page.evaluate(takeBoxes, spec.selectors);
      await shot(page, `${spec.id}-dark-${vp.name}`);

      const errs = diffBoxes(lightBoxes, darkBoxes, spec.mobileHidden, vp.name);
      if (errs.length) {
        console.log(`FAIL ${spec.id} @${vp.name}`, errs);
        failures.push(`${spec.id}@${vp.name}: ${errs.join("; ")}`);
      } else {
        console.log(`ok ${spec.id} @${vp.name}`, { light: lightBoxes, dark: darkBoxes });
      }
    }
  }

  await page.setViewportSize({ width: 1440, height: 980 });
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle", timeout: 30000 });
  await page.waitForSelector(".cl-login-card", { timeout: 15000 });
  await setTheme(page, "light");
  await page.fill("#username", "alice");
  await page.fill("#password", "alice123");
  await page.locator(".cl-btn.primary, button[type='submit']").first().click();
  try {
    await page.waitForURL("**/chat", { timeout: 12000 });
    await page.waitForSelector(".cl-chat", { timeout: 12000 });
    const chatSelectors = [".cl-chat", ".cl-chat-shell", ".cl-rail", ".cl-pane", ".cl-empty"];
    await setTheme(page, "light");
    const lightChat = await page.evaluate(takeBoxes, chatSelectors);
    await shot(page, "chat-light-1440");
    await setTheme(page, "dark");
    const darkChat = await page.evaluate(takeBoxes, chatSelectors);
    await shot(page, "chat-dark-1440");
    const chatErrs = diffBoxes(lightChat, darkChat, [], "1440");
    if (chatErrs.length) {
      console.log("FAIL chat @1440", chatErrs);
      failures.push(`chat@1440: ${chatErrs.join("; ")}`);
    } else {
      console.log("ok chat empty @1440", { lightChat, darkChat });
    }

    const firstChat = page.locator(".cl-contact").first();
    if (await firstChat.count()) {
      await firstChat.click();
      await page.waitForSelector(".cl-composer", { timeout: 8000 });
      const openSelectors = [".cl-chat-shell", ".cl-composer", ".cl-thread"];
      await setTheme(page, "light");
      const lightOpen = await page.evaluate(takeBoxes, openSelectors);
      await shot(page, "chat-open-light-1440");
      await setTheme(page, "dark");
      const darkOpen = await page.evaluate(takeBoxes, openSelectors);
      await shot(page, "chat-open-dark-1440");
      const openErrs = diffBoxes(lightOpen, darkOpen, [], "1440");
      if (openErrs.length) {
        console.log("FAIL chat open @1440", openErrs);
        failures.push(`chat-open@1440: ${openErrs.join("; ")}`);
      } else {
        console.log("ok chat open @1440", { lightOpen, darkOpen });
      }
    }
  } catch (err) {
    console.log("chat login skipped:", err.message);
    failures.push(`chat unverified: ${err.message}`);
  }

  if (failures.length) {
    console.error("\nTheme sync failures:\n- " + failures.join("\n- "));
    process.exitCode = 1;
  } else {
    console.log("\nAll inspected pages match light/dark geometry within ±2px.");
  }
} finally {
  await browser.close();
}
