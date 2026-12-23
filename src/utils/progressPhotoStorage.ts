/**
 * Gelişim fotoğraflarını gizlilik ve Firestore kota sınırları gereği
 * yalnızca kullanıcının kendi cihazında (IndexedDB) saklar.
 * Firestore'da sadece tarih, poz, kilo ve not metaverisi tutulur.
 */

const DB_NAME = 'akin_fitness_progress_photos_v1';
const STORE_NAME = 'photos';
const FALLBACK_PREFIX = 'af_progress_photo_';

function openPhotoDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveProgressPhotoDataUrl(
  photoKey: string,
  dataUrl: string
): Promise<boolean> {
  const db = await openPhotoDb();
  if (db) {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(dataUrl, photoKey);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  try {
    localStorage.setItem(`${FALLBACK_PREFIX}${photoKey}`, dataUrl);
    return true;
  } catch {
    return false;
  }
}

export async function loadProgressPhotoDataUrl(
  photoKey: string
): Promise<string | null> {
  const db = await openPhotoDb();
  if (db) {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(photoKey);
        req.onsuccess = () =>
          resolve(typeof req.result === 'string' ? req.result : null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  try {
    return localStorage.getItem(`${FALLBACK_PREFIX}${photoKey}`);
  } catch {
    return null;
  }
}

export async function deleteProgressPhotoDataUrl(
  photoKey: string
): Promise<void> {
  const db = await openPhotoDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(photoKey);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
    return;
  }

  try {
    localStorage.removeItem(`${FALLBACK_PREFIX}${photoKey}`);
  } catch {
    // ignore storage errors
  }
}
