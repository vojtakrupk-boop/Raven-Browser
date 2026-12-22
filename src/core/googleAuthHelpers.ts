export type GmailTokenState = 'missing' | 'valid' | 'expiring' | 'expired';

export interface GmailTokenStatus {
  state: GmailTokenState;
  issuedAt: number | null;
  expiresAt: number | null;
  remainingSeconds: number;
}

export const DEFAULT_GOOGLE_TOKEN_TTL_MS = 55 * 60 * 1000; // 55 min safe buffer (< 60 min OAuth TTL)
export const TOKEN_EXPIRING_THRESHOLD_MS = 5 * 60 * 1000;

export function evaluateTokenStatus(
  hasToken: boolean,
  issuedAt: number | null,
  expiresAt: number | null,
  now: number = Date.now()
): GmailTokenStatus {
  if (!hasToken || !expiresAt) {
    return { state: 'missing', issuedAt: null, expiresAt: null, remainingSeconds: 0 };
  }
  const remainingMs = expiresAt - now;
  if (remainingMs <= 0) {
    return { state: 'expired', issuedAt, expiresAt, remainingSeconds: 0 };
  }
  const remainingSeconds = Math.ceil(remainingMs / 1000);
  if (remainingMs <= TOKEN_EXPIRING_THRESHOLD_MS) {
    return { state: 'expiring', issuedAt, expiresAt, remainingSeconds };
  }
  return { state: 'valid', issuedAt, expiresAt, remainingSeconds };
}

export function formatGoogleAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const msg =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : '';

  if (code === 'auth/popup-blocked') {
    return 'Prohlížeč zablokoval přihlašovací okno Google. Povolte vyskakovací okna pro tuto stránku a zkuste to znovu.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Přihlášení bylo zrušeno před dokončením.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Tato doména zatím není povolena v nastavení ověřování Firebase. Přidejte ji do Authorized domains.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Nepodařilo se připojit k přihlašovací službě Google. Zkontrolujte připojení k internetu.';
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return 'Účet s tímto e-mailem už existuje s jiným způsobem přihlášení.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Příliš mnoho pokusů o přihlášení. Počkejte prosím pár minut a zkuste to znovu.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Přihlášení přes Google není v projektu povoleno.';
  }
  if (/access_denied|test(er|ů)|ověřen/i.test(msg)) {
    return 'Přístup nebyl schválen Googlem (aplikace může být v testovacím režimu). Pokud používáte vlastní projekt, přidejte svůj e-mail do Test users v Google Cloud Console.';
  }
  if (msg && msg.length < 180) {
    return msg;
  }
  return 'Přihlášení přes Google se nezdařilo. Zkuste to prosím znovu.';
}

export function extractExpiresInMs(rawExpiresIn?: number | string | null): number {
  const num = Number(rawExpiresIn);
  if (Number.isFinite(num) && num >= 60 && num <= 86400) {
    // Subtract 2 min safety margin
    return Math.max(30_000, num * 1000 - 120_000);
  }
  return DEFAULT_GOOGLE_TOKEN_TTL_MS;
}

export function formatRemainingMinutesCs(seconds: number): string {
  if (seconds <= 0) return 'Vypršel';
  if (seconds < 60) return `${seconds} s`;
  const mins = Math.ceil(seconds / 60);
  return `${mins} min`;
}
