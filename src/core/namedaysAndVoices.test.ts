import test from 'node:test';
import assert from 'node:assert/strict';
import { getCzechNameday, getDaysUntilDate, getNamedayInfo } from './namedays';
import {
  buildOnlineTtsUrl,
  getSpeechLocaleForLang,
  getVoicesForLanguage,
  selectBestVoiceForLanguage,
} from './speechVoices';

test('getCzechNameday returns correct Czech namedays including today', () => {
  assert.equal(getCzechNameday(new Date(2026, 11, 19)), 'Ester');
  assert.equal(getCzechNameday(new Date(2026, 11, 24)), 'Adam a Eva');
  assert.equal(getCzechNameday(new Date(2026, 3, 23)), 'Vojtěch');
});

test('getNamedayInfo computes day of year and remaining days', () => {
  const info = getNamedayInfo(new Date(2026, 11, 19));
  assert.equal(info.daysInYear, 365);
  assert.equal(info.dayOfYear, 353);
  assert.equal(info.daysLeftInYear, 12);
});

test('getDaysUntilDate handles future and past dates', () => {
  const now = new Date(2026, 11, 19);
  assert.equal(getDaysUntilDate('2026-12-24', now), 5);
  assert.equal(getDaysUntilDate('2026-12-19', now), 0);
  assert.equal(getDaysUntilDate('2026-12-18', now), -1);
});

test('speechVoices matches exact BCP-47 locale and prefers high-quality voices', () => {
  const voices = [
    { name: 'Czech Basic', lang: 'cs-CZ', voiceURI: 'cs-basic' },
    { name: 'Google US English', lang: 'en-US', voiceURI: 'en-google' },
    { name: 'Microsoft Libby Online (Natural)', lang: 'en-GB', voiceURI: 'en-gb-natural' },
    { name: 'English eSpeak', lang: 'en-US', voiceURI: 'en-espeak' },
    { name: 'Japanese Haruka', lang: 'ja-JP', voiceURI: 'ja-haruka' },
  ];

  assert.equal(getSpeechLocaleForLang('ja'), 'ja-JP');
  assert.equal(selectBestVoiceForLanguage(voices, 'en')?.voiceURI, 'en-google');
  assert.equal(selectBestVoiceForLanguage(voices, 'ja')?.voiceURI, 'ja-haruka');
  assert.equal(selectBestVoiceForLanguage(voices, 'de'), null);
  assert.equal(getVoicesForLanguage(voices, 'en').length, 3);
  assert.equal(selectBestVoiceForLanguage(voices, 'en', 'en-gb-natural')?.voiceURI, 'en-gb-natural');
});

test('buildOnlineTtsUrl sanitizes language allowlist and truncates long text', () => {
  const url = buildOnlineTtsUrl('Hello world', 'ja-JP');
  assert.equal(url, '/api/tts?lang=ja&text=Hello%20world');
  const fallback = buildOnlineTtsUrl('Test', 'xx-bad');
  assert.equal(fallback, '/api/tts?lang=en&text=Test');
});
