import { createHash } from 'node:crypto';

export type NeutralNewsCategory =
  | 'all'
  | 'svet'
  | 'veda'
  | 'doprava'
  | 'sport'
  | 'kultura'
  | 'priroda'
  | 'cestovani';

export interface NeutralNewsItem {
  id: string;
  title: string;
  url: string;
  source: string;
  category: Exclude<NeutralNewsCategory, 'all'>;
  publishedAt: string;
  publishedTimestamp: number;
  relativeTime: string;
  snippet?: string;
  thumbnailUrl?: string;
}

export interface NeutralNewsResponse {
  items: NeutralNewsItem[];
  category: NeutralNewsCategory;
  sources: string[];
  updatedAt: number;
  filteredOutCount: number;
}

interface FeedSource {
  name: string;
  url: string;
  defaultCategory: Exclude<NeutralNewsCategory, 'all'>;
}

// Major Czech & science news outlets — verified live public RSS feeds
const CZECH_NEWS_FEEDS: FeedSource[] = [
  // General & Czech outlets
  { name: 'iDNES.cz', url: 'https://servis.idnes.cz/rss.aspx?c=zpravodaj', defaultCategory: 'svet' },
  { name: 'iDNES.cz', url: 'https://servis.idnes.cz/rss.aspx?c=technet', defaultCategory: 'veda' },
  { name: 'iDNES.cz', url: 'https://servis.idnes.cz/rss.aspx?c=sport', defaultCategory: 'sport' },
  { name: 'iDNES.cz', url: 'https://servis.idnes.cz/rss.aspx?c=cestovani', defaultCategory: 'cestovani' },
  { name: 'iDNES.cz', url: 'https://servis.idnes.cz/rss.aspx?c=kultura', defaultCategory: 'kultura' },
  { name: 'Novinky.cz', url: 'https://www.novinky.cz/rss', defaultCategory: 'svet' },
  { name: 'ČT24', url: 'https://ct24.ceskatelevize.cz/rss/tema/hlavni-zpravy-84313', defaultCategory: 'svet' },
  { name: 'ČT24', url: 'https://ct24.ceskatelevize.cz/rss/tema/veda-84317', defaultCategory: 'veda' },
  { name: 'ČT24', url: 'https://ct24.ceskatelevize.cz/rss/tema/ekonomika-9283', defaultCategory: 'svet' },
  { name: 'ČT24', url: 'https://ct24.ceskatelevize.cz/rss/tema/sport-9285', defaultCategory: 'sport' },
  { name: 'ČT24', url: 'https://ct24.ceskatelevize.cz/rss/tema/kultura-9286', defaultCategory: 'kultura' },
  { name: 'Seznam Zprávy', url: 'https://www.seznamzpravy.cz/rss', defaultCategory: 'svet' },
  { name: 'Aktuálně.cz', url: 'https://zpravy.aktualne.cz/rss/', defaultCategory: 'svet' },
  { name: 'iROZHLAS', url: 'https://www.irozhlas.cz/rss/irozhlas', defaultCategory: 'svet' },
  { name: 'Deník.cz', url: 'https://www.denik.cz/rss/zpravy.html', defaultCategory: 'svet' },
  { name: 'České noviny', url: 'https://www.ceskenoviny.cz/sluzby/rss/zpravy.php', defaultCategory: 'svet' },
  { name: 'České noviny', url: 'https://www.ceskenoviny.cz/sluzby/rss/sport.php', defaultCategory: 'sport' },
  { name: 'České noviny', url: 'https://www.ceskenoviny.cz/sluzby/rss/kultura.php', defaultCategory: 'kultura' },
  { name: 'České noviny', url: 'https://www.ceskenoviny.cz/sluzby/rss/magazin.php', defaultCategory: 'cestovani' },
  { name: 'Reflex.cz', url: 'https://www.reflex.cz/rss', defaultCategory: 'kultura' },
  { name: 'E15.cz', url: 'https://www.e15.cz/rss', defaultCategory: 'svet' },
  { name: 'Forbes Česko', url: 'https://www.forbes.cz/feed/', defaultCategory: 'svet' },
  { name: 'CzechCrunch', url: 'https://cc.cz/feed/', defaultCategory: 'veda' },
  // Tech, Science & Mobility
  { name: 'Živě.cz', url: 'https://www.zive.cz/rss/sc-47/', defaultCategory: 'veda' },
  { name: 'Lupa.cz', url: 'https://www.lupa.cz/rss/clanky/', defaultCategory: 'veda' },
  { name: 'Root.cz', url: 'https://www.root.cz/rss/clanky/', defaultCategory: 'veda' },
  { name: 'Cnews.cz', url: 'https://www.cnews.cz/feed/', defaultCategory: 'veda' },
  { name: 'Svět Androida', url: 'https://www.svetandroida.cz/feed/', defaultCategory: 'veda' },
  { name: 'Auto.cz', url: 'https://www.auto.cz/rss/', defaultCategory: 'doprava' },
  { name: 'fDrive.cz', url: 'https://fdrive.cz/rss/', defaultCategory: 'doprava' },
  // Sport
  { name: 'Sport.cz', url: 'https://www.sport.cz/rss/', defaultCategory: 'sport' },
  // World Science
  { name: 'BBC Věda', url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml', defaultCategory: 'priroda' },
  { name: 'NASA', url: 'https://www.nasa.gov/rss/dyn/breaking_news.rss', defaultCategory: 'veda' },
  // Verified extended Czech & global sources
  { name: 'Radiožurnál', url: 'https://radiozurnal.rozhlas.cz/rss', defaultCategory: 'svet' },
  { name: 'Hospodářské noviny', url: 'https://domaci.hn.cz/?m=rss', defaultCategory: 'svet' },
  { name: 'Lidovky.cz', url: 'https://servis.lidovky.cz/rss.aspx', defaultCategory: 'svet' },
  { name: 'VědaŽivě', url: 'https://vedazive.cz/feed/', defaultCategory: 'veda' },
  { name: 'Dotekománie', url: 'https://dotekomanie.cz/feed/', defaultCategory: 'veda' },
  { name: 'Mobilenet', url: 'https://mobilenet.cz/rss/', defaultCategory: 'veda' },
  { name: 'SmartMania', url: 'https://smartmania.cz/feed/', defaultCategory: 'veda' },
  { name: 'AVmania', url: 'https://avmania.zive.cz/rss/', defaultCategory: 'veda' },
  { name: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/index', defaultCategory: 'veda' },
  { name: 'TechCrunch', url: 'https://techcrunch.com/feed/', defaultCategory: 'veda' },
  { name: 'The Verge', url: 'https://www.theverge.com/rss/index.xml', defaultCategory: 'veda' },
  { name: 'The Guardian Věda', url: 'https://www.theguardian.com/science/rss', defaultCategory: 'priroda' },
  { name: 'Zdopravy.cz', url: 'https://zdopravy.cz/feed/', defaultCategory: 'doprava' },
  { name: 'Autoforum', url: 'https://www.autoforum.cz/rss/', defaultCategory: 'doprava' },
  { name: 'Garáž.cz', url: 'https://www.garaz.cz/rss', defaultCategory: 'doprava' },
  { name: 'iSport.cz', url: 'https://isport.blesk.cz/rss', defaultCategory: 'sport' },
  { name: 'Cestujlevně', url: 'https://www.cestujlevne.com/rss', defaultCategory: 'cestovani' },
  { name: 'MovieZone', url: 'https://www.moviezone.cz/rss/', defaultCategory: 'kultura' },
  { name: 'Totalfilm', url: 'https://www.totalfilm.cz/feed/', defaultCategory: 'kultura' },
  { name: 'Hrej.cz', url: 'https://hrej.cz/rss/', defaultCategory: 'kultura' },
];

export const ALL_NEWS_SOURCE_NAMES: string[] = Array.from(
  new Set(CZECH_NEWS_FEEDS.map((f) => f.name))
);

// Strict neutrality blocklist: excludes politics, elections, partisan disputes, war, and geopolitical conflicts
const NON_NEUTRAL_PATTERNS: RegExp[] = [
  // Geopolitics & armed conflicts
  /\bukrajin\w*/i,
  /\brusk\w*/i,
  /\bkreml\w*/i,
  /\bputin\w*/i,
  /\bzelensk\w*/i,
  /\bizrael\w*/i,
  /\bgaz[ayě]\b/i,
  /\bham[aá]s\w*/i,
  /\bhizball[aá]h\w*/i,
  /\bpalestin\w*/i,
  /\bnetanjahu\w*/i,
  /\b[ií]r[aá]n\w*/i,
  /\bkyjev\w*/i,
  /\bmoskv\w*/i,
  /\bdonbas\w*/i,
  /\bkrym\w*/i,
  /\bnato\b/i,
  /\bv[aá]lk\w*/i,
  /\bv[aá]le[cč]n\w*/i,
  /\binvaz\w*/i,
  /\bofenziv\w*/i,
  /\bokupac\w*/i,
  /\bbombard\w*/i,
  /\braketo?v?\w*/i,
  /\bost[rř]elov\w*/i,
  /\bfront[aeěuy]\b/i,
  /\barm[aá]d\w*/i,
  /\bvoj[aá]k\w*/i,
  /\bvojensk\w*/i,
  /\bzbran[eěií]\w*/i,
  /\bmunic\w*/i,
  /\bsankc\w*/i,
  /\bmobilizac\w*/i,
  /\b[uú]tok\w*/i,
  /\bteror\w*/i,
  /\bdron\w*\s+(nad|na|zničil|útok|sestřel)/i,
  /\bsest[rř]el\w*/i,
  /\bozbrojen\w*/i,
  /\bgener[aá]l\w*\s+(štáb|armád|ukraj|rus)/i,
  /\bkonflikt\w*/i,
  /\bseparatist\w*/i,
  /\bpří[mě][rř][ií]\b/i,

  // Politics, parties, governments & elections
  /\bpolitik\w*/i,
  /\bpoliti[cč]\w*/i,
  /\bvolb\w*/i,
  /\bvolebn\w*/i,
  /\bvl[aá]d[ayěou]\b/i,
  /\bvl[aá]dn[ií]\b/i,
  /\bparlament\w*/i,
  /\bsn[eě]movn\w*/i,
  /\bsen[aá]t\w*/i,
  /\bsen[aá]tor\w*/i,
  /\bposlan\w*/i,
  /\bministr\w*/i,
  /\bpremi[eé]r\w*/i,
  /\bprezident\w*/i,
  /\bkoalic\w*/i,
  /\bopozic\w*/i,
  /\bopozi[cč]n\w*/i,
  /\bstran[ayě]\s+(ano|ods|pirát|stan|spd|kdu|top|čssd|ksčm|přísah|motorist)/i,
  /\b(fiala|fialov|babiš|babišov|petr\s+pavel|prezident\w*\s+pavel|pavlův|okamura|rakušan|jurečka|pekara|pekárová|stanjura|lipavsk|konečn|turek|šlachta|havlíček|schillerov|bartoš)\w*/i,
  /\b(trump|biden|harris|macron|scholz|merz|orb[aá]n|fico|ficov|pellegrini|meloni|starmer|von der leyen|si [tť]in-pching|kim [cč]ong)\w*/i,
  /\b(ods|pir[aá]ti|spd|kdu-čsl|top\s*09|smer|hlas|kdh)\b/i,
  /\bkandid[aá]t\w*/i,
  /\bkampa[nň]\w*/i,
  /\breferend\w*/i,
  /\bdemonstrac\w*/i,
  /\bprotest\w*/i,
  /\bpetic\w*/i,
  /\bideolog\w*/i,
  /\bpropagand\w*/i,
  /\bdezinformac\w*/i,
  /\bextremis\w*/i,
  /\bpopulist\w*/i,
  /\bkorupc\w*/i,
  /\bdiplomat\w*/i,
  /\bvelvyslan\w*/i,
  /\bzahrani[cč]n[ií]\s+politik/i,
  /\bbrusel\w*/i,
  /\bevropsk[aáé]\s+(unie|komise|parlament)/i,
  /\bb[ií]l[yý]\s+d[uů]m\b/i,
  /\bkongres\w*/i,
  /\bkauz[ayě]\b/i,
  /\bnovela\s+z[aá]kona\b/i,
  /\bnávrh\s+z[aá]kona\b/i,
  /\bdůvěr[ay]\s+vlád/i,
  /\bnedůvěr[ay]\s+vlád/i,
  /\bkomunist\w*/i,
  /\bnacist\w*/i,
  /\bfašist\w*/i,
  /\bsebevrah\w*/i,
  /\bmasakr\w*/i,
  /\bpoprav\w*/i,
  /\bmu[cč]en\w*/i,
  /\bzn[aá]siln\w*/i,
  /\bpobodal\w*/i,
  /\bzast[rř]elil\w*/i,
  /\bzml[aá]til\w*/i,
  /\bt[aá]hla\s+d[ií]t[eě]/i,
  /\bvra[zž]d\w*/i,
];

function decodeEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#039;|&apos;|&#x27;/g, "'")
    .replace(/&hellip;/g, '…')
    .replace(/&nbsp;/g, ' ')
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isNeutralNewsItem(title: string, snippet = ''): boolean {
  const combined = `${title} ${snippet}`.trim();
  if (!combined || title.trim().length < 12) return false;
  return !NON_NEUTRAL_PATTERNS.some((pattern) => pattern.test(combined));
}

export function categorizeNeutralNews(
  title: string,
  snippet: string,
  fallback: Exclude<NeutralNewsCategory, 'all'> = 'svet'
): Exclude<NeutralNewsCategory, 'all'> {
  const text = `${title} ${snippet}`.toLowerCase();

  if (/(\bvlak\w*|\bdálnic\w*|\bletadl\w*|\bletišt\w*|\bmetr[oa]\b|\btramvaj\w*|\bautobus\w*|\bdoprav\w*|\bsilnic\w*|\bmost[yů]?\b|\btunel\w*|\bželeznic\w*|\břidič\w*|škoda auto|\belektromobil\w*)/.test(text)) {
    return 'doprava';
  }
  if (/(\bfotbal\w*|\bhokej\w*|\btenis\w*|\bzápas\w*|\blig[ay]\b|\bms\s|\bolymp\w*|\bsport\w*|\bběžec\w*|\bcyklist\w*|\bgól\w*|\bbrank\w*|\bturnaj\w*|\bmedail\w*|\bplaván\w*|\blyžov\w*|moto\s?gp|formule\s*1|\bf1\b)/.test(text)) {
    return 'sport';
  }
  if (/(\bvesmír\w*|\bnasa\b|\besa\b|\bmars\w*|\bplanet\w*|\bhvězd\w*|\bgalax\w*|\bvědc\w*|\bvýzkum\w*|\btechnolog\w*|\bapple\b|\bmicrosoft\b|\bpočítač\w*|\bsoftware\b|\bbateri\w*|\brobot\w*|\bčip\w*|\bvědeck\w*|\blékař\w*|\bmedicín\w*|\bvakcín\w*|\blaser\w*)/.test(text)) {
    return 'veda';
  }
  if (/(\bpočasí\b|\bbouřk\w*|\bslunečn\w*|\bteplot\w*|\bmráz\b|\bsníh\b|\bdéšť\b|\bvítr\b|\bpřírod\w*|\bles[aůy]?\b|\bhor[ay]\b|\bjezer\w*|\břek[ay]\b|národní park|\bzvíř\w*|\bpták\w*|\bmedvěd\w*|\bvlk\w*|\bzoo\b|\bekolog\w*|\bprales\w*|\boceán\w*|\bkvet\w*|\bkvět\w*|\brostlin\w*|\borchidej\w*|\bstrom\w*|\blouk\w*|\bbeskyd\w*|\bkrkonoš\w*|\bšumav\w*|\bjeseník\w*|\bchko\b)/.test(text)) {
    return 'priroda';
  }
  if (/(\bfilm\w*|\bseriál\w*|\bkino\b|\bdivadl\w*|\bkoncert\w*|\bfestival\w*|\bhudb\w*|\bknih\w*|\bvýstav\w*|\bmuze\w*|\bgaleri\w*|\barchitektur\w*|\bhrad\w*|\bzámek\w*|\bkultur\w*|\boper[ay]\b|\bsoch\w*|\bmalíř\w*)/.test(text)) {
    return 'kultura';
  }
  if (/(\bdovolen\w*|\bturist\w*|\bpláž\w*|\bhotel\w*|\bletenk\w*|\bcestov\w*|\bdestinac\w*|\bmoře\b|\bostrov\w*|\bmetropol\w*)/.test(text)) {
    return 'cestovani';
  }
  return fallback;
}

export function formatRelativeCzechTime(timestamp: number, now: number = Date.now()): string {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return 'Dnes';
  const diffMs = Math.max(0, now - timestamp);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 2) return 'právě teď';
  if (mins < 60) return `před ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `před ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'včera';
  if (days < 7) return `před ${days} dny`;
  const d = new Date(timestamp);
  return `${d.getDate()}. ${d.getMonth() + 1}.`;
}

function cleanImageUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  let url = raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '')
    .trim();
  if (url.startsWith('//')) {
    url = `https:${url}`;
  }
  if (!/^https?:\/\//i.test(url)) return undefined;
  if (/(?:1x1|pixel|spacer|blank\.gif|transparent|favicon|logo[-_.]?small)/i.test(url)) {
    return undefined;
  }
  return url;
}

function extractImageFromBlock(block: string): string | undefined {
  const patterns = [
    // Seznam Zprávy & Novinky.cz native RSS image element
    /<szn:image\b[\s\S]*?<szn:url[^>]*>([\s\S]*?)<\/szn:url>/i,
    /<szn:url[^>]*>([\s\S]*?)<\/szn:url>/i,
    // Standard RSS enclosures & media namespace (any attribute order)
    /<enclosure\b[^>]*url=["']([^"']+)["'][^>]*>/i,
    /<media:content\b[^>]*url=["']([^"']+)["'][^>]*>/i,
    /<media:thumbnail\b[^>]*url=["']([^"']+)["'][^>]*>/i,
    // Embedded HTML image tags (description / content:encoded)
    /<img\b[^>]*\bsrc=["']([^"']+)["']/i,
    /src=&quot;(https?:\/\/[^&]+)&quot;/i,
  ];
  for (const re of patterns) {
    const m = block.match(re);
    const cleaned = cleanImageUrl(m?.[1]);
    if (cleaned) return cleaned;
  }
  return undefined;
}

const ogImageCache = new Map<string, { url: string | null; expiresAt: number }>();
const OG_CACHE_TTL_MS = 30 * 60 * 1000;

async function fetchArticleOgImage(articleUrl: string): Promise<string | undefined> {
  const cached = ogImageCache.get(articleUrl);
  const now = Date.now();
  if (cached && cached.expiresAt > now) {
    return cached.url || undefined;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3200);
  try {
    const res = await fetch(articleUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
      },
    });
    if (!res.ok) {
      ogImageCache.set(articleUrl, { url: null, expiresAt: now + OG_CACHE_TTL_MS });
      return undefined;
    }
    const html = (await res.text()).slice(0, 65000);
    const ogMatch =
      html.match(/<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image(?::secure_url)?["']/i) ||
      html.match(/<meta[^>]+name=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image(?::src)?["']/i);
    const found = cleanImageUrl(ogMatch?.[1]);
    ogImageCache.set(articleUrl, { url: found || null, expiresAt: now + OG_CACHE_TTL_MS });
    return found;
  } catch {
    ogImageCache.set(articleUrl, { url: null, expiresAt: now + 5 * 60 * 1000 });
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

async function enrichMissingThumbnails(items: NeutralNewsItem[], maxFetch = 18): Promise<void> {
  const missing = items.filter((item) => !item.thumbnailUrl).slice(0, maxFetch);
  if (missing.length === 0) return;

  const CONCURRENCY = 6;
  let idx = 0;
  async function worker() {
    while (idx < missing.length) {
      const current = missing[idx++];
      const img = await fetchArticleOgImage(current.url);
      if (img) {
        current.thumbnailUrl = img;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, missing.length) }, () => worker()));
}

function parseRssFeed(xml: string, source: FeedSource, now: number): { items: NeutralNewsItem[]; filteredOut: number } {
  const items: NeutralNewsItem[] = [];
  let filteredOut = 0;

  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  for (const block of itemMatches) {
    const titleMatch = block.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    const linkMatch = block.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i);
    const descMatch = block.match(/<description\b[^>]*>([\s\S]*?)<\/description>/i);
    const dateMatch = block.match(/<pubDate\b[^>]*>([\s\S]*?)<\/pubDate>/i);

    const title = titleMatch?.[1] ? decodeEntities(titleMatch[1]) : '';
    let url = linkMatch?.[1] ? decodeEntities(linkMatch[1]) : '';
    if (!url.startsWith('http')) {
      const atomLink = block.match(/<link[^>]+href=["'](https?:\/\/[^"']+)["']/i);
      url = atomLink?.[1] || '';
    }
    if (!title || !url || !/^https?:\/\//i.test(url)) continue;

    const rawDesc = descMatch?.[1] || '';
    const snippet = decodeEntities(rawDesc).slice(0, 220);

    if (!isNeutralNewsItem(title, snippet)) {
      filteredOut++;
      continue;
    }

    const parsedDate = dateMatch?.[1] ? Date.parse(decodeEntities(dateMatch[1])) : NaN;
    const publishedTimestamp = Number.isFinite(parsedDate) ? parsedDate : now - 3600 * 1000;
    const category = categorizeNeutralNews(title, snippet, source.defaultCategory);
    const thumbnailUrl = extractImageFromBlock(block);

    items.push({
      id: `news-${createHash('sha1').update(url).digest('hex').slice(0, 14)}`,
      title,
      url,
      source: source.name,
      category,
      publishedAt: new Date(publishedTimestamp).toISOString(),
      publishedTimestamp,
      relativeTime: formatRelativeCzechTime(publishedTimestamp, now),
      snippet: snippet.length > 20 ? snippet : undefined,
      thumbnailUrl,
    });
  }

  return { items, filteredOut };
}

let newsCache: {
  expiresAt: number;
  items: NeutralNewsItem[];
  sources: string[];
  filteredOutCount: number;
  updatedAt: number;
} | null = null;

const NEWS_CACHE_TTL_MS = 8 * 60 * 1000;

async function fetchSingleFeed(source: FeedSource): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(source.url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; RavenBrowser/2.0; +https://raven.local)',
        Accept: 'application/rss+xml, application/xml, text/xml, */*',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

export interface FetchNewsOptions {
  allowedCategories?: string[];
  excludeSources?: string[];
  excludeKeywords?: string[];
}

export async function fetchNeutralNews(
  category: NeutralNewsCategory = 'all',
  limit = 60,
  options: FetchNewsOptions = {}
): Promise<NeutralNewsResponse> {
  const now = Date.now();
  const safeLimit = Math.max(1, Math.min(150, Math.floor(limit)));

  if (!newsCache || now > newsCache.expiresAt) {
    const settled = await Promise.allSettled(
      CZECH_NEWS_FEEDS.map(async (feed) => ({
        feed,
        xml: await fetchSingleFeed(feed),
      }))
    );

    const allItems: NeutralNewsItem[] = [];
    const seenUrls = new Set<string>();
    const seenTitles = new Set<string>();
    const sourceSet = new Set<string>();
    let totalFiltered = 0;

    for (const res of settled) {
      if (res.status !== 'fulfilled') continue;
      const { feed, xml } = res.value;
      const parsed = parseRssFeed(xml, feed, now);
      totalFiltered += parsed.filteredOut;
      if (parsed.items.length > 0) sourceSet.add(feed.name);

      for (const item of parsed.items) {
        const urlKey = item.url.split('?')[0].toLowerCase().replace(/\/$/, '');
        const titleKey = item.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().slice(0, 60);
        if (seenUrls.has(urlKey) || seenTitles.has(titleKey)) continue;
        seenUrls.add(urlKey);
        seenTitles.add(titleKey);
        allItems.push(item);
      }
    }

    // Sort newest first, then enrich articles missing RSS thumbnails with og:image
    allItems.sort((a, b) => b.publishedTimestamp - a.publishedTimestamp);
    await enrichMissingThumbnails(allItems, 24);

    // Interleave slightly by source within recent 24h so one prolific feed doesn't drown out smaller sources
    const withThumbs: NeutralNewsItem[] = [];
    const buckets = new Map<string, NeutralNewsItem[]>();
    for (const item of allItems) {
      const list = buckets.get(item.source) || [];
      list.push(item);
      buckets.set(item.source, list);
    }
    const bucketLists = Array.from(buckets.values());
    let round = 0;
    while (withThumbs.length < allItems.length) {
      let added = false;
      for (const list of bucketLists) {
        if (round < list.length) {
          withThumbs.push(list[round]);
          added = true;
        }
      }
      if (!added) break;
      round++;
    }

    // Keep fresh articles with thumbnails near the top while preserving strong source diversity
    withThumbs.sort((a, b) => {
      const bucketDiff = Math.floor((now - a.publishedTimestamp) / (8 * 3600 * 1000)) -
        Math.floor((now - b.publishedTimestamp) / (8 * 3600 * 1000));
      if (bucketDiff !== 0) return bucketDiff;
      const hasA = a.thumbnailUrl ? 1 : 0;
      const hasB = b.thumbnailUrl ? 1 : 0;
      if (hasA !== hasB) return hasB - hasA;
      return 0;
    });

    newsCache = {
      expiresAt: now + NEWS_CACHE_TTL_MS,
      items: withThumbs,
      sources: Array.from(sourceSet),
      filteredOutCount: totalFiltered,
      updatedAt: now,
    };
  }

  const allowedCats =
    options.allowedCategories && options.allowedCategories.length > 0
      ? new Set(options.allowedCategories.map((c) => c.trim().toLowerCase()))
      : null;
  const blockedSources =
    options.excludeSources && options.excludeSources.length > 0
      ? new Set(options.excludeSources.map((s) => s.trim().toLowerCase()))
      : null;

  const blockedKeywords =
    options.excludeKeywords && options.excludeKeywords.length > 0
      ? options.excludeKeywords
          .map((k) => k.trim().toLowerCase())
          .filter((k) => k.length >= 2)
      : [];

  const filtered = newsCache.items.filter((item) => {
    if (blockedSources && blockedSources.has(item.source.toLowerCase())) {
      return false;
    }
    if (blockedKeywords.length > 0) {
      const hay = `${item.title} ${item.snippet || ''} ${item.source}`.toLowerCase();
      if (blockedKeywords.some((kw) => hay.includes(kw))) {
        return false;
      }
    }
    if (category !== 'all') {
      return item.category === category;
    }
    if (allowedCats && !allowedCats.has(item.category.toLowerCase())) {
      return false;
    }
    return true;
  });

  // Recompute relative times against current clock
  const freshItems = filtered.slice(0, safeLimit).map((item) => ({
    ...item,
    relativeTime: formatRelativeCzechTime(item.publishedTimestamp, now),
  }));

  return {
    items: freshItems,
    category,
    sources: newsCache.sources,
    updatedAt: newsCache.updatedAt,
    filteredOutCount: newsCache.filteredOutCount,
  };
}
