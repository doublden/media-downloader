import { randomBytes } from 'node:crypto';
import { MAX_BYTES } from '../docs/media.js';
import { publicationLink } from '../docs/links.js';

// Exact permalink IDs matched to downloadable copies published by the creators.
// See SOURCES.md for attribution and rights. Do not fetch or scrape YouTube.
const videoOriginals = new Map([
  ['v3dO7PhYas4', { kind:'video', author:'nasagoddard', mime:'video/webm',
    href:'https://svs.gsfc.nasa.gov/vis/a010000/a014500/a014567/Earth_Day_FINAL_CUT_041124.webm' }],
  ['POXABc-baq8', { kind:'shorts', author:'nasagoddard', mime:'video/webm',
    href:'https://svs.gsfc.nasa.gov/vis/a010000/a014200/a014278/Walllops_1970_Final_YouTube.webm' }]
]);

export function endpoint(raw = process.env.COBALT_API_URL || 'http://127.0.0.1:9000/') {
  const url = new URL(raw);
  if (!['127.0.0.1', '[::1]', 'localhost'].includes(url.hostname) ||
      !['http:', 'https:'].includes(url.protocol) || url.href !== url.origin + '/') {
    throw new Error('COBALT_API_URL must be a local HTTP(S) origin');
  }
  return url;
}

export async function inspect(api, request = fetch) {
  const r = await request(api, { redirect: 'error', signal: AbortSignal.timeout(3000) });
  const { cobalt } = await r.json();
  if (!r.ok || !/^11\./.test(cobalt?.version) || !cobalt.services?.includes('instagram') ||
      new URL(cobalt.url).origin !== api.origin) throw new Error('Check Cobalt 11, API_URL and Instagram');
  return cobalt.version;
}

export class Fault extends Error {
  constructor(code, status = 502, detail) {
    super(code);
    this.status = status;
    this.detail = detail;
  }
}

function failure(status, code) {
  const detail = typeof code === 'string' && /^error\.api\.[\w.]{1,80}$/.test(code) ? code : 'HTTP ' + status;
  if (status === 429 || /rate_exceeded|fetch\.rate/.test(detail)) return new Fault('rate', 429, detail);
  if (/\.auth\.|\.private|\.age|\.protected|\.login/.test(detail) || [401,403].includes(status)) {
    return new Fault('restricted', 403, detail);
  }
  if (/\.drm|\.region|\.copyright|\.captcha|\.blocked/.test(detail)) return new Fault('restricted', 403, detail);
  if (/\.no_session_tokens|\.token_expired|\.decipher|\.no_matching_format|\.no_hls_streams/.test(detail)) return new Fault('sourceUnavailable', 422, detail);
  if (detail.includes('link.invalid')) return new Fault('source', 400, detail);
  if (detail.includes('service.disabled')) return new Fault('disabled', 422, detail);
  if (detail.includes('unsupported')) return new Fault('unsupported', 422, detail);
  return new Fault('unavailable', 502, detail);
}

// Only URLs from Cobalt responses are considered. Never accept a file URL from a client.
function mediaTarget(raw, api, service) {
  let url;
  try { url = new URL(raw); } catch { throw new Fault('protocol'); }
  const tunnel = url.origin === api.origin && url.pathname === '/tunnel' && url.searchParams.has('id');
  const cdn = service === 'instagram' && url.protocol === 'https:' && !url.port && /\.(cdninstagram\.com|fbcdn\.net)$/.test(url.hostname);
  if (url.username || url.password || url.hash || !(tunnel || cdn)) throw new Fault('protocol');
  return url;
}

function select(data, publication, slide) {
  if (data?.status === 'local-processing') throw new Fault('processing', 422);
  if (['redirect', 'tunnel'].includes(data?.status)) {
    const video = ['reel','shorts','video'].includes(publication.kind) || publication.service === 'youtube' ||
      /\.(mp4|mov|webm)$/i.test(data.filename);
    const audio = publication.service === 'soundcloud' ||
      (publication.service === 'newgrounds' && new URL(publication.href).pathname.startsWith('/audio/'));
    if (slide > 1) throw new Fault('slide', 422);
    return [{ url: data.url, type: audio ? 'audio' : video ? 'video' : 'media' }];
  }
  if (data?.status !== 'picker' || !Array.isArray(data.picker) || !data.picker.length ||
      data.picker.length > 20 || publication.kind === 'reel' || ['youtube','soundcloud'].includes(publication.service)) throw new Fault('protocol');
  if (slide > data.picker.length) throw new Fault('slide', 422);
  const items = slide ? [data.picker[slide - 1]] : data.picker;
  if (!items.every(item => ['photo','video','gif'].includes(item?.type))) throw new Fault('protocol');
  return items;
}

export function createCobalt({ api = endpoint(), request = fetch, now = Date.now } = {}) {
  const tickets = new Map();
  function expire() {
    for (const [id, item] of tickets) if (item.exp <= now()) tickets.delete(id);
  }
  const timer = setInterval(expire, 30_000);
  timer.unref();

  async function query(url, options) {
    try { return await request(url, { redirect: 'manual', ...options }); }
    catch { throw new Fault(options.signal.aborted ? 'timeout' : 'offline'); }
  }

  function issue(items, publication, source) {
    expire();
    if (tickets.size + items.length > 100) throw new Fault('rate', 429);
    return items.map(({ target, type, exactMime }) => {
      const id = randomBytes(18).toString('hex');
      tickets.set(id, { target, service: publication.service, exactMime, audio: type === 'audio', exp: now() + 10 * 60_000 });
      return { id, type, ...source };
    });
  }

  async function resolve(input, abort) {
    let publication;
    try { publication = publicationLink(input); } catch (e) {
      if (e.code === 'source') throw new Fault('source', 400);
    }
    if (!publication) throw new Fault('instagram', 400);
    if (publication.kind === 'story') throw new Fault('story', 422);
    const url = new URL(publication.href);
    if (publication.service === 'youtube') {
      const original = videoOriginals.get(url.searchParams.get('v') ?? url.pathname.split('/').at(-1));
      if (!original) throw new Fault('youtubeOriginalUnavailable', 422);
      return issue([{target:new URL(original.href), type:'video', exactMime:original.mime}], publication,
        {author:original.author, kind:original.kind});
    }
    const slide = publication.service === 'instagram' ? Number(url.searchParams.get('img_index')) : 0;
    url.searchParams.delete('img_index');
    const options = { url: url.href, alwaysProxy: true, localProcessing: 'disabled', downloadMode: 'auto' };
    if (['soundcloud','newgrounds'].includes(publication.service)) options.audioFormat = 'mp3';
    const signal = AbortSignal.any([abort, AbortSignal.timeout(45_000)]);
    const response = await query(api, {
      method: 'POST', signal, headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(options)
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || data?.status === 'error') throw failure(response.status, data?.error?.code);
    // Only explicit attribution from our resolver. Captions, paths and CDN filenames
    // are not proof of authorship. The stock v11 Instagram adapter usually omits it.
    // TikTok 11.7.1 builds this from detail.author.uniqueId and the resolved
    // post ID. Do not trust the handle in a user-supplied permalink.
    const tt = publication.service === 'tiktok' &&
      /^tiktok_([a-zA-Z0-9_.]{1,24})_([1-9]\d{0,20})(?:_audio(?:_original)?)?\.(?:mp4|mp3|m4a)$/.exec(data.filename || data.audioFilename);
    const linked = tt && (!publication.id || tt[2] === publication.id) && !/^(undefined|null)$/i.test(tt[1]) ? tt : null;
    const author = data.metadata?.author?.username ?? data.author?.username ?? linked?.[1];
    const mediaId = data.metadata?.mediaId ?? data.mediaId ?? linked?.[2];
    const source = {};
    if (typeof author === 'string' && /^[a-z0-9_](?:[a-z0-9_.]{0,28}[a-z0-9_])?$/i.test(author)
        && !author.includes('..')) source.author = author;
    if (typeof mediaId === 'string' && /^[1-9][0-9]{0,23}$/.test(mediaId)) source.mediaId = mediaId;
    const items = select(data, publication, slide).map(item => ({
      target: mediaTarget(item.url, api, publication.service), type: item.type
    }));
    return issue(items, publication, source);
  }

  async function open(id, abort) {
    expire();
    const ticket = tickets.get(id);
    if (!ticket) throw new Fault('expired', 410);
    tickets.delete(id);
    const signal = AbortSignal.any([abort, AbortSignal.timeout(10 * 60_000)]);
    let url = ticket.target;
    for (let hop = 0; hop <= 3; hop++) {
      const r = await query(url, { signal, headers: { 'Accept-Encoding': 'identity' } });
      if ([301,302,303,307,308].includes(r.status)) {
        await r.body?.cancel();
        if (ticket.exactMime) throw new Fault('protocol');
        const location = r.headers.get('location');
        if (!location) throw new Fault('protocol');
        url = mediaTarget(new URL(location, url), api, ticket.service);
        continue;
      }
      function reject(error) {
        r.body?.cancel().catch(() => {});
        throw error;
      }
      if (r.status === 206 || r.headers.has('content-range')) reject(new Fault('incomplete'));
      if (!r.ok) reject(failure(r.status));
      if (!r.body) reject(new Fault('empty'));
      const type = r.headers.get('content-type')?.split(';')[0].trim().toLowerCase() || 'application/octet-stream';
      if (ticket.exactMime && type !== ticket.exactMime && type !== 'application/octet-stream') reject(new Fault('format'));
      const accepted = ticket.audio ? /^(audio\/|application\/(?:ogg|octet-stream)$)/ : /^(image\/|video\/|application\/octet-stream$)/;
      if (!accepted.test(type)) reject(new Fault('format'));
      const headers = new Headers({ 'Content-Type': ticket.exactMime ?? type });
      const length = r.headers.get('content-length');
      if (/^\d+$/.test(length) && (!r.headers.has('content-encoding') || r.headers.get('content-encoding') === 'identity')) {
        if (Number(length) > MAX_BYTES) reject(new Fault('tooLarge', 413));
        headers.set('Content-Length', length);
      }
      let received = 0;
      const limited = r.body.pipeThrough(new TransformStream({
        transform(chunk, ctrl) {
          received += chunk.byteLength;
          if (received > MAX_BYTES) throw new Fault('tooLarge', 413);
          ctrl.enqueue(chunk);
        }
      }));
      return new Response(limited, { headers });
    }
    throw new Fault('protocol');
  }
  return { resolve, open };
}
