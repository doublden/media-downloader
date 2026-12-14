import { identifyExtra, extraExtensions } from './extra-media.js';

// This version holds the finished file locally; never buffer unbounded input.
export const MAX_BYTES = 100_000_000;

export class MediaError extends Error {
  constructor(code, status) {
    super(code);
    this.code = code;
    if (status) this.status = status;
  }
}

const loopback = host => ['localhost', '127.0.0.1', '[::1]'].includes(host);

function safeURL(raw) {
  const text = typeof raw === 'string' ? raw.trim() : '';
  if (!/^https?:\/\/[^/?#]/i.test(text) || /[\s\\\x00-\x1f\x7f]/.test(text)) {
    throw new MediaError('invalid');
  }
  let url;
  try { url = new URL(text); } catch { throw new MediaError('invalid'); }
  const host = url.hostname.replace(/\.+$/, '');
  if (!host || url.username || url.password) throw new MediaError('invalid');
  if (url.protocol !== 'https:' &&
      !(loopback(host) && (!globalThis.location || loopback(location.hostname)))) {
    throw new MediaError('invalid');
  }
  url.hash = '';
  return url;
}

// Only recognized permalink shapes may reach the local resolver. Drop tracking parameters.
export function instagramLink(raw) {
  const url = safeURL(raw);
  const host = url.hostname.replace(/\.+$/, '');
  if (!/^(?:(?:www|m)\.)?(?:instagram\.com|instagr\.am)$/.test(host) || url.port) return null;
  const path = url.pathname;
  const story = /^\/stories\/([a-zA-Z0-9_.]{1,30})\/(\d{1,24})\/?$/.exec(path);
  const post = /^\/(?:[a-zA-Z0-9_.]{1,30}\/)?(p|reel|reels|tv)\/([a-zA-Z0-9_-]{1,32})\/?$/.exec(path);
  const base = 'https://www.instagram.com/';
  if (story && story[1].toLowerCase() !== 'highlights') {
    return { kind: 'story', href: base + 'stories/' + story[1] + '/' + story[2] + '/' };
  }
  const share = /^\/share\/(?:(p|reel)\/)?([A-Za-z0-9_-]{1,16})\/?$/.exec(path);
  if (share) return { kind: share[1] === 'reel' ? 'reel' : 'post', href: base + 'share/' + share[2] + '/' };
  if (!post) return null;
  const type = post[1] === 'reels' ? 'reel' : post[1];
  const link = new URL(type + '/' + post[2] + '/', base);
  const slide = url.searchParams.get('img_index');
  if (type === 'p' && /^[1-9]\d?$/.test(slide)) link.searchParams.set('img_index', slide);
  return { kind: type === 'reel' ? 'reel' : 'post', href: link.href };
}

export function parseLink(raw) {
  const url = safeURL(raw);
  const host = url.hostname.replace(/\.+$/, '');
  if (/(^|\.)(instagram\.com|instagr\.am)$/.test(host)) throw new MediaError('instagram');
  if (/(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be|googlevideo\.com)$/.test(host)) {
    throw new MediaError('youtube');
  }
  return url;
}

const ascii = (bytes, start, count) => String.fromCharCode(...bytes.subarray(start, start + count));
const bytesAt = async (blob, start, count) =>
  new Uint8Array(await blob.slice(start, start + count).arrayBuffer());

// Walk only box headers, skipping the payload (especially large mdat boxes).
// A generic ISO base media signature alone also matches audio-only files.
async function verifyVideo(blob) {
  let boxes = 0, video = false, payload = false;
  const child = { root: 'moov', moov: 'trak', trak: 'mdia' };
  async function scan(parent, pos, end) {
    while (pos < end) {
      if (++boxes > 4096 || end - pos < 8) throw new MediaError('format');
      const head = await bytesAt(blob, pos, 28);
      const view = new DataView(head.buffer);
      const type = ascii(head, 4, 4);
      let size = view.getUint32(0), header = 8;
      if (size === 1) {
        header = 16;
        if (head.length < header) throw new MediaError('incomplete');
        size = Number(view.getBigUint64(8));
      } else if (!size) size = end - pos;
      if (size < header) throw new MediaError('format');
      if (pos + size > end) throw new MediaError('incomplete');
      if (type === child[parent]) await scan(type, pos + header, pos + size);
      if (parent === 'root' && type === 'mdat' && size > header) payload = true;
      if (parent === 'mdia' && type === 'hdlr' && size >= header + 12 &&
          ascii(head, header + 8, 4) === 'vide') video = true;
      pos += size;
    }
  }
  await scan('root', 0, blob.size);
  if (!video || !payload) throw new MediaError('format');
}

// Never derive a file type from an extension, Content-Disposition or MIME alone.
async function identify(blob) {
  const head = await bytesAt(blob, 0, 32);
  const tail = await bytesAt(blob, Math.max(0, blob.size - 12), 12);
  const view = new DataView(head.buffer);
  if (ascii(head, 0, 8) === '\x89PNG\r\n\x1a\n' && head.length >= 24 &&
      view.getUint32(8) === 13 && ascii(head, 12, 4) === 'IHDR' &&
      view.getUint32(16) && view.getUint32(20)) {
    if (blob.size < 57 || ascii(tail, 0, 12) !== '\0\0\0\0IEND\xaeB`\x82') throw new MediaError('incomplete');
    return ['image/png', 'png'];
  }
  if (ascii(head, 0, 3) === '\xff\xd8\xff') {
    if (blob.size < 32 || ascii(tail, 10, 2) !== '\xff\xd9') throw new MediaError('incomplete');
    return ['image/jpeg', 'jpg'];
  }
  if (['GIF87a', 'GIF89a'].includes(ascii(head, 0, 6))) {
    if (blob.size < 26 || tail[11] !== 0x3b) throw new MediaError('incomplete');
    return ['image/gif', 'gif'];
  }
  if (ascii(head, 0, 4) === 'RIFF' && ascii(head, 8, 4) === 'WEBP' &&
      ['VP8 ', 'VP8L', 'VP8X'].includes(ascii(head, 12, 4))) {
    if (blob.size < 26 || view.getUint32(4, true) + 8 !== blob.size) throw new MediaError('incomplete');
    return ['image/webp', 'webp'];
  }
  const extra = await identifyExtra(blob);
  if (extra) return extra;
  if (ascii(head, 4, 4) === 'ftyp' && view.getUint32(0) >= 16) {
    const brand = ascii(head, 8, 4);
    if (/^(isom|iso[2-9]|mp4[12]|avc1|M4V |qt  )$/.test(brand)) {
      await verifyVideo(blob);
      return brand === 'qt  ' ? ['video/quicktime', 'mov'] : ['video/mp4', 'mp4'];
    }
  }
  throw new MediaError('format');
}

export function checkAbort(signal) {
  if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
}

// A clipboard item can carry a thumbnail alongside a shared link. Ignore that
// representation rather than passing a preview off as the original publication.
export async function clipboardMedia(items) {
  if (items.length !== 1) throw new MediaError('clipboardEmpty');
  const item = items[0];
  if (item.types.includes('text/uri-list')) throw new MediaError('clipboardEmpty');
  if (item.types.includes('text/plain')) {
    const text = await item.getType('text/plain');
    if (text.size > 4096 || /https?:\/\//i.test(await text.text())) throw new MediaError('clipboardEmpty');
  }
  const type = item.types.find(t => /^(image\/(png|jpeg|gif|webp)|video\/(mp4|quicktime))$/.test(t));
  if (!type) throw new MediaError('clipboardEmpty');
  const blob = await item.getType(type);
  if (blob.size > MAX_BYTES) throw new MediaError('tooLarge');
  return verifiedFile(blob);
}

async function verifiedFile(blob) {
  const [mime, ext] = await identify(blob);
  return { blob: blob.slice(0, blob.size, mime), name: mediaName({ kind: mime.startsWith('audio/') ? 'audio' : mime.startsWith('video/') ? 'video' : 'post', ext }) };
}

export async function download(raw, { signal, onProgress, request = fetch } = {}) {
  checkAbort(signal);
  const url = parseLink(raw);
  let reader, received = 0;
  try {
    const response = await request(url, {
      signal, mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store'
    });
    reader = response.body?.getReader();
    if (response.url) parseLink(response.url);
    if (!response.ok) throw new MediaError('http', response.status);
    if (response.status === 206 || response.headers.has('content-range')) throw new MediaError('incomplete');
    if (!reader) throw new MediaError('empty');
    const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
    if (type && !/^(image\/|video\/|audio\/|application\/(?:ogg|octet-stream)$)/.test(type)) throw new MediaError('format');

    // fetch decodes transfer encodings; encoded lengths cannot measure decoded progress.
    const encoding = response.headers.get('content-encoding');
    const length = response.headers.get('content-length');
    const total = (!encoding || encoding === 'identity') && /^\d+$/.test(length) ? Number(length) : null;
    if (total === 0) throw new MediaError('empty');
    if (total > MAX_BYTES) throw new MediaError('tooLarge');
    const chunks = [];
    onProgress?.(0, total);
    for (;;) {
      checkAbort(signal);
      const { done, value } = await reader.read();
      checkAbort(signal);
      if (done) break;
      received += value.byteLength;
      if (received > MAX_BYTES) throw new MediaError('tooLarge');
      if (total !== null && received > total) throw new MediaError('incomplete');
      chunks.push(value);
      onProgress?.(received, total);
    }
    if (!received) throw new MediaError('empty');
    if (total !== null && received !== total) throw new MediaError('incomplete');
    const file = await verifiedFile(new Blob(chunks));
    checkAbort(signal);
    return file;
  } catch (error) {
    reader?.cancel().catch(() => {});
    checkAbort(signal);
    if (error instanceof MediaError || error.name === 'AbortError') throw error;
    throw new MediaError(received ? 'incomplete' : 'network');
  } finally {
    reader?.releaseLock();
  }
}

// Keep decimal IDs as strings. A shortcode, a signed URL and a ticket are not IDs.
export function numericId(value) {
  if (typeof value === 'string' && /^[1-9][0-9]{0,23}$/.test(value)) return value;
  const words = crypto.getRandomValues(new Uint32Array(2));
  return String((BigInt(words[0]) << 32n) + BigInt(words[1]) + 1n);
}

export function mediaName({ kind, author, id, slide, ext }) {
  if (!['reels','post','video','stories','shorts','audio'].includes(kind) ||
      !['jpg','png','gif','webp','mp4','mov',...extraExtensions].includes(ext)) throw new MediaError('format');
  const handle = typeof author === 'string' && /^[a-z0-9_](?:[a-z0-9_.]{0,28}[a-z0-9_])?$/i.test(author)
    && !author.includes('..') ? author : 'unknown';
  const suffix = Number.isInteger(slide) && slide >= 1 && slide <= 99 ? '-' + String(slide).padStart(2, '0') : '';
  return kind + '-' + handle + '-cloudload-' + numericId(id) + suffix + '.' + ext;
}
