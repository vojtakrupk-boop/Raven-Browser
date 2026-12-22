import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatCityTime, getIsoWeekNumber, formatCountdownHms } from './clockTools.ts';

describe('clockTools', () => {
  it('formats world city times with timezone offsets', () => {
    const sample = new Date('2026-07-15T12:00:00Z');
    const prague = formatCityTime(sample, 'Europe/Prague');
    assert.match(prague.time, /^14:00:00$/);
    assert.ok(prague.dateLabel.length > 0);
    assert.match(prague.offsetLabel, /GMT\+2|UTC\+2/);

    const tokyo = formatCityTime(sample, 'Asia/Tokyo');
    assert.match(tokyo.time, /^21:00:00$/);
  });

  it('calculates ISO week numbers accurately', () => {
    assert.equal(getIsoWeekNumber(new Date('2026-01-01T12:00:00Z')), 1);
    assert.equal(getIsoWeekNumber(new Date('2026-01-05T12:00:00Z')), 2);
    assert.equal(getIsoWeekNumber(new Date('2026-12-31T12:00:00Z')), 53);
  });

  it('formats countdown timers as MM:SS or HH:MM:SS', () => {
    assert.equal(formatCountdownHms(-5), '00:00');
    assert.equal(formatCountdownHms(0), '00:00');
    assert.equal(formatCountdownHms(65), '01:05');
    assert.equal(formatCountdownHms(3661), '01:01:01');
  });
});
