export type AdBlockMode = 'standard' | 'aggressive' | 'off';

export interface BlockDecision {
  blocked: boolean;
  reason: 'ad' | 'tracker' | null;
}

const AD_DOMAINS = [
  // Global ad networks
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'adservice.google.com',
  'adservice.google.cz',
  'pagead2.googlesyndication.com',
  'tpc.googlesyndication.com',
  'amazon-adsystem.com',
  'adnxs.com',
  'adsrvr.org',
  'criteo.com',
  'criteo.net',
  'pubmatic.com',
  'rubiconproject.com',
  'openx.net',
  'casalemedia.com',
  'smartadserver.com',
  'adform.net',
  'taboola.com',
  'outbrain.com',
  'mgid.com',
  'revcontent.com',
  'popads.net',
  'popcash.net',
  'propellerads.com',
  'exoclick.com',
  'bidswitch.net',
  'media.net',
  'quantserve.com',
  'teads.tv',
  'yieldmo.com',
  'moatads.com',
  'sharethrough.com',
  'triplelift.com',
  '33across.com',
  'indexww.com',
  'advertising.com',
  'adcolony.com',
  'applovin.com',
  'unityads.unity3d.com',
  // Czech & Central European ad networks
  'imedia.cz',
  'i.imedia.cz',
  'c.imedia.cz',
  'sklik.cz',
  'c.seznam.cz',
  'ssp.seznam.cz',
  'ad2.bbmedia.cz',
  'bbmedia.cz',
  'ad.imp.cz',
  'imp.cz',
  'r2b2.cz',
  'contentexchange.me',
  'performax.cz',
  'strossle.cz',
  'ad.idnes.cz',
  'reklama.idnes.cz',
  'ad.centrum.cz',
  'adocean.pl',
  'gemius.pl',
  'hit.gemius.pl',
  'cz.search.etargetnet.com',
  'etargetnet.com',
  'etarget.cz',
];

const TRACKER_DOMAINS = [
  'google-analytics.com',
  'analytics.google.com',
  'googletagmanager.com',
  'connect.facebook.net',
  'pixel.facebook.com',
  'bat.bing.com',
  'hotjar.com',
  'fullstory.com',
  'mouseflow.com',
  'clarity.ms',
  'scorecardresearch.com',
  'mixpanel.com',
  'amplitude.com',
  'segment.io',
  'segment.com',
  'heapanalytics.com',
  'crazyegg.com',
  'mc.yandex.ru',
  'snap.licdn.com',
  'px.ads.linkedin.com',
  'analytics.tiktok.com',
  'ct.pinterest.com',
  'sentry-cdn.com',
  'toplist.cz',
  'navrcholu.cz',
  'cz.hit.gemius.pl',
  'smartlook.com',
];

const AGGRESSIVE_AD_PATH_PATTERNS = [
  /\/pagead\//i,
  /\/googleads\//i,
  /\/adserver\//i,
  /\/adservice\//i,
  /\/ads\/(?:banner|display|popup|prebid|vast)/i,
  /\/prebid(?:\.min)?\.js/i,
  /\/gpt\/pubads/i,
  /\/sklik/i,
  /\/gemius/i,
  /\/pixel\.(?:gif|png|js)/i,
  /\/beacon(?:\/|\.js)/i,
];

const STANDARD_AD_PATH_PATTERNS = [
  /\/pagead\//i,
  /\/googleads\//i,
  /\/adserver\//i,
  /\/prebid(?:\.min)?\.js/i,
  /\/pubads_impl/i,
];

export const COSMETIC_AD_CSS = `
  ins.adsbygoogle,
  iframe[src*="doubleclick.net"],
  iframe[src*="googlesyndication.com"],
  iframe[src*="imedia.cz"],
  iframe[src*="adform.net"],
  iframe[src*="criteo."],
  iframe[src*="taboola."],
  iframe[src*="outbrain."],
  [id^="google_ads_iframe"],
  [id^="div-gpt-ad"],
  [class*="adsbygoogle"],
  [class*="sklik-box"],
  [data-ad-unit],
  [data-ad-slot],
  [data-google-query-id],
  .sklik,
  .ad-banner,
  .ad-container,
  .ad-slot,
  .ad-wrapper,
  .advertisement,
  .banner-ad,
  .reklama,
  .reklama-box,
  .szn-ad,
  .branding-ad,
  .sticky-ad,
  .leaderboard-ad,
  .taboola-container,
  .OUTBRAIN,
  .mgid-widget {
    display: none !important;
    visibility: hidden !important;
    min-height: 0 !important;
    max-height: 0 !important;
    height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    overflow: hidden !important;
    pointer-events: none !important;
  }
`;

export function normalizeHostname(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .split('?')[0]
    .replace(/^www\./, '');
}

function matchesDomainList(hostname: string, list: string[]): boolean {
  const host = hostname.toLowerCase();
  return list.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

export function isHostAllowlisted(pageUrl: string | undefined, allowlist?: string[]): boolean {
  if (!pageUrl || !allowlist || allowlist.length === 0) return false;
  let host = '';
  try {
    host = normalizeHostname(new URL(pageUrl).hostname);
  } catch {
    host = normalizeHostname(pageUrl);
  }
  if (!host) return false;
  return allowlist.some((entry) => {
    const clean = normalizeHostname(entry);
    return clean.length > 0 && (host === clean || host.endsWith(`.${clean}`));
  });
}

export function evaluateNetworkBlock(options: {
  requestUrl: string;
  resourceType?: string;
  referrerUrl?: string;
  blockAds?: boolean;
  blockTrackers?: boolean;
  adBlockMode?: AdBlockMode;
  allowlist?: string[];
}): BlockDecision {
  const {
    requestUrl,
    resourceType,
    referrerUrl,
    blockAds = true,
    blockTrackers = true,
    adBlockMode = 'standard',
    allowlist,
  } = options;

  // Never block main top-level document navigations
  if (resourceType === 'mainFrame') {
    return { blocked: false, reason: null };
  }

  // Respect per-site allowlist
  if (isHostAllowlisted(referrerUrl, allowlist)) {
    return { blocked: false, reason: null };
  }

  let parsed: URL;
  try {
    parsed = new URL(requestUrl);
  } catch {
    return { blocked: false, reason: null };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { blocked: false, reason: null };
  }

  const host = parsed.hostname.toLowerCase();
  const fullPath = parsed.pathname + parsed.search;

  // Check ads
  if (blockAds && adBlockMode !== 'off') {
    if (matchesDomainList(host, AD_DOMAINS)) {
      return { blocked: true, reason: 'ad' };
    }
    const patterns = adBlockMode === 'aggressive' ? AGGRESSIVE_AD_PATH_PATTERNS : STANDARD_AD_PATH_PATTERNS;
    if (patterns.some((re) => re.test(fullPath))) {
      return { blocked: true, reason: 'ad' };
    }
  }

  // Check trackers
  if (blockTrackers) {
    if (matchesDomainList(host, TRACKER_DOMAINS)) {
      return { blocked: true, reason: 'tracker' };
    }
  }

  return { blocked: false, reason: null };
}

export function isTrackerHost(hostname: string): boolean {
  const host = normalizeHostname(hostname);
  if (!host) return false;
  return matchesDomainList(host, AD_DOMAINS) || matchesDomainList(host, TRACKER_DOMAINS);
}

/**
 * Backward-compatible helper for existing callers/tests.
 */
export function shouldBlockTrackerRequest(
  arg:
    | string
    | {
        url: string;
        resourceType?: string;
        pageUrl?: string;
        enabled?: boolean;
        blockAds?: boolean;
        adBlockMode?: AdBlockMode;
        allowlist?: string[];
      },
  resourceType?: string,
  enabled = true
): boolean {
  if (typeof arg === 'string') {
    if (!enabled) return false;
    return evaluateNetworkBlock({
      requestUrl: arg,
      resourceType,
      blockAds: true,
      blockTrackers: true,
      adBlockMode: 'standard',
    }).blocked;
  }
  if (arg.enabled === false) return false;
  return evaluateNetworkBlock({
    requestUrl: arg.url,
    resourceType: arg.resourceType,
    referrerUrl: arg.pageUrl,
    blockAds: arg.blockAds ?? true,
    blockTrackers: true,
    adBlockMode: arg.adBlockMode ?? 'standard',
    allowlist: arg.allowlist,
  }).blocked;
}

/**
 * Helper to check if a URL belongs to an ad/tracker host (used by webProxy HTML stripping).
 */
export function isAdOrTrackerUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl, 'https://example.com');
    const host = parsed.hostname.toLowerCase();
    return (
      matchesDomainList(host, AD_DOMAINS) ||
      matchesDomainList(host, TRACKER_DOMAINS) ||
      STANDARD_AD_PATH_PATTERNS.some((re) => re.test(parsed.pathname + parsed.search))
    );
  } catch {
    return false;
  }
}

export function shouldSendDnt(enabled: boolean): boolean {
  return Boolean(enabled);
}

export function isAllowedNavigationUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
