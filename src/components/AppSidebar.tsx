import {
  Home,
  Moon,
  PanelRight,
  Sun,
} from 'lucide-react';
import {
  RAVEN_AI_URL,
  RAVEN_BOARD_URL,
  RAVEN_BOOKMARKS_URL,
  RAVEN_CALC_URL,
  RAVEN_CLOCK_URL,
  RAVEN_DOWNLOADS_URL,
  RAVEN_FOCUS_URL,
  RAVEN_HISTORY_URL,
  RAVEN_HOME_URL,
  RAVEN_MAPS_URL,
  RAVEN_NEWS_URL,
  RAVEN_NOTES_URL,
  RAVEN_SETTINGS_URL,
  RAVEN_TRANSLATE_URL,
  RAVEN_WEATHER_URL,
} from '../core/urlUtils';
import { RavenAppIcon, type RavenAppIconId } from './AppIcons';
import { RavenLogo } from './RavenLogo';

interface AppSidebarProps {
  currentUrl: string;
  isDark: boolean;
  sidePanelOpen: boolean;
  onNavigate: (url: string, title?: string) => void;
  onToggleTheme: () => void;
  onToggleSidePanel: () => void;
}

export function AppSidebar({
  currentUrl,
  isDark,
  sidePanelOpen,
  onNavigate,
  onToggleTheme,
  onToggleSidePanel,
}: AppSidebarProps) {
  const isHome = currentUrl === RAVEN_HOME_URL;
  const isAi = currentUrl.startsWith(RAVEN_AI_URL);
  const isNews = currentUrl.startsWith(RAVEN_NEWS_URL);
  const isWeather = currentUrl.startsWith(RAVEN_WEATHER_URL);
  const isTranslate = currentUrl.startsWith(RAVEN_TRANSLATE_URL);
  const isNotes = currentUrl.startsWith(RAVEN_NOTES_URL);
  const isFocus = currentUrl.startsWith(RAVEN_FOCUS_URL);
  const isBoard = currentUrl.startsWith(RAVEN_BOARD_URL);
  const isMaps = currentUrl.startsWith(RAVEN_MAPS_URL);
  const isCalc = currentUrl.startsWith(RAVEN_CALC_URL);
  const isClock = currentUrl.startsWith(RAVEN_CLOCK_URL);
  const isHistory = currentUrl.includes('section=history');
  const isBookmarks = currentUrl.includes('section=bookmarks');
  const isDownloads = currentUrl.includes('section=downloads');
  const isExtensions = currentUrl.includes('section=extensions');
  const isSettings =
    currentUrl.startsWith(RAVEN_SETTINGS_URL) &&
    !isHistory &&
    !isBookmarks &&
    !isDownloads &&
    !isExtensions;

  const items: Array<{
    id: string;
    label: string;
    iconId: RavenAppIconId;
    active: boolean;
    onClick: () => void;
  }> = [
    { id: 'ai', label: 'Raven AI', iconId: 'ai', active: isAi, onClick: () => onNavigate(RAVEN_AI_URL, 'Raven AI') },
    { id: 'news', label: 'Zprávy', iconId: 'news', active: isNews, onClick: () => onNavigate(RAVEN_NEWS_URL, 'Zprávy') },
    { id: 'maps', label: 'Mapy', iconId: 'maps', active: isMaps, onClick: () => onNavigate(RAVEN_MAPS_URL, 'Raven Mapy') },
    { id: 'weather', label: 'Počasí', iconId: 'weather', active: isWeather, onClick: () => onNavigate(RAVEN_WEATHER_URL, 'Počasí') },
    { id: 'translate', label: 'Překladač', iconId: 'translate', active: isTranslate, onClick: () => onNavigate(RAVEN_TRANSLATE_URL, 'Překladač') },
    { id: 'notes', label: 'Poznámky', iconId: 'notes', active: isNotes, onClick: () => onNavigate(RAVEN_NOTES_URL, 'Poznámky') },
    { id: 'focus', label: 'Soustředění', iconId: 'focus', active: isFocus, onClick: () => onNavigate(RAVEN_FOCUS_URL, 'Soustředění') },
    { id: 'board', label: 'Tabule', iconId: 'board', active: isBoard, onClick: () => onNavigate(RAVEN_BOARD_URL, 'Raven Tabule') },
    { id: 'calc', label: 'Kalkulačka', iconId: 'calc', active: isCalc, onClick: () => onNavigate(RAVEN_CALC_URL, 'Raven Kalkulačka') },
    { id: 'clock', label: 'Hodiny', iconId: 'clock', active: isClock, onClick: () => onNavigate(RAVEN_CLOCK_URL, 'Raven Hodiny') },
    { id: 'bookmarks', label: 'Záložky', iconId: 'bookmarks', active: isBookmarks, onClick: () => onNavigate(RAVEN_BOOKMARKS_URL) },
    { id: 'history', label: 'Historie', iconId: 'history', active: isHistory, onClick: () => onNavigate(RAVEN_HISTORY_URL) },
    { id: 'downloads', label: 'Stahování', iconId: 'downloads', active: isDownloads, onClick: () => onNavigate(RAVEN_DOWNLOADS_URL) },
    {
      id: 'extensions',
      label: 'Rozšíření',
      iconId: 'extensions',
      active: isExtensions,
      onClick: () => onNavigate('raven://settings?section=extensions', 'Rozšíření'),
    },
  ];

  return (
    <aside
      aria-label="Hlavní navigace prohlížeče"
      className="hidden sm:flex w-[50px] shrink-0 flex-col items-center justify-between py-2.5 bg-[#DEE1E6] dark:bg-[#202124] border-r border-[#C9CDD4] dark:border-[#26292E] select-none z-30"
    >
      <div className="flex flex-col items-center gap-2.5 w-full">
        <button
          type="button"
          onClick={() => onNavigate(RAVEN_HOME_URL)}
          aria-label="Raven — Domovská stránka"
          title="Raven — Domů"
          className="w-8 h-8 rounded-lg inline-flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
        >
          <RavenLogo className="w-[22px] h-[22px] text-[#202124] dark:text-[#E8EAED]" />
        </button>

        <div className="w-5 h-px bg-[#C4C8D0] dark:bg-[#2A2D33]" aria-hidden="true" />

        <nav className="flex flex-col items-center gap-1 w-full px-1.5">
          <button
            type="button"
            onClick={() => onNavigate(RAVEN_HOME_URL)}
            aria-label="Domů"
            aria-current={isHome ? 'page' : undefined}
            title="Domů"
            className={`relative w-9 h-9 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--raven-accent)] ${
              isHome
                ? 'bg-white dark:bg-[#2B2D32] text-[#1A73E8] dark:text-[#8AB4F8] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                : 'text-[#4B515C] hover:text-[#202124] hover:bg-black/[0.06] dark:text-[#9AA0A6] dark:hover:text-[#E8EAED] dark:hover:bg-white/[0.07]'
            }`}
          >
            <Home className="w-[18px] h-[18px]" strokeWidth={isHome ? 2.1 : 1.75} />
          </button>

          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-label={item.label}
              aria-current={item.active ? 'page' : undefined}
              title={item.label}
              className={`relative w-9 h-9 rounded-lg inline-flex items-center justify-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--raven-accent)] ${
                item.active
                  ? 'bg-white dark:bg-[#2B2D32] shadow-[0_1px_3px_rgba(0,0,0,0.12)] ring-1 ring-black/[0.06] dark:ring-white/[0.1]'
                  : 'hover:bg-black/[0.06] dark:hover:bg-white/[0.08] opacity-90 hover:opacity-100'
              }`}
            >
              <RavenAppIcon id={item.iconId} className="w-[20px] h-[20px]" />
            </button>
          ))}
        </nav>
      </div>

      <div className="flex flex-col items-center gap-1 w-full px-1.5">
        <button
          type="button"
          onClick={onToggleSidePanel}
          aria-label="Postranní panel"
          aria-pressed={sidePanelOpen}
          title="Postranní panel"
          className={`w-9 h-9 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
            sidePanelOpen
              ? 'bg-white dark:bg-[#2B2D32] text-[#1A73E8] dark:text-[#8AB4F8] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
              : 'text-[#4B515C] hover:text-[#202124] hover:bg-black/[0.06] dark:text-[#9AA0A6] dark:hover:text-[#E8EAED] dark:hover:bg-white/[0.07]'
          }`}
        >
          <PanelRight className="w-[17px] h-[17px]" strokeWidth={1.7} />
        </button>

        <button
          type="button"
          onClick={() => onNavigate(RAVEN_SETTINGS_URL)}
          aria-label="Nastavení"
          aria-current={isSettings ? 'page' : undefined}
          title="Nastavení Raven"
          className={`w-9 h-9 rounded-lg inline-flex items-center justify-center transition-all cursor-pointer ${
            isSettings
              ? 'bg-white dark:bg-[#2B2D32] shadow-[0_1px_3px_rgba(0,0,0,0.12)] ring-1 ring-black/[0.06] dark:ring-white/[0.1]'
              : 'hover:bg-black/[0.06] dark:hover:bg-white/[0.08] opacity-90 hover:opacity-100'
          }`}
        >
          <RavenAppIcon id="settings" className="w-[20px] h-[20px]" />
        </button>

        <div className="w-5 h-px bg-[#C4C8D0] dark:bg-[#2A2D33] my-1" aria-hidden="true" />

        <button
          type="button"
          onClick={onToggleTheme}
          role="switch"
          aria-checked={isDark}
          aria-label={isDark ? 'Přepnout na světlý režim' : 'Přepnout na tmavý režim'}
          title={isDark ? 'Světlý režim' : 'Tmavý režim'}
          className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[#4B515C] hover:text-[#202124] hover:bg-black/[0.06] dark:text-[#9AA0A6] dark:hover:text-[#E8EAED] dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
        >
          {isDark ? (
            <Sun className="w-[17px] h-[17px]" strokeWidth={1.7} />
          ) : (
            <Moon className="w-[17px] h-[17px]" strokeWidth={1.7} />
          )}
        </button>
      </div>
    </aside>
  );
}
