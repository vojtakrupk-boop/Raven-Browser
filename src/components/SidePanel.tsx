import { useEffect, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Calculator,
  Clock,
  Languages,
  NotebookPen,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { callRavenTranslate } from '../core/desktopBridge';
import { evaluateSafeMath, formatCzechNumber } from '../core/instantAnswers';
import { buildOnlineTtsUrl, selectBestVoiceForLanguage } from '../core/speechVoices';
import type { Bookmark as BookmarkType, HistoryRecord, ReadingListItem } from '../core/types';
import { formatDomain, RAVEN_AI_URL } from '../core/urlUtils';

export type SidePanelTab = 'bookmarks' | 'reading' | 'history' | 'notes' | 'translate' | 'calc';

interface SidePanelProps {
  open: boolean;
  activeTab: SidePanelTab;
  bookmarks: BookmarkType[];
  readingList: ReadingListItem[];
  history: HistoryRecord[];
  currentUrl: string;
  currentTitle: string;
  onChangeTab: (tab: SidePanelTab) => void;
  onClose: () => void;
  onNavigate: (url: string, title?: string) => void;
  onToggleReadingList: (url: string, title: string) => void;
  onDeleteBookmark: (id: string) => void;
}

const TABS: Array<{ id: SidePanelTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'bookmarks', label: 'Záložky', icon: Bookmark },
  { id: 'reading', label: 'Ke čtení', icon: BookOpen },
  { id: 'history', label: 'Historie', icon: Clock },
  { id: 'notes', label: 'Poznámky', icon: NotebookPen },
  { id: 'translate', label: 'Překlad', icon: Languages },
  { id: 'calc', label: 'Kalkulačka', icon: Calculator },
];

export function SidePanel({
  open,
  activeTab,
  bookmarks,
  readingList,
  history,
  currentUrl,
  currentTitle,
  onChangeTab,
  onClose,
  onNavigate,
  onToggleReadingList,
  onDeleteBookmark,
}: SidePanelProps) {
  const [note, setNote] = useState(() => {
    try {
      return localStorage.getItem('raven_quick_note') || '';
    } catch {
      return '';
    }
  });
  const [translateIn, setTranslateIn] = useState('');
  const [translateOut, setTranslateOut] = useState('');
  const [translateTarget, setTranslateTarget] = useState('en');
  const [translating, setTranslating] = useState(false);
  const [calcExpr, setCalcExpr] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem('raven_quick_note', note);
    } catch {
      // ignore
    }
  }, [note]);

  if (!open) return null;

  const isInReadingList = readingList.some((r) => r.url === currentUrl);
  const canSaveReading = !currentUrl.startsWith('raven://') || currentUrl.startsWith('raven://search');
  const calcResult = calcExpr.trim() ? evaluateSafeMath(calcExpr) : null;

  const runTranslate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!translateIn.trim() || translating) return;
    setTranslating(true);
    try {
      const res = await callRavenTranslate(translateIn.trim(), 'auto', translateTarget);
      setTranslateOut(res.translatedText);
    } catch {
      setTranslateOut('Překlad se nepodařilo načíst.');
    } finally {
      setTranslating(false);
    }
  };

  const speakTranslated = (text: string, lang: string) => {
    if (!text.trim() || typeof window === 'undefined') return;
    const playFallback = () => {
      const audio = new Audio(buildOnlineTtsUrl(text, lang));
      audio.play().catch(() => {});
    };
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const chosen = selectBestVoiceForLanguage(window.speechSynthesis.getVoices(), lang);
      if (chosen) {
        const utter = new SpeechSynthesisUtterance(text);
        utter.voice = chosen;
        utter.lang = chosen.lang;
        utter.onerror = playFallback;
        window.speechSynthesis.speak(utter);
        return;
      }
    }
    playFallback();
  };

  return (
    <aside
      aria-label="Postranní panel Raven"
      className="w-[300px] max-w-[85vw] shrink-0 flex flex-col bg-white dark:bg-[#292A2D] border-l border-[#DADCE0] dark:border-[#3C4043] text-[#202124] dark:text-[#E8EAED] z-30"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#E8EAED] dark:border-[#3C4043]">
        <span className="text-sm font-semibold">
          {TABS.find((t) => t.id === activeTab)?.label || 'Panel'}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Zavřít postranní panel"
          className="p-1 text-[#5F6368] hover:text-[#202124] dark:hover:text-white rounded-lg cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tab Icon Strip */}
      <div className="grid grid-cols-6 gap-1 px-2 py-2 border-b border-[#E8EAED] dark:border-[#3C4043]">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              title={tab.label}
              aria-label={tab.label}
              className={`h-8 rounded-lg inline-flex items-center justify-center transition cursor-pointer ${
                active
                  ? 'bg-[#E8EEF9] dark:bg-[#3B82F6]/20 text-[#1A73E8] dark:text-[#8AB4F8]'
                  : 'text-[#5F6368] dark:text-[#9AA0A6] hover:bg-[#F1F3F4] dark:hover:bg-[#303134]'
              }`}
            >
              <Icon className="w-4 h-4" />
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
        {activeTab === 'bookmarks' && (
          bookmarks.length === 0 ? (
            <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] py-4 text-center">
              Zatím žádné záložky.
            </p>
          ) : (
            <ul className="space-y-1">
              {bookmarks.map((bm) => (
                <li key={bm.id} className="flex items-center gap-2 p-2 rounded-lg hover:bg-[#F1F3F4] dark:hover:bg-[#303134]">
                  <button
                    type="button"
                    onClick={() => onNavigate(bm.url, bm.title)}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div className="text-xs font-medium truncate">{bm.title}</div>
                    <div className="text-[11px] text-[#5F6368] font-mono-tabular truncate">
                      {formatDomain(bm.url)}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteBookmark(bm.id)}
                    aria-label={`Smazat ${bm.title}`}
                    className="p-1 text-[#5F6368] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )
        )}

        {activeTab === 'reading' && (
          <div className="space-y-3">
            {canSaveReading && (
              <button
                type="button"
                onClick={() => onToggleReadingList(currentUrl, currentTitle)}
                className="w-full py-2 px-3 rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] text-white text-xs font-medium cursor-pointer"
              >
                {isInReadingList ? 'Odebrat aktuální stránku' : 'Uložit aktuální stránku ke čtení'}
              </button>
            )}
            {readingList.length === 0 ? (
              <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] py-4 text-center">
                Seznam ke čtení je prázdný.
              </p>
            ) : (
              <ul className="space-y-1">
                {readingList.map((item) => (
                  <li key={item.id} className="flex items-center gap-2 p-2 rounded-lg hover:bg-[#F1F3F4] dark:hover:bg-[#303134]">
                    <button
                      type="button"
                      onClick={() => onNavigate(item.url, item.title)}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <div className="text-xs font-medium truncate">{item.title}</div>
                      <div className="text-[11px] text-[#5F6368] font-mono-tabular truncate">
                        {formatDomain(item.url)}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleReadingList(item.url, item.title)}
                      aria-label={`Odebrat ${item.title}`}
                      className="p-1 text-[#5F6368] hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {activeTab === 'history' && (
          history.length === 0 ? (
            <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] py-4 text-center">
              Historie je prázdná.
            </p>
          ) : (
            <ul className="space-y-1">
              {history.slice(0, 40).map((h) => (
                <li key={h.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(h.url, h.title)}
                    className="w-full p-2 rounded-lg text-left hover:bg-[#F1F3F4] dark:hover:bg-[#303134] cursor-pointer"
                  >
                    <div className="text-xs font-medium truncate">{h.title}</div>
                    <div className="text-[11px] text-[#5F6368] font-mono-tabular truncate">
                      {formatDomain(h.url)}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )
        )}

        {activeTab === 'notes' && (
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Vaše poznámky se ukládají automaticky…"
            className="w-full h-[360px] p-3 rounded-lg bg-[#F8F9FA] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-xs leading-relaxed resize-none focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
          />
        )}

        {activeTab === 'translate' && (
          <form onSubmit={runTranslate} className="space-y-2.5">
            <select
              aria-label="Cílový jazyk překladu"
              value={translateTarget}
              onChange={(e) => setTranslateTarget(e.target.value)}
              className="w-full h-8 px-2.5 rounded-lg bg-[#F8F9FA] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-xs"
            >
              <option value="cs">Do češtiny</option>
              <option value="en">Do angličtiny</option>
              <option value="de">Do němčiny</option>
              <option value="es">Do španělštiny</option>
              <option value="fr">Do francouzštiny</option>
              <option value="ja">Do japonštiny</option>
              <option value="sk">Do slovenštiny</option>
              <option value="pl">Do polštiny</option>
              <option value="it">Do italštiny</option>
            </select>
            <textarea
              value={translateIn}
              onChange={(e) => setTranslateIn(e.target.value)}
              placeholder="Vložte text k překladu…"
              rows={4}
              className="w-full p-2.5 rounded-lg bg-[#F8F9FA] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-xs resize-none focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
            />
            <button
              type="submit"
              disabled={translating}
              className="w-full py-2 rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] text-white text-xs font-medium cursor-pointer"
            >
              {translating ? 'Překládám…' : 'Přeložit'}
            </button>
            {translateOut && (
              <div className="p-3 rounded-lg bg-[#F8F9FA] dark:bg-[#202124] border border-[#E8EAED] dark:border-[#3C4043] text-xs leading-relaxed space-y-2">
                <p>{translateOut}</p>
                <button
                  type="button"
                  onClick={() => speakTranslated(translateOut, translateTarget)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#1A73E8] dark:text-[#8AB4F8] hover:underline cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Přehrát hlasem
                </button>
              </div>
            )}
          </form>
        )}

        {activeTab === 'calc' && (
          <div className="space-y-3">
            <input
              type="text"
              value={calcExpr}
              onChange={(e) => setCalcExpr(e.target.value)}
              placeholder="Např. sqrt(144) + 12*3"
              className="w-full h-10 px-3 rounded-lg bg-[#F8F9FA] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-sm font-mono-tabular focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
            />
            <div className="p-3 rounded-lg bg-[#E8EEF9] dark:bg-[#3B82F6]/15 flex items-center justify-between">
              <span className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">Výsledek</span>
              <span className="text-xl font-semibold font-mono-tabular text-[#1A73E8] dark:text-[#8AB4F8]">
                {calcResult !== null ? formatCzechNumber(calcResult) : '—'}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', '0', '.', '(', ')', '^', '+', 'C'].map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setCalcExpr((prev) => (k === 'C' ? '' : prev + k))}
                  className={`h-9 rounded-lg text-xs font-medium font-mono-tabular cursor-pointer ${
                    k === 'C'
                      ? 'col-span-2 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                      : 'bg-[#F1F3F4] hover:bg-[#E4E7EC] dark:bg-[#303134] dark:hover:bg-[#3C4043]'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer shortcut to Raven AI */}
      <div className="p-3 border-t border-[#E8EAED] dark:border-[#3C4043]">
        <button
          type="button"
          onClick={() => onNavigate(RAVEN_AI_URL, 'Raven AI')}
          className="w-full py-2 px-3 rounded-lg bg-[#F1F3F4] hover:bg-[#E4E7EC] dark:bg-[#303134] dark:hover:bg-[#3C4043] text-xs font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#1A73E8] dark:text-[#8AB4F8]" />
          Otevřít Raven AI
        </button>
      </div>
    </aside>
  );
}
