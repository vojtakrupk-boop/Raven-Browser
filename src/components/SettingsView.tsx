import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Bookmark,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileDown,
  FolderOpen,
  Github,
  Home,
  Image as ImageIcon,
  Keyboard,
  KeyRound,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Newspaper,
  Palette,
  Plus,
  Puzzle,
  RotateCcw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Terminal,
  Trash2,
  Upload,
  User as UserIcon,
} from 'lucide-react';
import {
  type DesktopRuntimeInfo,
  fetchRavenStatusClient,
  getDesktopBridge,
  isLocalInstalledApp,
  type RavenServerStatus,
} from '../core/desktopBridge';
import { getGmailTokenStatus, revokeCurrentGmailToken } from '../core/googleAuth';
import { formatRemainingMinutesCs } from '../core/googleAuthHelpers';
import { pushToast } from '../core/toastBus';
import {
  CURATED_CHROME_EXTENSIONS,
  normalizeInstalledExtension,
  parseChromeExtensionId,
} from '../core/extensions';
import { findWallpaperById, WALLPAPER_LIBRARY } from '../data/wallpapers';
import { downloadWindowsInstallerAsset } from '../core/exportHelpers';
import { usePWAInstall, useWindowsInstallerInfo } from '../hooks/usePWAInstall';
import type {
  AccentTheme,
  AdBlockMode,
  AiOverviewStyle,
  Bookmark as BookmarkType,
  BrowserSettings,
  BrowserTab,
  DnsProvider,
  DownloadItem,
  FontScaleOption,
  HistoryRecord,
  InstalledExtension,
  NeutralNewsCategory,
  PermissionPolicy,
  PrivacyStats,
  SearchEngineOption,
  SettingsSection,
  SitePermissions,
  StartupBehavior,
  ThemeMode,
} from '../core/types';
import { formatDomain, normalizeExternalUrl, RAVEN_MAIL_URL, RAVEN_NEWS_URL } from '../core/urlUtils';
import { GoogleSignInButton } from './GoogleSignInButton';
import { RavenLogo } from './RavenLogo';
import { SpecialSettingsSection } from './SpecialSettingsSection';
import { WallpaperLibraryModal } from './WallpaperLibraryModal';

interface SettingsViewProps {
  activeSection: SettingsSection;
  settings: BrowserSettings;
  tabs?: BrowserTab[];
  bookmarks: BookmarkType[];
  history: HistoryRecord[];
  downloads: DownloadItem[];
  privacyStats: PrivacyStats;
  authUser?: User | null;
  hasGmailToken?: boolean;
  isSigningIn?: boolean;
  authError?: string | null;
  onSignInWithGoogle?: () => Promise<string | null>;
  onSignOutGoogle?: () => Promise<void>;
  onSelectSection: (section: SettingsSection) => void;
  onUpdateSettings: (patch: Partial<BrowserSettings>) => void;
  onUpdatePermission: <K extends keyof SitePermissions>(key: K, value: SitePermissions[K]) => void;
  onNavigate: (url: string, title?: string) => void;
  onAddBookmark: (title: string, url: string) => void;
  onDeleteBookmark: (id: string) => void;
  onDeleteHistoryItem: (id: string) => void;
  onClearHistory: () => void;
  onClearAllSiteData: () => void;
  onResetDefaultFavorites: () => void;
  onTriggerExportBookmarks: () => void;
  onTriggerDownloadSpec: () => void;
  onTriggerDownloadBuildScript: () => void;
  onRecordWindowsInstallerDownload?: (filename: string, sizeBytes: number) => void;
  onClearDownloads: () => void;
  onShowDownloadInFolder?: (downloadId: string) => void;
  onExportFullProfile?: () => void;
  onImportFullProfile?: (rawJson: string) => boolean;
  onResetAllSettings?: () => void;
  onTriggerPanicShield?: () => void;
  onExportDiagnostics?: () => void;
}

const SECTIONS: Array<{ id: SettingsSection; label: string; icon: typeof Palette }> = [
  { id: 'account', label: 'Účet a Google', icon: UserIcon },
  { id: 'appearance', label: 'Vzhled a tapety', icon: Palette },
  { id: 'search', label: 'Vyhledávání a AI', icon: Search },
  { id: 'home', label: 'Domovská stránka', icon: Home },
  { id: 'special', label: 'Speciální funkce', icon: Sparkles },
  { id: 'news', label: 'Zprávy a obsah', icon: Newspaper },
  { id: 'extensions', label: 'Rozšíření', icon: Puzzle },
  { id: 'bookmarks', label: 'Záložky', icon: Bookmark },
  { id: 'history', label: 'Historie', icon: Clock },
  { id: 'privacy', label: 'Soukromí a bezpečnost', icon: Shield },
  { id: 'downloads', label: 'Stahování', icon: Download },
  { id: 'shortcuts', label: 'Zkratky a záloha', icon: Keyboard },
  { id: 'desktop', label: 'Windows (.exe)', icon: Monitor },
];

const NEWS_CATEGORY_OPTIONS: Array<{ id: NeutralNewsCategory; label: string }> = [
  { id: 'svet', label: 'Svět' },
  { id: 'veda', label: 'Věda a technologie' },
  { id: 'doprava', label: 'Doprava' },
  { id: 'sport', label: 'Sport' },
  { id: 'kultura', label: 'Kultura' },
  { id: 'priroda', label: 'Příroda a ekologie' },
  { id: 'cestovani', label: 'Cestování' },
];

const NEWS_SOURCE_OPTIONS = [
  'iDNES.cz',
  'Novinky.cz',
  'Seznam Zprávy',
  'ČT24',
  'Aktuálně.cz',
  'iROZHLAS',
  'Radiožurnál',
  'Deník.cz',
  'České noviny',
  'Hospodářské noviny',
  'Lidovky.cz',
  'Reflex.cz',
  'E15.cz',
  'Forbes Česko',
  'CzechCrunch',
  'Živě.cz',
  'Lupa.cz',
  'Root.cz',
  'Cnews.cz',
  'Svět Androida',
  'VědaŽivě',
  'Dotekománie',
  'Mobilenet',
  'SmartMania',
  'AVmania',
  'Auto.cz',
  'fDrive.cz',
  'Zdopravy.cz',
  'Autoforum',
  'Garáž.cz',
  'Sport.cz',
  'iSport.cz',
  'Cestujlevně',
  'MovieZone',
  'Totalfilm',
  'Hrej.cz',
  'BBC Věda',
  'NASA',
  'Ars Technica',
  'TechCrunch',
  'The Verge',
  'The Guardian Věda',
];

const NEWS_SOURCE_PRESETS: Array<{ id: string; label: string; allowed: string[] | 'all' }> = [
  { id: 'all', label: 'Všechny zdroje', allowed: 'all' },
  {
    id: 'czech-only',
    label: 'Jen česká média',
    allowed: NEWS_SOURCE_OPTIONS.filter(
      (s) => !['BBC Věda', 'NASA', 'Ars Technica', 'TechCrunch', 'The Verge', 'The Guardian Věda'].includes(s)
    ),
  },
  {
    id: 'tech',
    label: 'Věda & Tech',
    allowed: [
      'CzechCrunch', 'Živě.cz', 'Lupa.cz', 'Root.cz', 'Cnews.cz', 'Svět Androida',
      'VědaŽivě', 'Dotekománie', 'Mobilenet', 'SmartMania', 'AVmania',
      'BBC Věda', 'NASA', 'Ars Technica', 'TechCrunch', 'The Verge', 'The Guardian Věda',
    ],
  },
  {
    id: 'auto',
    label: 'Auta & Doprava',
    allowed: ['Auto.cz', 'fDrive.cz', 'Zdopravy.cz', 'Autoforum', 'Garáž.cz'],
  },
  {
    id: 'sport',
    label: 'Sport',
    allowed: ['Sport.cz', 'iSport.cz', 'ČT24', 'iDNES.cz'],
  },
  {
    id: 'culture',
    label: 'Kultura & Cestování',
    allowed: ['Reflex.cz', 'MovieZone', 'Totalfilm', 'Hrej.cz', 'Cestujlevně', 'České noviny'],
  },
];

const GITHUB_INSTALL_STEPS: Array<{ id: string; title: string; desc: string; cmd?: string }> = [
  {
    id: 'prereq',
    title: '1. Požadavky v počítači',
    desc: 'Nainstalujte Node.js 20 nebo 22 LTS (nodejs.org) a Git (git-scm.com). Zkontrolujte verze v terminálu:',
    cmd: 'node -v && npm -v && git --version',
  },
  {
    id: 'clone',
    title: '2. Stažení repozitáře z GitHubu',
    desc: 'Naklonujte svůj repozitář projektu Raven do vybrané složky a přejděte do ní:',
    cmd: 'git clone https://github.com/VAS-UCET/raven-browser.git\ncd raven-browser',
  },
  {
    id: 'deps',
    title: '3. Instalace závislostí',
    desc: 'Nainstalujte balíčky pro webové rozhraní i backend (doporučený přepínač zabrání konfliktům verzí React 19):',
    cmd: 'npm install --legacy-peer-deps',
  },
  {
    id: 'env',
    title: '4. Nastavení souboru .env',
    desc: 'Zkopírujte šablonu .env.example do .env a volitelně doplňte vlastní serverový klíč pro AI a vyhledávání:',
    cmd: 'cp .env.example .env\n# Na Windows PowerShell:\nCopy-Item .env.example .env',
  },
  {
    id: 'dev',
    title: '5. Spuštění vývojové verze (web + API)',
    desc: 'Spustí Express server i Vite rozhraní na adrese http://localhost:3000:',
    cmd: 'npm run dev',
  },
  {
    id: 'electron',
    title: '6. Sestavení desktopové aplikace pro Windows (.exe)',
    desc: 'Nainstaluje Electron nástroje a vygeneruje instalátor Raven-Setup-*.exe i přenosnou verzi ve složce release/:',
    cmd: 'npm run dist:win:x64',
  },
  {
    id: 'actions',
    title: '7. Alternativa bez instalace nástrojů (GitHub Actions)',
    desc: 'Pushněte kód na větev main nebo spusťte workflow ručně v záložce Actions → „Build Raven Windows Installer (.exe)“. Po doběhnutí stáhněte hotový artefakt Raven-Windows-Installer.',
  },
];

const ACCENT_OPTIONS: Array<{ id: AccentTheme; label: string; swatch: string }> = [
  { id: 'indigo', label: 'Modrá', swatch: 'bg-[#1A73E8]' },
  { id: 'ocean', label: 'Oceánová', swatch: 'bg-sky-500' },
  { id: 'emerald', label: 'Smaragdová', swatch: 'bg-emerald-500' },
  { id: 'rose', label: 'Růžová', swatch: 'bg-rose-500' },
  { id: 'slate', label: 'Grafitová', swatch: 'bg-slate-700' },
];

interface ProviderStatus {
  googleSearchGrounding: boolean;
  braveSearchApi: boolean;
  wikipediaApi: boolean;
  wikimediaCommonsImages: boolean;
  openStreetMapNominatim: boolean;
  duckDuckGoAutocomplete: boolean;
}

function formatDateTime(ts: number): string {
  return new Intl.DateTimeFormat('cs-CZ', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-start justify-between gap-4 py-4 cursor-pointer">
      <span className="min-w-0">
        <span className="block text-sm font-medium text-[#202124] dark:text-[#E8EAED]">{title}</span>
        <span className="block mt-0.5 text-xs text-[#5F6368] dark:text-[#9AA0A6] leading-relaxed">
          {description}
        </span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 accent-[#1A73E8] rounded shrink-0 cursor-pointer"
      />
    </label>
  );
}

export function SettingsView({
  activeSection,
  settings,
  tabs = [],
  bookmarks,
  history,
  downloads,
  privacyStats,
  authUser = null,
  hasGmailToken = false,
  isSigningIn = false,
  authError = null,
  onSignInWithGoogle,
  onSignOutGoogle,
  onSelectSection,
  onUpdateSettings,
  onUpdatePermission,
  onNavigate,
  onAddBookmark,
  onDeleteBookmark,
  onDeleteHistoryItem,
  onClearHistory,
  onClearAllSiteData,
  onResetDefaultFavorites,
  onTriggerExportBookmarks,
  onTriggerDownloadSpec,
  onTriggerDownloadBuildScript,
  onRecordWindowsInstallerDownload,
  onClearDownloads,
  onShowDownloadInFolder,
  onExportFullProfile,
  onImportFullProfile,
  onResetAllSettings,
  onTriggerPanicShield,
  onExportDiagnostics,
}: SettingsViewProps) {
  const desktop = getDesktopBridge();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const winInstaller = useWindowsInstallerInfo();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [wallpaperModalOpen, setWallpaperModalOpen] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const importFileRef = useRef<HTMLInputElement>(null);
  const [downloadingType, setDownloadingType] = useState<'exe' | 'zip' | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [newsKeywordDraft, setNewsKeywordDraft] = useState('');
  const [copiedCmdId, setCopiedCmdId] = useState<string | null>(null);
  const [serverStatus, setServerStatus] = useState<RavenServerStatus | null>(null);
  const [, setTokenTick] = useState(0);
  const [ghChecklist, setGhChecklist] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem('raven_gh_checklist_v1');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (activeSection === 'desktop') {
      fetchRavenStatusClient().then(setServerStatus).catch(() => {});
    }
  }, [activeSection]);

  useEffect(() => {
    if (activeSection !== 'account' || !hasGmailToken) return;
    const id = window.setInterval(() => setTokenTick((t) => t + 1), 15000);
    return () => window.clearInterval(id);
  }, [activeSection, hasGmailToken]);

  const toggleGhStep = (stepId: string) => {
    setGhChecklist((prev) => {
      const next = prev.includes(stepId) ? prev.filter((id) => id !== stepId) : [...prev, stepId];
      try {
        window.localStorage.setItem('raven_gh_checklist_v1', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const copyCommand = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedCmdId(id);
    pushToast({ title: 'Příkaz zkopírován', kind: 'success', durationMs: 1800 });
    setTimeout(() => setCopiedCmdId(null), 1600);
  };

  const handleDownloadInstaller = async (type: 'exe' | 'zip', fallbackFilename: string) => {
    if (downloadingType) return;
    setDownloadingType(type);
    setDownloadError(null);
    try {
      const result = await downloadWindowsInstallerAsset(type, fallbackFilename);
      onRecordWindowsInstallerDownload?.(result.filename, result.sizeBytes);
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'Stažení instalačního balíčku se nezdařilo.'
      );
    } finally {
      setDownloadingType(null);
    }
  };
  const [bookmarkFilter, setBookmarkFilter] = useState('');
  const [newBmTitle, setNewBmTitle] = useState('');
  const [newBmUrl, setNewBmUrl] = useState('');
  const [bmError, setBmError] = useState<string | null>(null);
  const [historyFilter, setHistoryFilter] = useState('');
  const [providers, setProviders] = useState<ProviderStatus | null>(null);
  const [runtimeInfo, setRuntimeInfo] = useState<DesktopRuntimeInfo | null>(null);
  const [dataClearedMessage, setDataClearedMessage] = useState<string | null>(null);
  const [extInput, setExtInput] = useState('');
  const [extBusy, setExtBusy] = useState(false);
  const [extMessage, setExtMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [allowlistInput, setAllowlistInput] = useState('');
  const [resetConfirmMsg, setResetConfirmMsg] = useState<string | null>(null);
  const activeWallpaper = findWallpaperById(settings.wallpaper || 'lake');
  const installedExtensions = settings.installedExtensions || [];

  useEffect(() => {
    if (activeSection !== 'extensions' || !desktop?.listExtensions) return;
    desktop
      .listExtensions()
      .then((list) => {
        if (Array.isArray(list)) {
          onUpdateSettings({ installedExtensions: list });
        }
      })
      .catch(() => {});
  }, [activeSection, desktop]);

  const handleInstallExtension = async (rawValue: string, curatedMeta?: { name: string; description: string }) => {
    const extId = parseChromeExtensionId(rawValue);
    if (!extId) {
      setExtMessage({
        type: 'err',
        text: 'Zadejte platnou adresu z Chrome Web Store nebo 32znakové ID rozšíření.',
      });
      return;
    }
    setExtBusy(true);
    setExtMessage(null);
    try {
      if (desktop?.installExtension) {
        const result = await desktop.installExtension(rawValue);
        if (!result.ok) {
          setExtMessage({ type: 'err', text: result.error || 'Instalace rozšíření se nezdařila.' });
          return;
        }
        const nextList = desktop.listExtensions
          ? await desktop.listExtensions().catch(() => installedExtensions)
          : installedExtensions;
        onUpdateSettings({ installedExtensions: nextList });
        setExtInput('');
        setExtMessage({
          type: 'ok',
          text: `Rozšíření ${result.extension?.name || extId} bylo nainstalováno a načteno v jádru Chromium.`,
        });
      } else {
        const existing = installedExtensions.find((e) => e.id === extId);
        if (existing) {
          setExtMessage({ type: 'ok', text: `Rozšíření ${existing.name} už je v seznamu.` });
          return;
        }
        const entry = normalizeInstalledExtension({
          id: extId,
          name: curatedMeta?.name || `Rozšíření ${extId.slice(0, 8)}`,
          version: 'Chrome Web Store',
          description:
            curatedMeta?.description ||
            'Připraveno k automatickému stažení a načtení v desktopové aplikaci Raven (Windows).',
          enabled: true,
          storeUrl: `https://chromewebstore.google.com/detail/${extId}`,
          installedAt: Date.now(),
        });
        if (entry) {
          onUpdateSettings({ installedExtensions: [entry, ...installedExtensions] });
          setExtInput('');
          setExtMessage({
            type: 'ok',
            text: `Rozšíření ${entry.name} bylo přidáno do seznamu. Plné stažení a spuštění .crx balíčku probíhá v nativní Windows aplikaci Raven.`,
          });
        }
      }
    } catch (err) {
      setExtMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Instalace rozšíření se nezdařila.',
      });
    } finally {
      setExtBusy(false);
    }
  };

  const handleToggleExtension = async (ext: InstalledExtension) => {
    const nextEnabled = !ext.enabled;
    if (desktop?.toggleExtension) {
      await desktop.toggleExtension({ id: ext.id, enabled: nextEnabled }).catch(() => {});
    }
    onUpdateSettings({
      installedExtensions: installedExtensions.map((item) =>
        item.id === ext.id ? { ...item, enabled: nextEnabled } : item
      ),
    });
  };

  const handleRemoveExtension = async (extId: string) => {
    if (desktop?.removeExtension) {
      await desktop.removeExtension(extId).catch(() => {});
    }
    onUpdateSettings({
      installedExtensions: installedExtensions.filter((item) => item.id !== extId),
    });
  };

  const handleAddAllowlistHost = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = allowlistInput
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '')
      .replace(/^www\./, '');
    if (!cleaned || !cleaned.includes('.')) return;
    const current = settings.adBlockAllowlist || [];
    if (!current.includes(cleaned)) {
      onUpdateSettings({ adBlockAllowlist: [...current, cleaned] });
    }
    setAllowlistInput('');
  };

  useEffect(() => {
    if (activeSection !== 'search' && activeSection !== 'desktop' && activeSection !== 'downloads') {
      return;
    }
    if (desktop) {
      desktop
        .getRuntimeInfo()
        .then((info) => {
          setRuntimeInfo(info);
          setProviders(info.providers as unknown as ProviderStatus);
        })
        .catch(() => {});
      return;
    }
    if (isLocalInstalledApp()) {
      setProviders({
        googleSearchGrounding: false,
        braveSearchApi: false,
        wikipediaApi: true,
        wikimediaCommonsImages: true,
        openStreetMapNominatim: true,
        duckDuckGoAutocomplete: false,
      });
      return;
    }
    fetch('/api/providers')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.providers) setProviders(data.providers as ProviderStatus);
      })
      .catch(() => {});
  }, [activeSection, desktop]);

  const handleAddBookmarkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newBmTitle.trim();
    const normalized = normalizeExternalUrl(newBmUrl);
    if (!title) {
      setBmError('Zadejte název záložky.');
      return;
    }
    if (!normalized) {
      setBmError('Zadejte platnou adresu (např. https://cs.wikipedia.org).');
      return;
    }
    onAddBookmark(title, normalized);
    setNewBmTitle('');
    setNewBmUrl('');
    setBmError(null);
  };

  const filteredBookmarks = bookmarks.filter((b) => {
    const q = bookmarkFilter.trim().toLowerCase();
    if (!q) return true;
    return b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q);
  });

  const filteredHistory = history.filter((h) => {
    const q = historyFilter.trim().toLowerCase();
    if (!q) return true;
    return h.title.toLowerCase().includes(q) || h.url.toLowerCase().includes(q);
  });

  return (
    <div className="flex-1 flex flex-col md:flex-row min-h-0 bg-white dark:bg-[#202124] text-[#202124] dark:text-[#E8EAED] overflow-hidden">
      {/* Sidebar Navigation (chrome://settings style) */}
      <aside
        aria-label="Sekce nastavení"
        className="md:w-[256px] shrink-0 border-b md:border-b-0 border-[#DADCE0] dark:border-[#3C4043] bg-white dark:bg-[#202124] md:pt-5 md:pb-6 md:pr-3 overflow-x-auto md:overflow-y-auto"
      >
        <div className="hidden md:flex items-center gap-2.5 px-6 pb-4">
          <RavenLogo className="w-5 h-5 text-[#202124] dark:text-[#E8EAED]" />
          <h2 className="text-[19px] font-normal tracking-[-0.01em] text-[#202124] dark:text-[#E8EAED]">
            Nastavení
          </h2>
        </div>

        <nav className="flex md:flex-col gap-0.5 px-2 md:px-0">
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => onSelectSection(sec.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-4 px-4 md:pl-6 md:pr-4 py-2.5 rounded-full md:rounded-l-none md:rounded-r-full text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#E8F0FE] dark:bg-[#8AB4F8]/15 text-[#1A73E8] dark:text-[#8AB4F8]'
                    : 'text-[#5F6368] dark:text-[#9AA0A6] hover:bg-[#F1F3F4] dark:hover:bg-[#303134] hover:text-[#202124] dark:hover:text-[#E8EAED]'
                }`}
              >
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    active ? 'text-[#1A73E8] dark:text-[#8AB4F8]' : 'text-[#5F6368] dark:text-[#9AA0A6]'
                  }`}
                  aria-hidden="true"
                />
                <span>{sec.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Settings Content */}
      <main className="flex-1 overflow-y-auto px-5 sm:px-10 py-8">
        <div className="max-w-[780px]">
          {/* SECTION: ACCOUNT */}
          {activeSection === 'account' && (
            <section aria-labelledby="sec-account">
              <h1 id="sec-account" className="text-2xl font-semibold tracking-[-0.01em]">
                Účet Raven a přihlášení přes Google
              </h1>
              <p className="mt-1 text-sm text-[#5F6368] dark:text-[#9AA0A6]">
                Přihlaste se přes Google jednou a zůstaňte přihlášení v Ravenu i při otevírání Gmailu a dalších služeb Google.
              </p>

              <div className="mt-6 p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-12 h-12 rounded-full bg-[#1A73E8] text-white font-semibold text-base flex items-center justify-center shrink-0 overflow-hidden">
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
                        <UserIcon className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-base font-semibold text-[#202124] dark:text-[#E8EAED] truncate">
                        {authUser ? authUser.displayName || 'Účet Google' : 'Nepřihlášeno'}
                      </div>
                      <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6] truncate mt-0.5">
                        {authUser
                          ? authUser.email
                          : 'Vytvořte si účet přihlášením přes váš existující účet Google.'}
                      </div>
                    </div>
                  </div>

                  {authUser ? (
                    <button
                      type="button"
                      onClick={() => onSignOutGoogle?.()}
                      className="h-9 px-4 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] hover:bg-red-50 hover:border-red-300 hover:text-red-700 dark:hover:bg-red-950/35 dark:hover:text-red-300 text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
                    >
                      <LogOut className="w-4 h-4" />
                      Odhlásit se
                    </button>
                  ) : (
                    onSignInWithGoogle && (
                      <GoogleSignInButton
                        disabled={isSigningIn}
                        label={isSigningIn ? 'Přihlašuji…' : 'Přihlásit se přes Google'}
                        onClick={() => {
                          onSignInWithGoogle().catch(() => {});
                        }}
                      />
                    )
                  )}
                </div>

                {authError && (
                  <p role="alert" className="mt-4 text-xs text-red-600 dark:text-red-400">
                    {authError}
                  </p>
                )}

                <div className="mt-6 pt-5 border-t border-[#E8EAED] dark:border-[#3C4043] space-y-3 text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Trvalá přihlášení na Windows:</strong> Po přihlášení do Seznam Emailu, Alzy, Gmailu, YouTube, bankovnictví i dalších webů se v desktopové verzi Ravenu všechny cookies a relace bezpečně ukládají na disk — prohlížeč vás sám neodhlašuje ani po restartu.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Mail className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8] shrink-0 mt-0.5" />
                    <span>
                      <strong>Gmail přímo v Ravenu:</strong> Přístup ke čtení pošty se povoluje až volitelně v aplikaci Gmail, běžné přihlášení k účtu Raven ho nevyžaduje.
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigate(RAVEN_MAIL_URL, 'Gmail')}
                    className="h-9 px-4 rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] text-white text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    {authUser && !hasGmailToken ? 'Otevřít Gmail' : 'Otevřít Gmail v Ravenu'}
                  </button>
                  <a
                    href="https://mail.google.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-9 px-4 rounded-lg bg-[#F1F3F4] hover:bg-[#E8EAED] dark:bg-[#303134] dark:hover:bg-[#3C4043] text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    Otevřít mail.google.com
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Session & Token Security Diagnostics */}
              {(() => {
                const tokenStatus = getGmailTokenStatus();
                const badgeText =
                  tokenStatus.state === 'valid'
                    ? `Aktivní (${formatRemainingMinutesCs(tokenStatus.remainingSeconds)})`
                    : tokenStatus.state === 'expiring'
                      ? `Brzy vyprší (${formatRemainingMinutesCs(tokenStatus.remainingSeconds)})`
                      : 'Není aktivní';
                return (
                  <div className="mt-5 p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <KeyRound className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8]" />
                        <h2 className="text-sm font-semibold">Zabezpečení relace a přístupových tokenů</h2>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                          tokenStatus.state === 'valid'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : tokenStatus.state === 'expiring'
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : 'bg-[#F1F3F4] dark:bg-[#303134] text-[#5F6368] dark:text-[#9AA0A6]'
                        }`}
                      >
                        Gmail token: {badgeText}
                      </span>
                    </div>

                    <ul className="space-y-1.5 text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                      <li>• Přístupové tokeny Google OAuth jsou drženy <strong>výhradně v operační paměti</strong> — nikdy se neukládají do localStorage ani cookies.</li>
                      <li>• Platnost tokenu se automaticky hlídá a po vypršení nebo při přepnutí účtu se bezpečně vymaže.</li>
                      <li>• Při odhlášení Raven odešle skutečný požadavek na odvolání tokenu na servery Google (<span className="font-mono-tabular">oauth2.googleapis.com/revoke</span>).</li>
                    </ul>

                    {hasGmailToken && (
                      <button
                        type="button"
                        onClick={async () => {
                          await revokeCurrentGmailToken();
                          pushToast({ title: 'Přístupový token Gmailu odvolán', kind: 'info', durationMs: 2600 });
                        }}
                        className="h-8 px-3.5 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] hover:bg-rose-500/10 hover:text-rose-600 text-xs font-medium cursor-pointer"
                      >
                        Odvolat Gmail token hned
                      </button>
                    )}

                    <div className="pt-3 border-t border-[#E8EAED] dark:border-[#3C4043]">
                      <div className="text-xs font-semibold mb-2">Kompatibilita se službami Google</div>
                      <div className="flex flex-wrap gap-2">
                        {[
                          { label: 'Gmail', href: 'https://mail.google.com' },
                          { label: 'Kalendář', href: 'https://calendar.google.com' },
                          { label: 'Disk', href: 'https://drive.google.com' },
                          { label: 'Kontakty', href: 'https://contacts.google.com' },
                          { label: 'Zabezpečení účtu', href: 'https://myaccount.google.com/security' },
                        ].map((link) => (
                          <a
                            key={link.label}
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-8 px-3 rounded-lg bg-[#F1F3F4] hover:bg-[#E8EAED] dark:bg-[#303134] dark:hover:bg-[#3C4043] text-xs font-medium inline-flex items-center gap-1"
                          >
                            {link.label}
                            <ExternalLink className="w-3 h-3 opacity-70" />
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </section>
          )}

          {/* SECTION: APPEARANCE */}
          {activeSection === 'appearance' && (
            <section aria-labelledby="sec-appearance">
              <h1 id="sec-appearance" className="text-2xl font-semibold tracking-[-0.01em]">
                Vzhled a tapety
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Přizpůsobte si barevný režim, pozadí nové karty, velikost písma a vzhled lišt Raven.
              </p>

              {/* Wallpaper Library Preview Card */}
              <div className="mt-6 p-5 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className="w-24 h-16 rounded-lg shrink-0 border border-[#DADCE0] dark:border-[#3C4043] overflow-hidden bg-cover bg-center bg-[#182233]"
                      style={
                        settings.customWallpaperUrl
                          ? { backgroundImage: `url("${settings.customWallpaperUrl}")` }
                          : activeWallpaper.imageUrl
                            ? { backgroundImage: `url("${activeWallpaper.imageUrl}")` }
                            : { background: activeWallpaper.cssBackground }
                      }
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#1A73E8] dark:text-[#8AB4F8]">
                        Pozadí nové karty
                      </div>
                      <div className="text-sm font-semibold text-[#202124] dark:text-[#E8EAED] truncate mt-0.5">
                        {settings.customWallpaperUrl ? 'Vlastní tapeta' : activeWallpaper.name}
                      </div>
                      <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
                        Knihovna nabízí {WALLPAPER_LIBRARY.length} tapet (fotky, města, vesmír, přechody i čisté barvy) + vlastní obrázek.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWallpaperModalOpen(true)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] text-white text-xs font-medium transition-colors cursor-pointer shrink-0"
                  >
                    <ImageIcon className="w-4 h-4" />
                    Otevřít knihovnu tapet
                  </button>
                </div>

                {/* Live Wallpaper Dim & Blur Sliders */}
                <div className="mt-5 pt-4 border-t border-[#E8EAED] dark:border-[#3C4043] grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <label className="block">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-[#202124] dark:text-[#E8EAED]">Ztmavení tapety</span>
                      <span className="font-mono-tabular text-[#5F6368] dark:text-[#9AA0A6]">
                        {settings.wallpaperDim ?? 22}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={80}
                      step={2}
                      value={settings.wallpaperDim ?? 22}
                      onChange={(e) => onUpdateSettings({ wallpaperDim: Number(e.target.value) })}
                      className="w-full accent-[#1A73E8] cursor-pointer"
                    />
                  </label>
                  <label className="block">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-[#202124] dark:text-[#E8EAED]">Rozostření tapety</span>
                      <span className="font-mono-tabular text-[#5F6368] dark:text-[#9AA0A6]">
                        {settings.wallpaperBlur ?? 0} px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={16}
                      step={1}
                      value={settings.wallpaperBlur ?? 0}
                      onChange={(e) => onUpdateSettings({ wallpaperBlur: Number(e.target.value) })}
                      className="w-full accent-[#1A73E8] cursor-pointer"
                    />
                  </label>
                </div>
              </div>

              <div className="mt-5 p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] space-y-6">
                <div>
                  <h2 className="text-sm font-semibold mb-3">Barevný režim</h2>
                  <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Barevný režim">
                    {(
                      [
                        { id: 'light', label: 'Světlý', icon: Sun },
                        { id: 'dark', label: 'Tmavý', icon: Moon },
                        { id: 'system', label: 'Podle systému', icon: Monitor },
                      ] as Array<{ id: ThemeMode; label: string; icon: typeof Sun }>
                    ).map((opt) => {
                      const Icon = opt.icon;
                      const active = settings.theme === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => onUpdateSettings({ theme: opt.id })}
                          className={`flex flex-col items-center gap-2 py-4 px-3 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                            active
                              ? 'border-[#1A73E8] dark:border-[#8AB4F8] bg-[#E8F0FE] dark:bg-[#1A73E8]/15 text-[#1A73E8] dark:text-[#8AB4F8]'
                              : 'border-[#DADCE0] dark:border-[#3C4043] text-[#5F6368] dark:text-[#9AA0A6] hover:bg-[#F8F9FA] dark:hover:bg-[#303134]'
                          }`}
                        >
                          <Icon className="w-5 h-5" aria-hidden="true" />
                          <span className="whitespace-nowrap">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Font Size Scale */}
                <div className="pt-4 border-t border-[#E8EAED] dark:border-[#3C4043]">
                  <h2 className="text-sm font-semibold mb-2.5">Velikost písma rozhraní</h2>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: 'small', label: 'Kompaktní' },
                        { id: 'normal', label: 'Standardní' },
                        { id: 'large', label: 'Větší (čitelné)' },
                      ] as Array<{ id: FontScaleOption; label: string }>
                    ).map((opt) => {
                      const active = (settings.fontScale || 'normal') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onUpdateSettings({ fontScale: opt.id })}
                          className={`py-2 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'border-[#1A73E8] dark:border-[#8AB4F8] bg-[#E8F0FE] dark:bg-[#1A73E8]/15 text-[#1A73E8] dark:text-[#8AB4F8]'
                              : 'border-[#DADCE0] dark:border-[#3C4043] text-[#5F6368] dark:text-[#9AA0A6] hover:bg-[#F8F9FA] dark:hover:bg-[#303134]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Accent Palette + Custom Hex */}
                <div className="pt-4 border-t border-[#E8EAED] dark:border-[#3C4043]">
                  <h2 className="text-sm font-semibold mb-2.5">Akcentní odstín</h2>
                  <div className="flex flex-wrap items-center gap-2">
                    {ACCENT_OPTIONS.map((opt) => {
                      const active = !settings.customAccentHex && (settings.accent || 'indigo') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onUpdateSettings({ accent: opt.id, customAccentHex: undefined })}
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'border-[#1A73E8] dark:border-[#8AB4F8] bg-[#E8F0FE] dark:bg-[#1A73E8]/15 text-[#1A73E8] dark:text-white'
                              : 'border-[#DADCE0] dark:border-[#3C4043] text-[#5F6368] dark:text-[#9AA0A6]'
                          }`}
                        >
                          <span className={`w-3.5 h-3.5 rounded-full ${opt.swatch}`} />
                          {opt.label}
                        </button>
                      );
                    })}
                    <label className="inline-flex items-center gap-2 px-3 py-1 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] text-xs font-medium cursor-pointer">
                      <input
                        type="color"
                        value={settings.customAccentHex || '#1A73E8'}
                        onChange={(e) => onUpdateSettings({ customAccentHex: e.target.value })}
                        className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
                      />
                      Vlastní barva
                    </label>
                  </div>
                </div>

                {/* UI Density */}
                <div className="pt-4 border-t border-[#E8EAED] dark:border-[#3C4043]">
                  <h2 className="text-sm font-semibold mb-2.5">Hustota rozhraní</h2>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: 'compact', label: 'Kompaktní' },
                        { id: 'comfortable', label: 'Vyvážená' },
                        { id: 'airy', label: 'Vzdušná' },
                      ] as Array<{ id: 'compact' | 'comfortable' | 'airy'; label: string }>
                    ).map((opt) => {
                      const active = (settings.uiDensity || 'comfortable') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onUpdateSettings({ uiDensity: opt.id })}
                          className={`py-2 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'border-[#1A73E8] dark:border-[#8AB4F8] bg-[#E8F0FE] dark:bg-[#1A73E8]/15 text-[#1A73E8] dark:text-[#8AB4F8]'
                              : 'border-[#DADCE0] dark:border-[#3C4043] text-[#5F6368] dark:text-[#9AA0A6] hover:bg-[#F8F9FA] dark:hover:bg-[#303134]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E8EAED] dark:border-[#3C4043] divide-y divide-[#E8EAED] dark:divide-[#3C4043]">
                  <ToggleRow
                    title="Zobrazovat lištu záložek"
                    description="Zobrazí přehlednou řádku s vašimi záložkami přímo pod adresním řádkem."
                    checked={settings.showBookmarksBar}
                    onChange={(v) => onUpdateSettings({ showBookmarksBar: v })}
                  />
                  <ToggleRow
                    title="Kompaktní horní lišta"
                    description="Zmenší svislé odsazení navigační lišty pro více prostoru pro obsah stránky."
                    checked={settings.compactChrome}
                    onChange={(v) => onUpdateSettings({ compactChrome: v })}
                  />
                  <ToggleRow
                    title="Plynulé animace rozhraní"
                    description="Zapíná animace při stahování, přepínání panelů, toast oznámeních a generování AI."
                    checked={!settings.reduceAnimations}
                    onChange={(v) => onUpdateSettings({ reduceAnimations: !v })}
                  />
                  <ToggleRow
                    title="Úsporný režim paměti"
                    description="Pozastaví neaktivní karty na pozadí, aby prohlížeč spotřebovával méně RAM a baterie."
                    checked={Boolean(settings.memorySaver)}
                    onChange={(v) => onUpdateSettings({ memorySaver: v })}
                  />
                </div>
              </div>
            </section>
          )}

          {/* SECTION: SEARCH */}
          {activeSection === 'search' && (
            <section aria-labelledby="sec-search">
              <h1 id="sec-search" className="text-2xl font-semibold tracking-[-0.01em]">
                Vyhledávání a Raven AI
              </h1>
              <p className="mt-1 text-sm text-[#5F6368] dark:text-[#9AA0A6]">
                Plné vyhledávání napříč celým internetem doplněné o praktický Raven AI přehled.
              </p>

              <div className="mt-6 p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] space-y-5">
                <div>
                  <label htmlFor="search-engine-select" className="block text-sm font-semibold mb-1.5">
                    Výchozí vyhledávač
                  </label>
                  <select
                    id="search-engine-select"
                    value={settings.searchEngine}
                    onChange={(e) =>
                      onUpdateSettings({ searchEngine: e.target.value as SearchEngineOption })
                    }
                    className="w-full h-10 px-3 rounded-lg bg-[#F8F9FA] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-sm focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                  >
                    <option value="raven-hybrid">Raven (Plný webový index + Raven AI přehled)</option>
                    <option value="raven-wikipedia">Raven (Wikipedie OpenSearch API)</option>
                    <option value="google">Google (otevřít přímo)</option>
                    <option value="seznam">Seznam.cz (otevřít přímo)</option>
                    <option value="duckduckgo">DuckDuckGo (otevřít přímo)</option>
                  </select>
                </div>

                <div className="pt-2 border-t border-[#E8EAED] dark:border-[#3C4043] divide-y divide-[#E8EAED] dark:divide-[#3C4043]">
                  <ToggleRow
                    title="Zobrazovat Raven AI přehled u výsledků"
                    description="Nad výsledky vyhledávání zobrazí praktickou a jasnou odpověď na váš dotaz s klíčovými body."
                    checked={settings.showAiOverview !== false}
                    onChange={(v) => onUpdateSettings({ showAiOverview: v })}
                  />
                  <ToggleRow
                    title="Našeptávač při psaní"
                    description="Zobrazuje aktuální návrhy dotazů a shody ze záložek při psaní do vyhledávacího pole."
                    checked={settings.enableSuggestions}
                    onChange={(v) => onUpdateSettings({ enableSuggestions: v })}
                  />
                  <ToggleRow
                    title="Otevírat výsledky vyhledávání v novém panelu"
                    description="Kliknutí na výsledek otevře webovou stránku v nové kartě Raven a ponechá seznam výsledků otevřený."
                    checked={Boolean(settings.openSearchResultsInNewTab)}
                    onChange={(v) => onUpdateSettings({ openSearchResultsInNewTab: v })}
                  />
                  <ToggleRow
                    title="Bezpečné vyhledávání (SafeSearch)"
                    description="Preferuje rodinně bezpečné výsledky a filtruje nevhodný obsah."
                    checked={settings.safeSearch !== false}
                    onChange={(v) => onUpdateSettings({ safeSearch: v })}
                  />
                </div>

                {/* AI Overview Style & Voice Search Language */}
                <div className="pt-4 border-t border-[#E8EAED] dark:border-[#3C4043] grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="ai-style-select" className="block text-sm font-semibold mb-1.5">
                      Styl Raven AI přehledu
                    </label>
                    <select
                      id="ai-style-select"
                      value={settings.aiOverviewStyle || 'concise'}
                      onChange={(e) =>
                        onUpdateSettings({ aiOverviewStyle: e.target.value as AiOverviewStyle })
                      }
                      className="w-full h-10 px-3 rounded-lg bg-[#F8F9FA] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-sm focus:outline-none focus:border-[#1A73E8]"
                    >
                      <option value="concise">Stručný (jako Google)</option>
                      <option value="detailed">Podrobný s kontextem</option>
                      <option value="bullets">V bodech (rychlý přehled)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="voice-lang-select" className="block text-sm font-semibold mb-1.5">
                      Jazyk hlasového vyhledávání
                    </label>
                    <select
                      id="voice-lang-select"
                      value={settings.voiceLang || 'cs-CZ'}
                      onChange={(e) => onUpdateSettings({ voiceLang: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg bg-[#F8F9FA] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-sm focus:outline-none focus:border-[#1A73E8]"
                    >
                      <option value="cs-CZ">Čeština (cs-CZ)</option>
                      <option value="sk-SK">Slovenština (sk-SK)</option>
                      <option value="en-US">Angličtina (en-US)</option>
                      <option value="de-DE">Němčina (de-DE)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="mt-5 p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                <h2 className="text-sm font-semibold mb-3">Připojené živé vyhledávací zdroje</h2>
                <dl className="divide-y divide-[#E8EAED] dark:divide-[#3C4043] text-xs">
                  {[
                    {
                      name: 'Raven Web Index (živé vyhledávání napříč celým webem se stránkováním)',
                      active: true,
                    },
                    {
                      name: 'Raven AI přehled (praktické odpovědi a shrnutí tématu)',
                      active: providers ? providers.googleSearchGrounding : true,
                    },
                    {
                      name: 'Wikipedie API (doplňkový encyklopedický panel)',
                      active: providers ? providers.wikipediaApi : true,
                    },
                    {
                      name: 'Wikimedia Commons API (obrázky)',
                      active: providers ? providers.wikimediaCommonsImages : true,
                    },
                    {
                      name: 'OpenStreetMap Nominatim API (mapy)',
                      active: providers ? providers.openStreetMapNominatim : true,
                    },
                    {
                      name: 'DuckDuckGo Autocomplete (našeptávač)',
                      active: providers ? providers.duckDuckGoAutocomplete : true,
                    },
                  ].map((row) => (
                    <div key={row.name} className="py-2.5 flex items-center justify-between gap-4">
                      <dt className="text-[#5F6368] dark:text-[#9AA0A6]">{row.name}</dt>
                      <dd
                        className={`font-medium whitespace-nowrap ${
                          row.active
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-[#9AA0A6]'
                        }`}
                      >
                        {row.active ? 'Aktivní' : 'Připraveno k napojení'}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>
          )}

          {/* SECTION: HOME */}
          {activeSection === 'home' && (
            <section aria-labelledby="sec-home">
              <h1 id="sec-home" className="text-2xl font-semibold tracking-[-0.01em]">
                Domovská stránka
              </h1>
              <p className="mt-1 text-sm text-[#5F6368] dark:text-[#9AA0A6]">
                Nastavte si, co se má zobrazit po otevření nové karty v prohlížeči Raven.
              </p>

              <div className="mt-6 p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] divide-y divide-[#E8EAED] dark:divide-[#3C4043]">
                <div className="pb-4">
                  <label htmlFor="startup-select" className="block text-sm font-semibold mb-1.5">
                    Po spuštění a restartu
                  </label>
                  <select
                    id="startup-select"
                    value={settings.startupBehavior || 'restore-last'}
                    onChange={(e) =>
                      onUpdateSettings({ startupBehavior: e.target.value as StartupBehavior })
                    }
                    className="w-full h-10 px-3 rounded-lg bg-[#F8F9FA] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-sm focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                  >
                    <option value="restore-last">Pokračovat, kde jste skončili (obnovit panely)</option>
                    <option value="home">Otevřít domovskou stránku Raven</option>
                    <option value="specific-pages">Otevřít konkrétní stránky (upravit ve Speciálních)</option>
                    <option value="raven-ai">Otevřít přímo Raven AI chat</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => onSelectSection('special')}
                    className="mt-2 text-xs font-medium text-[#1A73E8] dark:text-[#8AB4F8] hover:underline cursor-pointer"
                  >
                    Další volby spuštění a speciální funkce →
                  </button>
                </div>

                <ToggleRow
                  title="Zobrazit oblíbené služby"
                  description="Zobrazí pod vyhledávacím polem rychlé zástupce na vaše oblíbené weby a aplikace Raven."
                  checked={settings.showFavoritesOnHome}
                  onChange={(v) => onUpdateSettings({ showFavoritesOnHome: v })}
                />
                <ToggleRow
                  title="Widget Raven Počasí vpravo dole"
                  description="Zobrazí aktuální teplotu podle vaší polohy s proklikem do aplikace Raven Počasí."
                  checked={settings.showWeatherOnHome !== false}
                  onChange={(v) => onUpdateSettings({ showWeatherOnHome: v })}
                />
                <ToggleRow
                  title="Tlačítko Aplikace Raven vpravo nahoře"
                  description="Rychlý spouštěč pro Raven Počasí, Raven AI, Raven Kalendář, Raven Disk a Raven Překladač."
                  checked={settings.showAppLauncherOnHome !== false}
                  onChange={(v) => onUpdateSettings({ showAppLauncherOnHome: v })}
                />
                <ToggleRow
                  title="Zobrazit slogan pod logem"
                  description="Zobrazí decentní podtitul „Internet. Bez zbytečností.“ na domovské obrazovce."
                  checked={settings.showSloganOnHome}
                  onChange={(v) => onUpdateSettings({ showSloganOnHome: v })}
                />
                <div className="py-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="clock-format-select" className="block text-sm font-medium mb-1.5">
                      Formát času ve widgetech
                    </label>
                    <select
                      id="clock-format-select"
                      value={settings.clock24h === false ? '12' : '24'}
                      onChange={(e) => onUpdateSettings({ clock24h: e.target.value === '24' })}
                      className="w-full h-9 px-3 rounded-lg bg-[#F8F9FA] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-xs"
                    >
                      <option value="24">24hodinový (14:30)</option>
                      <option value="12">12hodinový (2:30 PM)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="weather-unit-select" className="block text-sm font-medium mb-1.5">
                      Jednotka teploty
                    </label>
                    <select
                      id="weather-unit-select"
                      value={settings.weatherUnit || 'C'}
                      onChange={(e) =>
                        onUpdateSettings({ weatherUnit: e.target.value === 'F' ? 'F' : 'C' })
                      }
                      className="w-full h-9 px-3 rounded-lg bg-[#F8F9FA] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-xs"
                    >
                      <option value="C">Stupně Celsia (°C)</option>
                      <option value="F">Stupně Fahrenheita (°F)</option>
                    </select>
                  </div>
                </div>
                <div className="pt-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium">Výchozí oblíbené služby</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Obnoví výchozí pětici zástupců (YouTube, Seznam.cz, Wikipedie, ČT24, GitHub).
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onResetDefaultFavorites}
                    className="px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Obnovit výchozí
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* SECTION: SPECIAL FEATURES & STARTUP */}
          {activeSection === 'special' && (
            <SpecialSettingsSection
              settings={settings}
              privacyStats={privacyStats}
              tabs={tabs}
              bookmarksCount={bookmarks.length}
              historyCount={history.length}
              onUpdateSettings={onUpdateSettings}
              onTriggerPanicShield={onTriggerPanicShield}
              onExportDiagnostics={onExportDiagnostics}
            />
          )}

          {/* SECTION: NEWS CUSTOMIZATION */}
          {activeSection === 'news' && (
            <section aria-labelledby="sec-news">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 id="sec-news" className="text-2xl font-semibold tracking-[-0.01em]">
                    Zprávy a obsah
                  </h1>
                  <p className="mt-1 text-sm text-[#5F6368] dark:text-[#9AA0A6]">
                    Vyberte si přesně, jaké rubriky a zdroje chcete číst v Raven Zprávách i ve widgetu na nové kartě.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(RAVEN_NEWS_URL, 'Zprávy')}
                  className="h-9 px-4 rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Newspaper className="w-3.5 h-3.5" />
                  Otevřít Raven Zprávy
                </button>
              </div>

              <div className="mt-6 p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                <h2 className="text-sm font-semibold mb-1">Zobrazované rubriky</h2>
                <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mb-4">
                  Zrušené rubriky se nebudou zobrazovat v hlavním přehledu zpráv.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {NEWS_CATEGORY_OPTIONS.map((cat) => {
                    const activeCats =
                      settings.newsCategories && settings.newsCategories.length > 0
                        ? settings.newsCategories
                        : NEWS_CATEGORY_OPTIONS.map((c) => c.id);
                    const checked = activeCats.includes(cat.id);
                    return (
                      <label
                        key={cat.id}
                        className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border text-sm cursor-pointer transition-colors ${
                          checked
                            ? 'border-[#1A73E8]/50 bg-[#E8F0FE]/60 dark:bg-[#1A73E8]/15 text-[#174EA6] dark:text-[#A8C7FA]'
                            : 'border-[#DADCE0] dark:border-[#3C4043] text-[#5F6368] dark:text-[#9AA0A6]'
                        }`}
                      >
                        <span className="font-medium">{cat.label}</span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const next = checked
                              ? activeCats.filter((id) => id !== cat.id)
                              : [...activeCats, cat.id];
                            if (next.length === 0) return;
                            onUpdateSettings({ newsCategories: next });
                          }}
                          className="h-4 w-4 accent-[#1A73E8] rounded cursor-pointer"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Muted Keywords */}
              <div className="mt-5 p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                <h2 className="text-sm font-semibold mb-1">Ztlumená klíčová slova</h2>
                <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mb-3">
                  Články obsahující tato slova v titulku nebo popisku se ve vašich zprávách automaticky skryjí.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const kw = newsKeywordDraft.trim().toLowerCase();
                    if (kw.length < 2) return;
                    const current = settings.newsBlockedKeywords || [];
                    if (!current.includes(kw)) {
                      onUpdateSettings({ newsBlockedKeywords: [...current, kw] });
                    }
                    setNewsKeywordDraft('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={newsKeywordDraft}
                    onChange={(e) => setNewsKeywordDraft(e.target.value)}
                    placeholder="Např. kryptoměny, bulvár, hokej…"
                    className="flex-1 h-9 px-3 rounded-lg bg-[#F1F3F4] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-xs focus:outline-none focus:border-[#1A73E8]"
                  />
                  <button
                    type="submit"
                    className="h-9 px-4 rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] text-white text-xs font-medium cursor-pointer"
                  >
                    Přidat
                  </button>
                </form>
                {(settings.newsBlockedKeywords || []).length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(settings.newsBlockedKeywords || []).map((kw) => (
                      <button
                        key={kw}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            newsBlockedKeywords: (settings.newsBlockedKeywords || []).filter((k) => k !== kw),
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs font-medium cursor-pointer hover:bg-rose-500/20"
                      >
                        {kw} ×
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h2 className="text-sm font-semibold">Povolené zdroje zpráv ({NEWS_SOURCE_OPTIONS.length})</h2>
                    <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                      Rychlé předvolby nebo ruční výběr médií, která chcete sledovat.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {NEWS_SOURCE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        const nextBlocked =
                          preset.allowed === 'all'
                            ? []
                            : NEWS_SOURCE_OPTIONS.filter((s) => !preset.allowed.includes(s));
                        onUpdateSettings({ newsBlockedSources: nextBlocked });
                        pushToast({ title: `Zprávy: ${preset.label}`, kind: 'success', durationMs: 2000 });
                      }}
                      className="px-2.5 py-1 rounded-full border border-[#DADCE0] dark:border-[#3C4043] hover:border-[#1A73E8] hover:text-[#1A73E8] text-xs font-medium cursor-pointer transition"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 divide-y divide-[#E8EAED] dark:divide-[#3C4043]">
                  {NEWS_SOURCE_OPTIONS.map((source) => {
                    const blocked = settings.newsBlockedSources || [];
                    const isAllowed = !blocked.includes(source);
                    return (
                      <label
                        key={source}
                        className="flex items-center justify-between gap-4 py-2.5 text-sm cursor-pointer"
                      >
                        <span className="font-medium text-[#202124] dark:text-[#E8EAED] truncate">{source}</span>
                        <input
                          type="checkbox"
                          checked={isAllowed}
                          onChange={() => {
                            const nextBlocked = isAllowed
                              ? [...blocked, source]
                              : blocked.filter((s) => s !== source);
                            onUpdateSettings({ newsBlockedSources: nextBlocked });
                          }}
                          className="h-4 w-4 accent-[#1A73E8] rounded cursor-pointer shrink-0"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* SECTION: CHROME WEB STORE EXTENSIONS */}
          {activeSection === 'extensions' && (
            <section aria-labelledby="sec-extensions">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 id="sec-extensions" className="text-2xl font-semibold tracking-[-0.01em]">
                    Rozšíření (Chrome Web Store)
                  </h1>
                  <p className="mt-1 text-sm text-[#5F6368] dark:text-[#9AA0A6]">
                    Vložte odkaz z Chrome Web Store nebo 32znakové ID rozšíření.
                  </p>
                </div>
                <a
                  href="https://chromewebstore.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-4 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] bg-white dark:bg-[#292A2D] hover:bg-[#F1F3F4] dark:hover:bg-[#303134] text-xs font-medium inline-flex items-center gap-1.5"
                >
                  Otevřít Chrome Web Store
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="mt-6 p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleInstallExtension(extInput);
                  }}
                  className="space-y-3"
                >
                  <label htmlFor="chrome-ext-input" className="block text-sm font-semibold">
                    Nainstalovat z Chrome Web Store
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      id="chrome-ext-input"
                      type="text"
                      value={extInput}
                      onChange={(e) => setExtInput(e.target.value)}
                      placeholder="https://chromewebstore.google.com/detail/... nebo ID"
                      className="flex-1 h-10 px-3.5 rounded-lg bg-[#F8F9FA] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-sm font-mono-tabular focus:outline-none focus:border-[#1A73E8]"
                    />
                    <button
                      type="submit"
                      disabled={extBusy}
                      className="h-10 px-5 rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      {extBusy ? 'Instaluji…' : 'Nainstalovat'}
                    </button>
                  </div>
                  {extMessage && (
                    <p
                      role="status"
                      className={`text-xs ${
                        extMessage.type === 'ok'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {extMessage.text}
                    </p>
                  )}
                  {!desktop && (
                    <p className="text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                      V prohlížeči se rozšíření uloží do seznamu; přímo se spouští ve Windows aplikaci Raven.
                    </p>
                  )}
                </form>
              </div>

              {/* Step-by-step install guide */}
              <div className="mt-5 p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] space-y-3">
                <h2 className="text-sm font-semibold">Jak nainstalovat rozšíření z Chrome Web Store</h2>
                <ol className="space-y-2 text-xs text-[#5F6368] dark:text-[#9AA0A6] leading-relaxed list-decimal list-inside">
                  <li>
                    Otevřete <strong className="text-[#202124] dark:text-[#E8EAED]">chromewebstore.google.com</strong> a vyberte požadované rozšíření.
                  </li>
                  <li>
                    Zkopírujte celou adresu z adresního řádku (nebo jen 32znakové ID na konci odkazu, např. <code className="font-mono-tabular px-1 py-0.5 rounded bg-[#F1F3F4] dark:bg-[#202124]">ddkjiahejlhfcafbddmgiahcphecmpfh</code>).
                  </li>
                  <li>
                    Vložte odkaz nebo ID do pole výše a klikněte na <strong className="text-[#202124] dark:text-[#E8EAED]">Nainstalovat</strong> (nebo klikněte na <strong className="text-[#202124] dark:text-[#E8EAED]">Přidat</strong> u doporučených níže).
                  </li>
                </ol>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-[11.5px]">
                  <div className="p-3 rounded-lg bg-[#F8F9FA] dark:bg-[#202124] border border-[#E8EAED] dark:border-[#3C4043]">
                    <div className="font-semibold text-[#202124] dark:text-[#E8EAED]">Ve webové verzi</div>
                    <p className="mt-0.5 text-[#5F6368] dark:text-[#9AA0A6]">
                      Rozšíření se uloží do vašeho seznamu — běžný prohlížeč z bezpečnostních důvodů nedovoluje webu spouštět externí <code className="font-mono-tabular">.crx</code> balíčky.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#E8F0FE]/60 dark:bg-[#1A73E8]/15 border border-[#BFD7FB] dark:border-[#1A73E8]/30">
                    <div className="font-semibold text-[#174EA6] dark:text-[#8AB4F8]">V aplikaci Raven pro Windows (.exe)</div>
                    <p className="mt-0.5 text-[#174EA6]/90 dark:text-[#AECBFA]">
                      Raven balíček <code className="font-mono-tabular">.crx</code> stáhne, rozbalí a automaticky načte přímo do jádra Chromium. Nejlépe fungují skriptová rozšíření (uBlock Origin Lite, Dark Reader, SponsorBlock, Privacy Badger).
                    </p>
                  </div>
                </div>
              </div>

              {/* Installed Extensions */}
              <div className="mt-5 p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                <h2 className="text-sm font-semibold mb-3">
                  Nainstalovaná rozšíření ({installedExtensions.length})
                </h2>
                {installedExtensions.length === 0 ? (
                  <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] py-3">
                    Zatím nemáte žádná rozšíření. Vyberte některé z doporučených níže nebo vložte odkaz z Chrome Web Store.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E8EAED] dark:divide-[#3C4043]">
                    {installedExtensions.map((ext) => (
                      <li key={ext.id} className="py-3.5 flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-[#202124] dark:text-[#E8EAED] truncate">
                              {ext.name}
                            </span>
                            {ext.version && (
                              <span className="text-[11px] font-mono-tabular text-[#5F6368] dark:text-[#9AA0A6]">
                                {ext.version}
                              </span>
                            )}
                          </div>
                          {ext.description && (
                            <p className="mt-0.5 text-xs text-[#5F6368] dark:text-[#9AA0A6] line-clamp-2">
                              {ext.description}
                            </p>
                          )}
                          <div className="mt-1 flex items-center gap-2 text-[10.5px] font-mono-tabular text-[#9AA0A6]">
                            <span className="truncate">ID: {ext.id}</span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(ext.id).catch(() => {});
                                setExtMessage({ type: 'ok', text: `ID ${ext.id.slice(0, 8)}… zkopírováno.` });
                              }}
                              className="text-[#1A73E8] dark:text-[#8AB4F8] hover:underline font-sans cursor-pointer shrink-0"
                            >
                              Kopírovat ID
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleToggleExtension(ext)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                              ext.enabled
                                ? 'bg-[#E8F0FE] dark:bg-[#1A73E8]/20 text-[#1A73E8] dark:text-[#8AB4F8]'
                                : 'bg-[#F1F3F4] dark:bg-[#303134] text-[#5F6368] dark:text-[#9AA0A6]'
                            }`}
                          >
                            {ext.enabled ? 'Aktivní' : 'Vypnuto'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRemoveExtension(ext.id)}
                            aria-label={`Odstranit rozšíření ${ext.name}`}
                            className="p-1.5 text-[#5F6368] hover:text-red-600 dark:hover:text-red-400 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Curated Chrome Web Store Catalog */}
              <div className="mt-5 p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                <h2 className="text-sm font-semibold mb-3">
                  Doporučená rozšíření ({CURATED_CHROME_EXTENSIONS.length})
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {CURATED_CHROME_EXTENSIONS.map((item) => {
                    const alreadyAdded = installedExtensions.some((e) => e.id === item.id);
                    return (
                      <div
                        key={item.id}
                        className="p-4 rounded-xl bg-[#F8F9FA] dark:bg-[#202124] border border-[#E8EAED] dark:border-[#3C4043] flex flex-col gap-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#202124] dark:text-[#E8EAED] truncate">
                              {item.name}
                            </div>
                            <div className="text-[11px] text-[#1A73E8] dark:text-[#8AB4F8] font-medium">
                              {item.category} · {item.badge}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={extBusy || alreadyAdded}
                            onClick={() =>
                              void handleInstallExtension(item.id, {
                                name: item.name,
                                description: item.description,
                              })
                            }
                            className={`px-3 py-1 rounded-lg text-xs font-medium shrink-0 cursor-pointer transition-colors ${
                              alreadyAdded
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 cursor-default'
                                : 'bg-[#1A73E8] hover:bg-[#1765CC] text-white disabled:opacity-60'
                            }`}
                          >
                            {alreadyAdded ? 'Přidáno' : 'Přidat'}
                          </button>
                        </div>
                        <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] leading-relaxed flex-1">
                          {item.description}
                        </p>
                        <div className="flex items-center justify-between gap-2 pt-1 text-[10.5px]">
                          <a
                            href={item.storeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#5F6368] hover:text-[#1A73E8] dark:text-[#9AA0A6] dark:hover:text-[#8AB4F8]"
                          >
                            Otevřít ve Store
                            <ExternalLink className="w-3 h-3" />
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(item.id).catch(() => {});
                              setExtMessage({ type: 'ok', text: `ID rozšíření ${item.name} zkopírováno.` });
                            }}
                            className="font-mono-tabular text-[#9AA0A6] hover:text-[#1A73E8] cursor-pointer"
                          >
                            Kopírovat ID
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* SECTION: BOOKMARKS */}
          {activeSection === 'bookmarks' && (
            <section aria-labelledby="sec-bookmarks">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 id="sec-bookmarks" className="text-2xl font-semibold tracking-[-0.01em]">
                    Záložky
                  </h1>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Správa uložených webových stránek ({bookmarks.length}).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onTriggerExportBookmarks}
                  className="px-3.5 py-2 text-xs font-medium rounded-xl border border-[#DADCE0] dark:border-[#3C4043] bg-white dark:bg-[#292A2D] hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Exportovat JSON
                </button>
              </div>

              {/* Add Bookmark Form */}
              <form
                onSubmit={handleAddBookmarkSubmit}
                className="mt-6 p-5 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]"
              >
                <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-3">
                  Přidat novou záložku
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <input
                    type="text"
                    value={newBmTitle}
                    onChange={(e) => setNewBmTitle(e.target.value)}
                    placeholder="Název stránky"
                    aria-label="Název nové záložky"
                    className="sm:col-span-4 h-9 px-3 rounded-xl bg-[#F1F3F4] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-sm focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                  />
                  <input
                    type="text"
                    value={newBmUrl}
                    onChange={(e) => setNewBmUrl(e.target.value)}
                    placeholder="https://example.cz"
                    aria-label="URL nové záložky"
                    className="sm:col-span-5 h-9 px-3 rounded-xl bg-[#F1F3F4] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-sm font-mono-tabular focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-3 h-9 px-3 rounded-xl bg-[#1A73E8] hover:bg-[#1765CC] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Přidat
                  </button>
                </div>
                {bmError && (
                  <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">
                    {bmError}
                  </p>
                )}
              </form>

              <div className="mt-5">
                <input
                  type="search"
                  value={bookmarkFilter}
                  onChange={(e) => setBookmarkFilter(e.target.value)}
                  placeholder="Filtrovat záložky…"
                  aria-label="Filtrovat záložky"
                  className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] text-sm focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                />
              </div>

              <div className="mt-4 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] overflow-hidden">
                {filteredBookmarks.length === 0 ? (
                  <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    Žádné záložky neodpovídají filtru.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E8EAED] dark:divide-[#3C4043]">
                    {filteredBookmarks.map((bm) => (
                      <li
                        key={bm.id}
                        className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onNavigate(bm.url, bm.title)}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate hover:text-[#1A73E8] dark:hover:text-[#8AB4F8]">
                            {bm.title}
                          </div>
                          <div className="text-xs text-slate-400 font-mono-tabular truncate">
                            {bm.url}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBookmark(bm.id)}
                          aria-label={`Smazat záložku ${bm.title}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}

          {/* SECTION: HISTORY */}
          {activeSection === 'history' && (
            <section aria-labelledby="sec-history">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 id="sec-history" className="text-2xl font-semibold tracking-[-0.01em]">
                    Historie prohlížení
                  </h1>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Záznamy z běžných panelů (anonymní panely se do historie nikdy neukládají).
                  </p>
                </div>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearHistory}
                    className="px-3.5 py-2 text-xs font-medium rounded-xl text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 hover:bg-red-100 dark:hover:bg-red-950/80 transition-colors cursor-pointer"
                  >
                    Vymazat celou historii
                  </button>
                )}
              </div>

              <div className="mt-6">
                <input
                  type="search"
                  value={historyFilter}
                  onChange={(e) => setHistoryFilter(e.target.value)}
                  placeholder="Hledat v historii…"
                  aria-label="Hledat v historii"
                  className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] text-sm focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                />
              </div>

              <div className="mt-4 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] overflow-hidden">
                {filteredHistory.length === 0 ? (
                  <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    Historie prohlížení je prázdná.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E8EAED] dark:divide-[#3C4043]">
                    {filteredHistory.map((item) => (
                      <li
                        key={item.id}
                        className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onNavigate(item.url, item.title)}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate hover:text-[#1A73E8] dark:hover:text-[#8AB4F8]">
                            {item.title}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                            <span className="font-mono-tabular truncate">{formatDomain(item.url)}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular whitespace-nowrap shrink-0">
                              {formatDateTime(item.visitedAt)}
                            </span>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteHistoryItem(item.id)}
                          aria-label={`Odstranit z historie: ${item.title}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}

          {/* SECTION: PRIVACY & SECURITY */}
          {activeSection === 'privacy' && (
            <section aria-labelledby="sec-privacy">
              <h1 id="sec-privacy" className="text-2xl font-semibold tracking-[-0.01em]">
                Soukromí a bezpečnost
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Blokování reklam, sledovacích skriptů a oprávnění stránek.
              </p>

              {/* Active Safeguards */}
              <div className="mt-7 p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] divide-y divide-[#E8EAED] dark:divide-[#3C4043]">
                <div className="pb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold">Aktivní ochrany v Raven</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono-tabular">
                      Reklamy: {privacyStats.adsBlocked || 0} · Sledovače: {privacyStats.trackersBlocked} · Parametry:{' '}
                      {privacyStats.trackingParamsStripped} · Phishing: {privacyStats.phishingWarningsShown}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('http://seznam-login-verify.xyz/auth')}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#DADCE0] dark:border-[#3C4043] hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                    Otestovat ochranu před phishingem
                  </button>
                </div>

                <ToggleRow
                  title="Blokování reklam (AdBlock)"
                  description="Blokuje reklamní sítě (včetně českých Sklik / iMedia / R2B2), reklamní bannery i prázdné boxy na webech."
                  checked={settings.blockAds !== false}
                  onChange={(v) =>
                    onUpdateSettings({
                      blockAds: v,
                      adBlockMode: v ? (settings.adBlockMode === 'off' ? 'standard' : settings.adBlockMode || 'standard') : 'off',
                    })
                  }
                />

                <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <label htmlFor="adblock-mode-select" className="block text-sm font-medium">
                      Režim blokování reklam
                    </label>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Agresivní režim zablokuje i další reklamní skripty a měřicí pixely třetích stran.
                    </span>
                  </div>
                  <select
                    id="adblock-mode-select"
                    value={settings.blockAds === false ? 'off' : settings.adBlockMode || 'standard'}
                    onChange={(e) => {
                      const mode = e.target.value as AdBlockMode;
                      onUpdateSettings({ adBlockMode: mode, blockAds: mode !== 'off' });
                    }}
                    className="h-9 px-3 rounded-xl bg-[#F1F3F4] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-xs shrink-0 focus:outline-none focus:border-[#1A73E8]"
                  >
                    <option value="standard">Standardní (doporučeno)</option>
                    <option value="aggressive">Agresivní (maximum ochrany)</option>
                    <option value="off">Vypnuto</option>
                  </select>
                </div>

                <div className="py-4 space-y-2.5">
                  <div className="text-sm font-medium">Výjimky z blokování reklam (allowlist)</div>
                  <form onSubmit={handleAddAllowlistHost} className="flex gap-2">
                    <input
                      type="text"
                      value={allowlistInput}
                      onChange={(e) => setAllowlistInput(e.target.value)}
                      placeholder="např. alza.cz"
                      className="flex-1 h-9 px-3 rounded-lg bg-[#F1F3F4] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-xs font-mono-tabular focus:outline-none focus:border-[#1A73E8]"
                    />
                    <button
                      type="submit"
                      className="h-9 px-3.5 rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] text-white text-xs font-medium cursor-pointer shrink-0"
                    >
                      Přidat web
                    </button>
                  </form>
                  {(settings.adBlockAllowlist || []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(settings.adBlockAllowlist || []).map((host) => (
                        <span
                          key={host}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F1F3F4] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-xs font-mono-tabular"
                        >
                          {host}
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSettings({
                                adBlockAllowlist: (settings.adBlockAllowlist || []).filter((h) => h !== host),
                              })
                            }
                            aria-label={`Odebrat ${host} z výjimek`}
                            className="text-[#5F6368] hover:text-red-600 cursor-pointer"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <ToggleRow
                  title="Blokování sledovacích skriptů"
                  description={
                    desktop
                      ? 'Blokuje analytické a reklamní skripty ještě před stažením.'
                      : 'Aktivní naplno v aplikaci Raven pro Windows.'
                  }
                  checked={settings.blockTrackers}
                  onChange={(v) => onUpdateSettings({ blockTrackers: v })}
                />

                <ToggleRow
                  title="Pouze šifrované připojení (HTTPS-Only)"
                  description="Upřednostní zabezpečený protokol HTTPS a upozorní na nezabezpečené HTTP stránky."
                  checked={settings.httpsOnly !== false}
                  onChange={(v) => onUpdateSettings({ httpsOnly: v })}
                />

                <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <label htmlFor="dns-provider-select" className="block text-sm font-medium">
                      Zabezpečené DNS (DNS over HTTPS)
                    </label>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Šifrované DNS dotazy pro vyšší soukromí a rychlost odezvy.
                    </span>
                  </div>
                  <select
                    id="dns-provider-select"
                    value={settings.dnsProvider || 'cloudflare'}
                    onChange={(e) =>
                      onUpdateSettings({ dnsProvider: e.target.value as DnsProvider })
                    }
                    className="h-9 px-3 rounded-xl bg-[#F1F3F4] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-xs shrink-0 focus:outline-none focus:border-[#1A73E8]"
                  >
                    <option value="cloudflare">Cloudflare (1.1.1.1 — rychlé)</option>
                    <option value="quad9">Quad9 (9.9.9.9 — bezpečnost)</option>
                    <option value="adguard">AdGuard DNS (blokování reklam)</option>
                    <option value="system">Výchozí DNS systému</option>
                  </select>
                </div>

                <ToggleRow
                  title="Ochrana před phishingem"
                  description="Před načtením stránky kontroluje napodobeniny domén, Punycode (IDN), přímé IP adresy a vložené přihlašovací řetězce."
                  checked={settings.phishingProtection}
                  onChange={(v) => onUpdateSettings({ phishingProtection: v })}
                />
                <ToggleRow
                  title="Automatické odstraňování sledovacích parametrů z URL"
                  description="Před otevřením odkazu automaticky odstraňuje sledovací parametry (utm_*, fbclid, gclid, yclid a další)."
                  checked={settings.stripTrackingParams}
                  onChange={(v) => onUpdateSettings({ stripTrackingParams: v })}
                />
                <ToggleRow
                  title="Vymazat historii při ukončení relace"
                  description="Neukládá historii prohlížení do trvalého lokálního úložiště mezi relacemi."
                  checked={settings.clearHistoryOnExit}
                  onChange={(v) => onUpdateSettings({ clearHistoryOnExit: v })}
                />

                {/* Cookies Policy */}
                <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <label htmlFor="cookies-policy-select" className="block text-sm font-medium">
                      Správa cookies
                    </label>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Nastavení preferované politiky cookies (plné vynucení přes Chromium network stack v desktopové verzi).
                    </span>
                  </div>
                  <select
                    id="cookies-policy-select"
                    value={settings.cookiesPolicy}
                    onChange={(e) =>
                      onUpdateSettings({
                        cookiesPolicy: e.target.value as BrowserSettings['cookiesPolicy'],
                      })
                    }
                    className="h-9 px-3 rounded-xl bg-[#F1F3F4] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-xs shrink-0 focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                  >
                    <option value="block-third-party">Blokovat cookies třetích stran</option>
                    <option value="standard">Povolit všechny cookies</option>
                    <option value="block-all">Blokovat všechny cookies</option>
                  </select>
                </div>

                {/* Clear Data Actions */}
                <div className="pt-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium">Vymazat data prohlížení</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Odstraní historii, stažené položky a lokální data relace.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllSiteData();
                      setDataClearedMessage('Historie, seznam stahování a data relace byla vymazána.');
                    }}
                    className="px-3.5 py-2 text-xs font-medium rounded-xl text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 hover:bg-red-100 dark:hover:bg-red-950/80 transition-colors cursor-pointer"
                  >
                    Vymazat data nyní
                  </button>
                </div>
                {dataClearedMessage && (
                  <p className="pt-3 text-xs text-emerald-700 dark:text-emerald-400">
                    {dataClearedMessage}
                  </p>
                )}
              </div>

              {/* Site Permissions */}
              <div className="mt-5 p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                <h2 className="text-sm font-semibold mb-1">Oprávnění webových stránek</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  Výchozí zásady přístupu webů k zařízením a funkcím prohlížeče.
                </p>
                <div className="divide-y divide-[#E8EAED] dark:divide-[#3C4043] text-sm">
                  {(
                    [
                      { key: 'location', label: 'Poloha' },
                      { key: 'camera', label: 'Kamera' },
                      { key: 'microphone', label: 'Mikrofon' },
                      { key: 'notifications', label: 'Oznámení' },
                    ] as Array<{ key: 'location' | 'camera' | 'microphone' | 'notifications'; label: string }>
                  ).map((perm) => (
                    <div key={perm.key} className="py-3 flex items-center justify-between gap-4">
                      <label htmlFor={`perm-${perm.key}`} className="text-slate-700 dark:text-slate-200">
                        {perm.label}
                      </label>
                      <select
                        id={`perm-${perm.key}`}
                        value={settings.permissions[perm.key]}
                        onChange={(e) =>
                          onUpdatePermission(perm.key, e.target.value as PermissionPolicy)
                        }
                        className="h-8 px-2.5 rounded-lg bg-[#F1F3F4] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-xs"
                      >
                        <option value="ask">Vždy se zeptat</option>
                        <option value="block">Blokovat</option>
                        <option value="allow">Povolit</option>
                      </select>
                    </div>
                  ))}
                  <div className="py-3 flex items-center justify-between gap-4">
                    <label htmlFor="perm-popups" className="text-slate-700 dark:text-slate-200">
                      Vyskakovací okna a přesměrování
                    </label>
                    <select
                      id="perm-popups"
                      value={settings.permissions.popups}
                      onChange={(e) =>
                        onUpdatePermission('popups', e.target.value as 'block' | 'allow')
                      }
                      className="h-8 px-2.5 rounded-lg bg-[#F1F3F4] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-xs"
                    >
                      <option value="block">Blokovat (doporučeno)</option>
                      <option value="allow">Povolit</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Desktop Security Info */}
              {!desktop && (
                <div className="mt-5 p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                  <h2 className="text-sm font-semibold mb-3">
                    Navíc ve Windows aplikaci Raven
                  </h2>
                  <div className="space-y-3 text-xs">
                    <div className="flex items-start gap-3">
                      <Shield className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          Plné blokování reklam na YouTube a českých webech
                        </div>
                        <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                          Síťový filtr i automatické přeskakování videoreklam.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <KeyRound className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          Systémové šifrování hesel Windows
                        </div>
                        <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                          Uložená přihlášení zůstávají bezpečně vázaná na váš účet Windows.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* SECTION: DOWNLOADS */}
          {activeSection === 'downloads' && (
            <section aria-labelledby="sec-downloads">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 id="sec-downloads" className="text-2xl font-semibold tracking-[-0.01em]">
                    Stahování
                  </h1>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Přehled stažených a exportovaných souborů.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onTriggerExportBookmarks}
                    className="px-3.5 py-2 text-xs font-medium rounded-xl bg-[#1A73E8] hover:bg-[#1765CC] text-white hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    Export záložek
                  </button>
                  {downloads.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearDownloads}
                      className="px-3.5 py-2 text-xs font-medium rounded-xl border border-[#DADCE0] dark:border-[#3C4043] hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Vymazat seznam
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] overflow-hidden">
                {downloads.length === 0 ? (
                  <div className="p-8 text-center">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Zatím jste nestáhli žádný soubor.
                    </p>
                    <button
                      type="button"
                      onClick={onTriggerDownloadSpec}
                      className="mt-3 px-4 py-2 text-xs font-medium rounded-xl border border-[#DADCE0] dark:border-[#3C4043] hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      Stáhnout návrh Windows architektury (.md)
                    </button>
                  </div>
                ) : (
                  <ul className="divide-y divide-[#E8EAED] dark:divide-[#3C4043]">
                    {downloads.map((dl) => (
                      <li key={dl.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-sm font-medium truncate">{dl.filename}</div>
                          <div className="mt-0.5 text-xs text-slate-400 font-mono-tabular">
                            {formatBytes(dl.sizeBytes)} · {formatDateTime(dl.startedAt)} ·{' '}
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
                            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#DADCE0] dark:border-[#3C4043] hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                          >
                            <FolderOpen className="w-3.5 h-3.5" />
                            Zobrazit ve složce
                          </button>
                        ) : (
                          <FileDown className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-5 p-4 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] text-xs text-slate-500 dark:text-slate-400">
                {runtimeInfo ? (
                  <>
                    Výchozí složka stahování ve Windows:{' '}
                    <span className="font-mono-tabular text-slate-700 dark:text-slate-300">
                      {runtimeInfo.downloadsPath}
                    </span>
                  </>
                ) : (
                  <>
                    Ve Windows aplikaci Raven se soubory ukládají přímo do vaší systémové složky{' '}
                    <span className="font-mono-tabular">Stažené soubory (Downloads)</span>.
                  </>
                )}
              </div>
            </section>
          )}

          {/* SECTION: WINDOWS 10 / 11 DESKTOP APP & .EXE INSTALLER */}
          {activeSection === 'desktop' && (
            <section aria-labelledby="sec-desktop">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 id="sec-desktop" className="text-2xl font-semibold tracking-[-0.01em]">
                    Desktopová aplikace pro Windows 10 a Windows 11
                  </h1>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {desktop
                      ? 'Raven běží jako nativní desktopová aplikace s jádrem Chromium.'
                      : 'Projekt je připraven jako plnohodnotná aplikace Electron + Chromium s instalačním balíčkem .exe (NSIS).'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onTriggerDownloadBuildScript}
                    className="px-3.5 py-2 text-xs font-medium rounded-xl border border-[#DADCE0] dark:border-[#3C4043] bg-white dark:bg-[#292A2D] hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    Build skript (.bat)
                  </button>
                  <button
                    type="button"
                    onClick={onTriggerDownloadSpec}
                    className="px-3.5 py-2 text-xs font-medium rounded-xl border border-[#DADCE0] dark:border-[#3C4043] bg-white dark:bg-[#292A2D] hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    Instrukce (.md)
                  </button>
                </div>
              </div>

              {!desktop && winInstaller?.available && (
                <div className="mt-6 p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                  <div className="flex flex-col gap-4">
                    <div>
                      <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
                        Stáhnout Raven přímo do PC (Windows 10 / 11)
                      </h2>
                      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-2xl">
                        Instalační soubor <span className="font-mono-tabular text-slate-700 dark:text-slate-300">{winInstaller.filename}</span> ({formatBytes(winInstaller.sizeBytes)}, verze {winInstaller.version}) nainstaluje Raven jako samostatnou desktopovou aplikaci se zástupcem na ploše, v nabídce Start a se standardním odinstalátorem ve Windows.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={downloadingType !== null}
                        onClick={() => handleDownloadInstaller('exe', winInstaller.filename)}
                        className="px-4 py-2.5 text-xs font-medium rounded-xl bg-[#1A73E8] hover:bg-[#1765CC] text-white hover:opacity-90 disabled:opacity-60 inline-flex items-center gap-2 transition-opacity whitespace-nowrap cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        {downloadingType === 'exe'
                          ? 'Stahuji instalátor…'
                          : `Stáhnout ${winInstaller.filename}`}
                      </button>
                      {winInstaller.zipAvailable && winInstaller.zipDownloadUrl && winInstaller.zipFilename && (
                        <button
                          type="button"
                          disabled={downloadingType !== null}
                          onClick={() => handleDownloadInstaller('zip', winInstaller.zipFilename!)}
                          className="px-4 py-2.5 text-xs font-medium rounded-xl border border-[#DADCE0] dark:border-[#3C4043] bg-white dark:bg-[#292A2D] hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 text-[#0F172A] dark:text-slate-100 inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <FileDown className="w-4 h-4" />
                          {downloadingType === 'zip'
                            ? 'Stahuji ZIP…'
                            : 'Přenosná verze (.zip)'}
                        </button>
                      )}
                      {downloadError && (
                        <p className="w-full text-xs text-red-600 dark:text-red-400 mt-1">
                          {downloadError}
                        </p>
                      )}
                      {!isInstalled && isInstallable && (
                        <button
                          type="button"
                          onClick={() => {
                            install().catch(() => {});
                          }}
                          className="px-4 py-2.5 text-xs font-medium rounded-xl border border-[#DADCE0] dark:border-[#3C4043] bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-100 inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Monitor className="w-4 h-4" />
                          Nainstalovat ihned (1 klik)
                        </button>
                      )}
                      {!isInstalled && isIOS && (
                        <button
                          type="button"
                          onClick={() => setShowIOSGuide((v) => !v)}
                          className="px-3.5 py-2.5 text-xs font-medium rounded-xl border border-[#DADCE0] dark:border-[#3C4043] hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          Instalace na iOS
                        </button>
                      )}
                    </div>
                  </div>
                  {showIOSGuide && (
                    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                      V Safari klepněte na tlačítko <strong>Sdílet</strong> a vyberte{' '}
                      <strong>Přidat na plochu</strong>.
                    </div>
                  )}
                </div>
              )}

              {/* Windows Default Browser Registration Card */}
              <div className="mt-5 p-5 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                <h2 className="text-sm font-semibold text-[#202124] dark:text-[#E8EAED]">
                  Nastavit Raven jako výchozí prohlížeč Windows 10 / 11
                </h2>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Instalátor <span className="font-mono-tabular">Raven-Setup-Windows.exe</span> automaticky registruje Raven jako systémový webový prohlížeč pro odkazy <span className="font-mono-tabular">http://</span>, <span className="font-mono-tabular">https://</span> a soubory <span className="font-mono-tabular">.html</span>. Po instalaci jej můžete nastavit jako hlavní prohlížeč v počítači:
                </p>
                <ol className="mt-2.5 space-y-1 text-xs text-slate-600 dark:text-slate-400 list-decimal list-inside">
                  <li>Otevřete v počítači <strong>Nastavení Windows → Aplikace → Výchozí aplikace</strong>.</li>
                  <li>Vyhledejte v seznamu aplikaci <strong>Raven Browser</strong>.</li>
                  <li>Klikněte na <strong>Nastavit jako výchozí</strong> (nebo přiřaďte protokoly HTTP / HTTPS).</li>
                </ol>
              </div>

              {runtimeInfo && (
                <div className="mt-6 p-5 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                  <h2 className="text-sm font-semibold mb-3">Aktivní desktopové prostředí</h2>
                  <dl className="divide-y divide-[#E8EAED] dark:divide-[#3C4043] text-xs">
                    <div className="py-2 flex items-center justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Verze Raven</dt>
                      <dd className="font-mono-tabular font-medium">{runtimeInfo.appVersion}</dd>
                    </div>
                    <div className="py-2 flex items-center justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Vykreslovací jádro Chromium</dt>
                      <dd className="font-mono-tabular font-medium">{runtimeInfo.chromiumVersion}</dd>
                    </div>
                    <div className="py-2 flex items-center justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Electron runtime</dt>
                      <dd className="font-mono-tabular font-medium">{runtimeInfo.electronVersion}</dd>
                    </div>
                    <div className="py-2 flex items-center justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Šifrování systému (Windows DPAPI)</dt>
                      <dd className="font-medium text-emerald-700 dark:text-emerald-400">
                        {runtimeInfo.osEncryptionAvailable ? 'Dostupné' : 'Nedostupné'}
                      </dd>
                    </div>
                  </dl>
                </div>
              )}

              <div className="mt-6 space-y-4">
                <div className="p-5 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                  <h2 className="text-sm font-semibold">
                    1. Sestavení instalačního souboru .exe (Windows 10 / 11)
                  </h2>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Stáhněte a rozbalte <strong>celou složku tohoto projektu</strong> na počítač s Windows 10 nebo Windows 11 (s nainstalovaným Node.js 20+). Soubor <span className="font-mono-tabular">build-raven-windows.bat</span> nelze spouštět samostatně ze složky <span className="font-mono-tabular">Downloads</span> — musí ležet přímo v hlavní složce projektu vedle <span className="font-mono-tabular">package.json</span>. Pak na něj poklepejte (nebo v příkazovém řádku spusťte):
                  </p>
                  <pre className="mt-3 p-3.5 rounded-lg bg-[#F1F3F4] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-xs font-mono-tabular text-[#202124] dark:text-[#E8EAED] overflow-x-auto">
{`build-raven-windows.bat`}
                  </pre>
                  <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Výstupem ve složce <span className="font-mono-tabular">release/</span> bude plnohodnotný instalátor <span className="font-mono-tabular">Raven-Setup-1.0.0-x64.exe</span> (průvodce instalací, zástupce na ploše i v nabídce Start, odinstalátor ve Windows) a přenosná verze <span className="font-mono-tabular">Raven-Portable-1.0.0-x64.exe</span>.
                  </p>
                </div>

                <div className="p-5 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                  <h2 className="text-sm font-semibold">
                    2. Automatické sestavení .exe bez instalace nástrojů (GitHub Actions)
                  </h2>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Součástí projektu je připravený workflow soubor <span className="font-mono-tabular">.github/workflows/build-windows.yml</span>. Po nahrání repozitáře na GitHub automaticky sestaví Windows instalátor <span className="font-mono-tabular">.exe</span> na serveru <span className="font-mono-tabular">windows-latest</span> a nabídne jej přímo ke stažení v záložce Actions / Releases.
                  </p>
                </div>

                {/* Complete GitHub Installation Tutorial */}
                <div className="p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Github className="w-5 h-5 text-[#202124] dark:text-white" />
                      <h2 className="text-base font-semibold">
                        Kompletní návod na instalaci přes GitHub
                      </h2>
                    </div>
                    <span className="text-[11px] font-medium text-[#5F6368] dark:text-[#9AA0A6] font-mono-tabular">
                      Hotovo: {ghChecklist.length}/{GITHUB_INSTALL_STEPS.length}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Podrobný postup, jak Raven stáhnout z GitHubu, spustit lokálně na PC i sestavit vlastní Windows <span className="font-mono-tabular">.exe</span> instalátor. Postup si můžete odškrtávat — uloží se přímo v prohlížeči.
                  </p>

                  <div className="space-y-3">
                    {GITHUB_INSTALL_STEPS.map((step) => {
                      const done = ghChecklist.includes(step.id);
                      return (
                        <div
                          key={step.id}
                          className={`p-3.5 rounded-xl border transition ${
                            done
                              ? 'border-emerald-500/40 bg-emerald-500/[0.05]'
                              : 'border-[#DADCE0] dark:border-[#3C4043] bg-[#F8F9FA] dark:bg-[#202124]'
                          }`}
                        >
                          <label className="flex items-start gap-2.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={done}
                              onChange={() => toggleGhStep(step.id)}
                              className="mt-0.5 h-4 w-4 accent-emerald-600 rounded shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <div className={`text-xs font-semibold ${done ? 'line-through opacity-75' : ''}`}>
                                {step.title}
                              </div>
                              <p className="mt-0.5 text-[11.5px] text-slate-600 dark:text-slate-400 leading-relaxed">
                                {step.desc}
                              </p>
                            </div>
                          </label>
                          {step.cmd && (
                            <div className="mt-2.5 relative rounded-lg bg-[#1E1F22] text-[#E8EAED] border border-[#3C4043]">
                              <pre className="p-3 pr-20 text-[11.5px] font-mono-tabular overflow-x-auto leading-relaxed">
                                <code>{step.cmd}</code>
                              </pre>
                              <button
                                type="button"
                                onClick={() => copyCommand(step.id, step.cmd!)}
                                className="absolute top-2 right-2 px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[10.5px] inline-flex items-center gap-1 cursor-pointer"
                              >
                                {copiedCmdId === step.id ? (
                                  <Check className="w-3 h-3 text-emerald-400" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                                {copiedCmdId === step.id ? 'Hotovo' : 'Kopírovat'}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Live Server Status Card */}
                {serverStatus && (
                  <div className="p-5 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                    <h2 className="text-sm font-semibold mb-3">Stav připojených služeb Raven</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="p-3 rounded-lg bg-[#F8F9FA] dark:bg-[#202124]">
                        <div className="text-[#5F6368] dark:text-[#9AA0A6]">Raven AI chat a nástroje</div>
                        <div className={`mt-1 font-semibold ${serverStatus.aiChatConfigured ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'}`}>
                          {serverStatus.aiChatConfigured ? 'Aktivní' : 'Offline režim'}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-[#F8F9FA] dark:bg-[#202124]">
                        <div className="text-[#5F6368] dark:text-[#9AA0A6]">Generátor obrázků (zdarma)</div>
                        <div className="mt-1 font-semibold text-emerald-600 dark:text-emerald-400">
                          {serverStatus.freeImageGenerator ? 'Dostupný' : 'Nedostupný'}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-[#F8F9FA] dark:bg-[#202124]">
                        <div className="text-[#5F6368] dark:text-[#9AA0A6]">Ověřené zdroje zpráv</div>
                        <div className="mt-1 font-semibold font-mono-tabular">
                          {serverStatus.newsSourceCount} médií
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="p-5 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                  <h2 className="text-sm font-semibold">
                    3. Co vše obsahuje nativní desktopová vrstva Raven
                  </h2>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    <li>• Nativní vykreslovací jádro Chromium (<span className="font-mono-tabular">WebContentsView</span>) — Gmail, Seznam Email, Outlook, YouTube i bankovnictví fungují přímo v panelech Raven.</li>
                    <li>• Bezrámečkové okno Windows 10/11 s vlastní lištou panelů a nativními ovládacími prvky okna.</li>
                    <li>• Síťové blokování sledovacích skriptů (<span className="font-mono-tabular">webRequest</span>) a oddělený anonymní kontejner bez ukládání cookies na disk.</li>
                    <li>• Nativní správce stahování do složky Windows Downloads a vestavěné vyhledávání bez nutnosti samostatného lokálního serveru.</li>
                  </ul>
                </div>

                <div className="pt-1 flex items-center gap-4 text-xs text-slate-500">
                  <a
                    href="https://www.electronjs.org/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#1A73E8] dark:hover:text-[#8AB4F8] inline-flex items-center gap-1"
                  >
                    Electron <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href="https://www.electron.build/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#1A73E8] dark:hover:text-[#8AB4F8] inline-flex items-center gap-1"
                  >
                    electron-builder (NSIS .exe) <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </section>
          )}
          {/* SECTION: SHORTCUTS & PROFILE BACKUP */}
          {activeSection === 'shortcuts' && (
            <section aria-labelledby="sec-shortcuts">
              <h1 id="sec-shortcuts" className="text-2xl font-semibold tracking-[-0.01em]">
                Klávesové zkratky a záloha profilu
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Ovládejte Raven rychleji klávesnicí nebo si zazálohujte své nastavení, tapety a záložky.
              </p>

              <div className="mt-6 p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                <h2 className="text-sm font-semibold mb-3">Klávesové zkratky Raven</h2>
                <dl className="divide-y divide-[#E8EAED] dark:divide-[#3C4043] text-sm">
                  {[
                    { action: 'Otevřít nový panel', keys: 'Ctrl + T' },
                    { action: 'Otevřít nový anonymní panel', keys: 'Ctrl + Shift + N' },
                    { action: 'Přejít do adresního řádku', keys: 'Ctrl + L' },
                    { action: 'Rychlé vyhledávání na domovské stránce', keys: 'Ctrl + K' },
                    { action: 'Otevřít odkaz v novém panelu Raven', keys: 'Ctrl + klik' },
                    { action: 'Zavřít otevřené okno nebo nabídku', keys: 'Esc' },
                  ].map((item) => (
                    <div key={item.action} className="py-3 flex items-center justify-between gap-4">
                      <dt className="text-[#5F6368] dark:text-[#D1D5DB]">{item.action}</dt>
                      <dd className="px-2.5 py-1 rounded-md bg-[#F1F3F4] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] font-mono-tabular text-xs font-semibold text-[#202124] dark:text-[#E8EAED]">
                        {item.keys}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="mt-5 p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                <h2 className="text-sm font-semibold">Záloha a přenos profilu Raven</h2>
                <p className="mt-1 text-xs text-[#5F6368] dark:text-[#9AA0A6] leading-relaxed">
                  Uložte si všechna svá nastavení vzhledu, zvolenou tapetu, oblíbené služby i záložky do jednoho souboru JSON a kdykoli je přeneste do jiného počítače.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onExportFullProfile?.()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] text-white text-xs font-medium cursor-pointer"
                  >
                    <FileDown className="w-4 h-4" />
                    Exportovat celý profil (.json)
                  </button>
                  <button
                    type="button"
                    onClick={() => importFileRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F1F3F4] hover:bg-[#E8EAED] dark:bg-[#303134] dark:hover:bg-[#3C4043] border border-[#DADCE0] dark:border-[#3C4043] text-[#202124] dark:text-[#E8EAED] text-xs font-medium cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    Importovat profil ze souboru
                  </button>
                  <input
                    ref={importFileRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const text = await file.text();
                      const ok = onImportFullProfile ? onImportFullProfile(text) : false;
                      setImportStatus(
                        ok
                          ? 'Profil Raven byl úspěšně obnoven.'
                          : 'Soubor neobsahuje platnou zálohu profilu Raven.'
                      );
                      e.target.value = '';
                    }}
                  />
                </div>
                {importStatus && (
                  <p className="mt-3 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {importStatus}
                  </p>
                )}

                {onResetAllSettings && (
                  <div className="mt-5 pt-5 border-t border-[#E8EAED] dark:border-[#3C4043] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-[#202124] dark:text-[#E8EAED]">
                        Obnovit výchozí nastavení
                      </div>
                      <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                        Vrátí vzhled, widgety, zprávy a ochrany do původního stavu. Záložky a historie zůstanou zachovány.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onResetAllSettings();
                        setResetConfirmMsg('Všechna nastavení byla vrácena do výchozího stavu.');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 bg-red-50/70 dark:bg-red-950/35 hover:bg-red-100 dark:hover:bg-red-950/60 text-xs font-medium cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Resetovat nastavení
                    </button>
                  </div>
                )}
                {resetConfirmMsg && (
                  <p className="mt-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {resetConfirmMsg}
                  </p>
                )}
              </div>
            </section>
          )}
        </div>
      </main>

      {wallpaperModalOpen && (
        <WallpaperLibraryModal
          activeWallpaperId={settings.wallpaper || 'lake'}
          customWallpaperUrl={settings.customWallpaperUrl}
          wallpaperDim={settings.wallpaperDim ?? 22}
          wallpaperBlur={settings.wallpaperBlur ?? 0}
          onChangeDim={(dim) => onUpdateSettings({ wallpaperDim: dim })}
          onChangeBlur={(blur) => onUpdateSettings({ wallpaperBlur: blur })}
          onSelectWallpaper={(wallpaperId) =>
            onUpdateSettings({ wallpaper: wallpaperId, customWallpaperUrl: undefined })
          }
          onSetCustomWallpaper={(customUrl) =>
            onUpdateSettings({ wallpaper: 'custom', customWallpaperUrl: customUrl })
          }
          onClose={() => setWallpaperModalOpen(false)}
        />
      )}
    </div>
  );
}
