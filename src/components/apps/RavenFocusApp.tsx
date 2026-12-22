import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CloudRain,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Trees,
  Volume2,
  VolumeX,
  Waves,
  Wind,
} from 'lucide-react';
import {
  DEFAULT_FOCUS_CONFIG,
  FOCUS_CONFIG_KEY,
  formatTimerSeconds,
  getNextFocusPhase,
  getPhaseDurationSeconds,
  getTodayDateKey,
  loadFocusStats,
  normalizeFocusConfig,
  saveFocusStats,
  type FocusConfig,
  type FocusDayStats,
  type FocusPhase,
} from '../../core/focusHelpers';
import { pushToast } from '../../core/toastBus';

type SoundId = 'rain' | 'brown' | 'pink' | 'wind' | 'tone';

interface SoundDef {
  id: SoundId;
  label: string;
  desc: string;
  icon: typeof CloudRain;
}

const SOUND_DEFS: SoundDef[] = [
  { id: 'rain', label: 'Déšť', desc: 'Jemný filtrovaný déšť na okně', icon: CloudRain },
  { id: 'brown', label: 'Hnědý šum', desc: 'Hluboké soustředění bez rušení', icon: Waves },
  { id: 'pink', label: 'Růžový šum', desc: 'Vyvážené pozadí pro čtení', icon: Sparkles },
  { id: 'wind', label: 'Horský vítr', desc: 'Plynulé jemné vlnění', icon: Wind },
  { id: 'tone', label: 'Lesní harmonie', desc: 'Klidný nízký ambientní akord', icon: Trees },
];

const PHASE_LABELS: Record<FocusPhase, string> = {
  work: 'Soustředění',
  shortBreak: 'Krátká pauza',
  longBreak: 'Dlouhá pauza',
};

function createNoiseBuffer(ctx: AudioContext, type: 'white' | 'pink' | 'brown'): AudioBuffer {
  const bufferSize = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  if (type === 'white') {
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
  } else if (type === 'pink') {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.06;
      b6 = w * 0.115926;
    }
  } else {
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      data[i] = last * 1.8;
    }
  }
  return buffer;
}

export function RavenFocusApp() {
  const [config, setConfig] = useState<FocusConfig>(() => {
    try {
      const raw = localStorage.getItem(FOCUS_CONFIG_KEY);
      return raw ? normalizeFocusConfig(JSON.parse(raw)) : { ...DEFAULT_FOCUS_CONFIG };
    } catch {
      return { ...DEFAULT_FOCUS_CONFIG };
    }
  });

  const [stats, setStats] = useState<FocusDayStats>(() => loadFocusStats());
  const [phase, setPhase] = useState<FocusPhase>('work');
  const [secondsLeft, setSecondsLeft] = useState(() => getPhaseDurationSeconds('work', config));
  const [running, setRunning] = useState(false);

  // Ambient mixer state (0..100)
  const [volumes, setVolumes] = useState<Record<SoundId, number>>({
    rain: 0,
    brown: 0,
    pink: 0,
    wind: 0,
    tone: 0,
  });
  const [muted, setMuted] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodesRef = useRef<Partial<Record<SoundId, GainNode>>>({});

  useEffect(() => {
    try {
      localStorage.setItem(FOCUS_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // ignore
    }
  }, [config]);

  useEffect(() => {
    saveFocusStats(stats);
  }, [stats]);

  // Countdown tick
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          // Phase finished
          let nextCompleted = stats.completedSessions;
          if (phase === 'work') {
            nextCompleted += 1;
            const today = getTodayDateKey();
            setStats((s) => ({
              dateKey: today,
              completedSessions: s.dateKey === today ? s.completedSessions + 1 : 1,
              focusedMinutes:
                s.dateKey === today ? s.focusedMinutes + config.workMinutes : config.workMinutes,
            }));
            pushToast({
              title: 'Blok soustředění dokončen!',
              description: `Dnes hotovo: ${nextCompleted} cyklů`,
              kind: 'success',
              durationMs: 4200,
            });
          } else {
            pushToast({
              title: 'Pauza skončila',
              description: 'Můžete se vrátit ke klidné práci.',
              kind: 'info',
              durationMs: 3600,
            });
          }
          const nextPhase = getNextFocusPhase(phase, nextCompleted, config.cyclesBeforeLongBreak);
          setPhase(nextPhase);
          if (!config.autoStartNext) setRunning(false);
          return getPhaseDurationSeconds(nextPhase, config);
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, phase, config, stats.completedSessions]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  const ensureAudioGraph = () => {
    if (audioCtxRef.current) {
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      return audioCtxRef.current;
    }
    const AudioCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    const ctx = new AudioCtor();
    audioCtxRef.current = ctx;

    const addNoise = (id: SoundId, type: 'white' | 'pink' | 'brown', freq: number, q: number, scale: number) => {
      const src = ctx.createBufferSource();
      src.buffer = createNoiseBuffer(ctx, type);
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = id === 'wind' ? 'bandpass' : 'lowpass';
      filter.frequency.value = freq;
      filter.Q.value = q;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
      gainNodesRef.current[id] = gain;
      gain.gain.value = muted ? 0 : (volumes[id] / 100) * scale;
    };

    addNoise('rain', 'white', 1100, 0.7, 0.14);
    addNoise('brown', 'brown', 280, 0.6, 0.25);
    addNoise('pink', 'pink', 900, 0.6, 0.2);
    addNoise('wind', 'pink', 380, 2.2, 0.22);

    // Gentle chord pad for 'tone'
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.value = 174; // calm F3
    osc2.frequency.value = 261.63; // C4
    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.value = 420;
    const toneGain = ctx.createGain();
    toneGain.gain.value = 0;
    osc1.connect(toneFilter);
    osc2.connect(toneFilter);
    toneFilter.connect(toneGain).connect(ctx.destination);
    osc1.start();
    osc2.start();
    gainNodesRef.current.tone = toneGain;

    return ctx;
  };

  const applyVolume = (id: SoundId, vol: number, isMuted: boolean) => {
    const scales: Record<SoundId, number> = {
      rain: 0.14,
      brown: 0.25,
      pink: 0.2,
      wind: 0.22,
      tone: 0.045,
    };
    const node = gainNodesRef.current[id];
    if (!node || !audioCtxRef.current) return;
    node.gain.setTargetAtTime(isMuted ? 0 : (vol / 100) * scales[id], audioCtxRef.current.currentTime, 0.08);
  };

  const handleSetVolume = (id: SoundId, val: number) => {
    setVolumes((prev) => ({ ...prev, [id]: val }));
    if (val > 0) {
      ensureAudioGraph();
      if (muted) setMuted(false);
      applyVolume(id, val, false);
    } else {
      applyVolume(id, 0, muted);
    }
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    (Object.keys(volumes) as SoundId[]).forEach((id) => applyVolume(id, volumes[id], next));
  };

  const totalPhaseSeconds = getPhaseDurationSeconds(phase, config);
  const progress = Math.max(0, Math.min(1, 1 - secondsLeft / Math.max(1, totalPhaseSeconds)));
  const ringCircumference = 2 * Math.PI * 108;

  const activeSoundsCount = useMemo(
    () => (muted ? 0 : Object.values(volumes).filter((v) => v > 0).length),
    [volumes, muted]
  );

  const switchPhase = (next: FocusPhase) => {
    setRunning(false);
    setPhase(next);
    setSecondsLeft(getPhaseDurationSeconds(next, config));
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#F8F9FA] dark:bg-[#202124] text-[#202124] dark:text-[#E8EAED] px-4 sm:px-8 py-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.02em]">Raven Soustředění &amp; Zvuky</h1>
            <p className="mt-1 text-sm text-[#5F6368] dark:text-[#9AA0A6]">
              Nastavitelný časovač hluboké práce a offline mixér uklidňujících zvuků přímo v prohlížeči.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono-tabular">
            <div className="px-3 py-2 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
              Dnes cyklů: <strong className="text-[#1A73E8] dark:text-[#8AB4F8]">{stats.completedSessions}</strong>
            </div>
            <div className="px-3 py-2 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
              Soustředěno: <strong className="text-emerald-600 dark:text-emerald-400">{stats.focusedMinutes} min</strong>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Timer card */}
          <section className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] flex flex-col items-center">
            <div className="inline-flex p-1 rounded-full bg-[#F1F3F4] dark:bg-[#202124] mb-6">
              {(['work', 'shortBreak', 'longBreak'] as FocusPhase[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => switchPhase(p)}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                    phase === p
                      ? 'bg-[#1A73E8] text-white'
                      : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-[#E8EAED]'
                  }`}
                >
                  {PHASE_LABELS[p]}
                </button>
              ))}
            </div>

            <div className="relative w-60 h-60 flex items-center justify-center">
              <svg className="w-60 h-60 -rotate-90" viewBox="0 0 240 240" aria-hidden="true">
                <circle
                  cx="120"
                  cy="120"
                  r="108"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="10"
                  className="text-[#E8EAED] dark:text-[#3C4043]"
                />
                <circle
                  cx="120"
                  cy="120"
                  r="108"
                  fill="none"
                  stroke={phase === 'work' ? '#1A73E8' : phase === 'shortBreak' ? '#10B981' : '#8B5CF6'}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringCircumference * (1 - progress)}
                  className="transition-[stroke-dashoffset] duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-5xl font-semibold tracking-tight font-mono-tabular">
                  {formatTimerSeconds(secondsLeft)}
                </span>
                <span className="mt-1 text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  {PHASE_LABELS[phase]}
                </span>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(getPhaseDurationSeconds(phase, config));
                }}
                aria-label="Resetovat časovač"
                className="w-11 h-11 rounded-full border border-[#DADCE0] dark:border-[#3C4043] inline-flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="h-12 px-7 rounded-full bg-[#1A73E8] hover:bg-[#1765CC] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {running ? 'Pozastavit' : 'Spustit'}
              </button>
              <button
                type="button"
                onClick={() =>
                  switchPhase(getNextFocusPhase(phase, stats.completedSessions, config.cyclesBeforeLongBreak))
                }
                aria-label="Přeskočit fázi"
                className="w-11 h-11 rounded-full border border-[#DADCE0] dark:border-[#3C4043] inline-flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-6 pt-5 border-t border-[#E8EAED] dark:border-[#3C4043] w-full grid grid-cols-3 gap-3 text-xs">
              {(
                [
                  { key: 'workMinutes', label: 'Práce (min)', min: 1, max: 120 },
                  { key: 'shortBreakMinutes', label: 'Krátká (min)', min: 1, max: 45 },
                  { key: 'longBreakMinutes', label: 'Dlouhá (min)', min: 1, max: 60 },
                ] as const
              ).map((item) => (
                <label key={item.key} className="space-y-1 block">
                  <span className="text-[#5F6368] dark:text-[#9AA0A6]">{item.label}</span>
                  <input
                    type="number"
                    min={item.min}
                    max={item.max}
                    value={config[item.key]}
                    onChange={(e) => {
                      const next = normalizeFocusConfig({ ...config, [item.key]: Number(e.target.value) });
                      setConfig(next);
                      if (!running) setSecondsLeft(getPhaseDurationSeconds(phase, next));
                    }}
                    className="w-full h-9 px-3 rounded-lg bg-[#F8F9FA] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] font-mono-tabular"
                  />
                </label>
              ))}
            </div>
          </section>

          {/* Ambient mixer */}
          <section className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-sm font-semibold">Ambientní zvuky (offline)</h2>
                <p className="text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                  {activeSoundsCount > 0
                    ? `Hraje ${activeSoundsCount} ${activeSoundsCount === 1 ? 'stopa' : 'stopy'}`
                    : 'Posuňte libovolný posuvník pro spuštění'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted ? 'Zapnout zvuk' : 'Ztlumit vše'}
                className="h-9 px-3 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] text-xs inline-flex items-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                {muted ? 'Ztlumeno' : 'Ztlumit'}
              </button>
            </div>

            <div className="space-y-4 flex-1">
              {SOUND_DEFS.map((sound) => {
                const Icon = sound.icon;
                const val = volumes[sound.id];
                return (
                  <div key={sound.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-lg inline-flex items-center justify-center shrink-0 ${
                            val > 0 && !muted
                              ? 'bg-[#1A73E8]/15 text-[#1A73E8] dark:text-[#8AB4F8]'
                              : 'bg-[#F1F3F4] dark:bg-[#202124] text-[#5F6368] dark:text-[#9AA0A6]'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium truncate">{sound.label}</div>
                          <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] truncate">
                            {sound.desc}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11.5px] font-mono-tabular text-[#5F6368] dark:text-[#9AA0A6] w-9 text-right">
                        {val}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={val}
                      aria-label={`Hlasitost: ${sound.label}`}
                      onChange={(e) => handleSetVolume(sound.id, Number(e.target.value))}
                      className="w-full accent-[#1A73E8] cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>

            <div className="mt-5 pt-4 border-t border-[#E8EAED] dark:border-[#3C4043] flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  handleSetVolume('rain', 55);
                  handleSetVolume('brown', 20);
                  handleSetVolume('pink', 0);
                  handleSetVolume('wind', 0);
                  handleSetVolume('tone', 15);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#F1F3F4] dark:bg-[#202124] hover:bg-[#E8F0FE] dark:hover:bg-[#303134] text-[11.5px] font-medium cursor-pointer"
              >
                Mix: Deštivé odpoledne
              </button>
              <button
                type="button"
                onClick={() => {
                  handleSetVolume('rain', 0);
                  handleSetVolume('brown', 65);
                  handleSetVolume('pink', 0);
                  handleSetVolume('wind', 20);
                  handleSetVolume('tone', 0);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#F1F3F4] dark:bg-[#202124] hover:bg-[#E8F0FE] dark:hover:bg-[#303134] text-[11.5px] font-medium cursor-pointer"
              >
                Mix: Hluboký fokus
              </button>
              <button
                type="button"
                onClick={() => {
                  (Object.keys(volumes) as SoundId[]).forEach((id) => handleSetVolume(id, 0));
                }}
                className="px-3 py-1.5 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] text-[11.5px] cursor-pointer"
              >
                Vypnout vše
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
