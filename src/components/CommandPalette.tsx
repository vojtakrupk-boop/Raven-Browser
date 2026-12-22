import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Command,
  EyeOff,
  History,
  Keyboard,
  Moon,
  PanelRight,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import type { Bookmark as BookmarkType, BrowserTab, HistoryRecord } from '../core/types';
import { loadTabSessions, type TabSession } from '../core/tabSessionsStore';
import {
  formatDomain,
  RAVEN_AI_URL,
  RAVEN_BOARD_URL,
  RAVEN_BOOKMARKS_URL,
  RAVEN_CALC_URL,
  RAVEN_CALENDAR_URL,
  RAVEN_CLOCK_URL,
  RAVEN_DOWNLOADS_URL,
  RAVEN_DRIVE_URL,
  RAVEN_FOCUS_URL,
  RAVEN_HISTORY_URL,
  RAVEN_HOME_URL,
  RAVEN_MAPS_URL,
  RAVEN_NEWS_URL,
  RAVEN_NOTES_URL,
  RAVEN_PRIVACY_URL,
  RAVEN_SETTINGS_URL,
  RAVEN_TRANSLATE_URL,
  RAVEN_WEATHER_URL,
} from '../core/urlUtils';
import { SiteFavicon } from './SiteFavicon';

interface CommandPaletteProps {
  open: boolean;
  initialTab?: 'actions' | 'shortcuts';
  tabs: BrowserTab[];
  bookmarks: BookmarkType[];
  history: HistoryRecord[];
  isDark: boolean;
  canReopenClosedTab: boolean;
  onClose: () => void;
  onNavigate: (url: string, title?: string) => void;
  onSelectTab: (tabId: string) => void;
  onNewTab: (isAnonymous?: boolean) => void;
  onReopenClosedTab: () => void;
  onToggleTheme: () => void;
  onToggleSidePanel: () => void;
  onToggleBookmarksBar: () => void;
  onToggleFindBar: () => void;
  onClearHistory: () => void;
  onSaveTabSession?: () => void;
  onRestoreTabSession?: (session: TabSession) => void;
}

interface PaletteItem {
  id: string;
  group: string;
  title: string;
  subtitle?: string;
  shortcut?: string;
  icon: React.ReactNode;
  run: () => void;
}

const SHORTCUT_LIST: Array<{ keys: string; desc: string }> = [
  { keys: 'Ctrl + K', desc: 'Rychlý příkazový panel (hledání karet, záložek a akcí)' },
  { keys: 'F1', desc: 'Otevřít přehled klávesových zkratek' },
  { keys: 'Ctrl + T', desc: 'Nová karta' },
  { keys: 'Ctrl + W', desc: 'Zavřít aktuální kartu' },
  { keys: 'Ctrl + Shift + T', desc: 'Obnovit naposledy zavřenou kartu' },
  { keys: 'Ctrl + Shift + N', desc: 'Nová anonymní karta' },
  { keys: 'Ctrl + Tab', desc: 'Přepnout na další kartu' },
  { keys: 'Ctrl + Shift + Tab', desc: 'Přepnout na předchozí kartu' },
  { keys: 'Ctrl + 1–9', desc: 'Přepnout přímo na kartu podle pořadí' },
  { keys: 'Ctrl + D', desc: 'Přidat nebo odebrat záložku aktuální stránky' },
  { keys: 'Ctrl + B', desc: 'Zobrazit nebo skrýt lištu záložek' },
  { keys: 'Ctrl + H', desc: 'Otevřít historii prohlížení' },
  { keys: 'Ctrl + J', desc: 'Otevřít správce stahování' },
  { keys: 'Ctrl + F', desc: 'Najít text na stránce' },
  { keys: 'Ctrl + Shift + A', desc: 'Hledat v otevřených panelech' },
  { keys: 'Ctrl + Shift + S', desc: 'Zobrazit nebo skrýt postranní panel' },
  { keys: 'Ctrl + Shift + I', desc: 'Otevřít Raven AI' },
  { keys: 'Ctrl + / − / 0', desc: 'Zvětšit, zmenšit nebo obnovit přiblížení stránky' },
  { keys: 'Alt + Shift + H', desc: 'Rychlý štít soukromí (okamžitě zakrýt obrazovku)' },
  { keys: 'F11', desc: 'Režim celé obrazovky' },
];

export function CommandPalette({
  open,
  initialTab = 'actions',
  tabs,
  bookmarks,
  history,
  isDark,
  canReopenClosedTab,
  onClose,
  onNavigate,
  onSelectTab,
  onNewTab,
  onReopenClosedTab,
  onToggleTheme,
  onToggleSidePanel,
  onToggleBookmarksBar,
  onToggleFindBar,
  onClearHistory,
  onSaveTabSession,
  onRestoreTabSession,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'actions' | 'shortcuts'>(initialTab);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setQuery('');
      setSelectedIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open, initialTab]);

  const allItems = useMemo<PaletteItem[]>(() => {
    const actions: PaletteItem[] = [
      {
        id: 'act-new-tab',
        group: 'Rychlé akce',
        title: 'Nová karta',
        shortcut: 'Ctrl+T',
        icon: <Plus className="w-4 h-4" />,
        run: () => onNewTab(false),
      },
      {
        id: 'act-anon-tab',
        group: 'Rychlé akce',
        title: 'Nová anonymní karta',
        shortcut: 'Ctrl+Shift+N',
        icon: <EyeOff className="w-4 h-4" />,
        run: () => onNewTab(true),
      },
      {
        id: 'act-reopen',
        group: 'Rychlé akce',
        title: canReopenClosedTab ? 'Obnovit naposledy zavřenou kartu' : 'Žádná zavřená karta k obnovení',
        shortcut: 'Ctrl+Shift+T',
        icon: <RotateCcw className="w-4 h-4" />,
        run: () => {
          if (canReopenClosedTab) onReopenClosedTab();
        },
      },
      {
        id: 'act-theme',
        group: 'Rychlé akce',
        title: isDark ? 'Přepnout na světlý režim' : 'Přepnout na tmavý režim',
        icon: isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />,
        run: onToggleTheme,
      },
      {
        id: 'act-sidepanel',
        group: 'Rychlé akce',
        title: 'Zobrazit / skrýt postranní panel',
        shortcut: 'Ctrl+Shift+S',
        icon: <PanelRight className="w-4 h-4" />,
        run: onToggleSidePanel,
      },
      {
        id: 'act-bm-bar',
        group: 'Rychlé akce',
        title: 'Zobrazit / skrýt lištu záložek',
        shortcut: 'Ctrl+B',
        icon: <Bookmark className="w-4 h-4" />,
        run: onToggleBookmarksBar,
      },
      {
        id: 'act-find',
        group: 'Rychlé akce',
        title: 'Najít na aktuální stránce',
        shortcut: 'Ctrl+F',
        icon: <Search className="w-4 h-4" />,
        run: onToggleFindBar,
      },
      {
        id: 'act-save-session',
        group: 'Rychlé akce',
        title: `Uložit všechny otevřené panely (${tabs.filter((t) => !t.isAnonymous).length})`,
        subtitle: 'Uloží aktuální relaci pro pozdější obnovení',
        icon: <Bookmark className="w-4 h-4 text-[#1A73E8]" />,
        run: () => onSaveTabSession?.(),
      },
      {
        id: 'act-clear-hist',
        group: 'Rychlé akce',
        title: 'Vymazat historii prohlížení',
        icon: <History className="w-4 h-4 text-rose-500" />,
        run: onClearHistory,
      },
    ];

    const savedSessions: PaletteItem[] = open
      ? loadTabSessions().slice(0, 6).map((s) => ({
          id: `sess-${s.id}`,
          group: 'Uložené relace panelů',
          title: s.name,
          subtitle: `${s.tabs.length} panelů`,
          icon: <RotateCcw className="w-4 h-4 text-emerald-500" />,
          run: () => onRestoreTabSession?.(s),
        }))
      : [];

    const apps: PaletteItem[] = [
      { id: 'app-home', group: 'Aplikace Raven', title: 'Domovská stránka Raven', subtitle: 'raven://home', icon: <SiteFavicon url={RAVEN_HOME_URL} size={18} />, run: () => onNavigate(RAVEN_HOME_URL) },
      { id: 'app-news', group: 'Aplikace Raven', title: 'Raven Zprávy', subtitle: '42 zdrojů bez politiky', icon: <SiteFavicon url={RAVEN_NEWS_URL} size={18} />, run: () => onNavigate(RAVEN_NEWS_URL, 'Zprávy') },
      { id: 'app-ai', group: 'Aplikace Raven', title: 'Raven AI', subtitle: 'Chat, generátor obrázků, nástroje', shortcut: 'Ctrl+Shift+I', icon: <SiteFavicon url={RAVEN_AI_URL} size={18} />, run: () => onNavigate(RAVEN_AI_URL, 'Raven AI') },
      { id: 'app-notes', group: 'Aplikace Raven', title: 'Raven Poznámky', subtitle: 'Šablony, štítky a export .md', icon: <SiteFavicon url={RAVEN_NOTES_URL} size={18} />, run: () => onNavigate(RAVEN_NOTES_URL, 'Raven Poznámky') },
      { id: 'app-focus', group: 'Aplikace Raven', title: 'Raven Soustředění & Zvuky', subtitle: 'Pomodoro + déšť a bílý šum offline', icon: <SiteFavicon url={RAVEN_FOCUS_URL} size={18} />, run: () => onNavigate(RAVEN_FOCUS_URL, 'Raven Soustředění') },
      { id: 'app-board', group: 'Aplikace Raven', title: 'Raven Tabule (Kreslení)', subtitle: 'Skicář, tvary, export PNG offline', icon: <SiteFavicon url={RAVEN_BOARD_URL} size={18} />, run: () => onNavigate(RAVEN_BOARD_URL, 'Raven Tabule') },
      { id: 'app-maps', group: 'Aplikace Raven', title: 'Raven Mapy', subtitle: 'Vyhledávání míst, trasy a okolí', icon: <SiteFavicon url={RAVEN_MAPS_URL} size={18} />, run: () => onNavigate(RAVEN_MAPS_URL, 'Raven Mapy') },
      { id: 'app-calc', group: 'Aplikace Raven', title: 'Raven Kalkulačka Pro', subtitle: 'Vědecká, jednotky, DPH a splátky', icon: <SiteFavicon url={RAVEN_CALC_URL} size={18} />, run: () => onNavigate(RAVEN_CALC_URL, 'Raven Kalkulačka') },
      { id: 'app-clock', group: 'Aplikace Raven', title: 'Raven Hodiny', subtitle: 'Světový čas, časovač a stopky', icon: <SiteFavicon url={RAVEN_CLOCK_URL} size={18} />, run: () => onNavigate(RAVEN_CLOCK_URL, 'Raven Hodiny') },
      { id: 'app-weather', group: 'Aplikace Raven', title: 'Raven Počasí', subtitle: 'Předpověď a teplota', icon: <SiteFavicon url={RAVEN_WEATHER_URL} size={18} />, run: () => onNavigate(RAVEN_WEATHER_URL, 'Počasí') },
      { id: 'app-translate', group: 'Aplikace Raven', title: 'Raven Překladač', subtitle: 'Překlad s hlasy pro 22 jazyků', icon: <SiteFavicon url={RAVEN_TRANSLATE_URL} size={18} />, run: () => onNavigate(RAVEN_TRANSLATE_URL, 'Překladač') },
      { id: 'app-calendar', group: 'Aplikace Raven', title: 'Raven Kalendář', icon: <SiteFavicon url={RAVEN_CALENDAR_URL} size={18} />, run: () => onNavigate(RAVEN_CALENDAR_URL, 'Kalendář') },
      { id: 'app-drive', group: 'Aplikace Raven', title: 'Raven Disk', icon: <SiteFavicon url={RAVEN_DRIVE_URL} size={18} />, run: () => onNavigate(RAVEN_DRIVE_URL, 'Disk') },
      { id: 'app-ext', group: 'Aplikace Raven', title: 'Rozšíření (Chrome Web Store)', subtitle: 'Návod, katalog a správa .crx', icon: <SiteFavicon url="raven://settings?section=extensions" size={18} />, run: () => onNavigate('raven://settings?section=extensions', 'Rozšíření') },
      { id: 'app-bm', group: 'Aplikace Raven', title: 'Záložky', icon: <SiteFavicon url={RAVEN_BOOKMARKS_URL} size={18} />, run: () => onNavigate(RAVEN_BOOKMARKS_URL) },
      { id: 'app-hist', group: 'Aplikace Raven', title: 'Historie', shortcut: 'Ctrl+H', icon: <SiteFavicon url={RAVEN_HISTORY_URL} size={18} />, run: () => onNavigate(RAVEN_HISTORY_URL) },
      { id: 'app-dl', group: 'Aplikace Raven', title: 'Stahování', shortcut: 'Ctrl+J', icon: <SiteFavicon url={RAVEN_DOWNLOADS_URL} size={18} />, run: () => onNavigate(RAVEN_DOWNLOADS_URL) },
      { id: 'app-priv', group: 'Aplikace Raven', title: 'Soukromí a blokování reklam', icon: <SiteFavicon url={RAVEN_PRIVACY_URL} size={18} />, run: () => onNavigate(RAVEN_PRIVACY_URL) },
      { id: 'app-special', group: 'Aplikace Raven', title: 'Speciální funkce a po spuštění', subtitle: 'Obnovení relace, filtr očí, diagnostika', icon: <Sparkles className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8]" />, run: () => onNavigate('raven://settings?section=special', 'Speciální funkce') },
      { id: 'app-set', group: 'Aplikace Raven', title: 'Nastavení Raven', icon: <SiteFavicon url={RAVEN_SETTINGS_URL} size={18} />, run: () => onNavigate(RAVEN_SETTINGS_URL) },
    ];

    const openTabItems: PaletteItem[] = tabs.map((t) => {
      const entry = t.entries[t.currentIndex];
      return {
        id: `tab-${t.id}`,
        group: 'Otevřené karty',
        title: entry?.title || 'Karta',
        subtitle: entry ? formatDomain(entry.url) : '',
        icon: <SiteFavicon url={entry?.url || RAVEN_HOME_URL} label={entry?.title} size={18} />,
        run: () => onSelectTab(t.id),
      };
    });

    const bmItems: PaletteItem[] = bookmarks.slice(0, 12).map((b) => ({
      id: `bm-${b.id}`,
      group: 'Záložky',
      title: b.title,
      subtitle: formatDomain(b.url),
      icon: <SiteFavicon url={b.url} label={b.title} size={18} />,
      run: () => onNavigate(b.url, b.title),
    }));

    const histItems: PaletteItem[] = history.slice(0, 8).map((h) => ({
      id: `hi-${h.id}`,
      group: 'Nedávná historie',
      title: h.title,
      subtitle: formatDomain(h.url),
      icon: <SiteFavicon url={h.url} label={h.title} size={18} />,
      run: () => onNavigate(h.url, h.title),
    }));

    return [...openTabItems, ...actions, ...savedSessions, ...apps, ...bmItems, ...histItems];
  }, [
    open,
    tabs,
    bookmarks,
    history,
    isDark,
    canReopenClosedTab,
    onNewTab,
    onReopenClosedTab,
    onToggleTheme,
    onToggleSidePanel,
    onToggleBookmarksBar,
    onToggleFindBar,
    onClearHistory,
    onSaveTabSession,
    onRestoreTabSession,
    onNavigate,
    onSelectTab,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 20);
    return allItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.subtitle || '').toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [allItems, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  if (!open) return null;

  const executeItem = (item: PaletteItem) => {
    onClose();
    item.run();
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center pt-[12vh] bg-slate-950/55 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Příkazový panel a klávesové zkratky"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[600px] rounded-2xl bg-white dark:bg-[#24262A] border border-[#DADCE0] dark:border-[#3C4043] shadow-2xl overflow-hidden text-[#202124] dark:text-[#E8EAED]"
      >
        {/* Top bar */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#E8EAED] dark:border-[#3C4043]">
          <Command className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setTab('actions');
              setQuery(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                onClose();
              } else if (e.key === 'ArrowDown' && tab === 'actions') {
                e.preventDefault();
                setSelectedIdx((i) => Math.min(filtered.length - 1, i + 1));
              } else if (e.key === 'ArrowUp' && tab === 'actions') {
                e.preventDefault();
                setSelectedIdx((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && tab === 'actions' && filtered[selectedIdx]) {
                e.preventDefault();
                executeItem(filtered[selectedIdx]);
              }
            }}
            placeholder="Hledejte kartu, aplikaci, záložku nebo akci…"
            className="flex-1 bg-transparent text-sm focus:outline-none placeholder:text-[#9AA0A6]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Zavřít příkazový panel"
            className="p-1 text-[#5F6368] hover:text-[#202124] dark:hover:text-white rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center justify-between px-4 py-2 bg-[#F8F9FA] dark:bg-[#1E2024] border-b border-[#E8EAED] dark:border-[#3C4043]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('actions')}
              className={`px-3 py-1 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                tab === 'actions'
                  ? 'bg-[#1A73E8] text-white dark:bg-[#8AB4F8] dark:text-[#202124]'
                  : 'text-[#5F6368] dark:text-[#9AA0A6] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              Příkazy a hledání
            </button>
            <button
              type="button"
              onClick={() => setTab('shortcuts')}
              className={`px-3 py-1 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                tab === 'shortcuts'
                  ? 'bg-[#1A73E8] text-white dark:bg-[#8AB4F8] dark:text-[#202124]'
                  : 'text-[#5F6368] dark:text-[#9AA0A6] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <Keyboard className="w-3 h-3" />
              Klávesové zkratky ({SHORTCUT_LIST.length})
            </button>
          </div>
          <span className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] hidden sm:inline">
            Esc zavřít
          </span>
        </div>

        {/* Content */}
        {tab === 'actions' ? (
          <div className="max-h-[54vh] overflow-y-auto py-1.5">
            {filtered.length === 0 ? (
              <div className="py-8 px-4 text-center space-y-3">
                <p className="text-sm text-[#5F6368] dark:text-[#9AA0A6]">
                  Nic nenalezeno pro „{query}“.
                </p>
                {query.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      const q = query.trim();
                      onClose();
                      onNavigate(`raven://search?q=${encodeURIComponent(q)}`, q);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1A73E8] text-white text-xs font-medium cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5" />
                    Vyhledat na webu: „{query.trim()}“
                  </button>
                )}
              </div>
            ) : (
              filtered.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => executeItem(item)}
                  className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                    idx === selectedIdx
                      ? 'bg-[#E8F0FE] dark:bg-[#8AB4F8]/15'
                      : 'hover:bg-[#F1F3F4] dark:hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-[#F1F3F4] dark:bg-[#303134] inline-flex items-center justify-center shrink-0">
                      {item.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium truncate">{item.title}</div>
                      <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] truncate">
                        {item.group}
                        {item.subtitle ? ` · ${item.subtitle}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.shortcut && (
                      <kbd className="px-1.5 py-0.5 rounded bg-[#F1F3F4] dark:bg-[#303134] border border-[#DADCE0] dark:border-[#3C4043] text-[10.5px] font-mono-tabular text-[#5F6368] dark:text-[#BDC1C6]">
                        {item.shortcut}
                      </kbd>
                    )}
                    <ArrowRight className="w-3.5 h-3.5 text-[#9AA0A6]" />
                  </div>
                </button>
              ))
            )}
          </div>
        ) : (
          <div className="max-h-[54vh] overflow-y-auto p-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {SHORTCUT_LIST.map((sc) => (
              <div
                key={sc.keys}
                className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl bg-[#F8F9FA] dark:bg-[#1E2024] border border-[#E8EAED] dark:border-[#3C4043]"
              >
                <span className="text-[12px] leading-snug text-[#3C4043] dark:text-[#E8EAED]">
                  {sc.desc}
                </span>
                <kbd className="px-2 py-0.5 rounded-md bg-white dark:bg-[#2B2D32] border border-[#DADCE0] dark:border-[#4B4F55] text-[10.5px] font-mono-tabular font-medium whitespace-nowrap shrink-0 text-[#1A73E8] dark:text-[#8AB4F8]">
                  {sc.keys}
                </kbd>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
