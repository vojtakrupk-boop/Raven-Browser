import { useEffect, useRef, useState } from 'react';
import {
  Check,
  EyeOff,
  Globe,
  Image as ImageIcon,
  LayoutGrid,
  Pencil,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import twilightLakeImg from '../assets/images/raven_twilight_lake_1797070491748.jpg';
import type {
  Bookmark,
  BrowserSettings,
  DownloadItem,
  FavoriteService,
  HistoryRecord,
  PrivacyStats,
  ReadingListItem,
} from '../core/types';
import {
  formatDomain,
  normalizeExternalUrl,
  resolveOmniboxInput,
} from '../core/urlUtils';
import {
  addWidget,
  DEFAULT_HOME_WIDGETS,
  HOME_WIDGET_REGISTRY,
  moveWidget,
  normalizeWidgetList,
  removeWidget,
  type HomeWidgetId,
} from '../core/widgets';
import { WALLPAPER_LIBRARY, findWallpaperById } from '../data/wallpapers';
import { HomeWidgets } from './HomeWidgets';
import { RavenLogo } from './RavenLogo';
import { SearchInput } from './SearchInput';
import { SiteFavicon } from './SiteFavicon';
import { WallpaperLibraryModal } from './WallpaperLibraryModal';

interface HomeViewProps {
  isAnonymous: boolean;
  favorites: FavoriteService[];
  bookmarks: Bookmark[];
  readingList: ReadingListItem[];
  history: HistoryRecord[];
  downloads: DownloadItem[];
  privacyStats: PrivacyStats;
  settings: BrowserSettings;
  onNavigate: (url: string, title?: string) => void;
  onOpenInNewTab: (url: string) => void;
  onAddFavorite: (name: string, url: string) => void;
  onRemoveFavorite: (id: string) => void;
  onUpdateSettings: (patch: Partial<BrowserSettings>) => void;
}

function BrandFavoriteIcon({ service }: { service: FavoriteService }) {
  const lower = `${service.name} ${service.url}`.toLowerCase();

  if (lower.includes('youtube')) {
    return (
      <svg viewBox="0 0 48 48" className="w-6 h-6" aria-hidden="true">
        <rect x="4" y="10" width="40" height="28" rx="8" fill="#FF0000" />
        <path d="M20 18L31 24L20 30V18Z" fill="#FFFFFF" />
      </svg>
    );
  }

  if (lower.includes('gmail') || lower.includes('mail.google')) {
    return (
      <svg viewBox="0 0 48 48" className="w-6 h-6" aria-hidden="true">
        <path fill="#4285F4" d="M6 15.5V36a3 3 0 0 0 3 3h5V22.5L6 15.5Z" />
        <path fill="#34A853" d="M42 15.5V36a3 3 0 0 1-3 3h-5V22.5l8-7Z" />
        <path fill="#EA4335" d="M14 22.5L24 30l10-7.5V12L24 19.5 14 12v10.5Z" />
        <path fill="#C5221F" d="M6 15.5V12a3 3 0 0 1 4.8-2.4L14 12v10.5L6 15.5Z" />
        <path fill="#FBBC05" d="M42 15.5V12a3 3 0 0 0-4.8-2.4L34 12v10.5l8-7Z" />
      </svg>
    );
  }

  if (lower.includes('google.com') || lower.includes('google.cz')) {
    return (
      <svg viewBox="0 0 48 48" className="w-6 h-6" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M43.6 24.5c0-1.5-.13-2.9-.38-4.3H24v8.2h11c-.47 2.55-1.92 4.7-4.08 6.15v5.1h6.6c3.87-3.56 6.08-8.8 6.08-15.15Z"
        />
        <path
          fill="#34A853"
          d="M24 44.5c5.52 0 10.16-1.83 13.54-4.95l-6.6-5.1c-1.83 1.23-4.18 1.96-6.94 1.96-5.34 0-9.86-3.6-11.47-8.45H5.7v5.28A20.47 20.47 0 0 0 24 44.5Z"
        />
        <path
          fill="#FBBC05"
          d="M12.53 27.96A12.3 12.3 0 0 1 11.88 24c0-1.37.24-2.7.65-3.96v-5.28H5.7A20.47 20.47 0 0 0 3.5 24c0 3.3.79 6.43 2.2 9.24l6.83-5.28Z"
        />
        <path
          fill="#EA4335"
          d="M24 11.59c3 0 5.7 1.03 7.82 3.06l5.86-5.86C34.15 5.47 29.52 3.5 24 3.5A20.47 20.47 0 0 0 5.7 14.76l6.83 5.28c1.61-4.85 6.13-8.45 11.47-8.45Z"
        />
      </svg>
    );
  }

  if (lower.includes('github')) {
    return (
      <svg viewBox="0 0 48 48" className="w-6 h-6 text-[#202124] dark:text-[#E8EAED]" aria-hidden="true">
        <path
          fill="currentColor"
          fillRule="evenodd"
          clipRule="evenodd"
          d="M24 5C13.5 5 5 13.5 5 24c0 8.4 5.44 15.52 12.99 18.04.95.17 1.3-.41 1.3-.92 0-.45-.02-1.95-.03-3.54-5.28 1.15-6.4-2.24-6.4-2.24-.86-2.2-2.11-2.78-2.11-2.78-1.72-1.18.13-1.15.13-1.15 1.91.13 2.91 1.96 2.91 1.96 1.69 2.9 4.44 2.06 5.53 1.58.17-1.23.66-2.06 1.2-2.54-4.22-.48-8.65-2.11-8.65-9.39 0-2.07.74-3.77 1.96-5.1-.2-.48-.85-2.41.19-5.03 0 0 1.6-.51 5.23 1.95a18.2 18.2 0 0 1 9.52 0c3.63-2.46 5.22-1.95 5.22-1.95 1.04 2.62.39 4.55.19 5.03 1.22 1.33 1.96 3.03 1.96 5.1 0 7.3-4.44 8.9-8.68 9.37.68.59 1.29 1.75 1.29 3.53 0 2.55-.02 4.6-.02 5.23 0 .51.34 1.1 1.31.91C37.57 39.51 43 32.4 43 24c0-10.5-8.5-19-19-19Z"
        />
      </svg>
    );
  }

  if (lower.includes('reddit')) {
    return (
      <svg viewBox="0 0 48 48" className="w-6 h-6" aria-hidden="true">
        <circle cx="24" cy="24" r="20" fill="#FF4500" />
        <circle cx="34.5" cy="14.5" r="2.6" fill="#FFFFFF" />
        <path
          d="M24 18l2.6-7.6 5.5 1.3"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <ellipse cx="24" cy="27.5" rx="11.5" ry="7.8" fill="#FFFFFF" />
        <circle cx="13.5" cy="24.5" r="2.8" fill="#FFFFFF" />
        <circle cx="34.5" cy="24.5" r="2.8" fill="#FFFFFF" />
        <circle cx="19.8" cy="26.5" r="1.9" fill="#FF4500" />
        <circle cx="28.2" cy="26.5" r="1.9" fill="#FF4500" />
        <path
          d="M19.5 31c1.3 1.2 3 1.6 4.5 1.6s3.2-.4 4.5-1.6"
          stroke="#FF4500"
          strokeWidth="1.9"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    );
  }

  if (service.url && /^https?:\/\//i.test(service.url)) {
    return <SiteFavicon url={service.url} size={24} rounded="sm" />;
  }

  const initial = (service.name.trim()[0] || 'W').toUpperCase();
  return (
    <span className="w-6 h-6 rounded-full bg-[#E8F0FE] dark:bg-[#8AB4F8]/20 text-[#1A73E8] dark:text-[#8AB4F8] font-bold text-xs inline-flex items-center justify-center">
      {initial || <Globe className="w-4 h-4" />}
    </span>
  );
}

export function HomeView({
  isAnonymous,
  favorites,
  bookmarks,
  readingList,
  history,
  downloads,
  privacyStats,
  settings,
  onNavigate,
  onOpenInNewTab,
  onAddFavorite,
  onRemoveFavorite,
  onUpdateSettings,
}: HomeViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [customizeMenuOpen, setCustomizeMenuOpen] = useState(false);
  const [widgetsModalOpen, setWidgetsModalOpen] = useState(false);
  const [wallpaperModalOpen, setWallpaperModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const activeWallpaperId = settings.wallpaper || 'lake';
  const isCleanChromeCanvas = !isAnonymous && activeWallpaperId === 'chrome-clean' && !settings.customWallpaperUrl;
  const activeWallpaperItem = findWallpaperById(activeWallpaperId);
  const isCustomWallpaper = activeWallpaperId === 'custom' && Boolean(settings.customWallpaperUrl);
  const isDarkTheme = settings.theme === 'dark';
  const wallpaperDim = typeof settings.wallpaperDim === 'number' ? settings.wallpaperDim : isDarkTheme ? 28 : 14;
  const wallpaperBlur = typeof settings.wallpaperBlur === 'number' ? settings.wallpaperBlur : 0;

  const hasPhotoOverlayText = !isCleanChromeCanvas && !isAnonymous;
  const activeWidgets = normalizeWidgetList(settings.homeWidgets);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setModalOpen(false);
        setWidgetsModalOpen(false);
        setCustomizeMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleSearchOrUrl = (input: string) => {
    const resolved = resolveOmniboxInput(input, settings.searchEngine);
    if ('url' in resolved) {
      onNavigate(resolved.url);
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    const normalized = normalizeExternalUrl(newUrl);

    if (!trimmedName) {
      setFormError('Zadejte název stránky.');
      return;
    }
    if (!normalized) {
      setFormError('Zadejte platnou webovou adresu (např. seznam.cz).');
      return;
    }

    onAddFavorite(trimmedName, normalized);
    setNewName('');
    setNewUrl('');
    setFormError(null);
    setModalOpen(false);
  };

  const updateWidgets = (next: HomeWidgetId[]) => {
    onUpdateSettings({ homeWidgets: next });
  };

  const toggleWidget = (id: HomeWidgetId) => {
    if (activeWidgets.includes(id)) {
      updateWidgets(removeWidget(activeWidgets, id));
    } else {
      updateWidgets(addWidget(activeWidgets, id));
    }
  };

  const resolvedPhotoUrl = isCustomWallpaper
    ? settings.customWallpaperUrl
    : activeWallpaperItem.kind === 'builtin-lake'
      ? activeWallpaperItem.imageUrl || twilightLakeImg
      : activeWallpaperItem.kind === 'photo'
        ? activeWallpaperItem.imageUrl
        : undefined;

  return (
    <main
      className={`relative flex-1 min-h-0 flex flex-col overflow-hidden select-none ${
        isAnonymous
          ? 'bg-[#202124] text-[#E8EAED]'
          : isCleanChromeCanvas
            ? 'bg-white dark:bg-[#202124] text-[#202124] dark:text-[#E8EAED]'
            : 'text-[#202124] dark:text-[#E8EAED]'
      }`}
    >
      {/* Persistent non-scrolling wallpaper layer so scrolling NEVER cuts off to black */}
      {!isAnonymous && !isCleanChromeCanvas && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden z-0"
          style={{ background: activeWallpaperItem.cssBackground }}
        >
          {resolvedPhotoUrl && (
            <img
              src={resolvedPhotoUrl}
              alt=""
              className="w-full h-full object-cover object-center transition-all duration-300"
              style={
                wallpaperBlur > 0
                  ? { filter: `blur(${wallpaperBlur}px)`, transform: 'scale(1.06)' }
                  : undefined
              }
            />
          )}
          <div
            className="absolute inset-0 transition-colors duration-200"
            style={{
              backgroundColor:
                !resolvedPhotoUrl && !activeWallpaperItem.isDarkSurface && !isDarkTheme
                  ? `rgba(255, 255, 255, ${Math.min(0.4, wallpaperDim / 200)})`
                  : `rgba(10, 14, 22, ${Math.max(0, Math.min(0.85, wallpaperDim / 100))})`,
            }}
          />
        </div>
      )}

      {/* Inner scroll container sits cleanly above the fixed wallpaper layer */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between overflow-y-auto overflow-x-hidden">
      {/* Minimal New Tab Top Space (anonymous badge only) */}
      <div className="relative z-20 flex items-center justify-between px-5 sm:px-6 pt-3.5 shrink-0 min-h-[28px]">
        <div>
          {isAnonymous && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#303134] text-xs font-medium text-[#E8EAED]">
              <EyeOff className="w-3.5 h-3.5" />
              Anonymní panel
            </span>
          )}
        </div>
      </div>

      {/* Centered Authentic Google Chrome Hero: Wordmark + Search Pill + Circular Shortcuts */}
      <div className="relative z-30 flex-1 flex flex-col items-center justify-center px-5 py-8 sm:py-10 min-h-[290px]">
        <div className="w-full max-w-[700px] flex flex-col items-center">
          <div className="mb-7 flex items-center gap-3 select-none">
            <RavenLogo
              className={`w-[38px] h-[38px] ${
                hasPhotoOverlayText
                  ? 'text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.5)]'
                  : 'text-[#202124] dark:text-[#E8EAED]'
              }`}
            />
            <span
              className={`text-[44px] font-medium tracking-[-0.03em] leading-none ${
                hasPhotoOverlayText
                  ? 'text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]'
                  : 'text-[#202124] dark:text-[#E8EAED]'
              }`}
            >
              Raven
            </span>
          </div>

          <div className="w-full max-w-[584px]">
            <SearchInput
              variant="glass"
              size="hero"
              placeholder="Hledat na webu nebo zadat URL"
              enableSuggestions={settings.enableSuggestions}
              bookmarks={bookmarks}
              history={isAnonymous ? [] : history}
              autoFocus
              inputRefExternal={searchInputRef}
              ariaLabel="Hlavní vyhledávání Raven"
              voiceLang={settings.voiceLang || 'cs-CZ'}
              onSubmit={handleSearchOrUrl}
              onSelectUrl={(url, title) => onNavigate(url, title)}
            />
          </div>

          {/* Chrome Circular Most Visited Shortcuts */}
          {settings.showFavoritesOnHome && (
            <section aria-label="Oblíbené služby a stránky" className="w-full mt-7">
              <div className="flex flex-wrap items-start justify-center gap-1 sm:gap-2">
                {favorites.map((service) => (
                  <div
                    key={service.id}
                    className="group relative flex flex-col items-center w-[96px] py-2 px-1 rounded-lg hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        if (e.ctrlKey || e.metaKey) {
                          onOpenInNewTab(service.url);
                        } else {
                          onNavigate(service.url, service.name);
                        }
                      }}
                      onAuxClick={(e) => {
                        if (e.button === 1) {
                          e.preventDefault();
                          onOpenInNewTab(service.url);
                        }
                      }}
                      title={service.name}
                      className={`w-[48px] h-[48px] rounded-full inline-flex items-center justify-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A73E8] ${
                        hasPhotoOverlayText
                          ? 'bg-white/95 dark:bg-[#303134]/95 shadow-sm'
                          : 'bg-[#F1F3F4] dark:bg-[#303134]'
                      }`}
                    >
                      <BrandFavoriteIcon service={service} />
                    </button>
                    <span
                      className={`mt-2.5 w-full text-center text-[12px] font-normal truncate ${
                        hasPhotoOverlayText
                          ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]'
                          : 'text-[#202124] dark:text-[#E8EAED]'
                      }`}
                    >
                      {service.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveFavorite(service.id)}
                      aria-label={`Odebrat oblíbenou stránku ${service.name}`}
                      className="absolute top-1 right-1 w-5 h-5 inline-flex items-center justify-center rounded-full bg-[#202124]/85 text-white hover:bg-red-600 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}

                {/* + Přidat zástupce */}
                <div className="flex flex-col items-center w-[96px] py-2 px-1 rounded-lg hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors">
                  <button
                    type="button"
                    onClick={() => {
                      setFormError(null);
                      setModalOpen(true);
                    }}
                    aria-label="Přidat vlastní oblíbenou stránku"
                    className={`w-[48px] h-[48px] rounded-full text-[#202124] dark:text-[#E8EAED] inline-flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                      hasPhotoOverlayText
                        ? 'bg-white/95 dark:bg-[#303134]/95 shadow-sm'
                        : 'bg-[#F1F3F4] dark:bg-[#303134]'
                    }`}
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                  <span
                    className={`mt-2.5 text-[12px] font-normal whitespace-nowrap ${
                      hasPhotoOverlayText
                        ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]'
                        : 'text-[#202124] dark:text-[#E8EAED]'
                    }`}
                  >
                    Přidat zástupce
                  </span>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Bottom Google Discover-Style Modular Widgets */}
      <div className="shrink-0">
        <HomeWidgets
          widgets={activeWidgets}
          settings={settings}
          downloads={downloads}
          bookmarks={bookmarks}
          readingList={readingList}
          privacyStats={privacyStats}
          onNavigate={onNavigate}
          onMoveWidget={(id, dir) => updateWidgets(moveWidget(activeWidgets, id, dir))}
          onRemoveWidget={(id) => updateWidgets(removeWidget(activeWidgets, id))}
          onOpenCustomize={() => setWidgetsModalOpen(true)}
          onUpdateSettings={onUpdateSettings}
        />
      </div>

      {/* Authentic Chrome Bottom-Right "Přizpůsobit Raven" Pill */}
      <div className="sticky bottom-3 right-4 self-end z-30 mr-4 mb-1 mt-1">
        {customizeMenuOpen && (
          <div className="absolute right-0 bottom-full mb-2 w-[210px] py-1.5 bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] rounded-xl shadow-lg text-[13px] text-[#202124] dark:text-[#E8EAED]">
            <button
              type="button"
              onClick={() => {
                setCustomizeMenuOpen(false);
                setWidgetsModalOpen(true);
              }}
              className="w-full px-3.5 py-2 hover:bg-[#F1F3F4] dark:hover:bg-[#35363A] flex items-center gap-2.5 cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6]" />
              <span>Karty a widgety</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCustomizeMenuOpen(false);
                setWallpaperModalOpen(true);
              }}
              className="w-full px-3.5 py-2 hover:bg-[#F1F3F4] dark:hover:bg-[#35363A] flex items-center gap-2.5 cursor-pointer"
            >
              <ImageIcon className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6]" />
              <span>Změnit pozadí ({WALLPAPER_LIBRARY.length}+)</span>
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={() => setCustomizeMenuOpen((v) => !v)}
          className="h-8 px-3.5 rounded-full bg-white hover:bg-[#F8F9FA] dark:bg-[#292A2D] dark:hover:bg-[#35363A] border border-[#DADCE0] dark:border-[#3C4043] shadow-[0_1px_4px_rgba(32,33,36,0.14)] text-[12px] font-medium text-[#1A73E8] dark:text-[#8AB4F8] inline-flex items-center gap-1.5 transition cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5" />
          <span>Přizpůsobit Raven</span>
        </button>
      </div>
      </div>

      {/* Widget Library Customization Modal */}
      {widgetsModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setWidgetsModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="widgets-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[680px] max-h-[82vh] flex flex-col p-6 bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] rounded-2xl shadow-xl text-[#202124] dark:text-[#E8EAED]"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E8EAED] dark:border-[#3C4043]">
              <div>
                <h2 id="widgets-modal-title" className="text-base font-semibold flex items-center gap-2">
                  <LayoutGrid className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8]" />
                  Přizpůsobit widgety na ploše
                </h2>
                <p className="mt-0.5 text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  Zapněte, přidejte nebo odeberte karty podle svých potřeb. Pořadí můžete měnit přímo na ploše.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWidgetsModalOpen(false)}
                aria-label="Zavřít"
                className="p-1.5 text-[#5F6368] hover:text-[#202124] dark:hover:text-white rounded-full cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 pr-1">
              {HOME_WIDGET_REGISTRY.map((def) => {
                const enabled = activeWidgets.includes(def.id);
                return (
                  <button
                    key={def.id}
                    type="button"
                    onClick={() => toggleWidget(def.id)}
                    className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border text-left transition cursor-pointer ${
                      enabled
                        ? 'bg-[#E8F0FE] border-[#1A73E8]/50 dark:bg-[#8AB4F8]/15 dark:border-[#8AB4F8]/60'
                        : 'bg-[#F8F9FA] hover:bg-[#F1F3F4] border-[#DADCE0] dark:bg-[#202124] dark:hover:bg-[#303134] dark:border-[#3C4043]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium">{def.title}</div>
                      <div className="mt-0.5 text-xs text-[#5F6368] dark:text-[#9AA0A6] leading-snug">
                        {def.description}
                      </div>
                    </div>
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-full inline-flex items-center justify-center shrink-0 transition ${
                        enabled
                          ? 'bg-[#1A73E8] dark:bg-[#8AB4F8] text-white dark:text-[#202124]'
                          : 'bg-[#E8EAED] dark:bg-[#3C4043] text-[#5F6368] dark:text-[#9AA0A6]'
                      }`}
                    >
                      {enabled ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 pt-4 border-t border-[#E8EAED] dark:border-[#3C4043] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => updateWidgets([...DEFAULT_HOME_WIDGETS])}
                className="text-xs font-medium text-[#5F6368] hover:text-[#202124] dark:text-[#9AA0A6] dark:hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Obnovit výchozí (Zprávy, Počasí, Stahování)
              </button>
              <button
                type="button"
                onClick={() => setWidgetsModalOpen(false)}
                className="px-4 py-2 rounded-full bg-[#1A73E8] hover:bg-[#1765CC] text-white text-sm font-medium cursor-pointer"
              >
                Hotovo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Wallpaper Library Modal */}
      {wallpaperModalOpen && (
        <WallpaperLibraryModal
          activeWallpaperId={activeWallpaperId}
          customWallpaperUrl={settings.customWallpaperUrl}
          wallpaperDim={settings.wallpaperDim}
          wallpaperBlur={settings.wallpaperBlur}
          onChangeDim={(dim) => onUpdateSettings({ wallpaperDim: dim })}
          onChangeBlur={(blur) => onUpdateSettings({ wallpaperBlur: blur })}
          onSelectWallpaper={(id) => onUpdateSettings({ wallpaper: id, customWallpaperUrl: undefined })}
          onSetCustomWallpaper={(url) => {
            onUpdateSettings({ wallpaper: 'custom', customWallpaperUrl: url });
            setWallpaperModalOpen(false);
          }}
          onClose={() => setWallpaperModalOpen(false)}
        />
      )}

      {/* Add Custom Favorite Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-fav-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[400px] p-6 bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] rounded-2xl shadow-xl text-[#202124] dark:text-[#E8EAED]"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 id="add-fav-title" className="text-base font-medium">
                Přidat zástupce
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Zavřít dialog"
                className="p-1 text-[#5F6368] hover:text-[#202124] dark:hover:text-white rounded-full cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label htmlFor="fav-name-input" className="block text-xs font-medium text-[#5F6368] dark:text-[#9AA0A6] mb-1.5">
                  Název
                </label>
                <input
                  id="fav-name-input"
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Např. ČT24 nebo Seznam"
                  autoFocus
                  className="w-full h-10 px-3 rounded-lg bg-[#F1F3F4] dark:bg-[#202124] border border-transparent focus:bg-white dark:focus:bg-[#202124] text-sm focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                />
              </div>
              <div>
                <label htmlFor="fav-url-input" className="block text-xs font-medium text-[#5F6368] dark:text-[#9AA0A6] mb-1.5">
                  Webová adresa (URL)
                </label>
                <input
                  id="fav-url-input"
                  type="text"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="https://ct24.ceskatelevize.cz"
                  className="w-full h-10 px-3 rounded-lg bg-[#F1F3F4] dark:bg-[#202124] border border-transparent focus:bg-white dark:focus:bg-[#202124] text-sm font-mono-tabular focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                />
                {newUrl.trim() && normalizeExternalUrl(newUrl) && (
                  <p className="mt-1 text-[11px] text-[#5F6368] font-mono-tabular">
                    Doména: {formatDomain(normalizeExternalUrl(newUrl)!)}
                  </p>
                )}
              </div>
              {formError && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{formError}</p>}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#1A73E8] dark:text-[#8AB4F8] hover:bg-[#F1F3F4] dark:hover:bg-[#35363A] rounded-full cursor-pointer"
                >
                  Zrušit
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-medium text-white bg-[#1A73E8] hover:bg-[#1765CC] rounded-full cursor-pointer"
                >
                  Hotovo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
