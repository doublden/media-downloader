// Shared by the browser and gateway. Rebuild every accepted permalink from validated
// fields. Recognition alone says nothing about the availability of the media.
import { MediaError } from './media.js';

const hosts = {
  bilibili: 'bilibili.com www.bilibili.com m.bilibili.com bilibili.tv www.bilibili.tv b23.tv',
  bsky: 'bsky.app www.bsky.app',
  dailymotion: 'dailymotion.com www.dailymotion.com dai.ly',
  facebook: 'facebook.com www.facebook.com web.facebook.com m.facebook.com fb.watch',
  loom: 'loom.com www.loom.com',
  newgrounds: 'newgrounds.com www.newgrounds.com',
  ok: 'ok.ru www.ok.ru m.ok.ru',
  pinterest: 'pinterest.com www.pinterest.com m.pinterest.com pin.it',
  reddit: 'reddit.com www.reddit.com old.reddit.com new.reddit.com m.reddit.com redd.it v.redd.it',
  rutube: 'rutube.ru www.rutube.ru',
  snapchat: 'snapchat.com www.snapchat.com t.snapchat.com story.snapchat.com',
  soundcloud: 'soundcloud.com www.soundcloud.com m.soundcloud.com on.soundcloud.com',
  streamable: 'streamable.com www.streamable.com',
  tiktok: 'tiktok.com www.tiktok.com m.tiktok.com vm.tiktok.com vt.tiktok.com t.tiktok.com pro.tiktok.com',
  tumblr: 'tumblr.com www.tumblr.com at.tumblr.com',
  twitch: 'twitch.tv www.twitch.tv m.twitch.tv clips.twitch.tv',
  twitter: 'twitter.com www.twitter.com mobile.twitter.com x.com www.x.com mobile.x.com',
  vimeo: 'vimeo.com www.vimeo.com player.vimeo.com',
  vk: 'vk.com www.vk.com m.vk.com vk.ru www.vk.ru m.vk.ru vkvideo.ru www.vkvideo.ru m.vkvideo.ru',
  youtube: 'youtube.com www.youtube.com m.youtube.com music.youtube.com youtu.be www.youtu.be youtube-nocookie.com www.youtube-nocookie.com'
};
export const services = Object.freeze(Object.keys(hosts));
const platforms = new Map(services.flatMap(s => hosts[s].split(' ').map(h => [h, s])));
const blog = /^([a-z0-9][a-z0-9-]{0,31})\.tumblr\.com$/;
function platform(host) {
  return platforms.get(host) || (blog.test(host) ? 'tumblr' : null);
}
export function serviceHost(hostname) {
  return typeof hostname === 'string' && !!platform(hostname.toLowerCase());
}

const invalid = () => { throw new MediaError('source'); };
const sensitive = /^(?:access[_-]?(?:key|token)|auth(?:orization|[_-]?key)?|(?:(?:api|list|security|secret)[_-]?)?key|h|hash|pass(?:word|wd|code)?|pwd|private|secret|sig(?:nature)?|token|(?:session|auth|secret|oauth|private|share)[_-]?token)$/i;

export function sourceLink(raw) {
  if (typeof raw !== 'string') return null;
  const text = raw.trim();
  let url;
  try { url = new URL(text); }
  catch {
    // An invalid port or malformed URL must not fall back to a direct download.
    const host = /^https?:\/\/([^/:?#]+)/i.exec(text)?.[1];
    if (serviceHost(host)) invalid();
    return null;
  }
  const host = url.hostname;
  const service = platform(host.replace(/\.+$/, ''));
  if (!service) return null;
  // Compare raw authority and path too. URL can hide empty credentials, default
  // ports, dot segments and control characters while normalizing.
  const authority = /^https:\/\/([^/?#]+)/i.exec(text)?.[1];
  if (text.length > 4096 || authority?.toLowerCase() !== host || host.endsWith('.') ||
      /[\s\\\x00-\x1f\x7f]/.test(text) || /\/\.{1,2}(?:\/|$)|%2e/i.test(text.split(/[?#]/,1)[0])) invalid();
  const path = url.pathname.replace(/\/$/, '');
  const query = url.searchParams;
  for (const params of [query, new URLSearchParams(url.hash.slice(1))]) {
    for (const key of params.keys()) if (sensitive.test(key)) invalid();
  }
  function param(key) {
    const values = query.getAll(key);
    if (values.length > 1) invalid();
    return values[0] ?? '';
  }
  function link(target, kind = 'post', id) {
    const value = {service, kind, href: 'https://' + target};
    if (id && /^[1-9]\d*$/.test(id)) value.id = id;
    return value;
  }
  let m;
  switch (service) {
    case 'youtube': {
      let id, kind = 'video';
      if (host.endsWith('youtu.be')) id = /^\/([A-Za-z0-9_-]{11})$/.exec(path)?.[1];
      else if (path === '/watch' && !host.endsWith('youtube-nocookie.com')) id = param('v');
      else if ((m = /^\/(shorts|live|embed|v|watch)\/([A-Za-z0-9_-]{11})$/.exec(path))) {
        if (host.endsWith('youtube-nocookie.com') && m[1] !== 'embed') invalid();
        if (m[1] === 'shorts') kind = 'shorts';
        id = m[2];
      }
      if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id) || (path !== '/watch' && query.has('v'))) invalid();
      return link('www.youtube.com/' + (kind === 'shorts' ? 'shorts/' : 'watch?v=') + id, kind);
    }
    case 'tiktok':
      if (/^\/Z[A-Za-z0-9_-]{4,20}$/.test(path)) return link('vt.tiktok.com' + path);
      if (/^(vm|vt|t)\.tiktok\.com$/.test(host)) {
        if ((m = /^\/([A-Za-z0-9_-]{5,21})$/.exec(path))) return link('vt.tiktok.com/' + m[1]);
      } else if ((m = /^\/t\/([A-Za-z0-9_-]{5,21})$/.exec(path))) {
        return link('vt.tiktok.com/' + m[1]);
      } else if ((m = /^\/@[A-Za-z0-9_.]{1,24}\/(video|photo)\/([1-9]\d{0,20})$/.exec(path))) {
        return link('www.tiktok.com' + path, m[1] === 'video' ? 'video' : 'post', m[2]);
      } else if ((m = /^\/(?:i18n\/share\/video\/([1-9]\d{0,20})|v\/([1-9]\d{0,20})\.html)$/.exec(path))) {
        return link('www.tiktok.com' + path, 'video', m[1] || m[2]);
      }
      break;
    case 'twitter':
      m = /^\/(?:[a-zA-Z0-9_]{1,15}|i\/web)\/status\/([1-9]\d{0,18})(?:\/(?:(video|photo)\/([1-4])|mediaviewer|mediaViewer))?$/.exec(path);
      if (m) return link('twitter.com/i/status/' + m[1] + (m[2] ? '/' + m[2] + '/' + m[3] : ''), m[2] === 'video' ? 'video' : 'post', m[1]);
      break;
    case 'bilibili':
      if (host === 'b23.tv') {
        if (/^\/[A-Za-z0-9_-]{1,16}$/.test(path)) return link('b23.tv' + path, 'video');
      } else if (host.endsWith('bilibili.tv')) {
        m = /^\/(?:[A-Za-z-]{2,12}\/)?video\/([1-9]\d{0,23})$/.exec(path);
        if (m) return link('www.bilibili.tv' + path, 'video', m[1]);
      } else if ((m = /^\/video\/(?:BV[A-Za-z0-9]{10}|av([1-9]\d{0,9}))$/.exec(path))) {
        const part = param('p');
        if (query.has('p') && !/^[1-9]\d{0,2}$/.test(part)) invalid();
        return link('www.bilibili.com' + path + (part ? '?p=' + part : ''), 'video', m[1]);
      }
      break;
    case 'bsky':
      m = /^\/profile\/([A-Za-z0-9.:-]{1,128})\/post\/[A-Za-z0-9_-]{1,128}$/.exec(path);
      if (m && /^(?:did:plc:[a-z2-7]{24}|(?:did:web:)?(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,63})$/.test(m[1])) return link('bsky.app' + path);
      break;
    case 'dailymotion':
      m = (host === 'dai.ly' ? /^\/([A-Za-z0-9]{1,32})$/ : /^\/(?:embed\/)?video\/([A-Za-z0-9]{1,32})(?:_[A-Za-z0-9_-]+)?$/).exec(path);
      if (m) return link('www.dailymotion.com/video/' + m[1], 'video');
      break;
    case 'facebook': {
      if (host === 'fb.watch') {
        if (/^\/[A-Za-z0-9_-]{1,11}$/.test(path)) return link('fb.watch' + path, 'video');
        break;
      }
      if (/^\/share\/[rv]\/[A-Za-z0-9_-]{1,20}$/.test(path)) return link('www.facebook.com' + path, 'video');
      const id = /^\/(?:watch|video\.php)$/.test(path) ? param('v') :
        /^\/(?:reel|[A-Za-z0-9.]{1,30}\/videos(?:\/[A-Za-z0-9_-]{1,255})?)\/([1-9]\d{0,19})$/.exec(path)?.[1];
      if (id && /^[1-9]\d{0,19}$/.test(id)) return link('www.facebook.com/reel/' + id, 'video', id);
      break;
    }
    case 'loom':
      m = /^\/(?:share|embed)\/(?:[A-Za-z0-9_-]{1,200}-)?([a-fA-F0-9]{32})$/.exec(path);
      if (m) return link('www.loom.com/share/' + m[1], 'video');
      break;
    case 'newgrounds':
      m = /^\/(portal\/view|audio\/listen)\/([1-9]\d{0,11})$/.exec(path);
      if (m) return link('www.newgrounds.com' + path, m[1] === 'portal/view' ? 'video' : 'post', m[2]);
      break;
    case 'ok':
      m = /^\/video(?:embed)?\/([1-9]\d{0,15})$/.exec(path);
      if (m) return link('ok.ru/video/' + m[1], 'video', m[1]);
      break;
    case 'pinterest':
      if (host === 'pin.it') {
        if (/^\/[A-Za-z0-9_-]{1,32}$/.test(path)) return link(host + path);
      } else if ((m = /^\/pin\/(?:[A-Za-z0-9_-]{1,200}--)?([1-9]\d{0,23})$/.exec(path))) {
        return link('www.pinterest.com/pin/' + m[1], 'post', m[1]);
      }
      break;
    case 'reddit':
      if (host === 'v.redd.it' || host === 'redd.it') {
        if (/^\/[A-Za-z0-9]{1,16}$/.test(path)) return host === 'v.redd.it' ? link(host + path,'video') : link('www.reddit.com/comments' + path);
      } else if (/^\/r\/[A-Za-z0-9_]{1,22}\/s\/[A-Za-z0-9_-]{1,16}$/.test(path)) {
        return link('www.reddit.com' + path);
      } else if ((m = /^\/(?:(?:r|user)\/[A-Za-z0-9_-]{1,22}\/)?comments\/([A-Za-z0-9]{1,16})(?:\/[A-Za-z0-9_%-]{1,240})?$/.exec(path))) {
        return link('www.reddit.com/comments/' + m[1]);
      } else if (/^\/video\/[A-Za-z0-9]{1,16}$/.test(path)) return link('www.reddit.com' + path,'video');
      break;
    case 'rutube':
      if (!query.has('p') && /^\/(?:video|play\/embed|shorts|yappy)\/[a-fA-F0-9]{32}$/.test(path)) return link('rutube.ru' + path, 'video');
      break;
    case 'snapchat':
      if (host === 't.snapchat.com') {
        if (/^\/[A-Za-z0-9_-]{1,16}$/.test(path)) return link(host + path);
      } else if (/^\/(?:spotlight|o)\/[A-Za-z0-9_-]{1,255}$/.test(path)) return link('www.snapchat.com' + path, 'video');
      else if (/^\/(?:add|u)\/[A-Za-z0-9_.-]{1,32}\/[A-Za-z0-9_-]{1,255}$/.test(path) ||
               /^\/t\/[A-Za-z0-9_-]{1,16}$/.test(path)) return link('www.snapchat.com' + path);
      break;
    case 'soundcloud':
      // The resolver can follow on.soundcloud.com to a private s-... token.
      if (host !== 'on.soundcloud.com' && /^\/[A-Za-z0-9_-]{1,255}\/[A-Za-z0-9_-]{1,255}$/.test(path) &&
          !/^\/(?:discover|search|you|stream|settings|upload|login|connect)\//i.test(path) &&
          !/\/(?:sets|tracks|albums|likes|reposts|followers|following)$/i.test(path)) return link('soundcloud.com' + path);
      break;
    case 'streamable':
      m = /^\/(?:[oes]\/)?([A-Za-z0-9]{1,6})$/.exec(path);
      if (m && !/^(login|upload|signup|plans)$/i.test(m[1])) return link('streamable.com/' + m[1], 'video');
      break;
    case 'tumblr': {
      let user, id;
      if (['www.tumblr.com','tumblr.com','at.tumblr.com'].includes(host)) {
        m = /^\/(?:blog\/view\/)?([A-Za-z0-9-]{1,32})\/([1-9]\d{0,19})(?:\/[A-Za-z0-9_%-]{1,240})?$/.exec(path);
        if (m) [, user, id] = m;
      } else {
        user = blog.exec(host)?.[1];
        id = /^\/post\/([1-9]\d{0,19})(?:\/[A-Za-z0-9_%-]{1,240})?$/.exec(path)?.[1];
      }
      if (user && id && !/^(?:api|post|login|dashboard|private|settings)$/i.test(user)) return link('www.tumblr.com/' + user + '/' + id, 'post', id);
      break;
    }
    case 'twitch':
      m = (host === 'clips.twitch.tv' ? /^\/([A-Za-z0-9_-]{1,100})$/ : /^\/[A-Za-z0-9_]{1,25}\/clip\/([A-Za-z0-9_-]{1,100})$/).exec(path);
      if (m) return link('clips.twitch.tv/' + m[1], 'video');
      break;
    case 'vimeo':
      m = /^\/(?:(?:video|channels\/[A-Za-z0-9_-]{1,64}|groups\/[A-Za-z0-9_-]{1,64}\/videos)\/)?([1-9]\d{0,10})$/.exec(path);
      if (m) return link('vimeo.com/' + m[1], 'video', m[1]);
      break;
    case 'vk': {
      if (query.has('list')) invalid();
      let value = path;
      if (query.has('z')) {
        if (path && !/^\/(?:feed|search\/video|(?:clips|videos)(?:-?\d{1,10})?)$/.test(path)) invalid();
        value = '/' + param('z');
      }
      m = /^\/(?:video|clip)-?[1-9]\d{0,9}_([1-9]\d{0,9})$/.exec(value);
      if (m) return link('vk.com' + value, 'video', m[1]);
      break;
    }
  }
  invalid();
}
