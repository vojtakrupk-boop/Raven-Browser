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

// In-memory only access token cache (never stored in localStorage or sessionStorage)
let cachedAccessToken: string | null = null;
let isSigningIn = false;

export interface GoogleAuthSnapshot {
  isChecking: boolean;
  user: User | null;
  hasGmailToken: boolean;
}

export function subscribeGoogleAuth(
  onUpdate: (snapshot: GoogleAuthSnapshot) => void
): () => void {
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      cachedAccessToken = null;
      onUpdate({ isChecking: false, user: null, hasGmailToken: false });
      return;
    }

    if (isSigningIn && !cachedAccessToken) {
      return;
    }

    onUpdate({
      isChecking: false,
      user,
      hasGmailToken: Boolean(cachedAccessToken),
    });
  });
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
      cachedAccessToken = null;
    }
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export async function connectGmailWithGoogle(): Promise<{
  user: User;
  accessToken: string | null;
}> {
  isSigningIn = true;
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
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      cachedAccessToken = credential.accessToken;
    }
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function getCachedGmailToken(): string | null {
  return cachedAccessToken;
}

export function clearCachedGmailToken(): void {
  cachedAccessToken = null;
}

export async function signOutFromRaven(): Promise<void> {
  cachedAccessToken = null;
  await signOut(auth);
}
