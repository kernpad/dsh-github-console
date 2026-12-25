import { inflateRawSync } from 'node:zlib';

const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;

/**
 * Extract text members from a regular (non-ZIP64) archive.
 * This is intentionally a small reader for Actions log archives, not a general-purpose unzipper.
 * Every member is bounded so a hostile archive cannot expand without limit.
 */
export function extractZipText(buffer, options = {}) {
  const maxEntries = options.maxEntries ?? 500;
  const maxEntryBytes = options.maxEntryBytes ?? 1024 * 1024;
  const maxTotalBytes = options.maxTotalBytes ?? 6 * 1024 * 1024;
  if (!Buffer.isBuffer(buffer) || buffer.length < 22) throw new Error('Not a ZIP archive');

  const searchStart = Math.max(0, buffer.length - 65557);
  let eocd = -1;
  for (let i = buffer.length - 22; i >= searchStart; i--) {
    if (buffer.readUInt32LE(i) === EOCD) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('ZIP directory not found');
  const entries = buffer.readUInt16LE(eocd + 10);
  const dirSize = buffer.readUInt32LE(eocd + 12);
  const dirOffset = buffer.readUInt32LE(eocd + 16);
  if (entries === 0xffff || dirOffset === 0xffffffff || dirSize === 0xffffffff) throw new Error('ZIP64 archives are not supported');
  if (entries > maxEntries) throw new Error(`ZIP contains too many entries (${entries})`);
  if (dirOffset + dirSize > buffer.length) throw new Error('ZIP directory is out of bounds');

  const files = [];
  let total = 0;
  let cursor = dirOffset;
  for (let n = 0; n < entries; n++) {
    if (cursor + 46 > dirOffset + dirSize || buffer.readUInt32LE(cursor) !== CENTRAL) throw new Error('Invalid ZIP central directory');
    const flags = buffer.readUInt16LE(cursor + 8);
    const method = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const uncompressedSize = buffer.readUInt32LE(cursor + 24);
    const nameLen = buffer.readUInt16LE(cursor + 28);
    const extraLen = buffer.readUInt16LE(cursor + 30);
    const commentLen = buffer.readUInt16LE(cursor + 32);
    const localOffset = buffer.readUInt32LE(cursor + 42);
    if (cursor + 46 + nameLen > buffer.length) throw new Error('Invalid ZIP entry name');
    const name = buffer.subarray(cursor + 46, cursor + 46 + nameLen).toString((flags & 0x800) ? 'utf8' : 'latin1').replace(/\\/g, '/');
    cursor += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith('/')) continue;
    if (flags & 0x1) throw new Error('Encrypted ZIP entries are not supported');
    if (method !== 0 && method !== 8) throw new Error(`Unsupported ZIP compression method ${method}`);
    if (uncompressedSize > maxEntryBytes) {
      files.push({ name, text: `[log omitted: ${uncompressedSize} bytes exceeds the per-entry limit]`, truncated: true });
      continue;
    }
    if (localOffset + 30 > buffer.length || buffer.readUInt32LE(localOffset) !== LOCAL) throw new Error('Invalid ZIP local header');
    const localName = buffer.readUInt16LE(localOffset + 26);
    const localExtra = buffer.readUInt16LE(localOffset + 28);
    const start = localOffset + 30 + localName + localExtra;
    const end = start + compressedSize;
    if (end > buffer.length) throw new Error('ZIP entry data is out of bounds');
    const compressed = buffer.subarray(start, end);
    let raw;
    try {
      raw = method === 0 ? compressed : inflateRawSync(compressed, { maxOutputLength: Math.max(1, maxEntryBytes) });
    } catch {
      files.push({ name, text: '[log omitted: the entry could not be decompressed within the size limit]', truncated: true });
      continue;
    }
    const remaining = Math.max(0, maxTotalBytes - total);
    const slice = raw.subarray(0, Math.min(raw.length, remaining));
    const text = slice.toString('utf8');
    total += slice.length;
    files.push({ name, text, truncated: raw.length > slice.length });
  }
  return files;
}
