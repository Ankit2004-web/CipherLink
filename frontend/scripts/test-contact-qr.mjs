import assert from "node:assert/strict";
import { describe, it } from "node:test";
import QRCode from "qrcode";
import {
  chatPathWithContact,
  isLoopbackOrigin,
  isPrivateIpv4,
  makeContactShareUrl,
} from "../src/shared/lib/contactLink.js";

describe("contact QR links", () => {
  it("keeps the full username in a chat URL", () => {
    const url = makeContactShareUrl(
      "ANKIT2004",
      "http://192.168.1.23:5000"
    );
    assert.equal(url, "http://192.168.1.23:5000/chat?contact=ANKIT2004");
    assert.match(url, /ANKIT2004/);
    assert.ok(!url.includes("127.0.0.1"));
  });

  it("encodes a long production URL without truncation", () => {
    const url = makeContactShareUrl(
      "ANKIT2004",
      "https://cipherlink.onrender.com"
    );
    assert.equal(
      url,
      "https://cipherlink.onrender.com/chat?contact=ANKIT2004"
    );
  });

  it("detects loopback vs LAN origins", () => {
    assert.equal(isLoopbackOrigin("http://127.0.0.1:5000"), true);
    assert.equal(isLoopbackOrigin("http://localhost:5000"), true);
    assert.equal(isLoopbackOrigin("http://192.168.1.23:5000"), false);
    assert.equal(isPrivateIpv4("192.168.1.23"), true);
    assert.equal(isPrivateIpv4("cipherlink.onrender.com"), false);
  });

  it("preserves the contact query on chat routes", () => {
    assert.equal(chatPathWithContact("?contact=ANKIT2004"), "/chat?contact=ANKIT2004");
    assert.equal(chatPathWithContact(""), "/chat");
  });

  it("builds a standards-compliant QR that holds the full URL", async () => {
    const url = makeContactShareUrl(
      "ANKIT2004",
      "http://192.168.1.23:5000"
    );
    const qr = QRCode.create(url, { errorCorrectionLevel: "M" });
    assert.ok(qr.version >= 3, `expected QR version >= 3, got ${qr.version}`);
    const png = await QRCode.toDataURL(url, {
      errorCorrectionLevel: "M",
      margin: 4,
      width: 256,
    });
    assert.match(png, /^data:image\/png;base64,/);
    assert.ok(png.length > 800, "PNG payload should not be a truncated stub");
  });
});
