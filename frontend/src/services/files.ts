// Stores the original uploaded PDF in IndexedDB (localStorage is too small for binary files).
const DB = 'studyflow-files', STORE = 'files';
const open = () => new Promise<IDBDatabase>((res, rej) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(STORE);
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise<T>((res, rej) => { const q = fn(db.transaction(STORE, mode).objectStore(STORE)); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }).finally(() => db.close());
}
export const saveFile = (id: string, f: Blob) => run('readwrite', s => s.put(f, id)).then(() => undefined);
export const getFile = (id: string) => run<Blob | undefined>('readonly', s => s.get(id));
export const deleteFile = (id: string) => run('readwrite', s => s.delete(id)).then(() => undefined);
