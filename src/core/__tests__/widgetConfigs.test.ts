import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_WIDGET_CONFIGS, normalizeWidgetConfigs } from '../widgetConfigs.ts';

test('normalizeWidgetConfigs safely clamps Pomodoro durations and fills defaults', () => {
  const normalized = normalizeWidgetConfigs({
    pomodoro: {
      focusMinutes: 999,
      shortBreakMinutes: 0,
      longBreakMinutes: 20,
      sessionGoal: 6,
      soundEnabled: false,
      autoStart: true,
      label: 'Učení matematiky',
    },
  });

  assert.equal(normalized.pomodoro.focusMinutes <= 120, true);
  assert.equal(normalized.pomodoro.shortBreakMinutes >= 1, true);
  assert.equal(normalized.pomodoro.longBreakMinutes, 20);
  assert.equal(normalized.pomodoro.sessionGoal, 6);
  assert.equal(normalized.pomodoro.soundEnabled, false);
  assert.equal(normalized.pomodoro.autoStart, true);
  assert.equal(normalized.pomodoro.label, 'Učení matematiky');
  assert.equal(normalized.clock.use24h, DEFAULT_WIDGET_CONFIGS.clock.use24h);
});

test('normalizeWidgetConfigs handles undefined or malformed input gracefully', () => {
  const res = normalizeWidgetConfigs(undefined);
  assert.deepEqual(res, DEFAULT_WIDGET_CONFIGS);
});
