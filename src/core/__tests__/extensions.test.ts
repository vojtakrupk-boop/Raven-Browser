import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildChromeWebStoreUrl,
  buildCrxDownloadUrl,
  CURATED_CHROME_EXTENSIONS,
  isValidExtensionId,
  normalizeInstalledExtension,
  parseChromeExtensionId,
} from '../extensions.ts';

test('parseChromeExtensionId parses Chrome Web Store URLs and raw 32-char IDs', () => {
  const ublock = 'cjpalhdlnbpafiamejdnhcphjbkeiagm';
  assert.equal(isValidExtensionId(ublock), true);
  assert.equal(isValidExtensionId('invalid'), false);
  assert.equal(parseChromeExtensionId(ublock), ublock);
  assert.equal(
    parseChromeExtensionId(`https://chromewebstore.google.com/detail/ublock-origin/${ublock}?hl=cs`),
    ublock
  );
  assert.equal(
    parseChromeExtensionId(`https://chrome.google.com/webstore/detail/ublock-origin/${ublock}`),
    ublock
  );
  assert.equal(parseChromeExtensionId('https://example.com/not-an-extension'), null);
});

test('buildChromeWebStoreUrl and buildCrxDownloadUrl return safe store URLs', () => {
  const id = 'cjpalhdlnbpafiamejdnhcphjbkeiagm';
  assert.equal(buildChromeWebStoreUrl(id), `https://chromewebstore.google.com/detail/${id}`);
  assert.match(buildCrxDownloadUrl(id), new RegExp(`clients2\\.google\\.com.*${id}`));
});

test('normalizeInstalledExtension validates and fills defaults', () => {
  assert.equal(normalizeInstalledExtension({ id: 'bad' }), null);
  const ext = normalizeInstalledExtension({
    id: 'nngceckbapebfimnlniiiahkandclblb',
    name: 'Bitwarden',
    enabled: false,
  });
  assert.ok(ext);
  assert.equal(ext.name, 'Bitwarden');
  assert.equal(ext.enabled, false);
  assert.ok(CURATED_CHROME_EXTENSIONS.length >= 4);
  for (const item of CURATED_CHROME_EXTENSIONS) {
    assert.equal(isValidExtensionId(item.id), true, `Invalid curated ext ID: ${item.id}`);
  }
});
