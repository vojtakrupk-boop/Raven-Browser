import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Banknote,
  Bookmark,
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cloud,
  CloudRain,
  CloudSun,
  Download,
  ExternalLink,
  Folder,
  Hourglass,
  Languages,
  MapPin,
  Newspaper,
  Palette,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Sun,
  Timer,
  Trash2,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import {
  BreathingWidgetContent,
  ColorPaletteWidgetContent,
  DecisionWidgetContent,
  HabitsWidgetContent,
  PasswordWidgetContent,
  SnippetsWidgetContent,
  StopwatchWidgetContent,
} from './ExtraHomeWidgets';
import { loadCalendarEvents } from '../core/calendarStore';
import { callRavenTranslate, fetchNeutralNewsClient } from '../core/desktopBridge';
import { detectInstantAnswer, evaluateSafeMath, formatCzechNumber } from '../core/instantAnswers';
import { getDaysUntilDate, getNamedayInfo } from '../core/namedays';
import type {
  Bookmark as BookmarkType,
  BrowserSettings,
  DownloadItem,
  HistoryRecord,
  NeutralNewsCategory,
  NeutralNewsItem,
  PrivacyStats,
  ReadingListItem,
} from '../core/types';
import {
  formatDomain,
  RAVEN_BOOKMARKS_URL,
  RAVEN_CALENDAR_URL,
  RAVEN_DOWNLOADS_URL,
  RAVEN_HISTORY_URL,
  RAVEN_NEWS_URL,
  RAVEN_PRIVACY_URL,
  RAVEN_TRANSLATE_URL,
  RAVEN_WEATHER_URL,
} from '../core/urlUtils';
import {
  normalizeWidgetConfigs,
  WORLD_CLOCK_PRESETS,
  type CountdownWidgetConfig,
  type FxWidgetConfig,
  type NoteTone,
  type WidgetConfigs,
} from '../core/widgetConfigs';
import type { HomeWidgetId } from '../core/widgets';
import { SiteFavicon } from './SiteFavicon';

interface HomeWidgetsProps {
  widgets: HomeWidgetId[];
  settings: BrowserSettings;
  downloads: DownloadItem[];
  bookmarks: BookmarkType[];
  readingList: ReadingListItem[];
  history?: HistoryRecord[];
  privacyStats: PrivacyStats;
  onNavigate: (url: string, title?: string) => void;
  onMoveWidget: (id: HomeWidgetId, dir: 'left' | 'right') => void;
  onRemoveWidget: (id: HomeWidgetId) => void;
  onOpenCustomize: () => void;
  onUpdateSettings?: (patch: Partial<BrowserSettings>) => void;
}

function formatBytesShort(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}

function weatherLabel(code: number | null): string {
  if (code === null) return 'Načítám…';
  if (code === 0) return 'Jasno';
  if (code <= 2) return 'Polojasno';
  if (code === 3) return 'Zataženo';
  if (code >= 71 && code <= 77) return 'Sněžení';
  if (code >= 51) return 'Déšť';
  return 'Oblačno';
}

function WeatherIcon({ code, className = 'w-6 h-6' }: { code: number | null; className?: string }) {
  if (code === null || code === 0) return <Sun className={`${className} text-amber-400`} />;
  if (code <= 2) return <CloudSun className={`${className} text-amber-300`} />;
  if (code >= 71 && code <= 77) return <Snowflake className={`${className} text-sky-300`} />;
  if (code >= 51) return <CloudRain className={`${className} text-sky-400`} />;
  return <Cloud className={`${className} text-slate-400 dark:text-slate-300`} />;
}

function playFocusChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.12, now + i * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.5);
    });
  } catch {
    // ignore audio block
  }
}

const CZECH_DAYS = ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So'];

function NewsThumb({ item }: { item: NeutralNewsItem }) {
  const [failed, setFailed] = useState(false);

  if (!item.thumbnailUrl || failed) {
    return (
      <div className="w-[88px] h-[54px] shrink-0 rounded-xl bg-[#F1F3F4] dark:bg-[#303134] flex items-center justify-center text-[#5F6368] dark:text-[#9AA0A6]">
        <Newspaper className="w-5 h-5" />
      </div>
    );
  }

  return (
    <img
      src={item.thumbnailUrl}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-[88px] h-[54px] shrink-0 rounded-xl object-cover bg-[#F1F3F4] dark:bg-[#303134]"
    />
  );
}

function WidgetShell({
  id,
  index,
  total,
  icon,
  title,
  actionLabel,
  onAction,
  onMove,
  onRemove,
  configPanel,
  onToggleConfig,
  configOpen,
  surfaceClass,
  children,
}: {
  id: HomeWidgetId;
  index: number;
  total: number;
  icon: React.ReactNode;
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  onMove: (id: HomeWidgetId, dir: 'left' | 'right') => void;
  onRemove: (id: HomeWidgetId) => void;
  configPanel?: React.ReactNode;
  onToggleConfig?: () => void;
  configOpen?: boolean;
  surfaceClass?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={`group relative flex flex-col justify-between min-h-[180px] p-4 rounded-2xl border transition-colors ${
        surfaceClass ||
        'bg-white/95 dark:bg-[#292A2D]/95 backdrop-blur-md border-[#DADCE0] dark:border-[#3C4043] text-[#202124] dark:text-[#E8EAED]'
      }`}
    >
      {/* Subtle Hover Controls to Configure / Reorder / Remove */}
      <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity absolute -top-2.5 right-3 flex items-center gap-0.5 bg-white dark:bg-[#303134] border border-[#DADCE0] dark:border-[#3C4043] rounded-full px-1.5 py-0.5 shadow-sm z-20">
        {configPanel && onToggleConfig && (
          <button
            type="button"
            onClick={onToggleConfig}
            aria-label={`Přizpůsobit ${title}`}
            title="Nastavit tento widget"
            className={`p-0.5 cursor-pointer rounded-full ${
              configOpen
                ? 'text-[var(--raven-accent)]'
                : 'text-[#5F6368] hover:text-[#202124] dark:text-[#9AA0A6] dark:hover:text-[#E8EAED]'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="button"
          disabled={index === 0}
          onClick={() => onMove(id, 'left')}
          aria-label={`Posunout ${title} vlevo`}
          className="p-0.5 text-[#5F6368] hover:text-[#202124] dark:text-[#9AA0A6] dark:hover:text-[#E8EAED] disabled:opacity-30 cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={index === total - 1}
          onClick={() => onMove(id, 'right')}
          aria-label={`Posunout ${title} vpravo`}
          className="p-0.5 text-[#5F6368] hover:text-[#202124] dark:text-[#9AA0A6] dark:hover:text-[#E8EAED] disabled:opacity-30 cursor-pointer"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onRemove(id)}
          aria-label={`Odebrat widget ${title}`}
          className="p-0.5 text-[#5F6368] hover:text-red-600 dark:text-[#9AA0A6] dark:hover:text-red-400 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          {icon}
          <h2 className="text-[14px] font-medium tracking-[-0.01em] truncate">{title}</h2>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {configPanel && onToggleConfig && (
            <button
              type="button"
              onClick={onToggleConfig}
              aria-label={`Nastavení widgetu ${title}`}
              title="Upravit widget"
              className={`p-1 rounded-md transition-colors cursor-pointer ${
                configOpen
                  ? 'bg-black/[0.08] dark:bg-white/[0.12] text-[var(--raven-accent)]'
                  : 'text-[#5F6368] dark:text-[#9AA0A6] opacity-70 hover:opacity-100 hover:bg-black/[0.06] dark:hover:bg-white/[0.08]'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5" />
            </button>
          )}
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="text-[12px] font-medium text-[#1A73E8] dark:text-[#8AB4F8] hover:underline inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
            >
              <span>{actionLabel}</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {configOpen && configPanel ? (
        <div className="flex-1 flex flex-col justify-between gap-2.5 text-xs bg-[#F8F9FA] dark:bg-[#202124] border border-[#E8EAED] dark:border-[#3C4043] rounded-xl p-3">
          {configPanel}
        </div>
      ) : (
        <div className="flex-1 flex flex-col justify-center min-h-0">{children}</div>
      )}
    </section>
  );
}

function NewsWidgetContent({
  settings,
  categoryOverride,
  count,
  onNavigate,
}: {
  settings: BrowserSettings;
  categoryOverride: string;
  count: number;
  onNavigate: (url: string, title?: string) => void;
}) {
  const [items, setItems] = useState<NeutralNewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  const cat: NeutralNewsCategory =
    categoryOverride && categoryOverride !== 'default'
      ? (categoryOverride as NeutralNewsCategory)
      : 'all';
  const catsKey = (settings.newsCategories || []).join(',');
  const blockedKey = (settings.newsBlockedSources || []).join(',');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    fetchNeutralNewsClient(cat, Math.max(6, count + 2), controller.signal, {
      categories: cat === 'all' ? settings.newsCategories : undefined,
      excludeSources: settings.newsBlockedSources,
    })
      .then((res) => {
        const sorted = [...res.items].sort(
          (a, b) => Number(Boolean(b.thumbnailUrl)) - Number(Boolean(a.thumbnailUrl))
        );
        setItems(sorted.slice(0, count));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [cat, count, catsKey, blockedKey]);

  if (loading) {
    return (
      <div className="space-y-3 animate-pulse">
        {[0, 1].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="w-[88px] h-[54px] rounded-xl bg-slate-200 dark:bg-white/10 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 bg-slate-200 dark:bg-white/10 rounded w-11/12" />
              <div className="h-2.5 bg-slate-200 dark:bg-white/10 rounded w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6] py-4">
        Žádné zprávy neodpovídají vašemu výběru rubrik/zdrojů.{' '}
        <button
          type="button"
          onClick={() => onNavigate('raven://settings?section=news', 'Zprávy a obsah')}
          className="text-[#1A73E8] dark:text-[#8AB4F8] underline cursor-pointer"
        >
          Upravit filtr
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onNavigate(item.url, item.title)}
          className="w-full flex items-center gap-3 text-left rounded-lg hover:bg-[#F1F3F4] dark:hover:bg-white/[0.05] p-1 -m-1 transition-colors cursor-pointer"
        >
          <NewsThumb item={item} />
          <div className="min-w-0 flex-1">
            <div className="text-[12.5px] font-medium leading-[1.35] line-clamp-2 text-[#202124] dark:text-[#E8EAED]">
              {item.title}
            </div>
            <div className="mt-1 text-[11px] text-[#5F6368] dark:text-[#9AA0A6] truncate">
              {item.source} · {item.relativeTime}
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}

function WeatherWidgetContent({
  settings,
  unit,
  onNavigate,
}: {
  settings: BrowserSettings;
  unit: 'C' | 'F';
  onNavigate: (url: string, title?: string) => void;
}) {
  const [data, setData] = useState<{
    tempC: number | null;
    code: number | null;
    days: Array<{ label: string; code: number; maxTempC: number }>;
  }>({ tempC: null, code: null, days: [] });

  const lat = settings.weatherLocation?.lat ?? 50.186;
  const lon = settings.weatherLocation?.lon ?? 15.041;
  const city = settings.weatherLocation?.name || settings.weatherCity || 'Nymburk';

  const fmt = (c: number) => (unit === 'F' ? Math.round((c * 9) / 5 + 32) : Math.round(c));

  useEffect(() => {
    const controller = new AbortController();
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max&forecast_days=4&timezone=auto`,
      { signal: controller.signal }
    )
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (json: {
          current?: { temperature_2m?: number; weather_code?: number };
          daily?: { time?: string[]; weather_code?: number[]; temperature_2m_max?: number[] };
        } | null) => {
          if (!json?.current) return;
          const times = json.daily?.time || [];
          const codes = json.daily?.weather_code || [];
          const maxTemps = json.daily?.temperature_2m_max || [];
          const days = times.slice(0, 4).map((iso, idx) => {
            const d = new Date(`${iso}T12:00:00`);
            const label = idx === 0 ? 'Dnes' : idx === 1 ? 'Zítra' : CZECH_DAYS[d.getDay()];
            return {
              label,
              code: codes[idx] ?? 1,
              maxTempC: maxTemps[idx] ?? json.current?.temperature_2m ?? 0,
            };
          });
          setData({
            tempC: json.current.temperature_2m ?? 0,
            code: json.current.weather_code ?? 0,
            days,
          });
        }
      )
      .catch(() => {});
    return () => controller.abort();
  }, [lat, lon]);

  return (
    <button
      type="button"
      onClick={() => onNavigate(RAVEN_WEATHER_URL, 'Raven Počasí')}
      className="w-full h-full flex flex-col justify-between text-left cursor-pointer"
    >
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[36px] leading-none font-normal tracking-tight tabular-nums">
            {data.tempC !== null ? `${fmt(data.tempC)}°${unit}` : `—°${unit}`}
          </div>
          <div className="mt-1.5 text-[12.5px] text-[#5F6368] dark:text-[#9AA0A6] inline-flex items-center gap-1.5">
            <span>{weatherLabel(data.code)}</span>
            <span className="text-[#9AA0A6] dark:text-white/30">·</span>
            <span className="inline-flex items-center gap-0.5 text-[#5F6368] dark:text-[#9AA0A6]">
              <MapPin className="w-3 h-3" />
              {city}
            </span>
          </div>
        </div>
        <WeatherIcon code={data.code} className="w-12 h-12 shrink-0" />
      </div>

      {data.days.length > 0 && (
        <div className="mt-4 pt-2.5 border-t border-[#E8EAED] dark:border-[#3C4043] grid grid-cols-4 gap-2 text-center">
          {data.days.map((d) => (
            <div key={d.label} className="flex flex-col items-center gap-1">
              <span className="text-[10.5px] text-[#5F6368] dark:text-[#9AA0A6]">{d.label}</span>
              <WeatherIcon code={d.code} className="w-4 h-4" />
              <span className="text-[11.5px] font-medium font-mono-tabular">{fmt(d.maxTempC)}°</span>
            </div>
          ))}
        </div>
      )}
    </button>
  );
}

function DownloadsWidgetContent({
  downloads,
  onNavigate,
}: {
  downloads: DownloadItem[];
  onNavigate: (url: string, title?: string) => void;
}) {
  const recent = downloads.slice(0, 2);

  if (recent.length === 0) {
    return (
      <div className="flex flex-col items-start justify-center gap-2 py-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#E8EEF9] dark:bg-[#3B82F6]/15 text-[#1A73E8] dark:text-[#8AB4F8] inline-flex items-center justify-center shrink-0">
            <Download className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[13px] font-medium">Žádné aktivní stahování</div>
            <div className="text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6]">
              Nově stažené soubory se zobrazí tady.
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {recent.map((dl) => (
        <button
          key={dl.id}
          type="button"
          onClick={() => onNavigate(RAVEN_DOWNLOADS_URL)}
          className="w-full flex items-center gap-3 text-left rounded-lg hover:bg-[#F1F3F4] dark:hover:bg-white/[0.05] p-1.5 -m-1.5 transition-colors cursor-pointer"
        >
          <div className="w-10 h-10 rounded-lg bg-[#E8EEF9] dark:bg-[#3B82F6]/15 text-[#1A73E8] dark:text-[#8AB4F8] inline-flex items-center justify-center shrink-0">
            <Download className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-medium truncate">{dl.filename}</div>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#E8EAED] dark:bg-[#3C4043] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#1A73E8] dark:bg-[#3B82F6]"
                style={{ width: dl.status === 'completed' ? '100%' : '52%' }}
              />
            </div>
            <div className="mt-1 text-[11px] text-[#5F6368] dark:text-[#9AA0A6] font-mono-tabular">
              {formatBytesShort(dl.sizeBytes)} ·{' '}
              {dl.status === 'completed'
                ? 'Dokončeno'
                : dl.status === 'cancelled'
                  ? 'Zrušeno'
                  : 'Stahuje se…'}
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}

function ClockWidgetContent({ config }: { config: WidgetConfigs['clock'] }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const fmtOpts: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    ...(config.showSeconds ? { second: '2-digit' } : {}),
    hour12: !config.use24h,
  };

  return (
    <div className="space-y-3">
      <div>
        <div className="text-[36px] leading-none font-normal font-mono-tabular tracking-tight">
          {now.toLocaleTimeString('cs-CZ', fmtOpts)}
        </div>
        <div className="mt-1 text-xs text-[#5F6368] dark:text-[#9AA0A6] capitalize">
          {now.toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long' })}
        </div>
      </div>
      <div className="pt-2 border-t border-[#E8EAED] dark:border-[#3C4043] grid grid-cols-3 gap-2">
        {config.zones.slice(0, 3).map((z) => (
          <div key={z.tz}>
            <div className="text-[10.5px] text-[#5F6368] dark:text-[#9AA0A6] truncate">{z.city}</div>
            <div className="text-xs font-medium font-mono-tabular">
              {now.toLocaleTimeString('cs-CZ', {
                timeZone: z.tz,
                hour: '2-digit',
                minute: '2-digit',
                hour12: !config.use24h,
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MiniCalculatorContent() {
  const [expr, setExpr] = useState('');
  const result = expr.trim() ? evaluateSafeMath(expr) : null;

  return (
    <div className="space-y-2.5">
      <input
        type="text"
        value={expr}
        onChange={(e) => setExpr(e.target.value)}
        placeholder="Např. (120 + 45) * 3"
        className="w-full h-9 px-3 rounded-lg bg-[#F1F3F4] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-sm font-mono-tabular focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
      />
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">Výsledek</span>
        <span className="text-xl font-semibold font-mono-tabular text-[#1A73E8] dark:text-[#8AB4F8]">
          {result !== null ? formatCzechNumber(result) : '—'}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', '0', '.', 'C', '+'].map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setExpr((prev) => (k === 'C' ? '' : prev + k))}
            className="h-7 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-white/8 dark:hover:bg-white/15 font-mono-tabular cursor-pointer"
          >
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}

function NotesWidgetContent({ config }: { config: WidgetConfigs['notes'] }) {
  const [note, setNote] = useState(() => {
    try {
      return localStorage.getItem('raven_quick_note') || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('raven_quick_note', note);
    } catch {
      // ignore
    }
  }, [note]);

  return (
    <textarea
      value={note}
      onChange={(e) => setNote(e.target.value)}
      placeholder="Napište si rychlou poznámku…"
      className={`w-full h-[118px] resize-none p-2.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] leading-relaxed focus:outline-none focus:border-[var(--raven-accent)] ${
        config.fontSize === 'md' ? 'text-sm' : 'text-xs'
      }`}
    />
  );
}

interface TodoItem {
  id: string;
  text: string;
  done: boolean;
}

function TodoWidgetContent({ config }: { config: WidgetConfigs['todo'] }) {
  const [todos, setTodos] = useState<TodoItem[]>(() => {
    try {
      const raw = localStorage.getItem('raven_quick_todos');
      return raw ? (JSON.parse(raw) as TodoItem[]) : [];
    } catch {
      return [];
    }
  });
  const [draft, setDraft] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem('raven_quick_todos', JSON.stringify(todos));
    } catch {
      // ignore
    }
  }, [todos]);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    setTodos((prev) => [{ id: `td-${Date.now()}`, text: trimmed, done: false }, ...prev].slice(0, 18));
    setDraft('');
  };

  const visible = config.hideCompleted ? todos.filter((t) => !t.done) : todos;
  const doneCount = todos.filter((t) => t.done).length;

  return (
    <div className="space-y-2">
      <form onSubmit={add} className="flex gap-1.5">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Přidat úkol…"
          className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-white/8 border border-slate-200/70 dark:border-white/10 text-xs focus:outline-none focus:border-[var(--raven-accent)]"
        />
        <button
          type="submit"
          aria-label="Přidat úkol"
          className="w-8 h-8 rounded-lg raven-accent-bg text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
        </button>
      </form>
      <ul className="space-y-1 max-h-[84px] overflow-y-auto">
        {visible.length === 0 ? (
          <li className="text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6] py-2">
            {todos.length > 0 ? 'Všechny úkoly jsou hotové!' : 'Zatím žádné úkoly.'}
          </li>
        ) : (
          visible.map((t) => (
            <li key={t.id} className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  setTodos((prev) => prev.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))
                }
                className={`w-4 h-4 rounded border inline-flex items-center justify-center shrink-0 cursor-pointer ${
                  t.done
                    ? 'raven-accent-bg border-transparent text-white'
                    : 'border-slate-300 dark:border-white/25'
                }`}
              >
                {t.done && <Check className="w-3 h-3" />}
              </button>
              <span className={`flex-1 truncate ${t.done ? 'line-through opacity-50' : ''}`}>
                {t.text}
              </span>
              <button
                type="button"
                onClick={() => setTodos((prev) => prev.filter((x) => x.id !== t.id))}
                aria-label="Smazat úkol"
                className="text-slate-400 hover:text-red-500 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </li>
          ))
        )}
      </ul>
      {doneCount > 0 && (
        <button
          type="button"
          onClick={() => setTodos((prev) => prev.filter((x) => !x.done))}
          className="text-[11px] text-[#5F6368] hover:text-red-600 dark:text-[#9AA0A6] dark:hover:text-red-400 cursor-pointer"
        >
          Smazat splněné ({doneCount})
        </button>
      )}
    </div>
  );
}

const CONVERTER_PRESET_DEFAULT: Record<'currency' | 'length' | 'temp', string> = {
  currency: '20% z 500',
  length: '10 km na míle',
  temp: '25 °C na °F',
};

function ConverterWidgetContent({ preset }: { preset: 'currency' | 'length' | 'temp' }) {
  const [query, setQuery] = useState(CONVERTER_PRESET_DEFAULT[preset]);
  useEffect(() => {
    setQuery(CONVERTER_PRESET_DEFAULT[preset]);
  }, [preset]);
  const answer = detectInstantAnswer(query);

  return (
    <div className="space-y-2.5">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Např. 25 °C na °F"
        className="w-full h-9 px-3 rounded-lg bg-[#F1F3F4] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-xs focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
      />
      <div className="text-xl font-semibold font-mono-tabular text-[#1A73E8] dark:text-[#8AB4F8]">
        {answer && answer.kind === 'unit'
          ? `${answer.formattedResult} ${answer.toUnit}`
          : answer && answer.kind === 'percentage'
            ? answer.formattedResult
            : '—'}
      </div>
      <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
        Zkuste: 5 kg na lb · 20% z 500 · 25 °C na °F
      </div>
    </div>
  );
}

type FocusPhase = 'focus' | 'short' | 'long';

function PomodoroWidgetContent({
  config,
}: {
  config: WidgetConfigs['pomodoro'];
}) {
  const [phase, setPhase] = useState<FocusPhase>('focus');
  const [secondsLeft, setSecondsLeft] = useState(config.focusMinutes * 60);
  const [running, setRunning] = useState(false);
  const [sessionsDone, setSessionsDone] = useState(0);
  const configRef = useRef(config);
  configRef.current = config;

  const durationForPhase = (p: FocusPhase) =>
    p === 'focus'
      ? config.focusMinutes * 60
      : p === 'short'
        ? config.shortBreakMinutes * 60
        : config.longBreakMinutes * 60;

  // Sync timer when user customizes minutes while paused
  useEffect(() => {
    if (!running) {
      setSecondsLeft(durationForPhase(phase));
    }
  }, [config.focusMinutes, config.shortBreakMinutes, config.longBreakMinutes, phase]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        const cfg = configRef.current;
        if (cfg.soundEnabled) {
          playFocusChime();
        }
        let nextPhase: FocusPhase = 'focus';
        if (phase === 'focus') {
          setSessionsDone((count) => {
            const nextCount = count + 1;
            nextPhase = nextCount % cfg.sessionGoal === 0 ? 'long' : 'short';
            return nextCount;
          });
        } else {
          nextPhase = 'focus';
        }
        setPhase(nextPhase);
        if (!cfg.autoStart) setRunning(false);
        return nextPhase === 'focus'
          ? cfg.focusMinutes * 60
          : nextPhase === 'short'
            ? cfg.shortBreakMinutes * 60
            : cfg.longBreakMinutes * 60;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, phase]);

  const totalForPhase = Math.max(1, durationForPhase(phase));
  const pct = Math.min(100, Math.max(0, ((totalForPhase - secondsLeft) / totalForPhase) * 100));
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-3">
      {/* Phase Switcher */}
      <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#F1F3F4] dark:bg-[#202124]">
        {([
          { id: 'focus' as const, label: `${config.focusMinutes}m` },
          { id: 'short' as const, label: `Krátká ${config.shortBreakMinutes}m` },
          { id: 'long' as const, label: `Dlouhá ${config.longBreakMinutes}m` },
        ]).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setRunning(false);
              setPhase(tab.id);
              setSecondsLeft(durationForPhase(tab.id));
            }}
            className={`flex-1 py-1 px-2 rounded-md text-[11px] font-medium transition cursor-pointer ${
              phase === tab.id
                ? 'bg-white dark:bg-[#303134] text-[#202124] dark:text-[#E8EAED] shadow-sm'
                : 'text-[#5F6368] dark:text-[#9AA0A6]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="text-[36px] leading-none font-mono-tabular">{mm}:{ss}</div>
          <div className="mt-1.5 text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6] flex items-center gap-2">
            <span>
              {running
                ? phase === 'focus'
                  ? 'Soustředění běží'
                  : 'Přestávka běží'
                : `Cíl: ${sessionsDone}/${config.sessionGoal} bloků`}
            </span>
            {config.soundEnabled ? (
              <Volume2 className="w-3 h-3 opacity-70" />
            ) : (
              <VolumeX className="w-3 h-3 opacity-50" />
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            aria-label={running ? 'Pozastavit' : 'Spustit'}
            className="w-10 h-10 rounded-full raven-accent-bg text-white inline-flex items-center justify-center cursor-pointer shadow-sm"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(durationForPhase(phase));
            }}
            aria-label="Resetovat časovač"
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-white/10 inline-flex items-center justify-center cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="h-1.5 rounded-full bg-[#E8EAED] dark:bg-[#3C4043] overflow-hidden">
        <div
          className="h-full rounded-full raven-accent-bg transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function QuickTranslateWidgetContent({ config }: { config: WidgetConfigs['translate'] }) {
  const [text, setText] = useState('');
  const [out, setOut] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      const res = await callRavenTranslate(text.trim(), config.sourceLang, config.targetLang);
      setOut(res.translatedText);
    } catch {
      setOut('Překlad se nezdařil.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={run} className="space-y-2">
      <div className="flex gap-1.5">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Přeložit (${config.targetLang.toUpperCase()})…`}
          className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-white/8 border border-slate-200/70 dark:border-white/10 text-xs focus:outline-none focus:border-[#1A73E8]"
        />
        <button
          type="submit"
          className="px-2.5 h-8 rounded-lg raven-accent-bg text-white text-xs font-medium cursor-pointer shrink-0"
        >
          {busy ? '…' : 'OK'}
        </button>
      </div>
      <div className="min-h-[50px] p-2 rounded-xl bg-slate-100/70 dark:bg-white/5 text-xs text-slate-700 dark:text-slate-200">
        {out || 'Zadejte slovo nebo větu a stiskněte OK.'}
      </div>
    </form>
  );
}

function CalendarWidgetContent({ onNavigate }: { onNavigate: (url: string, title?: string) => void }) {
  const today = new Date().toISOString().slice(0, 10);
  const events = loadCalendarEvents()
    .filter((ev) => ev.date >= today)
    .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))
    .slice(0, 2);

  if (events.length === 0) {
    return (
      <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
        Žádné nadcházející události.{' '}
        <button
          type="button"
          onClick={() => onNavigate(RAVEN_CALENDAR_URL, 'Raven Kalendář')}
          className="text-[#1A73E8] dark:text-[#8AB4F8] underline cursor-pointer"
        >
          Naplánovat
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {events.map((ev) => (
        <button
          key={ev.id}
          type="button"
          onClick={() => onNavigate(RAVEN_CALENDAR_URL, 'Raven Kalendář')}
          className="w-full text-left flex items-center justify-between gap-2 p-2 rounded-lg bg-[#F1F3F4] dark:bg-[#303134]/60 hover:bg-[#E8EAED] dark:hover:bg-[#303134] transition cursor-pointer"
        >
          <span className="text-xs font-medium truncate">{ev.title}</span>
          <span className="text-[11px] font-mono-tabular text-[#5F6368] dark:text-[#9AA0A6] shrink-0">
            {ev.date.slice(5)} · {ev.startTime}
          </span>
        </button>
      ))}
    </div>
  );
}

const NOTE_TONE_CLASS: Record<NoteTone, string> = {
  default: 'bg-white/95 dark:bg-[#292A2D]/95 border-[#DADCE0] dark:border-[#3C4043] text-[#202124] dark:text-[#E8EAED]',
  amber: 'bg-amber-50/95 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/50 text-amber-950 dark:text-amber-50',
  sky: 'bg-sky-50/95 dark:bg-sky-950/60 border-sky-200 dark:border-sky-800/50 text-sky-950 dark:text-sky-50',
  emerald: 'bg-emerald-50/95 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/50 text-emerald-950 dark:text-emerald-50',
};

interface FxApiPayload {
  dateLabel: string;
  source: string;
  rates: Array<{ code: string; name: string; amount: number; rateCzk: number; perOneCzk: number }>;
}

function FxWidgetContent({ config }: { config: FxWidgetConfig }) {
  const [data, setData] = useState<FxApiPayload | null>(null);
  const [error, setError] = useState(false);
  const [amount, setAmount] = useState('100');

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/fx', { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('HTTP'))))
      .then((json: FxApiPayload) => setData(json))
      .catch((err) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        setError(true);
      });
    return () => controller.abort();
  }, []);

  if (error) {
    return <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">Kurzy ČNB se nepodařilo načíst.</p>;
  }
  if (!data) {
    return <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">Načítám denní kurzy ČNB…</p>;
  }

  const featured = data.rates.filter((r) => ['EUR', 'USD', 'GBP', 'PLN'].includes(r.code));
  const selected = data.rates.find((r) => r.code === config.baseCode) || data.rates[0];
  const numericAmount = Number(amount.replace(',', '.'));
  const converted = selected && Number.isFinite(numericAmount) ? numericAmount * selected.perOneCzk : null;

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-1.5">
        {featured.slice(0, 4).map((r) => (
          <div
            key={r.code}
            className="px-2.5 py-1.5 rounded-lg bg-[#F1F3F4] dark:bg-[#303134]/70 flex items-center justify-between text-xs"
          >
            <span className="font-semibold">{r.code}</span>
            <span className="font-mono-tabular text-[#1A73E8] dark:text-[#8AB4F8]">
              {r.perOneCzk.toFixed(2)} Kč
            </span>
          </div>
        ))}
      </div>
      {selected && (
        <div className="flex items-center gap-2 pt-0.5">
          <input
            type="number"
            min="0"
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-label={`Částka v ${selected.code}`}
            className="w-20 h-7 px-2 rounded-lg bg-[#F1F3F4] dark:bg-[#303134] text-xs font-mono-tabular focus:outline-none focus:ring-1 focus:ring-[#1A73E8]"
          />
          <span className="text-[11px] font-medium text-[#5F6368] dark:text-[#9AA0A6]">
            {selected.code} ≈
          </span>
          <span className="text-xs font-semibold font-mono-tabular ml-auto">
            {converted !== null
              ? `${converted.toLocaleString('cs-CZ', { maximumFractionDigits: 2 })} Kč`
              : '—'}
          </span>
        </div>
      )}
      <div className="text-[10.5px] text-[#5F6368] dark:text-[#9AA0A6]">
        Zdroj: ČNB · {data.dateLabel}
      </div>
    </div>
  );
}

function NamedayWidgetContent() {
  const now = new Date();
  const info = getNamedayInfo(now);
  const progress = Math.min(100, Math.round((info.dayOfYear / info.daysInYear) * 100));
  const dateLabel = now.toLocaleDateString('cs-CZ', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div className="space-y-2.5">
      <div>
        <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] capitalize">{dateLabel}</div>
        <div className="text-xl font-semibold tracking-tight mt-0.5">{info.name}</div>
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
          <span>{info.weekNumber}. týden · {info.dayOfYear}. den</span>
          <span className="font-mono-tabular">{progress} % roku</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[#E8EAED] dark:bg-[#3C4043] overflow-hidden">
          <div className="h-full rounded-full raven-accent-bg" style={{ width: `${progress}%` }} />
        </div>
      </div>
      <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
        Do konce roku zbývá <strong className="font-mono-tabular text-[#202124] dark:text-[#E8EAED]">{info.daysLeftInYear}</strong> dní.
      </div>
    </div>
  );
}

function CountdownWidgetContent({ config }: { config: CountdownWidgetConfig }) {
  const daysLeft = getDaysUntilDate(config.targetDate);
  const label =
    daysLeft === null
      ? 'Neplatné datum'
      : daysLeft > 0
        ? daysLeft === 1
          ? 'den zbývá'
          : daysLeft < 5
            ? 'dny zbývají'
            : 'dní zbývá'
        : daysLeft === 0
          ? 'právě dnes!'
          : Math.abs(daysLeft) === 1
            ? 'den po termínu'
            : 'dní po termínu';

  return (
    <div className="space-y-1.5">
      <div className="text-xs font-medium text-[#5F6368] dark:text-[#9AA0A6] truncate">
        {config.title}
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-semibold font-mono-tabular tracking-tight text-[#1A73E8] dark:text-[#8AB4F8]">
          {daysLeft !== null ? Math.abs(daysLeft) : '—'}
        </span>
        <span className="text-xs font-medium text-[#5F6368] dark:text-[#9AA0A6]">{label}</span>
      </div>
      <div className="text-[11px] font-mono-tabular text-[#5F6368] dark:text-[#9AA0A6]">
        Cílové datum: {config.targetDate}
      </div>
    </div>
  );
}

export function HomeWidgets({
  widgets,
  settings,
  downloads,
  bookmarks,
  readingList,
  history = [],
  privacyStats,
  onNavigate,
  onMoveWidget,
  onRemoveWidget,
  onOpenCustomize,
  onUpdateSettings,
}: HomeWidgetsProps) {
  const [openConfigId, setOpenConfigId] = useState<HomeWidgetId | null>(null);
  const cfg = useMemo(() => normalizeWidgetConfigs(settings.widgetConfigs), [settings.widgetConfigs]);

  const patchWidgetConfig = <K extends keyof WidgetConfigs>(
    key: K,
    patch: Partial<WidgetConfigs[K]>
  ) => {
    if (!onUpdateSettings) return;
    onUpdateSettings({
      widgetConfigs: {
        ...cfg,
        [key]: { ...cfg[key], ...patch },
      },
    });
  };

  if (widgets.length === 0) {
    return (
      <div className="flex justify-center pb-5 px-5">
        <button
          type="button"
          onClick={onOpenCustomize}
          className="px-4 py-2 rounded-lg bg-white/95 dark:bg-[#292A2D]/95 border border-[#DADCE0] dark:border-[#3C4043] text-xs font-medium text-[#202124] dark:text-[#E8EAED] inline-flex items-center gap-2 shadow-sm hover:brightness-105 transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Přidat widgety na plochu
        </button>
      </div>
    );
  }

  return (
    <div className="relative z-10 w-full max-w-[1220px] mx-auto px-4 sm:px-6 pb-4 sm:pb-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {widgets.map((id, idx) => {
          const isCfgOpen = openConfigId === id;
          const common = {
            id,
            index: idx,
            total: widgets.length,
            onMove: onMoveWidget,
            onRemove: onRemoveWidget,
            configOpen: isCfgOpen,
            onToggleConfig: onUpdateSettings
              ? () => setOpenConfigId((prev) => (prev === id ? null : id))
              : undefined,
          };

          switch (id) {
            case 'news':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<Newspaper className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6] shrink-0" />}
                  title="Hlavní zprávy"
                  actionLabel="Zobrazit více"
                  onAction={() => onNavigate(RAVEN_NEWS_URL, 'Zprávy')}
                  configPanel={
                    <div className="space-y-2.5">
                      <label className="block">
                        <span className="text-[11px] font-medium block mb-1">Rubrika</span>
                        <select
                          value={cfg.news.category}
                          onChange={(e) => patchWidgetConfig('news', { category: e.target.value })}
                          className="w-full h-8 px-2 rounded-lg bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]"
                        >
                          <option value="default">Podle globálního nastavení</option>
                          <option value="svet">Svět</option>
                          <option value="veda">Věda a technologie</option>
                          <option value="doprava">Doprava</option>
                          <option value="sport">Sport</option>
                          <option value="kultura">Kultura</option>
                          <option value="priroda">Příroda</option>
                          <option value="cestovani">Cestování</option>
                        </select>
                      </label>
                      <label className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium">Počet zpráv: {cfg.news.count}</span>
                        <input
                          type="range"
                          min={2}
                          max={5}
                          value={cfg.news.count}
                          onChange={(e) => patchWidgetConfig('news', { count: Number(e.target.value) })}
                          className="w-24 accent-[var(--raven-accent)]"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => onNavigate('raven://settings?section=news', 'Zprávy a obsah')}
                        className="text-[11px] text-[#1A73E8] dark:text-[#8AB4F8] hover:underline cursor-pointer"
                      >
                        Filtrovat zdroje (iDNES, ČT24, Novinky…) →
                      </button>
                    </div>
                  }
                >
                  <NewsWidgetContent
                    settings={settings}
                    categoryOverride={cfg.news.category}
                    count={cfg.news.count}
                    onNavigate={onNavigate}
                  />
                </WidgetShell>
              );

            case 'weather':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<Sun className="w-4 h-4 text-amber-400 shrink-0" />}
                  title="Počasí"
                  actionLabel="Předpověď"
                  onAction={() => onNavigate(RAVEN_WEATHER_URL, 'Raven Počasí')}
                  configPanel={
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium">Jednotky teploty</span>
                        <div className="flex gap-1">
                          {(['C', 'F'] as const).map((u) => (
                            <button
                              key={u}
                              type="button"
                              onClick={() => {
                                patchWidgetConfig('weather', { unit: u });
                                onUpdateSettings?.({ weatherUnit: u });
                              }}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                                (cfg.weather.unit || settings.weatherUnit || 'C') === u
                                  ? 'raven-accent-bg text-white'
                                  : 'bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]'
                              }`}
                            >
                              °{u}
                            </button>
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate(RAVEN_WEATHER_URL, 'Raven Počasí')}
                        className="text-[11px] text-[#1A73E8] dark:text-[#8AB4F8] hover:underline cursor-pointer"
                      >
                        Změnit město v aplikaci Počasí →
                      </button>
                    </div>
                  }
                >
                  <WeatherWidgetContent
                    settings={settings}
                    unit={settings.weatherUnit || cfg.weather.unit || 'C'}
                    onNavigate={onNavigate}
                  />
                </WidgetShell>
              );

            case 'downloads':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<Folder className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6] shrink-0" />}
                  title="Stahování"
                  actionLabel="Zobrazit vše"
                  onAction={() => onNavigate(RAVEN_DOWNLOADS_URL)}
                >
                  <DownloadsWidgetContent downloads={downloads} onNavigate={onNavigate} />
                </WidgetShell>
              );

            case 'clock':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<CalendarDays className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8] shrink-0" />}
                  title="Hodiny a světový čas"
                  configPanel={
                    <div className="space-y-2">
                      <label className="flex items-center justify-between cursor-pointer">
                        <span>24hodinový formát</span>
                        <input
                          type="checkbox"
                          checked={cfg.clock.use24h}
                          onChange={(e) => {
                            patchWidgetConfig('clock', { use24h: e.target.checked });
                            onUpdateSettings?.({ clock24h: e.target.checked });
                          }}
                          className="accent-[var(--raven-accent)]"
                        />
                      </label>
                      <label className="flex items-center justify-between cursor-pointer">
                        <span>Zobrazovat sekundy</span>
                        <input
                          type="checkbox"
                          checked={cfg.clock.showSeconds}
                          onChange={(e) => patchWidgetConfig('clock', { showSeconds: e.target.checked })}
                          className="accent-[var(--raven-accent)]"
                        />
                      </label>
                      <div>
                        <span className="text-[11px] font-medium block mb-1">Světová města (max 3)</span>
                        <div className="flex flex-wrap gap-1">
                          {WORLD_CLOCK_PRESETS.slice(0, 6).map((preset) => {
                            const selected = cfg.clock.zones.some((z) => z.tz === preset.tz);
                            return (
                              <button
                                key={preset.tz}
                                type="button"
                                onClick={() => {
                                  const next = selected
                                    ? cfg.clock.zones.filter((z) => z.tz !== preset.tz)
                                    : [...cfg.clock.zones, preset].slice(-3);
                                  patchWidgetConfig('clock', {
                                    zones: next.length > 0 ? next : [preset],
                                  });
                                }}
                                className={`px-2 py-0.5 rounded-md text-[10.5px] cursor-pointer ${
                                  selected
                                    ? 'raven-accent-bg text-white'
                                    : 'bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]'
                                }`}
                              >
                                {preset.city}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  }
                >
                  <ClockWidgetContent
                    config={{
                      ...cfg.clock,
                      use24h: settings.clock24h ?? cfg.clock.use24h,
                    }}
                  />
                </WidgetShell>
              );

            case 'calculator':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<span className="text-sm font-mono font-bold text-[#1A73E8] dark:text-[#8AB4F8]">±</span>}
                  title="Kalkulačka"
                >
                  <MiniCalculatorContent />
                </WidgetShell>
              );

            case 'notes':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<BookOpen className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8] shrink-0" />}
                  title="Rychlé poznámky"
                  surfaceClass={NOTE_TONE_CLASS[cfg.notes.tone]}
                  configPanel={
                    <div className="space-y-2.5">
                      <div>
                        <span className="text-[11px] font-medium block mb-1">Barva karty</span>
                        <div className="flex items-center gap-2">
                          {([
                            { id: 'default' as const, cls: 'bg-slate-200 dark:bg-slate-600' },
                            { id: 'amber' as const, cls: 'bg-amber-300' },
                            { id: 'sky' as const, cls: 'bg-sky-300' },
                            { id: 'emerald' as const, cls: 'bg-emerald-300' },
                          ]).map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              aria-label={`Tón ${t.id}`}
                              onClick={() => patchWidgetConfig('notes', { tone: t.id })}
                              className={`w-6 h-6 rounded-full ${t.cls} cursor-pointer ${
                                cfg.notes.tone === t.id ? 'ring-2 ring-[var(--raven-accent)] ring-offset-1' : ''
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium">Velikost písma</span>
                        <div className="flex gap-1">
                          {(['sm', 'md'] as const).map((sz) => (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => patchWidgetConfig('notes', { fontSize: sz })}
                              className={`px-2 py-0.5 rounded text-[11px] cursor-pointer ${
                                cfg.notes.fontSize === sz
                                  ? 'raven-accent-bg text-white'
                                  : 'bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]'
                              }`}
                            >
                              {sz === 'sm' ? 'Menší' : 'Větší'}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  }
                >
                  <NotesWidgetContent config={cfg.notes} />
                </WidgetShell>
              );

            case 'todo':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                  title={cfg.todo.titleLabel}
                  configPanel={
                    <div className="space-y-2">
                      <label className="block">
                        <span className="text-[11px] font-medium block mb-1">Název seznamu</span>
                        <input
                          type="text"
                          value={cfg.todo.titleLabel}
                          onChange={(e) => patchWidgetConfig('todo', { titleLabel: e.target.value })}
                          className="w-full h-8 px-2 rounded-lg bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]"
                        />
                      </label>
                      <label className="flex items-center justify-between cursor-pointer">
                        <span>Skrýt splněné úkoly</span>
                        <input
                          type="checkbox"
                          checked={cfg.todo.hideCompleted}
                          onChange={(e) => patchWidgetConfig('todo', { hideCompleted: e.target.checked })}
                          className="accent-[var(--raven-accent)]"
                        />
                      </label>
                    </div>
                  }
                >
                  <TodoWidgetContent config={cfg.todo} />
                </WidgetShell>
              );

            case 'converter':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<ArrowRight className="w-4 h-4 text-sky-400 shrink-0" />}
                  title="Převodník jednotek"
                  configPanel={
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium">Výchozí převod</span>
                      <select
                        value={cfg.converter.preset}
                        onChange={(e) =>
                          patchWidgetConfig('converter', {
                            preset: e.target.value as 'currency' | 'length' | 'temp',
                          })
                        }
                        className="h-7 px-2 rounded-lg bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] text-[11px]"
                      >
                        <option value="length">Délka (km → mi)</option>
                        <option value="temp">Teplota (°C → °F)</option>
                        <option value="currency">Procenta</option>
                      </select>
                    </div>
                  }
                >
                  <ConverterWidgetContent preset={cfg.converter.preset} />
                </WidgetShell>
              );

            case 'pomodoro':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<Sun className="w-4 h-4 text-rose-400 shrink-0" />}
                  title={cfg.pomodoro.label}
                  configPanel={
                    <div className="space-y-2">
                      <label className="block">
                        <span className="text-[10.5px] font-medium block mb-0.5">Název časovače</span>
                        <input
                          type="text"
                          value={cfg.pomodoro.label}
                          onChange={(e) => patchWidgetConfig('pomodoro', { label: e.target.value })}
                          className="w-full h-7 px-2 rounded-md bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] text-[11.5px]"
                        />
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        <label className="block">
                          <span className="text-[10px] text-[#5F6368] block">Práce (m)</span>
                          <input
                            type="number"
                            min={1}
                            max={120}
                            value={cfg.pomodoro.focusMinutes}
                            onChange={(e) =>
                              patchWidgetConfig('pomodoro', { focusMinutes: Number(e.target.value) || 25 })
                            }
                            className="w-full h-7 px-1.5 rounded-md bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] text-[11.5px] font-mono-tabular"
                          />
                        </label>
                        <label className="block">
                          <span className="text-[10px] text-[#5F6368] block">Krátká (m)</span>
                          <input
                            type="number"
                            min={1}
                            max={30}
                            value={cfg.pomodoro.shortBreakMinutes}
                            onChange={(e) =>
                              patchWidgetConfig('pomodoro', { shortBreakMinutes: Number(e.target.value) || 5 })
                            }
                            className="w-full h-7 px-1.5 rounded-md bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] text-[11.5px] font-mono-tabular"
                          />
                        </label>
                        <label className="block">
                          <span className="text-[10px] text-[#5F6368] block">Dlouhá (m)</span>
                          <input
                            type="number"
                            min={5}
                            max={60}
                            value={cfg.pomodoro.longBreakMinutes}
                            onChange={(e) =>
                              patchWidgetConfig('pomodoro', { longBreakMinutes: Number(e.target.value) || 15 })
                            }
                            className="w-full h-7 px-1.5 rounded-md bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] text-[11.5px] font-mono-tabular"
                          />
                        </label>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px]">
                          <input
                            type="checkbox"
                            checked={cfg.pomodoro.soundEnabled}
                            onChange={(e) => patchWidgetConfig('pomodoro', { soundEnabled: e.target.checked })}
                            className="accent-[var(--raven-accent)]"
                          />
                          Zvuk
                        </label>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px]">
                          <input
                            type="checkbox"
                            checked={cfg.pomodoro.autoStart}
                            onChange={(e) => patchWidgetConfig('pomodoro', { autoStart: e.target.checked })}
                            className="accent-[var(--raven-accent)]"
                          />
                          Auto-start
                        </label>
                        <label className="inline-flex items-center gap-1 text-[11px]">
                          Cíl
                          <input
                            type="number"
                            min={1}
                            max={12}
                            value={cfg.pomodoro.sessionGoal}
                            onChange={(e) =>
                              patchWidgetConfig('pomodoro', { sessionGoal: Number(e.target.value) || 4 })
                            }
                            className="w-10 h-6 px-1 rounded bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] text-center font-mono-tabular"
                          />
                        </label>
                      </div>
                    </div>
                  }
                >
                  <PomodoroWidgetContent config={cfg.pomodoro} />
                </WidgetShell>
              );

            case 'calendar':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<CalendarDays className="w-4 h-4 text-rose-400 shrink-0" />}
                  title="Kalendář"
                  actionLabel="Otevřít"
                  onAction={() => onNavigate(RAVEN_CALENDAR_URL, 'Raven Kalendář')}
                >
                  <CalendarWidgetContent onNavigate={onNavigate} />
                </WidgetShell>
              );

            case 'bookmarks':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<Bookmark className="w-4 h-4 text-amber-400 shrink-0" />}
                  title="Záložky"
                  actionLabel="Všechny"
                  onAction={() => onNavigate(RAVEN_BOOKMARKS_URL)}
                >
                  <div className="space-y-1.5">
                    {bookmarks.slice(0, 3).map((bm) => (
                      <button
                        key={bm.id}
                        type="button"
                        onClick={() => onNavigate(bm.url, bm.title)}
                        className="w-full flex items-center justify-between gap-2 text-left text-xs py-1 px-2 -mx-2 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/6 cursor-pointer"
                      >
                        <span className="truncate font-medium">{bm.title}</span>
                        <span className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] shrink-0 font-mono-tabular">
                          {formatDomain(bm.url)}
                        </span>
                      </button>
                    ))}
                  </div>
                </WidgetShell>
              );

            case 'reading-list':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<BookOpen className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8] shrink-0" />}
                  title="Seznam ke čtení"
                >
                  {readingList.length === 0 ? (
                    <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                      Ukládejte články na později pomocí ikony v postranním panelu.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {readingList.slice(0, 3).map((rl) => (
                        <button
                          key={rl.id}
                          type="button"
                          onClick={() => onNavigate(rl.url, rl.title)}
                          className="w-full flex items-center justify-between gap-2 text-left text-xs py-1 px-2 -mx-2 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/6 cursor-pointer"
                        >
                          <span className="truncate font-medium">{rl.title}</span>
                          <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </WidgetShell>
              );

            case 'translate':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<Languages className="w-4 h-4 text-sky-400 shrink-0" />}
                  title="Rychlý překlad"
                  actionLabel="Překladač"
                  onAction={() => onNavigate(RAVEN_TRANSLATE_URL, 'Raven Překladač')}
                  configPanel={
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block">
                        <span className="text-[10.5px] block mb-0.5">Z jazyka</span>
                        <select
                          value={cfg.translate.sourceLang}
                          onChange={(e) => patchWidgetConfig('translate', { sourceLang: e.target.value })}
                          className="w-full h-7 px-1.5 rounded-md bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] text-[11px]"
                        >
                          <option value="auto">Auto</option>
                          <option value="cs">Čeština</option>
                          <option value="en">Angličtina</option>
                          <option value="de">Němčina</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-[10.5px] block mb-0.5">Do jazyka</span>
                        <select
                          value={cfg.translate.targetLang}
                          onChange={(e) => patchWidgetConfig('translate', { targetLang: e.target.value })}
                          className="w-full h-7 px-1.5 rounded-md bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] text-[11px]"
                        >
                          <option value="en">Angličtina</option>
                          <option value="cs">Čeština</option>
                          <option value="de">Němčina</option>
                          <option value="es">Španělština</option>
                        </select>
                      </label>
                    </div>
                  }
                >
                  <QuickTranslateWidgetContent config={cfg.translate} />
                </WidgetShell>
              );

            case 'fx':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<Banknote className="w-4 h-4 text-emerald-500 shrink-0" />}
                  title="Kurzy měn (ČNB)"
                  configPanel={
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium">Převádět měnu</span>
                      <select
                        value={cfg.fx.baseCode}
                        onChange={(e) => patchWidgetConfig('fx', { baseCode: e.target.value })}
                        className="h-7 px-2 rounded-lg bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] text-[11px]"
                      >
                        <option value="EUR">EUR (Euro)</option>
                        <option value="USD">USD (Dolar)</option>
                        <option value="GBP">GBP (Libra)</option>
                        <option value="PLN">PLN (Zlotý)</option>
                        <option value="CHF">CHF (Frank)</option>
                      </select>
                    </div>
                  }
                >
                  <FxWidgetContent config={cfg.fx} />
                </WidgetShell>
              );

            case 'nameday':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<Sparkles className="w-4 h-4 text-amber-500 shrink-0" />}
                  title="Svátek a den"
                >
                  <NamedayWidgetContent />
                </WidgetShell>
              );

            case 'countdown':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<Hourglass className="w-4 h-4 text-indigo-400 shrink-0" />}
                  title="Odpočet události"
                  configPanel={
                    <div className="space-y-2">
                      <label className="block">
                        <span className="text-[10.5px] font-medium block mb-0.5">Název události</span>
                        <input
                          type="text"
                          value={cfg.countdown.title}
                          onChange={(e) => patchWidgetConfig('countdown', { title: e.target.value })}
                          className="w-full h-7 px-2 rounded-md bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] text-[11.5px]"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[10.5px] font-medium block mb-0.5">Datum</span>
                        <input
                          type="date"
                          value={cfg.countdown.targetDate}
                          onChange={(e) => patchWidgetConfig('countdown', { targetDate: e.target.value })}
                          className="w-full h-7 px-2 rounded-md bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] text-[11.5px] font-mono-tabular"
                        />
                      </label>
                    </div>
                  }
                >
                  <CountdownWidgetContent config={cfg.countdown} />
                </WidgetShell>
              );

            case 'recent': {
              const uniqueRecent: HistoryRecord[] = [];
              const seen = new Set<string>();
              for (const h of history) {
                const key = formatDomain(h.url);
                if (seen.has(key)) continue;
                seen.add(key);
                uniqueRecent.push(h);
                if (uniqueRecent.length >= 4) break;
              }
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<Clock className="w-4 h-4 text-sky-500 shrink-0" />}
                  title="Poslední navštívené"
                  actionLabel="Historie"
                  onAction={() => onNavigate(RAVEN_HISTORY_URL)}
                >
                  {uniqueRecent.length === 0 ? (
                    <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                      Navštívené weby se zde automaticky zobrazí pro rychlý návrat.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {uniqueRecent.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onNavigate(item.url, item.title)}
                          className="w-full flex items-center gap-2.5 text-left text-xs py-1 px-2 -mx-2 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/6 cursor-pointer"
                        >
                          <SiteFavicon url={item.url} label={item.title} size={18} rounded="squircle" />
                          <span className="truncate font-medium flex-1">{item.title}</span>
                          <span className="text-[10.5px] text-[#5F6368] dark:text-[#9AA0A6] shrink-0 font-mono-tabular">
                            {formatDomain(item.url)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </WidgetShell>
              );
            }

            case 'privacy':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />}
                  title="Ochrana soukromí"
                  actionLabel="Nastavení"
                  onAction={() => onNavigate(RAVEN_PRIVACY_URL)}
                >
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <div className="text-xl font-semibold font-mono-tabular">
                        {privacyStats.adsBlocked ?? 0}
                      </div>
                      <div className="text-[10.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                        Blokováno reklam
                      </div>
                    </div>
                    <div>
                      <div className="text-xl font-semibold font-mono-tabular">
                        {privacyStats.trackersBlocked}
                      </div>
                      <div className="text-[10.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                        Trackerů
                      </div>
                    </div>
                    <div>
                      <div className="text-xl font-semibold font-mono-tabular">
                        {privacyStats.trackingParamsStripped}
                      </div>
                      <div className="text-[10.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                        Očištěno URL
                      </div>
                    </div>
                  </div>
                </WidgetShell>
              );

            case 'breathing':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<Wind className="w-4 h-4 text-sky-400 shrink-0" />}
                  title="Dechová pauza"
                  actionLabel="Soustředění"
                  onAction={() => onNavigate('raven://focus', 'Soustředění')}
                >
                  <BreathingWidgetContent />
                </WidgetShell>
              );

            case 'stopwatch':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<Timer className="w-4 h-4 text-indigo-400 shrink-0" />}
                  title="Stopky s mezičasy"
                >
                  <StopwatchWidgetContent />
                </WidgetShell>
              );

            case 'color':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<Palette className="w-4 h-4 text-pink-400 shrink-0" />}
                  title="Barevná paleta"
                >
                  <ColorPaletteWidgetContent />
                </WidgetShell>
              );

            case 'habits':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                  title="Denní návyky"
                >
                  <HabitsWidgetContent />
                </WidgetShell>
              );

            case 'snippets':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<BookOpen className="w-4 h-4 text-amber-400 shrink-0" />}
                  title="Rychlé úryvky"
                >
                  <SnippetsWidgetContent />
                </WidgetShell>
              );

            case 'password':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<ShieldCheck className="w-4 h-4 text-indigo-400 shrink-0" />}
                  title="Generátor hesel"
                >
                  <PasswordWidgetContent />
                </WidgetShell>
              );

            case 'decision':
              return (
                <WidgetShell
                  key={id}
                  {...common}
                  icon={<Sparkles className="w-4 h-4 text-pink-400 shrink-0" />}
                  title="Kostka a rozhodovač"
                >
                  <DecisionWidgetContent />
                </WidgetShell>
              );
          }
        })}
      </div>
    </div>
  );
}
