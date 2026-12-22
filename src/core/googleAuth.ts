import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  evaluateTokenStatus,
  extractExpiresInMs,
  formatGoogleAuthError,
  type GmailTokenStatus,
} from './googleAuthHelpers';

export { formatGoogleAuthError, type GmailTokenStatus };

export const GMAIL_READONLY_SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';
export const SCOPES = [GMAIL_READONLY_SCOPE];

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Keep the user signed into their Raven Google account persistently across restarts
setPersistence(auth, browserLocalPersistence).catch(() => {});

// Basic provider requests only default identity scopes (openid, profile, email) so
// every Google account can sign into Raven without triggering restricted-scope verification.
const basicProvider = new GoogleAuthProvider();
basicProvider.setCustomParameters({
  prompt: 'select_account',
});

// Separate provider used ONLY when the user explicitly opts into reading Gmail inside Raven.
const gmailProvider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  gmailProvider.addScope(scope);
}
gmailProvider.setCustomParameters({
  prompt: 'select_account',
});

// Strictly in-memory OAuth access token cache (NEVER persisted to localStorage / sessionStorage / IndexedDB)
let cachedAccessToken: string | null = null;
let cachedTokenOwnerUid: string | null = null;
let tokenIssuedAt: number | null = null;
let tokenExpiresAt: number | null = null;
let expiryTimer: ReturnType<typeof setTimeout> | null = null;
let isSigningIn = false;

export interface GoogleAuthSnapshot {
  isChecking: boolean;
  user: User | null;
  hasGmailToken: boolean;
  tokenStatus: GmailTokenStatus;
}

const listeners = new Set<(snapshot: GoogleAuthSnapshot) => void>();

function clearExpiryTimer() {
  if (expiryTimer) {
    clearTimeout(expiryTimer);
    expiryTimer = null;
  }
}

function setInMemoryToken(token: string | null, ownerUid: string | null, expiresIn?: number | string | null) {
  clearExpiryTimer();
  if (!token || !ownerUid) {
    cachedAccessToken = null;
    cachedTokenOwnerUid = null;
    tokenIssuedAt = null;
    tokenExpiresAt = null;
    return;
  }
  const now = Date.now();
  const ttlMs = extractExpiresInMs(expiresIn);
  cachedAccessToken = token;
  cachedTokenOwnerUid = ownerUid;
  tokenIssuedAt = now;
  tokenExpiresAt = now + ttlMs;

  expiryTimer = setTimeout(() => {
    setInMemoryToken(null, null);
    emitSnapshot(false);
  }, ttlMs);
}

function buildSnapshot(isChecking: boolean): GoogleAuthSnapshot {
  const user = auth.currentUser;
  if (!user) {
    setInMemoryToken(null, null);
    return {
      isChecking,
      user: null,
      hasGmailToken: false,
      tokenStatus: evaluateTokenStatus(false, null, null),
    };
  }
  if (cachedTokenOwnerUid && cachedTokenOwnerUid !== user.uid) {
    setInMemoryToken(null, null);
  }
  const status = evaluateTokenStatus(Boolean(cachedAccessToken), tokenIssuedAt, tokenExpiresAt);
  if (status.state === 'expired' && cachedAccessToken) {
    setInMemoryToken(null, null);
  }
  const valid = status.state === 'valid' || status.state === 'expiring';
  return {
    isChecking,
    user,
    hasGmailToken: valid && Boolean(cachedAccessToken),
    tokenStatus: valid ? status : evaluateTokenStatus(false, null, null),
  };
}

function emitSnapshot(isChecking = false) {
  const snap = buildSnapshot(isChecking);
  for (const listener of listeners) {
    listener(snap);
  }
}

async function revokeGoogleOAuthToken(token: string): Promise<void> {
  try {
    const body = new URLSearchParams({ token });
    await fetch('https://oauth2.googleapis.com/revoke', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
  } catch {
    // Non-fatal: in-memory token is always wiped locally regardless of network state
  }
}

export function subscribeGoogleAuth(
  onUpdate: (snapshot: GoogleAuthSnapshot) => void
): () => void {
  listeners.add(onUpdate);
  const unsubFirebase = onAuthStateChanged(auth, (user) => {
    if (!user) {
      setInMemoryToken(null, null);
      onUpdate(buildSnapshot(false));
      return;
    }
    if (cachedTokenOwnerUid && cachedTokenOwnerUid !== user.uid) {
      setInMemoryToken(null, null);
    }
    if (isSigningIn && !cachedAccessToken) {
      return;
    }
    onUpdate(buildSnapshot(false));
  });
  return () => {
    listeners.delete(onUpdate);
    unsubFirebase();
  };
}

export async function signInWithGoogleForRaven(): Promise<{
  user: User;
  accessToken: string | null;
}> {
  isSigningIn = true;
  const previousUid = auth.currentUser?.uid ?? null;
  try {
    const result = await signInWithPopup(auth, basicProvider);
    if (previousUid && previousUid !== result.user.uid) {
      setInMemoryToken(null, null);
    }
    return { user: result.user, accessToken: getCachedGmailToken() };
  } finally {
    isSigningIn = false;
    emitSnapshot(false);
  }
}

export async function connectGmailWithGoogle(): Promise<{
  user: User;
  accessToken: string | null;
}> {
  isSigningIn = true;
  const previousUid = auth.currentUser?.uid ?? null;
  try {
    if (auth.currentUser?.email) {
      gmailProvider.setCustomParameters({
        prompt: 'consent',
        login_hint: auth.currentUser.email,
      });
    } else {
      gmailProvider.setCustomParameters({
        prompt: 'select_account',
      });
    }
    const result = await signInWithPopup(auth, gmailProvider);
    if (previousUid && previousUid !== result.user.uid) {
      setInMemoryToken(null, null);
    }
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      const tokenResp = (result as unknown as { _tokenResponse?: { expiresIn?: string | number } })
        ._tokenResponse;
      setInMemoryToken(credential.accessToken, result.user.uid, tokenResp?.expiresIn);
    }
    return { user: result.user, accessToken: getCachedGmailToken() };
  } finally {
    isSigningIn = false;
    emitSnapshot(false);
  }
}

export function getCachedGmailToken(): string | null {
  const user = auth.currentUser;
  if (!cachedAccessToken || !user) return null;
  if (cachedTokenOwnerUid !== user.uid) {
    setInMemoryToken(null, null);
    return null;
  }
  const status = evaluateTokenStatus(true, tokenIssuedAt, tokenExpiresAt);
  if (status.state === 'expired') {
    setInMemoryToken(null, null);
    emitSnapshot(false);
    return null;
  }
  return cachedAccessToken;
}

export function getGmailTokenStatus(): GmailTokenStatus {
  const user = auth.currentUser;
  if (!user || cachedTokenOwnerUid !== user.uid) {
    return evaluateTokenStatus(false, null, null);
  }
  return evaluateTokenStatus(Boolean(cachedAccessToken), tokenIssuedAt, tokenExpiresAt);
}

export function clearCachedGmailToken(): void {
  setInMemoryToken(null, null);
  emitSnapshot(false);
}

export async function revokeCurrentGmailToken(): Promise<void> {
  const token = cachedAccessToken;
  setInMemoryToken(null, null);
  emitSnapshot(false);
  if (token) {
    await revokeGoogleOAuthToken(token);
  }
}

export async function signOutFromRaven(): Promise<void> {
  const token = cachedAccessToken;
  setInMemoryToken(null, null);
  if (token) {
    await revokeGoogleOAuthToken(token);
  }
  await signOut(auth);
  emitSnapshot(false);
}
