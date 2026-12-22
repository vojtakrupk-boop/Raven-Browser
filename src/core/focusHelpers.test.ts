import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FOCUS_CONFIG,
  formatStopwatchMs,
  formatTimerSeconds,
  getNextFocusPhase,
  getPhaseDurationSeconds,
  normalizeFocusConfig,
} from './focusHelpers.ts';

test('normalizeFocusConfig clamps out-of-range values', () => {
  const cfg = normalizeFocusConfig({ workMinutes: 999, shortBreakMinutes: 0, cyclesBeforeLongBreak: 1 });
  assert.equal(cfg.workMinutes, 120);
  assert.equal(cfg.shortBreakMinutes, 1);
  assert.equal(cfg.cyclesBeforeLongBreak, 2);
});

test('getNextFocusPhase alternates work, shortBreak, and longBreak', () => {
  assert.equal(getNextFocusPhase('work', 1, 4), 'shortBreak');
  assert.equal(getNextFocusPhase('work', 4, 4), 'longBreak');
  assert.equal(getNextFocusPhase('shortBreak', 1, 4), 'work');
  assert.equal(getNextFocusPhase('longBreak', 4, 4), 'work');
});

test('getPhaseDurationSeconds returns seconds for each phase', () => {
  assert.equal(getPhaseDurationSeconds('work', DEFAULT_FOCUS_CONFIG), 1500);
  assert.equal(getPhaseDurationSeconds('shortBreak', DEFAULT_FOCUS_CONFIG), 300);
  assert.equal(getPhaseDurationSeconds('longBreak', DEFAULT_FOCUS_CONFIG), 900);
});

test('formatTimerSeconds and formatStopwatchMs format cleanly', () => {
  assert.equal(formatTimerSeconds(125), '02:05');
  assert.equal(formatTimerSeconds(-5), '00:00');
  assert.equal(formatStopwatchMs(61_340), '01:01.34');
});
