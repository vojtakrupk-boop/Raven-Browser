export interface QuickSnippet {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

export const SNIPPETS_STORAGE_KEY = 'raven_snippets_v1';

export function getDefaultSnippets(): QuickSnippet[] {
  const now = Date.now();
  return [
    {
      id: 'snp_sign',
      title: 'Podpis e-mailu',
      content: 'S pozdravem,\nVojta',
      updatedAt: now - 2000,
    },
    {
      id: 'snp_reply',
      title: 'Rychlá odpověď',
      content: 'Děkuji za zprávu, ozvu se vám co nejdříve.',
      updatedAt: now - 1000,
    },
  ];
}

export function createSnippet(title: string, content: string, now = Date.now()): QuickSnippet {
  return {
    id: `snp_${now}_${Math.random().toString(36).slice(2, 6)}`,
    title: title.trim().slice(0, 48) || content.trim().slice(0, 28) || 'Úryvek',
    content: content.trim().slice(0, 4000),
    updatedAt: now,
  };
}

export function normalizeSnippets(raw: unknown): QuickSnippet[] {
  if (!Array.isArray(raw)) return [];
  const out: QuickSnippet[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<QuickSnippet>;
    if (typeof obj.id !== 'string' || !obj.id.trim()) continue;
    if (typeof obj.content !== 'string' || !obj.content.trim()) continue;
    out.push({
      id: obj.id,
      title: typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim().slice(0, 48) : 'Úryvek',
      content: obj.content.trim().slice(0, 4000),
      updatedAt: typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt) ? obj.updatedAt : Date.now(),
    });
  }
  return out.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 40);
}

export function filterSnippets(snippets: QuickSnippet[], query: string): QuickSnippet[] {
  const q = query.trim().toLowerCase();
  if (!q) return snippets;
  return snippets.filter(
    (s) => s.title.toLowerCase().includes(q) || s.content.toLowerCase().includes(q)
  );
}

export function loadSnippets(): QuickSnippet[] {
  if (typeof localStorage === 'undefined') return getDefaultSnippets();
  try {
    const raw = localStorage.getItem(SNIPPETS_STORAGE_KEY);
    if (!raw) return getDefaultSnippets();
    return normalizeSnippets(JSON.parse(raw));
  } catch {
    return getDefaultSnippets();
  }
}

export function saveSnippets(snippets: QuickSnippet[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(SNIPPETS_STORAGE_KEY, JSON.stringify(snippets.slice(0, 40)));
  } catch {
    // ignore quota errors
  }
}
