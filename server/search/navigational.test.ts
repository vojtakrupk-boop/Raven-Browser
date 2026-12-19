import assert from 'node:assert/strict';
import test from 'node:test';
import { applyNavigationalBoost, matchBrandDirectory } from './navigational';
import type { WebSearchResult } from './types';

function makeResult(title: string, url: string, snippet = 'Test'): WebSearchResult {
  let host = '';
  try {
    host = new URL(url).hostname.replace(/^www\./, '');
  } catch {
    host = url;
  }
  return {
    id: `res-${host}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    url,
    displayUrl: host,
    snippet,
    source: 'bing',
  };
}

test('matchBrandDirectory resolves alza to alza.cz with 4 sitelinks', () => {
  const brand = matchBrandDirectory('alza');
  assert.ok(brand);
  assert.equal(brand.domain, 'alza.cz');
  assert.match(brand.url, /^https:\/\/www\.alza\.cz\/?$/);
  assert.equal(brand.sitelinks.length, 4);
});

test('matchBrandDirectory ignores Czech diacritics and domain suffix', () => {
  const csfd = matchBrandDirectory('čsfd');
  assert.ok(csfd);
  assert.equal(csfd.domain, 'csfd.cz');

  const alzaCz = matchBrandDirectory('Alza.cz');
  assert.ok(alzaCz);
  assert.equal(alzaCz.domain, 'alza.cz');
});

test('applyNavigationalBoost pins official brand #1 with sitelinks and removes duplicate host', () => {
  const raw: WebSearchResult[] = [
    makeResult('Recenze Alza', 'https://recenze.example.cz/alza'),
    makeResult('Alza.cz — starý popisek', 'https://www.alza.cz/'),
    makeResult('Slevové kupóny Alza', 'https://kupony.example.cz/alza'),
  ];

  const boosted = applyNavigationalBoost('alza', raw);
  assert.equal(boosted[0].displayUrl, 'alza.cz');
  assert.equal(boosted[0].isOfficialBrand, true);
  assert.equal(boosted[0].sitelinks?.length, 4);
  assert.equal(
    boosted.filter((r) => r.displayUrl === 'alza.cz').length,
    1,
    'Should not duplicate official brand homepage'
  );
  assert.equal(boosted.length, 3);
});

test('applyNavigationalBoost dynamically promotes exact-host stem match', () => {
  const raw: WebSearchResult[] = [
    makeResult('Článek o firmaXYZ', 'https://blog.example.cz/firmaxyz'),
    makeResult('FirmaXYZ — oficiální web', 'https://www.firmaxyz.cz/'),
  ];

  const boosted = applyNavigationalBoost('firmaxyz', raw);
  assert.equal(boosted[0].displayUrl, 'firmaxyz.cz');
});

test('applyNavigationalBoost leaves multi-word non-navigational queries unchanged', () => {
  const raw: WebSearchResult[] = [
    makeResult('Nejlepší kancelářská židle 2026', 'https://testy.example.cz/zidle'),
    makeResult('Židle na Alza.cz', 'https://www.alza.cz/kancelarske-zidle'),
  ];

  const boosted = applyNavigationalBoost('ergonomická kancelářská židle', raw);
  assert.equal(boosted[0].url, raw[0].url);
  assert.equal(boosted[0].isOfficialBrand, undefined);
});
