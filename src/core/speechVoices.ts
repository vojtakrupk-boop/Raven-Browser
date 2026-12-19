export interface VoiceCandidate {
  name: string;
  lang: string;
  voiceURI?: string;
  localService?: boolean;
  default?: boolean;
}

export const TRANSLATOR_SPEECH_LOCALES: Record<string, string> = {
  cs: 'cs-CZ',
  en: 'en-US',
  de: 'de-DE',
  sk: 'sk-SK',
  es: 'es-ES',
  fr: 'fr-FR',
  pl: 'pl-PL',
  it: 'it-IT',
  uk: 'uk-UA',
  pt: 'pt-PT',
  nl: 'nl-NL',
  sv: 'sv-SE',
  ja: 'ja-JP',
  ko: 'ko-KR',
  zh: 'zh-CN',
  ar: 'ar-SA',
  hr: 'hr-HR',
  hu: 'hu-HU',
  el: 'el-GR',
  tr: 'tr-TR',
  ru: 'ru-RU',
  vi: 'vi-VN',
};

export const ONLINE_VOICE_URI = 'raven-online-hd';

export function getSpeechLocaleForLang(langCode: string): string {
  const clean = (langCode || '').trim().toLowerCase().split('-')[0];
  return TRANSLATOR_SPEECH_LOCALES[clean] || 'en-US';
}

function scoreVoiceQuality(v: VoiceCandidate): number {
  const lower = v.name.toLowerCase();
  let score = 0;
  if (lower.includes('natural')) score += 40;
  if (lower.includes('neural')) score += 35;
  if (lower.includes('online')) score += 25;
  if (lower.includes('google')) score += 22;
  if (lower.includes('microsoft')) score += 16;
  if (lower.includes('enhanced') || lower.includes('premium') || lower.includes('siri')) score += 28;
  if (lower.includes('compact') || lower.includes('espeak')) score -= 15;
  return score;
}

export function getVoicesForLanguage<T extends VoiceCandidate>(voices: T[], langCode: string): T[] {
  const targetPrefix = (langCode || '').trim().toLowerCase().split('-')[0];
  if (!targetPrefix || targetPrefix === 'auto') return [];
  const preferredLocale = getSpeechLocaleForLang(targetPrefix).toLowerCase();

  return voices
    .filter((v) => v.lang.toLowerCase().replace('_', '-').split('-')[0] === targetPrefix)
    .sort((a, b) => {
      const aExact = a.lang.toLowerCase().replace('_', '-') === preferredLocale ? 1 : 0;
      const bExact = b.lang.toLowerCase().replace('_', '-') === preferredLocale ? 1 : 0;
      if (aExact !== bExact) return bExact - aExact;
      return scoreVoiceQuality(b) - scoreVoiceQuality(a);
    });
}

export function selectBestVoiceForLanguage<T extends VoiceCandidate>(
  voices: T[],
  langCode: string,
  preferredVoiceUri?: string
): T | null {
  const matching = getVoicesForLanguage(voices, langCode);
  if (matching.length === 0) return null;
  if (preferredVoiceUri && preferredVoiceUri !== ONLINE_VOICE_URI) {
    const exact = matching.find((v) => (v.voiceURI || v.name) === preferredVoiceUri);
    if (exact) return exact;
  }
  return matching[0];
}

export function buildOnlineTtsUrl(text: string, langCode: string): string {
  const cleanLang = (langCode || 'en').trim().toLowerCase().split('-')[0];
  const safeLang = TRANSLATOR_SPEECH_LOCALES[cleanLang] ? cleanLang : 'en';
  const trimmed = text.trim().slice(0, 260);
  return `/api/tts?lang=${encodeURIComponent(safeLang)}&text=${encodeURIComponent(trimmed)}`;
}
