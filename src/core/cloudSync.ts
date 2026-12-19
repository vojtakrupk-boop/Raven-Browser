import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  setDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { auth } from './googleAuth';
import type {
  Bookmark,
  BrowserSettings,
  FavoriteService,
  HistoryRecord,
  PrivacyStats,
  ReadingListItem,
} from './types';
import type { CalendarEvent } from './calendarStore';
import type { DriveItem } from './driveStorage';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string;
    email?: string | null;
    emailVerified?: boolean;
    isAnonymous?: boolean;
    tenantId?: string | null;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export const MAX_SYNC_HISTORY = 100;
export const MAX_SYNC_FAVORITES = 30;
export const MAX_SYNC_READING_LIST = 100;
export const MAX_DRIVE_TEXT_BYTES = 200 * 1024;
const DOC_ID_RE = /^[a-zA-Z0-9._-]{1,128}$/;

let cachedDb: Firestore | null = null;

function getDb(): Firestore {
  if (!cachedDb) {
    const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    cachedDb = getFirestore(app);
  }
  return cachedDb;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const user = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid,
      email: user?.email,
      emailVerified: user?.emailVerified,
      isAnonymous: user?.isAnonymous,
      tenantId: user?.tenantId,
      providerInfo:
        user?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    const db = getDb();
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('the client is offline') || message.includes('unavailable')) {
      return false;
    }
    // Permission denied means Firestore responded normally online.
    return true;
  }
}

export function isValidFirestoreDocId(id: string): boolean {
  return DOC_ID_RE.test(id);
}

export interface SyncedBrowserProfile {
  ownerId: string;
  favorites: FavoriteService[];
  readingList: ReadingListItem[];
  settings: BrowserSettings;
  privacyStats?: PrivacyStats;
  createdAt: number;
  updatedAt: number;
}

export function buildSyncableBrowserProfile(
  uid: string,
  input: {
    favorites: FavoriteService[];
    readingList: ReadingListItem[];
    settings: BrowserSettings;
    privacyStats: PrivacyStats;
    createdAt?: number;
    updatedAt?: number;
  }
): SyncedBrowserProfile {
  const now = Date.now();
  return {
    ownerId: uid,
    favorites: input.favorites.slice(0, MAX_SYNC_FAVORITES),
    readingList: (input.readingList || []).slice(0, MAX_SYNC_READING_LIST),
    settings: input.settings,
    privacyStats: input.privacyStats,
    createdAt: typeof input.createdAt === 'number' && input.createdAt >= 0 ? input.createdAt : now,
    updatedAt: typeof input.updatedAt === 'number' && input.updatedAt >= 0 ? input.updatedAt : now,
  };
}

export function sanitizeDriveItemForCloud(
  uid: string,
  item: DriveItem
): Record<string, unknown> | null {
  if (!isValidFirestoreDocId(item.id)) return null;
  const payload: Record<string, unknown> = {
    ownerId: uid,
    id: item.id,
    name: item.name.slice(0, 255) || 'Bez názvu',
    kind: item.kind,
    parentId: item.parentId && isValidFirestoreDocId(item.parentId) ? item.parentId : null,
    mimeType: (item.mimeType || 'application/octet-stream').slice(0, 150),
    sizeBytes: Math.max(0, Math.min(item.sizeBytes || 0, 5_368_709_120)),
    starred: Boolean(item.starred),
    trashed: Boolean(item.trashed),
    hasBlob: Boolean(item.hasBlob),
    cloudSynced: !item.hasBlob,
    createdAt: Number.isFinite(item.createdAt) ? Math.max(0, item.createdAt) : Date.now(),
    updatedAt: Number.isFinite(item.updatedAt) ? Math.max(0, item.updatedAt) : Date.now(),
  };

  if (typeof item.textContent === 'string') {
    payload.textContent = item.textContent.slice(0, MAX_DRIVE_TEXT_BYTES);
    payload.cloudSynced = true;
  }

  return payload;
}

export function mergeByIdLatest<T extends { id: string; updatedAt?: number; createdAt?: number }>(
  localItems: T[],
  cloudItems: T[]
): T[] {
  const map = new Map<string, T>();
  for (const item of localItems) {
    map.set(item.id, item);
  }
  for (const item of cloudItems) {
    const existing = map.get(item.id);
    if (!existing) {
      map.set(item.id, item);
      continue;
    }
    const localTime = existing.updatedAt ?? existing.createdAt ?? 0;
    const cloudTime = item.updatedAt ?? item.createdAt ?? 0;
    if (cloudTime >= localTime) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

export function mergeHistoryLatest(
  localItems: HistoryRecord[],
  cloudItems: HistoryRecord[],
  maxItems = 250
): HistoryRecord[] {
  const map = new Map<string, HistoryRecord>();
  for (const entry of [...localItems, ...cloudItems]) {
    if (!entry?.id || !entry?.url) continue;
    const prev = map.get(entry.id);
    if (!prev || entry.visitedAt >= prev.visitedAt) {
      map.set(entry.id, entry);
    }
  }
  return Array.from(map.values())
    .sort((a, b) => b.visitedAt - a.visitedAt)
    .slice(0, maxItems);
}

// ---------------------------------------------------------------------------
// Browser Profile (settings, favorites, readingList, privacyStats)
// ---------------------------------------------------------------------------

export async function loadBrowserProfileFromCloud(
  uid: string
): Promise<SyncedBrowserProfile | null> {
  const path = `users/${uid}/state/browser`;
  try {
    const db = getDb();
    const snap = await getDoc(doc(db, 'users', uid, 'state', 'browser'));
    if (!snap.exists()) return null;
    return snap.data() as SyncedBrowserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveBrowserProfileToCloud(
  uid: string,
  profile: SyncedBrowserProfile
): Promise<void> {
  const path = `users/${uid}/state/browser`;
  try {
    const db = getDb();
    await setDoc(doc(db, 'users', uid, 'state', 'browser'), profile, { merge: false });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// Bookmarks
// ---------------------------------------------------------------------------

export async function loadBookmarksFromCloud(uid: string): Promise<Bookmark[]> {
  const path = `users/${uid}/bookmarks`;
  try {
    const db = getDb();
    const snap = await getDocs(collection(db, 'users', uid, 'bookmarks'));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        title: String(data.title ?? ''),
        url: String(data.url ?? ''),
        folder: String(data.folder ?? 'Lišta záložek'),
        createdAt: Number(data.createdAt ?? Date.now()),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function syncBookmarksToCloud(uid: string, bookmarks: Bookmark[]): Promise<void> {
  const path = `users/${uid}/bookmarks`;
  try {
    const db = getDb();
    const existingSnap = await getDocs(collection(db, 'users', uid, 'bookmarks'));
    const nextIds = new Set(bookmarks.filter((b) => isValidFirestoreDocId(b.id)).map((b) => b.id));
    const batch = writeBatch(db);
    const now = Date.now();

    for (const d of existingSnap.docs) {
      if (!nextIds.has(d.id)) {
        batch.delete(d.ref);
      }
    }

    for (const b of bookmarks.slice(0, 200)) {
      if (!isValidFirestoreDocId(b.id)) continue;
      batch.set(doc(db, 'users', uid, 'bookmarks', b.id), {
        ownerId: uid,
        id: b.id,
        title: (b.title || b.url).slice(0, 300),
        url: b.url.slice(0, 2048),
        folder: (b.folder || 'Lišta záložek').slice(0, 120),
        createdAt: Number.isFinite(b.createdAt) ? Math.max(0, b.createdAt) : now,
        updatedAt: now,
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// History (latest 100 non-anonymous entries)
// ---------------------------------------------------------------------------

export async function loadHistoryFromCloud(uid: string): Promise<HistoryRecord[]> {
  const path = `users/${uid}/history`;
  try {
    const db = getDb();
    const q = query(
      collection(db, 'users', uid, 'history'),
      orderBy('visitedAt', 'desc'),
      limit(MAX_SYNC_HISTORY)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        title: String(data.title ?? ''),
        url: String(data.url ?? ''),
        visitedAt: Number(data.visitedAt ?? Date.now()),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function pushHistoryEntryToCloud(uid: string, entry: HistoryRecord): Promise<void> {
  if (!isValidFirestoreDocId(entry.id)) return;
  const path = `users/${uid}/history/${entry.id}`;
  try {
    const db = getDb();
    await setDoc(doc(db, 'users', uid, 'history', entry.id), {
      ownerId: uid,
      id: entry.id,
      title: (entry.title || entry.url).slice(0, 300),
      url: entry.url.slice(0, 2048),
      visitedAt: Number.isFinite(entry.visitedAt) ? Math.max(0, entry.visitedAt) : Date.now(),
      createdAt: Number.isFinite(entry.visitedAt) ? Math.max(0, entry.visitedAt) : Date.now(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearHistoryInCloud(uid: string): Promise<void> {
  const path = `users/${uid}/history`;
  try {
    const db = getDb();
    const snap = await getDocs(collection(db, 'users', uid, 'history'));
    const batch = writeBatch(db);
    for (const d of snap.docs) {
      batch.delete(d.ref);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Calendar
// ---------------------------------------------------------------------------

export async function loadCalendarFromCloud(uid: string): Promise<CalendarEvent[]> {
  const path = `users/${uid}/calendar`;
  try {
    const db = getDb();
    const snap = await getDocs(collection(db, 'users', uid, 'calendar'));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        title: String(data.title ?? ''),
        date: String(data.date ?? ''),
        startTime: typeof data.startTime === 'string' ? data.startTime : undefined,
        endTime: typeof data.endTime === 'string' ? data.endTime : undefined,
        allDay: Boolean(data.allDay),
        color: (data.color as CalendarEvent['color']) ?? 'indigo',
        location: typeof data.location === 'string' ? data.location : undefined,
        notes: typeof data.notes === 'string' ? data.notes : undefined,
        createdAt: Number(data.createdAt ?? Date.now()),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCalendarEventToCloud(uid: string, event: CalendarEvent): Promise<void> {
  if (!isValidFirestoreDocId(event.id)) return;
  const path = `users/${uid}/calendar/${event.id}`;
  try {
    const db = getDb();
    const now = Date.now();
    const payload: Record<string, unknown> = {
      ownerId: uid,
      id: event.id,
      title: event.title.slice(0, 200) || 'Událost',
      date: event.date,
      color: event.color,
      allDay: Boolean(event.allDay),
      createdAt: Number.isFinite(event.createdAt) ? Math.max(0, event.createdAt) : now,
      updatedAt: now,
    };
    if (event.startTime) payload.startTime = event.startTime.slice(0, 10);
    if (event.endTime) payload.endTime = event.endTime.slice(0, 10);
    if (event.location) payload.location = event.location.slice(0, 300);
    if (event.notes) payload.notes = event.notes.slice(0, 4000);
    await setDoc(doc(db, 'users', uid, 'calendar', event.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCalendarEventFromCloud(uid: string, eventId: string): Promise<void> {
  if (!isValidFirestoreDocId(eventId)) return;
  const path = `users/${uid}/calendar/${eventId}`;
  try {
    const db = getDb();
    await deleteDoc(doc(db, 'users', uid, 'calendar', eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Raven Drive
// ---------------------------------------------------------------------------

export async function loadDriveFromCloud(uid: string): Promise<DriveItem[]> {
  const path = `users/${uid}/drive`;
  try {
    const db = getDb();
    const snap = await getDocs(collection(db, 'users', uid, 'drive'));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        name: String(data.name ?? 'Bez názvu'),
        kind: (data.kind as DriveItem['kind']) ?? 'file',
        parentId: typeof data.parentId === 'string' ? data.parentId : null,
        mimeType: String(data.mimeType ?? 'application/octet-stream'),
        sizeBytes: Number(data.sizeBytes ?? 0),
        starred: Boolean(data.starred),
        trashed: Boolean(data.trashed),
        createdAt: Number(data.createdAt ?? Date.now()),
        updatedAt: Number(data.updatedAt ?? Date.now()),
        textContent: typeof data.textContent === 'string' ? data.textContent : undefined,
        hasBlob: Boolean(data.hasBlob),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveDriveItemToCloud(uid: string, item: DriveItem): Promise<void> {
  const payload = sanitizeDriveItemForCloud(uid, item);
  if (!payload) return;
  const path = `users/${uid}/drive/${item.id}`;
  try {
    const db = getDb();
    await setDoc(doc(db, 'users', uid, 'drive', item.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDriveItemFromCloud(uid: string, itemId: string): Promise<void> {
  if (!isValidFirestoreDocId(itemId)) return;
  const path = `users/${uid}/drive/${itemId}`;
  try {
    const db = getDb();
    await deleteDoc(doc(db, 'users', uid, 'drive', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
