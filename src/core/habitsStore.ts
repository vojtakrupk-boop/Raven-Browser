export interface HabitItem {
  id: string;
  label: string;
  color: string;
  /** Sorted unique ISO local dates 'YYYY-MM-DD' when completed */
  completedDates: string[];
  createdAt: number;
}

export const HABITS_STORAGE_KEY = 'raven_habits_v1';

const HABIT_COLORS = ['#0EA5E9', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6', '#EF4444'];

export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y || 2026, (m || 1) - 1, (d || 1) + deltaDays);
  return toLocalDateKey(dt);
}

export function calculateHabitStreak(completedDates: string[], todayKey: string = toLocalDateKey()): number {
  const set = new Set(completedDates);
  let cursor = set.has(todayKey) ? todayKey : shiftDateKey(todayKey, -1);
  let streak = 0;
  while (set.has(cursor)) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
    if (streak > 3650) break;
  }
  return streak;
}

export function getLast7DateKeys(todayKey: string = toLocalDateKey()): string[] {
  const keys: string[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    keys.push(shiftDateKey(todayKey, -i));
  }
  return keys;
}

export function createHabit(label: string, colorIndex = 0, now = Date.now()): HabitItem {
  const clean = label.trim().slice(0, 48);
  const color = HABIT_COLORS[Math.abs(colorIndex) % HABIT_COLORS.length];
  return {
    id: `hab_${now}_${Math.random().toString(36).slice(2, 6)}`,
    label: clean || 'Nový návyk',
    color,
    completedDates: [],
    createdAt: now,
  };
}

export function toggleHabitDate(habits: HabitItem[], id: string, dateKey: string): HabitItem[] {
  return habits.map((habit) => {
    if (habit.id !== id) return habit;
    const exists = habit.completedDates.includes(dateKey);
    const nextDates = exists
      ? habit.completedDates.filter((d) => d !== dateKey)
      : [...habit.completedDates, dateKey].sort().slice(-365);
    return { ...habit, completedDates: nextDates };
  });
}

export function getDefaultHabits(): HabitItem[] {
  const now = Date.now();
  return [
    { id: 'hab_water', label: 'Vypít 2 l vody', color: '#0EA5E9', completedDates: [], createdAt: now - 3000 },
    { id: 'hab_move', label: '20 min pohybu', color: '#10B981', completedDates: [], createdAt: now - 2000 },
    { id: 'hab_read', label: 'Čtení nebo studium', color: '#F59E0B', completedDates: [], createdAt: now - 1000 },
  ];
}

export function normalizeHabits(raw: unknown): HabitItem[] {
  if (!Array.isArray(raw)) return [];
  const out: HabitItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<HabitItem>;
    if (typeof obj.id !== 'string' || !obj.id.trim()) continue;
    if (typeof obj.label !== 'string' || !obj.label.trim()) continue;
    const dates = Array.isArray(obj.completedDates)
      ? Array.from(
          new Set(obj.completedDates.filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)))
        ).sort()
      : [];
    out.push({
      id: obj.id,
      label: obj.label.trim().slice(0, 48),
      color: typeof obj.color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(obj.color) ? obj.color : HABIT_COLORS[0],
      completedDates: dates.slice(-365),
      createdAt: typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt) ? obj.createdAt : Date.now(),
    });
  }
  return out.slice(0, 20);
}

export function loadHabits(): HabitItem[] {
  if (typeof localStorage === 'undefined') return getDefaultHabits();
  try {
    const raw = localStorage.getItem(HABITS_STORAGE_KEY);
    if (!raw) return getDefaultHabits();
    const parsed = normalizeHabits(JSON.parse(raw));
    return parsed.length > 0 ? parsed : getDefaultHabits();
  } catch {
    return getDefaultHabits();
  }
}

export function saveHabits(habits: HabitItem[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(habits));
  } catch {
    // ignore quota errors
  }
}
