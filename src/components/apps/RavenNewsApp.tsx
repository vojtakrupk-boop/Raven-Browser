import { useEffect, useMemo, useState } from 'react';
import {
  Newspaper,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { fetchNeutralNewsClient } from '../../core/desktopBridge';
import type { BrowserSettings, NeutralNewsCategory, NeutralNewsItem } from '../../core/types';

interface RavenNewsAppProps {
  settings?: BrowserSettings;
  onNavigate: (url: string, title?: string) => void;
  onOpenInNewTab: (url: string) => void;
}

const NEWS_CATEGORIES: Array<{ id: NeutralNewsCategory; label: string }> = [
  { id: 'all', label: 'Pro vás' },
  { id: 'svet', label: 'Svět' },
  { id: 'veda', label: 'Věda a technologie' },
  { id: 'doprava', label: 'Doprava' },
  { id: 'sport', label: 'Sport' },
  { id: 'kultura', label: 'Kultura' },
  { id: 'priroda', label: 'Příroda' },
  { id: 'cestovani', label: 'Cestování' },
];

const SOURCE_STYLE: Record<string, { label: string; bg: string; fg: string }> = {
  'iDNES.cz': { label: 'iD', bg: 'bg-[#CC0000]', fg: 'text-white' },
  'Novinky.cz': { label: 'N', bg: 'bg-[#C4161C]', fg: 'text-white' },
  'Seznam Zprávy': { label: 'SZ', bg: 'bg-[#CC0000]', fg: 'text-white' },
  'ČT24': { label: 'ČT', bg: 'bg-[#004494]', fg: 'text-white' },
  'Aktuálně.cz': { label: 'A', bg: 'bg-[#E31E24]', fg: 'text-white' },
  'iROZHLAS': { label: 'iR', bg: 'bg-[#0055A5]', fg: 'text-white' },
  'Deník.cz': { label: 'D', bg: 'bg-[#005CA9]', fg: 'text-white' },
  'České noviny': { label: 'ČTK', bg: 'bg-[#1E3A8A]', fg: 'text-white' },
  'Reflex.cz': { label: 'R', bg: 'bg-[#111827]', fg: 'text-white' },
  'E15.cz': { label: 'E15', bg: 'bg-[#E11D48]', fg: 'text-white' },
  'Forbes Česko': { label: 'F', bg: 'bg-[#18181B]', fg: 'text-white' },
  'CzechCrunch': { label: 'CC', bg: 'bg-[#0F172A]', fg: 'text-white' },
  'Živě.cz': { label: 'Ž', bg: 'bg-[#D97706]', fg: 'text-white' },
  'Lupa.cz': { label: 'L', bg: 'bg-[#2563EB]', fg: 'text-white' },
  'Root.cz': { label: 'Rt', bg: 'bg-[#16A34A]', fg: 'text-white' },
  'Cnews.cz': { label: 'Cn', bg: 'bg-[#0284C7]', fg: 'text-white' },
  'Svět Androida': { label: 'SA', bg: 'bg-[#059669]', fg: 'text-white' },
  'Auto.cz': { label: 'Au', bg: 'bg-[#DC2626]', fg: 'text-white' },
  'fDrive.cz': { label: 'fD', bg: 'bg-[#0EA5E9]', fg: 'text-white' },
  'Sport.cz': { label: 'Sp', bg: 'bg-[#15803D]', fg: 'text-white' },
  'BBC Věda': { label: 'BBC', bg: 'bg-[#111827]', fg: 'text-white' },
  'NASA': { label: 'NS', bg: 'bg-[#0B3D91]', fg: 'text-white' },
  'Radiožurnál': { label: 'RŽ', bg: 'bg-[#0055A5]', fg: 'text-white' },
  'Hospodářské noviny': { label: 'HN', bg: 'bg-[#1E3A8A]', fg: 'text-white' },
  'Lidovky.cz': { label: 'LN', bg: 'bg-[#0F172A]', fg: 'text-white' },
  'VědaŽivě': { label: 'VŽ', bg: 'bg-[#7C3AED]', fg: 'text-white' },
  'Dotekománie': { label: 'Dt', bg: 'bg-[#2563EB]', fg: 'text-white' },
  'Mobilenet': { label: 'Mb', bg: 'bg-[#0891B2]', fg: 'text-white' },
  'SmartMania': { label: 'SM', bg: 'bg-[#EA580C]', fg: 'text-white' },
  'AVmania': { label: 'AV', bg: 'bg-[#4F46E5]', fg: 'text-white' },
  'Ars Technica': { label: 'Ars', bg: 'bg-[#F97316]', fg: 'text-white' },
  'TechCrunch': { label: 'TC', bg: 'bg-[#16A34A]', fg: 'text-white' },
  'The Verge': { label: 'TV', bg: 'bg-[#9333EA]', fg: 'text-white' },
  'The Guardian Věda': { label: 'TG', bg: 'bg-[#052962]', fg: 'text-white' },
  'Zdopravy.cz': { label: 'Zd', bg: 'bg-[#0284C7]', fg: 'text-white' },
  'Autoforum': { label: 'AF', bg: 'bg-[#B91C1C]', fg: 'text-white' },
  'Garáž.cz': { label: 'G', bg: 'bg-[#18181B]', fg: 'text-white' },
  'iSport.cz': { label: 'iS', bg: 'bg-[#16A34A]', fg: 'text-white' },
  'Cestujlevně': { label: 'CL', bg: 'bg-[#0D9488]', fg: 'text-white' },
  'MovieZone': { label: 'MZ', bg: 'bg-[#B45309]', fg: 'text-white' },
  'Totalfilm': { label: 'TF', bg: 'bg-[#DC2626]', fg: 'text-white' },
  'Hrej.cz': { label: 'Hr', bg: 'bg-[#4338CA]', fg: 'text-white' },
};

function SourceBadge({ source }: { source: string }) {
  const st = SOURCE_STYLE[source] || { label: (source[0] || 'Z').toUpperCase(), bg: 'bg-[#5F6368]', fg: 'text-white' };
  return (
    <span className="inline-flex items-center gap-1.5 min-w-0">
      <span
        className={`w-4 h-4 rounded-[3px] ${st.bg} ${st.fg} text-[9px] font-bold inline-flex items-center justify-center shrink-0 leading-none tracking-tighter`}
        aria-hidden="true"
      >
        {st.label}
      </span>
      <span className="text-[12px] font-medium text-[#3C4043] dark:text-[#BDC1C6] truncate">
        {source}
      </span>
    </span>
  );
}

function NewsThumb({
  item,
  className,
}: {
  item: NeutralNewsItem;
  className: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!item.thumbnailUrl || failed) {
    return (
      <div
        className={`${className} bg-[#F1F3F4] dark:bg-[#303134] flex items-center justify-center text-[#9AA0A6] shrink-0`}
      >
        <Newspaper className="w-5 h-5 opacity-60" />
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
      className={`${className} object-cover bg-[#F1F3F4] dark:bg-[#303134] shrink-0`}
    />
  );
}

export function RavenNewsApp({ settings, onNavigate, onOpenInNewTab }: RavenNewsAppProps) {
  const [category, setCategory] = useState<NeutralNewsCategory>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<NeutralNewsItem[]>([]);
  const [sources, setSources] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const allowedCats = settings?.newsCategories;
  const blockedSources = settings?.newsBlockedSources;
  const blockedKeywords = settings?.newsBlockedKeywords;
  const catsKey = (allowedCats || []).join(',');
  const blockedKey = (blockedSources || []).join(',');
  const keywordsKey = (blockedKeywords || []).join(',');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    fetchNeutralNewsClient(category, 120, controller.signal, {
      categories: allowedCats && allowedCats.length > 0 ? allowedCats : undefined,
      excludeSources: blockedSources && blockedSources.length > 0 ? blockedSources : undefined,
      excludeKeywords: blockedKeywords && blockedKeywords.length > 0 ? blockedKeywords : undefined,
    })
      .then((res) => {
        setItems(res.items);
        setSources(res.sources);
      })
      .catch((err) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        setError('Nepodařilo se načíst nejnovější zprávy. Zkuste to za chvíli.');
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [category, refreshTick, catsKey, blockedKey, keywordsKey]);

  const availableSources = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      counts.set(item.source, (counts.get(item.source) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [items]);

  const visibleItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (sourceFilter !== 'all' && item.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q) ||
        (item.snippet || '').toLowerCase().includes(q)
      );
    });
  }, [items, query, sourceFilter]);

  const todayLabel = useMemo(() => {
    const raw = new Date().toLocaleDateString('cs-CZ', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, []);

  const openArticle = (e: React.MouseEvent, item: NeutralNewsItem) => {
    if (e.ctrlKey || e.metaKey || e.button === 1) {
      e.preventDefault();
      onOpenInNewTab(item.url);
      return;
    }
    onNavigate(item.url, item.title);
  };

  const leadItem = visibleItems[0];
  const sideItems = visibleItems.slice(1, 5);
  const gridItems = visibleItems.slice(5);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-[#F8F9FA] dark:bg-[#202124] text-[#202124] dark:text-[#E8EAED]">
      {/* Google News Sticky Top Bar */}
      <header className="sticky top-0 z-20 bg-white dark:bg-[#202124] border-b border-[#DADCE0] dark:border-[#3C4043]">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-baseline gap-2.5 shrink-0">
              <h1 className="text-[22px] font-medium tracking-[-0.02em] text-[#202124] dark:text-[#E8EAED]">
                <span className="font-semibold text-[#1A73E8] dark:text-[#8AB4F8]">Raven</span> Zprávy
              </h1>
              <span className="hidden md:inline text-[12px] text-[#5F6368] dark:text-[#9AA0A6]">
                {todayLabel}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-1 max-w-[440px] justify-end">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Hledat témata nebo zdroje"
                  aria-label="Filtrovat zprávy"
                  className="w-full h-9 pl-10 pr-3 rounded-lg bg-[#F1F3F4] dark:bg-[#303134] border border-transparent focus:bg-white dark:focus:bg-[#292A2D] focus:border-[#1A73E8] dark:focus:border-[#8AB4F8] text-[13px] text-[#202124] dark:text-[#E8EAED] placeholder:text-[#5F6368] dark:placeholder:text-[#9AA0A6] focus:outline-none transition-colors"
                />
              </div>
              <button
                type="button"
                onClick={() => onNavigate('raven://settings?section=news', 'Zprávy a obsah')}
                aria-label="Upravit zdroje a témata zpráv"
                title="Upravit zdroje a témata zpráv"
                className="w-9 h-9 rounded-full hover:bg-[#F1F3F4] dark:hover:bg-[#303134] text-[#5F6368] dark:text-[#9AA0A6] inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setRefreshTick((t) => t + 1)}
                aria-label="Obnovit zprávy"
                title="Obnovit zprávy"
                className="w-9 h-9 rounded-full hover:bg-[#F1F3F4] dark:hover:bg-[#303134] text-[#5F6368] dark:text-[#9AA0A6] inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <nav aria-label="Rubriky zpráv" className="flex items-center gap-1 mt-2 overflow-x-auto no-scrollbar">
            {NEWS_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`px-3 py-2.5 text-[13.5px] font-medium whitespace-nowrap shrink-0 border-b-[3px] -mb-px transition-colors cursor-pointer ${
                    active
                      ? 'border-[#1A73E8] dark:border-[#8AB4F8] text-[#1A73E8] dark:text-[#8AB4F8]'
                      : 'border-transparent text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-[#E8EAED]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Source Filter Strip */}
        {!loading && !error && availableSources.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setSourceFilter('all')}
              className={`px-3 py-1 rounded-full text-[12px] font-medium whitespace-nowrap transition cursor-pointer ${
                sourceFilter === 'all'
                  ? 'bg-[#1A73E8] text-white dark:bg-[#8AB4F8] dark:text-[#202124]'
                  : 'bg-white dark:bg-[#292A2D] text-[#5F6368] dark:text-[#BDC1C6] border border-[#DADCE0] dark:border-[#3C4043] hover:bg-[#F1F3F4] dark:hover:bg-[#303134]'
              }`}
            >
              Všechny zdroje ({items.length})
            </button>
            {availableSources.map(([srcName, count]) => (
              <button
                key={srcName}
                type="button"
                onClick={() => setSourceFilter((prev) => (prev === srcName ? 'all' : srcName))}
                className={`px-3 py-1 rounded-full text-[12px] font-medium whitespace-nowrap transition cursor-pointer ${
                  sourceFilter === srcName
                    ? 'bg-[#1A73E8] text-white dark:bg-[#8AB4F8] dark:text-[#202124]'
                    : 'bg-white dark:bg-[#292A2D] text-[#5F6368] dark:text-[#BDC1C6] border border-[#DADCE0] dark:border-[#3C4043] hover:bg-[#F1F3F4] dark:hover:bg-[#303134]'
                }`}
              >
                {srcName} <span className="opacity-70">{count}</span>
              </button>
            ))}
          </div>
        )}
        {/* Loading Skeleton */}
        {loading && (
          <div className="rounded-2xl bg-white dark:bg-[#292A2D] p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
            <div className="lg:col-span-7 space-y-3">
              <div className="aspect-[16/9] rounded-xl bg-[#E8EAED] dark:bg-[#3C4043]" />
              <div className="h-3.5 bg-[#E8EAED] dark:bg-[#3C4043] rounded w-1/4" />
              <div className="h-6 bg-[#E8EAED] dark:bg-[#3C4043] rounded w-11/12" />
              <div className="h-4 bg-[#E8EAED] dark:bg-[#3C4043] rounded w-4/5" />
            </div>
            <div className="lg:col-span-5 space-y-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-start justify-between gap-3">
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-[#E8EAED] dark:bg-[#3C4043] rounded w-1/3" />
                    <div className="h-4 bg-[#E8EAED] dark:bg-[#3C4043] rounded w-full" />
                  </div>
                  <div className="w-[84px] h-[58px] rounded-lg bg-[#E8EAED] dark:bg-[#3C4043] shrink-0" />
                </div>
              ))}
            </div>
          </div>
        )}

        {!loading && error && (
          <div className="p-5 rounded-xl bg-white dark:bg-[#292A2D] border border-red-200 dark:border-red-900/50 text-sm text-red-600 dark:text-red-300">
            {error}
          </div>
        )}

        {!loading && !error && visibleItems.length === 0 && (
          <div className="p-8 text-center rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] text-sm text-[#5F6368] dark:text-[#9AA0A6]">
            Pro vybraný filtr nejsou momentálně k dispozici žádné neutrální zprávy.
          </div>
        )}

        {/* Featured Google News Top Stories Card */}
        {!loading && !error && leadItem && (
          <section className="rounded-2xl bg-white dark:bg-[#292A2D] p-5 sm:p-6 shadow-[0_1px_2px_rgba(60,64,67,0.12)] dark:shadow-none dark:border dark:border-[#3C4043]">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="text-[19px] font-medium text-[#1A73E8] dark:text-[#8AB4F8]">
                Hlavní události
              </h2>
              <span className="text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6] truncate">
                {sources.length} aktivních zdrojů · {visibleItems.length} článků
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Lead Hero Article */}
              <button
                type="button"
                onClick={(e) => openArticle(e, leadItem)}
                onAuxClick={(e) => {
                  if (e.button === 1) {
                    e.preventDefault();
                    onOpenInNewTab(leadItem.url);
                  }
                }}
                className="lg:col-span-7 group text-left flex flex-col cursor-pointer"
              >
                <div className="w-full overflow-hidden rounded-xl bg-[#F1F3F4] dark:bg-[#303134]">
                  <NewsThumb item={leadItem} className="w-full aspect-[16/9]" />
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <SourceBadge source={leadItem.source} />
                  <span className="text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6] font-mono-tabular shrink-0">
                    {leadItem.relativeTime}
                  </span>
                </div>
                <h3 className="mt-1.5 text-[21px] sm:text-[23px] font-medium leading-[1.28] text-[#202124] dark:text-[#E8EAED] group-hover:text-[#1A73E8] dark:group-hover:text-[#8AB4F8] transition-colors">
                  {leadItem.title}
                </h3>
                {leadItem.snippet && (
                  <p className="mt-2 text-[13.5px] text-[#5F6368] dark:text-[#9AA0A6] leading-relaxed line-clamp-2">
                    {leadItem.snippet}
                  </p>
                )}
              </button>

              {/* Stacked Secondary Headlines */}
              {sideItems.length > 0 && (
                <div className="lg:col-span-5 divide-y divide-[#E8EAED] dark:divide-[#3C4043] flex flex-col justify-between lg:border-l lg:border-[#E8EAED] lg:dark:border-[#3C4043] lg:pl-6">
                  {sideItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={(e) => openArticle(e, item)}
                      onAuxClick={(e) => {
                        if (e.button === 1) {
                          e.preventDefault();
                          onOpenInNewTab(item.url);
                        }
                      }}
                      className="group w-full py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3.5 text-left cursor-pointer"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <SourceBadge source={item.source} />
                        </div>
                        <h3 className="text-[14.5px] font-medium leading-[1.35] text-[#202124] dark:text-[#E8EAED] group-hover:text-[#1A73E8] dark:group-hover:text-[#8AB4F8] line-clamp-3 transition-colors">
                          {item.title}
                        </h3>
                        <div className="mt-1.5 text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6] font-mono-tabular">
                          {item.relativeTime}
                        </div>
                      </div>
                      <NewsThumb item={item} className="w-[92px] h-[64px] rounded-lg" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Secondary Google News Two-Column Feed */}
        {!loading && !error && gridItems.length > 0 && (
          <section className="rounded-2xl bg-white dark:bg-[#292A2D] p-5 sm:p-6 shadow-[0_1px_2px_rgba(60,64,67,0.12)] dark:shadow-none dark:border dark:border-[#3C4043]">
            <h2 className="text-[18px] font-medium text-[#202124] dark:text-[#E8EAED] mb-4">
              Další zprávy z vybraných médií
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 divide-y md:divide-y-0 divide-[#E8EAED] dark:divide-[#3C4043]">
              {gridItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e) => openArticle(e, item)}
                  onAuxClick={(e) => {
                    if (e.button === 1) {
                      e.preventDefault();
                      onOpenInNewTab(item.url);
                    }
                  }}
                  className="group w-full py-4 border-b border-[#E8EAED] dark:border-[#3C4043] flex items-start justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <SourceBadge source={item.source} />
                      <span className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">·</span>
                      <span className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] font-mono-tabular">
                        {item.relativeTime}
                      </span>
                    </div>
                    <h3 className="text-[15px] font-medium leading-[1.35] text-[#202124] dark:text-[#E8EAED] group-hover:text-[#1A73E8] dark:group-hover:text-[#8AB4F8] line-clamp-2 transition-colors">
                      {item.title}
                    </h3>
                    {item.snippet && (
                      <p className="mt-1 text-[12.5px] text-[#5F6368] dark:text-[#9AA0A6] line-clamp-2 leading-snug">
                        {item.snippet}
                      </p>
                    )}
                  </div>
                  <NewsThumb item={item} className="w-[108px] h-[76px] rounded-xl" />
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
