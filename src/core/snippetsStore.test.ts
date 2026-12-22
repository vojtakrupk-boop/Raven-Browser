import assert from 'node:assert/strict';
import test from 'node:test';
import { createSnippet, filterSnippets, normalizeSnippets } from './snippetsStore.ts';

test('createSnippet uses fallback title when blank', () => {
  const s = createSnippet('  ', 'Ahoj světe, jak se máš?', 100);
  assert.equal(s.title, 'Ahoj světe, jak se máš?');
  assert.equal(s.content, 'Ahoj světe, jak se máš?');
});

test('normalizeSnippets filters invalid records and sorts newest first', () => {
  const res = normalizeSnippets([
    null,
    { id: 'empty', title: 'Empty', content: '   ' },
    { id: 'old', title: 'Old', content: 'a', updatedAt: 10 },
    { id: 'new', title: 'New', content: 'b', updatedAt: 20 },
  ]);
  assert.equal(res.length, 2);
  assert.equal(res[0].id, 'new');
  assert.equal(res[1].id, 'old');
});

test('filterSnippets matches title and content case-insensitively', () => {
  const list = [
    createSnippet('Podpis', 'S pozdravem Vojta', 1),
    createSnippet('Adresa', 'Praha 1, Hlavní 10', 2),
  ];
  assert.equal(filterSnippets(list, 'vojta').length, 1);
  assert.equal(filterSnippets(list, 'ADR').length, 1);
  assert.equal(filterSnippets(list, '').length, 2);
  assert.equal(filterSnippets(list, 'neexistuje').length, 0);
});
