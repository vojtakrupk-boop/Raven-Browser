export interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
}

export interface PasswordResult {
  password: string;
  entropyBits: number;
  strengthLabel: 'Slabé' | 'Střední' | 'Silné' | 'Velmi silné';
}

export function generateSecurePassword(options: PasswordOptions): PasswordResult {
  const length = Math.max(6, Math.min(64, Math.floor(options.length || 16)));
  let pool = '';
  if (options.lowercase) pool += 'abcdefghijklmnopqrstuvwxyz';
  if (options.uppercase) pool += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (options.numbers) pool += '0123456789';
  if (options.symbols) pool += '!@#$%^&*()-_=+[]{}:;,.?';
  if (!pool) pool = 'abcdefghijklmnopqrstuvwxyz0123456789';

  const bytes = new Uint32Array(length);
  globalThis.crypto.getRandomValues(bytes);

  let password = '';
  for (let i = 0; i < length; i++) {
    password += pool[bytes[i] % pool.length];
  }

  const entropyBits = Math.round(length * Math.log2(pool.length));
  const strengthLabel: PasswordResult['strengthLabel'] =
    entropyBits >= 96
      ? 'Velmi silné'
      : entropyBits >= 68
        ? 'Silné'
        : entropyBits >= 48
          ? 'Střední'
          : 'Slabé';

  return { password, entropyBits, strengthLabel };
}

export async function computeSha256Hex(input: string): Promise<string> {
  const enc = new TextEncoder().encode(input);
  const hash = await globalThis.crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function formatJsonSafe(raw: string, minify = false): { ok: true; output: string } | { ok: false; error: string } {
  if (!raw.trim()) return { ok: false, error: 'Zadejte JSON text.' };
  try {
    const parsed = JSON.parse(raw);
    return { ok: true, output: JSON.stringify(parsed, null, minify ? 0 : 2) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? `Neplatný JSON: ${err.message}` : 'Neplatný JSON.',
    };
  }
}

export function encodeBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function decodeBase64Utf8(encoded: string): { ok: true; output: string } | { ok: false; error: string } {
  try {
    const clean = encoded.trim().replace(/\s+/g, '');
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return { ok: true, output: new TextDecoder().decode(bytes) };
  } catch {
    return { ok: false, error: 'Neplatný Base64 řetězec.' };
  }
}

export interface TextStats {
  chars: number;
  charsNoSpaces: number;
  words: number;
  sentences: number;
  paragraphs: number;
  readingTimeMinutes: number;
}

export function analyzeTextStats(text: string): TextStats {
  const trimmed = text.trim();
  const chars = text.length;
  const charsNoSpaces = text.replace(/\s+/g, '').length;
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const sentences = trimmed
    ? trimmed
        .split(/[.!?]+/)
        .map((s) => s.trim())
        .filter(Boolean).length
    : 0;
  const paragraphs = trimmed
    ? trimmed
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean).length
    : 0;
  const readingTimeMinutes = words === 0 ? 0 : Math.max(1, Math.ceil(words / 200));

  return { chars, charsNoSpaces, words, sentences, paragraphs, readingTimeMinutes };
}

export function parseUnixTimestamp(raw: string): { ok: true; iso: string; czech: string; unixSeconds: number; unixMs: number } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: 'Zadejte časové razítko nebo datum.' };
  let ms: number;
  if (/^-?\d+$/.test(trimmed)) {
    const n = Number(trimmed);
    ms = Math.abs(n) < 1e12 ? n * 1000 : n;
  } else {
    ms = Date.parse(trimmed);
  }
  if (!Number.isFinite(ms)) return { ok: false, error: 'Nepodařilo se rozpoznat datum nebo timestamp.' };
  const date = new Date(ms);
  return {
    ok: true,
    iso: date.toISOString(),
    czech: date.toLocaleString('cs-CZ', { dateStyle: 'full', timeStyle: 'medium' }),
    unixSeconds: Math.floor(ms / 1000),
    unixMs: ms,
  };
}

/**
 * Pure offline SVG QR Code encoder (Version 1–6, Byte mode, ECC Level L).
 * Zero external dependencies and zero network requests (safe for private URLs/text).
 */
const QR_CAPACITIES_L = [0, 17, 32, 53, 78, 106, 134];
const QR_EC_CODEWORDS_L = [0, 7, 10, 15, 20, 26, 18]; // per block
const QR_BLOCKS_L = [0, 1, 1, 1, 1, 1, 2];
const QR_DATA_CODEWORDS_L = [0, 19, 34, 55, 80, 108, 136];
const QR_ALIGN_CENTERS: number[][] = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34]];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): number[] {
  let g = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(g.length + 1).fill(0);
    for (let j = 0; j < g.length; j++) {
      next[j] ^= g[j];
      next[j + 1] ^= gfMul(g[j], GF_EXP[i]);
    }
    g = next;
  }
  return g;
}

function rsComputeEcc(data: number[], ecLen: number): number[] {
  const gen = rsGeneratorPoly(ecLen);
  const res = new Array(ecLen).fill(0);
  for (const byte of data) {
    const factor = byte ^ res[0];
    res.shift();
    res.push(0);
    if (factor !== 0) {
      for (let j = 0; j < ecLen; j++) {
        res[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return res;
}

function bchFormatBits(data: number): number {
  let d = data << 10;
  const g = 0x537;
  for (let i = 14; i >= 10; i--) {
    if ((d >> i) & 1) d ^= g << (i - 10);
  }
  return ((data << 10) | d) ^ 0x5412;
}

export function generateQrMatrix(text: string): { size: number; modules: boolean[][] } | null {
  const bytes = Array.from(new TextEncoder().encode(text));
  if (bytes.length === 0 || bytes.length > 134) return null;

  let version = 1;
  while (version <= 6 && bytes.length > QR_CAPACITIES_L[version]) version++;
  if (version > 6) return null;

  const totalData = QR_DATA_CODEWORDS_L[version];
  const ecPerBlock = QR_EC_CODEWORDS_L[version];
  const numBlocks = QR_BLOCKS_L[version];

  // Bit stream (mode 0100 = Byte)
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);
  const maxBits = totalData * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j];
    codewords.push(val);
  }
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (codewords.length < totalData) {
    codewords.push(padBytes[padIdx % 2]);
    padIdx++;
  }

  // Split blocks & compute ECC
  const blockSize = Math.floor(totalData / numBlocks);
  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  let offset = 0;
  for (let b = 0; b < numBlocks; b++) {
    const chunk = codewords.slice(offset, offset + blockSize);
    offset += blockSize;
    dataBlocks.push(chunk);
    ecBlocks.push(rsComputeEcc(chunk, ecPerBlock));
  }

  const finalBytes: number[] = [];
  for (let i = 0; i < blockSize; i++) {
    for (let b = 0; b < numBlocks; b++) finalBytes.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (let b = 0; b < numBlocks; b++) finalBytes.push(ecBlocks[b][i]);
  }

  const finalBits: number[] = [];
  for (const b of finalBytes) {
    for (let i = 7; i >= 0; i--) finalBits.push((b >> i) & 1);
  }

  const size = 17 + 4 * version;
  const modules: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false));
  const reserved: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false));

  const placeFinder = (row: number, col: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = row + r;
        const cc = col + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const dark =
          inOuter &&
          (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        modules[rr][cc] = dark;
        reserved[rr][cc] = true;
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    modules[6][i] = i % 2 === 0;
    modules[i][6] = i % 2 === 0;
    reserved[6][i] = true;
    reserved[i][6] = true;
  }

  // Alignment patterns
  const centers = QR_ALIGN_CENTERS[version];
  if (centers.length > 0) {
    for (const r of centers) {
      for (const c of centers) {
        if ((r < 9 && c < 9) || (r < 9 && c > size - 10) || (r > size - 10 && c < 9)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            modules[r + dr][c + dc] = dark;
            reserved[r + dr][c + dc] = true;
          }
        }
      }
    }
  }

  // Dark module & reserve format info areas
  modules[4 * version + 9][8] = true;
  reserved[4 * version + 9][8] = true;
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      reserved[8][i] = true;
      reserved[i][8] = true;
    }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][size - 1 - i] = true;
    reserved[size - 1 - i][8] = true;
  }

  // Place data bits with mask 0: (row + col) % 2 === 0
  let bitIdx = 0;
  let upward = true;
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const row = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const cc = col - dc;
        if (reserved[row][cc]) continue;
        const rawBit = bitIdx < finalBits.length ? finalBits[bitIdx++] : 0;
        const masked = (row + cc) % 2 === 0 ? rawBit ^ 1 : rawBit;
        modules[row][cc] = masked === 1;
      }
    }
    upward = !upward;
  }

  // Format bits for ECC Level L (01) + Mask 0 (000) => 0b01000
  const fmt = bchFormatBits(0b01000);
  for (let i = 0; i <= 5; i++) modules[8][i] = ((fmt >> (14 - i)) & 1) === 1;
  modules[8][7] = ((fmt >> 8) & 1) === 1;
  modules[8][8] = ((fmt >> 7) & 1) === 1;
  modules[7][8] = ((fmt >> 6) & 1) === 1;
  for (let i = 9; i <= 14; i++) modules[14 - i][8] = ((fmt >> (14 - i)) & 1) === 1;

  for (let i = 0; i < 7; i++) modules[size - 1 - i][8] = ((fmt >> (14 - i)) & 1) === 1;
  for (let i = 7; i < 15; i++) modules[8][size - 15 + i] = ((fmt >> (14 - i)) & 1) === 1;

  return { size, modules };
}

export function buildQrSvgString(text: string, moduleSize = 8, margin = 3): string | null {
  const qr = generateQrMatrix(text);
  if (!qr) return null;
  const full = qr.size + margin * 2;
  const px = full * moduleSize;
  const rects: string[] = [];
  for (let r = 0; r < qr.size; r++) {
    for (let c = 0; c < qr.size; c++) {
      if (qr.modules[r][c]) {
        rects.push(`<rect x="${(c + margin) * moduleSize}" y="${(r + margin) * moduleSize}" width="${moduleSize}" height="${moduleSize}"/>`);
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${px} ${px}" width="${px}" height="${px}" shape-rendering="crispEdges"><rect width="${px}" height="${px}" fill="#ffffff"/><g fill="#111827">${rects.join('')}</g></svg>`;
}
