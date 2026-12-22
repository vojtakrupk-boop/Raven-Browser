import { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  Copy,
  Download,
  Pin,
  PinOff,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  NOTE_TEMPLATES,
  collectAllNoteTags,
  countNoteStats,
  createNote,
  filterNotes,
  loadNotes,
  noteToMarkdown,
  saveNotes,
  type NoteColor,
  type RavenNote,
} from '../../core/notesStore';
import { pushToast, triggerAnimatedDownloadToast } from '../../core/toastBus';

interface RavenNotesAppProps {
  onRecordDownload?: (filename: string, sizeBytes: number, mimeType: string) => void;
}

const COLOR_STYLES: Record<NoteColor, { dot: string; cardBg: string; border: string; label: string }> = {
  default: {
    dot: 'bg-[#9AA0A6]',
    cardBg: 'bg-white dark:bg-[#292A2D]',
    border: 'border-[#DADCE0] dark:border-[#3C4043]',
    label: 'Výchozí',
  },
  blue: {
    dot: 'bg-[#1A73E8]',
    cardBg: 'bg-[#F0F6FF] dark:bg-[#1E293B]/60',
    border: 'border-[#BFD7FB] dark:border-[#33517A]',
    label: 'Modrá',
  },
  emerald: {
    dot: 'bg-[#10B981]',
    cardBg: 'bg-[#ECFDF5] dark:bg-[#132F25]/70',
    border: 'border-[#A7F3D0] dark:border-[#245C46]',
    label: 'Zelená',
  },
  amber: {
    dot: 'bg-[#F59E0B]',
    cardBg: 'bg-[#FFFBEB] dark:bg-[#332914]/70',
    border: 'border-[#FDE68A] dark:border-[#6A5120]',
    label: 'Jantarová',
  },
  rose: {
    dot: 'bg-[#F43F5E]',
    cardBg: 'bg-[#FFF1F2] dark:bg-[#351B22]/70',
    border: 'border-[#FECDD3] dark:border-[#6E2E3E]',
    label: 'Růžová',
  },
  violet: {
    dot: 'bg-[#8B5CF6]',
    cardBg: 'bg-[#F5F3FF] dark:bg-[#281E3B]/70',
    border: 'border-[#DDD6FE] dark:border-[#533D7A]',
    label: 'Fialová',
  },
};

export function RavenNotesApp({ onRecordDownload }: RavenNotesAppProps) {
  const [notes, setNotes] = useState<RavenNote[]>(() => loadNotes());
  const [activeId, setActiveId] = useState<string>(() => loadNotes()[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [newTagInput, setNewTagInput] = useState('');

  useEffect(() => {
    saveNotes(notes);
  }, [notes]);

  const allTags = useMemo(() => collectAllNoteTags(notes), [notes]);
  const visibleNotes = useMemo(
    () => filterNotes(notes, searchQuery, activeTag),
    [notes, searchQuery, activeTag]
  );

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeId) || visibleNotes[0] || null,
    [notes, activeId, visibleNotes]
  );

  const stats = useMemo(
    () => countNoteStats(activeNote?.content || ''),
    [activeNote?.content]
  );

  const handleCreate = (partial?: Partial<Pick<RavenNote, 'title' | 'content' | 'color' | 'tags'>>) => {
    const created = createNote(partial);
    setNotes((prev) => [created, ...prev]);
    setActiveId(created.id);
    setActiveTag(null);
    setSearchQuery('');
  };

  const handleUpdate = (id: string, patch: Partial<RavenNote>) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n))
    );
  };

  const handleDelete = (id: string) => {
    setNotes((prev) => {
      const next = prev.filter((n) => n.id !== id);
      if (activeId === id) {
        setActiveId(next[0]?.id || '');
      }
      return next;
    });
    pushToast({ title: 'Poznámka smazána', kind: 'info', durationMs: 2000 });
  };

  const handleAddTag = () => {
    if (!activeNote) return;
    const clean = newTagInput.trim().toLowerCase().replace(/^#+/, '');
    if (!clean || activeNote.tags.includes(clean)) {
      setNewTagInput('');
      return;
    }
    handleUpdate(activeNote.id, { tags: [...activeNote.tags, clean].slice(0, 6) });
    setNewTagInput('');
  };

  const handleExportMd = () => {
    if (!activeNote) return;
    const md = noteToMarkdown(activeNote);
    const safeName = (activeNote.title.trim() || 'poznamka')
      .toLowerCase()
      .replace(/[^a-z0-9áčďéěíňóřšťúůýž]+/gi, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'poznamka';
    const filename = `${safeName}.md`;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onRecordDownload?.(filename, blob.size, 'text/markdown');
    triggerAnimatedDownloadToast(filename, `${(blob.size / 1024).toFixed(1)} KB`);
  };

  const handleInsertTaskLine = () => {
    if (!activeNote) return;
    const prefix = activeNote.content && !activeNote.content.endsWith('\n') ? '\n' : '';
    handleUpdate(activeNote.id, { content: `${activeNote.content}${prefix}- [ ] ` });
  };

  return (
    <div className="flex-1 min-h-0 flex bg-[#F8F9FA] dark:bg-[#202124] text-[#202124] dark:text-[#E8EAED]">
      {/* Sidebar */}
      <aside className="w-72 shrink-0 border-r border-[#DADCE0] dark:border-[#3C4043] bg-white dark:bg-[#1B1C1F] flex flex-col min-h-0">
        <div className="p-4 border-b border-[#E8EAED] dark:border-[#2C2D30] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-[16px] font-semibold tracking-[-0.01em]">Raven Poznámky</h1>
              <p className="text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                {notes.length} {notes.length === 1 ? 'poznámka' : notes.length >= 2 && notes.length <= 4 ? 'poznámky' : 'poznámek'} · lokálně v zařízení
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCreate({ title: '', content: '', color: 'default', tags: [] })}
              aria-label="Nová poznámka"
              className="h-9 px-3 rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Nová
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#5F6368] dark:text-[#9AA0A6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Hledat v poznámkách…"
              className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#F1F3F4] dark:bg-[#292A2D] text-[12.5px] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
            />
          </div>

          {allTags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setActiveTag(null)}
                className={`px-2 py-0.5 rounded-full text-[11px] font-medium cursor-pointer ${
                  activeTag === null
                    ? 'bg-[#1A73E8] text-white'
                    : 'bg-[#F1F3F4] dark:bg-[#292A2D] text-[#5F6368] dark:text-[#9AA0A6]'
                }`}
              >
                Vše
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setActiveTag(activeTag === tag ? null : tag)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium cursor-pointer ${
                    activeTag === tag
                      ? 'bg-[#1A73E8] text-white'
                      : 'bg-[#F1F3F4] dark:bg-[#292A2D] text-[#5F6368] dark:text-[#9AA0A6]'
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Note list */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
          {visibleNotes.length === 0 ? (
            <p className="p-4 text-xs text-center text-[#5F6368] dark:text-[#9AA0A6]">
              Žádné poznámky neodpovídají filtru.
            </p>
          ) : (
            visibleNotes.map((note) => {
              const st = COLOR_STYLES[note.color];
              const isSelected = activeNote?.id === note.id;
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => setActiveId(note.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#1A73E8] bg-[#E8F0FE]/70 dark:bg-[#1A73E8]/15'
                      : `${st.border} ${st.cardBg} hover:border-[#1A73E8]/50`
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${st.dot}`} />
                      <span className="text-[13px] font-semibold truncate">
                        {note.title.trim() || 'Bez názvu'}
                      </span>
                    </span>
                    {note.pinned && <Pin className="w-3 h-3 text-[#1A73E8] shrink-0" />}
                  </div>
                  <p className="mt-1 text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6] line-clamp-2">
                    {note.content.trim() || 'Prázdná poznámka…'}
                  </p>
                  {note.tags.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {note.tags.slice(0, 3).map((t) => (
                        <span
                          key={t}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-black/[0.05] dark:bg-white/[0.08] text-[#5F6368] dark:text-[#9AA0A6]"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Templates */}
        <div className="p-3 border-t border-[#E8EAED] dark:border-[#2C2D30]">
          <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6] mb-2 inline-flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            Rychlé šablony
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {NOTE_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleCreate({ title: tpl.title, content: tpl.content, color: tpl.color, tags: tpl.tags })}
                className="px-2 py-1.5 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] bg-[#F8F9FA] dark:bg-[#292A2D] hover:bg-[#E8F0FE] dark:hover:bg-[#303134] text-[11px] font-medium truncate cursor-pointer"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Editor */}
      <main className="flex-1 min-w-0 flex flex-col">
        {!activeNote ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <p className="text-sm text-[#5F6368] dark:text-[#9AA0A6] mb-4">
              Vyberte poznámku vlevo nebo vytvořte novou.
            </p>
            <button
              type="button"
              onClick={() => handleCreate({ title: '', content: '' })}
              className="h-10 px-4 rounded-xl bg-[#1A73E8] hover:bg-[#1765CC] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Vytvořit první poznámku
            </button>
          </div>
        ) : (
          <>
            <header className="px-6 py-3 border-b border-[#E8EAED] dark:border-[#2C2D30] bg-white dark:bg-[#202124] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {(Object.keys(COLOR_STYLES) as NoteColor[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Barva: ${COLOR_STYLES[c].label}`}
                    onClick={() => handleUpdate(activeNote.id, { color: c })}
                    className={`w-5 h-5 rounded-full cursor-pointer transition-transform ${COLOR_STYLES[c].dot} ${
                      activeNote.color === c ? 'ring-2 ring-offset-2 ring-[#1A73E8] scale-110' : 'opacity-70 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleInsertTaskLine}
                  className="h-8 px-2.5 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] text-[12px] inline-flex items-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  Úkol
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdate(activeNote.id, { pinned: !activeNote.pinned })}
                  className={`h-8 px-2.5 rounded-lg border text-[12px] inline-flex items-center gap-1.5 cursor-pointer ${
                    activeNote.pinned
                      ? 'border-[#1A73E8] bg-[#E8F0FE] dark:bg-[#1A73E8]/20 text-[#1A73E8] dark:text-[#8AB4F8]'
                      : 'border-[#DADCE0] dark:border-[#3C4043] hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                >
                  {activeNote.pinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                  {activeNote.pinned ? 'Odepnout' : 'Připnout'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(noteToMarkdown(activeNote)).catch(() => {});
                    pushToast({ title: 'Poznámka zkopírována', kind: 'success', durationMs: 2000 });
                  }}
                  className="h-8 px-2.5 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] text-[12px] inline-flex items-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Kopírovat
                </button>
                <button
                  type="button"
                  onClick={handleExportMd}
                  className="h-8 px-2.5 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] text-[12px] inline-flex items-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export .md
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(activeNote.id)}
                  aria-label="Smazat poznámku"
                  className="h-8 px-2 rounded-lg text-[#5F6368] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </header>

            <div className={`flex-1 overflow-y-auto p-6 sm:p-8 ${COLOR_STYLES[activeNote.color].cardBg}`}>
              <div className="max-w-3xl mx-auto space-y-4">
                <input
                  type="text"
                  value={activeNote.title}
                  onChange={(e) => handleUpdate(activeNote.id, { title: e.target.value })}
                  placeholder="Název poznámky…"
                  className="w-full bg-transparent text-2xl sm:text-3xl font-semibold tracking-[-0.02em] focus:outline-none placeholder:text-[#9AA0A6]"
                />

                {/* Tags editor */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#5F6368] dark:text-[#9AA0A6]" />
                  {activeNote.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11.5px] bg-black/[0.06] dark:bg-white/[0.1]"
                    >
                      #{tag}
                      <button
                        type="button"
                        aria-label={`Odebrat štítek ${tag}`}
                        onClick={() =>
                          handleUpdate(activeNote.id, { tags: activeNote.tags.filter((t) => t !== tag) })
                        }
                        className="hover:text-red-500 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  {activeNote.tags.length < 6 && (
                    <input
                      type="text"
                      value={newTagInput}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ',') {
                          e.preventDefault();
                          handleAddTag();
                        }
                      }}
                      onBlur={handleAddTag}
                      placeholder="+ přidat štítek"
                      className="w-28 bg-transparent text-[11.5px] focus:outline-none placeholder:text-[#9AA0A6]"
                    />
                  )}
                </div>

                <textarea
                  value={activeNote.content}
                  onChange={(e) => handleUpdate(activeNote.id, { content: e.target.value })}
                  placeholder="Začněte psát… (pro odškrtávací úkol napište „- [ ] “)"
                  className="w-full min-h-[55vh] bg-transparent text-[15px] leading-relaxed resize-none focus:outline-none placeholder:text-[#9AA0A6]"
                />
              </div>
            </div>

            <footer className="px-6 py-2 border-t border-[#E8EAED] dark:border-[#2C2D30] bg-white dark:bg-[#202124] flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6] font-mono-tabular">
              <span>
                {stats.words} slov · {stats.chars} znaků
                {stats.totalTasks > 0 && ` · úkoly ${stats.checked}/${stats.totalTasks}`}
              </span>
              <span>
                Upraveno{' '}
                {new Date(activeNote.updatedAt).toLocaleTimeString('cs-CZ', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </footer>
          </>
        )}
      </main>
    </div>
  );
}
