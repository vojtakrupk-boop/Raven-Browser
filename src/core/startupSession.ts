import type { BrowserSettings, BrowserTab, PrivacyStats, StartupBehavior } from './types.ts';
import {
  getFriendlyTitleForUrl,
  isInternalRavenUrl,
  normalizeExternalUrl,
  RAVEN_AI_URL,
  RAVEN_HOME_URL,
} from './urlUtils.ts';

export const MAX_RESTORABLE_TABS = 25;

export interface BrowserHealthReport {
  score: number;
  label: 'Výborné' | 'Dobré' | 'Vyvážené' | 'Základní';
  tips: string[];
}

export function sanitizeStartupUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (isInternalRavenUrl(trimmed)) return trimmed;
  return normalizeExternalUrl(trimmed);
}

export function sanitizeStartupUrls(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const valid = sanitizeStartupUrl(item);
    if (!valid || seen.has(valid)) continue;
    seen.add(valid);
    out.push(valid);
    if (out.length >= 12) break;
  }
  return out;
}

export function sanitizeRestorableTabs(
  rawTabs: unknown,
  rawActiveTabId?: string | null
): { tabs: BrowserTab[]; activeTabId: string | null } {
  if (!Array.isArray(rawTabs)) return { tabs: [], activeTabId: null };
  const tabs: BrowserTab[] = [];
  const seenIds = new Set<string>();

  for (const item of rawTabs) {
    if (!item || typeof item !== 'object') continue;
    const t = item as Partial<BrowserTab>;
    // Never persist or restore anonymous tabs
    if (t.isAnonymous) continue;
    const id = typeof t.id === 'string' && t.id.trim() ? t.id.trim() : `tab-restored-${tabs.length}`;
    if (seenIds.has(id)) continue;

    const rawEntries = Array.isArray(t.entries) ? t.entries : [];
    const entries = rawEntries
      .map((e) => {
        if (!e || typeof e !== 'object') return null;
        const url = typeof e.url === 'string' ? sanitizeStartupUrl(e.url) : null;
        if (!url) return null;
        const title =
          typeof e.title === 'string' && e.title.trim()
            ? e.title.trim().slice(0, 120)
            : getFriendlyTitleForUrl(url);
        return { url, title };
      })
      .filter((e): e is { url: string; title: string } => Boolean(e))
      .slice(-20);

    if (entries.length === 0) continue;

    const rawIndex = typeof t.currentIndex === 'number' && Number.isInteger(t.currentIndex) ? t.currentIndex : entries.length - 1;
    const currentIndex = Math.max(0, Math.min(entries.length - 1, rawIndex));

    seenIds.add(id);
    tabs.push({
      id,
      entries,
      currentIndex,
      isAnonymous: false,
      isLoading: false,
      reloadNonce: 0,
      phishingBypassedUrls: [],
      pinned: Boolean(t.pinned),
      muted: Boolean(t.muted),
    });

    if (tabs.length >= MAX_RESTORABLE_TABS) break;
  }

  // Keep pinned tabs sorted first
  tabs.sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));

  const activeTabId =
    rawActiveTabId && tabs.some((t) => t.id === rawActiveTabId)
      ? rawActiveTabId
      : tabs[0]?.id ?? null;

  return { tabs, activeTabId };
}

export function resolveStartupTabs(options: {
  startupBehavior: StartupBehavior;
  homeUrl?: string;
  startupUrls?: string[];
  restorePinnedTabsAlways?: boolean;
  savedTabs: unknown;
  savedActiveTabId?: string | null;
}): { tabs: BrowserTab[]; activeTabId: string; restoredSession: boolean } {
  const safeHome = sanitizeStartupUrl(options.homeUrl || '') || RAVEN_HOME_URL;
  const sanitized = sanitizeRestorableTabs(options.savedTabs, options.savedActiveTabId);
  const pinnedSaved = options.restorePinnedTabsAlways
    ? sanitized.tabs.filter((t) => t.pinned)
    : [];

  if (options.startupBehavior === 'restore-last' && sanitized.tabs.length > 0) {
    const hasMeaningfulRestore =
      sanitized.tabs.length > 1 ||
      sanitized.tabs[0].entries[sanitized.tabs[0].currentIndex]?.url !== safeHome;
    return {
      tabs: sanitized.tabs,
      activeTabId: sanitized.activeTabId || sanitized.tabs[0].id,
      restoredSession: hasMeaningfulRestore,
    };
  }

  if (options.startupBehavior === 'specific-pages') {
    const urls = sanitizeStartupUrls(options.startupUrls);
    if (urls.length > 0) {
      const customTabs: BrowserTab[] = urls.map((url, idx) => ({
        id: `tab-startup-${idx}`,
        entries: [{ url, title: getFriendlyTitleForUrl(url) }],
        currentIndex: 0,
        isAnonymous: false,
        isLoading: false,
        reloadNonce: 0,
        phishingBypassedUrls: [],
      }));
      const merged = [
        ...pinnedSaved.filter((p) => !customTabs.some((c) => c.id === p.id)),
        ...customTabs,
      ];
      return {
        tabs: merged,
        activeTabId: customTabs[0].id,
        restoredSession: false,
      };
    }
  }

  const targetUrl = options.startupBehavior === 'raven-ai' ? RAVEN_AI_URL : safeHome;
  const freshTab: BrowserTab = {
    id: 'tab-initial',
    entries: [{ url: targetUrl, title: getFriendlyTitleForUrl(targetUrl) }],
    currentIndex: 0,
    isAnonymous: false,
    isLoading: false,
    reloadNonce: 0,
    phishingBypassedUrls: [],
  };

  if (pinnedSaved.length > 0) {
    const uniquePinned = pinnedSaved.filter(
      (p) => p.entries[p.currentIndex]?.url !== targetUrl
    );
    if (uniquePinned.length > 0) {
      return {
        tabs: [...uniquePinned, freshTab],
        activeTabId: freshTab.id,
        restoredSession: true,
      };
    }
  }

  return {
    tabs: [freshTab],
    activeTabId: freshTab.id,
    restoredSession: false,
  };
}

export function getBlueLightOverlayOpacity(filterPercent?: number): number {
  if (typeof filterPercent !== 'number' || !Number.isFinite(filterPercent)) return 0;
  const clamped = Math.max(0, Math.min(60, filterPercent));
  // Subtle, readable warm amber overlay (max ~0.26 opacity at 60%)
  return Number(((clamped / 60) * 0.26).toFixed(3));
}

export function computeBrowserHealthScore(
  settings: BrowserSettings,
  stats?: PrivacyStats
): BrowserHealthReport {
  let score = 0;
  const tips: string[] = [];

  if (settings.blockAds !== false && settings.adBlockMode !== 'off') {
    score += 20;
  } else {
    tips.push('Zapněte blokování reklam pro rychlejší a čistší weby.');
  }

  if (settings.blockTrackers) {
    score += 18;
  } else {
    tips.push('Zapněte blokování sledovacích skriptů.');
  }

  if (settings.stripTrackingParams) {
    score += 12;
  } else {
    tips.push('Aktivujte automatické čištění sledovacích parametrů v URL.');
  }

  if (settings.phishingProtection) {
    score += 16;
  } else {
    tips.push('Zapněte ochranu před phishingem.');
  }

  if (settings.httpsOnly !== false) {
    score += 12;
  } else {
    tips.push('Povolte režim Pouze HTTPS.');
  }

  if (settings.cookiesPolicy !== 'standard') {
    score += 8;
  } else {
    tips.push('Omezte cookies třetích stran v soukromí.');
  }

  if (settings.startupBehavior === 'restore-last' || settings.restorePinnedTabsAlways) {
    score += 7;
  } else {
    tips.push('Zapněte obnovení relace po restartu pro neztracené panely.');
  }

  if (settings.memorySaver || (settings.tabSleepMinutes && settings.tabSleepMinutes > 0)) {
    score += 7;
  } else {
    tips.push('Aktivujte úsporný režim paměti nebo uspávání karet.');
  }

  if (stats && (stats.trackersBlocked > 0 || (stats.adsBlocked ?? 0) > 0)) {
    score = Math.min(100, score);
  }

  const label: BrowserHealthReport['label'] =
    score >= 90 ? 'Výborné' : score >= 70 ? 'Dobré' : score >= 45 ? 'Vyvážené' : 'Základní';

  return { score: Math.min(100, score), label, tips: tips.slice(0, 3) };
}

export function estimateLocalStorageUsageKb(): number {
  if (typeof window === 'undefined' || !window.localStorage) return 0;
  try {
    let totalBytes = 0;
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key) continue;
      const val = window.localStorage.getItem(key) || '';
      totalBytes += (key.length + val.length) * 2;
    }
    return Math.round((totalBytes / 1024) * 10) / 10;
  } catch {
    return 0;
  }
}

export function clearRavenTransientCaches(): number {
  if (typeof window === 'undefined' || !window.localStorage) return 0;
  const removablePrefixes = [
    'raven_weather_cache',
    'raven_news_cache',
    'raven_search_cache',
    'raven_fx_cache',
  ];
  let removed = 0;
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && removablePrefixes.some((p) => key.startsWith(p))) {
        keys.push(key);
      }
    }
    for (const k of keys) {
      window.localStorage.removeItem(k);
      removed += 1;
    }
  } catch {
    return removed;
  }
  return removed;
}
