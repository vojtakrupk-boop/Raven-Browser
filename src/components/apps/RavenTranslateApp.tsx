import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeftRight,
  Check,
  Clock,
  Copy,
  Languages,
  Loader2,
  Square,
  Star,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { callRavenTranslate } from '../../core/desktopBridge';
import {
  buildOnlineTtsUrl,
  getSpeechLocaleForLang,
  getVoicesForLanguage,
  ONLINE_VOICE_URI,
  selectBestVoiceForLanguage,
} from '../../core/speechVoices';

interface LanguageOption {
  code: string;
  name: string;
  speechLang: string;
}

const LANGUAGES: LanguageOption[] = [
  { code: 'cs', name: 'Čeština', speechLang: 'cs-CZ' },
  { code: 'en', name: 'Angličtina', speechLang: 'en-US' },
  { code: 'de', name: 'Němčina', speechLang: 'de-DE' },
  { code: 'sk', name: 'Slovenština', speechLang: 'sk-SK' },
  { code: 'es', name: 'Španělština', speechLang: 'es-ES' },
  { code: 'fr', name: 'Francouzština', speechLang: 'fr-FR' },
  { code: 'pl', name: 'Polština', speechLang: 'pl-PL' },
  { code: 'it', name: 'Italština', speechLang: 'it-IT' },
  { code: 'uk', name: 'Ukrajinština', speechLang: 'uk-UA' },
  { code: 'pt', name: 'Portugalština', speechLang: 'pt-PT' },
  { code: 'nl', name: 'Nizozemština', speechLang: 'nl-NL' },
  { code: 'sv', name: 'Švédština', speechLang: 'sv-SE' },
  { code: 'ja', name: 'Japonština', speechLang: 'ja-JP' },
  { code: 'ko', name: 'Korejština', speechLang: 'ko-KR' },
  { code: 'zh', name: 'Čínština', speechLang: 'zh-CN' },
  { code: 'ar', name: 'Arabština', speechLang: 'ar-SA' },
  { code: 'hr', name: 'Chorvatština', speechLang: 'hr-HR' },
  { code: 'hu', name: 'Maďarština', speechLang: 'hu-HU' },
  { code: 'el', name: 'Řečtina', speechLang: 'el-GR' },
  { code: 'tr', name: 'Turečtina', speechLang: 'tr-TR' },
  { code: 'ru', name: 'Ruština', speechLang: 'ru-RU' },
  { code: 'vi', name: 'Vietnamština', speechLang: 'vi-VN' },
];

const QUICK_SRC = ['auto', 'cs', 'en', 'de'];
const QUICK_TGT = ['cs', 'en', 'de', 'es'];

interface TranslationResponse {
  translatedText: string;
  detectedLanguageCode: string;
  detectedLanguageName: string;
  alternatives: string[];
  pronunciation?: string;
  usageNote?: string;
}

interface SavedTranslation {
  id: string;
  sourceLang: string;
  targetLang: string;
  sourceText: string;
  translatedText: string;
  starred: boolean;
  createdAt: number;
}

const HISTORY_STORAGE_KEY = 'raven.translate.history.v1';

function loadSavedTranslations(): SavedTranslation[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 40) : [];
  } catch {
    return [];
  }
}

function saveTranslationsList(list: SavedTranslation[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(list.slice(0, 40)));
  } catch {
    // ignore quota errors
  }
}

function getLangName(code: string): string {
  if (code === 'auto') return 'Rozpoznat jazyk';
  return LANGUAGES.find((l) => l.code === code)?.name ?? code.toUpperCase();
}

function getSpeechLocale(code: string): string {
  return LANGUAGES.find((l) => l.code === code)?.speechLang ?? 'en-US';
}

export const RavenTranslateApp: React.FC = () => {
  const [sourceLang, setSourceLang] = useState<string>('auto');
  const [targetLang, setTargetLang] = useState<string>('en');
  const [sourceText, setSourceText] = useState<string>('');
  const [result, setResult] = useState<TranslationResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [swapSpin, setSwapSpin] = useState<number>(0);
  const [historyTab, setHistoryTab] = useState<'recent' | 'starred'>('recent');
  const [savedList, setSavedList] = useState<SavedTranslation[]>(() => loadSavedTranslations());
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speechRate, setSpeechRate] = useState<number>(1);
  const [speakingSide, setSpeakingSide] = useState<'src' | 'tgt' | null>(null);
  const [srcVoiceChoice, setSrcVoiceChoice] = useState<string>('auto');
  const [tgtVoiceChoice, setTgtVoiceChoice] = useState<string>('auto');

  const abortRef = useRef<AbortController | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    saveTranslationsList(savedList);
  }, [savedList]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const syncVoices = () => {
      setAvailableVoices(window.speechSynthesis.getVoices() || []);
    };
    syncVoices();
    window.speechSynthesis.addEventListener('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', syncVoices);
      window.speechSynthesis.cancel();
      audioRef.current?.pause();
    };
  }, []);

  useEffect(() => {
    setSrcVoiceChoice('auto');
  }, [sourceLang]);

  useEffect(() => {
    setTgtVoiceChoice('auto');
  }, [targetLang]);

  const executeTranslate = async (
    textToTranslate: string,
    src: string,
    tgt: string,
    recordHistory = true
  ) => {
    const trimmed = textToTranslate.trim();
    if (!trimmed) {
      setResult(null);
      setError(null);
      setLoading(false);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const data = await callRavenTranslate(trimmed, src, tgt, controller.signal);
      if (data.detectedLanguageCode) {
        data.detectedLanguageName = getLangName(data.detectedLanguageCode);
      }

      setResult(data);

      if (recordHistory && trimmed.length >= 2) {
        const effectiveSrc = src === 'auto' ? data.detectedLanguageCode || 'auto' : src;
        setSavedList((prev) => {
          const existing = prev.find(
            (item) =>
              item.sourceText === trimmed &&
              item.targetLang === tgt &&
              item.sourceLang === effectiveSrc
          );
          if (existing) {
            return [
              { ...existing, translatedText: data.translatedText, createdAt: Date.now() },
              ...prev.filter((i) => i.id !== existing.id),
            ];
          }
          const entry: SavedTranslation = {
            id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            sourceLang: effectiveSrc,
            targetLang: tgt,
            sourceText: trimmed,
            translatedText: data.translatedText,
            starred: false,
            createdAt: Date.now(),
          };
          return [entry, ...prev].slice(0, 40);
        });
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Chyba při překladu.');
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    const trimmed = sourceText.trim();
    if (!trimmed) {
      setResult(null);
      setError(null);
      return;
    }
    const timer = window.setTimeout(() => {
      void executeTranslate(trimmed, sourceLang, targetLang, true);
    }, 550);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceText, sourceLang, targetLang]);

  const handleSwapLanguages = () => {
    setSwapSpin((s) => s + 180);
    const resolvedSource =
      sourceLang === 'auto' ? result?.detectedLanguageCode || 'cs' : sourceLang;
    const nextSource = targetLang;
    const nextTarget =
      resolvedSource === nextSource ? (nextSource === 'cs' ? 'en' : 'cs') : resolvedSource;
    setSourceLang(nextSource);
    setTargetLang(nextTarget);
    if (result?.translatedText) {
      setSourceText(result.translatedText);
    }
  };

  const handleCopy = async () => {
    if (!result?.translatedText) return;
    try {
      await navigator.clipboard.writeText(result.translatedText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setSpeakingSide(null);
  };

  const handleSpeak = (text: string, langCode: string, side: 'src' | 'tgt') => {
    if (speakingSide === side) {
      stopSpeaking();
      return;
    }
    const cleanText = text.trim();
    if (!cleanText || typeof window === 'undefined') return;
    stopSpeaking();

    const effectiveLang = langCode === 'auto' ? 'cs' : langCode;
    const preferredUri = side === 'src' ? srcVoiceChoice : tgtVoiceChoice;

    const playOnlineFallback = () => {
      const url = buildOnlineTtsUrl(cleanText, effectiveLang);
      const audio = new Audio(url);
      audio.playbackRate = speechRate;
      audioRef.current = audio;
      setSpeakingSide(side);
      audio.onended = () => setSpeakingSide(null);
      audio.onerror = () => setSpeakingSide(null);
      audio.play().catch(() => setSpeakingSide(null));
    };

    if (preferredUri === ONLINE_VOICE_URI) {
      playOnlineFallback();
      return;
    }

    if ('speechSynthesis' in window) {
      const voices = availableVoices.length > 0 ? availableVoices : window.speechSynthesis.getVoices();
      const chosen = selectBestVoiceForLanguage(
        voices,
        effectiveLang,
        preferredUri !== 'auto' ? preferredUri : undefined
      );
      if (chosen) {
        const utter = new SpeechSynthesisUtterance(cleanText);
        utter.voice = chosen;
        utter.lang = chosen.lang || getSpeechLocaleForLang(effectiveLang);
        utter.rate = speechRate;
        setSpeakingSide(side);
        utter.onend = () => setSpeakingSide(null);
        utter.onerror = () => playOnlineFallback();
        window.speechSynthesis.speak(utter);
        return;
      }
    }

    // No native voice installed for this language on the device -> use real multilingual online HD audio
    playOnlineFallback();
  };

  const effectiveSrcLang = sourceLang === 'auto' ? result?.detectedLanguageCode || 'cs' : sourceLang;
  const srcMatchingVoices = getVoicesForLanguage(availableVoices, effectiveSrcLang);
  const tgtMatchingVoices = getVoicesForLanguage(availableVoices, targetLang);

  const currentSavedItem = savedList.find(
    (item) => item.sourceText === sourceText.trim() && item.targetLang === targetLang
  );

  const toggleStarCurrent = () => {
    if (!result || !sourceText.trim()) return;
    if (currentSavedItem) {
      setSavedList((prev) =>
        prev.map((i) => (i.id === currentSavedItem.id ? { ...i, starred: !i.starred } : i))
      );
    } else {
      const entry: SavedTranslation = {
        id: `tr-${Date.now()}`,
        sourceLang: sourceLang === 'auto' ? result.detectedLanguageCode || 'auto' : sourceLang,
        targetLang,
        sourceText: sourceText.trim(),
        translatedText: result.translatedText,
        starred: true,
        createdAt: Date.now(),
      };
      setSavedList((prev) => [entry, ...prev].slice(0, 40));
    }
  };

  const displayedHistory =
    historyTab === 'starred' ? savedList.filter((i) => i.starred) : savedList;

  return (
    <div className="min-h-full bg-[#F8F9FA] dark:bg-[#202124] text-[#202124] dark:text-[#E8EAED]">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Google Translate Header */}
        <header className="flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#1A73E8] text-white flex items-center justify-center">
              <Languages className="w-5 h-5" />
            </div>
            <h1 className="text-[21px] font-normal tracking-[-0.015em]">Překladač</h1>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:inline-flex items-center rounded-full bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] p-0.5 text-[11.5px]">
              {[0.75, 1, 1.25].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setSpeechRate(rate)}
                  title={`Rychlost čtení ${rate}×`}
                  className={`px-2 py-1 rounded-full font-mono-tabular transition cursor-pointer ${
                    speechRate === rate
                      ? 'bg-[#1A73E8] text-white dark:bg-[#8AB4F8] dark:text-[#202124] font-medium'
                      : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-white'
                  }`}
                >
                  {rate}×
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void executeTranslate(sourceText, sourceLang, targetLang, true)}
              disabled={!sourceText.trim() || loading}
              className="inline-flex items-center gap-2 h-9 px-5 rounded-full bg-[#1A73E8] hover:bg-[#1765CC] dark:bg-[#8AB4F8] dark:text-[#202124] disabled:opacity-45 text-white text-[13.5px] font-medium transition cursor-pointer"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Přeložit
            </button>
          </div>
        </header>

        {/* Underlined Language Bar */}
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-end gap-2 mb-2 px-1">
          <div className="flex items-center gap-1 border-b border-[#DADCE0] dark:border-[#3C4043] overflow-x-auto no-scrollbar">
            {QUICK_SRC.map((code) => {
              const active = sourceLang === code;
              const label =
                code === 'auto' && sourceLang === 'auto' && result?.detectedLanguageName
                  ? `${result.detectedLanguageName} (auto)`
                  : getLangName(code);
              return (
                <button
                  key={`src-${code}`}
                  type="button"
                  onClick={() => setSourceLang(code)}
                  className={`relative px-3.5 py-2.5 text-[13.5px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'text-[#1A73E8] dark:text-[#8AB4F8]'
                      : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-[#E8EAED]'
                  }`}
                >
                  {label}
                  {active && (
                    <motion.span
                      layoutId="raven-translate-src-tab"
                      className="absolute inset-x-0 bottom-0 h-[3px] rounded-t-full bg-[#1A73E8] dark:bg-[#8AB4F8]"
                    />
                  )}
                </button>
              );
            })}
            <select
              aria-label="Zdrojový jazyk"
              value={sourceLang}
              onChange={(e) => setSourceLang(e.target.value)}
              className="ml-auto mb-1.5 px-2.5 py-1 rounded-lg bg-transparent text-[12.5px] font-medium text-[#5F6368] dark:text-[#9AA0A6] hover:bg-[#E8EAED]/60 dark:hover:bg-[#303134] focus:outline-none cursor-pointer"
            >
              <option value="auto">Automaticky</option>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-center pb-1">
            <motion.button
              type="button"
              onClick={handleSwapLanguages}
              animate={{ rotate: swapSpin }}
              transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
              aria-label="Prohodit jazyky"
              title="Prohodit jazyky"
              className="w-9 h-9 rounded-full hover:bg-[#E8EAED] dark:hover:bg-[#303134] text-[#5F6368] dark:text-[#9AA0A6] inline-flex items-center justify-center cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </motion.button>
          </div>

          <div className="flex items-center gap-1 border-b border-[#DADCE0] dark:border-[#3C4043] overflow-x-auto no-scrollbar">
            {QUICK_TGT.map((code) => {
              const active = targetLang === code;
              return (
                <button
                  key={`tgt-${code}`}
                  type="button"
                  onClick={() => setTargetLang(code)}
                  className={`relative px-3.5 py-2.5 text-[13.5px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'text-[#1A73E8] dark:text-[#8AB4F8]'
                      : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-[#E8EAED]'
                  }`}
                >
                  {getLangName(code)}
                  {active && (
                    <motion.span
                      layoutId="raven-translate-tgt-tab"
                      className="absolute inset-x-0 bottom-0 h-[3px] rounded-t-full bg-[#1A73E8] dark:bg-[#8AB4F8]"
                    />
                  )}
                </button>
              );
            })}
            <select
              aria-label="Cílový jazyk"
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="ml-auto mb-1.5 px-2.5 py-1 rounded-lg bg-transparent text-[12.5px] font-medium text-[#5F6368] dark:text-[#9AA0A6] hover:bg-[#E8EAED]/60 dark:hover:bg-[#303134] focus:outline-none cursor-pointer"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Dual Spacious Translation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {/* Source Card */}
          <div className="rounded-2xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] p-5 sm:p-6 flex flex-col min-h-[250px] shadow-xs">
            <div className="relative flex-1 flex flex-col">
              <textarea
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value.slice(0, 4000))}
                placeholder="Zadejte text"
                aria-label="Text k překladu"
                className="w-full flex-1 min-h-[160px] bg-transparent text-[22px] leading-[1.45] font-normal text-[#202124] dark:text-[#E8EAED] placeholder:text-[#9AA0A6] focus:outline-none resize-none pr-8"
              />
              {sourceText && (
                <button
                  type="button"
                  onClick={() => {
                    setSourceText('');
                    setResult(null);
                    setError(null);
                  }}
                  aria-label="Vymazat text"
                  className="absolute top-0 right-0 p-1.5 rounded-full text-[#5F6368] hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 mt-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => handleSpeak(sourceText, effectiveSrcLang, 'src')}
                  disabled={!sourceText.trim()}
                  title={speakingSide === 'src' ? 'Zastavit čtení' : `Poslechnout (${getLangName(effectiveSrcLang)})`}
                  aria-label={speakingSide === 'src' ? 'Zastavit čtení zdrojového textu' : 'Poslechnout zdrojový text'}
                  className={`p-2 rounded-full transition cursor-pointer disabled:opacity-35 shrink-0 ${
                    speakingSide === 'src'
                      ? 'bg-[#1A73E8] text-white'
                      : 'text-[#5F6368] hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043]'
                  }`}
                >
                  {speakingSide === 'src' ? <Square className="w-3.5 h-3.5 fill-current" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <select
                  aria-label="Hlas zdrojového jazyka"
                  value={srcVoiceChoice}
                  onChange={(e) => setSrcVoiceChoice(e.target.value)}
                  className="max-w-[175px] h-7 px-2 rounded-full bg-[#F1F3F4] dark:bg-[#202124] text-[11px] text-[#5F6368] dark:text-[#BDC1C6] truncate focus:outline-none cursor-pointer"
                >
                  <option value="auto">
                    {srcMatchingVoices.length > 0 ? `Auto (${getSpeechLocaleForLang(effectiveSrcLang)})` : `Raven HD (${getLangName(effectiveSrcLang)})`}
                  </option>
                  {srcMatchingVoices.length > 0 && (
                    <option value={ONLINE_VOICE_URI}>Raven HD hlas (online)</option>
                  )}
                  {srcMatchingVoices.map((v) => (
                    <option key={v.voiceURI || v.name} value={v.voiceURI || v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>
              <span className="text-[12px] text-[#5F6368] dark:text-[#9AA0A6] shrink-0">
                {sourceText.length} / 4000
              </span>
            </div>
          </div>

          {/* Target Card */}
          <div className="rounded-2xl bg-[#F1F3F4] dark:bg-[#282A2C] border border-transparent p-5 sm:p-6 flex flex-col min-h-[250px]">
            <div className="flex-1">
              {loading && !result ? (
                <div className="flex items-center gap-2 text-[15px] text-[#5F6368] dark:text-[#9AA0A6] pt-1">
                  <Loader2 className="w-4 h-4 animate-spin text-[#1A73E8] dark:text-[#8AB4F8]" />
                  Překládám…
                </div>
              ) : error ? (
                <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
              ) : result ? (
                <motion.div
                  key={result.translatedText}
                  initial={{ opacity: 0.5 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.16 }}
                >
                  <p
                    data-testid="raven-translation-output"
                    className="text-[22px] leading-[1.45] font-normal text-[#202124] dark:text-[#E8EAED] whitespace-pre-wrap"
                  >
                    {result.translatedText}
                  </p>
                  {result.pronunciation && (
                    <p className="mt-2.5 text-[13px] text-[#5F6368] dark:text-[#9AA0A6] italic">
                      {result.pronunciation}
                    </p>
                  )}
                  {result.alternatives && result.alternatives.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {result.alternatives.map((alt, i) => (
                        <span
                          key={`${alt}-${i}`}
                          className="px-3 py-1 rounded-full bg-white dark:bg-[#303134] text-[12px] text-[#202124] dark:text-[#E8EAED]"
                        >
                          {alt}
                        </span>
                      ))}
                    </div>
                  )}
                  {result.usageNote && (
                    <p className="mt-3 text-[12.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                      {result.usageNote}
                    </p>
                  )}
                </motion.div>
              ) : (
                <p className="text-[22px] text-[#9AA0A6] dark:text-[#5F6368]">Překlad</p>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 mt-2">
              <div className="flex items-center gap-1 min-w-0">
                <button
                  type="button"
                  onClick={() => handleSpeak(result?.translatedText || '', targetLang, 'tgt')}
                  disabled={!result?.translatedText}
                  title={speakingSide === 'tgt' ? 'Zastavit čtení' : `Poslechnout překlad (${getLangName(targetLang)})`}
                  aria-label={speakingSide === 'tgt' ? 'Zastavit čtení překladu' : 'Poslechnout překlad'}
                  className={`p-2 rounded-full transition cursor-pointer disabled:opacity-35 shrink-0 ${
                    speakingSide === 'tgt'
                      ? 'bg-[#1A73E8] text-white'
                      : 'text-[#5F6368] hover:bg-black/[0.06] dark:hover:bg-white/10'
                  }`}
                >
                  {speakingSide === 'tgt' ? <Square className="w-3.5 h-3.5 fill-current" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <select
                  aria-label="Hlas cílového jazyka"
                  value={tgtVoiceChoice}
                  onChange={(e) => setTgtVoiceChoice(e.target.value)}
                  className="max-w-[175px] h-7 px-2 rounded-full bg-white dark:bg-[#303134] text-[11px] text-[#5F6368] dark:text-[#BDC1C6] truncate focus:outline-none cursor-pointer"
                >
                  <option value="auto">
                    {tgtMatchingVoices.length > 0 ? `Auto (${getSpeechLocaleForLang(targetLang)})` : `Raven HD (${getLangName(targetLang)})`}
                  </option>
                  {tgtMatchingVoices.length > 0 && (
                    <option value={ONLINE_VOICE_URI}>Raven HD hlas (online)</option>
                  )}
                  {tgtMatchingVoices.map((v) => (
                    <option key={v.voiceURI || v.name} value={v.voiceURI || v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={toggleStarCurrent}
                  disabled={!result?.translatedText}
                  title="Uložit frázi"
                  className={`p-2 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/10 disabled:opacity-35 cursor-pointer shrink-0 ${
                    currentSavedItem?.starred ? 'text-amber-500' : 'text-[#5F6368]'
                  }`}
                >
                  <Star className={`w-4 h-4 ${currentSavedItem?.starred ? 'fill-current' : ''}`} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => void handleCopy()}
                disabled={!result?.translatedText}
                className="p-2 rounded-full text-[#5F6368] hover:bg-black/[0.06] dark:hover:bg-white/10 disabled:opacity-35 cursor-pointer inline-flex items-center gap-1.5 text-xs font-medium"
                title="Kopírovat překlad"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-500" />
                    <span className="text-emerald-600 dark:text-emerald-400">Zkopírováno</span>
                  </>
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Example chips */}
        <div className="flex flex-wrap items-center gap-2 mt-4">
          {[
            'Dobrý den, jak se dnes máte?',
            'Prohlížeč Raven je rychlý a čistý.',
            'Where is the nearest train station?',
          ].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setSourceText(sample)}
              className="px-3.5 py-1.5 rounded-full bg-white dark:bg-[#292A2D] hover:bg-[#F1F3F4] dark:hover:bg-[#303134] border border-[#DADCE0] dark:border-[#3C4043] text-[12.5px] text-[#5F6368] dark:text-[#C4C7C5] transition cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>

        {/* Phrasebook & History */}
        <section className="mt-8">
          <div className="flex items-center justify-between gap-3 border-b border-[#DADCE0] dark:border-[#3C4043] mb-4">
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => setHistoryTab('recent')}
                className={`relative inline-flex items-center gap-1.5 pb-2.5 text-[13.5px] font-medium cursor-pointer ${
                  historyTab === 'recent'
                    ? 'text-[#1A73E8] dark:text-[#8AB4F8]'
                    : 'text-[#5F6368] dark:text-[#9AA0A6]'
                }`}
              >
                <Clock className="w-4 h-4" />
                Historie ({savedList.length})
                {historyTab === 'recent' && (
                  <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-t-full bg-[#1A73E8] dark:bg-[#8AB4F8]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setHistoryTab('starred')}
                className={`relative inline-flex items-center gap-1.5 pb-2.5 text-[13.5px] font-medium cursor-pointer ${
                  historyTab === 'starred'
                    ? 'text-[#1A73E8] dark:text-[#8AB4F8]'
                    : 'text-[#5F6368] dark:text-[#9AA0A6]'
                }`}
              >
                <Star className="w-4 h-4" />
                Uložené ({savedList.filter((i) => i.starred).length})
                {historyTab === 'starred' && (
                  <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-t-full bg-[#1A73E8] dark:bg-[#8AB4F8]" />
                )}
              </button>
            </div>
            {savedList.length > 0 && (
              <button
                type="button"
                onClick={() => setSavedList([])}
                className="text-xs text-[#5F6368] hover:text-rose-500 pb-2 cursor-pointer"
              >
                Vymazat vše
              </button>
            )}
          </div>

          {displayedHistory.length === 0 ? (
            <p className="text-[13px] text-[#5F6368] dark:text-[#9AA0A6] py-6 text-center">
              {historyTab === 'starred'
                ? 'Zatím nemáte uložené žádné oblíbené fráze.'
                : 'Nedávné překlady se zobrazí zde.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {displayedHistory.slice(0, 10).map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white dark:bg-[#292A2D] border border-[#E8EAED] dark:border-[#3C4043] p-4 flex items-start justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSourceLang(item.sourceLang === 'auto' ? 'auto' : item.sourceLang);
                      setTargetLang(item.targetLang);
                      setSourceText(item.sourceText);
                    }}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="text-[11.5px] font-medium text-[#1A73E8] dark:text-[#8AB4F8] mb-1">
                      {getLangName(item.sourceLang)} → {getLangName(item.targetLang)}
                    </div>
                    <p className="text-[14px] font-medium line-clamp-1">{item.sourceText}</p>
                    <p className="text-[13px] text-[#5F6368] dark:text-[#9AA0A6] line-clamp-1 mt-0.5">
                      {item.translatedText}
                    </p>
                  </button>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setSavedList((prev) =>
                          prev.map((x) => (x.id === item.id ? { ...x, starred: !x.starred } : x))
                        )
                      }
                      className={`p-1.5 rounded-full cursor-pointer ${
                        item.starred ? 'text-amber-500' : 'text-[#5F6368] hover:text-amber-500'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${item.starred ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSavedList((prev) => prev.filter((x) => x.id !== item.id))}
                      className="p-1.5 rounded-full text-[#5F6368] hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
