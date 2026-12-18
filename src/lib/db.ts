const DB_NAME = 'workspace-os-files';
const VERSION = 2;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('blobs')) db.createObjectStore('blobs');
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

function run<T>(store: 'blobs' | 'kv', mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    db =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(store, mode);
        const req = fn(tx.objectStore(store));
        tx.oncomplete = () => resolve(req.result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }),
  );
}

export const putBlob = (id: string, blob: Blob) => run<IDBValidKey>('blobs', 'readwrite', s => s.put(blob, id));
export const getBlob = (id: string) => run<Blob | undefined>('blobs', 'readonly', s => s.get(id));
export const deleteBlob = (id: string) => run<undefined>('blobs', 'readwrite', s => s.delete(id));
export const kvGet = <T>(key: string) => run<T | undefined>('kv', 'readonly', s => s.get(key));
export const kvSet = (key: string, value: unknown) => run<IDBValidKey>('kv', 'readwrite', s => s.put(value, key));
