export interface StoredGeneratedImage {
  id: string;
  prompt: string;
  enhancedPrompt: string;
  style: string;
  aspectRatio: string;
  seed: number;
  width: number;
  height: number;
  imageDataUrl: string;
  createdAt: number;
}

const DB_NAME = 'raven_ai_images_v1';
const STORE_NAME = 'images';
const MAX_STORED_IMAGES = 24;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB není k dispozici.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Chyba databáze obrázků.'));
  });
}

export async function saveGeneratedImage(entry: StoredGeneratedImage): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    // Trim oldest entries beyond cap
    const all = await loadGeneratedImages();
    if (all.length > MAX_STORED_IMAGES) {
      const toRemove = all.slice(MAX_STORED_IMAGES);
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const old of toRemove) store.delete(old.id);
    }
    db.close();
  } catch {
    // Ignore IndexedDB quota errors safely
  }
}

export async function loadGeneratedImages(): Promise<StoredGeneratedImage[]> {
  try {
    const db = await openDb();
    const list = await new Promise<StoredGeneratedImage[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as StoredGeneratedImage[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return list.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

export async function deleteGeneratedImage(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}
