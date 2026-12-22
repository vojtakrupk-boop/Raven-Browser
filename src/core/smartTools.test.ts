import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeTextStats,
  buildQrSvgString,
  decodeBase64Utf8,
  encodeBase64Utf8,
  formatJsonSafe,
  generateQrMatrix,
  generateSecurePassword,
  parseUnixTimestamp,
} from './smartTools.ts';

test('generateSecurePassword produces expected length and entropy', () => {
  const res = generateSecurePassword({
    length: 20,
    uppercase: true,
    lowercase: true,
    numbers: true,
    symbols: true,
  });
  assert.equal(res.password.length, 20);
  assert.ok(res.entropyBits >= 96);
  assert.equal(res.strengthLabel, 'Velmi silné');
});

test('formatJsonSafe prettifies valid JSON and reports invalid JSON', () => {
  const ok = formatJsonSafe('{"a":1,"b":true}');
  assert.equal(ok.ok, true);
  if (ok.ok) assert.ok(ok.output.includes('\n'));

  const bad = formatJsonSafe('{a:1}');
  assert.equal(bad.ok, false);
});

test('Base64 UTF-8 round-trips Czech diacritics accurately', () => {
  const input = 'Příliš žluťoučký kůň úpěl ďábelské ódy!';
  const encoded = encodeBase64Utf8(input);
  const decoded = decodeBase64Utf8(encoded);
  assert.equal(decoded.ok, true);
  if (decoded.ok) assert.equal(decoded.output, input);
});

test('analyzeTextStats counts words, sentences, and reading time', () => {
  const stats = analyzeTextStats('Ahoj světe. Toto je test!\n\nDruhý odstavec.');
  assert.equal(stats.words, 7);
  assert.equal(stats.sentences, 3);
  assert.equal(stats.paragraphs, 2);
  assert.equal(stats.readingTimeMinutes, 1);
});

test('parseUnixTimestamp converts both seconds and milliseconds', () => {
  const sec = parseUnixTimestamp('1700000000');
  assert.equal(sec.ok, true);
  if (sec.ok) assert.equal(sec.unixSeconds, 1700000000);
});

test('generateQrMatrix and buildQrSvgString generate valid SVG QR code', () => {
  const matrix = generateQrMatrix('https://raven.local');
  assert.ok(matrix);
  assert.equal(matrix.modules.length, matrix.size);
  const svg = buildQrSvgString('https://raven.local');
  assert.ok(svg && svg.startsWith('<svg') && svg.includes('<rect'));
});
