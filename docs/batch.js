import { checkAbort, MAX_BYTES, numericId } from './media.js';

// The meter measures files. A fraction is only available when this item's length is exact.
export function meter({ processed, count, received, total }) {
  return total > 0 ? Math.floor(100 * (processed + received / total) / count) : null;
}

// addFile commits both stores atomically. Do not replace an earlier download, even
// when two tabs save the same publication at the same time.
async function commit(file, save, identity) {
  for (let attempt = 0; ; attempt++) {
    if (identity.retry) file.name = file.name.replace(/-cloudload-\d+/, '-cloudload-' + identity.retry);
    try { await save(file); return; }
    catch (error) {
      if (error.name !== 'ConstraintError' || attempt >= 3) throw error;
      identity.retry = numericId();
    }
  }
}

export async function receive(readers, { signal, save, hasGroup, preview, update = () => {} }) {
  const files = [], identity = {};
  let saved = 0, bytes = 0, processed = 0, failure, interrupted = false;
  const count = readers.length;
  for (const read of readers) {
    if (signal.aborted) break;
    const progress = (received, total) => update({ processed, count, saved, bytes, received, total });
    progress(0, null);
    let file, stage = 'transferFailed';
    try {
      file = await read(progress);
      checkAbort(signal);
      stage = 'previewFailed';
      if (preview) await preview(file.blob, signal);
      checkAbort(signal);
    } catch (error) {
      if (signal.aborted || error.name === 'AbortError') { interrupted = true; break; }
      failure ??= { error, stage };
      processed++;
      if (['forbidden','rate','signin','offline','pair','expired'].includes(error.code)) break;
      continue;
    }
    // Do not label a verified file as persisted until IndexedDB commits.
    try {
      if (count > 1 && !saved && hasGroup) {
        const group = file.name.replace(/-\d{2}\.[a-z0-9]+$/i, '');
        if (await hasGroup(group)) identity.retry = numericId();
        if (signal.aborted) break;
      }
      await commit(file, save, identity);
      saved++;
    } catch {
      files.push({ ...file, temporary: true });
      bytes += file.blob.size;
      processed++;
      break;
    }
    bytes += file.blob.size;
    files.push({ ...file, size: file.blob.size, type: file.blob.type });
    // Large batches should not keep every original blob live in the page.
    if (bytes > MAX_BYTES) for (const entry of files) entry.blob = null;
    processed++;
  }
  return { files, saved, bytes, count, processed, failure, cancelled: signal.aborted || interrupted };
}
