/** Compact QR (versions 1–3, ECC L, mask 0) for CipherLink contact links. */

const EXP = new Array(512);
const LOG = new Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
})();

function gfMul(a, b) {
  if (!a || !b) return 0;
  return EXP[(LOG[a] + LOG[b]) % 255];
}

function rsEncode(data, ecCount) {
  let gen = [1];
  for (let i = 0; i < ecCount; i++) {
    const next = new Array(gen.length + 1).fill(0);
    for (let j = 0; j < gen.length; j++) {
      next[j] ^= gen[j];
      next[j + 1] ^= gfMul(gen[j], EXP[i]);
    }
    gen = next;
  }
  const res = new Array(ecCount).fill(0);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ res[0];
    res.shift();
    res.push(0);
    if (!factor) continue;
    for (let j = 0; j < ecCount; j++) res[j] ^= gfMul(gen[j + 1], factor);
  }
  return res;
}

function pushBits(bits, value, len) {
  for (let i = len - 1; i >= 0; i--) bits.push((value >>> i) & 1);
}

export function makeQrMatrix(text) {
  const bytes = Array.from(new TextEncoder().encode(String(text || "")));
  const specs = [
    { v: 1, size: 21, ec: 7, dataCw: 19 },
    { v: 2, size: 25, ec: 10, dataCw: 34 },
    { v: 3, size: 29, ec: 15, dataCw: 55 },
  ];
  const spec = specs.find((s) => bytes.length + 3 <= s.dataCw) || specs[2];
  const payload = bytes.slice(0, Math.max(0, spec.dataCw - 3));

  const bits = [];
  pushBits(bits, 0b0100, 4);
  pushBits(bits, payload.length, 8);
  for (const b of payload) pushBits(bits, b, 8);
  const capacity = spec.dataCw * 8;
  for (let i = 0; i < Math.min(4, capacity - bits.length); i++) bits.push(0);
  while (bits.length % 8) bits.push(0);

  const data = [];
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | (bits[i + j] || 0);
    data.push(v);
  }
  let padAlt = 0;
  while (data.length < spec.dataCw) {
    data.push(padAlt++ % 2 === 0 ? 0xec : 0x11);
  }
  const codewords = data.concat(rsEncode(data, spec.ec));
  const size = spec.size;
  const mod = Array.from({ length: size }, () => Array(size).fill(null));

  const setFinder = (r, c) => {
    for (let y = -1; y <= 7; y++) {
      for (let x = -1; x <= 7; x++) {
        const rr = r + y;
        const cc = c + x;
        if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
        const inBox = x >= 0 && y >= 0 && x <= 6 && y <= 6;
        const on =
          inBox &&
          (x === 0 ||
            x === 6 ||
            y === 0 ||
            y === 6 ||
            (x >= 2 && x <= 4 && y >= 2 && y <= 4));
        mod[rr][cc] = on;
      }
    }
  };
  setFinder(0, 0);
  setFinder(0, size - 7);
  setFinder(size - 7, 0);

  for (let i = 8; i < size - 8; i++) {
    if (mod[6][i] === null) mod[6][i] = i % 2 === 0;
    if (mod[i][6] === null) mod[i][6] = i % 2 === 0;
  }
  mod[size - 8][8] = true;

  for (let i = 0; i < 9; i++) {
    if (i === 6) continue;
    if (mod[8][i] === null) mod[8][i] = false;
    if (mod[i][8] === null) mod[i][8] = false;
  }
  for (let i = 0; i < 8; i++) {
    if (mod[8][size - 1 - i] === null) mod[8][size - 1 - i] = false;
    if (mod[size - 1 - i][8] === null) mod[size - 1 - i][8] = false;
  }

  if (spec.v >= 2) {
    const pos = spec.v === 2 ? 18 : 22;
    for (let y = -2; y <= 2; y++) {
      for (let x = -2; x <= 2; x++) {
        mod[pos + y][pos + x] =
          Math.abs(x) === 2 || Math.abs(y) === 2 || (x === 0 && y === 0);
      }
    }
  }

  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  const nextBit = () => {
    if (bitIdx >= totalBits) return 0;
    const cw = codewords[bitIdx >> 3];
    const bit = (cw >>> (7 - (bitIdx & 7))) & 1;
    bitIdx += 1;
    return bit;
  };

  let up = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col -= 1;
    for (let i = 0; i < size; i++) {
      const row = up ? size - 1 - i : i;
      for (let d = 0; d < 2; d++) {
        const c = col - d;
        if (mod[row][c] !== null) continue;
        const raw = nextBit();
        mod[row][c] = (row + c) % 2 === 0 ? !raw : !!raw;
      }
    }
    up = !up;
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (mod[r][c] === null) mod[r][c] = false;
    }
  }
  return mod;
}

export function qrMatrixToDataUrl(matrix, { dark = "#100B1A", light = "#F5F0FF", scale = 8, margin = 2 } = {}) {
  const n = matrix.length;
  const dim = (n + margin * 2) * scale;
  const canvas = document.createElement("canvas");
  canvas.width = dim;
  canvas.height = dim;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, dim, dim);
  ctx.fillStyle = dark;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) ctx.fillRect((c + margin) * scale, (r + margin) * scale, scale, scale);
    }
  }
  return canvas.toDataURL("image/png");
}

export function makeContactQrDataUrl(username, origin = typeof window !== "undefined" ? window.location.origin : "") {
  const url = `${origin}/static/react/?contact=${encodeURIComponent(username)}`;
  return { url, dataUrl: qrMatrixToDataUrl(makeQrMatrix(url)) };
}
