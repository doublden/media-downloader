import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { identifyExtra, extraExtensions } from '../docs/extra-media.js';

const identify = (bytes, type = 'application/octet-stream') => identifyExtra(new Blob([bytes], { type }));
const join = (...parts) => Buffer.concat(parts.map(p => Buffer.from(p)));
const num = n => { const a = Buffer.alloc(4); a.writeUInt32BE(n); return a; };
const box = (type, ...body) => {
  const payload = join(...body);
  return join(num(8 + payload.length), type, payload);
};

// Structural fixtures exercise the parsers without a local FFmpeg installation.
// They intentionally contain placeholders in place of encoded frames.
function aac(handler = 'soun', codec = 'mp4a', sampleSize = 4) {
  const description = box('stsd', num(0), num(1), box(codec, Buffer.alloc(28)));
  const samples = box('stsz', num(0), num(sampleSize), num(2));
  const track = box('trak', box('mdia', box('hdlr', num(0), num(0), handler),
    box('minf', box('stbl', description, samples))));
  return join(box('ftyp', 'isom', num(0)), box('moov', track), box('mdat', Buffer.alloc(8)));
}

function webm(codec = 'V_VP9', trackNumber = 1) {
  const ebml = (id, ...body) => {
    const bytes = join(...body);
    assert.ok(bytes.length < 127);
    return join(Buffer.from(id, 'hex'), [128 + bytes.length], bytes);
  };
  const video = ebml('e0', ebml('b0', [16]), ebml('ba', [16]));
  const track = ebml('ae', ebml('d7', [1]), ebml('83', [1]), ebml('86', codec), video);
  const block = ebml('a3', [128 + trackNumber, 0, 0, 128, 1, 2]);
  return join(ebml('1a45dfa3', ebml('4282', 'webm')),
    ebml('18538067', ebml('1654ae6b', track), ebml('1f43b675', block)));
}

const audioFrame = join([0xff, 0xfb, 0x90, 0x00], Buffer.alloc(413));
const mp3 = join('ID3', [4, 0, 0, 0, 0, 0, 3], 'tag', audioFrame, audioFrame, audioFrame);

function page(sequence, flags, packet) {
  const raw = join('OggS', [0, flags], Buffer.alloc(20), [1, packet.length], packet);
  raw.writeUInt32LE(sequence, 18);
  let crc = 0;
  for (const byte of raw) {
    crc ^= byte << 24;
    for (let i = 0; i < 8; i++) crc = crc < 0 ? (crc << 1) ^ 0x04c11db7 : crc << 1;
  }
  raw.writeUInt32LE(crc >>> 0, 22);
  return raw;
}
const headers = join(page(0, 2, join('OpusHead', [1, 1], Buffer.alloc(9))),
  page(1, 0, join('OpusTags', Buffer.alloc(8))));
const opus = join(headers, page(2, 4, [0xf8, 0xff, 0xfe]));

test('extra formats rely on the bytes, reject partial data and ignore advertised MIME', async () => {
  const samples = [
    [webm(), 'video/webm', 'webm'], [mp3, 'audio/mpeg', 'mp3'],
    [aac(), 'audio/mp4', 'm4a'], [opus, 'audio/ogg', 'opus']
  ];
  assert.deepEqual([...extraExtensions].sort(), samples.map(s => s[2]).sort());
  for (const [data, type, ext] of samples) {
    assert.deepEqual(await identify(data, 'text/html'), [type, ext]);
    assert.equal(await identify('<html>This is a sign-in page</html>', type), null);
    for (const short of [data.subarray(0, 8), data.subarray(0, data.length >> 1), data.subarray(0, -1)]) {
      assert.equal(await identify(short, type), null);
    }
    assert.equal(await identify(join(data, 'junk'), type), null);
  }
});

test('WebM requires an actual block belonging to a supported video track', async () => {
  assert.equal(await identify(webm('A_OPUS')), null);
  assert.equal(await identify(webm('V_VP9', 2)), null);
  const broken = webm();
  broken[4] = 0;
  assert.equal(await identify(broken), null);
  const fake = join([0x1a,0x45,0xdf,0xa3,0xff], 'webm', '<html>V_VP9</html>');
  assert.equal(await identify(fake), null);
});

test('M4A requires audio metadata, samples and enough payload, excluding video and protected audio', async () => {
  assert.equal(await identify(aac('vide')), null);
  assert.equal(await identify(aac('soun', 'enca')), null);
  assert.equal(await identify(aac('soun', 'mp4a', 9)), null);
  const bogus = aac();
  bogus.writeUInt32BE(0xffffffff, bogus.indexOf('stsz') + 12);
  assert.equal(await identify(bogus), null);
});

test('MP3 requires a valid chain, Ogg Opus requires checksums, sequence numbers and EOS', async () => {
  const wrongTag = Buffer.from(mp3);
  wrongTag[6] = 0x80;
  const broken = Buffer.from(opus);
  broken[broken.length - 1] ^= 1;
  for (const data of [wrongTag, audioFrame, join(audioFrame, [0], audioFrame),
    broken, headers, join(headers, page(2, 0, [1])), join(headers, page(3, 4, [1]))]) {
    assert.equal(await identify(data), null);
  }
});

test('no unbounded reads or per-frame disk accesses, even across a block boundary', async () => {
  const blob = new Blob(Array(350).fill(audioFrame));
  let calls = 0;
  const limited = {
    size: blob.size,
    slice(start, end) {
      assert.ok(end - start <= 65536);
      calls++;
      return blob.slice(start, end);
    }
  };
  assert.deepEqual(await identifyExtra(limited), ['audio/mpeg', 'mp3']);
  assert.ok(calls <= 6);
  assert.equal(await identifyExtra({size:100_000_001, slice:assert.fail}), null);
});

// Optional offline integration. No downloads or sample files are written.
const ffmpeg = process.env.FFMPEG_PATH || fileURLToPath(new URL(
  '../.local/cobalt/api/node_modules/ffmpeg-static/ffmpeg', import.meta.url));
if (existsSync(ffmpeg)) {
  test('FFmpeg generates valid WebM, MP3, fragmented M4A and Opus in memory', async () => {
    const audio = ['-f','lavfi','-i','anullsrc=r=44100:cl=mono','-t','0.12'];
    const video = ['-f','lavfi','-i','color=s=16x16:r=5','-t','0.4'];
    const generate = args => execFileSync(ffmpeg,
      ['-nostdin','-loglevel','error',...args,'pipe:1'], {timeout:10000, maxBuffer:1_000_000});
    for (const [args, mime, extension] of [
      [[...video,'-c:v','libvpx','-threads','1','-f','webm'], 'video/webm', 'webm'],
      [[...audio,'-c:a','libmp3lame','-f','mp3'], 'audio/mpeg', 'mp3'],
      [[...audio,'-c:a','aac','-movflags','frag_keyframe+empty_moov','-f','ipod'], 'audio/mp4', 'm4a'],
      [[...audio,'-c:a','libopus','-f','opus'], 'audio/ogg', 'opus']
    ]) {
      const file = generate(args);
      assert.deepEqual(await identify(file), [mime, extension]);
      assert.equal(await identify(file.subarray(0, -1)), null);
    }
    assert.equal(await identify(generate([...audio,'-c:a','libopus','-f','webm'])), null);
  });
}
