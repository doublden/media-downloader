// Keep the history lightweight even when it contains large videos.
const stores = ['metadata', 'files'];

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('cloudload-downloads', 1);
    let blocked = false;
    request.onblocked = () => {
      blocked = true;
      reject(new DOMException('Database upgrade blocked', 'InvalidStateError'));
    };
    request.onupgradeneeded = () => {
      if (blocked) return request.transaction.abort();
      request.result.createObjectStore('metadata', { keyPath: 'name' });
      request.result.createObjectStore('files');
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      if (blocked) return db.close();
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

// Queue requests synchronously and wait for commit, including any quota errors.
async function transact(scope, mode, enqueue) {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(scope, mode);
      tx.onabort = () => reject(tx.error ?? new DOMException('Transaction aborted', 'AbortError'));
      try {
        const request = enqueue(tx);
        tx.oncomplete = () => resolve(request?.result);
      } catch (error) {
        tx.abort();
        reject(error);
      }
    });
  } finally {
    db.close();
  }
}

export function addFile({ name, blob }) {
  return transact(stores, 'readwrite', tx => {
    tx.objectStore('metadata').add({ name, size: blob.size, type: blob.type, date: Date.now() });
    tx.objectStore('files').add(blob, name);
  });
}

export async function listFiles() {
  const entries = await transact('metadata', 'readonly', tx => tx.objectStore('metadata').getAll());
  return entries.sort((a, b) => b.date - a.date);
}

export async function readFile(name) {
  const blob = await transact('files', 'readonly', tx => tx.objectStore('files').get(name));
  if (blob === undefined) throw new DOMException('File not found', 'NotFoundError');
  return { name, blob };
}

export function deleteFile(name) {
  return transact(stores, 'readwrite', tx => {
    tx.objectStore('metadata').delete(name);
    tx.objectStore('files').delete(name);
  });
}
