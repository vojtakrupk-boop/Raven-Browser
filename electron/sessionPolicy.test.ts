import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCleanChromeClientHints,
  buildCleanChromeUserAgent,
  extractChromeVersion,
  isGoogleSessionUrl,
  isPersistentAuthHost,
  rewriteCleanBrowserHeaders,
  shouldAllowAuthPopup,
} from './sessionPolicy.ts';

test('buildCleanChromeUserAgent strips Electron and Raven tokens', () => {
  const raw =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) raven-browser/1.0.0 Chrome/136.0.7103.0 Electron/45.8.2 Safari/537.36';
  const cleaned = buildCleanChromeUserAgent(raw);
  assert.equal(cleaned.includes('Electron/'), false);
  assert.equal(cleaned.includes('raven-browser/'), false);
  assert.equal(cleaned.includes('Chrome/136.0.7103.0'), true);
  assert.equal(cleaned.includes('Safari/537.36'), true);
});

test('buildCleanChromeClientHints and rewriteCleanBrowserHeaders include Google Chrome brand', () => {
  assert.deepEqual(extractChromeVersion('Chrome/138.0.7204.50 Safari/537.36'), {
    full: '138.0.7204.50',
    major: '138',
  });

  const hints = buildCleanChromeClientHints('138.0.7204.50', 'win32');
  assert.match(hints.secChUa, /"Google Chrome";v="138"/);
  assert.match(hints.secChUaFullVersionList, /"Google Chrome";v="138\.0\.7204\.50"/);
  assert.equal(hints.secChUaPlatform, '"Windows"');

  const rewritten = rewriteCleanBrowserHeaders(
    {
      'Sec-CH-UA': '"Chromium";v="138", "Not_A Brand";v="24"',
      'user-agent': 'Mozilla/5.0 Electron/45.7.0 Chrome/138.0.7204.50',
      Accept: 'text/html',
    },
    'Mozilla/5.0 Chrome/138.0.7204.50 Safari/537.36',
    '138.0.7204.50',
    'win32'
  );
  assert.equal(rewritten.Accept, 'text/html');
  assert.equal('Sec-CH-UA' in rewritten, false);
  assert.equal('user-agent' in rewritten, false);
  assert.match(rewritten['sec-ch-ua'], /"Google Chrome";v="138"/);
  assert.equal(rewritten['User-Agent'].includes('Electron'), false);
});

test('isGoogleSessionUrl detects Google auth and workspace sites', () => {
  assert.equal(isGoogleSessionUrl('https://accounts.google.com/ServiceLogin'), true);
  assert.equal(isGoogleSessionUrl('https://mail.google.com/mail/u/0/#inbox'), true);
  assert.equal(isGoogleSessionUrl('https://drive.google.com'), true);
  assert.equal(isGoogleSessionUrl('https://example.com'), false);
  assert.equal(isGoogleSessionUrl('not-a-url'), false);
});

test('isPersistentAuthHost covers Seznam Email, Alza, Google and Czech services', () => {
  assert.equal(isPersistentAuthHost('https://email.seznam.cz/'), true);
  assert.equal(isPersistentAuthHost('https://login.szn.cz/'), true);
  assert.equal(isPersistentAuthHost('https://www.alza.cz/my-account'), true);
  assert.equal(isPersistentAuthHost('https://accounts.google.com/'), true);
  assert.equal(isPersistentAuthHost('https://random-unlisted-site.example/'), false);
});

test('shouldAllowAuthPopup allows HTTPS SSO popups and blocks random popups', () => {
  assert.equal(shouldAllowAuthPopup('https://accounts.google.com/o/oauth2/auth'), true);
  assert.equal(shouldAllowAuthPopup('https://login.szn.cz/'), true);
  assert.equal(shouldAllowAuthPopup('https://login.alza.cz/connect'), true);
  assert.equal(shouldAllowAuthPopup('https://github.com/login/oauth/authorize'), true);
  assert.equal(shouldAllowAuthPopup('https://github.com/openai/whisper'), false);
  assert.equal(shouldAllowAuthPopup('http://accounts.google.com/'), false);
  assert.equal(shouldAllowAuthPopup('https://ads.example.xyz/popup'), false);
});

