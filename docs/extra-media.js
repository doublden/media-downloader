// Byte-level container checks for Cobalt responses. Playback is checked separately.
// Read only bounded slices and skip over encoded media wherever the format allows.
export const extraExtensions = ['webm', 'mp3', 'm4a', 'opus'];

const invalid = Symbol('invalid media');
function check(ok) { if (!ok) throw invalid; }
const ascii = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));
const u32 = (b, i) => (b[i] * 0x1000000 + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3]);

function reader(blob) {
  let start = -1, cache;
  return async (pos, length) => {
    check(pos >= 0 && length >= 0 && length <= 65536 && pos + length <= blob.size);
    if (!cache || pos < start || pos + length > start + cache.length) {
      start = pos;
      cache = new Uint8Array(await blob.slice(start, start + 65536).arrayBuffer());
    }
    return cache.subarray(pos - start, pos - start + length);
  };
}

// MPEG-1/2/2.5 Layer III. An ID3 tag alone does not identify an audio file.
async function mp3(read, size, head) {
  let pos = 0, end = size;
  if (ascii(head, 0, 3) === 'ID3') {
    check([2, 3, 4].includes(head[3]) && head.subarray(6, 10).every(x => x < 128));
    pos = 10 + head.subarray(6, 10).reduce((n, x) => n * 128 + x, 0);
    if (head[3] === 4 && (head[5] & 16)) pos += 10;
  }
  if (end >= 128 && ascii(await read(end - 128, 3), 0, 3) === 'TAG') end -= 128;
  const first = pos;
  let frames = 0, rate, declared;
  while (pos < end) {
    const b = await read(pos, 4);
    const ver = (b[1] >> 3) & 3, hz = (b[2] >> 2) & 3;
    check(b[0] === 255 && (b[1] & 0xe6) === 0xe2 && ver !== 1 && hz !== 3);
    const hzNow = [44100, 48000, 32000][hz] / [4, 0, 2, 1][ver];
    const kbps = (ver === 3 ? [0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]
      : [0,8,16,24,32,40,48,56,64,80,96,112,128,144,160])[b[2] >> 4];
    check(kbps && (!rate || rate === hzNow) && ++frames <= 1_000_000);
    rate = hzNow;
    const next = pos + Math.floor((ver === 3 ? 144000 : 72000) * kbps / rate) + ((b[2] >> 1) & 1);
    check(next <= end);
    if (frames === 1) {
      const mono = (b[3] >> 6) === 3;
      const xing = pos + 4 + (ver === 3 ? (mono ? 17 : 32) : (mono ? 9 : 17));
      if (xing + 16 <= next) {
        const info = await read(xing, 16);
        if (['Xing', 'Info'].includes(ascii(info, 0, 4))) {
          if (info[7] & 1) declared = u32(info, 8);
          if (info[7] & 2) check(u32(info, declared === undefined ? 8 : 12) === end - first);
        }
      }
    }
    pos = next;
  }
  check(frames >= 2 && (declared === undefined || declared === frames - 1 || declared === frames));
  return ['audio/mpeg', 'mp3'];
}

// ISO BMFF. An AAC/ALAC track in a video must not cause the file to be named .m4a.
async function m4a(read, size, head) {
  check(/^(M4A |isom|iso[2-9]|mp4[12]|dash|cmfa)$/.test(ascii(head, 8, 4)));
  let count = 0, audio = false, payload = 0, required = 0, samples = 0;
  async function sampleSizes(pos, end, n, stride, defaultSize, column = 0) {
    check(n <= 1_000_000 && pos + n * stride <= end);
    samples += n;
    if (!stride) { check(!n || defaultSize); required += n * defaultSize; return; }
    for (let i = 0; i < n;) {
      const chunk = Math.min(n - i, Math.floor(65536 / stride));
      const b = await read(pos + i * stride, chunk * stride);
      for (let j = 0; j < chunk; j++) required += u32(b, j * stride + column);
      i += chunk;
    }
  }
  async function scan(parent, pos, end, track) {
    let defaultSize = 0;
    while (pos < end) {
      check(++count <= 8192 && end - pos >= 8);
      const b = await read(pos, 8), type = ascii(b, 4, 4);
      let length = u32(b, 0), header = 8;
      if (length === 1) {
        const extended = await read(pos + 8, 8);
        check(u32(extended, 0) === 0);
        length = u32(extended, 4);
        header = 16;
      }
      check(length >= header && pos + length <= end);
      const p = pos + header, next = pos + length, len = next - p;
      if (!pos) check(type === 'ftyp' && len >= 8 && len % 4 === 0);
      if (parent === 'root' && type === 'mdat') payload += len;
      if (parent === 'moov' && type === 'trak') {
        const t = {};
        await scan(type, p, next, t);
        if (t.sound && t.codec) audio = true;
      } else if (['root/moov','root/moof','moof/traf','trak/mdia','mdia/minf','minf/stbl'].includes(parent + '/' + type)) {
        await scan(type, p, next, track);
      } else if (parent === 'mdia' && type === 'hdlr') {
        check(len >= 12);
        const kind = ascii(await read(p + 8, 4), 0, 4);
        check(kind !== 'vide');
        track.sound = kind === 'soun';
      } else if (parent === 'stbl' && type === 'stsd') {
        check(len >= 44);
        const entry = await read(p, 16);
        check(u32(entry, 4) === 1 && u32(entry, 8) === len - 8);
        track.codec = ['mp4a','alac'].includes(ascii(entry, 12, 4));
      } else if (parent === 'stbl' && type === 'stsz') {
        check(len >= 12);
        const st = await read(p, 12), fixed = u32(st, 4);
        await sampleSizes(p + 12, next, u32(st, 8), fixed ? 0 : 4, fixed);
      } else if (parent === 'traf' && type === 'tfhd') {
        check(len >= 8);
        const flags = u32(await read(p, 4), 0);
        if (flags & 16) {
          const offset = p + 8 + ((flags & 1) ? 8 : 0) + ((flags & 2) ? 4 : 0) + ((flags & 8) ? 4 : 0);
          check(offset + 4 <= next);
          defaultSize = u32(await read(offset, 4), 0);
        }
      } else if (parent === 'traf' && type === 'trun') {
        check(len >= 8);
        const run = await read(p, 8), flags = u32(run, 0), n = u32(run, 4);
        const offset = p + 8 + ((flags & 1) ? 4 : 0) + ((flags & 4) ? 4 : 0);
        const stride = [256,512,1024,2048].filter(bit => flags & bit).length * 4;
        check(offset + stride * n <= next);
        if (flags & 512) await sampleSizes(offset, next, n, stride, 0, (flags & 256) ? 4 : 0);
        else await sampleSizes(offset, next, n, 0, defaultSize);
      }
      pos = next;
    }
  }
  await scan('root', 0, size);
  check(audio && samples && required > 0 && required <= payload);
  return ['audio/mp4', 'm4a'];
}

// EBML variable-length integers. Element IDs retain the marker bit.
function vint(b, at, id = false) {
  const width = Math.clz32(b[at]) - 23;
  check(width <= (id ? 4 : 8) && at + width <= b.length);
  const mask = 255 >> width;
  let n = id ? b[at] : b[at] & mask, unknown = !id && n === mask;
  for (let i = 1; i < width; i++) {
    n = n * 256 + b[at + i];
    unknown = unknown && b[at + i] === 255;
  }
  return [unknown ? -1 : n, width];
}

async function webm(read, size) {
  let doc = false, segment = false, videoBlock = false, count = 0;
  const tracks = new Set();
  async function scan(parent, pos, end, track) {
    while (pos < end) {
      check(++count <= 500_000);
      const head = await read(pos, Math.min(12, end - pos));
      const [id, a] = vint(head, 0, true), [length, b] = vint(head, a);
      const p = pos + a + b;
      // Streaming WebM often has an unknown Segment size. Each Cluster must be complete.
      check(length >= 0 || (parent === 0 && id === 0x18538067));
      const next = length < 0 ? end : p + length;
      check(next <= end);
      if (parent === 0 && id === 0x1a45dfa3) {
        check(!doc && !pos);
        await scan(id, p, next);
      } else if (parent === 0x1a45dfa3 && id === 0x4282) {
        check(length === 4 && ascii(await read(p, 4), 0, 4) === 'webm');
        doc = true;
      } else if (parent === 0 && id === 0x18538067) {
        check(doc && !segment);
        segment = true;
        await scan(id, p, next);
      } else if (parent === 0x18538067 && (id === 0x1654ae6b || id === 0x1f43b675)) {
        await scan(id, p, next);
      } else if (parent === 0x1654ae6b && id === 0xae) {
        const t = {};
        await scan(id, p, next, t);
        if (t[0x83] === 1 && t[0xd7] && t[0xb0] && t[0xba] && t.codec) tracks.add(t[0xd7]);
      } else if (parent === 0xae && id === 0xe0) {
        await scan(id, p, next, track);
      } else if ((parent === 0xae && (id === 0x83 || id === 0xd7)) ||
                 (parent === 0xe0 && (id === 0xb0 || id === 0xba))) {
        check(length > 0 && length <= 4);
        track[id] = (await read(p, length)).reduce((n, x) => n * 256 + x, 0);
      } else if (parent === 0xae && id === 0x86) {
        check(length > 0 && length <= 64);
        track.codec = ['V_VP8','V_VP9','V_AV1'].includes(ascii(await read(p, length), 0, length));
      } else if (parent === 0x1f43b675 && id === 0xa0) {
        await scan(id, p, next);
      } else if ((parent === 0x1f43b675 && id === 0xa3) || (parent === 0xa0 && id === 0xa1)) {
        const [number, width] = vint(await read(p, Math.min(8, length)), 0);
        check(number > 0 && length > width + 3);
        if (tracks.has(number)) videoBlock = true;
      }
      pos = next;
    }
  }
  await scan(0, 0, size);
  check(videoBlock);
  return ['video/webm', 'webm'];
}

const crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
  let x = i << 24;
  for (let k = 0; k < 8; k++) x = (x << 1) ^ ((x >>> 31) ? 0x04c11db7 : 0);
  return x;
});

// A single Ogg Opus stream, including the terminal page and all page CRCs.
async function opus(read, size) {
  let serial, page = 0, pos = 0, continued = false, packets = 0;
  while (pos < size) {
    const head = await read(pos, 27), flags = head[5], n = head[26];
    const view = new DataView(head.buffer, head.byteOffset, 27);
    check(ascii(head, 0, 4) === 'OggS' && !head[4] && flags < 8 && n && page < 100_000);
    if (!page) serial = u32(head, 14);
    check(serial === u32(head, 14) && view.getUint32(18, true) === page);
    check(!!(flags & 1) === continued && !!(flags & 2) === (page === 0));
    const laces = await read(pos + 27, n), offset = 27 + n;
    const length = offset + laces.reduce((a, b) => a + b, 0);
    const b = await read(pos, length);
    if (!page) check(n === 1 && laces[0] >= 19 && ascii(b, offset, 8) === 'OpusHead' &&
      b[offset + 8] === 1 && b[offset + 9] > 0);
    if (page === 1) check(length - offset >= 16 && ascii(b, offset, 8) === 'OpusTags');
    for (const lace of laces) if (lace < 255) packets++;
    continued = laces[n - 1] === 255;
    let crc = 0;
    for (let i = 0; i < b.length; i++) {
      const byte = i >= 22 && i < 26 ? 0 : b[i];
      crc = (crc << 8) ^ crcTable[(crc >>> 24) ^ byte];
    }
    check((crc >>> 0) === view.getUint32(22, true));
    pos += length;
    check(!!(flags & 4) === (pos === size));
    page++;
  }
  check(page >= 3 && packets > 2 && !continued);
  return ['audio/ogg', 'opus'];
}

export async function identifyExtra(blob) {
  if (!blob || !Number.isSafeInteger(blob.size) || blob.size < 16 || blob.size > 100_000_000) return null;
  const read = reader(blob);
  try {
    const head = await read(0, 16);
    if (u32(head, 0) === 0x1a45dfa3) return await webm(read, blob.size);
    if (ascii(head, 4, 4) === 'ftyp') return await m4a(read, blob.size, head);
    if (ascii(head, 0, 4) === 'OggS') return await opus(read, blob.size);
    if (ascii(head, 0, 3) === 'ID3' || head[0] === 255) return await mp3(read, blob.size, head);
    return null;
  } catch (error) {
    if (error !== invalid) throw error;
    return null;
  }
}
