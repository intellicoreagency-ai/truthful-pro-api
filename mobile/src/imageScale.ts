/** Web uploads: cap the long side at 2000 px before the file is stored, checked or uploaded.
 *  A phone photo is often 4000+ px; OCR reads a 2000 px copy just as well, and the smaller file
 *  uploads and inspects faster. Native camera capture already caps at 2000 (clientStorage). */
export const MAX_IMAGE_SIDE = 2000;

export function scaledSize(width: number, height: number, max: number = MAX_IMAGE_SIDE): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (!width || !height || longest <= max) return { width, height };
  const k = max / longest;
  return { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)) };
}

/** Downscale a web image Blob to MAX_IMAGE_SIDE. Returns the original blob untouched when it is
 *  already small enough, is not a JPEG/PNG, or cannot be decoded (the server still validates it). */
export async function downscaleWebImage(blob: Blob, mime: string): Promise<Blob> {
  if (mime !== 'image/jpeg' && mime !== 'image/png') return blob;
  try {
    const bitmap = await createImageBitmap(blob);
    const { width, height } = scaledSize(bitmap.width, bitmap.height);
    if (width === bitmap.width && height === bitmap.height) { bitmap.close(); return blob; }
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) { bitmap.close(); return blob; }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const out = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, 0.85));
    return out && out.size > 0 ? out : blob;
  } catch { return blob; }
}
