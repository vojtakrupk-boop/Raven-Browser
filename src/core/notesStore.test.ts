import test from 'node:test';
import assert from 'node:assert/strict';
import {
  collectAllNoteTags,
  countNoteStats,
  createNote,
  filterNotes,
  normalizeNotes,
  noteToMarkdown,
  sortNotes,
} from './notesStore.ts';

test('createNote sanitizes tags and colors safely', () => {
  const note = createNote({
    title: 'Test',
    tags: [' Práce ', 'práce', '', 'Úkoly'],
    color: 'blue',
  });
  assert.equal(note.color, 'blue');
  assert.deepEqual(note.tags, ['práce', 'úkoly']);
});

test('sortNotes places pinned notes first then newest', () => {
  const a = { ...createNote({ title: 'Old' }), updatedAt: 100, pinned: false };
  const b = { ...createNote({ title: 'New' }), updatedAt: 500, pinned: false };
  const c = { ...createNote({ title: 'Pinned' }), updatedAt: 50, pinned: true };
  assert.deepEqual(
    sortNotes([a, b, c]).map((n) => n.title),
    ['Pinned', 'New', 'Old']
  );
});

test('filterNotes filters by query and tag', () => {
  const n1 = createNote({ title: 'Projekt Raven', content: 'Ahoj', tags: ['práce'] });
  const n2 = createNote({ title: 'Nákup', content: 'Mléko a chléb', tags: ['domov'] });
  assert.equal(filterNotes([n1, n2], 'raven').length, 1);
  assert.equal(filterNotes([n1, n2], '', 'domov')[0]?.title, 'Nákup');
  assert.deepEqual(collectAllNoteTags([n1, n2]), ['domov', 'práce']);
});

test('noteToMarkdown formats title, tags, and content', () => {
  const md = noteToMarkdown(createNote({ title: 'Plán', tags: ['dnes'], content: '- [ ] Kód' }));
  assert.match(md, /^# Plán/);
  assert.match(md, /#dnes/);
  assert.match(md, /- \[ \] Kód/);
});

test('countNoteStats counts words and markdown tasks', () => {
  const stats = countNoteStats('- [x] Hotovo\n- [ ] Čeká');
  assert.equal(stats.totalTasks, 2);
  assert.equal(stats.checked, 1);
  assert.ok(stats.words >= 4);
});

test('normalizeNotes drops invalid entries', () => {
  const res = normalizeNotes([null, { id: '' }, { id: 'ok', title: 'OK', color: 'invalid' }]);
  assert.equal(res.length, 1);
  assert.equal(res[0].color, 'default');
});
