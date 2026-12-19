import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateNetworkBlock,
  isAllowedNavigationUrl,
  isTrackerHost,
  shouldBlockTrackerRequest,
} from './trackerBlocker.ts';

test('isTrackerHost matches listed tracker and ad domains and subdomains cleanly', () => {
  assert.equal(isTrackerHost('google-analytics.com'), true);
  assert.equal(isTrackerHost('stats.g.doubleclick.net'), true);
  assert.equal(isTrackerHost('ssp.imedia.cz'), true);
  assert.equal(isTrackerHost('c.seznam.cz'), true);
  assert.equal(isTrackerHost('cs.wikipedia.org'), false);
  assert.equal(isTrackerHost('mail.google.com'), false);
});

test('evaluateNetworkBlock distinguishes ads vs trackers and honors allowlist and modes', () => {
  const adHit = evaluateNetworkBlock({
    requestUrl: 'https://i.imedia.cz/banner.js',
    resourceType: 'script',
    referrerUrl: 'https://www.novinky.cz/',
    blockAds: true,
    blockTrackers: true,
    adBlockMode: 'standard',
  });
  assert.deepEqual(adHit, { blocked: true, reason: 'ad' });

  const trackerHit = evaluateNetworkBlock({
    requestUrl: 'https://www.google-analytics.com/g/collect?v=2',
    resourceType: 'xhr',
    referrerUrl: 'https://example.cz/',
    blockAds: false,
    blockTrackers: true,
  });
  assert.deepEqual(trackerHit, { blocked: true, reason: 'tracker' });

  const allowlisted = evaluateNetworkBlock({
    requestUrl: 'https://i.imedia.cz/banner.js',
    resourceType: 'script',
    referrerUrl: 'https://www.alza.cz/notebooky',
    allowlist: ['alza.cz'],
  });
  assert.deepEqual(allowlisted, { blocked: false, reason: null });

  const aggressive = evaluateNetworkBlock({
    requestUrl: 'https://example.cz/static/pixel.gif?id=1',
    resourceType: 'image',
    referrerUrl: 'https://example.cz/',
    adBlockMode: 'aggressive',
  });
  assert.deepEqual(aggressive, { blocked: true, reason: 'ad' });

  const offMode = evaluateNetworkBlock({
    requestUrl: 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js',
    resourceType: 'script',
    blockAds: true,
    blockTrackers: false,
    adBlockMode: 'off',
  });
  assert.deepEqual(offMode, { blocked: false, reason: null });
});

test('shouldBlockTrackerRequest blocks third-party trackers but preserves mainFrame and first-party', () => {
  assert.equal(
    shouldBlockTrackerRequest({
      url: 'https://www.google-analytics.com/g/collect?v=2',
      resourceType: 'script',
      pageUrl: 'https://www.example.cz/',
      enabled: true,
    }),
    true
  );

  // Disabled -> allow
  assert.equal(
    shouldBlockTrackerRequest({
      url: 'https://www.google-analytics.com/g/collect?v=2',
      resourceType: 'script',
      pageUrl: 'https://www.example.cz/',
      enabled: false,
    }),
    false
  );

  // Main frame navigation -> allow
  assert.equal(
    shouldBlockTrackerRequest({
      url: 'https://www.doubleclick.net/',
      resourceType: 'mainFrame',
      pageUrl: 'https://www.example.cz/',
      enabled: true,
    }),
    false
  );

  // Legitimate third-party CDN -> allow
  assert.equal(
    shouldBlockTrackerRequest({
      url: 'https://upload.wikimedia.org/wikipedia/commons/a.jpg',
      resourceType: 'image',
      pageUrl: 'https://cs.wikipedia.org/wiki/Praha',
      enabled: true,
    }),
    false
  );
});

test('isAllowedNavigationUrl permits only HTTP and HTTPS schemes', () => {
  assert.equal(isAllowedNavigationUrl('https://mail.google.com'), true);
  assert.equal(isAllowedNavigationUrl('http://example.org'), true);
  assert.equal(isAllowedNavigationUrl('file:///C:/Windows/System32/cmd.exe'), false);
  assert.equal(isAllowedNavigationUrl('javascript:alert(1)'), false);
  assert.equal(isAllowedNavigationUrl('chrome://settings'), false);
});

test('evaluateNetworkBlock blocks YouTube ad requests while preserving video streams and Google sign-in', () => {
  assert.deepEqual(
    evaluateNetworkBlock({
      requestUrl: 'https://www.youtube.com/api/stats/ads?ns=yt',
      resourceType: 'xhr',
      referrerUrl: 'https://www.youtube.com/watch?v=abc',
    }),
    { blocked: true, reason: 'ad' }
  );

  assert.deepEqual(
    evaluateNetworkBlock({
      requestUrl: 'https://www.youtube.com/youtubei/v1/player/ad_break',
      resourceType: 'xhr',
      referrerUrl: 'https://www.youtube.com/watch?v=abc',
    }),
    { blocked: true, reason: 'ad' }
  );

  assert.deepEqual(
    evaluateNetworkBlock({
      requestUrl: 'https://rr1---sn-example.googlevideo.com/videoplayback?expire=1&oad=123',
      resourceType: 'media',
      referrerUrl: 'https://www.youtube.com/watch?v=abc',
    }),
    { blocked: true, reason: 'ad' }
  );

  assert.deepEqual(
    evaluateNetworkBlock({
      requestUrl: 'https://jnn-pa.googleapis.com/$rpc/google.internal.waa.v1.Waa/Create',
      resourceType: 'xhr',
      referrerUrl: 'https://www.youtube.com/',
    }),
    { blocked: true, reason: 'ad' }
  );

  // Regular YouTube video stream must stay allowed
  assert.deepEqual(
    evaluateNetworkBlock({
      requestUrl: 'https://rr1---sn-example.googlevideo.com/videoplayback?expire=1&itag=248&id=xyz',
      resourceType: 'media',
      referrerUrl: 'https://www.youtube.com/watch?v=abc',
    }),
    { blocked: false, reason: null }
  );

  // Google Sign-In must stay allowed
  assert.deepEqual(
    evaluateNetworkBlock({
      requestUrl: 'https://accounts.google.com/v3/signin/identifier',
      resourceType: 'subFrame',
      referrerUrl: 'https://www.youtube.com/',
    }),
    { blocked: false, reason: null }
  );
});

