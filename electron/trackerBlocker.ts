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
  'ad.seznam.cz',
  'ads.seznam.cz',
  'ssp.imedia.cz',
  'im.cz',
  'ad.alza.cz',
  'ads.alza.cz',
  'adocean.pl',
  'gemius.pl',
  'hit.gemius.pl',
  'cz.search.etargetnet.com',
  'etargetnet.com',
  'etarget.cz',
  // YouTube ad & anti-adblock telemetry endpoints (never blocks accounts.google.com or normal videoplayback)
  'googleads.g.doubleclick.net',
  'static.doubleclick.net',
  'ads.youtube.com',
  'jnn-pa.googleapis.com',
  'fundingchoicesmessages.google.com',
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
  /\/youtubei\/v1\/player\/ad_break/i,
  /\/api\/stats\/ads/i,
  /\/ptracking\?/i,
  /\/get_midroll_info/i,
];

const STANDARD_AD_PATH_PATTERNS = [
  /\/pagead\//i,
  /\/googleads\//i,
  /\/adserver\//i,
  /\/prebid(?:\.min)?\.js/i,
  /\/pubads_impl/i,
  /\/youtubei\/v1\/player\/ad_break/i,
  /\/api\/stats\/ads/i,
  /\/ptracking\?/i,
  /\/get_midroll_info/i,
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

export const YOUTUBE_AD_CSS = `
  ytd-ad-slot-renderer,
  ytd-in-feed-ad-layout-renderer,
  ytd-display-ad-renderer,
  ytd-promoted-sparkles-web-renderer,
  ytd-promoted-video-renderer,
  ytd-banner-promo-renderer,
  ytd-compact-promoted-video-renderer,
  ytd-action-companion-ad-renderer,
  ytd-companion-slot-renderer,
  ytd-video-masthead-ad-v3-renderer,
  ytd-brand-video-singleton-renderer,
  ytd-brand-video-shelf-renderer,
  ytd-statement-banner-renderer,
  ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-ads"],
  ytd-merch-shelf-renderer,
  ytd-player-legacy-desktop-watch-ads-renderer,
  ytd-rich-item-renderer:has(> #content > ytd-ad-slot-renderer),
  #masthead-ad,
  #player-ads,
  .ytp-ad-overlay-container,
  .ytp-ad-message-container,
  .ytp-ad-text-overlay,
  .ytp-ad-image-overlay,
  .ytp-ad-action-interstitial,
  .ytd-ad-slot-renderer,
  .ytp-paid-content-overlay {
    display: none !important;
    visibility: hidden !important;
    height: 0 !important;
    max-height: 0 !important;
    overflow: hidden !important;
    pointer-events: none !important;
  }
`;

export function isYouTubeUrl(rawUrl: string | undefined): boolean {
  if (!rawUrl) return false;
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return host === 'youtube.com' || host.endsWith('.youtube.com') || host === 'youtu.be';
  } catch {
    return false;
  }
}

function isYouTubeAdRequest(parsed: URL): boolean {
  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname.toLowerCase();
  const sp = parsed.searchParams;

  if (host.endsWith('youtube.com') || host === 'youtube.com') {
    if (
      path.includes('/api/stats/ads') ||
      path.includes('/pagead/') ||
      path.includes('/ptracking') ||
      path.includes('/get_midroll_info') ||
      path.includes('/youtubei/v1/player/ad_break') ||
      path.includes('/youtubei/v1/log_event')
    ) {
      return true;
    }
    if (path.includes('/api/stats/qoe') && sp.has('adcontext')) {
      return true;
    }
  }

  // Only block ad-tagged videoplayback streams, never regular video streams
  if (host.endsWith('googlevideo.com') && path.includes('/videoplayback')) {
    if (sp.has('oad') || sp.has('adformat') || sp.get('ctier') === 'L') {
      return true;
    }
  }

  return false;
}

/**
 * In-page YouTube ad-pruner and auto-skipper scriptlet (runs only on youtube.com).
 * Strips ad slots from player JSON payloads, skips active ad breaks instantaneously,
 * closes overlay banners, and dismisses anti-adblock modal popups cleanly.
 */
export const YOUTUBE_AD_SKIP_SCRIPT = `
(function() {
  if (window.__ravenYtAdblockInstalled) return;
  window.__ravenYtAdblockInstalled = true;

  var AD_KEYS = ['adPlacements', 'playerAds', 'adSlots', 'adBreakHeartbeatParams'];
  function stripAds(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    for (var i = 0; i < AD_KEYS.length; i++) {
      if (AD_KEYS[i] in obj) {
        if (Array.isArray(obj[AD_KEYS[i]])) obj[AD_KEYS[i]] = [];
        else delete obj[AD_KEYS[i]];
      }
    }
    if (obj.playerResponse && typeof obj.playerResponse === 'object') {
      stripAds(obj.playerResponse);
    }
    return obj;
  }

  // 1. Clean initial player payload if present
  try {
    if (window.ytInitialPlayerResponse) stripAds(window.ytInitialPlayerResponse);
  } catch (e) {}

  // 2. Intercept fetch responses for /youtubei/v1/player to remove ad payloads before playback
  try {
    var origFetch = window.fetch;
    if (typeof origFetch === 'function') {
      window.fetch = function(input, init) {
        var url = typeof input === 'string' ? input : (input && input.url ? input.url : '');
        var isPlayer = url.indexOf('/youtubei/v1/player') !== -1 || url.indexOf('/youtubei/v1/browse') !== -1;
        if (!isPlayer) return origFetch.apply(this, arguments);
        return origFetch.apply(this, arguments).then(function(res) {
          if (!res || !res.ok) return res;
          var ct = res.headers && res.headers.get ? (res.headers.get('content-type') || '') : '';
          if (ct.indexOf('application/json') === -1) return res;
          return res.clone().json().then(function(data) {
            stripAds(data);
            return new Response(JSON.stringify(data), {
              status: res.status,
              statusText: res.statusText,
              headers: res.headers,
            });
          }).catch(function() { return res; });
        });
      };
    }
  } catch (e) {}

  // 3. Fast-forward & click skip on any ad break that still sneaks through
  function sweepAds() {
    try {
      var skipSelectors = [
        '.ytp-skip-ad-button',
        '.ytp-ad-skip-button-modern',
        '.ytp-ad-skip-button',
        '.ytp-ad-overlay-close-button',
        'button.ytp-ad-skip-button-modern'
      ];
      for (var i = 0; i < skipSelectors.length; i++) {
        var btn = document.querySelector(skipSelectors[i]);
        if (btn && typeof btn.click === 'function') btn.click();
      }

      var player = document.querySelector('.html5-video-player');
      var video = document.querySelector('video');
      if (player && video && (player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting'))) {
        if (!video.muted) {
          video.dataset.ravenWasUnmuted = '1';
          video.muted = true;
        }
        if (isFinite(video.duration) && video.duration > 0) {
          video.currentTime = video.duration;
        }
      } else if (video && video.dataset.ravenWasUnmuted === '1') {
        delete video.dataset.ravenWasUnmuted;
        video.muted = false;
      }

      // Dismiss YouTube anti-adblock modal if shown
      var enforcement = document.querySelector('ytd-enforcement-message-view-model');
      if (enforcement) {
        var dialog = enforcement.closest('tp-yt-paper-dialog');
        if (dialog) dialog.remove();
        var backdrop = document.querySelector('tp-yt-iron-overlay-backdrop');
        if (backdrop) backdrop.remove();
        if (video && video.paused) video.play().catch(function() {});
      }
    } catch (e) {}
  }

  var timer = window.setInterval(sweepAds, 450);
  window.addEventListener('beforeunload', function() { window.clearInterval(timer); });
  sweepAds();
})();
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

  // Check ads (including YouTube first-party ad endpoints & ad-tagged videoplayback streams)
  if (blockAds && adBlockMode !== 'off') {
    if (isYouTubeAdRequest(parsed)) {
      return { blocked: true, reason: 'ad' };
    }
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
