export type NoteTone = 'default' | 'amber' | 'sky' | 'emerald';
export type NoteFontSize = 'sm' | 'md';

export interface PomodoroWidgetConfig {
  label: string;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  autoStart: boolean;
  soundEnabled: boolean;
  sessionGoal: number;
}

export interface ClockWidgetConfig {
  use24h: boolean;
  showSeconds: boolean;
  zones: Array<{ city: string; tz: string }>;
}

export interface TodoWidgetConfig {
  titleLabel: string;
  hideCompleted: boolean;
}

export interface NotesWidgetConfig {
  tone: NoteTone;
  fontSize: NoteFontSize;
}

export interface NewsWidgetConfig {
  category: string; // 'default' uses global/top or specific category
  count: number;
}

export interface WeatherWidgetConfig {
  unit: 'C' | 'F';
}

export interface TranslateWidgetConfig {
  sourceLang: string;
  targetLang: string;
}

export interface ConverterWidgetConfig {
  preset: 'currency' | 'length' | 'temp';
}

export interface FxWidgetConfig {
  baseCode: string;
}

export interface CountdownWidgetConfig {
  title: string;
  targetDate: string; // YYYY-MM-DD
}

export interface WidgetConfigs {
  pomodoro: PomodoroWidgetConfig;
  clock: ClockWidgetConfig;
  todo: TodoWidgetConfig;
  notes: NotesWidgetConfig;
  news: NewsWidgetConfig;
  weather: WeatherWidgetConfig;
  translate: TranslateWidgetConfig;
  converter: ConverterWidgetConfig;
  fx: FxWidgetConfig;
  countdown: CountdownWidgetConfig;
}

export const WORLD_CLOCK_PRESETS: Array<{ city: string; tz: string }> = [
  { city: 'Praha', tz: 'Europe/Prague' },
  { city: 'Londýn', tz: 'Europe/London' },
  { city: 'New York', tz: 'America/New_York' },
  { city: 'Tokio', tz: 'Asia/Tokyo' },
  { city: 'Los Angeles', tz: 'America/Los_Angeles' },
  { city: 'Berlín', tz: 'Europe/Berlin' },
  { city: 'Sydney', tz: 'Australia/Sydney' },
];

export const DEFAULT_WIDGET_CONFIGS: WidgetConfigs = {
  pomodoro: {
    label: 'Soustředění',
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    autoStart: false,
    soundEnabled: true,
    sessionGoal: 4,
  },
  clock: {
    use24h: true,
    showSeconds: false,
    zones: [
      { city: 'Praha', tz: 'Europe/Prague' },
      { city: 'Londýn', tz: 'Europe/London' },
      { city: 'New York', tz: 'America/New_York' },
    ],
  },
  todo: {
    titleLabel: 'Rychlé úkoly',
    hideCompleted: false,
  },
  notes: {
    tone: 'default',
    fontSize: 'sm',
  },
  news: {
    category: 'default',
    count: 3,
  },
  weather: {
    unit: 'C',
  },
  translate: {
    sourceLang: 'auto',
    targetLang: 'cs',
  },
  converter: {
    preset: 'currency',
  },
  fx: {
    baseCode: 'EUR',
  },
  countdown: {
    title: 'Štědrý den',
    targetDate: `${new Date().getFullYear()}-12-24`,
  },
};

function clampInt(val: unknown, fallback: number, min: number, max: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function normalizePomodoroConfig(raw?: Partial<PomodoroWidgetConfig>): PomodoroWidgetConfig {
  const d = DEFAULT_WIDGET_CONFIGS.pomodoro;
  return {
    label: typeof raw?.label === 'string' && raw.label.trim() ? raw.label.trim().slice(0, 28) : d.label,
    focusMinutes: clampInt(raw?.focusMinutes, d.focusMinutes, 1, 120),
    shortBreakMinutes: clampInt(raw?.shortBreakMinutes, d.shortBreakMinutes, 1, 30),
    longBreakMinutes: clampInt(raw?.longBreakMinutes, d.longBreakMinutes, 5, 60),
    autoStart: typeof raw?.autoStart === 'boolean' ? raw.autoStart : d.autoStart,
    soundEnabled: typeof raw?.soundEnabled === 'boolean' ? raw.soundEnabled : d.soundEnabled,
    sessionGoal: clampInt(raw?.sessionGoal, d.sessionGoal, 1, 12),
  };
}

export function normalizeClockConfig(raw?: Partial<ClockWidgetConfig>): ClockWidgetConfig {
  const d = DEFAULT_WIDGET_CONFIGS.clock;
  const zones = Array.isArray(raw?.zones)
    ? raw.zones
        .filter((z): z is { city: string; tz: string } => Boolean(z && typeof z.city === 'string' && typeof z.tz === 'string'))
        .slice(0, 4)
    : d.zones;
  return {
    use24h: typeof raw?.use24h === 'boolean' ? raw.use24h : d.use24h,
    showSeconds: typeof raw?.showSeconds === 'boolean' ? raw.showSeconds : d.showSeconds,
    zones: zones.length > 0 ? zones : d.zones,
  };
}

export function normalizeTodoConfig(raw?: Partial<TodoWidgetConfig>): TodoWidgetConfig {
  const d = DEFAULT_WIDGET_CONFIGS.todo;
  return {
    titleLabel:
      typeof raw?.titleLabel === 'string' && raw.titleLabel.trim()
        ? raw.titleLabel.trim().slice(0, 28)
        : d.titleLabel,
    hideCompleted: typeof raw?.hideCompleted === 'boolean' ? raw.hideCompleted : d.hideCompleted,
  };
}

export function normalizeNotesConfig(raw?: Partial<NotesWidgetConfig>): NotesWidgetConfig {
  const d = DEFAULT_WIDGET_CONFIGS.notes;
  const validTones: NoteTone[] = ['default', 'amber', 'sky', 'emerald'];
  const validSizes: NoteFontSize[] = ['sm', 'md'];
  return {
    tone: raw?.tone && validTones.includes(raw.tone) ? raw.tone : d.tone,
    fontSize: raw?.fontSize && validSizes.includes(raw.fontSize) ? raw.fontSize : d.fontSize,
  };
}

export function normalizeNewsConfig(raw?: Partial<NewsWidgetConfig>): NewsWidgetConfig {
  const d = DEFAULT_WIDGET_CONFIGS.news;
  return {
    category: typeof raw?.category === 'string' && raw.category.trim() ? raw.category.trim() : d.category,
    count: clampInt(raw?.count, d.count, 2, 5),
  };
}

export function normalizeWeatherConfig(raw?: Partial<WeatherWidgetConfig>): WeatherWidgetConfig {
  return {
    unit: raw?.unit === 'F' ? 'F' : 'C',
  };
}

export function normalizeTranslateConfig(raw?: Partial<TranslateWidgetConfig>): TranslateWidgetConfig {
  const d = DEFAULT_WIDGET_CONFIGS.translate;
  return {
    sourceLang: typeof raw?.sourceLang === 'string' && raw.sourceLang.trim() ? raw.sourceLang.trim() : d.sourceLang,
    targetLang: typeof raw?.targetLang === 'string' && raw.targetLang.trim() ? raw.targetLang.trim() : d.targetLang,
  };
}

export function normalizeConverterConfig(raw?: Partial<ConverterWidgetConfig>): ConverterWidgetConfig {
  const valid: Array<'currency' | 'length' | 'temp'> = ['currency', 'length', 'temp'];
  return {
    preset: raw?.preset && valid.includes(raw.preset) ? raw.preset : 'currency',
  };
}

export function normalizeFxConfig(raw?: Partial<FxWidgetConfig>): FxWidgetConfig {
  const allowed = ['EUR', 'USD', 'GBP', 'PLN', 'CHF'];
  const code = typeof raw?.baseCode === 'string' ? raw.baseCode.trim().toUpperCase() : 'EUR';
  return { baseCode: allowed.includes(code) ? code : 'EUR' };
}

export function normalizeCountdownConfig(raw?: Partial<CountdownWidgetConfig>): CountdownWidgetConfig {
  const d = DEFAULT_WIDGET_CONFIGS.countdown;
  const title = typeof raw?.title === 'string' && raw.title.trim() ? raw.title.trim().slice(0, 32) : d.title;
  const dateOk = typeof raw?.targetDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.targetDate);
  return {
    title,
    targetDate: dateOk ? raw.targetDate! : d.targetDate,
  };
}

export function normalizeWidgetConfigs(raw?: Partial<WidgetConfigs>): WidgetConfigs {
  return {
    pomodoro: normalizePomodoroConfig(raw?.pomodoro),
    clock: normalizeClockConfig(raw?.clock),
    todo: normalizeTodoConfig(raw?.todo),
    notes: normalizeNotesConfig(raw?.notes),
    news: normalizeNewsConfig(raw?.news),
    weather: normalizeWeatherConfig(raw?.weather),
    translate: normalizeTranslateConfig(raw?.translate),
    converter: normalizeConverterConfig(raw?.converter),
    fx: normalizeFxConfig(raw?.fx),
    countdown: normalizeCountdownConfig(raw?.countdown),
  };
}
