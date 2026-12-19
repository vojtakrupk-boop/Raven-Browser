import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCnbDailyTxt } from './fxService';

test('parseCnbDailyTxt parses official CNB daily exchange rates accurately', () => {
  const sample = [
    '18.12.2026 #243',
    'země|měna|množství|kód|kurz',
    'EMU|euro|1|EUR|25,120',
    'USA|dolar|1|USD|23,845',
    'Japonsko|jen|100|JPY|15,430',
  ].join('\n');

  const parsed = parseCnbDailyTxt(sample, 1000);
  assert.equal(parsed.dateLabel, '18.12.2026');
  assert.equal(parsed.source, 'ČNB');
  assert.equal(parsed.rates.length, 3);
  assert.equal(parsed.rates[0].code, 'EUR');
  assert.equal(parsed.rates[0].perOneCzk, 25.12);
  const jpy = parsed.rates.find((r) => r.code === 'JPY');
  assert.ok(jpy);
  assert.equal(jpy.amount, 100);
  assert.ok(Math.abs(jpy.perOneCzk - 0.1543) < 0.0001);
});
