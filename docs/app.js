import { clipboardMedia, download } from './media.js';
import { publicationLink, sharedLink } from './links.js';
import { addFile, hasGroup, listFiles, readFile, deleteFile } from './storage.js';
import { sourceClient, checkPreview } from './cobalt.js';
import { strings } from './strings.js';
import { receive, meter } from './batch.js';
import { bundle, downloadCopy, sharePayload, touchApple } from './export.js';

const el = id => document.getElementById(id);
const settings = el('settings'), folder = el('downloads');
const scheme = matchMedia('(prefers-color-scheme: dark)');
const apple = touchApple();
let running = false, controller, current, message, statusCode, lastProgress;
let language, t, igNote, selection, exporting = false;
const resolvePublication = sourceClient({ askPin: () => prompt(t.pinPrompt) });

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

function progress(state) {
  lastProgress = state;
  const { received, total, processed, count, bytes } = state;
  const percent = meter(state);
  if (percent === null) el('meter').removeAttribute('value');
  else el('meter').value = percent;
  el('percent').textContent = percent === null ? '' : percent + '%';
  el('amount').textContent = formatSize(received) + (total ? ' / ' + formatSize(total) : '');
  el('batch').textContent = count > 1 ?
    t.processed + ' ' + processed + '/' + count + ' · ' + t.received + ' ' + formatSize(bytes + received) : '';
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
  if (lastProgress) progress(lastProgress);
  if (current) {
    const { files, saved, bytes, count, payload, hint, fallback, failure } = current;
    const multiple = files.length > 1;
    const native = apple && payload;
    const noShare = apple && !payload;
    const detail = count > 1 ? t.readyCount + ' ' + saved + '/' + count :
      files[0].name.split('.').pop().toUpperCase();
    el('summary').textContent = detail + ' · ' + formatSize(bytes);
    el('export').textContent = multiple ? t.saveMany : t.save;
    el('export').hidden = Boolean(noShare && !current.zipPayload && !exporting);
    el('share').hidden = apple || !payload;
    el('fallback').hidden = !fallback && !(noShare && !current.zipPayload && !exporting);
    el('fallback').textContent = multiple ? t.zip : apple ? t.browserCopy : t.saveCopy;
    const note = hint || (native ? 'appleHint' : noShare ?
      (multiple ? 'groupUnsupported' : 'shareUnsupported') : multiple ? 'zipHint' : '');
    el('shareHint').textContent = [failure && t[reason(failure.error, failure.stage)], t[note]].filter(Boolean).join(' ');
  }
  el('igHint').textContent = t[message + 'Hint'] || '';
  el('igNote').textContent = t[igNote] || '';
  el('igPaste').hidden = !navigator.clipboard?.read;
  for (const id of ['bubble', 'enter', 'sample', 'folder', 'igPaste']) el(id).disabled = running || exporting;
  for (const id of ['export','share','fallback']) el(id).disabled = exporting;
}

function show(view, key, code) {
  message = key;
  statusCode = code;
  lastProgress = null;
  el('feedback').hidden = !key;
  if (view !== 'instagram') el('igOpen').removeAttribute('href');
  igNote = null;
  for (const id of ['transfer', 'manual', 'result', 'instagram']) el(id).hidden = view !== id;
  document.body.classList.toggle('active', Boolean(key));
  render();
}

function reason(error, stage) {
  return Object.hasOwn(t, error.code) && error.code !== 'network' ? error.code : stage;
}

function manual(key = 'manual', code) {
  current = null;
  show('manual', key, code);
  if (!settings.open) el('url').focus({ preventScroll: true });
}

async function exportCurrent(mode) {
  if (!current || exporting) return;
  const job = current;
  exporting = true;
  job.hint = null;
  try {
    if (mode === 'share' && (job.payload || job.zipPayload)) {
      // No awaits before share. Its return value does not confirm a Photos save.
      const result = navigator.share(job.payload || job.zipPayload);
      render();
      await result;
    } else if (job.files.length === 1) {
      downloadCopy(job.files[0]);
    } else {
      job.hint = 'bulk';
      render();
      const zip = job.zip ??= await bundle(job.files, readFile);
      if (apple && !job.payload) job.zipPayload = sharePayload([zip]);
      job.hint = apple ? 'groupUnsupported' : 'zipHint';
      if (mode !== 'prepare') downloadCopy(zip);
    }
  } catch (error) {
    if (error.name !== 'AbortError') {
      job.hint = mode === 'share' ? 'shareError' : 'exportFailed';
      job.fallback = mode === 'share' && apple;
    }
  } finally {
    exporting = false;
    render();
  }
}

function finish(outcome) {
  running = false;
  const { files, count, saved, cancelled } = outcome;
  current = { ...outcome, payload: sharePayload(files) };
  const temporary = saved < files.length;
  const partial = files.length < count;
  show('result', temporary ? 'temporary' : cancelled ? 'stopped' : partial ? 'partial' :
    count > 1 ? 'batchReady' : 'ready');
  if (apple && !current.payload && files.length > 1) return exportCurrent('prepare');
  if (cancelled || partial) return;
  if (!apple) return exportCurrent('download');
  if (current.payload && navigator.userActivation?.isActive) return exportCurrent('share');
}

async function start(raw) {
  if (running || exporting) return;
  running = true;
  current = null;
  el('url').value = '';
  if (raw === undefined) {
    show(null, 'reading');
    try { raw = sharedLink(await navigator.clipboard.readText()); } catch { raw = ''; }
    if (!raw) {
      running = false;
      return manual();
    }
  }
  let publication;
  try {
    raw = sharedLink(raw) || raw;
    publication = publicationLink(raw);
  } catch (error) {
    running = false;
    return manual(reason(error, 'invalid'));
  }
  controller = new AbortController();
  const { signal } = controller;
  el('cancel').disabled = false;
  show('transfer', publication ? 'resolving' : 'connecting');
  progress({ received: 0, total: null, count: 1, processed: 0, bytes: 0 });
  let stage = publication ? 'resolveFailed' : 'network';
  let count = 0;
  try {
    const readers = publication ? await resolvePublication(publication, signal) :
      [onProgress => download(raw, { signal, onProgress })];
    count = readers.length;
    show('transfer', 'busy');
    const outcome = await receive(readers, {
      signal, save: addFile, hasGroup, preview: publication ? checkPreview : null, update: progress
    });
    if (outcome.files.length) return finish(outcome);
    if (outcome.cancelled) {
      running = false;
      return show(null, 'stopped');
    }
    stage = publication ? outcome.failure.stage : 'network';
    throw outcome.failure.error;
  } catch (error) {
    running = false;
    if (error.name === 'AbortError') return show(null, 'stopped');
    const key = reason(error, stage);
    const code = /^(?:HTTP )?\d{3}$/.test(error.status) ? error.status : '';
    if (!publication) return manual(key, code);
    el('igOpen').href = publication.href;
    el('igOpen').dataset.i = publication.service === 'instagram' ? 'igOpen' : 'sourceOpen';
    show('instagram', key, count > 1 ? '0/' + count : code);
  } finally {
    controller = null;
  }
}

el('igPaste').onclick = async () => {
  if (running || exporting) return;
  running = true;
  igNote = 'reading';
  render();
  try {
    const file = await clipboardMedia(await navigator.clipboard.read());
    const outcome = await receive([() => file], { signal: new AbortController().signal, save: addFile });
    return finish(outcome);
  } catch (error) {
    running = false;
    igNote = error.code === 'tooLarge' ? 'tooLarge' : 'clipboardEmpty';
    render();
  }
};

el('bubble').onclick = () => start();
el('manual').onsubmit = event => { event.preventDefault(); el('url').blur(); start(el('url').value); };
el('cancel').onclick = () => { el('cancel').disabled = true; controller?.abort(); };
el('share').onclick = () => exportCurrent('share');
// iOS never routes the primary action to a blob URL. A browser copy is an
// explicit secondary choice when the OS declines or cannot share the file.
el('export').onclick = () => {
  if (apple && !current?.payload && !current?.zipPayload) return;
  return exportCurrent(apple ? 'share' : 'download');
};
el('fallback').onclick = () => exportCurrent('download');
el('enter').onclick = () => { settings.close(); manual(); };
el('sample').onclick = () => { settings.close(); start(new URL('./icons/512.png', document.baseURI).href); };

// Safari may apply focus-visible to the first dialog button even for a tap.
let pointer = false;
document.addEventListener('pointerdown', () => { pointer = true; }, true);
document.addEventListener('keydown', () => {
  pointer = false;
  for (const dialog of [settings, folder]) dialog.classList.remove('pointer-open');
}, true);
function openDialog(dialog, event) {
  dialog.classList.toggle('pointer-open', pointer || event.detail > 0);
  dialog.showModal();
}
el('preferences').onclick = event => openDialog(settings, event);
for (const dialog of [settings, folder]) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclose = () => {
    dialog.classList.remove('pointer-open');
    if (dialog === folder) selection = null;
  };
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  };
}

function exportHistory(item) {
  if (selection !== item || !folder.open || !item.file) return;
  const payload = apple && sharePayload([item.file]);
  if (!apple) return downloadCopy(item.file, folder);
  if (!payload) {
    el('listNote').textContent = t.shareUnsupported + ' · ' + item.name;
    el('historyCopy').textContent = t.browserCopy;
    el('historyCopy').hidden = false;
    return;
  }
  if (item.sharing) return;
  item.sharing = true;
  const failed = error => {
    if (selection !== item || error.name === 'AbortError') return;
    el('listNote').textContent = t.repeat + ' · ' + item.name;
    el('historyCopy').textContent = t.browserCopy;
    el('historyCopy').hidden = false;
  };
  el('historyCopy').hidden = true;
  el('listNote').textContent = t.selected + ' · ' + item.name;
  try { return navigator.share(payload).catch(failed).finally(() => { item.sharing = false; }); }
  catch (error) { item.sharing = false; failed(error); }
}
el('historyCopy').onclick = () => {
  if (selection?.file && folder.open) downloadCopy(selection.file, folder);
};

function entry({ name, date, size }) {
  const row = document.createElement('li');
  const open = document.createElement('button'), remove = document.createElement('button');
  const detail = document.createElement('span');
  open.textContent = name;
  open.setAttribute('aria-pressed', 'false');
  detail.className = 'detail';
  detail.textContent = formatSize(size) + ' · ' + new Date(date).toLocaleString(language, {dateStyle:'short', timeStyle:'short'});
  open.append(detail);
  open.onclick = async () => {
    if (selection?.name === name && selection.file) return exportHistory(selection);
    if (selection) {
      selection.row.classList.remove('selected');
      selection.open.setAttribute('aria-pressed','false');
    }
    const item = selection = { name, open, row };
    row.classList.add('selected');
    open.setAttribute('aria-pressed','true');
    el('historyCopy').hidden = true;
    el('listNote').textContent = t.selected + ' · ' + name;
    try {
      item.file = await readFile(name);
      return exportHistory(item);
    } catch (error) {
      if (selection === item) el('listNote').textContent = error.name === 'NotFoundError' ? t.missing : t.dbError;
    }
  };
  remove.className = 'remove';
  remove.setAttribute('aria-label', t.remove + ' ' + name);
  remove.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14M10 10v7m4-7v7"/></svg>';
  remove.onclick = async () => {
    if (!confirm(t.confirm)) return;
    try {
      if (selection?.name === name) selection = null;
      await deleteFile(name);
      if (current?.files.some(file => file.name === name)) { current = null; show(null, null); }
      await refresh();
    } catch { el('listNote').textContent = t.dbError; }
  };
  row.append(open, remove);
  return row;
}

let refreshToken = 0;
async function refresh() {
  const token = ++refreshToken;
  selection = null;
  el('historyCopy').hidden = true;
  el('files').replaceChildren();
  el('listNote').textContent = '…';
  try {
    const files = await listFiles();
    if (token !== refreshToken || !folder.open) return;
    el('listNote').textContent = files.length ? t.listNote : t.noFiles;
    el('files').replaceChildren(...files.map(entry));
  } catch { el('listNote').textContent = t.dbError; }
}
el('folder').onclick = event => { openDialog(folder, event); return refresh(); };
preference('theme', 'system');
preference('language', navigator.language.startsWith('ru') ? 'ru' : 'en');
scheme.addEventListener('change', render);
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
