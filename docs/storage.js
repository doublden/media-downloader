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

// A prior download may contain only slide 02. Check the whole prefix before
// writing slide 01. This looks up one metadata key without reading any blobs.
export async function hasGroup(prefix) {
  const range = IDBKeyRange.bound(prefix + '-', prefix + '-\uffff');
  return (await transact('metadata', 'readonly', tx =>
    tx.objectStore('metadata').getKey(range))) !== undefined;
}

export async function listFiles() {
  const entries = await transact('metadata', 'readonly', tx => tx.objectStore('metadata').getAll());
  // Latest batches first. Keep numbered slides in publication order even
  // after a reload. Legacy names are standalone records and never rewritten.
  const groups = new Map();
  for (const entry of entries.sort((a, b) => b.date - a.date)) {
    const match = /^(post-[a-z0-9_.]+-cloudload-\d+)-\d{2}\.[a-z0-9]+$/i.exec(entry.name);
    const key = match?.[1] ?? entry.name;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(entry);
  }
  return Array.from(groups.values()).flatMap(group =>
    group.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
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
