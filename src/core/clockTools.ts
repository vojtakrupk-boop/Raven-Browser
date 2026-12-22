export interface WorldCity {
  id: string;
  city: string;
  country: string;
  timeZone: string;
}

export const DEFAULT_WORLD_CITIES: WorldCity[] = [
  { id: 'prague', city: 'Praha', country: 'Česko', timeZone: 'Europe/Prague' },
  { id: 'london', city: 'Londýn', country: 'Velká Británie', timeZone: 'Europe/London' },
  { id: 'nyc', city: 'New York', country: 'USA', timeZone: 'America/New_York' },
  { id: 'sf', city: 'San Francisco', country: 'USA', timeZone: 'America/Los_Angeles' },
  { id: 'tokyo', city: 'Tokio', country: 'Japonsko', timeZone: 'Asia/Tokyo' },
  { id: 'sydney', city: 'Sydney', country: 'Austrálie', timeZone: 'Australia/Sydney' },
];

export function formatCityTime(date: Date, timeZone: string): { time: string; dateLabel: string; offsetLabel: string } {
  const time = new Intl.DateTimeFormat('cs-CZ', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);

  const dateLabel = new Intl.DateTimeFormat('cs-CZ', {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date);

  const tzPart = new Intl.DateTimeFormat('en-US', {
    timeZone,
    timeZoneName: 'shortOffset',
  })
    .formatToParts(date)
    .find((p) => p.type === 'timeZoneName')?.value;

  return { time, dateLabel, offsetLabel: tzPart || timeZone };
}

export function getIsoWeekNumber(date: Date): number {
  const temp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  return Math.ceil(((temp.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
}

export function formatCountdownHms(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = clamped % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
