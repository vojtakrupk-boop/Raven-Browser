import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CalendarDays,
  Check,
  CloudSun,
  Command,
  Compass,
  Copy,
  Download,
  EyeOff,
  FileDown,
  FolderOpen,
  Globe,
  HardDrive,
  History,
  Languages,
  LayoutGrid,
  Lock,
  LogOut,
  Mail,
  Maximize2,
  Mic,
  MicOff,
  Minus,
  Monitor,
  Moon,
  MoreVertical,
  Newspaper,
  PanelRight,
  Pin,
  Plus,
  Printer,
  RotateCcw,
  RotateCw,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  Star,
  Sun,
  Trash2,
  User as UserIcon,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getDesktopBridge } from '../core/desktopBridge';
import { downloadWindowsInstallerAsset } from '../core/exportHelpers';
import { usePWAInstall, useWindowsInstallerInfo } from '../hooks/usePWAInstall';
import type {
  Bookmark as BookmarkType,
  BrowserSettings,
  BrowserTab,
  DownloadItem,
  HistoryRecord,
  PrivacyStats,
  SecurityAssessment,
} from '../core/types';
import { canGoBack, canGoForward, getCurrentEntry } from '../core/browserStore';
import {
  buildGoogleDisplayUrl,
  formatDomain,
  isInternalRavenUrl,
  parseSearchUrl,
  RAVEN_ACCOUNT_URL,
  RAVEN_AI_URL,
  RAVEN_BOOKMARKS_URL,
  RAVEN_CALENDAR_URL,
  RAVEN_DOWNLOADS_URL,
  RAVEN_DRIVE_URL,
  RAVEN_HISTORY_URL,
  RAVEN_HOME_URL,
  RAVEN_MAIL_URL,
  RAVEN_NEWS_URL,
  RAVEN_PRIVACY_URL,
  RAVEN_SETTINGS_URL,
  RAVEN_TRANSLATE_URL,
  RAVEN_WEATHER_URL,
  resolveOmniboxInput,
  stripTrackingParams,
} from '../core/urlUtils';
import { useVoiceSearch } from '../hooks/useVoiceSearch';
import { RavenAppIcon, type RavenAppIconId } from './AppIcons';
import { GoogleSignInButton } from './GoogleSignInButton';
import { RavenLogo } from './RavenLogo';

interface BrowserChromeProps {
  tabs: BrowserTab[];
  activeTab: BrowserTab;
  security: SecurityAssessment;
  isCurrentBookmarked: boolean;
  bookmarks: BookmarkType[];
  history: HistoryRecord[];
  downloads: DownloadItem[];
  settings: BrowserSettings;
  privacyStats: PrivacyStats;
  authUser?: User | null;
  hasGmailToken?: boolean;
  isSigningIn?: boolean;
  authError?: string | null;
  onSignInWithGoogle?: () => Promise<string | null>;
  onSignOutGoogle?: () => Promise<void>;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onNewTab: (isAnonymous?: boolean) => void;
  onGoBack: () => void;
  onGoForward: () => void;
  onReload: () => void;
  onGoHome: () => void;
  onNavigate: (url: string, title?: string) => void;
  onToggleBookmark: () => void;
  onDeleteBookmark: (id: string) => void;
  onUpdateSettings: (patch: Partial<BrowserSettings>) => void;
  onClearHistory: () => void;
  onTriggerExportBookmarks: () => void;
  onTriggerDownloadSpec: () => void;
  onRecordWindowsInstallerDownload?: (filename: string, sizeBytes: number) => void;
  onClearDownloads: () => void;
  onShowDownloadInFolder?: (downloadId: string) => void;
  onPopoverOpenChange?: (open: boolean) => void;
  canReopenClosedTab?: boolean;
  onReopenClosedTab?: () => void;
  onTogglePinTab?: (tabId: string) => void;
  onToggleMuteTab?: (tabId: string) => void;
  onDuplicateTab?: (tabId: string) => void;
  onCloseOtherTabs?: (tabId: string) => void;
  onToggleFindBar?: () => void;
  onToggleTabSearch?: () => void;
  onToggleReadingList?: () => void;
  onChangeZoom?: (delta: number | 'reset') => void;
  onToggleFullscreen?: () => void;
  onToggleSidePanel?: () => void;
  onToggleTheme?: () => void;
  onOpenCommandPalette?: () => void;
  isDark?: boolean;
}

type ActivePopover = 'none' | 'security' | 'shield' | 'bookmarks' | 'downloads' | 'apps' | 'profile' | 'menu';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function GoogleTabIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.02c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.12A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27A7.22 7.22 0 0 1 4.9 12c0-.79.14-1.56.38-2.27V6.61H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l3.99-3.12Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l3.99 3.12c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function getOmniboxDisplayValue(url: string): string {
  if (url === RAVEN_HOME_URL) return '';
  const search = parseSearchUrl(url);
  if (search && search.query) {
    return buildGoogleDisplayUrl(search.query, search.category);
  }
  return url;
}

export function BrowserChrome({
  tabs,
  activeTab,
  security,
  isCurrentBookmarked,
  bookmarks,
  history,
  downloads,
  settings,
  privacyStats,
  authUser = null,
  hasGmailToken = false,
  isSigningIn = false,
  authError = null,
  onSignInWithGoogle,
  onSignOutGoogle,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onGoBack,
  onGoForward,
  onReload,
  onGoHome,
  onNavigate,
  onToggleBookmark,
  onDeleteBookmark,
  onUpdateSettings,
  onClearHistory,
  onTriggerExportBookmarks,
  onTriggerDownloadSpec,
  onRecordWindowsInstallerDownload,
  onClearDownloads,
  onShowDownloadInFolder,
  onPopoverOpenChange,
  canReopenClosedTab,
  onReopenClosedTab,
  onTogglePinTab,
  onToggleMuteTab,
  onDuplicateTab,
  onCloseOtherTabs,
  onToggleFindBar,
  onToggleTabSearch,
  onToggleReadingList,
  onChangeZoom,
  onToggleFullscreen,
  onToggleSidePanel,
  onToggleTheme,
  onOpenCommandPalette,
  isDark = false,
}: BrowserChromeProps) {
  const currentEntry = getCurrentEntry(activeTab);
  const desktop = getDesktopBridge();
  const { isInstalled } = usePWAInstall();
  const winInstaller = useWindowsInstallerInfo();
  const [addressValue, setAddressValue] = useState(() => getOmniboxDisplayValue(currentEntry.url));
  const [addressFocused, setAddressFocused] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [popover, setPopover] = useState<ActivePopover>('none');
  const [isMaximized, setIsMaximized] = useState(false);
  const [downloadingType, setDownloadingType] = useState<'exe' | 'zip' | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [tabContext, setTabContext] = useState<{ tabId: string; x: number; y: number } | null>(null);
  const [copiedCleanUrl, setCopiedCleanUrl] = useState(false);

  const handleDownloadInstaller = async (type: 'exe' | 'zip', fallbackFilename: string) => {
    if (downloadingType) return;
    setDownloadingType(type);
    setDownloadError(null);
    try {
      const result = await downloadWindowsInstallerAsset(type, fallbackFilename);
      onRecordWindowsInstallerDownload?.(result.filename, result.sizeBytes);
      setPopover('none');
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'Stažení instalačního balíčku se nezdařilo.'
      );
    } finally {
      setDownloadingType(null);
    }
  };

  useEffect(() => {
    onPopoverOpenChange?.(popover !== 'none');
  }, [popover, onPopoverOpenChange]);

  useEffect(() => {
    if (!desktop) return;
    desktop.isWindowMaximized().then(setIsMaximized).catch(() => {});
    return desktop.onWindowMaximized(setIsMaximized);
  }, [desktop]);

  const chromeRef = useRef<HTMLElement>(null);
  const omniboxRef = useRef<HTMLInputElement>(null);

  const omniboxVoice = useVoiceSearch({
    lang: settings.voiceLang || 'cs-CZ',
    onTranscript: (transcript, isFinal) => {
      setAddressValue(transcript);
      if (isFinal) {
        const resolved = resolveOmniboxInput(transcript, settings.searchEngine);
        if ('url' in resolved) {
          setAddressFocused(false);
          onNavigate(resolved.url);
        }
      }
    },
  });

  useEffect(() => {
    if (!addressFocused) {
      setAddressValue(getOmniboxDisplayValue(currentEntry.url));
      setAddressError(null);
    }
  }, [currentEntry.url, activeTab.id, addressFocused]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (chromeRef.current && !chromeRef.current.contains(e.target as Node)) {
        setPopover('none');
      }
      setTabContext(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPopover('none');
        setTabContext(null);
        setAddressFocused(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        omniboxRef.current?.focus();
        omniboxRef.current?.select();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const isAnon = activeTab.isAnonymous;
  const searchParsed = parseSearchUrl(currentEntry.url);
  const isHome = currentEntry.url === RAVEN_HOME_URL;
  const canBookmarkCurrent =
    !isInternalRavenUrl(currentEntry.url) || currentEntry.url.startsWith('raven://search');

  const omniboxMatches =
    addressFocused && addressValue.trim().length >= 2
      ? [
          ...bookmarks
            .filter(
              (b) =>
                b.title.toLowerCase().includes(addressValue.trim().toLowerCase()) ||
                b.url.toLowerCase().includes(addressValue.trim().toLowerCase())
            )
            .slice(0, 3)
            .map((b) => ({ kind: 'bookmark' as const, title: b.title, url: b.url })),
          ...history
            .filter(
              (h) =>
                h.title.toLowerCase().includes(addressValue.trim().toLowerCase()) ||
                h.url.toLowerCase().includes(addressValue.trim().toLowerCase())
            )
            .slice(0, 3)
            .map((h) => ({ kind: 'history' as const, title: h.title, url: h.url })),
        ]
      : [];

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const resolved = resolveOmniboxInput(addressValue, settings.searchEngine);
    if ('error' in resolved) {
      setAddressError(resolved.error);
      return;
    }
    setAddressError(null);
    setAddressFocused(false);
    omniboxRef.current?.blur();
    onNavigate(resolved.url);
  };

  const togglePopover = (next: ActivePopover) => {
    setPopover((prev) => (prev === next ? 'none' : next));
  };

  return (
    <header
      ref={chromeRef}
      className={`shrink-0 select-none relative z-40 transition-colors duration-150 ${
        isAnon
          ? 'bg-[#171717] border-b border-[#33363B] text-[#E8EAED]'
          : 'bg-[#DEE1E6] dark:bg-[#1D1E22] border-b border-[#DADCE0] dark:border-[#3C4043] text-[#202124] dark:text-[#E8EAED]'
      }`}
    >
      {/* Row 1: Native Chromium-style Connected Tab Strip */}
      <div className="flex items-end gap-0.5 px-2 pt-1.5 overflow-x-auto no-scrollbar app-drag">
        <div role="tablist" aria-label="Otevřené panely" className="flex items-end min-w-0 flex-1">
          {tabs.map((tab, tabIdx) => {
            const entry = getCurrentEntry(tab);
            const active = tab.id === activeTab.id;
            const nextTab = tabs[tabIdx + 1];
            const showRightDivider = !active && nextTab && nextTab.id !== activeTab.id;
            const tabSearch = parseSearchUrl(entry.url);
            return (
              <div
                key={tab.id}
                role="tab"
                aria-selected={active}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setTabContext({ tabId: tab.id, x: Math.min(e.clientX, window.innerWidth - 210), y: e.clientY + 6 });
                }}
                className={`app-no-drag group relative flex items-center gap-2 ${
                  tab.pinned ? 'w-[42px] justify-center px-1.5' : 'min-w-[128px] max-w-[240px] flex-1 sm:flex-initial sm:w-[228px] px-3'
                } h-[34px] rounded-t-[10px] text-[12px] font-medium transition-colors ${
                  active
                    ? isAnon
                      ? 'bg-[#28292C] text-white z-10 -mb-px pb-px'
                      : 'bg-white dark:bg-[#292A2D] text-[#202124] dark:text-[#E8EAED] z-10 -mb-px pb-px'
                    : isAnon
                      ? 'text-[#9AA0A6] hover:bg-white/[0.06] hover:text-white'
                      : 'text-[#444746] dark:text-[#9AA0A6] hover:bg-[#CFD3D9]/70 dark:hover:bg-white/[0.07] hover:text-[#202124] dark:hover:text-[#E8EAED]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className="flex items-center gap-2 min-w-0 flex-1 text-left focus-visible:outline-none cursor-pointer"
                >
                  {tab.isAnonymous ? (
                    <EyeOff className="w-3.5 h-3.5 shrink-0 text-[#9AA0A6]" aria-hidden="true" />
                  ) : tabSearch ? (
                    <GoogleTabIcon />
                  ) : entry.url.startsWith(RAVEN_WEATHER_URL) ? (
                    <RavenAppIcon id="weather" className="w-3.5 h-3.5 shrink-0" />
                  ) : entry.url.startsWith(RAVEN_AI_URL) ? (
                    <RavenAppIcon id="ai" className="w-3.5 h-3.5 shrink-0" />
                  ) : entry.url.startsWith(RAVEN_CALENDAR_URL) ? (
                    <RavenAppIcon id="calendar" className="w-3.5 h-3.5 shrink-0" />
                  ) : entry.url.startsWith(RAVEN_DRIVE_URL) ? (
                    <RavenAppIcon id="drive" className="w-3.5 h-3.5 shrink-0" />
                  ) : entry.url.startsWith(RAVEN_TRANSLATE_URL) ? (
                    <RavenAppIcon id="translate" className="w-3.5 h-3.5 shrink-0" />
                  ) : entry.url.startsWith(RAVEN_NEWS_URL) ? (
                    <RavenAppIcon id="news" className="w-3.5 h-3.5 shrink-0" />
                  ) : entry.url.startsWith(RAVEN_MAIL_URL) ? (
                    <RavenAppIcon id="mail" className="w-3.5 h-3.5 shrink-0" />
                  ) : entry.url.startsWith('raven://notes') ? (
                    <RavenAppIcon id="notes" className="w-3.5 h-3.5 shrink-0" />
                  ) : entry.url.startsWith('raven://focus') ? (
                    <RavenAppIcon id="focus" className="w-3.5 h-3.5 shrink-0" />
                  ) : entry.url.startsWith('raven://board') ? (
                    <RavenAppIcon id="board" className="w-3.5 h-3.5 shrink-0" />
                  ) : entry.url.startsWith('raven://maps') ? (
                    <RavenAppIcon id="maps" className="w-3.5 h-3.5 shrink-0" />
                  ) : entry.url.startsWith('raven://calc') ? (
                    <RavenAppIcon id="calc" className="w-3.5 h-3.5 shrink-0" />
                  ) : entry.url.startsWith('raven://clock') ? (
                    <RavenAppIcon id="clock" className="w-3.5 h-3.5 shrink-0" />
                  ) : entry.url.includes('section=extensions') ? (
                    <RavenAppIcon id="extensions" className="w-3.5 h-3.5 shrink-0" />
                  ) : entry.url.startsWith('raven://settings') ? (
                    <RavenAppIcon id="settings" className="w-3.5 h-3.5 shrink-0" />
                  ) : entry.url === RAVEN_HOME_URL ? (
                    <RavenLogo className="w-3.5 h-3.5 shrink-0 text-[#202124] dark:text-[#E8EAED]" />
                  ) : (
                    <Globe className="w-3.5 h-3.5 shrink-0 text-[#5F6368] dark:text-[#9AA0A6]" aria-hidden="true" />
                  )}
                  {!tab.pinned && <span className="truncate">{entry.title}</span>}
                  {tab.muted && !tab.pinned && <VolumeX className="w-3 h-3 shrink-0 text-[#80868B]" />}
                </button>
                {!tab.pinned && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseTab(tab.id);
                    }}
                    aria-label={`Zavřít panel ${entry.title}`}
                    className={`p-0.5 rounded-full transition-colors cursor-pointer shrink-0 ${
                      active
                        ? 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-white hover:bg-black/[0.08] dark:hover:bg-white/[0.12]'
                        : 'text-[#5F6368] dark:text-[#9AA0A6] opacity-70 group-hover:opacity-100 hover:bg-black/[0.08] dark:hover:bg-white/[0.12]'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                {showRightDivider && (
                  <span
                    aria-hidden="true"
                    className="w-px h-4 bg-[#B8BDC7] dark:bg-[#3C4043] absolute right-0 top-1/2 -translate-y-1/2 group-hover:opacity-0"
                  />
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => onNewTab(false)}
            aria-label="Nový panel"
            title="Nový panel (Ctrl+T)"
            className={`app-no-drag mb-1 ml-1 w-7 h-7 inline-flex items-center justify-center rounded-full transition-colors shrink-0 cursor-pointer ${
              isAnon
                ? 'text-[#9AA0A6] hover:text-white hover:bg-white/10'
                : 'text-[#4B515C] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-white hover:bg-black/[0.07] dark:hover:bg-white/[0.09]'
            }`}
          >
            <Plus className="w-4 h-4" />
          </button>
          {settings.showTabCountBadge && (
            <span
              title={`Otevřeno panelů: ${tabs.length}`}
              className={`app-no-drag mb-1 ml-0.5 px-1.5 h-5 min-w-[20px] inline-flex items-center justify-center rounded-md text-[10.5px] font-bold font-mono-tabular shrink-0 ${
                isAnon
                  ? 'bg-white/10 text-[#E8EAED]'
                  : 'bg-black/[0.07] dark:bg-white/[0.1] text-[#3C4043] dark:text-[#E8EAED]'
              }`}
            >
              {tabs.length}
            </span>
          )}
        </div>

        {/* Right of Tab Strip: Incognito indicator + Native Electron window controls */}
        <div className="flex items-center gap-1 pb-1 pr-0.5 shrink-0 app-no-drag">
          {isAnon && (
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white/10 text-[11px] font-medium text-[#E8EAED] whitespace-nowrap">
              <EyeOff className="w-3 h-3" aria-hidden="true" />
              Anonymní
            </span>
          )}

          {desktop && (
            <div className="flex items-center gap-0.5 ml-1">
              <button
                type="button"
                onClick={() => desktop.minimizeWindow()}
                aria-label="Minimalizovat okno"
                className="w-8 h-7 inline-flex items-center justify-center rounded-md text-[#3C4043] dark:text-[#BDC1C6] hover:bg-black/[0.07] dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => desktop.toggleMaximizeWindow()}
                aria-label={isMaximized ? 'Obnovit velikost okna' : 'Maximalizovat okno'}
                className="w-8 h-7 inline-flex items-center justify-center rounded-md text-[#3C4043] dark:text-[#BDC1C6] hover:bg-black/[0.07] dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Square className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => desktop.closeWindow()}
                aria-label="Zavřít Raven"
                className="w-8 h-7 inline-flex items-center justify-center rounded-md text-[#3C4043] dark:text-[#BDC1C6] hover:bg-[#E81123] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Authentic Google Chrome Navigation Toolbar + Pill Omnibox */}
      <div
        className={`relative z-0 flex items-center gap-1.5 px-2.5 ${
          settings.compactChrome ? 'py-1' : 'py-1.5'
        } ${
          isAnon
            ? 'bg-[#28292C]'
            : 'bg-white dark:bg-[#292A2D]'
        }`}
      >
        {/* Navigation Arrows & Reload */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onGoBack}
            disabled={!canGoBack(activeTab)}
            aria-label="Zpět"
            title="Zpět"
            className="w-8 h-8 inline-flex items-center justify-center rounded-full text-[#3C4043] dark:text-[#BDC1C6] hover:bg-black/[0.06] dark:hover:bg-white/[0.09] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onGoForward}
            disabled={!canGoForward(activeTab)}
            aria-label="Vpřed"
            title="Vpřed"
            className="hidden sm:inline-flex w-8 h-8 items-center justify-center rounded-full text-[#3C4043] dark:text-[#BDC1C6] hover:bg-black/[0.06] dark:hover:bg-white/[0.09] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onReload}
            aria-label="Obnovit stránku"
            title="Obnovit stránku"
            className="w-8 h-8 inline-flex items-center justify-center rounded-full text-[#3C4043] dark:text-[#BDC1C6] hover:bg-black/[0.06] dark:hover:bg-white/[0.09] transition-colors cursor-pointer"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>

        {/* Clean Chrome/Brave Neutral Omnibox */}
        <div className="relative flex-1 min-w-0">
          <form
            onSubmit={handleAddressSubmit}
            className={`flex items-center h-[34px] px-3 rounded-full border transition-colors ${
              isAnon
                ? 'bg-[#1F1F1F] border-transparent focus-within:bg-[#171717] focus-within:border-[#8AB4F8]'
                : 'bg-[#F1F3F4] dark:bg-[#202124] border-transparent hover:bg-[#E8EAED] dark:hover:bg-[#1A1B1E] focus-within:bg-white dark:focus-within:bg-[#202124] focus-within:border-[#1A73E8] dark:focus-within:border-[#8AB4F8]'
            }`}
          >
            {/* Leading Icon */}
            <button
              type="button"
              onClick={() => togglePopover('security')}
              aria-label={`Zabezpečení stránky: ${security.label}`}
              aria-expanded={popover === 'security'}
              title={security.label}
              className={`mr-1.5 p-1 rounded-full transition-colors shrink-0 cursor-pointer ${
                security.level === 'phishing'
                  ? 'text-red-600 dark:text-red-400 hover:bg-red-50'
                  : security.level === 'insecure'
                    ? 'text-amber-600 dark:text-amber-400 hover:bg-amber-50'
                    : 'text-[#5F6368] dark:text-[#9AA0A6] hover:bg-black/[0.06] dark:hover:bg-white/[0.1]'
              }`}
            >
              {security.level === 'phishing' ? (
                <ShieldAlert className="w-3.5 h-3.5" />
              ) : security.level === 'insecure' ? (
                <AlertTriangle className="w-3.5 h-3.5" />
              ) : isHome ? (
                <Search className="w-3.5 h-3.5" />
              ) : searchParsed || security.level === 'secure' ? (
                <Lock className="w-3.5 h-3.5" />
              ) : (
                <Compass className="w-3.5 h-3.5" />
              )}
            </button>

            <input
              ref={omniboxRef}
              type="text"
              value={addressValue}
              onChange={(e) => {
                setAddressValue(e.target.value);
                setAddressError(null);
              }}
              onFocus={(e) => {
                setAddressFocused(true);
                setPopover('none');
                e.currentTarget.select();
              }}
              onBlur={() => {
                setTimeout(() => setAddressFocused(false), 140);
              }}
              placeholder="Hledat na webu nebo zadat adresu"
              aria-label="Adresní řádek"
              className={`w-full min-w-0 bg-transparent text-[13.5px] focus:outline-none truncate ${
                isAnon
                  ? 'text-[#E8EAED] placeholder:text-[#80868B]'
                  : 'text-[#202124] dark:text-[#E8EAED] placeholder:text-[#5F6368] dark:placeholder:text-[#80868B]'
              }`}
            />

            {/* Voice Search Mic Button */}
            <button
              type="button"
              onClick={omniboxVoice.toggle}
              aria-label={omniboxVoice.isListening ? 'Zastavit hlasové vyhledávání' : 'Hlasové vyhledávání'}
              title={omniboxVoice.isListening ? 'Naslouchám…' : 'Hlasové vyhledávání'}
              className={`ml-1 p-1 rounded-full transition-colors shrink-0 cursor-pointer ${
                omniboxVoice.isListening
                  ? 'text-red-500 bg-red-500/10 animate-pulse'
                  : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-white hover:bg-black/[0.06] dark:hover:bg-white/[0.1]'
              }`}
            >
              {omniboxVoice.isListening ? (
                <MicOff className="w-3.5 h-3.5" />
              ) : (
                <Mic className="w-3.5 h-3.5" />
              )}
            </button>

            {/* Bookmark Star */}
            <button
              type="button"
              onClick={canBookmarkCurrent ? onToggleBookmark : () => togglePopover('bookmarks')}
              aria-label={isCurrentBookmarked ? 'Odebrat ze záložek' : 'Přidat do záložek'}
              title={isCurrentBookmarked ? 'Odebrat ze záložek' : 'Přidat do záložek'}
              className={`ml-1 p-1 rounded-full transition-colors shrink-0 cursor-pointer ${
                isCurrentBookmarked
                  ? 'text-[#1A73E8] dark:text-[#8AB4F8] hover:bg-[#1A73E8]/10'
                  : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-white hover:bg-black/[0.06] dark:hover:bg-white/[0.1]'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${isCurrentBookmarked ? 'fill-current' : ''}`} />
            </button>
          </form>

          {addressError && (
            <div
              role="alert"
              className="absolute left-0 right-0 top-full mt-1.5 px-3 py-2 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/95 border border-red-200 dark:border-red-800 rounded-lg shadow-md z-50"
            >
              {addressError}
            </div>
          )}

          {omniboxMatches.length > 0 && !addressError && (
            <div className="absolute left-0 right-0 top-full mt-1.5 py-1 bg-white dark:bg-[#25282E] border border-[#DADCE0] dark:border-[#363A42] rounded-xl shadow-lg z-50">
              {omniboxMatches.map((m, i) => (
                <button
                  key={`${m.kind}-${m.url}-${i}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setAddressFocused(false);
                    onNavigate(m.url, m.title);
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3.5 py-2 text-left text-xs hover:bg-[#F1F3F4] dark:hover:bg-[#31353D] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {m.kind === 'bookmark' ? (
                      <Bookmark className="w-3.5 h-3.5 shrink-0 text-[#1A73E8] dark:text-[#8AB4F8]" />
                    ) : (
                      <Globe className="w-3.5 h-3.5 shrink-0 text-[#80868B]" />
                    )}
                    <span className="font-medium text-[#202124] dark:text-[#E8EAED] truncate">
                      {m.title}
                    </span>
                  </span>
                  <span className="text-[#5F6368] truncate max-w-[40%] font-mono-tabular">
                    {formatDomain(m.url)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Security Popover */}
          {popover === 'security' && (
            <div
              role="dialog"
              aria-label="Informace o zabezpečení stránky"
              className="absolute left-0 top-full mt-2 w-[330px] max-w-[calc(100vw-2rem)] p-4 bg-white dark:bg-[#25282E] border border-[#DADCE0] dark:border-[#363A42] rounded-xl shadow-lg z-50 text-[#202124] dark:text-[#E8EAED]"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`p-2 rounded-xl shrink-0 ${
                    security.level === 'phishing'
                      ? 'bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400'
                      : security.level === 'insecure'
                        ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400'
                        : security.level === 'secure' || searchParsed
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400'
                          : 'bg-[#E8EEF9] text-[#1A73E8] dark:bg-[#3B82F6]/15 dark:text-[#8AB4F8]'
                  }`}
                >
                  {security.level === 'phishing' ? (
                    <ShieldAlert className="w-5 h-5" />
                  ) : security.level === 'insecure' ? (
                    <AlertTriangle className="w-5 h-5" />
                  ) : security.level === 'secure' || searchParsed ? (
                    <Lock className="w-5 h-5" />
                  ) : (
                    <Compass className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold leading-snug">
                    {searchParsed ? 'Vyhledávání Google v Raven (HTTPS)' : security.label}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {searchParsed
                      ? 'Výsledky vyhledávání běží bezpečně přes šifrované připojení přímo v rozhraní Raven.'
                      : security.detail}
                  </p>
                </div>
              </div>
              {security.reasons.length > 0 && (
                <ul className="mt-3 pt-3 border-t border-slate-100 dark:border-white/10 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {security.reasons.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))}
                </ul>
              )}
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-xs">
                <span className="text-slate-400 font-mono-tabular truncate max-w-[180px]">
                  {searchParsed ? 'www.google.com' : security.hostname}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPopover('none');
                    onNavigate(RAVEN_PRIVACY_URL);
                  }}
                  className="text-[#1A73E8] dark:text-[#8AB4F8] font-medium hover:underline cursor-pointer whitespace-nowrap"
                >
                  Nastavení bezpečnosti
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Toolbar Utility Icons */}
        <div className="flex items-center gap-0.5 shrink-0 relative">
          {/* Downloads */}
          {(() => {
            const hasInProgress = downloads.some((d) => d.status === 'in_progress');
            const recentCompleted = downloads.some(
              (d) => d.status === 'completed' && Date.now() - d.startedAt < 12000
            );
            return (
              <button
                type="button"
                onClick={() => togglePopover('downloads')}
                aria-label="Správce stahování"
                aria-expanded={popover === 'downloads'}
                title="Stahování"
                className={`relative hidden sm:inline-flex w-8 h-8 items-center justify-center rounded-full transition-colors cursor-pointer ${
                  popover === 'downloads'
                    ? 'bg-[#1A73E8]/10 dark:bg-white/12 text-[#1A73E8] dark:text-[#8AB4F8]'
                    : recentCompleted
                      ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                      : 'text-[#3C4043] dark:text-[#BDC1C6] hover:bg-black/[0.06] dark:hover:bg-white/[0.09]'
                }`}
              >
                <Download
                  className={`w-[16px] h-[16px] transition-transform ${
                    hasInProgress ? 'animate-bounce text-[#1A73E8] dark:text-[#8AB4F8]' : ''
                  }`}
                />
                {(hasInProgress || recentCompleted) && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-1 right-1 w-2 h-2 rounded-full ${
                      hasInProgress ? 'bg-[#1A73E8] animate-ping' : 'bg-emerald-500 raven-dl-pulse'
                    }`}
                  />
                )}
              </button>
            );
          })()}

          {/* Bookmarks */}
          <button
            type="button"
            onClick={() => togglePopover('bookmarks')}
            aria-label="Záložky"
            aria-expanded={popover === 'bookmarks'}
            title="Záložky"
            className={`hidden sm:inline-flex w-8 h-8 items-center justify-center rounded-full transition-colors cursor-pointer ${
              popover === 'bookmarks'
                ? 'bg-[#1A73E8]/10 dark:bg-white/12 text-[#1A73E8] dark:text-[#8AB4F8]'
                : 'text-[#3C4043] dark:text-[#BDC1C6] hover:bg-black/[0.06] dark:hover:bg-white/[0.09]'
            }`}
          >
            <Bookmark className="w-[16px] h-[16px]" />
          </button>

          {/* Privacy Shield / Incognito */}
          <button
            type="button"
            onClick={() => togglePopover('shield')}
            aria-label="Štít soukromí a anonymní režim"
            aria-expanded={popover === 'shield'}
            title="Štít soukromí Raven"
            className={`w-8 h-8 inline-flex items-center justify-center rounded-full transition-colors cursor-pointer ${
              popover === 'shield'
                ? 'bg-[#1A73E8]/10 dark:bg-white/12 text-[#1A73E8] dark:text-[#8AB4F8]'
                : 'text-[#3C4043] dark:text-[#BDC1C6] hover:bg-black/[0.06] dark:hover:bg-white/[0.09]'
            }`}
          >
            {settings.phishingProtection && settings.stripTrackingParams ? (
              <ShieldCheck className="w-[16px] h-[16px]" />
            ) : (
              <Shield className="w-[16px] h-[16px]" />
            )}
          </button>

          <span
            aria-hidden="true"
            className="hidden sm:block w-px h-4 bg-[#DADCE0] dark:bg-[#3C4043] mx-1"
          />

          {/* Command Palette & Keyboard Shortcuts (Ctrl+K / F1) */}
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label="Příkazový panel a klávesové zkratky"
              title="Příkazový panel a zkratky (Ctrl+K)"
              className="w-8 h-8 inline-flex items-center justify-center rounded-full text-[#3C4043] dark:text-[#BDC1C6] hover:bg-black/[0.06] dark:hover:bg-white/[0.09] transition-colors cursor-pointer"
            >
              <Command className="w-[15px] h-[15px]" />
            </button>
          )}

          {/* Google-style 9-Dot Apps Launcher */}
          <button
            type="button"
            onClick={() => togglePopover('apps')}
            aria-label="Aplikace Raven"
            aria-expanded={popover === 'apps'}
            title="Aplikace Raven"
            className={`w-8 h-8 inline-flex items-center justify-center rounded-full transition-colors cursor-pointer ${
              popover === 'apps'
                ? 'bg-[#1A73E8]/12 dark:bg-white/12 text-[#1A73E8] dark:text-[#8AB4F8]'
                : 'text-[#3C4043] dark:text-[#BDC1C6] hover:bg-black/[0.06] dark:hover:bg-white/[0.09]'
            }`}
          >
            <LayoutGrid className="w-[16px] h-[16px]" />
          </button>

          {/* Profile Avatar Circle */}
          <button
            type="button"
            onClick={() => togglePopover('profile')}
            aria-label={authUser ? `Účet ${authUser.displayName || authUser.email}` : 'Účet Raven a přihlášení přes Google'}
            aria-expanded={popover === 'profile'}
            title={authUser ? `Účet: ${authUser.email}` : 'Přihlásit se přes Google'}
            className="w-7 h-7 ml-0.5 rounded-full bg-[#1A73E8] dark:bg-[#8AB4F8] text-white dark:text-[#202124] text-xs font-semibold inline-flex items-center justify-center hover:brightness-105 transition cursor-pointer overflow-hidden"
          >
            {authUser?.photoURL ? (
              <img
                src={authUser.photoURL}
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : authUser ? (
              (authUser.displayName || authUser.email || 'U')[0].toUpperCase()
            ) : (
              <UserIcon className="w-3.5 h-3.5" />
            )}
          </button>

          {/* Overflow Menu (⋮) */}
          <button
            type="button"
            onClick={() => togglePopover('menu')}
            aria-label="Menu Raven"
            aria-expanded={popover === 'menu'}
            title="Menu a nastavení"
            className={`w-8 h-8 inline-flex items-center justify-center rounded-full transition-colors cursor-pointer ${
              popover === 'menu'
                ? 'bg-[#1A73E8]/10 dark:bg-white/12 text-[#1A73E8] dark:text-[#8AB4F8]'
                : 'text-[#3C4043] dark:text-[#BDC1C6] hover:bg-black/[0.06] dark:hover:bg-white/[0.09]'
            }`}
          >
            <MoreVertical className="w-[16px] h-[16px]" />
          </button>

          {/* Google-style 9-Dot Apps Grid Popover */}
          {popover === 'apps' && (
            <div
              role="dialog"
              aria-label="Aplikace Raven"
              className="absolute right-0 top-full mt-2 w-[312px] p-3 bg-[#E9EEF6] dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] rounded-2xl shadow-xl z-50 text-[#202124] dark:text-[#E8EAED]"
            >
              <div className="p-2 bg-white dark:bg-[#202124] rounded-xl grid grid-cols-3 gap-1">
                {([
                  { label: 'Vyhledávání', url: RAVEN_HOME_URL, iconId: 'search' },
                  { label: 'Zprávy', url: RAVEN_NEWS_URL, iconId: 'news' },
                  { label: 'Raven AI', url: RAVEN_AI_URL, iconId: 'ai' },
                  { label: 'Počasí', url: RAVEN_WEATHER_URL, iconId: 'weather' },
                  { label: 'Kalendář', url: RAVEN_CALENDAR_URL, iconId: 'calendar' },
                  { label: 'Disk', url: RAVEN_DRIVE_URL, iconId: 'drive' },
                  { label: 'Překladač', url: RAVEN_TRANSLATE_URL, iconId: 'translate' },
                  { label: 'Poznámky', url: 'raven://notes', iconId: 'notes' },
                  { label: 'Soustředění', url: 'raven://focus', iconId: 'focus' },
                  { label: 'Tabule', url: 'raven://board', iconId: 'board' },
                  { label: 'Mapy', url: 'raven://maps', iconId: 'maps' },
                  { label: 'Kalkulačka', url: 'raven://calc', iconId: 'calc' },
                  { label: 'Hodiny', url: 'raven://clock', iconId: 'clock' },
                  { label: 'Záložky', url: RAVEN_BOOKMARKS_URL, iconId: 'bookmarks' },
                  { label: 'Historie', url: RAVEN_HISTORY_URL, iconId: 'history' },
                  { label: 'Stahování', url: RAVEN_DOWNLOADS_URL, iconId: 'downloads' },
                  { label: 'Rozšíření', url: 'raven://settings?section=extensions', iconId: 'extensions' },
                  { label: 'Pošta', url: RAVEN_MAIL_URL, iconId: 'mail' },
                  { label: 'Nastavení', url: RAVEN_SETTINGS_URL, iconId: 'settings' },
                ] as Array<{ label: string; url: string; iconId: RavenAppIconId }>).map((app) => (
                  <button
                    key={app.label}
                    type="button"
                    onClick={() => {
                      setPopover('none');
                      onNavigate(app.url, app.label);
                    }}
                    className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-xl hover:bg-[#F1F3F4] dark:hover:bg-[#303134] transition-colors cursor-pointer"
                  >
                    <RavenAppIcon id={app.iconId} className="w-7 h-7" />
                    <span className="text-[11px] font-medium text-[#202124] dark:text-[#E8EAED] truncate max-w-full">
                      {app.label}
                    </span>
                  </button>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between px-1">
                {onToggleTheme && (
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium text-[#3C4043] dark:text-[#BDC1C6] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer"
                  >
                    {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    <span>{isDark ? 'Světlý motiv' : 'Tmavý motiv'}</span>
                  </button>
                )}
                {onToggleSidePanel && (
                  <button
                    type="button"
                    onClick={() => {
                      setPopover('none');
                      onToggleSidePanel();
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium text-[#3C4043] dark:text-[#BDC1C6] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer"
                  >
                    <PanelRight className="w-3.5 h-3.5" />
                    <span>Panel</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Profile Popover — when signed in, strictly shows ONLY Sign Out ("Odhlásit se") */}
          {popover === 'profile' && (
            authUser ? (
              <div
                role="menu"
                aria-label="Nabídka účtu"
                className="absolute right-0 top-full mt-2 w-[180px] p-1.5 bg-white dark:bg-[#25282E] border border-[#DADCE0] dark:border-[#363A42] rounded-xl shadow-lg z-50"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setPopover('none');
                    onSignOutGoogle?.().catch(() => {});
                  }}
                  className="w-full py-2 px-3 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/35 text-left text-xs font-medium text-red-600 dark:text-red-400 flex items-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Odhlásit se
                </button>
              </div>
            ) : (
              <div
                role="dialog"
                aria-label="Přihlášení k účtu Raven"
                className="absolute right-0 top-full mt-2 w-[290px] max-w-[calc(100vw-1.5rem)] p-4 bg-white dark:bg-[#25282E] border border-[#DADCE0] dark:border-[#363A42] rounded-xl shadow-lg z-50 text-[#202124] dark:text-[#E8EAED]"
              >
                <div className="space-y-3">
                  <div className="text-sm font-semibold">Přihlášení</div>
                  {onSignInWithGoogle && (
                    <GoogleSignInButton
                      fullWidth
                      disabled={isSigningIn}
                      label={isSigningIn ? 'Přihlašuji…' : 'Přihlásit se přes Google'}
                      onClick={() => {
                        onSignInWithGoogle().catch(() => {});
                      }}
                    />
                  )}
                  {authError && (
                    <p className="text-[11px] text-red-600 dark:text-red-400">{authError}</p>
                  )}
                </div>
              </div>
            )
          )}

          {/* Overflow Menu Popover (⋮) */}
          {popover === 'menu' && (
            <div
              role="menu"
              aria-label="Hlavní menu Raven"
              className="absolute right-0 top-full mt-2 w-[256px] p-1.5 bg-white dark:bg-[#25282E] border border-[#DADCE0] dark:border-[#363A42] rounded-xl shadow-lg z-50 text-[#202124] dark:text-[#E8EAED] text-xs"
            >
              <button
                type="button"
                onClick={() => {
                  setPopover('none');
                  onNewTab(false);
                }}
                className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-between cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Plus className="w-3.5 h-3.5 text-slate-500" />
                  Nová karta
                </span>
                <span className="text-[11px] text-slate-400">Ctrl+T</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPopover('none');
                  onNewTab(true);
                }}
                className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-between cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <EyeOff className="w-3.5 h-3.5 text-[#5F6368] dark:text-[#9AA0A6]" />
                  Nové anonymní okno
                </span>
                <span className="text-[11px] text-slate-400">Ctrl+Shift+N</span>
              </button>
              {canReopenClosedTab && onReopenClosedTab && (
                <button
                  type="button"
                  onClick={() => {
                    setPopover('none');
                    onReopenClosedTab();
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                    Znovu otevřít panel
                  </span>
                  <span className="text-[11px] text-slate-400">Ctrl+Shift+T</span>
                </button>
              )}
              {onToggleTabSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setPopover('none');
                    onToggleTabSearch();
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Search className="w-3.5 h-3.5 text-slate-500" />
                    Hledat v panelech
                  </span>
                  <span className="text-[11px] text-slate-400">Ctrl+Shift+A</span>
                </button>
              )}
              {onToggleFindBar && (
                <button
                  type="button"
                  onClick={() => {
                    setPopover('none');
                    onToggleFindBar();
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Search className="w-3.5 h-3.5 text-slate-500" />
                    Najít na stránce
                  </span>
                  <span className="text-[11px] text-slate-400">Ctrl+F</span>
                </button>
              )}
              <div className="my-1.5 border-t border-slate-100 dark:border-white/10" />
              <div className="px-3 py-1.5 flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Lupa</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onChangeZoom?.(-10)}
                    className="w-6 h-6 rounded-md bg-[#F1F3F4] dark:bg-[#2F3239] hover:bg-[#E4E7EC] dark:hover:bg-[#3C4043] cursor-pointer"
                    aria-label="Zmenšit"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeZoom?.('reset')}
                    className="px-1.5 text-[11px] font-mono-tabular cursor-pointer"
                    title="Obnovit 100 %"
                  >
                    {settings.zoomLevel || 100}%
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeZoom?.(10)}
                    className="w-6 h-6 rounded-md bg-[#F1F3F4] dark:bg-[#2F3239] hover:bg-[#E4E7EC] dark:hover:bg-[#3C4043] cursor-pointer"
                    aria-label="Zvětšit"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1 px-1 py-1">
                <button
                  type="button"
                  onClick={() => {
                    const clean = stripTrackingParams(currentEntry.url, true).cleanUrl;
                    navigator.clipboard?.writeText(clean).catch(() => {});
                    setCopiedCleanUrl(true);
                    setTimeout(() => setCopiedCleanUrl(false), 1500);
                  }}
                  className="py-1.5 px-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 flex flex-col items-center gap-1 text-[10px] cursor-pointer"
                >
                  {copiedCleanUrl ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCleanUrl ? 'Zkopírováno' : 'Čistá URL'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPopover('none');
                    onToggleReadingList?.();
                  }}
                  className="py-1.5 px-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 flex flex-col items-center gap-1 text-[10px] cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Ke čtení</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPopover('none');
                    window.print();
                  }}
                  className="py-1.5 px-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 flex flex-col items-center gap-1 text-[10px] cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Tisk</span>
                </button>
              </div>
              {onToggleFullscreen && (
                <button
                  type="button"
                  onClick={() => {
                    setPopover('none');
                    onToggleFullscreen();
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Maximize2 className="w-3.5 h-3.5 text-slate-500" />
                    Celá obrazovka
                  </span>
                  <span className="text-[11px] text-slate-400">F11</span>
                </button>
              )}
              <div className="my-1.5 border-t border-slate-100 dark:border-white/10" />
              <button
                type="button"
                onClick={() => {
                  setPopover('none');
                  onNavigate(RAVEN_HISTORY_URL);
                }}
                className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2.5 cursor-pointer"
              >
                <History className="w-3.5 h-3.5 text-slate-500" />
                Historie ({history.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setPopover('none');
                  onNavigate(RAVEN_BOOKMARKS_URL);
                }}
                className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2.5 cursor-pointer"
              >
                <Bookmark className="w-3.5 h-3.5 text-slate-500" />
                Správce záložek
              </button>
              <button
                type="button"
                onClick={() => {
                  setPopover('none');
                  onNavigate(RAVEN_DOWNLOADS_URL);
                }}
                className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                Stahování
              </button>
              <div className="my-1.5 border-t border-slate-100 dark:border-white/10" />
              <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Aplikace Raven
              </div>
              <div className="grid grid-cols-2 gap-1 px-1 pb-1">
                {([
                  { url: RAVEN_NEWS_URL, label: 'Zprávy', iconId: 'news' },
                  { url: RAVEN_AI_URL, label: 'Raven AI', iconId: 'ai' },
                  { url: RAVEN_WEATHER_URL, label: 'Počasí', iconId: 'weather' },
                  { url: RAVEN_CALENDAR_URL, label: 'Kalendář', iconId: 'calendar' },
                  { url: RAVEN_DRIVE_URL, label: 'Disk', iconId: 'drive' },
                  { url: RAVEN_TRANSLATE_URL, label: 'Překladač', iconId: 'translate' },
                  { url: 'raven://notes', label: 'Poznámky', iconId: 'notes' },
                  { url: 'raven://focus', label: 'Soustředění', iconId: 'focus' },
                  { url: 'raven://board', label: 'Tabule', iconId: 'board' },
                  { url: 'raven://maps', label: 'Mapy', iconId: 'maps' },
                  { url: 'raven://calc', label: 'Kalkulačka', iconId: 'calc' },
                  { url: 'raven://clock', label: 'Hodiny', iconId: 'clock' },
                ] as Array<{ url: string; label: string; iconId: RavenAppIconId }>).map((appItem) => (
                  <button
                    key={appItem.url}
                    type="button"
                    onClick={() => {
                      setPopover('none');
                      onNavigate(appItem.url, appItem.label);
                    }}
                    className="px-2.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <RavenAppIcon id={appItem.iconId} className="w-4 h-4 shrink-0" />
                    <span className="truncate">{appItem.label}</span>
                  </button>
                ))}
              </div>
              <div className="my-1.5 border-t border-slate-100 dark:border-white/10" />
              {onToggleTheme && (
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="w-full px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2.5 cursor-pointer"
                >
                  {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-500" />}
                  {isDark ? 'Přepnout na světlý režim' : 'Přepnout na tmavý režim'}
                </button>
              )}
              {onToggleSidePanel && (
                <button
                  type="button"
                  onClick={() => {
                    setPopover('none');
                    onToggleSidePanel();
                  }}
                  className="w-full px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2.5 cursor-pointer"
                >
                  <PanelRight className="w-3.5 h-3.5 text-slate-500" />
                  Postranní panel
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setPopover('none');
                  onNavigate(RAVEN_SETTINGS_URL);
                }}
                className="w-full px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2.5 font-medium cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-slate-500" />
                Nastavení Raven
              </button>
              <button
                type="button"
                onClick={() => {
                  setPopover('none');
                  onGoHome();
                }}
                className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2.5 cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-slate-500" />
                Domovská stránka
              </button>
            </div>
          )}

          {/* Privacy Shield Popover */}
          {popover === 'shield' && (
            <div
              role="dialog"
              aria-label="Štít soukromí Raven"
              className="absolute right-0 top-full mt-2 w-[320px] max-w-[calc(100vw-1.5rem)] p-4 bg-white dark:bg-[#25282E] border border-[#DADCE0] dark:border-[#363A42] rounded-xl shadow-lg z-50 text-[#202124] dark:text-[#E8EAED]"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
                <div>
                  <h3 className="text-sm font-semibold">Štít soukromí</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {desktop ? 'Aktivní ochrana' : 'Ochrana relace'}
                  </p>
                </div>
                <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                  {(privacyStats.adsBlocked ?? 0) + privacyStats.trackersBlocked + privacyStats.trackingParamsStripped} blokováno
                </span>
              </div>

              <div className="py-3 space-y-3 text-xs">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span>
                    <span className="block font-medium text-slate-800 dark:text-slate-200">
                      Blokovat reklamy (AdBlock)
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {settings.adBlockMode === 'aggressive' ? 'Agresivní režim' : 'Standardní režim'} · {privacyStats.adsBlocked ?? 0} reklam
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.blockAds !== false && settings.adBlockMode !== 'off'}
                    onChange={(e) =>
                      onUpdateSettings({
                        blockAds: e.target.checked,
                        adBlockMode: e.target.checked ? 'standard' : 'off',
                      })
                    }
                    className="h-4 w-4 accent-[var(--raven-accent)] rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span>
                    <span className="block font-medium text-slate-800 dark:text-slate-200">
                      Blokovat sledovací skripty
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      Ochrana soukromí ({privacyStats.trackersBlocked} trackerů)
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.blockTrackers}
                    onChange={(e) => onUpdateSettings({ blockTrackers: e.target.checked })}
                    className="h-4 w-4 accent-[var(--raven-accent)] rounded cursor-pointer"
                  />
                </label>

                {/^https?:\/\//i.test(currentEntry.url) && (() => {
                  const host = formatDomain(currentEntry.url);
                  const allowlist = settings.adBlockAllowlist || [];
                  const isAllowed = allowlist.includes(host);
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        const next = isAllowed
                          ? allowlist.filter((h) => h !== host)
                          : [...allowlist, host];
                        onUpdateSettings({ adBlockAllowlist: next });
                      }}
                      className="w-full py-1.5 px-2.5 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] hover:bg-[#F1F3F4] dark:hover:bg-[#303134] text-left text-[11.5px] font-medium cursor-pointer"
                    >
                      {isAllowed
                        ? `Obnovit blokování na ${host}`
                        : `Povolit reklamy na ${host}`}
                    </button>
                  );
                })()}

                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span>
                    <span className="block font-medium text-slate-800 dark:text-slate-200">
                      Ochrana před phishingem
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      Kontrola podezřelých adres a IDN
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.phishingProtection}
                    onChange={(e) => onUpdateSettings({ phishingProtection: e.target.checked })}
                    className="h-4 w-4 accent-[#1A73E8] rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span>
                    <span className="block font-medium text-slate-800 dark:text-slate-200">
                      Odstraňovat sledovací parametry
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      Čistí utm_*, fbclid, gclid z URL
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.stripTrackingParams}
                    onChange={(e) => onUpdateSettings({ stripTrackingParams: e.target.checked })}
                    className="h-4 w-4 accent-[#1A73E8] rounded cursor-pointer"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setPopover('none');
                    onNewTab(true);
                  }}
                  className="w-full py-2 px-3 rounded-lg bg-[#E8EEF9] dark:bg-[#3B82F6]/15 text-[#1A73E8] dark:text-[#8AB4F8] font-medium inline-flex items-center justify-center gap-2 hover:brightness-95 transition cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  Otevřít anonymní panel
                </button>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setPopover('none');
                  }}
                  className="text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                >
                  Vymazat historii ({history.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPopover('none');
                    onNavigate(RAVEN_PRIVACY_URL);
                  }}
                  className="text-[#1A73E8] dark:text-[#8AB4F8] font-medium hover:underline cursor-pointer"
                >
                  Všechna nastavení
                </button>
              </div>
            </div>
          )}

          {/* Bookmarks Popover */}
          {popover === 'bookmarks' && (
            <div
              role="dialog"
              aria-label="Záložky"
              className="absolute right-0 top-full mt-2 w-[320px] max-w-[calc(100vw-1.5rem)] p-4 bg-white dark:bg-[#25282E] border border-[#DADCE0] dark:border-[#363A42] rounded-xl shadow-lg z-50 text-[#202124] dark:text-[#E8EAED]"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
                <h3 className="text-sm font-semibold">Záložky</h3>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ showBookmarksBar: !settings.showBookmarksBar })}
                  className="text-xs text-[#1A73E8] dark:text-[#8AB4F8] hover:underline cursor-pointer"
                >
                  {settings.showBookmarksBar ? 'Skrýt lištu' : 'Zobrazit lištu'}
                </button>
              </div>

              {bookmarks.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  Zatím nemáte žádné uložené záložky.
                </p>
              ) : (
                <ul className="py-2 max-h-[260px] overflow-y-auto divide-y divide-slate-100 dark:divide-white/10">
                  {bookmarks.slice(0, 8).map((bm) => (
                    <li key={bm.id} className="flex items-center justify-between gap-2 py-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPopover('none');
                          onNavigate(bm.url, bm.title);
                        }}
                        className="min-w-0 flex-1 text-left hover:text-[#1A73E8] dark:hover:text-[#8AB4F8] transition-colors cursor-pointer"
                      >
                        <div className="text-xs font-medium truncate">{bm.title}</div>
                        <div className="text-[11px] text-slate-400 truncate font-mono-tabular">
                          {formatDomain(bm.url)}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteBookmark(bm.id)}
                        aria-label={`Smazat záložku ${bm.title}`}
                        className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setPopover('none');
                    onNavigate(RAVEN_HISTORY_URL);
                  }}
                  className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  Historie
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPopover('none');
                    onNavigate(RAVEN_BOOKMARKS_URL);
                  }}
                  className="text-[#1A73E8] dark:text-[#8AB4F8] font-medium hover:underline cursor-pointer"
                >
                  Správce záložek
                </button>
              </div>
            </div>
          )}

          {/* Downloads Popover */}
          {popover === 'downloads' && (
            <div
              role="dialog"
              aria-label="Správce stahování"
              className="absolute right-0 top-full mt-2 w-[330px] max-w-[calc(100vw-1.5rem)] p-4 bg-white dark:bg-[#25282E] border border-[#DADCE0] dark:border-[#363A42] rounded-xl shadow-lg z-50 text-[#202124] dark:text-[#E8EAED]"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
                <h3 className="text-sm font-semibold">Stahování</h3>
                {downloads.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearDownloads}
                    className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                  >
                    Vymazat seznam
                  </button>
                )}
              </div>

              {downloads.length === 0 ? (
                <div className="py-5 text-center">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Zatím žádné stažené soubory.
                  </p>
                  <div className="mt-3 flex flex-col gap-1.5">
                    {!desktop && winInstaller?.available && (
                      <button
                        type="button"
                        disabled={downloadingType !== null}
                        onClick={() => handleDownloadInstaller('exe', winInstaller.filename)}
                        className="w-full py-2 px-3 text-xs font-medium rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] disabled:opacity-60 text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Monitor className="w-3.5 h-3.5" />
                        {downloadingType === 'exe'
                          ? 'Stahuji instalátor…'
                          : `Stáhnout do PC (${winInstaller.filename})`}
                      </button>
                    )}
                    {!desktop &&
                      winInstaller?.zipAvailable &&
                      winInstaller.zipDownloadUrl &&
                      winInstaller.zipFilename && (
                        <button
                          type="button"
                          disabled={downloadingType !== null}
                          onClick={() => handleDownloadInstaller('zip', winInstaller.zipFilename!)}
                          className="w-full py-2 px-3 text-xs font-medium rounded-xl border border-slate-200 dark:border-white/15 hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-60 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                          {downloadingType === 'zip'
                            ? 'Stahuji přenosnou verzi…'
                            : 'Přenosná verze bez instalace (.zip)'}
                        </button>
                      )}
                    {downloadError && (
                      <p className="text-[11px] text-red-600 dark:text-red-400">{downloadError}</p>
                    )}
                    <button
                      type="button"
                      onClick={onTriggerExportBookmarks}
                      className="w-full py-2 px-3 text-xs font-medium rounded-lg bg-[#F1F3F4] dark:bg-[#2F3239] hover:bg-[#E4E7EC] dark:hover:bg-[#3C4043] text-[#202124] dark:text-[#E8EAED] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      Exportovat záložky (JSON)
                    </button>
                    <button
                      type="button"
                      onClick={onTriggerDownloadSpec}
                      className="w-full py-2 px-3 text-xs font-medium rounded-xl border border-slate-200 dark:border-white/15 hover:bg-slate-50 dark:hover:bg-white/5 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      Stáhnout návrh desktopové architektury
                    </button>
                  </div>
                </div>
              ) : (
                <ul className="py-2 max-h-[240px] overflow-y-auto divide-y divide-slate-100 dark:divide-white/10">
                  {downloads.slice(0, 6).map((dl) => (
                    <li key={dl.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-medium truncate">{dl.filename}</div>
                        <div className="text-[11px] text-slate-400 font-mono-tabular">
                          {formatBytes(dl.sizeBytes)} ·{' '}
                          {dl.status === 'in_progress'
                            ? 'Stahuje se…'
                            : dl.status === 'cancelled'
                              ? 'Zrušeno'
                              : 'Dokončeno'}
                        </div>
                      </div>
                      {dl.hasLocalFile && onShowDownloadInFolder ? (
                        <button
                          type="button"
                          onClick={() => onShowDownloadInFolder(dl.id)}
                          aria-label={`Zobrazit ${dl.filename} ve složce`}
                          title="Zobrazit ve složce"
                          className="p-1 text-slate-500 hover:text-[#1A73E8] dark:hover:text-[#8AB4F8] rounded cursor-pointer"
                        >
                          <FolderOpen className="w-4 h-4" />
                        </button>
                      ) : (
                        <FileDown className="w-4 h-4 shrink-0 text-slate-400" />
                      )}
                    </li>
                  ))}
                </ul>
              )}

              <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={onTriggerExportBookmarks}
                  className="text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  Export záložek
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPopover('none');
                    onNavigate(RAVEN_DOWNLOADS_URL);
                  }}
                  className="text-[#1A73E8] dark:text-[#8AB4F8] font-medium hover:underline cursor-pointer"
                >
                  Všechna stahování
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Optional Bookmarks Bar (Chrome/Brave flat native style) */}
      {settings.showBookmarksBar && bookmarks.length > 0 && (
        <nav
          aria-label="Lišta záložek"
          className={`flex items-center gap-0.5 px-2.5 py-1 border-t overflow-x-auto no-scrollbar ${
            isAnon
              ? 'bg-[#1D1F24] border-[#2C2F36]'
              : 'bg-white dark:bg-[#292A2D] border-[#E8EAED] dark:border-[#3C4043]'
          }`}
        >
          {bookmarks.map((bm) => (
            <button
              key={bm.id}
              type="button"
              onClick={() => onNavigate(bm.url, bm.title)}
              className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[12px] text-[#3C4043] dark:text-[#D5D9E0] hover:bg-[#F1F3F4] dark:hover:bg-[#31353D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-3 h-3 text-[#5F6368] dark:text-[#9AA0A6] shrink-0" aria-hidden="true" />
              <span className="max-w-[150px] truncate">{bm.title}</span>
            </button>
          ))}
        </nav>
      )}
      {/* Tab Right-Click Context Menu */}
      {tabContext && (() => {
        const target = tabs.find((t) => t.id === tabContext.tabId);
        if (!target) return null;
        return (
          <div
            role="menu"
            style={{ left: tabContext.x, top: tabContext.y }}
            onMouseDown={(e) => e.stopPropagation()}
            className="fixed z-50 w-[200px] p-1 bg-white dark:bg-[#25282E] border border-[#DADCE0] dark:border-[#363A42] rounded-lg shadow-lg text-xs text-[#202124] dark:text-[#E8EAED]"
          >
            <button
              type="button"
              onClick={() => {
                onTogglePinTab?.(target.id);
                setTabContext(null);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2 cursor-pointer"
            >
              <Pin className="w-3.5 h-3.5 text-slate-400" />
              {target.pinned ? 'Odepnout panel' : 'Připnout panel'}
            </button>
            <button
              type="button"
              onClick={() => {
                onDuplicateTab?.(target.id);
                setTabContext(null);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-slate-400" />
              Duplikovat panel
            </button>
            <button
              type="button"
              onClick={() => {
                onToggleMuteTab?.(target.id);
                setTabContext(null);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2 cursor-pointer"
            >
              {target.muted ? <Volume2 className="w-3.5 h-3.5 text-slate-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
              {target.muted ? 'Zapnout zvuk panelu' : 'Ztlumit panel'}
            </button>
            <div className="my-1 border-t border-slate-100 dark:border-white/10" />
            <button
              type="button"
              onClick={() => {
                onCloseOtherTabs?.(target.id);
                setTabContext(null);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2 cursor-pointer"
            >
              Zavřít ostatní panely
            </button>
            <button
              type="button"
              onClick={() => {
                onCloseTab(target.id);
                setTabContext(null);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center gap-2 cursor-pointer"
            >
              Zavřít panel
            </button>
          </div>
        );
      })()}
    </header>
  );
}
