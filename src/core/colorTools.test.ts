import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHarmoniousPalette,
  contrastRatio,
  hexToRgb,
  hslToRgb,
  normalizeHex,
  rgbToHex,
  rgbToHsl,
} from './colorTools.ts';

test('normalizeHex expands 3-char hex and uppercases', () => {
  assert.equal(normalizeHex('#abc'), '#AABBCC');
  assert.equal(normalizeHex('1a73e8'), '#1A73E8');
  assert.equal(normalizeHex('invalid'), null);
});

test('HEX/RGB/HSL conversions roundtrip accurately', () => {
  const rgb = hexToRgb('#1A73E8');
  assert.ok(rgb);
  const hsl = rgbToHsl(rgb);
  const back = hslToRgb(hsl);
  assert.ok(Math.abs(back.r - rgb.r) <= 3);
  assert.equal(rgbToHex(rgb), '#1A73E8');
});

test('buildHarmoniousPalette returns 5 valid hex colors', () => {
  const pal = buildHarmoniousPalette('#1A73E8');
  assert.equal(pal.length, 5);
  for (const hex of pal) {
    assert.match(hex, /^#[0-9A-F]{6}$/);
  }
});

test('contrastRatio gives 21 for black on white', () => {
  assert.equal(contrastRatio('#000000', '#FFFFFF'), 21);
});
