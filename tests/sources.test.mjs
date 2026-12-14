import test from 'node:test';
import assert from 'node:assert/strict';
import { sourceLink, serviceHost, services } from '../docs/sources.js';
import { MediaError } from '../docs/media.js';

// Invented inputs for offline router tests. None of these tests perform fetches.
const examples = [
  ['bilibili','www.bilibili.com/video/BV1234567890?p=2','video'],
  ['bilibili','b23.tv/Test123','video'],
  ['bilibili','www.bilibili.tv/en/video/123456789','video','123456789'],
  ['bsky','bsky.app/profile/test.bsky.social/post/3abcd12345678','post'],
  ['bsky','bsky.app/profile/did:plc:abcdefghijklmnopqrstuvwx/post/3abcd12345678','post'],
  ['dailymotion','www.dailymotion.com/video/x123456','video'],
  ['dailymotion','dai.ly/x123456','video'],
  ['facebook','m.facebook.com/watch/?v=12345','video','12345'],
  ['facebook','www.facebook.com/test/videos/example/12345','video','12345'],
  ['facebook','www.facebook.com/share/v/Abc123','video'],
  ['facebook','fb.watch/Abc123/','video'],
  ['loom','www.loom.com/share/0123456789abcdef0123456789abcdef','video'],
  ['newgrounds','www.newgrounds.com/portal/view/123','video','123'],
  ['newgrounds','www.newgrounds.com/audio/listen/123','post','123'],
  ['ok','m.ok.ru/videoembed/123','video','123'],
  ['pinterest','www.pinterest.com/pin/example--1234','post','1234'],
  ['pinterest','pin.it/abcd1234','post'],
  ['reddit','old.reddit.com/r/test/comments/abc/title/','post'],
  ['reddit','www.reddit.com/r/test/s/abcdef','post'],
  ['reddit','v.redd.it/asdf1234','video'],
  ['reddit','redd.it/asdf1234','post'],
  ['rutube','rutube.ru/shorts/0123456789abcdef0123456789abcdef','video'],
  ['snapchat','www.snapchat.com/spotlight/abc_123','video'],
  ['snapchat','story.snapchat.com/u/test/story_12','post'],
  ['soundcloud','m.soundcloud.com/artist/track-name','post'],
  ['streamable','streamable.com/e/abc123','video'],
  ['tiktok','vm.tiktok.com/ZAbcd123/','post'],
  ['tiktok','vt.tiktok.com/ZAbcd123/','post'],
  ['tiktok','www.tiktok.com/t/ZAbcd123/','post'],
  ['tiktok','www.tiktok.com/@test/video/7123456789012345678','video','7123456789012345678'],
  ['tiktok','www.tiktok.com/@test/photo/1234','post','1234'],
  ['tiktok','m.tiktok.com/v/1234.html','video','1234'],
  ['tiktok','www.tiktok.com/i18n/share/video/1234','video','1234'],
  ['tumblr','test.tumblr.com/post/123456/post-title','post','123456'],
  ['tumblr','www.tumblr.com/blog/view/test/1234','post','1234'],
  ['twitch','www.twitch.tv/channel/clip/Example_123-45','video'],
  ['twitch','clips.twitch.tv/Example_123-45','video'],
  ['twitter','x.com/username/status/1234567890123456789','post','1234567890123456789'],
  ['twitter','twitter.com/i/web/status/123/video/1','video','123'],
  ['vimeo','vimeo.com/channels/channel/123456','video','123456'],
  ['vimeo','player.vimeo.com/video/123456','video','123456'],
  ['vk','vkvideo.ru/video-123_456','video','456'],
  ['vk','m.vk.com/clips-123?z=clip-123_456','video','456'],
  ['youtube','youtu.be/A-BC_D12345','video'],
  ['youtube','www.youtube.com/watch?v=A-BC_D12345','video'],
  ['youtube','www.youtube.com/shorts/A-BC_D12345','shorts'],
  ['youtube','m.youtube.com/live/A-BC_D12345','video'],
  ['youtube','music.youtube.com/watch?v=A-BC_D12345','video'],
  ['youtube','www.youtube-nocookie.com/embed/A-BC_D12345','video'],
  ['youtube','youtube.com/embed/A-BC_D12345','video'],
  ['youtube','youtube.com/v/A-BC_D12345','video'],
  ['youtube','youtube.com/watch/A-BC_D12345','video']
];

test('each non-Instagram platform normalizes public permalinks idempotently and strips tracking', () => {
  assert.equal(services.length, 20);
  assert.deepEqual([...new Set(examples.map(([service]) => service))].sort(), [...services].sort());
  for (const [service, raw, kind, id] of examples) {
    const url = new URL('https://' + raw);
    assert.equal(serviceHost(url.hostname), true);
    const input = url.href + (url.search ? '&' : '?') + 'utm_source=remove&si=remove&tracking=remove#remove';
    const item = sourceLink(input);
    assert.equal(item.service, service, raw);
    assert.equal(item.kind, kind, raw);
    assert.equal(item.id, id, raw);
    assert.doesNotMatch(item.href, /remove|#/);
    assert.deepEqual(sourceLink(item.href), item, raw);
  }
});

test('only the intended segment or query value identifies the requested media', () => {
  assert.equal(sourceLink('https://www.youtube.com/watch?list=extra&v=A-BC_D12345&t=3').href,
    'https://www.youtube.com/watch?v=A-BC_D12345');
  assert.equal(sourceLink('https://m.bilibili.com/video/av123?p=2&tracking=ab').href,
    'https://www.bilibili.com/video/av123?p=2');
  assert.equal(sourceLink('https://x.com/test/status/123/photo/2?s=1').href,
    'https://twitter.com/i/status/123/photo/2');
  assert.equal(sourceLink('https://vk.ru/?z=video-123_456').href,'https://vk.com/video-123_456');
  assert.equal(sourceLink('https://www.tiktok.com/ZAbcd123/').href,'https://vt.tiktok.com/ZAbcd123');
  assert.equal(sourceLink('https://vm.tiktok.com/ZAbcd123/?_t=tracking').href,'https://vt.tiktok.com/ZAbcd123');
});

test('reject access keys, closed forms, credentials, navigation URLs and ambiguous identifiers', () => {
  for (const raw of [
    'https://youtu.be:bad/A-BC_D12345','http://youtube.com/watch?v=A-BC_D12345','https://user:pass@youtu.be/A-BC_D12345',
    'https://youtube.com:8080/watch?v=A-BC_D12345','https://youtube.com/watch?v=A-BC_D12345&v=other',
    'https://youtube.com/watch?v=A-BC_D12345%26extra','https://youtube.com/playlist?list=other',
    'https://youtube.com/@channel','https://youtube.com/shorts/bad','https://youtu.be/A-BC_D12345/path',
    'https://www.youtube.com/a/%2e%2e/watch?v=A-BC_D12345','https://youtu.be/A-BC_D12345?key=private',
    'https://vk.com/video-12_34?list=private','https://vk.com/video-12_34_access','https://vk.ru/video-12_34?access_key=private',
    'https://vk.com/?z=video-123_456_hidden','https://vk.com/?z=video-123_456%2Faccess',
    'https://vimeo.com/1234/secret','https://player.vimeo.com/video/1234?h=secret',
    'https://rutube.ru/video/private/0123456789abcdef0123456789abcdef?p=test',
    'https://rutube.ru/video/0123456789abcdef0123456789abcdef?p=test',
    'https://soundcloud.com/user/track/s-secret','https://soundcloud.com/user/track?secret_token=value',
    'https://on.soundcloud.com/abCDEF','https://soundcloud.com/test/sets',
    'https://www.facebook.com/watch/?v=bad','https://facebook.com/reel/12?access%5Ftoken=secret',
    'https://tiktok.com/@test','https://www.tiktok.com/@test/video/1oops','https://vm.tiktok.com/a/b',
    'https://x.com/i/bookmarks?post_id=123','https://x.com/test/status/1/photo/0',
    'https://www.reddit.com/r/test/','https://clips.twitch.tv/clip/invalid',
    'https://www.bilibili.com/video/av123?p=01','https://www.bilibili.com/video/av123?p=1&p=2',
    'https://www.loom.com/share/0123456789abcdef0123456789abcdef?password=secret'
  ]) assert.throws(() => sourceLink(raw), e => e instanceof MediaError && e.code === 'source', raw);
});

test('unknown or lookalike hosts and Instagram are never routed as an additional platform', () => {
  for (const host of ['youtube.com.example.org','fakeyoutube.com','vkvideo.ru.example.org',
    'x.com.example.org','example.org','www.instagram.com','not.tiktok.com','a.b.tumblr.com']) {
    assert.equal(serviceHost(host),false);
    assert.equal(sourceLink('https://' + host + '/watch?v=A-BC_D12345'),null);
  }
  assert.equal(sourceLink('https://example.org/video.mp4?signature=retain'),null);
  assert.equal(sourceLink(null),null);
});

// Optional compatibility check against the exact installed parser. No requests
// or media extraction. Run with a clean environment in a separate process.
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const api = fileURLToPath(new URL('../.local/cobalt/api/',import.meta.url));
if (existsSync(api+'node_modules/url-pattern')) {
  test('the installed upstream parser selects the same service for every canonical form',()=>{
    const data=examples.map(([key,path])=>[key,sourceLink('https://'+path).href]);
    const verify=`
      import {readFileSync} from 'node:fs';
      import {normalizeURL,extract} from './src/processing/url.js';
      import {testers} from './src/processing/service-patterns.js';
      const cases=JSON.parse(readFileSync(0,'utf8'));
      for(const [key,href] of cases) {
        const {host,patternMatch}=extract(normalizeURL(href));
        if (key!==host || !patternMatch || !testers[host](patternMatch)) throw Error(key+' mismatch');
      }
      console.log(cases.length);
    `;
    const n=execFileSync(process.execPath,['--input-type=module','-e',verify],{
      cwd:api,env:{PATH:process.env.PATH,API_URL:'http://127.0.0.1:9000/',DOTENV_CONFIG_PATH:'/dev/null'},
      input:JSON.stringify(data),encoding:'utf8',timeout:10000});
    assert.equal(Number(n.trim().split('\n').at(-1)),data.length);
  });
}
