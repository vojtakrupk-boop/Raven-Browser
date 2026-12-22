import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeStartupUrls,
  sanitizeRestorableTabs,
  resolveStartupTabs,
  getBlueLightOverlayOpacity,
  computeBrowserHealthScore,
} from './startupSession.ts';
import { DEFAULT_SETTINGS } from './browserStore.ts';

describe('startupSession', () => {
  it('sanitizes startup URLs and drops invalid or duplicate entries', () => {
    const result = sanitizeStartupUrls([
      'https://cs.wikipedia.org',
      'https://cs.wikipedia.org',
      'raven://maps',
      'javascript:alert(1)',
      '   ',
      'seznam.cz',
    ]);
    assert.deepEqual(result, [
      'https://cs.wikipedia.org/',
      'raven://maps',
      'https://seznam.cz/',
    ]);
  });

  it('strips anonymous tabs and sorts pinned tabs first on restore', () => {
    const { tabs, activeTabId } = sanitizeRestorableTabs(
      [
        {
          id: 'anon-1',
          isAnonymous: true,
          entries: [{ url: 'https://secret.example', title: 'Secret' }],
          currentIndex: 0,
        },
        {
          id: 't1',
          isAnonymous: false,
          pinned: false,
          entries: [{ url: 'raven://calc', title: 'Kalkulačka' }],
          currentIndex: 0,
        },
        {
          id: 't2',
          isAnonymous: false,
          pinned: true,
          entries: [
            { url: 'raven://home', title: 'Domů' },
            { url: 'raven://maps', title: 'Mapy' },
          ],
          currentIndex: 99,
        },
      ],
      't1'
    );

    assert.equal(tabs.length, 2);
    assert.equal(tabs[0].id, 't2');
    assert.equal(tabs[0].pinned, true);
    assert.equal(tabs[0].currentIndex, 1);
    assert.equal(tabs[1].id, 't1');
    assert.equal(activeTabId, 't1');
  });

  it('resolves restore-last, specific-pages, raven-ai, and pinned-always modes', () => {
    const saved = [
      { id: 'p1', pinned: true, isAnonymous: false, entries: [{ url: 'raven://notes', title: 'Poznámky' }], currentIndex: 0 },
      { id: 'n1', pinned: false, isAnonymous: false, entries: [{ url: 'raven://maps', title: 'Mapy' }], currentIndex: 0 },
    ];

    const restored = resolveStartupTabs({
      startupBehavior: 'restore-last',
      savedTabs: saved,
      savedActiveTabId: 'n1',
    });
    assert.equal(restored.restoredSession, true);
    assert.equal(restored.tabs.length, 2);
    assert.equal(restored.activeTabId, 'n1');

    const specific = resolveStartupTabs({
      startupBehavior: 'specific-pages',
      startupUrls: ['raven://weather', 'raven://news'],
      restorePinnedTabsAlways: true,
      savedTabs: saved,
    });
    assert.equal(specific.tabs.length, 3);
    assert.equal(specific.tabs[0].id, 'p1');
    assert.equal(specific.tabs[1].entries[0].url, 'raven://weather');

    const aiMode = resolveStartupTabs({
      startupBehavior: 'raven-ai',
      savedTabs: [],
    });
    assert.equal(aiMode.tabs.length, 1);
    assert.equal(aiMode.tabs[0].entries[0].url, 'raven://ai');
    assert.equal(aiMode.restoredSession, false);
  });

  it('clamps blue light overlay opacity safely', () => {
    assert.equal(getBlueLightOverlayOpacity(0), 0);
    assert.equal(getBlueLightOverlayOpacity(-10), 0);
    assert.equal(getBlueLightOverlayOpacity(60), 0.26);
    assert.equal(getBlueLightOverlayOpacity(120), 0.26);
  });

  it('computes health score and tips dynamically', () => {
    const optimal = computeBrowserHealthScore({
      ...DEFAULT_SETTINGS,
      startupBehavior: 'restore-last',
      memorySaver: true,
    });
    assert.equal(optimal.score, 100);
    assert.equal(optimal.label, 'Výborné');
    assert.equal(optimal.tips.length, 0);

    const basic = computeBrowserHealthScore({
      ...DEFAULT_SETTINGS,
      blockAds: false,
      blockTrackers: false,
      phishingProtection: false,
      stripTrackingParams: false,
      httpsOnly: false,
      cookiesPolicy: 'standard',
    });
    assert.ok(basic.score < 30);
    assert.equal(basic.tips.length, 3);
  });
});
