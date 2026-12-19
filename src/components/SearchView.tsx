import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Image as ImageIcon,
  Info,
  MapPin,
  Maximize2,
  Newspaper,
  PlayCircle,
  PlusSquare,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { fetchSearchAiOverviewClient, runLiveSearch } from '../core/desktopBridge';
import type {
  AiOverviewStyle,
  Bookmark,
  BrowserSettings,
  HistoryRecord,
  ImageSearchResult,
  MapSearchResult,
  ProductCardItem,
  SearchCategory,
  SearchResponse,
} from '../core/types';
import { buildSearchUrl, formatDomain, RAVEN_AI_URL, RAVEN_HOME_URL } from '../core/urlUtils';
import { motion } from 'motion/react';
import { InstantAnswerCard } from './InstantAnswerCard';
import { RavenLogo } from './RavenLogo';
import { SearchInput } from './SearchInput';
import { SiteFavicon } from './SiteFavicon';

interface SearchViewProps {
  query: string;
  category: SearchCategory;
  reloadNonce: number;
  isAnonymous: boolean;
  bookmarks: Bookmark[];
  history: HistoryRecord[];
  settings: BrowserSettings;
  onNavigate: (url: string, title?: string) => void;
  onOpenInNewTab: (url: string) => void;
  onUpdateSettings?: (patch: Partial<BrowserSettings>) => void;
}

const CATEGORIES: Array<{ id: SearchCategory; label: string }> = [
  { id: 'all', label: 'Vše' },
  { id: 'images', label: 'Obrázky' },
  { id: 'maps', label: 'Mapy' },
  { id: 'videos', label: 'Videa' },
  { id: 'news', label: 'Zprávy' },
  { id: 'shopping', label: 'Nákupy' },
  { id: 'web', label: 'Web' },
];

const AI_STYLE_OPTIONS: Array<{ id: AiOverviewStyle; label: string }> = [
  { id: 'concise', label: 'Stručně' },
  { id: 'detailed', label: 'Podrobně' },
  { id: 'bullets', label: 'V bodech' },
];

function getFactIcon(label: string) {
  const lower = label.toLowerCase();
  if (lower.includes('poloh') || lower.includes('míst') || lower.includes('stát') || lower.includes('zem')) {
    return <MapPin className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6] shrink-0 mt-0.5" />;
  }
  if (lower.includes('obyvat') || lower.includes('lid') || lower.includes('zaklad') || lower.includes('autor')) {
    return <Users className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6] shrink-0 mt-0.5" />;
  }
  if (lower.includes('rozloh') || lower.includes('velik') || lower.includes('výšk') || lower.includes('délk')) {
    return <Maximize2 className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6] shrink-0 mt-0.5" />;
  }
  return <Info className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6] shrink-0 mt-0.5" />;
}

function ImageTile({
  image,
  onSelect,
}: {
  image: ImageSearchResult;
  onSelect: (image: ImageSearchResult) => void;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <button
      type="button"
      onClick={() => onSelect(image)}
      className="group text-left rounded-xl overflow-hidden bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] hover:border-[#1A73E8] dark:hover:border-[#8AB4F8] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A73E8]/50"
    >
      <div className="aspect-[4/3] w-full bg-[#F1F3F4] dark:bg-[#202124] overflow-hidden flex items-center justify-center">
        {failed ? (
          <div className="flex flex-col items-center justify-center p-4 text-center text-[#9AA0A6]">
            <ImageIcon className="w-6 h-6 mb-1.5 opacity-60" />
            <span className="text-[11px] line-clamp-2">{image.title}</span>
          </div>
        ) : (
          <img
            src={image.thumbnailUrl}
            alt={image.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
          />
        )}
      </div>
      <div className="p-2.5">
        <div className="text-xs font-medium text-[#202124] dark:text-[#E8EAED] truncate">
          {image.title}
        </div>
        <div className="mt-0.5 text-[11px] text-[#5F6368] dark:text-[#9AA0A6] font-mono-tabular truncate">
          {image.source}
          {image.width && image.height ? ` · ${image.width}×${image.height}` : ''}
        </div>
      </div>
    </button>
  );
}

function ProductCard({
  product,
  onOpen,
  index = 0,
}: {
  product: ProductCardItem;
  onOpen: (e: React.MouseEvent, url: string, title?: string) => void;
  index?: number;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, delay: Math.min(index * 0.035, 0.28), ease: [0.2, 0, 0, 1] }}
      whileHover={{ y: -2 }}
      onClick={(e) => onOpen(e, product.url, product.title)}
      className="group text-left rounded-2xl overflow-hidden bg-white dark:bg-[#292A2D] hover:shadow-[0_6px_20px_rgba(0,0,0,0.12)] dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.35)] border border-[#DADCE0] dark:border-[#3C4043] hover:border-[#1A73E8]/50 dark:hover:border-[#8AB4F8]/60 transition-all flex flex-col cursor-pointer"
    >
      {/* Authentic Google Shopping clean white product photo stage */}
      <div className="w-full aspect-square bg-white p-2.5 overflow-hidden flex items-center justify-center border-b border-[#E8EAED] dark:border-[#3C4043]/60">
        {product.thumbnailUrl && !imgFailed ? (
          <img
            src={product.thumbnailUrl}
            alt={product.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain group-hover:scale-[1.04] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full rounded-xl bg-[#F1F3F4] flex flex-col items-center justify-center text-[#5F6368] gap-1.5">
            <ShoppingBag className="w-6 h-6 opacity-70" />
            <span className="text-[10.5px] font-medium text-[#5F6368] truncate max-w-[90%]">
              {product.shopName}
            </span>
          </div>
        )}
      </div>

      <div className="p-3 flex flex-col flex-1 gap-1.5">
        <div className="text-[12.5px] font-medium leading-[1.35] line-clamp-2 text-[#202124] dark:text-[#E8EAED] group-hover:text-[#1A73E8] dark:group-hover:text-[#8AB4F8] transition-colors">
          {product.title}
        </div>

        {product.priceText ? (
          <div className="mt-auto pt-0.5 text-[15.5px] font-semibold tabular-nums text-[#202124] dark:text-white tracking-[-0.015em]">
            {product.priceText}
          </div>
        ) : (
          <div className="mt-auto pt-0.5 text-[11.5px] font-medium text-[#1A73E8] dark:text-[#8AB4F8] inline-flex items-center gap-1">
            <span>Zobrazit nabídku</span>
            <ExternalLink className="w-3 h-3" />
          </div>
        )}

        <div className="flex items-center gap-1.5 pt-1 border-t border-[#F1F3F4] dark:border-[#3C4043]/60 text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
          <SiteFavicon url={product.url} size={14} rounded="sm" plate />
          <span className="truncate font-medium">{product.shopName}</span>
          {product.isComparator && (
            <span className="ml-auto text-[10px] opacity-80 shrink-0">Srovnávač</span>
          )}
        </div>
      </div>
    </motion.button>
  );
}

function buildOsmEmbedUrl(place: MapSearchResult): string {
  if (place.boundingBox) {
    const [south, north, west, east] = place.boundingBox;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${west},${south},${east},${north}&layer=mapnik&marker=${place.lat},${place.lon}`;
  }
  const delta = 0.04;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${place.lon - delta},${place.lat - delta},${place.lon + delta},${place.lat + delta}&layer=mapnik&marker=${place.lat},${place.lon}`;
}

export function SearchView({
  query,
  category,
  reloadNonce,
  isAnonymous,
  bookmarks,
  history,
  settings,
  onNavigate,
  onOpenInNewTab,
  onUpdateSettings,
}: SearchViewProps) {
  const [data, setData] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [selectedMapPlace, setSelectedMapPlace] = useState<MapSearchResult | null>(null);
  const [retryCounter, setRetryCounter] = useState(0);
  const [lightboxList, setLightboxList] = useState<ImageSearchResult[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const engineParam = settings.searchEngine === 'raven-wikipedia' ? 'wikipedia' : 'hybrid';

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setData(null);
      setError(null);
      setAiLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setAiLoading(false);
    setLoadingMore(false);
    setPage(1);
    setError(null);
    setLightboxIndex(null);

    const shouldLoadAi = category === 'all' && settings.showAiOverview !== false;

    runLiveSearch(trimmed, category, engineParam, controller.signal, 1, shouldLoadAi)
      .then((result) => {
        setData(result);
        setSelectedMapPlace(result.maps?.[0] || null);
        setLoading(false);

        const aiStyle: AiOverviewStyle = settings.aiOverviewStyle || 'concise';
        if (shouldLoadAi && !result.summary && result.results.length > 0) {
          setAiLoading(true);
          fetchSearchAiOverviewClient(trimmed, category, result.results, controller.signal, aiStyle)
            .then((ai) => {
              if (!ai?.summary) return;
              setData((prev) => {
                if (!prev || prev.query.toLowerCase() !== trimmed.toLowerCase()) return prev;
                const nextFacts = ai.facts && ai.facts.length > 0 ? ai.facts.slice(0, 4) : undefined;
                return {
                  ...prev,
                  summary: ai.summary,
                  summaryTitle: ai.summaryTitle || 'Raven AI přehled',
                  summaryPoints: ai.summaryPoints?.length ? ai.summaryPoints : prev.summaryPoints,
                  summarySources: ai.summarySources?.length ? ai.summarySources : prev.summarySources,
                  relatedQueries: ai.relatedQueries?.length ? ai.relatedQueries : prev.relatedQueries,
                  providerUsed: prev.providerUsed.includes('Raven AI')
                    ? prev.providerUsed
                    : `${prev.providerUsed} · Raven AI`,
                  knowledgePanel:
                    prev.knowledgePanel || nextFacts
                      ? {
                          title:
                            prev.knowledgePanel?.title ||
                            trimmed.charAt(0).toUpperCase() + trimmed.slice(1),
                          subtitle: ai.subtitle || prev.knowledgePanel?.subtitle || 'Přehled tématu',
                          description:
                            prev.knowledgePanel?.description ||
                            ai.summary?.split(/(?<=[.!?])\s+/)[0] ||
                            '',
                          imageUrl: prev.knowledgePanel?.imageUrl,
                          wikiUrl: prev.knowledgePanel?.wikiUrl,
                          facts: nextFacts || prev.knowledgePanel?.facts || [],
                        }
                      : undefined,
                };
              });
            })
            .catch(() => {
              // Ignore aborted or transient AI overview failures; web results stay intact
            })
            .finally(() => {
              if (!controller.signal.aborted) setAiLoading(false);
            });
        }
      })
      .catch((err) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Nepodařilo se načíst výsledky vyhledávání.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [query, category, engineParam, reloadNonce, retryCounter, settings.showAiOverview, settings.aiOverviewStyle]);

  const handleLoadMore = async () => {
    if (loadingMore || !data || !query.trim()) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const more = await runLiveSearch(query.trim(), category, engineParam, undefined, nextPage);
      setData((prev) => {
        if (!prev) return more;
        const existingUrls = new Set(prev.results.map((r) => r.url.toLowerCase()));
        const appended = more.results.filter((r) => !existingUrls.has(r.url.toLowerCase()));
        return {
          ...prev,
          results: [...prev.results, ...appended],
          page: nextPage,
          hasMore: Boolean(more.hasMore && appended.length > 0 && nextPage < 8),
        };
      });
      setPage(nextPage);
    } catch {
      // keep existing results intact
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((idx) => (idx === null ? null : (idx + 1) % lightboxList.length));
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((idx) =>
          idx === null ? null : (idx - 1 + lightboxList.length) % lightboxList.length
        );
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxIndex, lightboxList.length]);

  const openLightbox = (images: ImageSearchResult[], clicked: ImageSearchResult) => {
    const index = images.findIndex((i) => i.id === clicked.id);
    setLightboxList(images);
    setLightboxIndex(index >= 0 ? index : 0);
  };

  const handleSearchSubmit = (nextQuery: string) => {
    const trimmed = nextQuery.trim();
    if (!trimmed) return;
    onNavigate(buildSearchUrl(trimmed, category));
  };

  const handleCategorySwitch = (nextCategory: SearchCategory) => {
    if (!query.trim()) return;
    onNavigate(buildSearchUrl(query, nextCategory));
  };

  const handleResultOpen = (e: React.MouseEvent, url: string, title?: string) => {
    if (e.ctrlKey || e.metaKey || e.button === 1 || settings.openSearchResultsInNewTab) {
      e.preventDefault();
      onOpenInNewTab(url);
      return;
    }
    onNavigate(url, title);
  };

  const activeLightboxImage =
    lightboxIndex !== null && lightboxList[lightboxIndex] ? lightboxList[lightboxIndex] : null;

  const featuredResult = category === 'all' && data?.results?.[0] ? data.results[0] : null;
  const featuredHeroImage = data?.previewImages?.[0];
  const remainingResults =
    category === 'all' && featuredResult ? data?.results.slice(1) || [] : data?.results || [];

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-white dark:bg-[#202124] text-[#202124] dark:text-[#E8EAED]">
      {/* Search Header */}
      <div className="sticky top-0 z-20 bg-white dark:bg-[#202124] border-b border-[#DADCE0] dark:border-[#3C4043]">
        <div className="max-w-[1220px] mx-auto px-4 sm:px-8 pt-3.5 pb-0">
          <div className="flex items-center gap-4 sm:gap-6">
            <RavenLogo
              onClick={() => onNavigate(RAVEN_HOME_URL)}
              className="w-9 h-9 text-[#202124] dark:text-[#E8EAED]"
            />
            <div className="flex-1 max-w-[680px]">
              <SearchInput
                initialValue={query}
                variant="search-pill"
                size="compact"
                placeholder="Hledat na webu..."
                enableSuggestions={settings.enableSuggestions}
                voiceLang={settings.voiceLang || 'cs-CZ'}
                bookmarks={bookmarks}
                history={isAnonymous ? [] : history}
                ariaLabel="Vyhledávací pole Raven"
                onSubmit={handleSearchSubmit}
                onSelectUrl={(url, title) => onNavigate(url, title)}
              />
            </div>
          </div>

          {/* Search Categories Bar */}
          <nav
            aria-label="Kategorie vyhledávání"
            className="flex items-center gap-1 mt-2.5 -mb-px overflow-x-auto no-scrollbar sm:pl-[60px]"
          >
            {CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategorySwitch(cat.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative px-3.5 py-2.5 text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#1A73E8] dark:text-[#8AB4F8]'
                      : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-[#E8EAED]'
                  }`}
                >
                  {cat.label}
                  {active && (
                    <motion.span
                      layoutId="raven-search-cat-underline"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute left-2 right-2 bottom-0 h-[3px] rounded-t-full bg-[#1A73E8] dark:bg-[#8AB4F8]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-[1220px] w-full mx-auto px-4 sm:px-8 py-6">
        <div className="sm:pl-[68px]">
          {/* Instant Browser Answer Widget (Calculator, Unit Converter, Percentages, Color, Date) */}
          {category === 'all' && (
            <div className="mb-6 max-w-[680px]">
              <InstantAnswerCard query={query} />
            </div>
          )}

          {/* Loading Skeleton */}
          {loading && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7" aria-live="polite" aria-busy="true">
              <div className="lg:col-span-8 space-y-5">
                <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  Vyhledávám výsledky pro „{query}“…
                </div>
                <div className="p-5 rounded-xl bg-[#F8F9FA] dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] space-y-3 animate-pulse">
                  <div className="h-4 w-44 bg-[#DADCE0] dark:bg-[#3C4043] rounded" />
                  <div className="h-5 w-2/3 bg-[#E8EAED] dark:bg-[#303134] rounded" />
                  <div className="h-3.5 w-full bg-[#E8EAED] dark:bg-[#303134] rounded" />
                  <div className="h-3.5 w-5/6 bg-[#E8EAED] dark:bg-[#303134] rounded" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 animate-pulse">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-44 rounded-xl bg-[#F8F9FA] dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]"
                    />
                  ))}
                </div>
              </div>
              <div className="lg:col-span-4">
                <div className="h-[340px] rounded-xl bg-[#F8F9FA] dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] animate-pulse" />
              </div>
            </div>
          )}

          {/* Error State */}
          {!loading && error && (
            <div
              role="alert"
              className="max-w-[660px] p-5 rounded-xl bg-white dark:bg-[#292A2D] border border-red-300 dark:border-red-900/60"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-semibold">Vyhledávání se nepodařilo dokončit</h2>
                  <p className="mt-1 text-sm text-[#5F6368] dark:text-[#9AA0A6]">{error}</p>
                  <button
                    type="button"
                    onClick={() => setRetryCounter((c) => c + 1)}
                    className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-[#1A73E8] text-white hover:bg-[#1765CC] transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Zkusit znovu
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Category: ALL — Two-Column Google/Seznam-Style Layout */}
          {!loading && !error && data && category === 'all' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Primary Column */}
              <div className="lg:col-span-8 space-y-6">
                {/* 0. Raven AI Overview Card (Google AI Overview inspired) */}
                {!data.summary && aiLoading && settings.showAiOverview !== false && (
                  <section
                    aria-label="Raven AI přehled se načítá"
                    className="relative overflow-hidden p-5 rounded-2xl bg-gradient-to-br from-[#F0F5FF] via-white to-[#F7F3FF] dark:from-[#1E2636] dark:via-[#23262E] dark:to-[#282136] border border-[#D2E3FC] dark:border-[#3A4760] animate-pulse"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#1A73E8] dark:text-[#8AB4F8] mb-3">
                      <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Raven AI připravuje přesný přehled…</span>
                    </div>
                    <div className="space-y-2.5">
                      <div className="h-3.5 bg-[#D2E3FC]/70 dark:bg-[#3C4A63] rounded w-11/12" />
                      <div className="h-3.5 bg-[#D2E3FC]/70 dark:bg-[#3C4A63] rounded w-4/5" />
                      <div className="h-3.5 bg-[#D2E3FC]/70 dark:bg-[#3C4A63] rounded w-2/3" />
                    </div>
                  </section>
                )}

                {data.summary && settings.showAiOverview !== false && (
                  <motion.section
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }}
                    aria-label="Raven AI přehled"
                    className="relative overflow-hidden p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-[#F0F5FF] via-white to-[#F7F3FF] dark:from-[#1B2332] dark:via-[#23252C] dark:to-[#261F33] border border-[#C6DAF9] dark:border-[#3B4861] shadow-[0_1px_4px_rgba(26,115,232,0.08)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
                      <div className="inline-flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-gradient-to-tr from-[#1A73E8] via-[#7C3AED] to-[#06B6D4] inline-flex items-center justify-center shadow-sm">
                          <Sparkles className="w-3.5 h-3.5 text-white shrink-0" aria-hidden="true" />
                        </span>
                        <span className="text-[13.5px] font-semibold tracking-[-0.01em] text-[#174EA6] dark:text-[#A8C7FA]">
                          {data.summaryTitle || 'Přehled AI'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {onUpdateSettings && (
                          <div
                            className="inline-flex items-center rounded-lg bg-white/80 dark:bg-[#1B1D22]/80 border border-[#D2E3FC] dark:border-[#3C4043] p-0.5 text-[11px]"
                            role="group"
                            aria-label="Styl AI přehledu"
                          >
                            {AI_STYLE_OPTIONS.map((opt) => {
                              const active = (settings.aiOverviewStyle || 'concise') === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => onUpdateSettings({ aiOverviewStyle: opt.id })}
                                  className={`px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-[#1A73E8] text-white'
                                      : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-[#E8EAED]'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate(`${RAVEN_AI_URL}?q=${encodeURIComponent(query.trim())}`)
                          }
                          className="text-[11.5px] font-semibold text-[#1A73E8] dark:text-[#8AB4F8] hover:underline cursor-pointer whitespace-nowrap"
                        >
                          Doptat se v Raven AI →
                        </button>
                      </div>
                    </div>

                    <p className="text-[15px] leading-[1.7] text-[#1F2329] dark:text-[#E8EAED]">
                      {data.summary}
                    </p>

                    {data.summaryPoints && data.summaryPoints.length > 0 && (
                      <ul className="mt-3.5 pt-3.5 border-t border-[#D2E3FC]/80 dark:border-[#3C4A63]/70 grid grid-cols-1 gap-2">
                        {data.summaryPoints.map((point, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-[13.5px] leading-[1.58] text-[#2C313A] dark:text-[#D1D5DB]"
                          >
                            <span className="mt-[2px] w-4 h-4 rounded-full bg-[#E8F0FE] dark:bg-[#1A73E8]/25 text-[#1A73E8] dark:text-[#8AB4F8] text-[10px] font-bold inline-flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {data.summarySources && data.summarySources.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-[#D2E3FC]/80 dark:border-[#3C4A63]/70 flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-medium text-[#5F6368] dark:text-[#9AA0A6] mr-0.5">
                          Zdroje:
                        </span>
                        {data.summarySources.map((src, idx) => (
                          <button
                            key={`${src.url}-${idx}`}
                            type="button"
                            onClick={(e) => handleResultOpen(e, src.url, src.title)}
                            className="inline-flex items-center gap-1.5 max-w-[235px] px-2.5 py-1 rounded-lg bg-white/95 dark:bg-[#202124]/90 border border-[#D2E3FC] dark:border-[#3C4043] hover:border-[#1A73E8] dark:hover:border-[#8AB4F8] text-[11.5px] text-[#202124] dark:text-[#E8EAED] transition-colors cursor-pointer"
                          >
                            <SiteFavicon url={src.url} size={14} rounded="sm" plate />
                            <span className="truncate font-medium">{src.title}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {data.relatedQueries && data.relatedQueries.length > 0 && (
                      <div className="mt-3 pt-2.5 flex flex-wrap items-center gap-1.5">
                        {data.relatedQueries.slice(0, 4).map((fq, idx) => (
                          <button
                            key={`${fq}-${idx}`}
                            type="button"
                            onClick={() => onNavigate(buildSearchUrl(fq, 'all'))}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/80 dark:bg-[#2D313A] border border-[#DADCE0] dark:border-[#3C4043] hover:border-[#1A73E8] text-[11.5px] text-[#3C4043] dark:text-[#D1D5DB] transition-colors cursor-pointer"
                          >
                            <Search className="w-3 h-3 opacity-60 shrink-0" />
                            <span>{fq}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </motion.section>
                )}

                {/* 0.5. Google Shopping-Style Product Carousel */}
                {!featuredResult?.isOfficialBrand && data.productCards && data.productCards.length > 0 && (
                  <section aria-label="Produkty a nabídky">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <button
                        type="button"
                        onClick={() => handleCategorySwitch('shopping')}
                        className="inline-flex items-center gap-2 text-[17px] font-semibold text-[#202124] dark:text-[#E8EAED] hover:text-[#1A73E8] dark:hover:text-[#8AB4F8] transition-colors cursor-pointer"
                      >
                        <ShoppingBag className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8]" />
                        <span>Produkty a e-shopy pro „{query}“</span>
                        <ChevronRight className="w-4 h-4 text-[#5F6368]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCategorySwitch('shopping')}
                        className="text-xs font-medium text-[#1A73E8] dark:text-[#8AB4F8] hover:underline cursor-pointer"
                      >
                        Všechny nabídky →
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                      {data.productCards.slice(0, 8).map((prod, idx) => (
                        <ProductCard key={prod.id} product={prod} index={idx} onOpen={handleResultOpen} />
                      ))}
                    </div>
                  </section>
                )}

                {/* 1. Featured Lead Result Hero (with real favicon, official brand sitelinks & photo) */}
                {featuredResult && (
                  <motion.section
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22 }}
                    aria-label="Hlavní výsledek"
                    className={`grid grid-cols-1 md:grid-cols-12 gap-5 items-start ${
                      featuredResult.isOfficialBrand
                        ? 'pb-4 border-b border-[#E8EAED] dark:border-[#3C4043]'
                        : ''
                    }`}
                  >
                    <div className={featuredHeroImage && !featuredResult.isOfficialBrand ? 'md:col-span-7' : 'md:col-span-12'}>
                      <div className="flex items-center gap-2.5 mb-1.5">
                        <SiteFavicon url={featuredResult.url} size={28} rounded="full" plate />
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-medium text-[#202124] dark:text-[#E8EAED] truncate">
                            {formatDomain(featuredResult.url)}
                          </div>
                          <div className="text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6] truncate font-mono-tabular">
                            {featuredResult.displayUrl}
                          </div>
                        </div>
                      </div>

                      <h1 className="mt-1">
                        <button
                          type="button"
                          onClick={(e) => handleResultOpen(e, featuredResult.url, featuredResult.title)}
                          onAuxClick={(e) => {
                            if (e.button === 1) {
                              e.preventDefault();
                              onOpenInNewTab(featuredResult.url);
                            }
                          }}
                          className="text-left text-[22px] font-medium leading-tight text-[#1A0DAB] dark:text-[#8AB4F8] hover:underline cursor-pointer"
                        >
                          {featuredResult.title.replace(/\s+[—–-]\s+Wikipedi[ae]$/i, '')}
                        </button>
                      </h1>

                      <p className="mt-1.5 text-[14px] leading-[1.6] text-[#5F6368] dark:text-[#D1D5DB] max-w-[650px]">
                        {featuredResult.snippet}
                      </p>

                      {/* Official Brand Sitelinks (Google-style 2×2 grid for Alza, Seznam, Datart, etc.) */}
                      {featuredResult.sitelinks && featuredResult.sitelinks.length > 0 && (
                        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 pl-3 border-l-2 border-[#E8EAED] dark:border-[#3C4043] max-w-[640px]">
                          {featuredResult.sitelinks.map((sl) => (
                            <button
                              key={sl.url}
                              type="button"
                              onClick={(e) => handleResultOpen(e, sl.url, sl.title)}
                              className="group text-left cursor-pointer"
                            >
                              <div className="text-[15.5px] font-medium text-[#1A0DAB] dark:text-[#8AB4F8] group-hover:underline">
                                {sl.title}
                              </div>
                              {sl.description && (
                                <div className="text-[12.5px] text-[#5F6368] dark:text-[#9AA0A6] leading-snug line-clamp-1">
                                  {sl.description}
                                </div>
                              )}
                            </button>
                          ))}
                        </div>
                      )}

                      {data.relatedQueries && data.relatedQueries.length > 0 && !featuredResult.isOfficialBrand && (
                        <div className="mt-3.5 flex flex-wrap gap-1.5">
                          {data.relatedQueries.slice(0, 4).map((topic, idx) => (
                            <button
                              key={`${topic}-${idx}`}
                              type="button"
                              onClick={() =>
                                onNavigate(
                                  buildSearchUrl(
                                    topic.toLowerCase().includes(query.toLowerCase())
                                      ? topic
                                      : `${query} ${topic}`,
                                    'all'
                                  )
                                )
                              }
                              className="px-3 py-1 rounded-lg bg-[#F1F3F4] hover:bg-[#E8EAED] dark:bg-[#303134] dark:hover:bg-[#3C4043] border border-[#DADCE0] dark:border-[#3C4043] text-[12.5px] font-medium text-[#202124] dark:text-[#E8EAED] transition-colors cursor-pointer"
                            >
                              {topic}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {featuredHeroImage && !featuredResult.isOfficialBrand && (
                      <div className="md:col-span-5">
                        <button
                          type="button"
                          onClick={() => openLightbox(data.previewImages || [featuredHeroImage], featuredHeroImage)}
                          className="group block w-full overflow-hidden rounded-xl border border-[#DADCE0] dark:border-[#3C4043] cursor-pointer"
                        >
                          <img
                            src={featuredHeroImage.thumbnailUrl}
                            alt={featuredHeroImage.title}
                            referrerPolicy="no-referrer"
                            className="w-full aspect-[16/10] object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        </button>
                      </div>
                    )}
                  </motion.section>
                )}

                {/* 2. Horizontal "Zprávy >" 3-Card Section */}
                {data.newsCards && data.newsCards.length > 0 && (
                  <section aria-label="Zprávy k tématu">
                    <button
                      type="button"
                      onClick={() => handleCategorySwitch('news')}
                      className="inline-flex items-center gap-1 text-[18px] font-semibold tracking-[-0.01em] text-[#202124] dark:text-[#E8EAED] hover:text-[#1A73E8] dark:hover:text-[#8AB4F8] transition-colors mb-3 cursor-pointer"
                    >
                      <span>Zprávy</span>
                      <ChevronRight className="w-4 h-4 text-[#5F6368]" />
                    </button>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      {data.newsCards.map((card) => (
                        <button
                          key={card.id}
                          type="button"
                          onClick={(e) => handleResultOpen(e, card.url, card.title)}
                          onAuxClick={(e) => {
                            if (e.button === 1) {
                              e.preventDefault();
                              onOpenInNewTab(card.url);
                            }
                          }}
                          className="group text-left rounded-xl overflow-hidden bg-white dark:bg-[#292A2D] hover:bg-[#F8F9FA] dark:hover:bg-[#303134] border border-[#DADCE0] dark:border-[#3C4043] transition-colors flex flex-col cursor-pointer"
                        >
                          {card.thumbnailUrl ? (
                            <div className="w-full aspect-[16/10] overflow-hidden bg-[#F1F3F4] dark:bg-[#202124]">
                              <img
                                src={card.thumbnailUrl}
                                alt={card.title}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                              />
                            </div>
                          ) : (
                            <div className="w-full aspect-[16/10] bg-[#F1F3F4] dark:bg-[#303134] flex items-center justify-center">
                              <Newspaper className="w-7 h-7 text-[#5F6368]" />
                            </div>
                          )}

                          <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                            <div className="text-[13.5px] font-medium leading-snug text-[#1A0DAB] dark:text-[#8AB4F8] group-hover:underline line-clamp-3">
                              {card.title}
                            </div>
                            <div className="flex items-center gap-1.5 text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                              <span className="font-medium text-[#5F6368] dark:text-[#9AA0A6] truncate">{card.source}</span>
                              {card.publishedAt && (
                                <span className="shrink-0">· {card.publishedAt}</span>
                              )}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {/* 4. Full Live Web Results List (authentic Google/Seznam unboxed style) */}
                {remainingResults.length > 0 && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-[#5F6368] dark:text-[#9AA0A6] pb-2 border-b border-[#E8EAED] dark:border-[#3C4043]">
                      <span>
                        Zobrazeno <strong>{data.results.length}</strong> relevantních výsledků z celého webu
                        {data.totalEstimate ? ` · ${data.totalEstimate}` : ''}
                      </span>
                      <span className="hidden sm:inline">{data.providerUsed}</span>
                    </div>
                    <ol className="divide-y divide-[#F1F3F4] dark:divide-[#303134]">
                      {remainingResults.map((item) => (
                        <li
                          key={item.id}
                          className="group py-4"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 text-xs text-[#5F6368] dark:text-[#9AA0A6] min-w-0">
                              <SiteFavicon url={item.url} size={22} rounded="full" plate />
                              <span className="font-mono-tabular truncate text-[#202124] dark:text-[#D1D5DB]">{item.displayUrl}</span>
                              <span aria-hidden="true">·</span>
                              <span className="whitespace-nowrap shrink-0">{item.source}</span>
                              {item.publishedAt && (
                                <span className="text-[#5F6368] font-mono-tabular whitespace-nowrap shrink-0">
                                  · {item.publishedAt}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => onOpenInNewTab(item.url)}
                              title="Otevřít v novém panelu Raven"
                              className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity inline-flex items-center gap-1 px-2 py-1 text-[11px] text-[#5F6368] dark:text-[#9AA0A6] hover:bg-[#F1F3F4] dark:hover:bg-[#303134] rounded-md cursor-pointer shrink-0"
                            >
                              <PlusSquare className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Nový panel</span>
                            </button>
                          </div>

                          <h3 className="mt-1">
                            <button
                              type="button"
                              onClick={(e) => handleResultOpen(e, item.url, item.title)}
                              onAuxClick={(e) => {
                                if (e.button === 1) {
                                  e.preventDefault();
                                  onOpenInNewTab(item.url);
                                }
                              }}
                              className="text-left text-[18px] font-medium leading-snug text-[#1A0DAB] dark:text-[#8AB4F8] hover:underline cursor-pointer"
                            >
                              {item.title}
                            </button>
                          </h3>

                          <p className="mt-1 text-[13.5px] leading-[1.58] text-[#5F6368] dark:text-[#9AA0A6] line-clamp-3">
                            {item.snippet}
                          </p>
                        </li>
                      ))}
                    </ol>

                    {data.hasMore && (
                      <div className="pt-4 flex flex-col items-center gap-3 border-t border-[#E8EAED] dark:border-[#3C4043]">
                        <button
                          type="button"
                          onClick={() => void handleLoadMore()}
                          disabled={loadingMore}
                          className="px-6 py-2.5 rounded-lg bg-[#F1F3F4] hover:bg-[#E8EAED] dark:bg-[#292A2D] dark:hover:bg-[#303134] border border-[#DADCE0] dark:border-[#3C4043] text-sm font-medium text-[#1A73E8] dark:text-[#8AB4F8] transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {loadingMore
                            ? 'Načítám další výsledky z internetu…'
                            : `Načíst další výsledky (stránka ${page + 1})`}
                        </button>
                        <div className="flex items-center gap-1.5 text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                          {[1, 2, 3, 4, 5].map((pNum) => (
                            <span
                              key={pNum}
                              className={`w-7 h-7 rounded-md inline-flex items-center justify-center font-medium ${
                                pNum <= page
                                  ? 'bg-[#1A73E8] text-white'
                                  : 'bg-[#F1F3F4] dark:bg-[#292A2D] text-[#5F6368] dark:text-[#9AA0A6]'
                              }`}
                            >
                              {pNum}
                            </span>
                          ))}
                          <span className="ml-1 text-[11px]">… miliony výsledků</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right Column: Flat Knowledge Panel Card */}
              {data.knowledgePanel && (
                <aside
                  aria-label={`Informační karta: ${data.knowledgePanel.title}`}
                  className="lg:col-span-4 rounded-xl p-5 bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] sticky top-[120px]"
                >
                  <div className="mb-3.5">
                    <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#202124] dark:text-[#E8EAED] leading-tight">
                      {data.knowledgePanel.title}
                    </h2>
                    {data.knowledgePanel.subtitle && (
                      <p className="mt-0.5 text-[13px] text-[#5F6368] dark:text-[#9AA0A6]">
                        {data.knowledgePanel.subtitle}
                      </p>
                    )}
                  </div>

                  {data.knowledgePanel.imageUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        if (data.previewImages?.length) {
                          const match =
                            data.previewImages.find(
                              (img) => img.thumbnailUrl === data.knowledgePanel?.imageUrl
                            ) || data.previewImages[0];
                          openLightbox(data.previewImages, match);
                        }
                      }}
                      className="block w-full mb-4 overflow-hidden rounded-lg border border-[#DADCE0] dark:border-[#3C4043] cursor-pointer"
                    >
                      <img
                        src={data.knowledgePanel.imageUrl}
                        alt={data.knowledgePanel.title}
                        referrerPolicy="no-referrer"
                        className="w-full aspect-[16/10] object-cover hover:scale-[1.02] transition-transform duration-300"
                      />
                    </button>
                  )}

                  <p className="text-[13.5px] leading-[1.6] text-[#5F6368] dark:text-[#D1D5DB]">
                    {data.knowledgePanel.description}
                  </p>

                  {data.knowledgePanel.wikiUrl && (
                    <button
                      type="button"
                      onClick={(e) =>
                        handleResultOpen(
                          e,
                          data.knowledgePanel!.wikiUrl!,
                          `${data.knowledgePanel!.title} — Wikipedie`
                        )
                      }
                      className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1A73E8] dark:text-[#8AB4F8] hover:underline cursor-pointer"
                    >
                      <span>Více na Wikipedii</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {data.knowledgePanel.facts.length > 0 && (
                    <dl className="mt-4 pt-4 border-t border-[#E8EAED] dark:border-[#3C4043] space-y-2.5 text-[13px]">
                      {data.knowledgePanel.facts.map((fact, idx) => (
                        <div key={idx} className="flex items-start gap-2.5">
                          {getFactIcon(fact.label)}
                          <div>
                            <dt className="inline font-semibold text-[#202124] dark:text-[#E8EAED]">
                              {fact.label}:{' '}
                            </dt>
                            <dd className="inline text-[#5F6368] dark:text-[#9AA0A6]">
                              {fact.value}
                            </dd>
                          </div>
                        </div>
                      ))}
                    </dl>
                  )}
                </aside>
              )}
            </div>
          )}

          {/* Categories: VIDEOS / NEWS / SHOPPING / WEB */}
          {!loading &&
            !error &&
            data &&
            (category === 'videos' ||
              category === 'news' ||
              category === 'shopping' ||
              category === 'web') && (
              <div className="max-w-[820px] space-y-5">
                {data.summary && category !== 'web' && settings.showAiOverview !== false && (
                  <section className="p-5 rounded-2xl bg-[#F8F9FA] dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
                    <div className="inline-flex items-center gap-2 text-xs font-medium text-[#1A73E8] dark:text-[#8AB4F8] mb-2">
                      {category === 'shopping' ? (
                        <ShoppingBag className="w-4 h-4" />
                      ) : category === 'videos' ? (
                        <PlayCircle className="w-4 h-4" />
                      ) : (
                        <Sparkles className="w-4 h-4" />
                      )}
                      <span>{data.summaryTitle || 'Raven AI přehled'}</span>
                    </div>
                    <p className="text-[14px] leading-[1.62] text-[#202124] dark:text-[#E8EAED]">
                      {data.summary}
                    </p>
                  </section>
                )}

                {category === 'shopping' && data.productCards && data.productCards.length > 0 && (
                  <section aria-label="Obchody a produkty">
                    <h2 className="text-[16px] font-semibold mb-3 inline-flex items-center gap-2">
                      <ShoppingBag className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8]" />
                      Nabídky a české e-shopy
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
                      {data.productCards.map((prod, idx) => (
                        <ProductCard key={prod.id} product={prod} index={idx} onOpen={handleResultOpen} />
                      ))}
                    </div>
                  </section>
                )}

                {data.results.length === 0 ? (
                  <div className="p-8 rounded-xl bg-[#F8F9FA] dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] text-center">
                    <p className="text-sm font-medium">
                      Pro dotaz „{query}“ nebyly nalezeny žádné výsledky.
                    </p>
                  </div>
                ) : (
                  <>
                    <ol className="divide-y divide-[#F1F3F4] dark:divide-[#303134]">
                      {data.results.map((item) => (
                        <li
                          key={item.id}
                          className="group py-4"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 text-xs text-[#5F6368] dark:text-[#9AA0A6] min-w-0">
                              <SiteFavicon url={item.url} size={22} rounded="full" plate />
                              <span className="font-mono-tabular truncate text-[#202124] dark:text-[#D1D5DB]">{item.displayUrl}</span>
                              <span aria-hidden="true">·</span>
                              <span className="whitespace-nowrap shrink-0">{item.source}</span>
                              {item.publishedAt && (
                                <span className="text-[#5F6368] font-mono-tabular whitespace-nowrap shrink-0">
                                  · {item.publishedAt}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => onOpenInNewTab(item.url)}
                              className="opacity-0 group-hover:opacity-100 focus:opacity-100 inline-flex items-center gap-1 px-2 py-1 text-[11px] text-[#5F6368] dark:text-[#9AA0A6] hover:bg-[#F1F3F4] dark:hover:bg-[#303134] rounded-md cursor-pointer shrink-0"
                            >
                              <PlusSquare className="w-3.5 h-3.5" />
                              Nový panel
                            </button>
                          </div>

                          <h3 className="mt-1">
                            <button
                              type="button"
                              onClick={(e) => handleResultOpen(e, item.url, item.title)}
                              onAuxClick={(e) => {
                                if (e.button === 1) {
                                  e.preventDefault();
                                  onOpenInNewTab(item.url);
                                }
                              }}
                              className="text-left text-[18px] font-medium leading-snug text-[#1A0DAB] dark:text-[#8AB4F8] hover:underline cursor-pointer"
                            >
                              {item.title}
                            </button>
                          </h3>

                          <p className="mt-1 text-[13.5px] leading-[1.58] text-[#5F6368] dark:text-[#9AA0A6] line-clamp-3">
                            {item.snippet}
                          </p>
                        </li>
                      ))}
                    </ol>
                    {category === 'web' && data.hasMore && (
                      <div className="pt-3 flex justify-center border-t border-[#E8EAED] dark:border-[#3C4043]">
                        <button
                          type="button"
                          onClick={() => void handleLoadMore()}
                          disabled={loadingMore}
                          className="px-6 py-2.5 rounded-lg bg-[#F1F3F4] hover:bg-[#E8EAED] dark:bg-[#292A2D] dark:hover:bg-[#303134] border border-[#DADCE0] dark:border-[#3C4043] text-sm font-medium text-[#1A73E8] dark:text-[#8AB4F8] transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {loadingMore ? 'Načítám další výsledky…' : 'Načíst další výsledky z webu'}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

          {/* Category: IMAGES */}
          {!loading && !error && data && category === 'images' && (
            <div>
              {!data.images || data.images.length === 0 ? (
                <div className="max-w-[640px] p-8 rounded-xl bg-[#F8F9FA] dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] text-center">
                  <p className="text-sm font-medium">
                    Nebyly nalezeny žádné obrázky pro „{query}“.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
                  {data.images.map((img) => (
                    <ImageTile
                      key={img.id}
                      image={img}
                      onSelect={(clicked) => openLightbox(data.images!, clicked)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Category: MAPS */}
          {!loading && !error && data && category === 'maps' && (
            <div>
              {!data.maps || data.maps.length === 0 ? (
                <div className="max-w-[640px] p-8 rounded-xl bg-[#F8F9FA] dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] text-center">
                  <p className="text-sm font-medium">
                    Nebylo nalezeno žádné místo pro „{query}“.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  <ul className="lg:col-span-5 space-y-2.5">
                    {data.maps.map((place) => {
                      const active = selectedMapPlace?.id === place.id;
                      return (
                        <li key={place.id}>
                          <div
                            className={`p-4 rounded-xl border transition-colors ${
                              active
                                ? 'bg-[#E8F0FE]/50 dark:bg-[#1A73E8]/10 border-[#1A73E8] dark:border-[#8AB4F8]'
                                : 'bg-white dark:bg-[#292A2D] border-[#DADCE0] dark:border-[#3C4043] hover:bg-[#F8F9FA] dark:hover:bg-[#303134]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedMapPlace(place)}
                              className="w-full text-left cursor-pointer"
                            >
                              <div className="text-sm font-semibold">{place.name}</div>
                              <div className="mt-1 text-xs text-[#5F6368] dark:text-[#9AA0A6] leading-relaxed">
                                {place.displayName}
                              </div>
                              <div className="mt-2 text-[11px] font-mono-tabular text-[#5F6368]">
                                {place.lat.toFixed(4)}, {place.lon.toFixed(4)}
                                {place.category ? ` · ${place.category}` : ''}
                              </div>
                            </button>
                            <div className="mt-3 pt-2.5 border-t border-[#E8EAED] dark:border-[#3C4043] flex items-center gap-4 text-xs">
                              <button
                                type="button"
                                onClick={() => onNavigate(place.googleMapsUrl, `Mapa: ${place.name}`)}
                                className="text-[#1A73E8] dark:text-[#8AB4F8] font-medium hover:underline cursor-pointer"
                              >
                                Otevřít v panelu Raven
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenInNewTab(place.osmUrl)}
                                className="text-[#5F6368] dark:text-[#9AA0A6] hover:underline cursor-pointer"
                              >
                                Nový panel
                              </button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  {selectedMapPlace && (
                    <div className="lg:col-span-7 rounded-xl overflow-hidden bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] sticky top-[120px]">
                      <div className="px-4 py-3 border-b border-[#E8EAED] dark:border-[#3C4043] flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">{selectedMapPlace.name}</div>
                          <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6] truncate">
                            Interaktivní mapa OpenStreetMap
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenInNewTab(selectedMapPlace.googleMapsUrl)}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#1A73E8] text-white hover:bg-[#1765CC] whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          Otevřít v novém panelu
                          <Compass className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="relative w-full h-[460px] bg-[#F1F3F4] dark:bg-[#202124]">
                        <iframe
                          key={selectedMapPlace.id}
                          title={`Mapa: ${selectedMapPlace.name}`}
                          src={buildOsmEmbedUrl(selectedMapPlace)}
                          className="w-full h-full border-0 relative z-10"
                          loading="eager"
                          referrerPolicy="strict-origin-when-cross-origin"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* In-App Image Lightbox Modal */}
      {activeLightboxImage && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Náhled obrázku: ${activeLightboxImage.title}`}
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[960px] max-h-[90vh] flex flex-col rounded-xl overflow-hidden bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] shadow-xl"
          >
            <div className="px-4 py-3 border-b border-[#E8EAED] dark:border-[#3C4043] flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#202124] dark:text-[#E8EAED] truncate">
                  {activeLightboxImage.title}
                </div>
                <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6] font-mono-tabular">
                  {activeLightboxImage.source}
                  {activeLightboxImage.width && activeLightboxImage.height
                    ? ` · ${activeLightboxImage.width}×${activeLightboxImage.height}`
                    : ''}
                  {` · ${lightboxIndex + 1} / ${lightboxList.length}`}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Zavřít náhled obrázku"
                className="p-1.5 rounded-lg text-[#5F6368] hover:text-[#202124] dark:hover:text-white hover:bg-[#F1F3F4] dark:hover:bg-[#303134] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative flex-1 min-h-[300px] max-h-[68vh] bg-[#0E0F12] flex items-center justify-center p-4 overflow-hidden">
              {lightboxList.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((lightboxIndex - 1 + lightboxList.length) % lightboxList.length)
                  }
                  aria-label="Předchozí obrázek"
                  className="absolute left-3 z-10 w-10 h-10 rounded-full bg-black/70 hover:bg-black/90 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              <img
                key={activeLightboxImage.id}
                src={
                  activeLightboxImage.width && activeLightboxImage.width > 1400
                    ? activeLightboxImage.thumbnailUrl
                    : activeLightboxImage.imageUrl
                }
                alt={activeLightboxImage.title}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[62vh] object-contain rounded-lg"
              />

              {lightboxList.length > 1 && (
                <button
                  type="button"
                  onClick={() => setLightboxIndex((lightboxIndex + 1) % lightboxList.length)}
                  aria-label="Další obrázek"
                  className="absolute right-3 z-10 w-10 h-10 rounded-full bg-black/70 hover:bg-black/90 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="px-4 py-3 border-t border-[#E8EAED] dark:border-[#3C4043] flex flex-wrap items-center justify-between gap-2 bg-[#F8F9FA] dark:bg-[#202124]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLightboxIndex(null);
                    onNavigate(activeLightboxImage.sourceUrl, activeLightboxImage.title);
                  }}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-[#1A73E8] text-white hover:bg-[#1765CC] transition-colors cursor-pointer"
                >
                  Otevřít zdroj v panelu Raven
                </button>
                <button
                  type="button"
                  onClick={() => onOpenInNewTab(activeLightboxImage.sourceUrl)}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] text-[#202124] dark:text-[#E8EAED] hover:bg-[#F1F3F4] dark:hover:bg-[#303134] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <PlusSquare className="w-3.5 h-3.5" />
                  Nový panel
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLightboxIndex(null);
                  onNavigate(activeLightboxImage.imageUrl, activeLightboxImage.title);
                }}
                className="text-xs text-[#5F6368] hover:text-[#1A73E8] dark:hover:text-[#8AB4F8] inline-flex items-center gap-1 cursor-pointer"
              >
                Zobrazit obrázek v panelu
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
