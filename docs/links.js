import { instagramLink, MediaError } from './media.js';
import { sourceLink } from './sources.js';

// Handles a share caption containing a single platform URL. Never use an
// arbitrary direct download link embedded in surrounding clipboard text.
export function sharedLink(text) {
  const input = typeof text === 'string' ? text.trim() : '';
  if (!input || input.length > 8192) return '';
  const matches = input.match(/https?:\/\/[^\s<>"“”]+/gi);
  if (matches?.length !== 1) return '';
  if (input === matches[0]) return input;
  const link = matches[0].replace(/[,;!.)\]»。]+$/u, '');
  try { return publicationLink(link) ? link : ''; } catch { return ''; }
}

// Keep the same parser and canonical forms on both sides of /api/resolve.
export function publicationLink(raw) {
  const ig = instagramLink(raw);
  if (ig) return { ...ig, service: 'instagram' };
  const source = sourceLink(raw);
  if (!source && /(^|\.)(instagram\.com|instagr\.am)$/i.test(new URL(raw).hostname)) {
    throw new MediaError('instagram');
  }
  return source;
}
