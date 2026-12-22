export type FocusPhase = 'work' | 'shortBreak' | 'longBreak';

export interface FocusConfig {
  workMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  cyclesBeforeLongBreak: number;
  autoStartNext: boolean;
}

export interface FocusDayStats {
  dateKey: string; // YYYY-MM-DD
  completedSessions: number;
  focusedMinutes: number;
}

export const FOCUS_CONFIG_KEY = 'raven_focus_config_v1';
export const FOCUS_STATS_KEY = 'raven_focus_stats_v1';

export const DEFAULT_FOCUS_CONFIG: FocusConfig = {
  workMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  cyclesBeforeLongBreak: 4,
  autoStartNext: false,
};

export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function clampMinutes(value: number, fallback: number, min = 1, max = 120): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function normalizeFocusConfig(raw: unknown): FocusConfig {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_FOCUS_CONFIG };
  const obj = raw as Partial<FocusConfig>;
  return {
    workMinutes: clampMinutes(Number(obj.workMinutes), DEFAULT_FOCUS_CONFIG.workMinutes, 1, 120),
    shortBreakMinutes: clampMinutes(Number(obj.shortBreakMinutes), DEFAULT_FOCUS_CONFIG.shortBreakMinutes, 1, 45),
    longBreakMinutes: clampMinutes(Number(obj.longBreakMinutes), DEFAULT_FOCUS_CONFIG.longBreakMinutes, 1, 60),
    cyclesBeforeLongBreak: clampMinutes(
      Number(obj.cyclesBeforeLongBreak),
      DEFAULT_FOCUS_CONFIG.cyclesBeforeLongBreak,
      2,
      8
    ),
    autoStartNext: obj.autoStartNext === true,
  };
}

export function getPhaseDurationSeconds(phase: FocusPhase, config: FocusConfig): number {
  if (phase === 'shortBreak') return config.shortBreakMinutes * 60;
  if (phase === 'longBreak') return config.longBreakMinutes * 60;
  return config.workMinutes * 60;
}

export function getNextFocusPhase(
  current: FocusPhase,
  completedWorkCount: number,
  cyclesBeforeLongBreak: number
): FocusPhase {
  if (current === 'work') {
    const target = Math.max(2, cyclesBeforeLongBreak);
    return completedWorkCount > 0 && completedWorkCount % target === 0 ? 'longBreak' : 'shortBreak';
  }
  return 'work';
}

export function formatTimerSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatStopwatchMs(ms: number): string {
  const safe = Math.max(0, Math.floor(ms));
  const totalSec = Math.floor(safe / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const centis = Math.floor((safe % 1000) / 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

export function loadFocusStats(todayKey = getTodayDateKey()): FocusDayStats {
  const empty: FocusDayStats = { dateKey: todayKey, completedSessions: 0, focusedMinutes: 0 };
  if (typeof localStorage === 'undefined') return empty;
  try {
    const raw = localStorage.getItem(FOCUS_STATS_KEY);
    if (!raw) return empty;
    const obj = JSON.parse(raw) as Partial<FocusDayStats>;
    if (obj.dateKey !== todayKey) return empty;
    return {
      dateKey: todayKey,
      completedSessions:
        typeof obj.completedSessions === 'number' && Number.isFinite(obj.completedSessions) && obj.completedSessions >= 0
          ? Math.floor(obj.completedSessions)
          : 0,
      focusedMinutes:
        typeof obj.focusedMinutes === 'number' && Number.isFinite(obj.focusedMinutes) && obj.focusedMinutes >= 0
          ? Math.floor(obj.focusedMinutes)
          : 0,
    };
  } catch {
    return empty;
  }
}

export function saveFocusStats(stats: FocusDayStats): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(FOCUS_STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore quota errors
  }
}
