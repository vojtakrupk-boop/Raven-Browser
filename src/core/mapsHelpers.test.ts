import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDistanceCs,
  formatDurationCs,
  normalizeSavedPlaces,
  isQuotaExceededError,
} from './mapsHelpers.ts';

describe('mapsHelpers', () => {
  it('formats distances in Czech units', () => {
    assert.equal(formatDistanceCs(0), '0 m');
    assert.equal(formatDistanceCs(-10), '0 m');
    assert.equal(formatDistanceCs(420.4), '420 m');
    assert.equal(formatDistanceCs(1250), '1,3 km');
    assert.equal(formatDistanceCs(145000), '145 km');
  });

  it('formats durations in Czech units', () => {
    assert.equal(formatDurationCs(0), '0 min');
    assert.equal(formatDurationCs(15000), '1 min');
    assert.equal(formatDurationCs(18 * 60000), '18 min');
    assert.equal(formatDurationCs(120 * 60000), '2 h');
    assert.equal(formatDurationCs(95 * 60000), '1 h 35 min');
  });

  it('normalizes, deduplicates, and sorts saved place IDs', () => {
    const normalized = normalizeSavedPlaces([
      null,
      { placeId: '', label: 'Bad' },
      { placeId: 'ChIJ1', label: '  Karlův most  ', savedAt: 100 },
      { placeId: 'ChIJ1', label: 'Duplicate', savedAt: 999 },
      { placeId: 'ChIJ2', label: '', savedAt: 200 },
    ]);
    assert.equal(normalized.length, 2);
    assert.equal(normalized[0].placeId, 'ChIJ2');
    assert.equal(normalized[0].label, 'Uložené místo');
    assert.equal(normalized[1].placeId, 'ChIJ1');
    assert.equal(normalized[1].label, 'Karlův most');
  });

  it('detects Google Maps quota errors without false positives', () => {
    assert.equal(isQuotaExceededError(new Error('RESOURCE_EXHAUSTED')), true);
    assert.equal(isQuotaExceededError('OVER_QUERY_LIMIT'), true);
    assert.equal(isQuotaExceededError('OverQuotaMapError'), true);
    assert.equal(isQuotaExceededError('QuotaExceededError'), true);
    assert.equal(isQuotaExceededError('HTTP 429 Too Many Requests'), true);
    assert.equal(isQuotaExceededError(new Error('ZERO_RESULTS')), false);
    assert.equal(isQuotaExceededError(new Error('Network offline')), false);
    assert.equal(isQuotaExceededError(null), false);
  });
});
