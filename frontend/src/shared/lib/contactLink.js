const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

export function isLoopbackHost(host) {
  const name = String(host || "")
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, "");
  return LOOPBACK_HOSTS.has(name);
}

export function isLoopbackOrigin(origin) {
  try {
    return isLoopbackHost(new URL(origin, "http://local.invalid").hostname);
  } catch {
    return false;
  }
}

export function isPrivateIpv4(host) {
  const parts = String(host || "").split(".");
  if (parts.length !== 4) return false;
  const n = parts.map((p) => Number(p));
  if (n.some((v) => !Number.isInteger(v) || v < 0 || v > 255)) return false;
  if (n[0] === 10) return true;
  if (n[0] === 192 && n[1] === 168) return true;
  if (n[0] === 172 && n[1] >= 16 && n[1] <= 31) return true;
  return false;
}

export function contactQueryFromSearch(search) {
  try {
    const handle = String(new URLSearchParams(search || "").get("contact") || "").trim();
    return handle ? `?contact=${encodeURIComponent(handle)}` : "";
  } catch {
    return "";
  }
}

export function chatPathWithContact(search) {
  return `/chat${contactQueryFromSearch(search)}`;
}

export function loginPathWithContact(search) {
  return `/login${contactQueryFromSearch(search)}`;
}

export function registerPathWithContact(search) {
  return `/register${contactQueryFromSearch(search)}`;
}

export function makeContactShareUrl(username, origin) {
  const handle = String(username || "").trim();
  const root = String(origin || "").replace(/\/+$/, "");
  return `${root}/chat?contact=${encodeURIComponent(handle)}`;
}
