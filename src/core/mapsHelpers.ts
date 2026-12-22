export type MapsTravelMode = 'DRIVING' | 'WALKING' | 'BICYCLING';

export interface SavedMapPlace {
  placeId: string;
  label: string;
  savedAt: number;
}

export const SAVED_PLACES_STORAGE_KEY = 'raven_saved_places_v1';

export const CZECH_DEFAULT_CENTER = { lat: 50.0755, lng: 14.4378 };

export function formatDistanceCs(meters: number): string {
  if (!Number.isFinite(meters) || meters <= 0) return '0 m';
  if (meters < 1000) return `${Math.round(meters)} m`;
  const km = meters / 1000;
  return `${km >= 100 ? Math.round(km) : km.toFixed(1).replace('.', ',')} km`;
}

export function formatDurationCs(millis: number): string {
  if (!Number.isFinite(millis) || millis <= 0) return '0 min';
  const totalMinutes = Math.max(1, Math.round(millis / 60000));
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (mins === 0) return `${hours} h`;
  return `${hours} h ${mins} min`;
}

export function normalizeSavedPlaces(raw: unknown): SavedMapPlace[] {
  if (!Array.isArray(raw)) return [];
  const out: SavedMapPlace[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<SavedMapPlace>;
    if (typeof obj.placeId !== 'string' || !obj.placeId.trim()) continue;
    const placeId = obj.placeId.trim();
    if (seen.has(placeId)) continue;
    seen.add(placeId);
    out.push({
      placeId,
      label: typeof obj.label === 'string' && obj.label.trim() ? obj.label.trim().slice(0, 80) : 'Uložené místo',
      savedAt: typeof obj.savedAt === 'number' && Number.isFinite(obj.savedAt) ? obj.savedAt : Date.now(),
    });
  }
  return out.sort((a, b) => b.savedAt - a.savedAt).slice(0, 40);
}

export function loadSavedPlaces(): SavedMapPlace[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SAVED_PLACES_STORAGE_KEY);
    if (!raw) return [];
    return normalizeSavedPlaces(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveSavedPlaces(places: SavedMapPlace[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(SAVED_PLACES_STORAGE_KEY, JSON.stringify(normalizeSavedPlaces(places)));
  } catch {
    // ignore quota errors
  }
}

export function isQuotaExceededError(err: unknown): boolean {
  if (!err) return false;
  const text = err instanceof Error ? err.message : String(err);
  return (
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('OverQuotaMapError') ||
    text.includes('QuotaExceededError') ||
    text.includes('429')
  );
}
