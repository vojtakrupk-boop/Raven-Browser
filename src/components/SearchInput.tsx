import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, Bookmark, Clock, Globe, Mic, MicOff, Search, X } from 'lucide-react';
import { fetchLiveSuggestionsClient } from '../core/desktopBridge';
import type { Bookmark as BookmarkType, HistoryRecord, SuggestionItem } from '../core/types';
import { useVoiceSearch } from '../hooks/useVoiceSearch';
import { SiteFavicon } from './SiteFavicon';

interface SearchInputProps {
  initialValue?: string;
  placeholder?: string;
  size?: 'hero' | 'compact';
  variant?: 'default' | 'glass' | 'search-pill';
  shortcutHint?: string;
  enableSuggestions: boolean;
  bookmarks: BookmarkType[];
  history: HistoryRecord[];
  autoFocus?: boolean;
  inputRefExternal?: React.RefObject<HTMLInputElement | null>;
  ariaLabel?: string;
  voiceLang?: string;
  onSubmit: (value: string) => void;
  onSelectUrl?: (url: string, title?: string) => void;
}

export function SearchInput({
  initialValue = '',
  placeholder = 'Hledat na webu...',
  size = 'hero',
  variant = 'default',
  shortcutHint,
  enableSuggestions,
  bookmarks,
  history,
  autoFocus = false,
  inputRefExternal,
  ariaLabel = 'Vyhledávání Raven',
  voiceLang = 'cs-CZ',
  onSubmit,
  onSelectUrl,
}: SearchInputProps) {
  const [value, setValue] = useState(initialValue);
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [isFetching, setIsFetching] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const localInputRef = useRef<HTMLInputElement>(null);
  const inputRef = inputRefExternal || localInputRef;
  const listboxId = useId();

  const voice = useVoiceSearch({
    lang: voiceLang,
    onTranscript: (transcript, isFinal) => {
      setValue(transcript);
      if (isFinal) {
        setIsOpen(false);
        setActiveIdx(-1);
        onSubmit(transcript);
      }
    },
  });

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus, inputRef]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setActiveIdx(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = value.trim();
    if (!enableSuggestions || trimmed.length < 2) {
      setSuggestions([]);
      setIsFetching(false);
      return;
    }

    const lower = trimmed.toLowerCase();
    const localMatches: SuggestionItem[] = [];
    const seen = new Set<string>();

    for (const bm of bookmarks) {
      if (bm.title.toLowerCase().includes(lower) || bm.url.toLowerCase().includes(lower)) {
        const key = bm.url.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          localMatches.push({ text: bm.title, source: 'bookmark', url: bm.url });
        }
      }
      if (localMatches.length >= 2) break;
    }

    for (const h of history) {
      if (h.title.toLowerCase().includes(lower) || h.url.toLowerCase().includes(lower)) {
        const key = h.url.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          localMatches.push({ text: h.title, source: 'history', url: h.url });
        }
      }
      if (localMatches.length >= 3) break;
    }

    setSuggestions(localMatches);

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsFetching(true);
      try {
        const fetched = await fetchLiveSuggestionsClient(trimmed, controller.signal);
        const remote = fetched.filter(
          (item) => !localMatches.some((lm) => lm.text.toLowerCase() === item.text.toLowerCase())
        );
        setSuggestions([...localMatches, ...remote].slice(0, 7));
      } catch {
        // Ignore aborted or transient suggestion failures
      } finally {
        setIsFetching(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, enableSuggestions, bookmarks, history]);

  const handleSelectSuggestion = (item: SuggestionItem) => {
    setIsOpen(false);
    setActiveIdx(-1);
    if (item.url && onSelectUrl) {
      onSelectUrl(item.url, item.text);
      return;
    }
    setValue(item.text);
    onSubmit(item.text);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIdx >= 0 && suggestions[activeIdx]) {
      handleSelectSuggestion(suggestions[activeIdx]);
      return;
    }
    const trimmed = value.trim();
    if (!trimmed) return;
    setIsOpen(false);
    setActiveIdx(-1);
    onSubmit(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIdx(-1);
    }
  };

  const isHero = size === 'hero';
  const showDropdown = isOpen && enableSuggestions && (suggestions.length > 0 || isFetching);

  const wrapperClass =
    variant === 'glass'
      ? 'h-[48px] pl-5 pr-2 rounded-full bg-white dark:bg-[#303134] border border-[#DFE1E5] dark:border-[#3C4043] shadow-[0_1px_6px_rgba(32,33,36,0.14)] hover:shadow-[0_2px_10px_rgba(32,33,36,0.2)] dark:shadow-none focus-within:shadow-[0_2px_10px_rgba(32,33,36,0.22)] focus-within:border-[#1A73E8]/40 dark:focus-within:border-[#8AB4F8]/70'
      : variant === 'search-pill'
        ? 'h-[44px] px-4 rounded-full bg-white dark:bg-[#303134] border border-[#DFE1E5] dark:border-[#3C4043] shadow-[0_1px_5px_rgba(32,33,36,0.12)] hover:shadow-[0_1px_8px_rgba(32,33,36,0.2)] dark:shadow-none focus-within:border-[#1A73E8]/50 dark:focus-within:border-[#8AB4F8]/70'
        : isHero
          ? 'h-[48px] px-4 rounded-full bg-white dark:bg-[#303134] border border-[#DFE1E5] dark:border-[#3C4043] hover:shadow-[0_1px_6px_rgba(32,33,36,0.16)] focus-within:border-[#1A73E8] dark:focus-within:border-[#8AB4F8]'
          : 'h-[40px] px-3.5 rounded-lg bg-white dark:bg-[#303134] border border-[#DADCE0] dark:border-[#3C4043] focus-within:border-[#1A73E8] dark:focus-within:border-[#8AB4F8]';

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={handleSubmit} role="search" className="relative">
        <div className={`flex items-center w-full transition-all duration-150 ${wrapperClass}`}>
          {variant !== 'search-pill' && (
            <Search
              className={`shrink-0 ${
                variant === 'glass'
                  ? 'w-5 h-5 mr-3.5 text-slate-600 dark:text-slate-300'
                  : isHero
                    ? 'w-[19px] h-[19px] mr-3 text-slate-400 dark:text-slate-500'
                    : 'w-4 h-4 mr-2.5 text-slate-400 dark:text-slate-500'
              }`}
              aria-hidden="true"
            />
          )}

          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setIsOpen(true);
              setActiveIdx(-1);
            }}
            onFocus={() => {
              if (value.trim().length >= 2) setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            aria-label={ariaLabel}
            role="combobox"
            aria-expanded={showDropdown}
            aria-controls={listboxId}
            aria-autocomplete="list"
            className={`w-full bg-transparent focus:outline-none ${
              variant === 'glass'
                ? 'text-[15.5px] text-[#202124] dark:text-[#E8EAED] placeholder:text-[#5F6368] dark:placeholder:text-[#9AA0A6]'
                : variant === 'search-pill'
                  ? 'text-[15px] text-[#202124] dark:text-[#E8EAED] placeholder:text-[#5F6368] dark:placeholder:text-[#9AA0A6]'
                  : isHero
                    ? 'text-[15.5px] text-[#202124] dark:text-[#E8EAED] placeholder:text-[#5F6368] dark:placeholder:text-[#9AA0A6]'
                    : 'text-[14px] text-[#202124] dark:text-[#E8EAED] placeholder:text-[#5F6368] dark:placeholder:text-[#9AA0A6]'
            }`}
          />

          {value && (
            <button
              type="button"
              onClick={() => {
                setValue('');
                setSuggestions([]);
                inputRef.current?.focus();
              }}
              aria-label="Vymazat vyhledávací pole"
              className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-full transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={voice.toggle}
            aria-label={voice.isListening ? 'Zastavit hlasové vyhledávání' : 'Hlasové vyhledávání'}
            aria-pressed={voice.isListening}
            title={voice.isListening ? 'Naslouchám… kliknutím zastavíte' : 'Hlasové vyhledávání'}
            className={`p-2 rounded-full transition-colors cursor-pointer shrink-0 ${
              voice.isListening
                ? 'bg-red-500/15 text-red-600 dark:text-red-400 animate-pulse'
                : 'text-[#5F6368] hover:text-[#202124] hover:bg-black/[0.06] dark:text-[#9AA0A6] dark:hover:text-white dark:hover:bg-white/[0.08]'
            }`}
          >
            {voice.isListening ? (
              <MicOff className="w-[17px] h-[17px]" />
            ) : (
              <Mic className="w-[17px] h-[17px]" />
            )}
          </button>

          {variant === 'search-pill' && (
            <button
              type="submit"
              aria-label="Vyhledat"
              className="ml-1.5 p-2 rounded-full text-[#1A73E8] dark:text-[#8AB4F8] hover:bg-[#1A73E8]/10 dark:hover:bg-[#8AB4F8]/15 transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-[17px] h-[17px]" />
            </button>
          )}

          {variant === 'glass' && (
            <button
              type="submit"
              aria-label="Vyhledat"
              title="Vyhledat"
              className="ml-1.5 w-9 h-9 rounded-full inline-flex items-center justify-center bg-[#1A73E8] hover:bg-[#1765CC] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white transition-colors shrink-0 cursor-pointer"
            >
              <ArrowRight className="w-[17px] h-[17px]" />
            </button>
          )}

          {variant === 'default' && (
            <button
              type="submit"
              aria-label="Vyhledat"
              className={`ml-1.5 shrink-0 font-medium text-white bg-[#1A73E8] hover:bg-[#1765CC] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] transition-colors whitespace-nowrap cursor-pointer ${
                isHero ? 'px-4 py-1.5 text-sm rounded-full' : 'px-3.5 py-1.5 text-xs rounded-lg'
              }`}
            >
              Hledat
            </button>
          )}
        </div>
      </form>

      {(voice.isListening || voice.error) && (
        <div
          role="status"
          className={`mt-2 px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-2 shadow-sm ${
            voice.error
              ? 'bg-red-50 dark:bg-red-950/70 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900/50'
              : 'bg-white dark:bg-[#292A2D] text-[#1A73E8] dark:text-[#8AB4F8] border border-[#DADCE0] dark:border-[#3C4043]'
          }`}
        >
          {voice.isListening ? (
            <>
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              Naslouchám ({voiceLang})… mluvte zřetelně.
            </>
          ) : (
            voice.error
          )}
        </div>
      )}

      {showDropdown && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Návrhy vyhledávání"
          className="absolute left-0 right-0 top-full mt-1.5 py-1.5 bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] rounded-2xl shadow-[0_8px_28px_rgba(0,0,0,0.22)] z-50 overflow-hidden animate-[raven-pop_140ms_cubic-bezier(0.2,0,0,1)]"
        >
          {suggestions.map((item, idx) => {
            const isActive = idx === activeIdx;
            return (
              <li key={`${item.source}-${item.text}-${idx}`} role="option" aria-selected={isActive}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelectSuggestion(item);
                  }}
                  onMouseEnter={() => setActiveIdx(idx)}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-2 text-left text-[13.5px] transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#E8F0FE] dark:bg-[#8AB4F8]/15 text-[#202124] dark:text-white'
                      : 'text-[#202124] dark:text-[#E8EAED] hover:bg-[#F1F3F4] dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    {item.url && /^https?:\/\//i.test(item.url) ? (
                      <SiteFavicon url={item.url} size={18} rounded="sm" plate />
                    ) : item.source === 'bookmark' ? (
                      <Bookmark className="w-4 h-4 shrink-0 text-[#1A73E8] dark:text-[#8AB4F8]" />
                    ) : item.source === 'history' ? (
                      <Clock className="w-4 h-4 shrink-0 text-[#5F6368] dark:text-[#9AA0A6]" />
                    ) : item.source === 'wikipedia' ? (
                      <Globe className="w-4 h-4 shrink-0 text-[#5F6368] dark:text-[#9AA0A6]" />
                    ) : (
                      <Search className="w-4 h-4 shrink-0 text-[#5F6368] dark:text-[#9AA0A6]" />
                    )}
                    <span className="truncate">{item.text}</span>
                  </span>
                  <span className="text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0">
                    {item.source === 'bookmark'
                      ? 'Záložka'
                      : item.source === 'history'
                        ? 'Historie'
                        : item.source === 'wikipedia'
                          ? 'Wikipedie'
                          : 'Návrh'}
                  </span>
                </button>
              </li>
            );
          })}
          {suggestions.length === 0 && isFetching && (
            <li className="px-4 py-2.5 text-xs text-slate-400 dark:text-slate-500">
              Načítám návrhy…
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
