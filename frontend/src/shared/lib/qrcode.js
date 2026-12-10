import QRCode from "qrcode";
import { isLoopbackOrigin, isPrivateIpv4, makeContactShareUrl } from "@/shared/lib/contactLink";

function originIsLocal(origin) {
  if (isLoopbackOrigin(origin)) return true;
  try {
    return isPrivateIpv4(new URL(origin, "http://local.invalid").hostname);
  } catch {
    return false;
  }
}

const QR_OPTS = {
  errorCorrectionLevel: "M",
  margin: 4,
  width: 512,
  color: { dark: "#100B1A", light: "#F5F0FF" },
};

async function fetchShareOrigin() {
  try {
    const res = await fetch("/api/share-origin", { credentials: "include" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function resolveShareOrigin() {
  const here = typeof window !== "undefined" ? window.location.origin : "";
  if (here && !isLoopbackOrigin(here)) {
    return { origin: here.replace(/\/+$/, ""), local: originIsLocal(here) };
  }
  const data = await fetchShareOrigin();
  if (data?.origin) {
    const origin = String(data.origin).replace(/\/+$/, "");
    return {
      origin,
      local: data.local !== false || originIsLocal(origin),
    };
  }
  return { origin: here, local: originIsLocal(here) };
}

export async function makeContactQrDataUrl(username, origin) {
  const resolved = origin
    ? { origin: String(origin).replace(/\/+$/, ""), local: originIsLocal(origin) }
    : await resolveShareOrigin();
  const url = makeContactShareUrl(username, resolved.origin);
  const dataUrl = await QRCode.toDataURL(url, QR_OPTS);
  return { url, dataUrl, local: Boolean(resolved.local || originIsLocal(resolved.origin)) };
}
