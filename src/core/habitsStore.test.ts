import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateHabitStreak,
  createHabit,
  getLast7DateKeys,
  normalizeHabits,
  shiftDateKey,
  toggleHabitDate,
} from './habitsStore.ts';

test('shiftDateKey shifts across month boundaries safely', () => {
  assert.equal(shiftDateKey('2026-03-01', -1), '2026-02-28');
  assert.equal(shiftDateKey('2026-12-31', 1), '2027-01-01');
});

test('calculateHabitStreak counts consecutive days ending today or yesterday', () => {
  assert.equal(calculateHabitStreak(['2026-12-20', '2026-12-21', '2026-12-22'], '2026-12-22'), 3);
  assert.equal(calculateHabitStreak(['2026-12-20', '2026-12-21'], '2026-12-22'), 2);
  assert.equal(calculateHabitStreak(['2026-12-19', '2026-12-20'], '2026-12-22'), 0);
  assert.equal(calculateHabitStreak([], '2026-12-22'), 0);
});

test('getLast7DateKeys returns 7 ascending keys ending with today', () => {
  const keys = getLast7DateKeys('2026-12-22');
  assert.equal(keys.length, 7);
  assert.equal(keys[0], '2026-12-16');
  assert.equal(keys[6], '2026-12-22');
});

test('toggleHabitDate adds and removes dates idempotently', () => {
  const h = createHabit('Voda', 0, 100);
  const added = toggleHabitDate([h], h.id, '2026-12-22');
  assert.deepEqual(added[0].completedDates, ['2026-12-22']);
  const removed = toggleHabitDate(added, h.id, '2026-12-22');
  assert.deepEqual(removed[0].completedDates, []);
});

test('normalizeHabits rejects malformed items and deduplicates dates', () => {
  const out = normalizeHabits([
    null,
    { id: '', label: 'Bad' },
    { id: 'ok', label: '  Čtení  ', color: 'invalid', completedDates: ['2026-12-22', 'bad-date', '2026-12-22'] },
  ]);
  assert.equal(out.length, 1);
  assert.equal(out[0].label, 'Čtení');
  assert.equal(out[0].color, '#0EA5E9');
  assert.deepEqual(out[0].completedDates, ['2026-12-22']);
});
