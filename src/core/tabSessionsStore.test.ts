import test from 'node:test';
import assert from 'node:assert/strict';
import { createTabSession, isSafeSessionUrl, normalizeTabSessions } from './tabSessionsStore.ts';

test('isSafeSessionUrl allows http, https, and raven URLs only', () => {
  assert.equal(isSafeSessionUrl('https://www.seznam.cz'), true);
  assert.equal(isSafeSessionUrl('http://localhost:3000'), true);
  assert.equal(isSafeSessionUrl('raven://notes'), true);
  assert.equal(isSafeSessionUrl('javascript:alert(1)'), false);
  assert.equal(isSafeSessionUrl('data:text/html,hi'), false);
});

test('createTabSession strips unsafe URLs and names session', () => {
  const s = createTabSession('', [
    { title: 'Seznam', url: 'https://www.seznam.cz' },
    { title: 'Bad', url: 'javascript:void(0)' },
    { title: 'Raven AI', url: 'raven://ai' },
  ]);
  assert.equal(s.tabs.length, 2);
  assert.equal(s.name, 'Relace (2)');
});

test('normalizeTabSessions filters empty or invalid entries', () => {
  const list = normalizeTabSessions([
    { id: 'bad', name: 'Empty', tabs: [{ title: 'X', url: 'javascript:x' }] },
    { id: 'ok', name: 'Práce', tabs: [{ title: 'GitHub', url: 'https://github.com' }], createdAt: 10 },
  ]);
  assert.equal(list.length, 1);
  assert.equal(list[0].name, 'Práce');
});
