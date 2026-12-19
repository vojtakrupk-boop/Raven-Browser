import assert from 'node:assert/strict';
import test from 'node:test';
import {
  interleaveProductCards,
  isQueryRelevantToText,
  parseIkeaProductsJson,
  parseZboziProductsHtml,
  selectRelevantAiSources,
} from './shopping.ts';
import type { WebSearchResult } from './types.ts';

test('parseZboziProductsHtml parses real Zbozi ProductDefault markup accurately', () => {
  const html = `
    <article class="ProductDefault_product__p1em_">
      <a href="/vyrobek/bols-14-jidelni-zidle-svetle-seda-dub-sonoma/">
        <img alt="Bols 14 jídelní židle" src="https://d25-a.sdn.cz/d_25/c_img_gX_C0/EBFBeG3.jpeg?fl=res%2C197%2C197%2C1%7Cwebp%2C80"/>
      </a>
      <h3 class="ProductDefault_name__1sLs6">Bols 14 jídelní židle světle šedá/dub sonoma</h3>
      <p class="ColorfulPrice_price__EVZYr ProductDefault_price__K1Mxg">od&nbsp;896&nbsp;Kč</p>
      <p class="ProductDefault_shopCount__VYqH5">v&nbsp;2 obchodech</p>
      <p class="ProductDefault_info__XjuXq ProductDefault_description__k9JNZ">Masivní bukové dřevo.</p>
    </article>
  `;
  const cards = parseZboziProductsHtml(html, 10);
  assert.equal(cards.length, 1);
  assert.equal(cards[0].title, 'Bols 14 jídelní židle světle šedá/dub sonoma');
  assert.equal(cards[0].url, 'https://www.zbozi.cz/vyrobek/bols-14-jidelni-zidle-svetle-seda-dub-sonoma/');
  assert.equal(cards[0].priceText, 'od 896 Kč');
  assert.equal(
    cards[0].thumbnailUrl,
    'https://d25-a.sdn.cz/d_25/c_img_gX_C0/EBFBeG3.jpeg?fl=res%2C197%2C197%2C1%7Cwebp%2C80'
  );
  assert.match(cards[0].shopName, /Zboží\.cz/);
  assert.match(cards[0].snippet || '', /Masivní bukové dřevo/);
});

test('parseIkeaProductsJson parses relevant Czech furniture and rejects irrelevant items', () => {
  const payload = {
    searchResultPage: {
      products: {
        main: {
          items: [
            {
              product: {
                id: '30605423',
                name: 'SANDSBERG',
                typeName: 'Židle',
                pipUrl: 'https://www.ikea.com/cz/cs/p/sandsberg-zidle-cerna-30605423/',
                mainImageUrl: 'https://www.ikea.com/cz/cs/images/products/sandsberg.jpg',
                salesPrice: { numeral: 1290, currencyCode: 'CZK' },
              },
            },
            {
              product: {
                id: '999',
                name: 'KALLAX',
                typeName: 'Policový díl',
                pipUrl: 'https://www.ikea.com/cz/cs/p/kallax-999/',
                mainImageUrl: 'https://www.ikea.com/cz/cs/images/products/kallax.jpg',
                salesPrice: { numeral: 1490, currencyCode: 'CZK' },
              },
            },
          ],
        },
      },
    },
  };

  const chairResults = parseIkeaProductsJson(payload, 'židle', 6);
  assert.equal(chairResults.length, 1);
  assert.equal(chairResults[0].title, 'SANDSBERG — Židle');
  assert.equal(chairResults[0].priceText, '1 290 Kč');
  assert.equal(chairResults[0].shopName, 'IKEA.cz');

  const phoneResults = parseIkeaProductsJson(payload, 'iphone', 6);
  assert.equal(phoneResults.length, 0);
});

test('isQueryRelevantToText handles Czech diacritics and inflected stems', () => {
  assert.equal(isQueryRelevantToText('židle', 'Jídelní zidle dubová'), true);
  assert.equal(isQueryRelevantToText('židle', 'Zalužnyj jednal v Londýně'), false);
});

test('interleaveProductCards mixes IKEA and Zbozi cards without duplicates', () => {
  const ikea = [
    { id: 'i1', title: 'I1', url: 'https://ikea.com/1', shopName: 'IKEA.cz', displayUrl: 'ikea.com' },
    { id: 'i2', title: 'I2', url: 'https://ikea.com/2', shopName: 'IKEA.cz', displayUrl: 'ikea.com' },
  ];
  const zbozi = [
    { id: 'z1', title: 'Z1', url: 'https://zbozi.cz/1', shopName: 'Zboží.cz', displayUrl: 'zbozi.cz' },
    { id: 'z2', title: 'Z2', url: 'https://zbozi.cz/2', shopName: 'Zboží.cz', displayUrl: 'zbozi.cz' },
  ];
  const mixed = interleaveProductCards(ikea, zbozi, 4);
  assert.equal(mixed.length, 4);
  assert.equal(mixed[0].id, 'i1');
  assert.equal(mixed[1].id, 'z1');
});

test('selectRelevantAiSources drops unrelated breaking news when on-topic sources exist', () => {
  const list: WebSearchResult[] = [
    {
      id: 'gnews-1',
      title: 'Zalužnyj jednal s partnery',
      url: 'https://news.google.com/articles/1',
      displayUrl: 'idnes.cz › zprávy',
      snippet: 'Politická zpráva bez souvislosti.',
      source: 'iDNES.cz',
    },
    {
      id: 'ikea-1',
      title: 'SANDSBERG — Židle',
      url: 'https://www.ikea.com/cz/cs/p/sandsberg',
      displayUrl: 'ikea.com › cz',
      snippet: 'Klasická jídelní židle.',
      source: 'IKEA.cz',
    },
    {
      id: 'zbozi-1',
      title: 'Bols 14 jídelní židle',
      url: 'https://www.zbozi.cz/vyrobek/bols-14/',
      displayUrl: 'zbozi.cz › vyrobek',
      snippet: 'Porovnání cen židlí v českých obchodech.',
      source: 'Zboží.cz',
    },
  ];
  const picked = selectRelevantAiSources('židle', list, 5);
  assert.equal(picked.some((r) => r.id === 'gnews-1'), false);
  assert.equal(picked.length, 2);
});
