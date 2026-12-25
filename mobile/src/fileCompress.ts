/** Automatic in-app compression for uploads over the 5 MB limit, so the client never has to
 *  leave the app, shrink the file elsewhere and come back. Images are re-encoded smaller by the
 *  platform codec (canvas on web, ImageManipulator on native — see clientStorage). PDFs are
 *  rebuilt here: the large embedded JPEG page images (DCTDecode, what phone scanners produce)
 *  are re-encoded through the same codec and the file is rewritten with a fresh xref table.
 *  Anything this cannot safely rewrite (encrypted, object streams, CMYK/masked images, …)
 *  returns null and the caller keeps the original file and the normal size error. */

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
/** Aim below the hard limit so the result passes the server cap with margin. */
export const COMPRESS_TARGET_BYTES = Math.floor(4.85 * 1024 * 1024);

export type CompressProgress = (percent: number) => void;

/** Re-encode one JPEG at most `maxSide` px on the long side. Null = cannot decode. */
export type JpegCodec = (
  jpeg: Uint8Array,
  maxSide: number,
  quality: number,
) => Promise<{ bytes: Uint8Array; width: number; height: number } | null>;

/** Standalone-image attempts, gentlest first; stop at the first result under the limit.
 *  2000 px stays readable for OCR; later steps trade size only when the file is still huge. */
export const IMAGE_ATTEMPTS: readonly { maxSide: number; quality: number }[] = [
  { maxSide: 2000, quality: 0.85 },
  { maxSide: 2000, quality: 0.7 },
  { maxSide: 1600, quality: 0.7 },
  { maxSide: 1600, quality: 0.55 },
  { maxSide: 1280, quality: 0.55 },
  { maxSide: 1024, quality: 0.45 },
  { maxSide: 800, quality: 0.4 },
];

const latin1 = (bytes: Uint8Array, start = 0, end = bytes.length): string => {
  let out = '';
  for (let i = start; i < end; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, Math.min(end, i + 0x8000)));
  return out;
};
const latin1Bytes = (text: string): Uint8Array => {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i) & 0xff;
  return out;
};

type PdfObject = {
  num: number;
  gen: number;
  /** Byte range of the body (between `obj` and `endobj`) in the original file. */
  bodyStart: number;
  bodyEnd: number;
  dict: string;
  streamStart: number; // -1 when the object has no stream
  streamEnd: number;
};

/** Sequential scan of indirect objects. Streams are skipped by their declared /Length when it
 *  is a direct number, so bytes inside a JPEG are never mistaken for object headers. */
function parseObjects(text: string): Map<string, PdfObject> | null {
  const objects = new Map<string, PdfObject>();
  const header = /(\d+)\s+(\d+)\s+obj\b/g;
  let match: RegExpExecArray | null;
  while ((match = header.exec(text))) {
    const num = Number(match[1]);
    const gen = Number(match[2]);
    const bodyStart = match.index + match[0].length;
    const streamAt = text.indexOf('stream', bodyStart);
    const endobjAt = text.indexOf('endobj', bodyStart);
    if (endobjAt < 0) return null;
    let dict = '';
    let streamStart = -1;
    let streamEnd = -1;
    let bodyEnd = endobjAt;
    if (streamAt >= 0 && streamAt < endobjAt && text.slice(bodyStart, streamAt).includes('<<')) {
      dict = text.slice(bodyStart, streamAt);
      streamStart = streamAt + 'stream'.length;
      if (text[streamStart] === '\r') streamStart++;
      if (text[streamStart] === '\n') streamStart++;
      const length = /\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(dict);
      if (length) {
        streamEnd = streamStart + Number(length[1]);
        if (streamEnd > text.length) return null;
        const end = text.indexOf('endobj', streamEnd);
        if (end < 0) return null;
        bodyEnd = end;
        header.lastIndex = end + 'endobj'.length;
      } else {
        streamEnd = text.indexOf('endstream', streamStart);
        if (streamEnd < 0) return null;
        // The EOL before endstream is not part of the stream data.
        if (text[streamEnd - 1] === '\n') streamEnd--;
        if (text[streamEnd - 1] === '\r') streamEnd--;
        header.lastIndex = bodyEnd + 'endobj'.length;
      }
    } else {
      dict = text.slice(bodyStart, endobjAt);
      header.lastIndex = endobjAt + 'endobj'.length;
    }
    objects.set(`${num} ${gen}`, { num, gen, bodyStart, bodyEnd, dict, streamStart, streamEnd });
  }
  return objects.size ? objects : null;
}

const dictNumber = (dict: string, key: string): number | null => {
  const m = new RegExp(`/${key}\\s+(\\d+)`).exec(dict);
  return m ? Number(m[1]) : null;
};

/** An embedded JPEG we can safely re-encode: plain 8-bit DCT image, no mask/decode tricks. */
function compressibleImage(object: PdfObject): { width: number; height: number } | null {
  const { dict } = object;
  if (object.streamStart < 0) return null;
  if (!/\/Subtype\s*\/Image\b/.test(dict)) return null;
  if (!/\/Filter\s*(\[\s*)?\/DCTDecode\b/.test(dict)) return null;
  if (/\/SMask\b|\/Mask\b|\/Decode\b|\/DeviceCMYK\b|\/Separation\b|\/DeviceN\b/.test(dict)) return null;
  const bits = dictNumber(dict, 'BitsPerComponent');
  if (bits !== null && bits !== 8) return null;
  const width = dictNumber(dict, 'Width');
  const height = dictNumber(dict, 'Height');
  if (!width || !height) return null;
  return { width, height };
}

/** Rewrite an image dict for its re-encoded stream, keeping every other entry untouched. */
function imageDict(dict: string, width: number, height: number, length: number): string {
  let out = dict
    .replace(/\/DecodeParms\s*(<<[^>]*>>|\[[^\]]*\]|\d+\s+\d+\s+R)/, '')
    .replace(/\/Length\s+(\d+\s+\d+\s+R|\d+)/, `/Length ${length}`)
    .replace(/\/Width\s+\d+/, `/Width ${width}`)
    .replace(/\/Height\s+\d+/, `/Height ${height}`)
    .replace(/\/Filter\s*(\[[^\]]*\]|\/\w+)/, '/Filter /DCTDecode');
  if (/\/ColorSpace\b/.test(out)) out = out.replace(/\/ColorSpace\s*(\[[^\]]*\]|\/\w+|\d+\s+\d+\s+R)/, '/ColorSpace /DeviceRGB');
  else out = out.replace('>>', '/ColorSpace /DeviceRGB >>');
  if (!/\/BitsPerComponent\b/.test(out)) out = out.replace('>>', '/BitsPerComponent 8 >>');
  return out;
}

function rebuild(
  original: Uint8Array,
  objects: Map<string, PdfObject>,
  replaced: Map<string, { dict: string; stream: Uint8Array }>,
  trailer: string,
): Uint8Array {
  const sorted = [...objects.values()].sort((a, b) => a.num - b.num || a.gen - b.gen);
  const chunks: Uint8Array[] = [];
  const offsets = new Map<string, number>();
  let size = 0;
  const push = (chunk: Uint8Array) => { chunks.push(chunk); size += chunk.length; };
  push(latin1Bytes('%PDF-1.7\n%\xe2\xe3\xcf\xd3\n'));
  for (const object of sorted) {
    offsets.set(`${object.num} ${object.gen}`, size);
    push(latin1Bytes(`${object.num} ${object.gen} obj\n`));
    const replacement = replaced.get(`${object.num} ${object.gen}`);
    if (replacement) {
      push(latin1Bytes(`${replacement.dict.trim()}\nstream\n`));
      push(replacement.stream);
      push(latin1Bytes('\nendstream\n'));
    } else {
      push(original.subarray(object.bodyStart, object.bodyEnd));
      if (original[object.bodyEnd - 1] !== 0x0a) push(latin1Bytes('\n'));
    }
    push(latin1Bytes('endobj\n'));
  }
  const maxNum = sorted[sorted.length - 1].num;
  const xrefAt = size;
  let xref = `xref\n0 ${maxNum + 1}\n0000000000 65535 f \n`;
  for (let num = 1; num <= maxNum; num++) {
    const entry = sorted.find((o) => o.num === num);
    xref += entry
      ? `${String(offsets.get(`${entry.num} ${entry.gen}`)).padStart(10, '0')} ${String(entry.gen).padStart(5, '0')} n \n`
      : '0000000000 65535 f \n';
  }
  xref += `trailer\n<< /Size ${maxNum + 1} ${trailer} >>\nstartxref\n${xrefAt}\n%%EOF\n`;
  push(latin1Bytes(xref));
  const out = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) { out.set(chunk, at); at += chunk.length; }
  return out;
}

/**
 * Compress a PDF over the limit by re-encoding its embedded JPEG page images.
 * Returns the smaller PDF (<= MAX_UPLOAD_BYTES), or null when it cannot be done safely
 * or the result would still be over the limit. Progress is reported per image/pass.
 */
export async function compressPdfBytes(
  bytes: Uint8Array,
  codec: JpegCodec,
  onProgress?: CompressProgress,
): Promise<Uint8Array | null> {
  if (bytes.length <= MAX_UPLOAD_BYTES) return bytes;
  const text = latin1(bytes);
  if (!text.startsWith('%PDF-')) return null;
  // Encrypted files and object streams cannot be rebuilt from a plain object scan.
  if (/\/Encrypt\b/.test(text) || /\/ObjStm\b/.test(text)) return null;
  const root = /\/Root\s+(\d+)\s+(\d+)\s+R/g;
  let rootRef: string | null = null;
  for (let m = root.exec(text); m; m = root.exec(text)) rootRef = `${m[1]} ${m[2]}`;
  if (!rootRef) return null;
  const objects = parseObjects(text);
  if (!objects || !objects.has(rootRef)) return null;
  // An xref-stream object is dropped by the rebuild (a classic xref table replaces it).
  for (const [key, object] of objects) if (/\/Type\s*\/XRef\b/.test(object.dict)) objects.delete(key);

  const images = [...objects.values()]
    .map((object) => ({ object, info: compressibleImage(object) }))
    .filter((x): x is { object: PdfObject; info: { width: number; height: number } } => !!x.info)
    .filter((x) => x.object.streamEnd - x.object.streamStart >= 64 * 1024);
  if (!images.length) return null;
  const imageBytes = images.reduce((sum, x) => sum + (x.object.streamEnd - x.object.streamStart), 0);
  const otherBytes = bytes.length - imageBytes;
  if (otherBytes >= COMPRESS_TARGET_BYTES) return null;
  const budget = COMPRESS_TARGET_BYTES - otherBytes;
  const ratio = budget / imageBytes;

  const trailerParts = [`/Root ${rootRef} R`];
  const info = /\/Info\s+(\d+)\s+(\d+)\s+R/g;
  let infoRef: string | null = null;
  for (let m = info.exec(text); m; m = info.exec(text)) infoRef = `${m[1]} ${m[2]}`;
  if (infoRef && objects.has(infoRef)) trailerParts.push(`/Info ${infoRef} R`);
  const id = /\/ID\s*(\[[^\]]*\])/.exec(text.slice(text.lastIndexOf('trailer')));
  if (id) trailerParts.push(`/ID ${id[1]}`);

  // Gentlest pass first; strengthen only while the result is still over the limit.
  const baseScale = Math.min(1, Math.max(0.2, Math.sqrt(ratio) * 1.05));
  const baseQuality = ratio > 0.7 ? 0.8 : ratio > 0.45 ? 0.7 : ratio > 0.3 ? 0.6 : ratio > 0.18 ? 0.5 : 0.42;
  const passes = [
    { scale: baseScale, quality: baseQuality },
    { scale: baseScale * 0.75, quality: Math.max(0.35, baseQuality - 0.12) },
    { scale: baseScale * 0.55, quality: Math.max(0.3, baseQuality - 0.2) },
  ];
  let best: Uint8Array | null = null;
  for (let pass = 0; pass < passes.length; pass++) {
    const { scale, quality } = passes[pass];
    const replaced = new Map<string, { dict: string; stream: Uint8Array }>();
    let done = 0;
    for (const { object, info: dims } of images) {
      const maxSide = Math.max(320, Math.min(2000, Math.round(Math.max(dims.width, dims.height) * scale)));
      const encoded = await codec(bytes.subarray(object.streamStart, object.streamEnd), maxSide, quality);
      done++;
      onProgress?.(Math.min(99, Math.round(((pass * images.length + done) / (passes.length * images.length)) * 100)));
      if (!encoded || encoded.bytes.length >= object.streamEnd - object.streamStart) continue;
      replaced.set(`${object.num} ${object.gen}`, {
        dict: imageDict(object.dict, encoded.width, encoded.height, encoded.bytes.length),
        stream: encoded.bytes,
      });
    }
    if (!replaced.size) return null;
    const out = rebuild(bytes, objects, replaced, trailerParts.join(' '));
    if (!best || out.length < best.length) best = out;
    if (out.length <= COMPRESS_TARGET_BYTES) break;
  }
  onProgress?.(100);
  return best && best.length <= MAX_UPLOAD_BYTES ? best : null;
}
