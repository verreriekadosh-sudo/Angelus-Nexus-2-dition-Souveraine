/**
 * Apex Storage Engine (IndexedDB)
 * Pont de mémoire constant pour les assets média et l'état global du système.
 */
const DB_NAME = 'VisionAngelusApexDB_v5';
const MEDIA_STORE = 'media_assets';
const STATE_STORE = 'system_state';

let dbInstance: IDBDatabase | null = null;

export async function initDB(): Promise<IDBDatabase> {
  if (dbInstance) return dbInstance;

  return new Promise((resolve, reject) => {
    // Timeout de sécurité : si DB ne répond pas en 3s, on rejette
    const timeout = setTimeout(() => {
      reject(new Error("Timeout IndexedDB : Le moteur de stockage est verrouillé."));
    }, 3000);

    try {
      const request = indexedDB.open(DB_NAME, 4); 

      request.onupgradeneeded = (event) => {
        const db = request.result;
        if (!db.objectStoreNames.contains(MEDIA_STORE)) {
          db.createObjectStore(MEDIA_STORE);
        }
        if (!db.objectStoreNames.contains(STATE_STORE)) {
          db.createObjectStore(STATE_STORE);
        }
      };

      request.onsuccess = () => {
        clearTimeout(timeout);
        dbInstance = request.result;
        resolve(dbInstance);
      };

      request.onerror = () => {
        clearTimeout(timeout);
        reject(request.error);
      };

      request.onblocked = () => {
        console.warn("L'accès à la base de données est bloqué par une autre instance.");
        // On ne rejette pas forcément ici, mais on prévient
      };

    } catch (e) {
      clearTimeout(timeout);
      reject(e);
    }
  });
}

// Fallback en mémoire si IndexedDB échoue
const memoryState: Record<string, any> = {};

export async function saveMedia(id: string, blob: Blob | Uint8Array) {
  try {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, 'readwrite');
      tx.objectStore(MEDIA_STORE).put(blob, id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    console.error("Storage Error (Media):", e);
  }
}

export async function getMedia(id: string): Promise<Blob | Uint8Array | null> {
  try {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, 'readonly');
      const request = tx.objectStore(MEDIA_STORE).get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  } catch (e) {
    return null;
  }
}

export async function saveSystemState(key: string, data: any) {
  try {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STATE_STORE, 'readwrite');
      tx.objectStore(STATE_STORE).put(data, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    console.error("State Save Error:", e);
    memoryState[key] = data; // Fallback mémoire
  }
}

export async function loadSystemState(key: string): Promise<any | null> {
  try {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STATE_STORE, 'readonly');
      const request = tx.objectStore(STATE_STORE).get(key);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  } catch (e) {
    console.warn("Storage Load Error, using memory fallback:", e);
    return memoryState[key] || null;
  }
}

export async function clearAllMedia() {
  try {
    const db = await initDB();
    const tx = db.transaction(MEDIA_STORE, 'readwrite');
    tx.objectStore(MEDIA_STORE).clear();
  } catch (e) {
    console.error(e);
  }
}