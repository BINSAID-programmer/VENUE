import type { StudyDocument } from './extractDocText';

/**
 * Keeps the student's documents on THIS device (IndexedDB) so they do not
 * have to be uploaded again for every Study session. Nothing is sent anywhere.
 */
const DB = 'venue-study-docs';
const STORE = 'docs';
export const MAX_SAVED_DOCS = 12;

export interface SavedDoc extends StudyDocument {
  savedAt: number;
}

const open = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const run = async <T,>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => { db.close(); resolve(req.result); };
    tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
  });
};

export async function listSavedDocs(): Promise<SavedDoc[]> {
  try {
    const all = (await run('readonly', (s) => s.getAll() as IDBRequest<SavedDoc[]>)) || [];
    return all.sort((a, b) => b.savedAt - a.savedAt);
  } catch {
    return [];
  }
}

export async function saveDoc(doc: StudyDocument): Promise<void> {
  try {
    await run('readwrite', (s) => s.put({ ...doc, savedAt: Date.now() }));
    const all = await listSavedDocs();
    for (const old of all.slice(MAX_SAVED_DOCS)) await deleteSavedDoc(old.id);
  } catch {
    /* storage unavailable or full: the document still works for this session */
  }
}

export async function deleteSavedDoc(id: string): Promise<void> {
  try {
    await run('readwrite', (s) => s.delete(id));
  } catch {
    /* ignore */
  }
}
