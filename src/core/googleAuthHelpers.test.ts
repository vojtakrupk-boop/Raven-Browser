import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateTokenStatus,
  extractExpiresInMs,
  formatGoogleAuthError,
  formatRemainingMinutesCs,
} from './googleAuthHelpers.ts';

test('evaluateTokenStatus detects missing, valid, expiring, and expired tokens', () => {
  const now = 1_000_000;
  assert.equal(evaluateTokenStatus(false, null, null, now).state, 'missing');
  assert.equal(evaluateTokenStatus(true, now, now + 30 * 60_000, now).state, 'valid');
  assert.equal(evaluateTokenStatus(true, now, now + 2 * 60_000, now).state, 'expiring');
  assert.equal(evaluateTokenStatus(true, now, now - 1000, now).state, 'expired');
});

test('extractExpiresInMs subtracts safety buffer and defaults safely', () => {
  assert.equal(extractExpiresInMs(3600), (3600 - 120) * 1000);
  assert.equal(extractExpiresInMs(undefined), 55 * 60_000);
  assert.equal(extractExpiresInMs(-10), 55 * 60_000);
});

test('formatGoogleAuthError maps Firebase auth errors to Czech user copy', () => {
  assert.match(formatGoogleAuthError({ code: 'auth/popup-blocked' }), /vyskakovací okna/i);
  assert.match(formatGoogleAuthError({ code: 'auth/unauthorized-domain' }), /Authorized domains/i);
  assert.match(formatGoogleAuthError({ code: 'auth/popup-closed-by-user' }), /zrušeno/i);
  assert.match(formatGoogleAuthError(new Error('403 access_denied')), /Test users/i);
});

test('formatRemainingMinutesCs formats countdown cleanly', () => {
  assert.equal(formatRemainingMinutesCs(0), 'Vypršel');
  assert.equal(formatRemainingMinutesCs(45), '45 s');
  assert.equal(formatRemainingMinutesCs(600), '10 min');
});
