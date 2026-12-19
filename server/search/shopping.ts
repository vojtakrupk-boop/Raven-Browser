import type { ProductCardItem, WebSearchResult } from './types.ts';

function decodeHtmlText(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#039;|&apos;|&#x27;/g, "'")
    .replace(/&hellip;/g, '…')
    .replace(/&nbsp;|\u00a0/g, ' ')
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractQueryTokens(query: string): string[] {
  const stopWords = new Set(['a', 'i', 'v', 's', 'z', 'k', 'o', 'u', 'na', 'do', 'se', 'si', 'je', 'jsou', 'jak', 'pro', 'od', 'po', 'za', 've', 'ze', 'co', 'to', 'the', 'and', 'for']);
  return normalizeSearchText(query)
    .split(' ')
    .filter((tok) => tok.length >= 2 && !stopWords.has(tok));
}

/**
 * Checks whether a candidate title/description matches at least one query token stem.
 */
export function isQueryRelevantToText(query: string, text: string): boolean {
  const tokens = extractQueryTokens(query);
  if (tokens.length === 0) return true;
  const normText = normalizeSearchText(text);
  if (!normText) return false;
  return tokens.some((tok) => {
    const stem = tok.length >= 5 ? tok.slice(0, Math.max(4, tok.length - 1)) : tok;
    return normText.includes(stem);
  });
}

function formatCzkPrice(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${formatted} Kč`;
}

/**
 * Parses real Czech product cards from Zboží.cz HTML search results (`ProductDefault_product`).
 * Keeps exact signed `src` image URLs returned by Seznam CDN (do not alter `fl=res...` dimensions).
 */
export function parseZboziProductsHtml(html: string, max = 12): ProductCardItem[] {
  if (!html || typeof html !== 'string') return [];

  const articles = html.match(/<article[^>]*ProductDefault_product[^>]*>[\s\S]*?<\/article>/g) || [];
  const items: ProductCardItem[] = [];
  const seenUrls = new Set<string>();

  for (const article of articles) {
    if (items.length >= max) break;

    const hrefMatch = article.match(/href="(\/vyrobek\/[^"]+)"/);
    const titleMatch =
      article.match(/<h3[^>]*ProductDefault_name[^>]*>([\s\S]*?)<\/h3>/) ||
      article.match(/alt="([^"]{3,140})"/);
    const imgMatch =
      article.match(/<img[^>]+src="(https:\/\/[^"]*sdn\.cz[^"]+)"/i) ||
      article.match(/<img[^>]+src="(https:\/\/[^"]+)"/i);

    if (!hrefMatch || !titleMatch) continue;

    const productUrl = `https://www.zbozi.cz${hrefMatch[1]}`;
    const urlKey = productUrl.toLowerCase();
    if (seenUrls.has(urlKey)) continue;
    seenUrls.add(urlKey);

    const title = decodeHtmlText(titleMatch[1]);
    if (!title || title.length < 3) continue;

    const thumbnailUrl = imgMatch?.[1] ? imgMatch[1].replace(/&amp;/g, '&').trim() : undefined;
    const priceMatch = article.match(/ProductDefault_price[^>]*>([\s\S]*?)<\/p>/);
    const priceText = priceMatch ? decodeHtmlText(priceMatch[1]) : undefined;
    const shopCountMatch = article.match(/ProductDefault_shopCount[^>]*>([\s\S]*?)<\/p>/);
    const shopCountText = shopCountMatch ? decodeHtmlText(shopCountMatch[1]) : '';
    const descMatch = article.match(/ProductDefault_description[^>]*>([\s\S]*?)<\/p>/);
    const descText = descMatch ? decodeHtmlText(descMatch[1]) : '';

    const snippetParts = [shopCountText, descText].filter(Boolean);
    const snippet = snippetParts.join(' · ').slice(0, 140) || `Porovnání nabídek na Zboží.cz pro ${title}.`;

    items.push({
      id: `zbozi-live-${items.length}-${urlKey.slice(-28).replace(/[^a-z0-9]/g, '')}`,
      title: title.slice(0, 96),
      url: productUrl,
      shopName: 'Zboží.cz',
      displayUrl: 'zbozi.cz › vyrobek',
      priceText: priceText && /\d/.test(priceText) ? priceText : undefined,
      thumbnailUrl,
      snippet,
      isComparator: true,
    });
  }

  return items;
}

interface IkeaRawProduct {
  id?: string;
  name?: string;
  typeName?: string;
  pipUrl?: string;
  mainImageUrl?: string;
  mainImageAlt?: string;
  salesPrice?: {
    numeral?: number;
    currencyCode?: string;
  };
  itemMeasureReferenceText?: string;
}

interface IkeaSearchResponse {
  searchResultPage?: {
    products?: {
      main?: {
        items?: Array<{ product?: IkeaRawProduct }>;
      };
    };
  };
}

/**
 * Parses real IKEA CZ search JSON into ProductCardItem[], filtering strictly by query token relevance
 * so furniture never leaks into unrelated queries.
 */
export function parseIkeaProductsJson(data: unknown, query: string, max = 6): ProductCardItem[] {
  const payload = data as IkeaSearchResponse | null;
  const rawItems = payload?.searchResultPage?.products?.main?.items;
  if (!Array.isArray(rawItems) || rawItems.length === 0) return [];

  const results: ProductCardItem[] = [];
  const seenUrls = new Set<string>();

  for (const entry of rawItems) {
    if (results.length >= max) break;
    const p = entry?.product;
    if (!p?.pipUrl || !p?.name) continue;

    const fullTitle = p.typeName ? `${p.name} — ${p.typeName}` : p.name;
    const checkText = `${p.name} ${p.typeName || ''} ${p.mainImageAlt || ''}`;
    if (!isQueryRelevantToText(query, checkText)) continue;

    const url = /^https?:\/\//i.test(p.pipUrl) ? p.pipUrl : `https://www.ikea.com${p.pipUrl}`;
    const urlKey = url.toLowerCase();
    if (seenUrls.has(urlKey)) continue;
    seenUrls.add(urlKey);

    const priceNum = p.salesPrice?.numeral;
    const priceText =
      typeof priceNum === 'number' && Number.isFinite(priceNum) && priceNum > 0
        ? formatCzkPrice(priceNum)
        : undefined;

    const thumbnailUrl =
      p.mainImageUrl && /^https?:\/\//i.test(p.mainImageUrl) ? p.mainImageUrl : undefined;

    results.push({
      id: `ikea-live-${results.length}-${String(p.id || urlKey.slice(-16)).replace(/[^a-z0-9]/gi, '')}`,
      title: fullTitle.slice(0, 96),
      url,
      shopName: 'IKEA.cz',
      displayUrl: 'ikea.com › cz',
      priceText,
      thumbnailUrl,
      snippet: p.itemMeasureReferenceText
        ? `${p.typeName || 'Produkt IKEA'} · ${p.itemMeasureReferenceText}`
        : `${p.typeName || 'Produkt'} z aktuálního katalogu IKEA Česko.`,
    });
  }

  return results;
}

/**
 * Interleaves two live product lists (e.g. IKEA CZ + Zboží.cz) so the Shopping grid
 * immediately displays diverse Czech retailers with studio product photos.
 */
export function interleaveProductCards(
  primary: ProductCardItem[],
  secondary: ProductCardItem[],
  limit = 12
): ProductCardItem[] {
  const out: ProductCardItem[] = [];
  const seen = new Set<string>();
  const maxLen = Math.max(primary.length, secondary.length);

  const push = (item?: ProductCardItem) => {
    if (!item || out.length >= limit) return;
    const key = item.url.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push(item);
  };

  for (let i = 0; i < maxLen; i++) {
    push(primary[i]);
    push(secondary[i]);
    if (secondary[i + 1] && i % 2 === 0) {
      push(secondary[i + 1]);
    }
  }
  return out;
}

/**
 * Ranks live search results for Raven AI Overview synthesis & citation chips.
 * Prefers query-relevant non-news web/product/encyclopedia results over loosely-related RSS news.
 */
export function selectRelevantAiSources(
  query: string,
  results: WebSearchResult[],
  max = 5
): WebSearchResult[] {
  if (!results.length) return [];

  const scored = results.map((r, index) => {
    const isNews =
      r.id.startsWith('gnews-') ||
      r.url.includes('news.google.com') ||
      r.displayUrl.includes('› zprávy');
    const isVideo = r.id.startsWith('yt-') || r.url.includes('youtube.com/watch');
    const matchesTitle = isQueryRelevantToText(query, r.title);
    const matchesSnippet = isQueryRelevantToText(query, r.snippet);

    let score = 0;
    if (r.isOfficialBrand) score += 20;
    if (matchesTitle) score += 10;
    else if (matchesSnippet) score += 4;
    if (!isNews) score += 5;
    if (!isVideo) score += 2;
    if (r.id.startsWith('zbozi-') || r.id.startsWith('ikea-')) score += 4;
    // Slight preference for original order on ties
    score -= index * 0.05;

    return { r, score, matchesTitle, isNews };
  });

  scored.sort((a, b) => b.score - a.score);

  // If we have strong on-topic non-news results, filter out news articles (avoids metaphor/political idioms in product queries)
  const strongNonNews = scored.filter((s) => !s.isNews && s.matchesTitle);
  const pool =
    strongNonNews.length >= 3
      ? scored.filter((s) => !s.isNews)
      : strongNonNews.length >= 2
        ? scored.filter((s) => !s.isNews || s.matchesTitle)
        : scored;

  const diverse: WebSearchResult[] = [];
  const seenHosts = new Set<string>();
  for (const { r } of pool) {
    const host = (r.source || '').toLowerCase();
    if (!seenHosts.has(host) && diverse.length < max) {
      seenHosts.add(host);
      diverse.push(r);
    }
  }
  for (const { r } of pool) {
    if (diverse.length >= max) break;
    if (!diverse.includes(r)) diverse.push(r);
  }
  return diverse;
}
