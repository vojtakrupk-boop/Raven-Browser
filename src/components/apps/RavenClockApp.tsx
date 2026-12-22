import { useEffect, useRef, useState } from 'react';
import { Bell, Clock, Flag, Globe, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import {
  DEFAULT_WORLD_CITIES,
  formatCityTime,
  formatCountdownHms,
  getIsoWeekNumber,
} from '../../core/clockTools';
import { formatStopwatchMs } from '../../core/focusHelpers';
import { pushToast } from '../../core/toastBus';

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.62);
  } catch {
    // ignore audio restrictions
  }
}

const TIMER_PRESETS = [
  { label: '1 min', seconds: 60 },
  { label: '3 min', seconds: 180 },
  { label: '5 min', seconds: 300 },
  { label: '10 min', seconds: 600 },
  { label: '15 min', seconds: 900 },
  { label: '30 min', seconds: 1800 },
];

export function RavenClockApp() {
  const [now, setNow] = useState(() => new Date());
  const [tab, setTab] = useState<'world' | 'timer' | 'stopwatch'>('world');

  // Timer state
  const [timerInputMin, setTimerInputMin] = useState(5);
  const [timerLeft, setTimerLeft] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);

  // Stopwatch state
  const [swRunning, setSwRunning] = useState(false);
  const [swElapsed, setSwElapsed] = useState(0);
  const [swLaps, setSwLaps] = useState<number[]>([]);
  const swBaseRef = useRef<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playChime();
          pushToast({ title: 'Časovač skončil!', kind: 'success', durationMs: 4000 });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    if (!swRunning) {
      swBaseRef.current = null;
      return;
    }
    swBaseRef.current = performance.now() - swElapsed;
    const id = window.setInterval(() => {
      if (swBaseRef.current !== null) {
        setSwElapsed(performance.now() - swBaseRef.current);
      }
    }, 35);
    return () => window.clearInterval(id);
  }, [swRunning]);

  const localInfo = formatCityTime(now, 'Europe/Prague');
  const isoWeek = getIsoWeekNumber(now);

  return (
    <div className="flex-1 overflow-y-auto bg-[#F4F6FA] dark:bg-[#181A1F] text-[#202124] dark:text-[#E8EAED] p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Clock className="w-6 h-6 text-[#1A73E8] dark:text-[#8AB4F8]" />
            <div>
              <h1 className="text-xl font-semibold tracking-tight">Raven Hodiny</h1>
              <p className="text-[12.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                Světový čas, odpočítávací časovač a přesné stopky s mezičasy.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#202124] border border-[#E3E6EC] dark:border-[#2E3137] text-[12.5px] font-medium">
            {([
              { id: 'world', label: 'Světový čas', icon: Globe },
              { id: 'timer', label: 'Časovač', icon: Bell },
              { id: 'stopwatch', label: 'Stopky', icon: Timer },
            ] as const).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition ${
                    tab === t.id
                      ? 'bg-[#1A73E8] text-white'
                      : 'text-[#5F6368] dark:text-[#9AA0A6] hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </header>

        {tab === 'world' && (
          <div className="space-y-4">
            <div className="rounded-3xl bg-white dark:bg-[#202124] border border-[#E3E6EC] dark:border-[#2E3137] p-8 text-center">
              <div className="text-[52px] sm:text-[68px] font-semibold font-mono-tabular tracking-tight leading-none">
                {localInfo.time}
              </div>
              <div className="mt-3 text-[14px] text-[#5F6368] dark:text-[#9AA0A6]">
                {now.toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} ·{' '}
                {isoWeek}. týden roku
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {DEFAULT_WORLD_CITIES.map((item) => {
                const info = formatCityTime(now, item.timeZone);
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-white dark:bg-[#202124] border border-[#E3E6EC] dark:border-[#2E3137] p-4 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-[14.5px] font-semibold">{item.city}</div>
                      <div className="text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                        {item.country} · {info.offsetLabel}
                      </div>
                      <div className="text-[11px] text-[#9AA0A6] mt-0.5">{info.dateLabel}</div>
                    </div>
                    <div className="text-[22px] font-semibold font-mono-tabular">
                      {info.time.slice(0, 5)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'timer' && (
          <div className="rounded-3xl bg-white dark:bg-[#202124] border border-[#E3E6EC] dark:border-[#2E3137] p-8 text-center space-y-6">
            <div className="text-[56px] sm:text-[72px] font-semibold font-mono-tabular tracking-tight leading-none">
              {formatCountdownHms(timerLeft)}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {TIMER_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerLeft(p.seconds);
                    setTimerInputMin(p.seconds / 60);
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-[#F1F3F4] hover:bg-[#E1E7F0] dark:bg-[#2C2F35] dark:hover:bg-[#3A3E46] text-[12.5px] font-medium cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <label className="inline-flex items-center gap-2 text-[12.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                Minut:
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={timerInputMin}
                  onChange={(e) => {
                    const m = Math.max(1, Math.min(180, Number(e.target.value) || 1));
                    setTimerInputMin(m);
                    if (!timerRunning) setTimerLeft(m * 60);
                  }}
                  className="w-16 h-9 px-2 rounded-lg bg-[#F4F6FA] dark:bg-[#181A1F] border border-[#DADCE0] dark:border-[#3C4043] font-mono-tabular text-center text-[#202124] dark:text-white"
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  if (timerLeft === 0) setTimerLeft(timerInputMin * 60);
                  setTimerRunning((r) => !r);
                }}
                className="h-10 px-6 rounded-xl bg-[#1A73E8] hover:bg-[#1765CC] text-white text-[13.5px] font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {timerRunning ? 'Pozastavit' : 'Spustit'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerLeft(timerInputMin * 60);
                }}
                className="h-10 px-4 rounded-xl border border-[#DADCE0] dark:border-[#3C4043] text-[13px] inline-flex items-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Reset
              </button>
            </div>
          </div>
        )}

        {tab === 'stopwatch' && (
          <div className="rounded-3xl bg-white dark:bg-[#202124] border border-[#E3E6EC] dark:border-[#2E3137] p-8 text-center space-y-6">
            <div className="text-[52px] sm:text-[68px] font-semibold font-mono-tabular tracking-tight leading-none">
              {formatStopwatchMs(swElapsed)}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setSwRunning((r) => !r)}
                className="h-10 px-6 rounded-xl bg-[#1A73E8] hover:bg-[#1765CC] text-white text-[13.5px] font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                {swRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {swRunning ? 'Zastavit' : 'Start'}
              </button>
              {swRunning && (
                <button
                  type="button"
                  onClick={() => setSwLaps((prev) => [swElapsed, ...prev].slice(0, 12))}
                  className="h-10 px-4 rounded-xl border border-[#DADCE0] dark:border-[#3C4043] text-[13px] inline-flex items-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Flag className="w-4 h-4" />
                  Mezičas
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSwRunning(false);
                  setSwElapsed(0);
                  setSwLaps([]);
                }}
                className="h-10 px-4 rounded-xl border border-[#DADCE0] dark:border-[#3C4043] text-[13px] inline-flex items-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Vynulovat
              </button>
            </div>

            {swLaps.length > 0 && (
              <div className="max-w-sm mx-auto divide-y divide-[#E8EAED] dark:divide-[#2E3137] text-[13px] font-mono-tabular">
                {swLaps.map((ms, idx) => (
                  <div key={`${ms}-${idx}`} className="py-2 flex justify-between">
                    <span className="text-[#5F6368] dark:text-[#9AA0A6]">Kolo #{swLaps.length - idx}</span>
                    <span className="font-semibold">{formatStopwatchMs(ms)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
