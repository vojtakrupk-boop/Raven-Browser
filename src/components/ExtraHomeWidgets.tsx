import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Dices, Flag, Flame, KeyRound, Pause, Play, Plus, RefreshCw, RotateCcw, Shuffle, Trash2 } from 'lucide-react';
import {
  buildHarmoniousPalette,
  contrastRatio,
  hexToRgb,
  normalizeHex,
  randomAccentHex,
} from '../core/colorTools';
import { formatStopwatchMs } from '../core/focusHelpers';
import {
  calculateHabitStreak,
  createHabit,
  getLast7DateKeys,
  loadHabits,
  saveHabits,
  toggleHabitDate,
  toLocalDateKey,
  type HabitItem,
} from '../core/habitsStore';
import { generateSecurePassword } from '../core/smartTools';
import {
  createSnippet,
  filterSnippets,
  loadSnippets,
  saveSnippets,
  type QuickSnippet,
} from '../core/snippetsStore';
import { pushToast } from '../core/toastBus';

type BreathStage = 'in' | 'hold' | 'out';

const BREATH_SEQ: Array<{ stage: BreathStage; label: string; seconds: number; scale: string; color: string }> = [
  { stage: 'in', label: 'Nádech nosem', seconds: 4, scale: 'scale-110', color: 'bg-sky-500/25 border-sky-400' },
  { stage: 'hold', label: 'Zadržte dech', seconds: 7, scale: 'scale-110', color: 'bg-indigo-500/25 border-indigo-400' },
  { stage: 'out', label: 'Pomalý výdech', seconds: 8, scale: 'scale-75', color: 'bg-emerald-500/25 border-emerald-400' },
];

export function BreathingWidgetContent() {
  const [running, setRunning] = useState(false);
  const [stageIdx, setStageIdx] = useState(0);
  const [left, setLeft] = useState(BREATH_SEQ[0].seconds);
  const [cycles, setCycles] = useState(0);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setLeft((prev) => {
        if (prev <= 1) {
          setStageIdx((cur) => {
            const next = (cur + 1) % BREATH_SEQ.length;
            if (next === 0) setCycles((c) => c + 1);
            setLeft(BREATH_SEQ[next].seconds);
            return next;
          });
          return 1;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const current = BREATH_SEQ[stageIdx];

  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          className={`w-14 h-14 rounded-full border-2 flex items-center justify-center shrink-0 transition-transform duration-1000 ease-in-out ${
            running ? `${current.scale} ${current.color}` : 'bg-[#F1F3F4] dark:bg-[#202124] border-[#DADCE0] dark:border-[#3C4043]'
          }`}
        >
          <span className="text-lg font-semibold font-mono-tabular">{running ? left : '4-7-8'}</span>
        </div>
        <div className="min-w-0">
          <div className="text-[13px] font-semibold truncate">{running ? current.label : 'Dechová pauza 4-7-8'}</div>
          <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
            {running ? `Dokončeno cyklů: ${cycles}` : 'Krátké zklidnění za minutu'}
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          if (running) {
            setRunning(false);
          } else {
            setStageIdx(0);
            setLeft(BREATH_SEQ[0].seconds);
            setRunning(true);
          }
        }}
        className="h-9 px-3.5 rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0"
      >
        {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        {running ? 'Stop' : 'Start'}
      </button>
    </div>
  );
}

export function StopwatchWidgetContent() {
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);
  const baseRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) {
      baseRef.current = null;
      return;
    }
    baseRef.current = performance.now() - elapsedMs;
    const id = window.setInterval(() => {
      if (baseRef.current !== null) {
        setElapsedMs(performance.now() - baseRef.current);
      }
    }, 35);
    return () => window.clearInterval(id);
  }, [running]);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="text-2xl font-semibold font-mono-tabular tracking-tight">
          {formatStopwatchMs(elapsedMs)}
        </div>
        <div className="flex items-center gap-1.5">
          {running && (
            <button
              type="button"
              onClick={() => setLaps((prev) => [elapsedMs, ...prev].slice(0, 4))}
              aria-label="Uložit mezičas"
              className="h-8 px-2.5 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] text-[11px] inline-flex items-center gap-1 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <Flag className="w-3 h-3" />
              Kolo
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setElapsedMs(0);
              setLaps([]);
            }}
            aria-label="Vynulovat stopky"
            className="h-8 w-8 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] inline-flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="h-8 px-3 rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            {running ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {running ? 'Stop' : 'Start'}
          </button>
        </div>
      </div>
      {laps.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px] font-mono-tabular text-[#5F6368] dark:text-[#9AA0A6]">
          {laps.map((ms, idx) => (
            <span
              key={`${ms}-${idx}`}
              className="px-2 py-0.5 rounded-md bg-black/[0.04] dark:bg-white/[0.07]"
            >
              #{laps.length - idx} {formatStopwatchMs(ms)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function ColorPaletteWidgetContent() {
  const [baseHex, setBaseHex] = useState('#1A73E8');

  const validHex = useMemo(() => normalizeHex(baseHex) || '#1A73E8', [baseHex]);
  const palette = useMemo(() => buildHarmoniousPalette(validHex), [validHex]);
  const rgb = useMemo(() => hexToRgb(validHex), [validHex]);
  const contrastOnWhite = useMemo(() => contrastRatio(validHex, '#FFFFFF'), [validHex]);
  const contrastOnDark = useMemo(() => contrastRatio(validHex, '#202124'), [validHex]);

  const copyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    pushToast({ title: `Zkopírováno ${hex}`, kind: 'success', durationMs: 1800 });
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label="Základní barva"
          value={validHex}
          onChange={(e) => setBaseHex(e.target.value.toUpperCase())}
          className="w-9 h-8 rounded-md cursor-pointer border-0 bg-transparent shrink-0"
        />
        <input
          type="text"
          value={baseHex}
          onChange={(e) => setBaseHex(e.target.value)}
          aria-label="HEX kód barvy"
          className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-black/[0.04] dark:bg-white/[0.07] border border-[#DADCE0] dark:border-[#3C4043] text-xs font-mono-tabular focus:outline-none focus:border-[#1A73E8]"
        />
        <button
          type="button"
          onClick={() => setBaseHex(randomAccentHex())}
          aria-label="Náhodná paleta"
          className="h-8 w-8 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] inline-flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {palette.map((hex) => (
          <button
            key={hex}
            type="button"
            onClick={() => copyHex(hex)}
            title={`Kopírovat ${hex}`}
            className="group h-9 rounded-lg border border-black/10 dark:border-white/10 flex items-end justify-center p-1 cursor-pointer transition-transform hover:scale-105"
            style={{ backgroundColor: hex }}
          >
            <Copy className="w-3 h-3 text-white opacity-0 group-hover:opacity-100 drop-shadow" />
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono-tabular text-[#5F6368] dark:text-[#9AA0A6]">
        <span>{rgb ? `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` : '—'}</span>
        <span>
          Kontrast: ⬜ {contrastOnWhite}:1 · ⬛ {contrastOnDark}:1
        </span>
      </div>
    </div>
  );
}

export function HabitsWidgetContent() {
  const [habits, setHabits] = useState<HabitItem[]>(() => loadHabits());
  const [newLabel, setNewLabel] = useState('');
  const todayKey = toLocalDateKey();
  const weekKeys = useMemo(() => getLast7DateKeys(todayKey), [todayKey]);

  const commit = (next: HabitItem[]) => {
    setHabits(next);
    saveHabits(next);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    commit([...habits, createHabit(newLabel, habits.length)]);
    setNewLabel('');
  };

  return (
    <div className="space-y-2.5">
      <div className="space-y-1.5 max-h-[170px] overflow-y-auto pr-0.5">
        {habits.map((h) => {
          const doneToday = h.completedDates.includes(todayKey);
          const streak = calculateHabitStreak(h.completedDates, todayKey);
          return (
            <div
              key={h.id}
              className="group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-black/[0.03] dark:bg-white/[0.05]"
            >
              <button
                type="button"
                onClick={() => commit(toggleHabitDate(habits, h.id, todayKey))}
                className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
              >
                <span
                  className="w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors"
                  style={{
                    backgroundColor: doneToday ? h.color : 'transparent',
                    borderColor: doneToday ? h.color : 'rgba(148,163,184,0.6)',
                  }}
                >
                  {doneToday && <Check className="w-3 h-3 text-white" />}
                </span>
                <span
                  className={`text-[12px] truncate ${
                    doneToday ? 'line-through text-[#5F6368] dark:text-[#9AA0A6]' : 'font-medium'
                  }`}
                >
                  {h.label}
                </span>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <div className="hidden sm:flex items-center gap-0.5" title="Posledních 7 dní">
                  {weekKeys.map((dk) => (
                    <span
                      key={dk}
                      className="w-1.5 h-3 rounded-full"
                      style={{
                        backgroundColor: h.completedDates.includes(dk) ? h.color : 'rgba(148,163,184,0.28)',
                      }}
                    />
                  ))}
                </div>
                {streak > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[10.5px] font-mono-tabular text-amber-500">
                    <Flame className="w-3 h-3" />
                    {streak}
                  </span>
                )}
                <button
                  type="button"
                  aria-label={`Smazat návyk ${h.label}`}
                  onClick={() => commit(habits.filter((item) => item.id !== h.id))}
                  className="opacity-0 group-hover:opacity-100 text-[#9AA0A6] hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={handleAdd} className="flex items-center gap-1.5">
        <input
          type="text"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder="Přidat denní návyk…"
          aria-label="Nový denní návyk"
          className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-black/[0.04] dark:bg-white/[0.07] border border-[#DADCE0] dark:border-[#3C4043] text-[12px] focus:outline-none focus:border-[#1A73E8]"
        />
        <button
          type="submit"
          aria-label="Přidat návyk"
          className="h-8 w-8 rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}

export function SnippetsWidgetContent() {
  const [snippets, setSnippets] = useState<QuickSnippet[]>(() => loadSnippets());
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const commit = (next: QuickSnippet[]) => {
    setSnippets(next);
    saveSnippets(next);
  };

  const visible = useMemo(() => filterSnippets(snippets, query), [snippets, query]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    commit([createSnippet(title, content), ...snippets]);
    setTitle('');
    setContent('');
    setAdding(false);
    pushToast({ title: 'Úryvek uložen', kind: 'success', durationMs: 1800 });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Hledat uložený text…"
          aria-label="Hledat v úryvcích"
          className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-black/[0.04] dark:bg-white/[0.07] border border-[#DADCE0] dark:border-[#3C4043] text-[12px] focus:outline-none focus:border-[#1A73E8]"
        />
        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          aria-label="Přidat úryvek"
          className="h-8 px-2.5 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] text-[11.5px] font-medium hover:bg-black/5 dark:hover:bg-white/10 inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Nový
        </button>
      </div>

      {adding && (
        <form onSubmit={handleSave} className="space-y-1.5 p-2 rounded-lg bg-black/[0.03] dark:bg-white/[0.05]">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Název (např. Adresa / Podpis)"
            className="w-full h-7 px-2 rounded-md bg-white dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-[11.5px] focus:outline-none"
          />
          <textarea
            rows={2}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Text ke zkopírování jedním klikem…"
            className="w-full p-2 rounded-md bg-white dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-[11.5px] resize-none focus:outline-none"
          />
          <button
            type="submit"
            className="w-full h-7 rounded-md bg-[#1A73E8] hover:bg-[#1765CC] text-white text-[11.5px] font-medium cursor-pointer"
          >
            Uložit úryvek
          </button>
        </form>
      )}

      <div className="space-y-1.5 max-h-[150px] overflow-y-auto pr-0.5">
        {visible.length === 0 ? (
          <div className="text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6] py-2 text-center">
            Žádné odpovídající úryvky.
          </div>
        ) : (
          visible.map((s) => (
            <div
              key={s.id}
              className="group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-black/[0.03] dark:bg-white/[0.05]"
            >
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(s.content).catch(() => {});
                  pushToast({ title: `Zkopírováno: ${s.title}`, kind: 'success', durationMs: 1800 });
                }}
                className="min-w-0 flex-1 text-left cursor-pointer"
                title="Kliknutím zkopírujete"
              >
                <div className="text-[12px] font-medium truncate">{s.title}</div>
                <div className="text-[10.5px] text-[#5F6368] dark:text-[#9AA0A6] truncate">{s.content}</div>
              </button>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  aria-label={`Kopírovat ${s.title}`}
                  onClick={() => {
                    navigator.clipboard?.writeText(s.content).catch(() => {});
                    pushToast({ title: `Zkopírováno: ${s.title}`, kind: 'success', durationMs: 1800 });
                  }}
                  className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 text-[#5F6368] dark:text-[#9AA0A6] cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  aria-label={`Smazat ${s.title}`}
                  onClick={() => commit(snippets.filter((item) => item.id !== s.id))}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-rose-500/10 text-[#9AA0A6] hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function PasswordWidgetContent() {
  const [length, setLength] = useState(16);
  const [value, setValue] = useState(() =>
    generateSecurePassword({ length: 16, uppercase: true, lowercase: true, numbers: true, symbols: true })
  );

  const regen = (len = length) => {
    setValue(generateSecurePassword({ length: len, uppercase: true, lowercase: true, numbers: true, symbols: true }));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-1.5">
        <div className="flex-1 min-w-0 h-9 px-2.5 rounded-lg bg-black/[0.04] dark:bg-white/[0.07] border border-[#DADCE0] dark:border-[#3C4043] flex items-center font-mono-tabular text-[12px] truncate">
          {value.password}
        </div>
        <button
          type="button"
          onClick={() => regen()}
          aria-label="Nové heslo"
          className="h-9 w-9 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] inline-flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(value.password).catch(() => {});
            pushToast({ title: 'Heslo zkopírováno', kind: 'success', durationMs: 1800 });
          }}
          aria-label="Kopírovat heslo"
          className="h-9 px-2.5 rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] text-white text-[11.5px] font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="flex items-center justify-between gap-2 text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
        <span className="inline-flex items-center gap-1">
          <KeyRound className="w-3 h-3" />
          Délka: <strong className="font-mono-tabular">{length}</strong> · <span>{value.strengthLabel}</span>
        </span>
        <input
          type="range"
          min={8}
          max={32}
          value={length}
          onChange={(e) => {
            const nextLen = Number(e.target.value);
            setLength(nextLen);
            regen(nextLen);
          }}
          className="w-28 accent-[#1A73E8] cursor-pointer"
        />
      </div>
    </div>
  );
}

export function DecisionWidgetContent() {
  const [result, setResult] = useState<string>('Klikněte pro hod nebo losování');
  const [optionsText, setOptionsText] = useState('Pizza, Sushi, Burger');

  const rollDie = (sides: number) => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    const val = (arr[0] % sides) + 1;
    setResult(`Kostka D${sides}: ${val}`);
  };

  const flipCoin = () => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    setResult(arr[0] % 2 === 0 ? 'Mince: Panna' : 'Mince: Orel');
  };

  const pickOption = () => {
    const list = optionsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (list.length === 0) {
      setResult('Zadejte alespoň jednu možnost');
      return;
    }
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    setResult(`Výběr: ${list[arr[0] % list.length]}`);
  };

  return (
    <div className="space-y-2.5">
      <div className="px-3 py-2 rounded-lg bg-[#E8F0FE]/70 dark:bg-[#8AB4F8]/15 text-center text-[13px] font-semibold truncate">
        {result}
      </div>
      <div className="grid grid-cols-3 gap-1.5 text-[11.5px] font-medium">
        <button
          type="button"
          onClick={() => rollDie(6)}
          className="h-8 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] hover:bg-black/5 dark:hover:bg-white/10 inline-flex items-center justify-center gap-1 cursor-pointer"
        >
          <Dices className="w-3.5 h-3.5" />
          D6
        </button>
        <button
          type="button"
          onClick={() => rollDie(20)}
          className="h-8 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] hover:bg-black/5 dark:hover:bg-white/10 inline-flex items-center justify-center gap-1 cursor-pointer"
        >
          <Dices className="w-3.5 h-3.5" />
          D20
        </button>
        <button
          type="button"
          onClick={flipCoin}
          className="h-8 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
        >
          Mince
        </button>
      </div>
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={optionsText}
          onChange={(e) => setOptionsText(e.target.value)}
          placeholder="Možnost 1, Možnost 2…"
          aria-label="Možnosti k losování"
          className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-black/[0.04] dark:bg-white/[0.07] border border-[#DADCE0] dark:border-[#3C4043] text-[11.5px] focus:outline-none focus:border-[#1A73E8]"
        />
        <button
          type="button"
          onClick={pickOption}
          aria-label="Náhodný výběr"
          className="h-8 px-2.5 rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] text-white text-[11.5px] font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <Shuffle className="w-3 h-3" />
          Losovat
        </button>
      </div>
    </div>
  );
}
