/**
 * Browser session policy helpers (pure functions, unit-testable in Node).
 * Keeps Chrome User-Agent clean and allows OAuth/SSO popups and persistent login
 * across Google, Seznam, Alza, Microsoft, Apple, GitHub, and Facebook.
 */

const OAUTH_POPUP_HOSTS = [
  // Google
  'accounts.google.com',
  'myaccount.google.com',
  'oauth2.googleapis.com',
  // Seznam / Email.cz
  'login.szn.cz',
  'login.seznam.cz',
  'id.seznam.cz',
  'email.seznam.cz',
  'ucet.seznam.cz',
  // Alza
  'alza.cz',
  'login.alza.cz',
  // Microsoft / Apple / GitHub / Facebook
  'login.microsoftonline.com',
  'login.live.com',
  'appleid.apple.com',
  'github.com',
  'www.facebook.com',
  'facebook.com',
  'id.centrum.cz',
  'bankid.cz',
  'mojeid.cz',
];

const PERSISTENT_AUTH_DOMAINS = [
  'google.com',
  'youtube.com',
  'gmail.com',
  'seznam.cz',
  'szn.cz',
  'alza.cz',
  'heureka.cz',
  'idnes.cz',
  'novinky.cz',
  'centrum.cz',
  'github.com',
  'microsoft.com',
  'live.com',
  'microsoftonline.com',
  'apple.com',
  'facebook.com',
  'instagram.com',
  'x.com',
  'twitter.com',
  'linkedin.com',
  'reddit.com',
  'notion.so',
  'spotify.com',
  'netflix.com',
  'discord.com',
  'slack.com',
  'openai.com',
  'mall.cz',
  'datart.cz',
  'czc.cz',
  'rohlik.cz',
  'kosik.cz',
];

export function buildCleanChromeUserAgent(rawUserAgent: string): string {
  return rawUserAgent
    .replace(/\s*Electron\/[^\s]+/gi, '')
    .replace(/\s*raven-browser\/[^\s]+/gi, '')
    .replace(/\s*Raven\/[^\s]+/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function extractChromeVersion(rawUserAgentOrVersion: string): {
  full: string;
  major: string;
} {
  const uaMatch = rawUserAgentOrVersion.match(/Chrome\/(\d+(?:\.\d+){0,3})/i);
  const rawMatch = !uaMatch ? rawUserAgentOrVersion.match(/^(\d+(?:\.\d+){0,3})$/) : null;
  const full = uaMatch?.[1] || rawMatch?.[1] || '136.0.7103.93';
  const major = full.split('.')[0] || '136';
  return { full, major };
}

export function buildCleanChromeClientHints(
  rawUserAgentOrVersion: string,
  platform: NodeJS.Platform | string = process.platform
): {
  secChUa: string;
  secChUaFullVersionList: string;
  secChUaMobile: string;
  secChUaPlatform: string;
} {
  const { full, major } = extractChromeVersion(rawUserAgentOrVersion);
  const platformName =
    platform === 'darwin'
      ? 'macOS'
      : platform === 'linux'
        ? 'Linux'
        : 'Windows';
  return {
    secChUa: `"Chromium";v="${major}", "Google Chrome";v="${major}", "Not.A/Brand";v="99"`,
    secChUaFullVersionList: `"Chromium";v="${full}", "Google Chrome";v="${full}", "Not.A/Brand";v="99.0.0.0"`,
    secChUaMobile: '?0',
    secChUaPlatform: `"${platformName}"`,
  };
}

export function rewriteCleanBrowserHeaders(
  headers: Record<string, string | string[] | undefined>,
  cleanUserAgent: string,
  chromeVersionHint?: string,
  platform: NodeJS.Platform | string = process.platform
): Record<string, string> {
  const next: Record<string, string> = {};
  const hints = buildCleanChromeClientHints(chromeVersionHint || cleanUserAgent, platform);

  for (const [key, value] of Object.entries(headers)) {
    if (value === undefined) continue;
    const lower = key.toLowerCase();
    // Skip headers we explicitly normalize below
    if (
      lower === 'user-agent' ||
      lower === 'sec-ch-ua' ||
      lower === 'sec-ch-ua-full-version-list' ||
      lower === 'sec-ch-ua-mobile' ||
      lower === 'sec-ch-ua-platform'
    ) {
      continue;
    }
    next[key] = Array.isArray(value) ? value.join(', ') : value;
  }

  next['User-Agent'] = cleanUserAgent;
  next['sec-ch-ua'] = hints.secChUa;
  next['sec-ch-ua-full-version-list'] = hints.secChUaFullVersionList;
  next['sec-ch-ua-mobile'] = hints.secChUaMobile;
  next['sec-ch-ua-platform'] = hints.secChUaPlatform;
  return next;
}

export function isGoogleSessionUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'google.com' ||
      host.endsWith('.google.com') ||
      host === 'google.cz' ||
      host.endsWith('.google.cz') ||
      host === 'googleusercontent.com' ||
      host.endsWith('.googleusercontent.com') ||
      host === 'youtube.com' ||
      host.endsWith('.youtube.com')
    );
  } catch {
    return false;
  }
}

export function isPersistentAuthHost(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    return PERSISTENT_AUTH_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

export function shouldAllowAuthPopup(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    // For multi-purpose hosts like github.com, only allow OAuth/login popup paths
    if (host === 'github.com' || host.endsWith('.github.com')) {
      return /^\/(login|sessions|oauth)/i.test(parsed.pathname);
    }
    if (host === 'alza.cz' || host === 'www.alza.cz') {
      return /^\/(account|login|prihlaseni|oauth|identity)/i.test(parsed.pathname);
    }
    return OAUTH_POPUP_HOSTS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
  } catch {
    return false;
  }
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
