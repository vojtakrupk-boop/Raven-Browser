export type NoteColor = 'default' | 'blue' | 'emerald' | 'amber' | 'rose' | 'violet';

export interface RavenNote {
  id: string;
  title: string;
  content: string;
  color: NoteColor;
  tags: string[];
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface NoteTemplate {
  id: string;
  label: string;
  title: string;
  color: NoteColor;
  tags: string[];
  content: string;
}

const VALID_COLORS = new Set<NoteColor>(['default', 'blue', 'emerald', 'amber', 'rose', 'violet']);

export const NOTES_STORAGE_KEY = 'raven_notes_v1';

export const NOTE_TEMPLATES: NoteTemplate[] = [
  {
    id: 'todo',
    label: 'Denní úkoly',
    title: 'Denní plán',
    color: 'blue',
    tags: ['úkoly'],
    content: '- [ ] Nejdůležitější úkol dne\n- [ ] Vyřídit e-maily\n- [ ] Krátká procházka / pauza\n- [ ] Příprava na zítra',
  },
  {
    id: 'meeting',
    label: 'Zápis ze schůzky',
    title: 'Zápis ze schůzky',
    color: 'violet',
    tags: ['práce', 'schůzka'],
    content: 'Datum: \nÚčastníci: \n\nHlavní body:\n- \n\nDalší kroky:\n- [ ] ',
  },
  {
    id: 'shopping',
    label: 'Nákupní seznam',
    title: 'Nákupní seznam',
    color: 'emerald',
    tags: ['nákup'],
    content: '- [ ] Pečivo a máslo\n- [ ] Zelenina a ovoce\n- [ ] Káva\n- [ ] Mléčné výrobky',
  },
  {
    id: 'idea',
    label: 'Nápad / Projekt',
    title: 'Nový nápad',
    color: 'amber',
    tags: ['nápady'],
    content: 'Proč to dává smysl:\n\n\nPrvní malý krok:\n- [ ] ',
  },
];

export function createNoteId(now = Date.now()): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `note_${now}_${rand}`;
}

export function createNote(partial?: Partial<Pick<RavenNote, 'title' | 'content' | 'color' | 'tags' | 'pinned'>>): RavenNote {
  const now = Date.now();
  const color = partial?.color && VALID_COLORS.has(partial.color) ? partial.color : 'default';
  return {
    id: createNoteId(now),
    title: typeof partial?.title === 'string' ? partial.title : '',
    content: typeof partial?.content === 'string' ? partial.content : '',
    color,
    tags: Array.isArray(partial?.tags)
      ? Array.from(new Set(partial.tags.map((t) => t.trim().toLowerCase()).filter(Boolean))).slice(0, 6)
      : [],
    pinned: partial?.pinned === true,
    createdAt: now,
    updatedAt: now,
  };
}

export function getDefaultNotes(): RavenNote[] {
  const now = Date.now();
  return [
    {
      id: 'note_welcome',
      title: 'Vítejte v Raven Poznámkách',
      content:
        'Všechny poznámky se ukládají přímo ve vašem zařízení.\n\nCo můžete dělat:\n- [x] Připínat důležité poznámky nahoru\n- [x] Třídit je podle barev a štítků\n- [ ] Vyzkoušet šablonu Denní plán nebo export do Markdown (.md)',
      color: 'blue',
      tags: ['tipy'],
      pinned: true,
      createdAt: now - 60_000,
      updatedAt: now - 60_000,
    },
  ];
}

export function normalizeNotes(raw: unknown): RavenNote[] {
  if (!Array.isArray(raw)) return [];
  const out: RavenNote[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<RavenNote>;
    if (typeof obj.id !== 'string' || !obj.id.trim()) continue;
    const color = obj.color && VALID_COLORS.has(obj.color) ? obj.color : 'default';
    out.push({
      id: obj.id,
      title: typeof obj.title === 'string' ? obj.title : '',
      content: typeof obj.content === 'string' ? obj.content : '',
      color,
      tags: Array.isArray(obj.tags)
        ? Array.from(new Set(obj.tags.filter((t): t is string => typeof t === 'string').map((t) => t.trim().toLowerCase()).filter(Boolean))).slice(0, 6)
        : [],
      pinned: obj.pinned === true,
      createdAt: typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt) ? obj.createdAt : Date.now(),
      updatedAt: typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt) ? obj.updatedAt : Date.now(),
    });
  }
  return sortNotes(out);
}

export function sortNotes(notes: RavenNote[]): RavenNote[] {
  return [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt - a.updatedAt;
  });
}

export function filterNotes(
  notes: RavenNote[],
  query: string,
  activeTag: string | null = null
): RavenNote[] {
  const q = query.trim().toLowerCase();
  const tag = activeTag ? activeTag.trim().toLowerCase() : null;
  return sortNotes(
    notes.filter((note) => {
      if (tag && !note.tags.includes(tag)) return false;
      if (!q) return true;
      return (
        note.title.toLowerCase().includes(q) ||
        note.content.toLowerCase().includes(q) ||
        note.tags.some((t) => t.includes(q))
      );
    })
  );
}

export function collectAllNoteTags(notes: RavenNote[]): string[] {
  const set = new Set<string>();
  for (const n of notes) {
    for (const t of n.tags) {
      if (t) set.add(t);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'cs'));
}

export function noteToMarkdown(note: RavenNote): string {
  const title = note.title.trim() || 'Bez názvu';
  const lines: string[] = [`# ${title}`, ''];
  if (note.tags.length > 0) {
    lines.push(`Štítky: ${note.tags.map((t) => `#${t}`).join(' ')}`, '');
  }
  lines.push(note.content || '');
  return lines.join('\n').trimEnd() + '\n';
}

export function countNoteStats(text: string): { words: number; chars: number; checked: number; totalTasks: number } {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const chars = text.length;
  const taskMatches = text.match(/^\s*-\s+\[([ xX])\]/gm) || [];
  let checked = 0;
  for (const m of taskMatches) {
    if (m.includes('[x]') || m.includes('[X]')) checked++;
  }
  return { words, chars, checked, totalTasks: taskMatches.length };
}

export function loadNotes(): RavenNote[] {
  if (typeof localStorage === 'undefined') return getDefaultNotes();
  try {
    const raw = localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return getDefaultNotes();
    const parsed = normalizeNotes(JSON.parse(raw));
    return parsed;
  } catch {
    return getDefaultNotes();
  }
}

export function saveNotes(notes: RavenNote[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(sortNotes(notes)));
  } catch {
    // Ignore storage quota errors
  }
}
