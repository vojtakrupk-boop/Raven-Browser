import { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { motion } from 'motion/react';
import { RavenAiApp } from './components/apps/RavenAiApp';
import { RavenBoardApp } from './components/apps/RavenBoardApp';
import { RavenCalcApp } from './components/apps/RavenCalcApp';
import { RavenCalendarApp } from './components/apps/RavenCalendarApp';
import { RavenClockApp } from './components/apps/RavenClockApp';
import { RavenDriveApp } from './components/apps/RavenDriveApp';
import { RavenFocusApp } from './components/apps/RavenFocusApp';
import { RavenMailApp } from './components/apps/RavenMailApp';
import { RavenMapsApp } from './components/apps/RavenMapsApp';
import { RavenNewsApp } from './components/apps/RavenNewsApp';
import { RavenNotesApp } from './components/apps/RavenNotesApp';
import { RavenTranslateApp } from './components/apps/RavenTranslateApp';
import { RavenWeatherApp } from './components/apps/RavenWeatherApp';
import { BrowserChrome } from './components/BrowserChrome';
import { CommandPalette } from './components/CommandPalette';
import { FirstRunOnboarding } from './components/FirstRunOnboarding';
import { HomeView } from './components/HomeView';
import { NativeWebViewport } from './components/NativeWebViewport';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { SidePanel, type SidePanelTab } from './components/SidePanel';
import { ToastStack } from './components/ToastStack';
import { WebPageView } from './components/WebPageView';
import {
  buildSyncableBrowserProfile,
  clearHistoryInCloud,
  loadBookmarksFromCloud,
  loadBrowserProfileFromCloud,
  loadHistoryFromCloud,
  mergeByIdLatest,
  mergeHistoryLatest,
  pushHistoryEntryToCloud,
  saveBrowserProfileToCloud,
  syncBookmarksToCloud,
  testConnection,
} from './core/cloudSync';
import {
  connectGmailWithGoogle,
  formatGoogleAuthError,
  signInWithGoogleForRaven,
  signOutFromRaven,
  subscribeGoogleAuth,
} from './core/googleAuth';
import {
  createTabSession,
  loadTabSessions,
  saveTabSessions,
  type TabSession,
} from './core/tabSessionsStore';
import { pushToast, triggerAnimatedDownloadToast } from './core/toastBus';
import {
  addDownloadRecord,
  addFavoriteInState,
  canGoBack,
  closeOtherTabsInState,
  closeTabInState,
  DEFAULT_FAVORITES,
  DEFAULT_SETTINGS,
  duplicateTabInState,
  getActiveTab,
  getCurrentEntry,
  goBackInTab,
  goForwardInTab,
  hydrateBrowserStateDetailed,
  localStorageAdapter,
  navigateTabInState,
  openNewTabInState,
  removeFavoriteInState,
  toggleBookmarkInState,
  toggleMuteTabInState,
  togglePinTabInState,
  toggleReadingListItem,
  updateTabTitle,
} from './core/browserStore';
import {
  estimateLocalStorageUsageKb,
  getBlueLightOverlayOpacity,
  resolveStartupTabs,
  sanitizeRestorableTabs,
  sanitizeStartupUrls,
} from './core/startupSession';
import { getDesktopBridge } from './core/desktopBridge';
import {
  downloadDesktopArchitectureBlueprint,
  downloadWindowsBuildScript,
  exportBookmarksAsJson,
} from './core/exportHelpers';
import type {
  BrowserSettings,
  BrowserState,
  SettingsSection,
  SitePermissions,
} from './core/types';
import {
  analyzeUrlSecurity,
  isInternalRavenUrl,
  normalizeExternalUrl,
  parseSearchUrl,
  parseSettingsSection,
  RAVEN_AI_URL,
  RAVEN_BOARD_URL,
  RAVEN_CALC_URL,
  RAVEN_CALENDAR_URL,
  RAVEN_CLOCK_URL,
  RAVEN_DRIVE_URL,
  RAVEN_FOCUS_URL,
  RAVEN_HOME_URL,
  RAVEN_MAIL_URL,
  RAVEN_MAPS_URL,
  RAVEN_NEWS_URL,
  RAVEN_NOTES_URL,
  RAVEN_SETTINGS_URL,
  RAVEN_TRANSLATE_URL,
  RAVEN_WEATHER_URL,
} from './core/urlUtils';

const VALID_SETTINGS_SECTIONS = new Set<SettingsSection>([
  'account',
  'appearance',
  'search',
  'home',
  'special',
  'news',
  'extensions',
  'bookmarks',
  'history',
  'privacy',
  'downloads',
  'shortcuts',
  'desktop',
]);

function extractLaunchOpenUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const hash = window.location.hash || '';
    if (hash.startsWith('#open=')) {
      const decoded = decodeURIComponent(hash.slice('#open='.length));
      return normalizeExternalUrl(decoded);
    }
    const params = new URLSearchParams(window.location.search);
    const openParam = params.get('open');
    if (openParam) {
      return normalizeExternalUrl(openParam);
    }
  } catch {
    return null;
  }
  return null;
}

export default function App() {
  const desktop = getDesktopBridge();
  const initialHydrationRef = useRef<{ restoredSession: boolean; tabCount: number } | null>(null);
  const [state, setState] = useState<BrowserState>(() => {
    const detailed = hydrateBrowserStateDetailed(localStorageAdapter);
    const launchUrl = extractLaunchOpenUrl();
    initialHydrationRef.current = {
      restoredSession: detailed.restoredSession && !launchUrl,
      tabCount: detailed.state.tabs.length,
    };
    if (launchUrl) {
      return navigateTabInState(detailed.state, detailed.state.activeTabId, launchUrl);
    }
    return detailed.state;
  });
  const [chromeOverlayOpen, setChromeOverlayOpen] = useState(false);
  const [closedTabs, setClosedTabs] = useState<Array<{ url: string; title: string }>>([]);
  const [sidePanelOpen, setSidePanelOpen] = useState(false);
  const [sidePanelTab, setSidePanelTab] = useState<SidePanelTab>('bookmarks');
  const [findBarOpen, setFindBarOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [tabSearchOpen, setTabSearchOpen] = useState(false);
  const [tabSearchQuery, setTabSearchQuery] = useState('');
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [commandPaletteTab, setCommandPaletteTab] = useState<'actions' | 'shortcuts'>('actions');
  const [panicShieldOpen, setPanicShieldOpen] = useState(false);
  const [pendingCloseOthersTabId, setPendingCloseOthersTabId] = useState<string | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [hasGmailToken, setHasGmailToken] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [onboardingDismissed, setOnboardingDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      return window.localStorage.getItem('raven_onboarding_done_v1') === '1';
    } catch {
      return false;
    }
  });
  const cloudHydratedUidRef = useRef<string | null>(null);
  const profileCreatedAtRef = useRef<number>(Date.now());
  const lastPushedHistoryIdRef = useRef<string | null>(null);
  const lastBookmarksSigRef = useRef<string>('');
  const syncTimerRef = useRef<number | null>(null);

  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const info = initialHydrationRef.current;
    if (info?.restoredSession) {
      pushToast({
        title: `Relace obnovena (${info.tabCount} ${info.tabCount === 1 ? 'panel' : info.tabCount < 5 ? 'panely' : 'panelů'})`,
        description: 'Pokračujete přesně tam, kde jste skončili.',
        kind: 'info',
        durationMs: 3200,
      });
    }
  }, []);

  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const markOnboardingDone = () => {
    setOnboardingDismissed(true);
    try {
      window.localStorage.setItem('raven_onboarding_done_v1', '1');
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    const unsubscribe = subscribeGoogleAuth((snapshot) => {
      setAuthChecking(snapshot.isChecking);
      setAuthUser(snapshot.user);
      setHasGmailToken(snapshot.hasGmailToken);
      if (snapshot.user) {
        markOnboardingDone();
      } else {
        cloudHydratedUidRef.current = null;
      }
    });
    return unsubscribe;
  }, []);

  // Verify Firestore connectivity & hydrate cloud browser state when signed in
  useEffect(() => {
    if (!authUser) return;
    const uid = authUser.uid;
    if (cloudHydratedUidRef.current === uid) return;
    let cancelled = false;

    (async () => {
      const online = await testConnection();
      if (!online || cancelled) return;
      try {
        const [profile, cloudBookmarks, cloudHistory] = await Promise.all([
          loadBrowserProfileFromCloud(uid).catch(() => null),
          loadBookmarksFromCloud(uid).catch(() => []),
          loadHistoryFromCloud(uid).catch(() => []),
        ]);
        if (cancelled) return;

        if (profile?.createdAt) {
          profileCreatedAtRef.current = profile.createdAt;
        }

        setState((prev) => {
          const nextBookmarks = mergeByIdLatest(prev.bookmarks, cloudBookmarks);
          const nextHistory = mergeHistoryLatest(prev.history, cloudHistory, 250);
          lastPushedHistoryIdRef.current = nextHistory[0]?.id ?? null;
          lastBookmarksSigRef.current = nextBookmarks.map((b) => `${b.id}:${b.url}:${b.title}`).join('|');

          if (!profile) {
            return { ...prev, bookmarks: nextBookmarks, history: nextHistory };
          }
          return {
            ...prev,
            favorites:
              Array.isArray(profile.favorites) && profile.favorites.length > 0
                ? profile.favorites
                : prev.favorites,
            readingList: Array.isArray(profile.readingList)
              ? mergeByIdLatest(prev.readingList || [], profile.readingList)
              : prev.readingList,
            bookmarks: nextBookmarks,
            history: prev.settings.clearHistoryOnExit ? [] : nextHistory,
            settings: profile.settings
              ? {
                  ...prev.settings,
                  ...profile.settings,
                  homeWidgets: Array.isArray(profile.settings.homeWidgets)
                    ? profile.settings.homeWidgets
                    : prev.settings.homeWidgets,
                  permissions: {
                    ...prev.settings.permissions,
                    ...(profile.settings.permissions || {}),
                  },
                }
              : prev.settings,
            privacyStats: profile.privacyStats
              ? {
                  trackingParamsStripped: Math.max(
                    prev.privacyStats.trackingParamsStripped,
                    profile.privacyStats.trackingParamsStripped || 0
                  ),
                  trackersBlocked: Math.max(
                    prev.privacyStats.trackersBlocked,
                    profile.privacyStats.trackersBlocked || 0
                  ),
                  adsBlocked: Math.max(
                    prev.privacyStats.adsBlocked || 0,
                    profile.privacyStats.adsBlocked || 0
                  ),
                  phishingWarningsShown: Math.max(
                    prev.privacyStats.phishingWarningsShown,
                    profile.privacyStats.phishingWarningsShown || 0
                  ),
                }
              : prev.privacyStats,
          };
        });
        cloudHydratedUidRef.current = uid;
      } catch {
        // Keep local state resilient if offline or rules reject transient writes
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authUser]);

  // Debounced cloud push for settings, favorites, readingList, privacyStats
  useEffect(() => {
    if (!authUser || !authUser.emailVerified) return;
    if (cloudHydratedUidRef.current !== authUser.uid) return;
    const uid = authUser.uid;

    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
    }
    syncTimerRef.current = window.setTimeout(() => {
      const payload = buildSyncableBrowserProfile(uid, {
        favorites: state.favorites,
        readingList: state.readingList || [],
        settings: state.settings,
        privacyStats: state.privacyStats,
        createdAt: profileCreatedAtRef.current,
        updatedAt: Date.now(),
      });
      saveBrowserProfileToCloud(uid, payload).catch(() => {});
    }, 900);

    return () => {
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, [authUser, state.favorites, state.readingList, state.settings, state.privacyStats]);

  // Sync bookmarks changes to cloud
  useEffect(() => {
    if (!authUser || !authUser.emailVerified) return;
    if (cloudHydratedUidRef.current !== authUser.uid) return;
    const sig = state.bookmarks.map((b) => `${b.id}:${b.url}:${b.title}`).join('|');
    if (sig === lastBookmarksSigRef.current) return;
    lastBookmarksSigRef.current = sig;
    syncBookmarksToCloud(authUser.uid, state.bookmarks).catch(() => {});
  }, [authUser, state.bookmarks]);

  // Push latest non-anonymous history entry to cloud
  useEffect(() => {
    if (!authUser || !authUser.emailVerified) return;
    if (cloudHydratedUidRef.current !== authUser.uid) return;
    if (state.settings.clearHistoryOnExit) return;
    const latest = state.history[0];
    if (!latest || latest.id === lastPushedHistoryIdRef.current) return;
    lastPushedHistoryIdRef.current = latest.id;
    pushHistoryEntryToCloud(authUser.uid, latest).catch(() => {});
  }, [authUser, state.history, state.settings.clearHistoryOnExit]);

  const formatAuthError = (err: unknown, isGmailScope: boolean): string => {
    const code =
      typeof err === 'object' && err && 'code' in err
        ? String((err as { code?: string }).code)
        : '';
    const message =
      err instanceof Error ? err.message : typeof err === 'string' ? err : '';

    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return 'Přihlášení bylo zrušeno. Zkuste to prosím znovu.';
    }
    if (code === 'auth/popup-blocked') {
      return 'Prohlížeč zablokoval vyskakovací okno. Povolte vyskakovací okna a zkuste to znovu.';
    }
    if (code === 'auth/unauthorized-domain') {
      return 'Tato doména zatím není povolená pro přihlášení přes Google v nastavení Firebase.';
    }
    if (
      isGmailScope &&
      (code === 'auth/access-denied' || /access_denied|403|verification|test/i.test(message))
    ) {
      return 'Google zatím blokuje přímé čtení Gmailu (chyba 403), protože aplikace není ověřena pro Gmail API. Použijte tlačítko „Otevřít web“ nebo přidejte účet mezi testovací uživatele v Google Cloud Console.';
    }
    if (code === 'auth/access-denied' || /access_denied/i.test(message)) {
      return 'Google přístup zamítl (chyba 403: access_denied). Zkontrolujte testovací uživatele v Google Cloud Console nebo zkuste jiný účet.';
    }
    return isGmailScope
      ? 'Nepodařilo se připojit přístup ke čtení Gmailu. Poštu můžete mezitím otevřít přímo na mail.google.com.'
      : 'Nepodařilo se přihlásit přes Google. Zkuste to prosím znovu.';
  };

  const handleGoogleSignIn = async (): Promise<string | null> => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const result = await signInWithGoogleForRaven();
      setAuthUser(result.user);
      setHasGmailToken(Boolean(result.accessToken));
      markOnboardingDone();
      return result.accessToken;
    } catch (err) {
      setAuthError(formatGoogleAuthError(err));
      return null;
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleConnectGmail = async (): Promise<string | null> => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const result = await connectGmailWithGoogle();
      setAuthUser(result.user);
      setHasGmailToken(Boolean(result.accessToken));
      markOnboardingDone();
      return result.accessToken;
    } catch (err) {
      setAuthError(formatGoogleAuthError(err));
      return null;
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGoogleSignOut = async () => {
    setAuthError(null);
    try {
      await signOutFromRaven();
    } finally {
      cloudHydratedUidRef.current = null;
      setAuthUser(null);
      setHasGmailToken(false);
    }
  };

  // Listen for Windows Default Browser URL handoff via hash updates (#open=...)
  useEffect(() => {
    const onHashChange = () => {
      const targetUrl = extractLaunchOpenUrl();
      if (targetUrl) {
        setState((prev) => openNewTabInState(prev, targetUrl, { activate: true }));
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Hydrate persisted state from Electron userData file when running as Windows desktop app
  useEffect(() => {
    if (!desktop) return;
    desktop
      .loadPersistedState()
      .then((saved) => {
        if (!saved || typeof saved !== 'object') return;
        const parsed = saved as Partial<BrowserState>;
        setState((prev) => {
          const nextSettings = parsed.settings
            ? {
                ...prev.settings,
                ...parsed.settings,
                startupUrls: sanitizeStartupUrls(parsed.settings.startupUrls),
                permissions: {
                  ...prev.settings.permissions,
                  ...(parsed.settings.permissions || {}),
                },
              }
            : prev.settings;
          const startup = resolveStartupTabs({
            startupBehavior: nextSettings.startupBehavior || 'restore-last',
            homeUrl: nextSettings.homeUrl,
            startupUrls: nextSettings.startupUrls,
            restorePinnedTabsAlways: nextSettings.restorePinnedTabsAlways !== false,
            savedTabs: parsed.tabs,
            savedActiveTabId: parsed.activeTabId,
          });
          return {
            ...prev,
            tabs: Array.isArray(parsed.tabs) && parsed.tabs.length > 0 ? startup.tabs : prev.tabs,
            activeTabId: Array.isArray(parsed.tabs) && parsed.tabs.length > 0 ? startup.activeTabId : prev.activeTabId,
            favorites:
              Array.isArray(parsed.favorites) && parsed.favorites.length > 0
                ? parsed.favorites
                : prev.favorites,
            readingList: Array.isArray(parsed.readingList) ? parsed.readingList : prev.readingList,
            bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : prev.bookmarks,
            history: Array.isArray(parsed.history) ? parsed.history : prev.history,
            downloads: Array.isArray(parsed.downloads) ? parsed.downloads : prev.downloads,
            settings: nextSettings,
            privacyStats: parsed.privacyStats
              ? { ...prev.privacyStats, ...parsed.privacyStats }
              : prev.privacyStats,
          };
        });
      })
      .catch(() => {});
  }, [desktop]);

  // Persist user preferences, open tabs (non-anonymous), favorites, bookmarks, history, downloads
  useEffect(() => {
    localStorageAdapter.save(state);
    if (desktop) {
      const { tabs: restorableTabs, activeTabId: restorableActiveTabId } =
        sanitizeRestorableTabs(state.tabs, state.activeTabId);
      desktop
        .savePersistedState({
          tabs: restorableTabs,
          activeTabId: restorableActiveTabId,
          favorites: state.favorites,
          bookmarks: state.bookmarks,
          readingList: state.readingList || [],
          history: state.settings.clearHistoryOnExit ? [] : state.history,
          downloads: state.downloads,
          settings: state.settings,
          privacyStats: state.privacyStats,
        })
        .catch(() => {});
    }
  }, [
    desktop,
    state.tabs,
    state.activeTabId,
    state.favorites,
    state.bookmarks,
    state.readingList,
    state.history,
    state.downloads,
    state.settings,
    state.privacyStats,
  ]);

  // Sync privacy & permission rules to native Electron Chromium session
  useEffect(() => {
    if (!desktop) return;
    desktop
      .updatePrivacyConfig({
        blockTrackers: state.settings.blockTrackers,
        blockAds: state.settings.blockAds !== false,
        adBlockMode: state.settings.adBlockMode || 'standard',
        adBlockAllowlist: state.settings.adBlockAllowlist || [],
        httpsOnly: state.settings.httpsOnly !== false,
        blockPopups: state.settings.blockPopups,
        permissions: state.settings.permissions,
      })
      .catch(() => {});
  }, [
    desktop,
    state.settings.blockTrackers,
    state.settings.blockAds,
    state.settings.adBlockMode,
    state.settings.adBlockAllowlist,
    state.settings.httpsOnly,
    state.settings.blockPopups,
    state.settings.permissions,
  ]);

  // Subscribe to native Electron events (blocked ads/trackers, tab title/nav updates, new-tab requests, native downloads)
  useEffect(() => {
    if (!desktop) return;

    const unsubTracker = desktop.onTrackerBlocked((info) => {
      setState((prev) => ({
        ...prev,
        privacyStats: {
          ...prev.privacyStats,
          trackersBlocked:
            info?.reason === 'ad'
              ? prev.privacyStats.trackersBlocked
              : prev.privacyStats.trackersBlocked + 1,
          adsBlocked:
            info?.reason === 'ad'
              ? (prev.privacyStats.adsBlocked || 0) + 1
              : prev.privacyStats.adsBlocked || 0,
        },
      }));
    });

    const unsubTitle = desktop.onTabTitleUpdated(({ tabId, url, title }) => {
      setState((prev) => updateTabTitle(prev, tabId, url, title));
    });

    const unsubNewTab = desktop.onOpenNewTabRequested(({ url, isAnonymous }) => {
      setState((prev) => openNewTabInState(prev, url, { isAnonymous, activate: true }));
    });

    const unsubDownloads = desktop.onDownloadUpdated((dl) => {
      setState((prev) => {
        const exists = prev.downloads.some((item) => item.id === dl.id);
        const nextDownloads = exists
          ? prev.downloads.map((item) => (item.id === dl.id ? { ...item, ...dl } : item))
          : [dl, ...prev.downloads].slice(0, 50);
        return { ...prev, downloads: nextDownloads };
      });
    });

    return () => {
      unsubTracker();
      unsubTitle();
      unsubNewTab();
      unsubDownloads();
    };
  }, [desktop]);

  // Apply Light / Dark / System theme to <html> and Windows nativeTheme
  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = () => {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark =
        state.settings.theme === 'dark' || (state.settings.theme === 'system' && prefersDark);
      root.classList.toggle('dark', shouldBeDark);
    };

    applyTheme();
    desktop?.setTheme(state.settings.theme).catch(() => {});
    if (state.settings.theme !== 'system') return;

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', applyTheme);
    return () => mq.removeEventListener('change', applyTheme);
  }, [desktop, state.settings.theme]);

  // Apply font scale, accent theme, custom hex, and animation preferences
  useEffect(() => {
    const scale = state.settings.fontScale || 'normal';
    const densityBoost =
      state.settings.uiDensity === 'compact' ? -0.5 : state.settings.uiDensity === 'airy' ? 0.5 : 0;
    const basePx = scale === 'small' ? 15 : scale === 'large' ? 17.5 : 16;
    document.documentElement.style.fontSize = `${basePx + densityBoost}px`;
    document.documentElement.dataset.accent = state.settings.accent || 'indigo';
    document.documentElement.dataset.reduceMotion = state.settings.reduceAnimations ? 'true' : 'false';
    const customHex = state.settings.customAccentHex;
    if (customHex && /^#[0-9a-fA-F]{6}$/.test(customHex)) {
      document.documentElement.style.setProperty('--raven-accent', customHex);
      document.documentElement.style.setProperty('--raven-accent-hover', customHex);
      document.documentElement.style.setProperty('--raven-accent-soft', `${customHex}24`);
    } else {
      document.documentElement.style.removeProperty('--raven-accent');
      document.documentElement.style.removeProperty('--raven-accent-hover');
      document.documentElement.style.removeProperty('--raven-accent-soft');
    }
  }, [
    state.settings.fontScale,
    state.settings.accent,
    state.settings.customAccentHex,
    state.settings.uiDensity,
    state.settings.reduceAnimations,
  ]);

  const activeTab = useMemo(() => getActiveTab(state), [state]);
  const currentEntry = useMemo(() => getCurrentEntry(activeTab), [activeTab]);

  // Keep document title synced with active tab
  useEffect(() => {
    document.title =
      currentEntry.url === RAVEN_HOME_URL
        ? 'Raven — Internet. Bez zbytečností.'
        : `${currentEntry.title} | Raven`;
  }, [currentEntry.title, currentEntry.url]);

  // Global keyboard shortcuts (Ctrl+K, F1, Ctrl+T, Ctrl+W, Ctrl+Tab, Ctrl+1..9, Ctrl+D, Ctrl+B, Ctrl+H, Ctrl+J, Ctrl+Shift+N/T/A/S/I, Ctrl+F, Ctrl+/-/0, F11)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'F1') {
        e.preventDefault();
        setCommandPaletteTab('shortcuts');
        setCommandPaletteOpen(true);
        return;
      }
      if (e.key === 'F11') {
        e.preventDefault();
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
        return;
      }
      if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        if (state.settings.panicShieldEnabled !== false) {
          setPanicShieldOpen((v) => !v);
        }
        return;
      }
      if (e.key === 'Escape') {
        setFindBarOpen(false);
        setTabSearchOpen(false);
        setCommandPaletteOpen(false);
        setPendingCloseOthersTabId(null);
        return;
      }
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();

      if (key === 'k') {
        e.preventDefault();
        setCommandPaletteTab('actions');
        setCommandPaletteOpen((v) => !v);
      } else if (key === 't' && !e.shiftKey) {
        e.preventDefault();
        setState((prev) => openNewTabInState(prev, prev.settings.homeUrl || RAVEN_HOME_URL));
      } else if (key === 't' && e.shiftKey) {
        e.preventDefault();
        setClosedTabs((prev) => {
          if (prev.length === 0) return prev;
          const [last, ...rest] = prev;
          setState((st) => openNewTabInState(st, last.url, { activate: true }));
          return rest;
        });
      } else if (key === 'w' && !e.shiftKey) {
        e.preventDefault();
        setState((prev) => {
          const active = getActiveTab(prev);
          const entry = getCurrentEntry(active);
          if (!active.isAnonymous && entry.url !== RAVEN_HOME_URL) {
            setClosedTabs((c) => [{ url: entry.url, title: entry.title }, ...c].slice(0, 15));
          }
          return closeTabInState(prev, active.id);
        });
      } else if (e.key === 'Tab') {
        e.preventDefault();
        setState((prev) => {
          if (prev.tabs.length <= 1) return prev;
          const idx = prev.tabs.findIndex((t) => t.id === prev.activeTabId);
          const nextIdx = e.shiftKey
            ? (idx - 1 + prev.tabs.length) % prev.tabs.length
            : (idx + 1) % prev.tabs.length;
          return { ...prev, activeTabId: prev.tabs[nextIdx].id };
        });
      } else if (/^[1-9]$/.test(key) && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        const num = Number(key);
        setState((prev) => {
          const target = num === 9 ? prev.tabs[prev.tabs.length - 1] : prev.tabs[num - 1];
          return target ? { ...prev, activeTabId: target.id } : prev;
        });
      } else if (key === 'n' && e.shiftKey) {
        e.preventDefault();
        setState((prev) => openNewTabInState(prev, RAVEN_HOME_URL, { isAnonymous: true }));
      } else if (key === 'd' && !e.shiftKey) {
        e.preventDefault();
        setState((prev) => {
          const entry = getCurrentEntry(getActiveTab(prev));
          return toggleBookmarkInState(prev, entry.url, entry.title);
        });
      } else if (key === 'b' && !e.shiftKey) {
        e.preventDefault();
        setState((prev) => ({
          ...prev,
          settings: { ...prev.settings, showBookmarksBar: !prev.settings.showBookmarksBar },
        }));
      } else if (key === 'h' && !e.shiftKey) {
        e.preventDefault();
        setState((prev) => navigateTabInState(prev, prev.activeTabId, 'raven://settings?section=history', 'Historie'));
      } else if (key === 'j' && !e.shiftKey) {
        e.preventDefault();
        setState((prev) => navigateTabInState(prev, prev.activeTabId, 'raven://settings?section=downloads', 'Stahování'));
      } else if (key === 's' && e.shiftKey) {
        e.preventDefault();
        setSidePanelOpen((v) => !v);
      } else if (key === 'i' && e.shiftKey) {
        e.preventDefault();
        setState((prev) => navigateTabInState(prev, prev.activeTabId, RAVEN_AI_URL, 'Raven AI'));
      } else if (key === 'f') {
        e.preventDefault();
        setFindBarOpen(true);
      } else if (key === 'a' && e.shiftKey) {
        e.preventDefault();
        setTabSearchOpen((v) => !v);
        setTabSearchQuery('');
      } else if (key === '=' || key === '+') {
        e.preventDefault();
        setState((prev) => ({
          ...prev,
          settings: { ...prev.settings, zoomLevel: Math.min(150, (prev.settings.zoomLevel || 100) + 10) },
        }));
      } else if (key === '-') {
        e.preventDefault();
        setState((prev) => ({
          ...prev,
          settings: { ...prev.settings, zoomLevel: Math.max(70, (prev.settings.zoomLevel || 100) - 10) },
        }));
      } else if (key === '0') {
        e.preventDefault();
        setState((prev) => ({ ...prev, settings: { ...prev.settings, zoomLevel: 100 } }));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [state.settings.panicShieldEnabled]);

  const security = useMemo(
    () => analyzeUrlSecurity(currentEntry.url, state.settings.phishingProtection),
    [currentEntry.url, state.settings.phishingProtection]
  );

  const isCurrentBookmarked = useMemo(
    () => state.bookmarks.some((b) => b.url === currentEntry.url),
    [state.bookmarks, currentEntry.url]
  );

  const handleNavigate = (url: string, title?: string) => {
    // In web mode, route Gmail shortcut directly to the built-in Raven Gmail inbox;
    // in the native Windows desktop browser (Electron), open real mail.google.com in persistent Chromium.
    if (!desktop && /^https?:\/\/(mail\.google\.com|gmail\.com)(\/|$)/i.test(url)) {
      setState((prev) => navigateTabInState(prev, prev.activeTabId, RAVEN_MAIL_URL, 'Gmail'));
      return;
    }
    setState((prev) => navigateTabInState(prev, prev.activeTabId, url, title));
  };

  const handleOpenInNewTab = (url: string) => {
    setState((prev) =>
      openNewTabInState(prev, url, { isAnonymous: activeTab.isAnonymous, activate: true })
    );
  };

  const handleSelectTab = (tabId: string) => {
    setState((prev) => ({ ...prev, activeTabId: tabId }));
  };

  const handleCloseTab = (tabId: string) => {
    const closing = state.tabs.find((t) => t.id === tabId);
    if (closing && !closing.isAnonymous) {
      const entry = getCurrentEntry(closing);
      if (entry.url !== RAVEN_HOME_URL) {
        setClosedTabs((prev) => [{ url: entry.url, title: entry.title }, ...prev].slice(0, 15));
      }
    }
    desktop?.tabClose(tabId).catch(() => {});
    setState((prev) => closeTabInState(prev, tabId));
  };

  const handleReopenClosedTab = () => {
    if (closedTabs.length === 0) return;
    const [last, ...rest] = closedTabs;
    setClosedTabs(rest);
    setState((prev) => openNewTabInState(prev, last.url, { activate: true }));
  };

  const handleChangeZoom = (delta: number | 'reset') => {
    setState((prev) => {
      const current = prev.settings.zoomLevel || 100;
      const next = delta === 'reset' ? 100 : Math.max(70, Math.min(150, current + delta));
      return { ...prev, settings: { ...prev.settings, zoomLevel: next } };
    });
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleToggleReadingList = (url?: string, title?: string) => {
    const targetUrl = url || currentEntry.url;
    const targetTitle = title || currentEntry.title;
    setState((prev) => toggleReadingListItem(prev, targetUrl, targetTitle));
    setSidePanelTab('reading');
    setSidePanelOpen(true);
  };

  const runFindInPage = (direction: 'next' | 'prev' = 'next') => {
    if (!findQuery.trim()) return;
    const win = window as unknown as {
      find?: (str: string, cs?: boolean, backward?: boolean, wrap?: boolean) => boolean;
    };
    win.find?.(findQuery.trim(), false, direction === 'prev', true);
  };

  const handleNewTab = (isAnonymous = false) => {
    setState((prev) => {
      const startupUrl =
        prev.settings.startupBehavior === 'raven-ai'
          ? RAVEN_AI_URL
          : prev.settings.homeUrl || RAVEN_HOME_URL;
      return openNewTabInState(prev, isAnonymous ? RAVEN_HOME_URL : startupUrl, { isAnonymous });
    });
    if (state.settings.autoFocusOmniboxOnNewTab) {
      window.setTimeout(() => {
        const input = document.querySelector<HTMLInputElement>('input[aria-label="Adresní řádek"]');
        input?.focus();
        input?.select();
      }, 40);
    }
  };

  const handleGoBack = () => {
    if (desktop && !isInternalRavenUrl(currentEntry.url)) {
      desktop
        .tabGoBack(activeTab.id)
        .then((handled) => {
          if (!handled) {
            setState((prev) => goBackInTab(prev, prev.activeTabId));
          }
        })
        .catch(() => setState((prev) => goBackInTab(prev, prev.activeTabId)));
      return;
    }
    setState((prev) => goBackInTab(prev, prev.activeTabId));
  };

  const handleGoForward = () => {
    if (desktop && !isInternalRavenUrl(currentEntry.url)) {
      desktop
        .tabGoForward(activeTab.id)
        .then((handled) => {
          if (!handled) {
            setState((prev) => goForwardInTab(prev, prev.activeTabId));
          }
        })
        .catch(() => setState((prev) => goForwardInTab(prev, prev.activeTabId)));
      return;
    }
    setState((prev) => goForwardInTab(prev, prev.activeTabId));
  };

  const handleReload = () => {
    if (desktop && !isInternalRavenUrl(currentEntry.url)) {
      desktop.tabReload(activeTab.id).catch(() => {});
    }
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((tab) =>
        tab.id === prev.activeTabId ? { ...tab, reloadNonce: tab.reloadNonce + 1 } : tab
      ),
    }));
  };

  const handleGoHome = () => {
    handleNavigate(state.settings.homeUrl || RAVEN_HOME_URL);
  };

  const handleToggleBookmark = () => {
    setState((prev) => {
      const tab = getActiveTab(prev);
      const entry = getCurrentEntry(tab);
      return toggleBookmarkInState(prev, entry.url, entry.title);
    });
  };

  const handleAddBookmark = (title: string, url: string) => {
    setState((prev) => {
      if (prev.bookmarks.some((b) => b.url === url)) return prev;
      return toggleBookmarkInState(prev, url, title);
    });
  };

  const handleDeleteBookmark = (id: string) => {
    setState((prev) => ({
      ...prev,
      bookmarks: prev.bookmarks.filter((b) => b.id !== id),
    }));
  };

  const handleUpdateSettings = (patch: Partial<BrowserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleUpdatePermission = <K extends keyof SitePermissions>(
    key: K,
    value: SitePermissions[K]
  ) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        permissions: {
          ...prev.settings.permissions,
          [key]: value,
        },
      },
    }));
  };

  const handleAddFavorite = (name: string, url: string) => {
    setState((prev) => addFavoriteInState(prev, name, url));
  };

  const handleRemoveFavorite = (id: string) => {
    setState((prev) => removeFavoriteInState(prev, id));
  };

  const handleResetDefaultFavorites = () => {
    setState((prev) => ({ ...prev, favorites: [...DEFAULT_FAVORITES] }));
  };

  const handleClearHistory = () => {
    setState((prev) => ({ ...prev, history: [] }));
    if (authUser && authUser.emailVerified) {
      clearHistoryInCloud(authUser.uid).catch(() => {});
    }
  };

  const handleDeleteHistoryItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      history: prev.history.filter((h) => h.id !== id),
    }));
  };

  const handleClearAllSiteData = () => {
    desktop?.clearBrowsingData().catch(() => {});
    if (authUser && authUser.emailVerified) {
      clearHistoryInCloud(authUser.uid).catch(() => {});
    }
    setState((prev) => ({
      ...prev,
      history: [],
      downloads: [],
      privacyStats: {
        trackingParamsStripped: 0,
        trackersBlocked: 0,
        adsBlocked: 0,
        phishingWarningsShown: 0,
      },
    }));
  };

  const handleResetAllSettings = () => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...DEFAULT_SETTINGS,
        homeWidgets: [...(DEFAULT_SETTINGS.homeWidgets ?? [])],
        newsCategories: [...(DEFAULT_SETTINGS.newsCategories ?? [])],
        newsBlockedSources: [],
        adBlockAllowlist: [],
        installedExtensions: prev.settings.installedExtensions || [],
        permissions: { ...DEFAULT_SETTINGS.permissions },
      },
    }));
  };

  const handleTriggerExportBookmarks = () => {
    const dl = exportBookmarksAsJson(state.bookmarks);
    setState((prev) => addDownloadRecord(prev, dl));
    triggerAnimatedDownloadToast(dl.filename, `${Math.max(1, Math.round(dl.sizeBytes / 1024))} KB`);
  };

  const handleExportFullProfile = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      product: 'Raven Browser',
      settings: state.settings,
      favorites: state.favorites,
      bookmarks: state.bookmarks,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `raven-profil-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setState((prev) =>
      addDownloadRecord(prev, {
        id: `dl-profile-${Date.now()}`,
        filename: a.download,
        url: 'raven://profile-export',
        sizeBytes: blob.size,
        startedAt: Date.now(),
        status: 'completed',
        mimeType: 'application/json',
      })
    );
  };

  const handleImportFullProfile = (rawJson: string): boolean => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<BrowserState>;
      if (!parsed || typeof parsed !== 'object') return false;
      setState((prev) => ({
        ...prev,
        favorites:
          Array.isArray(parsed.favorites) && parsed.favorites.length > 0
            ? parsed.favorites
            : prev.favorites,
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : prev.bookmarks,
        settings: parsed.settings
          ? {
              ...prev.settings,
              ...parsed.settings,
              permissions: {
                ...prev.settings.permissions,
                ...(parsed.settings.permissions || {}),
              },
            }
          : prev.settings,
      }));
      return true;
    } catch {
      return false;
    }
  };

  const handleExportDiagnostics = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      product: 'Raven Browser',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
      storageUsageKb: estimateLocalStorageUsageKb(),
      tabsCount: state.tabs.length,
      pinnedTabsCount: state.tabs.filter((t) => t.pinned).length,
      bookmarksCount: state.bookmarks.length,
      historyCount: state.history.length,
      downloadsCount: state.downloads.length,
      startupBehavior: state.settings.startupBehavior || 'restore-last',
      privacyStats: state.privacyStats,
      settingsFlags: {
        theme: state.settings.theme,
        blockAds: state.settings.blockAds !== false,
        adBlockMode: state.settings.adBlockMode || 'standard',
        blockTrackers: state.settings.blockTrackers,
        httpsOnly: state.settings.httpsOnly !== false,
        memorySaver: Boolean(state.settings.memorySaver),
        blueLightFilter: state.settings.blueLightFilter ?? 0,
        highContrast: Boolean(state.settings.highContrast),
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `raven-diagnostika-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    pushToast({ title: 'Diagnostika exportována', description: a.download, kind: 'success', durationMs: 2500 });
  };

  const handleTriggerDownloadSpec = () => {
    const dl = downloadDesktopArchitectureBlueprint();
    setState((prev) => addDownloadRecord(prev, dl));
    triggerAnimatedDownloadToast(dl.filename, `${Math.max(1, Math.round(dl.sizeBytes / 1024))} KB`);
  };

  const handleTriggerDownloadBuildScript = () => {
    const dl = downloadWindowsBuildScript();
    setState((prev) => addDownloadRecord(prev, dl));
    triggerAnimatedDownloadToast(dl.filename, `${Math.max(1, Math.round(dl.sizeBytes / 1024))} KB`);
  };

  const handleRecordWindowsInstallerDownload = (filename: string, sizeBytes: number) => {
    setState((prev) =>
      addDownloadRecord(prev, {
        id: `dl-win-${Date.now()}`,
        filename,
        url: '/api/windows-installer/download',
        sizeBytes,
        startedAt: Date.now(),
        status: 'completed',
        mimeType: 'application/vnd.microsoft.portable-executable',
      })
    );
    triggerAnimatedDownloadToast(
      filename,
      `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`
    );
  };

  const handleRecordCustomDownload = (filename: string, sizeBytes: number, mimeType: string) => {
    setState((prev) =>
      addDownloadRecord(prev, {
        id: `dl-gen-${Date.now()}`,
        filename,
        url: 'raven://ai',
        sizeBytes,
        startedAt: Date.now(),
        status: 'completed',
        mimeType,
      })
    );
  };

  const handleShowDownloadInFolder = (downloadId: string) => {
    desktop?.showDownloadInFolder(downloadId).catch(() => {});
  };

  const handleClearDownloads = () => {
    setState((prev) => ({ ...prev, downloads: [] }));
  };

  const handleBypassPhishing = (url: string) => {
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((tab) =>
        tab.id === prev.activeTabId
          ? { ...tab, phishingBypassedUrls: [...tab.phishingBypassedUrls, url] }
          : tab
      ),
    }));
  };

  const handleTitleDiscovered = (url: string, title: string) => {
    setState((prev) => updateTabTitle(prev, prev.activeTabId, url, title));
  };

  // Determine active viewport content
  const searchParsed = parseSearchUrl(currentEntry.url);
  const settingsRawSection = parseSettingsSection(currentEntry.url);
  const settingsSection: SettingsSection =
    settingsRawSection && VALID_SETTINGS_SECTIONS.has(settingsRawSection as SettingsSection)
      ? (settingsRawSection as SettingsSection)
      : 'appearance';

  const isExternalWebUrl = !isInternalRavenUrl(currentEntry.url);
  const isPhishingBlocked =
    security.level === 'phishing' && !activeTab.phishingBypassedUrls.includes(currentEntry.url);
  const shouldUseNativeChromiumView = Boolean(desktop && isExternalWebUrl && !isPhishingBlocked);

  // Ensure native Chromium view is hidden whenever internal Raven screens are shown
  useEffect(() => {
    if (!desktop) return;
    if (!shouldUseNativeChromiumView) {
      desktop.hideWebTab().catch(() => {});
    }
  }, [desktop, shouldUseNativeChromiumView]);

  const isDarkTheme = state.settings.theme === 'dark';
  const zoomScale = (state.settings.zoomLevel || 100) / 100;
  const matchingTabs = state.tabs.filter((t) => {
    const entry = getCurrentEntry(t);
    const q = tabSearchQuery.trim().toLowerCase();
    return !q || entry.title.toLowerCase().includes(q) || entry.url.toLowerCase().includes(q);
  });

  const viewAnimKey = searchParsed
    ? `search:${searchParsed.query}:${searchParsed.category}`
    : settingsRawSection !== null
      ? `settings:${settingsSection}`
      : isExternalWebUrl
        ? `web:${activeTab.id}`
        : currentEntry.url;

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-white dark:bg-[#202124]">
      {!authChecking && !authUser && !onboardingDismissed && (
        <FirstRunOnboarding
          onSignIn={handleGoogleSignIn}
          onSkip={markOnboardingDone}
          authError={authError}
        />
      )}
      {/* Main Full-Width Chrome Window: Tab Strip + Toolbar + Viewport + Optional Right Side Panel */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {mapsQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}
        <div
          className={
            state.settings.focusDimInactive
              ? 'opacity-55 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200'
              : undefined
          }
        >
        <BrowserChrome
          tabs={state.tabs}
          activeTab={activeTab}
          security={security}
          isCurrentBookmarked={isCurrentBookmarked}
          bookmarks={state.bookmarks}
          history={state.history}
          downloads={state.downloads}
          settings={state.settings}
          privacyStats={state.privacyStats}
          authUser={authUser}
          hasGmailToken={hasGmailToken}
          isSigningIn={isSigningIn}
          authError={authError}
          onSignInWithGoogle={handleGoogleSignIn}
          onSignOutGoogle={handleGoogleSignOut}
          onSelectTab={handleSelectTab}
          onCloseTab={handleCloseTab}
          onNewTab={handleNewTab}
          onGoBack={handleGoBack}
          onGoForward={handleGoForward}
          onReload={handleReload}
          onGoHome={handleGoHome}
          onNavigate={handleNavigate}
          onToggleBookmark={handleToggleBookmark}
          onDeleteBookmark={handleDeleteBookmark}
          onUpdateSettings={handleUpdateSettings}
          onClearHistory={handleClearHistory}
          onTriggerExportBookmarks={handleTriggerExportBookmarks}
          onTriggerDownloadSpec={handleTriggerDownloadSpec}
          onRecordWindowsInstallerDownload={handleRecordWindowsInstallerDownload}
          onClearDownloads={handleClearDownloads}
          onShowDownloadInFolder={handleShowDownloadInFolder}
          onPopoverOpenChange={setChromeOverlayOpen}
          canReopenClosedTab={closedTabs.length > 0}
          onReopenClosedTab={handleReopenClosedTab}
          onTogglePinTab={(tabId) => setState((prev) => togglePinTabInState(prev, tabId))}
          onToggleMuteTab={(tabId) => setState((prev) => toggleMuteTabInState(prev, tabId))}
          onDuplicateTab={(tabId) => setState((prev) => duplicateTabInState(prev, tabId))}
          onCloseOtherTabs={(tabId) => {
            const closableCount = state.tabs.filter((t) => t.id !== tabId && !t.pinned).length;
            if (state.settings.confirmCloseMultipleTabs && closableCount >= 2) {
              setPendingCloseOthersTabId(tabId);
            } else {
              setState((prev) => closeOtherTabsInState(prev, tabId));
            }
          }}
          onToggleFindBar={() => setFindBarOpen((v) => !v)}
          onToggleTabSearch={() => {
            setTabSearchOpen((v) => !v);
            setTabSearchQuery('');
          }}
          onToggleReadingList={() => handleToggleReadingList()}
          onChangeZoom={handleChangeZoom}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleSidePanel={() => setSidePanelOpen((v) => !v)}
          onToggleTheme={() => handleUpdateSettings({ theme: isDarkTheme ? 'light' : 'dark' })}
          onOpenCommandPalette={() => {
            setCommandPaletteTab('actions');
            setCommandPaletteOpen(true);
          }}
          isDark={isDarkTheme}
        />
        </div>

        {/* Find-in-Page Bar (Ctrl+F) */}
        {findBarOpen && (
          <div className="shrink-0 flex items-center justify-end gap-2 px-4 py-2 bg-white dark:bg-[#292A2D] border-b border-[#DADCE0] dark:border-[#3C4043] text-xs z-30">
            <input
              type="text"
              value={findQuery}
              onChange={(e) => setFindQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') runFindInPage(e.shiftKey ? 'prev' : 'next');
              }}
              placeholder="Najít na stránce…"
              autoFocus
              className="w-56 h-7 px-2.5 rounded-md bg-[#F1F3F4] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-[#202124] dark:text-[#E8EAED] focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
            />
            <button
              type="button"
              onClick={() => runFindInPage('prev')}
              className="px-2 h-7 rounded-md bg-[#F1F3F4] dark:bg-[#2D3036] hover:bg-[#E4E7EC] dark:hover:bg-[#3C4043] cursor-pointer"
            >
              ↑
            </button>
            <button
              type="button"
              onClick={() => runFindInPage('next')}
              className="px-2 h-7 rounded-md bg-[#F1F3F4] dark:bg-[#2D3036] hover:bg-[#E4E7EC] dark:hover:bg-[#3C4043] cursor-pointer"
            >
              ↓
            </button>
            <button
              type="button"
              onClick={() => setFindBarOpen(false)}
              className="px-2 h-7 rounded-md hover:bg-[#F1F3F4] dark:hover:bg-[#2D3036] text-[#5F6368] dark:text-[#9AA0A6] cursor-pointer"
            >
              Zavřít
            </button>
          </div>
        )}

        {state.settings.showReadingProgressBar !== false && (
          <div
            aria-hidden="true"
            className="h-[2px] w-full shrink-0 bg-gradient-to-r from-[#1A73E8] via-sky-400 to-indigo-500 opacity-70"
          />
        )}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          <motion.div
            key={viewAnimKey}
            initial={{ opacity: 0.92 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
            className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden"
            style={{
              ...(zoomScale !== 1 ? { zoom: zoomScale } : {}),
              ...(state.settings.highContrast ? { filter: 'contrast(1.16) saturate(1.06)' } : {}),
            }}
          >
            {currentEntry.url === RAVEN_HOME_URL ? (
              <HomeView
                isAnonymous={activeTab.isAnonymous}
                favorites={state.favorites}
                bookmarks={state.bookmarks}
                readingList={state.readingList || []}
                history={state.history}
                downloads={state.downloads}
                privacyStats={state.privacyStats}
                settings={state.settings}
                onNavigate={handleNavigate}
                onOpenInNewTab={handleOpenInNewTab}
                onAddFavorite={handleAddFavorite}
                onRemoveFavorite={handleRemoveFavorite}
                onUpdateSettings={handleUpdateSettings}
              />
            ) : searchParsed ? (
              <SearchView
                query={searchParsed.query}
                category={searchParsed.category}
                reloadNonce={activeTab.reloadNonce}
                isAnonymous={activeTab.isAnonymous}
                bookmarks={state.bookmarks}
                history={state.history}
                settings={state.settings}
                onNavigate={handleNavigate}
                onOpenInNewTab={handleOpenInNewTab}
                onUpdateSettings={handleUpdateSettings}
              />
            ) : currentEntry.url.startsWith(RAVEN_NEWS_URL) ? (
              <RavenNewsApp
                settings={state.settings}
                onNavigate={handleNavigate}
                onOpenInNewTab={handleOpenInNewTab}
              />
            ) : currentEntry.url.startsWith(RAVEN_MAIL_URL) ? (
              <RavenMailApp
                authChecking={authChecking}
                user={authUser}
                hasGmailToken={hasGmailToken}
                isSigningIn={isSigningIn}
                authError={authError}
                onSignIn={handleGoogleSignIn}
                onConnectGmail={handleConnectGmail}
                onSignOut={handleGoogleSignOut}
              />
            ) : currentEntry.url.startsWith(RAVEN_WEATHER_URL) ? (
              <div className="flex-1 min-h-0 overflow-y-auto">
                <RavenWeatherApp
                  currentLocation={state.settings.weatherLocation}
                  onUpdateLocation={(loc) => handleUpdateSettings({ weatherLocation: loc })}
                  onGoHome={() => handleNavigate(RAVEN_HOME_URL)}
                />
              </div>
            ) : currentEntry.url.startsWith(RAVEN_AI_URL) ? (
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                <RavenAiApp
                  initialQuery={(() => {
                    const qIdx = currentEntry.url.indexOf('?');
                    if (qIdx === -1) return undefined;
                    return new URLSearchParams(currentEntry.url.slice(qIdx + 1)).get('q') || undefined;
                  })()}
                  currentPageUrl={currentEntry.url}
                  onRecordDownload={handleRecordCustomDownload}
                  onGoHome={() => handleNavigate(RAVEN_HOME_URL)}
                />
              </div>
            ) : currentEntry.url.startsWith(RAVEN_CALENDAR_URL) ? (
              <div className="flex-1 min-h-0 overflow-y-auto">
                <RavenCalendarApp authUser={authUser} />
              </div>
            ) : currentEntry.url.startsWith(RAVEN_DRIVE_URL) ? (
              <div className="flex-1 min-h-0 overflow-y-auto">
                <RavenDriveApp authUser={authUser} />
              </div>
            ) : currentEntry.url.startsWith(RAVEN_TRANSLATE_URL) ? (
              <div className="flex-1 min-h-0 overflow-y-auto">
                <RavenTranslateApp />
              </div>
            ) : currentEntry.url.startsWith(RAVEN_NOTES_URL) ? (
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                <RavenNotesApp onRecordDownload={handleRecordCustomDownload} />
              </div>
            ) : currentEntry.url.startsWith(RAVEN_FOCUS_URL) ? (
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                <RavenFocusApp />
              </div>
            ) : currentEntry.url.startsWith(RAVEN_BOARD_URL) ? (
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                <RavenBoardApp onRecordDownload={handleRecordCustomDownload} />
              </div>
            ) : currentEntry.url.startsWith(RAVEN_MAPS_URL) ? (
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                <RavenMapsApp />
              </div>
            ) : currentEntry.url.startsWith(RAVEN_CALC_URL) ? (
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                <RavenCalcApp />
              </div>
            ) : currentEntry.url.startsWith(RAVEN_CLOCK_URL) ? (
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                <RavenClockApp />
              </div>
            ) : settingsRawSection !== null ? (
              <SettingsView
                activeSection={settingsSection}
                settings={state.settings}
                tabs={state.tabs}
                bookmarks={state.bookmarks}
                history={state.history}
                downloads={state.downloads}
                privacyStats={state.privacyStats}
                authUser={authUser}
                hasGmailToken={hasGmailToken}
                isSigningIn={isSigningIn}
                authError={authError}
                onSignInWithGoogle={handleGoogleSignIn}
                onSignOutGoogle={handleGoogleSignOut}
                onSelectSection={(sec) => handleNavigate(`${RAVEN_SETTINGS_URL}?section=${sec}`)}
                onUpdateSettings={handleUpdateSettings}
                onUpdatePermission={handleUpdatePermission}
                onNavigate={handleNavigate}
                onAddBookmark={handleAddBookmark}
                onDeleteBookmark={handleDeleteBookmark}
                onDeleteHistoryItem={handleDeleteHistoryItem}
                onClearHistory={handleClearHistory}
                onClearAllSiteData={handleClearAllSiteData}
                onResetDefaultFavorites={handleResetDefaultFavorites}
                onTriggerExportBookmarks={handleTriggerExportBookmarks}
                onTriggerDownloadSpec={handleTriggerDownloadSpec}
                onTriggerDownloadBuildScript={handleTriggerDownloadBuildScript}
                onRecordWindowsInstallerDownload={handleRecordWindowsInstallerDownload}
                onClearDownloads={handleClearDownloads}
                onShowDownloadInFolder={handleShowDownloadInFolder}
                onExportFullProfile={handleExportFullProfile}
                onImportFullProfile={handleImportFullProfile}
                onResetAllSettings={handleResetAllSettings}
                onTriggerPanicShield={() => setPanicShieldOpen(true)}
                onExportDiagnostics={handleExportDiagnostics}
              />
            ) : shouldUseNativeChromiumView ? (
              <NativeWebViewport
                tabId={activeTab.id}
                url={currentEntry.url}
                isAnonymous={activeTab.isAnonymous}
                suspendedByOverlay={chromeOverlayOpen || sidePanelOpen || tabSearchOpen}
              />
            ) : (
              <WebPageView
                url={currentEntry.url}
                reloadNonce={activeTab.reloadNonce}
                security={security}
                phishingBypassed={activeTab.phishingBypassedUrls.includes(currentEntry.url)}
                onBypassPhishing={handleBypassPhishing}
                onGoBackOrHome={() => {
                  if (canGoBack(activeTab)) {
                    handleGoBack();
                  } else {
                    handleNavigate(RAVEN_HOME_URL);
                  }
                }}
                onTitleDiscovered={handleTitleDiscovered}
                onNavigate={handleNavigate}
                onOpenInNewTab={handleOpenInNewTab}
                blockAds={state.settings.blockAds !== false && state.settings.adBlockMode !== 'off'}
              />
            )}
          </motion.div>

          <SidePanel
            open={sidePanelOpen}
            activeTab={sidePanelTab}
            bookmarks={state.bookmarks}
            readingList={state.readingList || []}
            history={state.history}
            currentUrl={currentEntry.url}
            currentTitle={currentEntry.title}
            onChangeTab={setSidePanelTab}
            onClose={() => setSidePanelOpen(false)}
            onNavigate={handleNavigate}
            onToggleReadingList={(url, title) => handleToggleReadingList(url, title)}
            onDeleteBookmark={handleDeleteBookmark}
          />
        </div>
      </div>

      {/* Command Palette & Keyboard Shortcuts Cheat Sheet (Ctrl+K / F1) */}
      <CommandPalette
        open={commandPaletteOpen}
        initialTab={commandPaletteTab}
        tabs={state.tabs}
        bookmarks={state.bookmarks}
        history={state.history}
        isDark={isDarkTheme}
        canReopenClosedTab={closedTabs.length > 0}
        onClose={() => setCommandPaletteOpen(false)}
        onNavigate={handleNavigate}
        onSelectTab={handleSelectTab}
        onNewTab={(isAnon) => handleNewTab(Boolean(isAnon))}
        onReopenClosedTab={handleReopenClosedTab}
        onToggleTheme={() => handleUpdateSettings({ theme: isDarkTheme ? 'light' : 'dark' })}
        onToggleSidePanel={() => setSidePanelOpen((v) => !v)}
        onToggleBookmarksBar={() =>
          handleUpdateSettings({ showBookmarksBar: !state.settings.showBookmarksBar })
        }
        onToggleFindBar={() => setFindBarOpen((v) => !v)}
        onClearHistory={handleClearHistory}
        onSaveTabSession={() => {
          const items = state.tabs
            .filter((t) => !t.isAnonymous)
            .map((t) => {
              const e = getCurrentEntry(t);
              return { title: e.title || e.url, url: e.url };
            });
          const label = `Relace ${new Date().toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })} (${items.length})`;
          const session = createTabSession(label, items);
          const next = [session, ...loadTabSessions()].slice(0, 20);
          saveTabSessions(next);
          pushToast({
            title: `Uložena relace: ${items.length} panelů`,
            description: 'Kdykoliv ji obnovíte v Příkazovém panelu (Ctrl+K).',
            kind: 'success',
            durationMs: 3200,
          });
        }}
        onRestoreTabSession={(session: TabSession) => {
          setState((prev) => {
            let next = prev;
            for (const item of session.tabs) {
              next = openNewTabInState(next, item.url, { isAnonymous: false });
            }
            return next;
          });
          pushToast({
            title: `Obnovena relace „${session.name}“`,
            kind: 'info',
            durationMs: 2600,
          });
        }}
      />

      {/* Tab Search Overlay (Ctrl+Shift+A) */}
      {tabSearchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-slate-950/60 backdrop-blur-xs p-4"
          onClick={() => setTabSearchOpen(false)}
        >
          <div
            role="dialog"
            aria-label="Hledat v otevřených panelech"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] p-2.5 bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] rounded-xl shadow-xl text-[#202124] dark:text-[#E8EAED]"
          >
            <input
              type="text"
              value={tabSearchQuery}
              onChange={(e) => setTabSearchQuery(e.target.value)}
              placeholder="Hledat otevřený panel…"
              autoFocus
              className="w-full h-9 px-3 rounded-lg bg-[#F1F3F4] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-sm focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
            />
            <ul className="mt-2 max-h-[300px] overflow-y-auto space-y-0.5">
              {matchingTabs.map((t) => {
                const entry = getCurrentEntry(t);
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectTab(t.id);
                        setTabSearchOpen(false);
                      }}
                      className={`w-full px-3 py-2 rounded-lg text-left text-xs flex items-center justify-between gap-2 cursor-pointer ${
                        t.id === activeTab.id
                          ? 'bg-[#1A73E8]/10 dark:bg-[#3B82F6]/18 text-[#1A73E8] dark:text-[#8AB4F8]'
                          : 'hover:bg-[#F1F3F4] dark:hover:bg-[#2D3036]'
                      }`}
                    >
                      <span className="font-medium truncate">{entry.title}</span>
                      <span className="text-[11px] text-[#5F6368] truncate max-w-[45%]">
                        {entry.url}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
      {/* Confirm Close Other Tabs Modal */}
      {pendingCloseOthersTabId && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
          onClick={() => setPendingCloseOthersTabId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Potvrzení zavření panelů"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] p-5 shadow-2xl text-[#202124] dark:text-[#E8EAED]"
          >
            <h3 className="text-base font-semibold">Zavřít ostatní panely?</h3>
            <p className="mt-1.5 text-xs text-[#5F6368] dark:text-[#9AA0A6]">
              Chystáte se zavřít více neřazených panelů najednou. Připnuté panely zůstanou otevřené.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingCloseOthersTabId(null)}
                className="h-8 px-3.5 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] text-xs font-medium cursor-pointer"
              >
                Zrušit
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = pendingCloseOthersTabId;
                  setPendingCloseOthersTabId(null);
                  setState((prev) => closeOtherTabsInState(prev, id));
                }}
                className="h-8 px-3.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                Zavřít ostatní
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Blue Light Night Filter Overlay */}
      {getBlueLightOverlayOpacity(state.settings.blueLightFilter) > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[9990] mix-blend-multiply transition-opacity duration-200"
          style={{
            backgroundColor: `rgba(255, 168, 56, ${getBlueLightOverlayOpacity(state.settings.blueLightFilter)})`,
          }}
        />
      )}

      {/* Panic Shield Privacy Lock Overlay (Alt+Shift+H) */}
      {panicShieldOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Štít soukromí Raven"
          className="fixed inset-0 z-[9995] flex flex-col items-center justify-center bg-[#181A1F] text-[#E8EAED] p-6"
        >
          <div className="max-w-sm text-center space-y-4">
            <div className="text-xl font-semibold tracking-tight">Raven — Soukromý zámek</div>
            <p className="text-xs text-[#9AA0A6] leading-relaxed">
              Obrazovka je dočasně skrytá. Všechny vaše panely, záložky i rozpracovaná práce zůstaly zachovány.
            </p>
            <button
              type="button"
              onClick={() => setPanicShieldOpen(false)}
              className="h-10 px-5 rounded-full bg-[#1A73E8] hover:bg-[#1765CC] text-white text-xs font-semibold cursor-pointer"
            >
              Odemknout prohlížeč (nebo Alt + Shift + H)
            </button>
          </div>
        </div>
      )}

      <ToastStack />
    </div>
  );
}
