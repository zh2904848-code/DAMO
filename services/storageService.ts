
const DB_NAME = 'AmzVisioDB';
const DB_VERSION = 1;
const STORES = {
  WORKSPACE: 'workspace',
  HISTORY: 'history',
  LIBRARY: 'library'
};

const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORES.WORKSPACE)) db.createObjectStore(STORES.WORKSPACE);
      if (!db.objectStoreNames.contains(STORES.HISTORY)) db.createObjectStore(STORES.HISTORY);
      if (!db.objectStoreNames.contains(STORES.LIBRARY)) db.createObjectStore(STORES.LIBRARY);
    };
  });
};

const saveToDB = async (storeName: string, key: string, data: any) => {
  try {
    const db = await initDB();
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.put(data, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    console.error(`Failed to save to ${storeName}:`, e);
  }
};

const loadFromDB = async (storeName: string, key: string) => {
  try {
    const db = await initDB();
    return new Promise<any>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    console.error(`Failed to load from ${storeName}:`, e);
    return null;
  }
};

export const storageService = {
  saveWorkspace: (data: any) => saveToDB(STORES.WORKSPACE, 'current', data),
  loadWorkspace: () => loadFromDB(STORES.WORKSPACE, 'current'),
  
  saveHistory: (data: any[]) => saveToDB(STORES.HISTORY, 'full_list', data),
  loadHistory: () => loadFromDB(STORES.HISTORY, 'full_list'),
  
  saveLibrary: (data: any[]) => saveToDB(STORES.LIBRARY, 'assets_list', data),
  loadLibrary: () => loadFromDB(STORES.LIBRARY, 'assets_list'),
};
