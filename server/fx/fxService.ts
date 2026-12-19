export interface FxRateItem {
  code: string;
  country: string;
  name: string;
  amount: number;
  rateCzk: number;
  perOneCzk: number;
}

export interface FxRatesResponse {
  dateLabel: string;
  source: string;
  updatedAt: number;
  rates: FxRateItem[];
}

const CNB_DAILY_URL =
  'https://www.cnb.cz/cs/financni-trhy/devizovy-trh/kurzy-devizoveho-trhu/kurzy-devizoveho-trhu/denni_kurz.txt';

const PREFERRED_CODES = ['EUR', 'USD', 'GBP', 'PLN', 'CHF', 'JPY', 'HUF', 'SEK', 'NOK', 'CAD'];

let fxCache: { data: FxRatesResponse; expiresAt: number } | null = null;
const FX_CACHE_TTL_MS = 60 * 60 * 1000;

export function parseCnbDailyTxt(txt: string, now = Date.now()): FxRatesResponse {
  const lines = txt
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const dateLabel = lines[0]?.split('#')[0]?.trim() || 'Aktuální kurz';
  const map = new Map<string, FxRateItem>();

  for (let i = 2; i < lines.length; i++) {
    const parts = lines[i].split('|');
    if (parts.length < 5) continue;
    const country = parts[0].trim();
    const name = parts[1].trim();
    const amount = Number(parts[2].replace(',', '.'));
    const code = parts[3].trim().toUpperCase();
    const rateCzk = Number(parts[4].replace(',', '.'));
    if (!code || !Number.isFinite(amount) || amount <= 0 || !Number.isFinite(rateCzk)) continue;
    map.set(code, {
      code,
      country,
      name,
      amount,
      rateCzk,
      perOneCzk: rateCzk / amount,
    });
  }

  const ordered: FxRateItem[] = [];
  for (const code of PREFERRED_CODES) {
    const found = map.get(code);
    if (found) ordered.push(found);
  }
  for (const [code, item] of map.entries()) {
    if (!PREFERRED_CODES.includes(code)) ordered.push(item);
  }

  return {
    dateLabel,
    source: 'ČNB',
    updatedAt: now,
    rates: ordered,
  };
}

export async function fetchCnbFxRates(): Promise<FxRatesResponse> {
  const now = Date.now();
  if (fxCache && fxCache.expiresAt > now) {
    return fxCache.data;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(CNB_DAILY_URL, {
      signal: controller.signal,
      headers: { 'User-Agent': 'RavenBrowser/2.0' },
    });
    if (!res.ok) throw new Error(`ČNB HTTP ${res.status}`);
    const txt = await res.text();
    const parsed = parseCnbDailyTxt(txt, now);
    if (parsed.rates.length === 0) throw new Error('ČNB vrátila prázdný kurzovní lístek');
    fxCache = { data: parsed, expiresAt: now + FX_CACHE_TTL_MS };
    return parsed;
  } finally {
    clearTimeout(timer);
  }
}
