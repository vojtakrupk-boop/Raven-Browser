export interface SavedTabItem {
  title: string;
  url: string;
}

export interface TabSession {
  id: string;
  name: string;
  tabs: SavedTabItem[];
  createdAt: number;
}

export const TAB_SESSIONS_STORAGE_KEY = 'raven_tab_sessions_v1';

export function isSafeSessionUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('raven://')) return true;
  try {
    const u = new URL(trimmed);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function createTabSession(name: string, tabs: SavedTabItem[], now = Date.now()): TabSession {
  const safeTabs = tabs
    .filter((t) => t && typeof t.url === 'string' && isSafeSessionUrl(t.url))
    .map((t) => ({
      title: (typeof t.title === 'string' && t.title.trim()) || t.url,
      url: t.url.trim(),
    }))
    .slice(0, 30);

  return {
    id: `sess_${now}_${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim() || `Relace (${safeTabs.length})`,
    tabs: safeTabs,
    createdAt: now,
  };
}

export function normalizeTabSessions(raw: unknown): TabSession[] {
  if (!Array.isArray(raw)) return [];
  const out: TabSession[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<TabSession>;
    if (typeof obj.id !== 'string' || !obj.id.trim() || !Array.isArray(obj.tabs)) continue;
    const safeTabs = obj.tabs
      .filter((t): t is SavedTabItem => Boolean(t && typeof t.url === 'string' && isSafeSessionUrl(t.url)))
      .map((t) => ({
        title: (typeof t.title === 'string' && t.title.trim()) || t.url,
        url: t.url.trim(),
      }))
      .slice(0, 30);
    if (safeTabs.length === 0) continue;
    out.push({
      id: obj.id,
      name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : `Relace (${safeTabs.length})`,
      tabs: safeTabs,
      createdAt: typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt) ? obj.createdAt : Date.now(),
    });
  }
  return out.sort((a, b) => b.createdAt - a.createdAt).slice(0, 20);
}

export function loadTabSessions(): TabSession[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(TAB_SESSIONS_STORAGE_KEY);
    if (!raw) return [];
    return normalizeTabSessions(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveTabSessions(sessions: TabSession[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(TAB_SESSIONS_STORAGE_KEY, JSON.stringify(sessions.slice(0, 20)));
  } catch {
    // ignore quota errors
  }
}
