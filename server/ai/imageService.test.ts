import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPollinationsImageUrl,
  resolveImageDimensions,
  resolveImageStyle,
  sanitizeImagePrompt,
} from './imageService.ts';

test('sanitizeImagePrompt trims whitespace and caps length', () => {
  assert.equal(sanitizeImagePrompt('  krkavec\nna\tstromě  '), 'krkavec na stromě');
  assert.equal(sanitizeImagePrompt('a'.repeat(900)).length, 600);
});

test('resolveImageDimensions allowlists valid aspect ratios and defaults safely', () => {
  assert.deepEqual(resolveImageDimensions('16:9'), {
    aspectRatio: '16:9',
    width: 1024,
    height: 576,
  });
  assert.deepEqual(resolveImageDimensions('999:1'), {
    aspectRatio: '1:1',
    width: 768,
    height: 768,
  });
});

test('resolveImageStyle falls back to realistic for unknown presets', () => {
  assert.equal(resolveImageStyle('watercolor'), 'watercolor');
  assert.equal(resolveImageStyle('__proto__'), 'realistic');
});

test('buildPollinationsImageUrl enforces https host and nologo flag', () => {
  const raw = buildPollinationsImageUrl({
    prompt: 'minimalist raven icon',
    width: 768,
    height: 768,
    seed: 42,
  });
  const parsed = new URL(raw);
  assert.equal(parsed.protocol, 'https:');
  assert.equal(parsed.hostname, 'image.pollinations.ai');
  assert.equal(parsed.searchParams.get('width'), '768');
  assert.equal(parsed.searchParams.get('seed'), '42');
  assert.equal(parsed.searchParams.get('nologo'), 'true');
});
