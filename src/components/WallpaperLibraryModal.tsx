import { useEffect, useMemo, useState } from 'react';
import { Check, Image as ImageIcon, Search, Upload, X } from 'lucide-react';
import twilightLakeImg from '../assets/images/raven_twilight_lake_1797070491748.jpg';
import {
  WALLPAPER_CATEGORY_LABELS,
  WALLPAPER_LIBRARY,
  type WallpaperCategory,
  type WallpaperItem,
} from '../data/wallpapers';

interface WallpaperLibraryModalProps {
  activeWallpaperId: string;
  customWallpaperUrl?: string;
  wallpaperDim?: number;
  wallpaperBlur?: number;
  onChangeDim?: (dim: number) => void;
  onChangeBlur?: (blur: number) => void;
  onSelectWallpaper: (id: string) => void;
  onSetCustomWallpaper: (url: string) => void;
  onClose: () => void;
}

export function WallpaperLibraryModal({
  activeWallpaperId,
  customWallpaperUrl,
  wallpaperDim = 22,
  wallpaperBlur = 0,
  onChangeDim,
  onChangeBlur,
  onSelectWallpaper,
  onSetCustomWallpaper,
  onClose,
}: WallpaperLibraryModalProps) {
  const [category, setCategory] = useState<WallpaperCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [customInput, setCustomInput] = useState(customWallpaperUrl || '');
  const [customError, setCustomError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return WALLPAPER_LIBRARY.filter((w) => {
      if (category !== 'all' && w.category !== category) return false;
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) ||
        w.subtitle.toLowerCase().includes(q)
      );
    });
  }, [category, search]);

  const handleApplyCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customInput.trim();
    if (!/^https?:\/\//i.test(trimmed) && !trimmed.startsWith('data:image/')) {
      setCustomError('Zadejte platnou HTTPS adresu obrázku nebo nahrajte soubor z počítače.');
      return;
    }
    setCustomError(null);
    onSetCustomWallpaper(trimmed);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setCustomError('Vyberte prosím obrázek (JPG, PNG, WebP).');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setCustomError('Obrázek je příliš velký (maximum je 4 MB).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomError(null);
        setCustomInput('');
        onSetCustomWallpaper(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const renderCardPreview = (item: WallpaperItem) => {
    const src = item.imageUrl || (item.kind === 'builtin-lake' ? twilightLakeImg : undefined);
    if (src) {
      return (
        <img
          src={src}
          alt={item.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
        />
      );
    }
    return null;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Knihovna tapet Plocha snů"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[1040px] max-h-[88vh] flex flex-col rounded-xl overflow-hidden bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] shadow-xl text-[#202124] dark:text-[#E8EAED]"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E8EAED] dark:border-[#3C4043] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-lg bg-[#E8EEF9] dark:bg-[#3B82F6]/15 text-[#1A73E8] dark:text-[#8AB4F8] inline-flex items-center justify-center shrink-0">
              <ImageIcon className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold leading-tight">
                Knihovna tapet
              </h2>
              <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                Vyberte si ze {WALLPAPER_LIBRARY.length} tapet, přechodů a barev nebo nahrajte vlastní
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#7B8290] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Hledat tapetu…"
                aria-label="Hledat tapetu"
                className="h-9 w-[190px] sm:w-[230px] pl-9 pr-3 rounded-lg bg-[#F1F3F4] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-xs focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Zavřít knihovnu tapet"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center text-[#5F6368] hover:text-[#202124] dark:text-[#9AA0A6] dark:hover:text-white hover:bg-[#F1F3F4] dark:hover:bg-[#2F3239] transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Filter Bar */}
        <div className="px-6 py-2.5 border-b border-[#E8EAED] dark:border-[#3C4043] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {WALLPAPER_CATEGORY_LABELS.map((cat) => {
            const count =
              cat.id === 'all'
                ? WALLPAPER_LIBRARY.length
                : WALLPAPER_LIBRARY.filter((w) => w.category === cat.id).length;
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition cursor-pointer ${
                  active
                    ? 'bg-[#1A73E8] dark:bg-[#3B82F6] text-white'
                    : 'bg-[#F1F3F4] dark:bg-[#303134] text-[#5F6368] dark:text-[#9AA0A6] hover:bg-[#E4E7EC] dark:hover:bg-[#3C4043]'
                }`}
              >
                {cat.label} ({count})
              </button>
            );
          })}
        </div>

        {/* Wallpaper Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Custom URL / Upload Strip */}
          <form
            onSubmit={handleApplyCustomUrl}
            className="mb-5 p-3.5 rounded-lg bg-[#F8F9FA] dark:bg-[#202124] border border-[#E8EAED] dark:border-[#3C4043] flex flex-wrap items-center gap-2.5"
          >
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white dark:bg-[#25282E] border border-[#DADCE0] dark:border-[#3C4043] hover:border-[#1A73E8] text-xs font-medium cursor-pointer transition shrink-0">
              <Upload className="w-3.5 h-3.5 text-[#1A73E8] dark:text-[#8AB4F8]" />
              <span>Nahrát vlastní obrázek</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="Nebo vložte HTTPS adresu vlastního obrázku…"
              className="flex-1 min-w-[200px] h-9 px-3 rounded-lg bg-white dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-xs focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
            />
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] text-white text-xs font-medium transition cursor-pointer shrink-0"
            >
              Použít URL
            </button>
            {customError && (
              <p className="w-full text-xs text-red-600 dark:text-red-400 mt-0.5">{customError}</p>
            )}
          </form>

          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#5F6368] dark:text-[#9AA0A6]">
              Žádná tapeta neodpovídá hledání „{search}“.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
              {filtered.map((item) => {
                const isSelected = activeWallpaperId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectWallpaper(item.id)}
                    className={`group relative text-left rounded-lg overflow-hidden border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A73E8] ${
                      isSelected
                        ? 'border-[#1A73E8] ring-2 ring-[#1A73E8]/35'
                        : 'border-[#E8EAED] dark:border-[#3C4043] hover:border-[#1A73E8]/60'
                    }`}
                  >
                    <div
                      className="aspect-[16/10] w-full overflow-hidden relative"
                      style={{ background: item.cssBackground }}
                    >
                      {renderCardPreview(item)}
                      {isSelected && (
                        <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#1A73E8] text-white inline-flex items-center justify-center shadow-sm">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <div className="px-3 py-2 bg-white dark:bg-[#292A2D]">
                      <div className="text-xs font-semibold truncate">{item.name}</div>
                      <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {(onChangeDim || onChangeBlur) && (
          <div className="px-6 py-3.5 border-t border-[#E8EAED] dark:border-[#3C4043] bg-[#F8F9FA] dark:bg-[#202124] flex flex-wrap items-center gap-6">
            {onChangeDim && (
              <label className="flex items-center gap-3 text-xs text-[#5F6368] dark:text-[#9AA0A6] flex-1 min-w-[200px]">
                <span className="font-medium whitespace-nowrap text-[#202124] dark:text-[#E8EAED]">
                  Ztmavení: {wallpaperDim}%
                </span>
                <input
                  type="range"
                  min={0}
                  max={80}
                  value={wallpaperDim}
                  onChange={(e) => onChangeDim(Number(e.target.value))}
                  className="flex-1 accent-[var(--raven-accent)] cursor-pointer"
                />
              </label>
            )}
            {onChangeBlur && (
              <label className="flex items-center gap-3 text-xs text-[#5F6368] dark:text-[#9AA0A6] flex-1 min-w-[200px]">
                <span className="font-medium whitespace-nowrap text-[#202124] dark:text-[#E8EAED]">
                  Rozostření: {wallpaperBlur}px
                </span>
                <input
                  type="range"
                  min={0}
                  max={16}
                  value={wallpaperBlur}
                  onChange={(e) => onChangeBlur(Number(e.target.value))}
                  className="flex-1 accent-[var(--raven-accent)] cursor-pointer"
                />
              </label>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
