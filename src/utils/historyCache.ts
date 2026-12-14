import type { HistoryItem } from '../types/narration';

const DB_NAME = 'avaa-studio-history';
const DB_VERSION = 1;
const STORE_NAME = 'narrations';
const MAX_STORED_HISTORY = 36;

interface StoredHistoryRecord {
  id: string;
  item: Omit<HistoryItem, 'audioUrl'>;
  wavBlob: Blob;
}

function openHistoryDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadPersistedHistory(): Promise<HistoryItem[]> {
  try {
    const db = await openHistoryDb();
    const records = await new Promise<StoredHistoryRecord[]>((resolve, reject) => {
      const req = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as StoredHistoryRecord[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    records.sort((a, b) => (b.item?.createdAt ?? 0) - (a.item?.createdAt ?? 0));
    return records
      .filter((r) => Boolean(r?.item && r?.wavBlob))
      .map((r) => ({
        ...r.item,
        audioUrl: URL.createObjectURL(r.wavBlob),
      }));
  } catch {
    return [];
  }
}

export async function saveHistoryEntryToIdb(item: HistoryItem): Promise<void> {
  try {
    const wavBlob = await (await fetch(item.audioUrl)).blob();
    const db = await openHistoryDb();
    const { audioUrl: _ignored, ...metadata } = item;
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put({
        id: item.id,
        item: metadata,
        wavBlob,
      });
      const allReq = store.getAll();
      allReq.onsuccess = () => {
        const all = (allReq.result as StoredHistoryRecord[]) ?? [];
        if (all.length > MAX_STORED_HISTORY) {
          all.sort((a, b) => (b.item?.createdAt ?? 0) - (a.item?.createdAt ?? 0));
          for (const extra of all.slice(MAX_STORED_HISTORY)) {
            store.delete(extra.id);
          }
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage quota or offline DB failures
  }
}

export async function deleteHistoryEntryFromIdb(id: string): Promise<void> {
  try {
    const db = await openHistoryDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}

export async function clearAllHistoryInIdb(): Promise<void> {
  try {
    const db = await openHistoryDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}
