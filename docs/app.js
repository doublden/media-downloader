import { clipboardMedia, download, instagramLink } from './media.js';
import { addFile, listFiles, readFile, deleteFile } from './storage.js';
import { strings } from './strings.js';

const el = id => document.getElementById(id);
const settings = el('settings'), folder = el('downloads');
const scheme = matchMedia('(prefers-color-scheme: dark)');
let running = false, controller, current, message, statusCode, lastProgress, shareFailed;
let language, t;
let igNote;

function preference(id, fallback) {
  let value;
  try { value = localStorage.getItem('cloudload.' + id); } catch {}
  const select = el(id);
  select.value = [...select.options].some(o => o.value === value) ? value : fallback;
  select.onchange = () => {
    try { localStorage.setItem('cloudload.' + id, select.value); } catch {}
    render();
  };
}

function formatSize(n) {
  const index = n < 1000 ? 0 : n < 1e6 ? 1 : 2;
  return (n / 1000 ** index).toLocaleString(language, { maximumFractionDigits: 1 }) + ' ' + t.bytes[index];
}

function progress(received, total) {
  lastProgress = [received, total];
  if (total) {
    const percent = Math.floor(received * 100 / total);
    el('meter').value = percent;
    el('amount').textContent = percent + '% · ' + formatSize(received) + ' / ' + formatSize(total);
  } else {
    el('meter').removeAttribute('value');
    el('amount').textContent = received ? formatSize(received) : '';
  }
}

function render() {
  const root = document.documentElement;
  const theme = el('theme').value;
  root.dataset.mode = theme === 'system' ? (scheme.matches ? 'dark' : 'light') : theme;
  el('theme-color').content = root.dataset.mode === 'dark' ? '#0c1427' : '#eff6ff';
  language = root.lang = el('language').value;
  t = strings[language];
  document.querySelectorAll('[data-i]').forEach(node => { node.textContent = t[node.dataset.i]; });
  el('preferences').setAttribute('aria-label', t.settings);
  el('folder').setAttribute('aria-label', t.downloads);
  el('meter').setAttribute('aria-label', t.progress);
  el('url').setAttribute('aria-label', t.url);
  el('action').textContent = running ? t.busy : t.paste;
  el('message').textContent = (t[message] || '') + (statusCode ? ' ' + statusCode : '');
  el('shareHint').textContent = shareFailed ? t.shareError : '';
  if (lastProgress) progress(...lastProgress);
  if (current) el('summary').textContent = current.name.split('.').pop().toUpperCase() + ' · ' + formatSize(current.blob.size);
  el('igHint').textContent = t[message + 'Hint'] || '';
  el('igNote').textContent = t[igNote] || '';
  el('igPaste').hidden = !navigator.clipboard?.read;
  for (const id of ['bubble', 'enter', 'sample', 'folder', 'igPaste']) el(id).disabled = running;
}

function show(view, key, code) {
  message = key;
  statusCode = code;
  shareFailed = false;
  lastProgress = null;
  el('feedback').hidden = !key;
  if (view !== 'instagram') el('igOpen').removeAttribute('href');
  igNote = null;
  for (const id of ['transfer', 'manual', 'result', 'instagram']) el(id).hidden = view !== id;
  document.body.classList.toggle('active', Boolean(key));
  render();
}

function releaseFile() {
  if (current) URL.revokeObjectURL(current.href);
  current = null;
  el('export').removeAttribute('href');
}

function result(file, saved) {
  releaseFile();
  const { name, blob } = file;
  current = { name, blob, href: URL.createObjectURL(blob) };
  el('export').href = current.href;
  el('export').download = name;
  el('share').hidden = true;
  if (navigator.canShare && navigator.share) {
    try {
      current.shareData = { files: [new File([blob], name, { type: blob.type })] };
      el('share').hidden = !navigator.canShare(current.shareData);
    } catch {}
  }
  show('result', saved ? 'ready' : 'temporary');
}

function manual(key = 'manual', code) {
  show('manual', key, code);
  if (!settings.open) el('url').focus({ preventScroll: true });
}

async function start(raw) {
  if (running) return;
  running = true;
  releaseFile();
  el('url').value = '';
  if (raw === undefined) {
    show(null, 'reading');
    try { raw = await navigator.clipboard.readText(); } catch { raw = ''; }
    if (!raw.trim() || !/^https?:\/\//i.test(raw.trim())) {
      running = false;
      return manual();
    }
  }
  let publication;
  try { publication = instagramLink(raw); }
  catch {
    running = false;
    return manual('invalid');
  }
  if (publication) {
    running = false;
    el('igOpen').href = publication.href;
    return show('instagram', publication.kind);
  }
  controller = new AbortController();
  el('cancel').disabled = false;
  show('transfer', 'connecting');
  progress(0, null);
  let file;
  try {
    file = await download(raw, {
      signal: controller.signal,
      onProgress(received, total) {
        if (message !== 'busy') {
          message = 'busy';
          el('message').textContent = t.busy;
        }
        progress(received, total);
      }
    });
  } catch (error) {
    running = false;
    if (error.name === 'AbortError') show(null, null);
    else manual(Object.hasOwn(t, error.code) ? error.code : 'network', error.status);
    return;
  } finally {
    controller = null;
  }

  await storeFile(file);
}

async function storeFile(file) {
  show(null, 'storing');
  let saved = false;
  try { await addFile(file); saved = true; } catch { /* Keep the file available for export. */ }
  running = false;
  result(file, saved);
}

el('igPaste').onclick = async () => {
  if (running) return;
  running = true;
  igNote = 'reading';
  render();
  try {
    const file = await clipboardMedia(await navigator.clipboard.read());
    await storeFile(file);
  } catch (error) {
    running = false;
    igNote = error.code === 'tooLarge' ? 'tooLarge' : 'clipboardEmpty';
    render();
  }
};

el('bubble').onclick = () => start();
el('manual').onsubmit = event => { event.preventDefault(); el('url').blur(); start(el('url').value); };
el('cancel').onclick = () => { el('cancel').disabled = true; controller?.abort(); };
el('share').onclick = async () => {
  const file = current;
  try { await navigator.share(file.shareData); }
  catch (error) {
    if (file === current && error.name !== 'AbortError') {
      shareFailed = true;
      render();
    }
  }
};
el('preferences').onclick = () => settings.showModal();
el('enter').onclick = () => { settings.close(); manual(); };
el('sample').onclick = () => { settings.close(); start(new URL('./icons/512.png', document.baseURI).href); };
for (const dialog of [settings, folder]) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  };
}

function entry({ name, date, size }) {
  const row = document.createElement('li');
  const open = document.createElement('button'), remove = document.createElement('button');
  const detail = document.createElement('span');
  open.textContent = name;
  detail.className = 'detail';
  detail.textContent = formatSize(size) + ' · ' + new Date(date).toLocaleString(language, {dateStyle:'short', timeStyle:'short'});
  open.append(detail);
  open.onclick = async () => {
    try {
      const file = await readFile(name);
      if (!folder.open || running) return;
      folder.close();
      result(file, true);
    } catch (error) {
      el('listNote').textContent = error.name === 'NotFoundError' ? t.missing : t.dbError;
    }
  };
  remove.className = 'remove';
  remove.setAttribute('aria-label', t.remove + ' ' + name);
  remove.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14M10 10v7m4-7v7"/></svg>';
  remove.onclick = async () => {
    if (!confirm(t.confirm)) return;
    try {
      await deleteFile(name);
      if (current?.name === name) { releaseFile(); show(null, null); }
      await refresh();
    } catch { el('listNote').textContent = t.dbError; }
  };
  row.append(open, remove);
  return row;
}

async function refresh() {
  el('files').replaceChildren();
  el('listNote').textContent = '…';
  try {
    const files = await listFiles();
    el('listNote').textContent = files.length ? t.listNote : t.noFiles;
    el('files').replaceChildren(...files.map(entry));
  } catch { el('listNote').textContent = t.dbError; }
}
el('folder').onclick = () => { folder.showModal(); refresh(); };
preference('theme', 'system');
preference('language', navigator.language.startsWith('ru') ? 'ru' : 'en');
scheme.addEventListener('change', render);
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
