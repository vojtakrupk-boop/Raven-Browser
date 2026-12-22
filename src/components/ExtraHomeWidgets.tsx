import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Flag, Pause, Play, RefreshCw, RotateCcw } from 'lucide-react';
import {
  buildHarmoniousPalette,
  contrastRatio,
  hexToRgb,
  normalizeHex,
  randomAccentHex,
} from '../core/colorTools';
import { formatStopwatchMs } from '../core/focusHelpers';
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
