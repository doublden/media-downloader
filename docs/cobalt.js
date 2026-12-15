import { download, MediaError, numericId, mediaName } from './media.js';

// This code talks only to the local app. Cobalt and its CDN links stay on the server.
export function sourceClient({ origin = location.origin, request = fetch, askPin } = {}) {
  let pin;
  async function call(url, options) {
    const headers = new Headers(options.headers);
    headers.set('X-Cloudload', '1');
    if (pin) headers.set('X-Cloudload-Pair', pin);
    let response;
    try {
      // A same-origin POST with no-referrer can send Origin: null (Fetch §3.2).
      // Only our own API receives the origin, never a page path or query.
      response = await request(url, { ...options, headers, redirect: 'error', credentials: 'same-origin',
        referrerPolicy: 'strict-origin', cache: 'no-store', mode: 'same-origin' });
    } catch {
      if (options.signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
      throw new MediaError('offline');
    }
    if (response.ok) return response;
    const data = await response.json().catch(() => null);
    if (data?.error === 'pair') pin = null;
    if (data?.error === 'forbidden' || (!data?.error && response.status === 403)) {
      throw new MediaError('forbidden', 'HTTP ' + response.status);
    }
    if (!data?.error) throw new MediaError('http', response.status);
    throw new MediaError(data.error, data.detail);
  }

  return async function resolve(publication, signal) {
    if (publication.kind === 'story') throw new MediaError('story');
    const post = () => call(new URL('/api/resolve', origin), { signal, method: 'POST',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: publication.href }) });
    let response;
    try { response = await post(); }
    catch (e) {
      if (e.code !== 'pair' || !askPin) throw e;
      const input = askPin()?.trim();
      if (!/^\d{8}$/.test(input)) throw e;
      pin = input;
      response = await post();
    }
    const data = await response.json().catch(() => null);
    const items = data?.files;
    if (!Array.isArray(items) || !items.length || items.length > 20 ||
        !items.every(item => /^[a-f0-9]{36}$/.test(item?.id) &&
          ['photo','video','gif','audio','media'].includes(item.type))) throw new MediaError('protocol');
    const path = new URL(publication.href);
    const slide = Number(path.searchParams.get('img_index'));
    const explicitId = /^\/(?:p|tv|reel|stories\/[^/]+)\/([1-9][0-9]{0,23})\/$/.exec(path.pathname)?.[1];
    const postId = numericId(items[0].mediaId || publication.id || explicitId);
    const instagram = !publication.service || publication.service === 'instagram';
    return items.map(({ id, type }, i) => async onProgress => {
      const url = new URL('/api/file/' + id, origin);
      const file = await download(url.href, { signal, onProgress, request: call });
      const video = file.blob.type.startsWith('video/');
      const audio = file.blob.type.startsWith('audio/');
      if ((audio !== (type === 'audio')) || (audio && !['soundcloud','newgrounds'].includes(publication.service)) ||
          ((type === 'video' || publication.kind === 'reel' || publication.service === 'youtube' ||
            (publication.kind === 'video' && items.length === 1 && type !== 'photo')) && !video) ||
          (type === 'photo' && video)) throw new MediaError('wrongMedia');
      const youtubeKind = publication.service === 'youtube' && ['shorts', 'video'].includes(items[0].kind) ? items[0].kind : null;
      const kind = youtubeKind || (instagram ? (publication.kind === 'reel' ? 'reels' : 'post') :
        audio ? 'audio' : publication.kind === 'shorts' ? 'shorts' :
        video && items.length === 1 ? 'video' : 'post');
      file.name = mediaName({ kind, author: items[0].author, id: postId,
        slide: slide || (items.length > 1 ? i + 1 : 0), ext: file.name.split('.').pop() });
      return file;
    });
  };
}

// Compatibility for existing Instagram-only scripts.
export { sourceClient as instagramClient };

// Check that this browser can decode the image or read a video track before storing it.
export async function checkPreview(blob, signal) {
  let cleanup;
  const src = URL.createObjectURL(blob);
  const video = blob.type.startsWith('video/');
  const audio = blob.type.startsWith('audio/');
  const media = document.createElement(video ? 'video' : audio ? 'audio' : 'img');
  try {
    await new Promise((resolve, reject) => {
      const fail = () => reject(new MediaError('decode', media.error?.code ? 'MediaError ' + media.error.code : undefined));
      const cancel = () => reject(new DOMException('Cancelled', 'AbortError'));
      const timer = setTimeout(fail, 15000);
      media.onerror = fail;
      if (video || audio) {
        media.muted = true;
        media.playsInline = true;
        media.preload = 'metadata';
        media.onloadedmetadata = () => (audio || (media.videoWidth && media.videoHeight)) &&
          media.duration > 0 && Number.isFinite(media.duration) ? resolve() : fail();
      } else {
        media.onload = () => media.naturalWidth && media.naturalHeight ? resolve() : fail();
      }
      signal.addEventListener('abort', cancel, { once: true });
      cleanup = () => {
        clearTimeout(timer);
        signal.removeEventListener('abort', cancel);
        media.onerror = media.onloadedmetadata = media.onload = null;
      };
      if (signal.aborted) cancel();
      else media.src = src;
    });
  } finally {
    cleanup?.();
    media.removeAttribute('src');
    if (video || audio) media.load();
    URL.revokeObjectURL(src);
  }
}
