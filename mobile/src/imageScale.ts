import {COMPRESS_TARGET_BYTES,IMAGE_ATTEMPTS,MAX_UPLOAD_BYTES,type CompressProgress,type JpegCodec} from './fileCompress';
/** Web uploads: cap the long side at 2000 px before the file is stored, checked or uploaded.
 *  A phone photo is often 4000+ px; OCR reads a 2000 px copy just as well, and the smaller file
 *  uploads and inspects faster. Native camera capture already caps at 2000 (clientStorage). */
export const MAX_IMAGE_SIDE = 2000;

/** Decode honouring the photo's EXIF orientation, so a sideways phone photo of a passport is
 *  re-encoded upright for OCR instead of rotated. Falls back to a plain decode where the
 *  option is unsupported. */
async function decodeOriented(blob: Blob): Promise<ImageBitmap> {
  try { return await createImageBitmap(blob, { imageOrientation: 'from-image' }); }
  catch { return createImageBitmap(blob); }
}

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
    const bitmap = await decodeOriented(blob);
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


async function encodeCanvas(bitmap:ImageBitmap,maxSide:number,mime:string,quality:number):Promise<{blob:Blob;width:number;height:number}|null>{
  const {width,height}=scaledSize(bitmap.width,bitmap.height,maxSide);
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');
  if(!ctx)return null;
  if(mime==='image/jpeg'){ctx.fillStyle='#FFFFFF';ctx.fillRect(0,0,width,height)}
  ctx.drawImage(bitmap,0,0,width,height);
  const blob=await new Promise<Blob|null>((resolve)=>canvas.toBlob(resolve,mime,quality));
  return blob&&blob.size>0?{blob,width,height}:null;
}

/** Web JPEG codec for PDF page images (fileCompress): decode, cap the long side, re-encode. */
export const webJpegCodec:JpegCodec=async(jpeg,maxSide,quality)=>{
  try{
    const bitmap=await createImageBitmap(new Blob([jpeg as BlobPart],{type:'image/jpeg'}));
    try{
      const out=await encodeCanvas(bitmap,maxSide,'image/jpeg',quality);
      return out?{bytes:new Uint8Array(await out.blob.arrayBuffer()),width:out.width,height:out.height}:null;
    }finally{bitmap.close()}
  }catch{return null}
};

/**
 * Prepare a web image for upload: cap at 2000 px as before, and when the file is over the
 * 5 MB limit keep re-encoding smaller (JPEG, gentlest first) until it fits — automatically,
 * in place, with progress. Returns the smallest result; the caller still validates size.
 */
export async function compressWebImage(blob:Blob,mime:string,onProgress?:CompressProgress):Promise<{blob:Blob;mime:string}>{
  if(mime!=='image/jpeg'&&mime!=='image/png')return{blob,mime};
  let bitmap:ImageBitmap;
  try{bitmap=await decodeOriented(blob)}catch{return{blob,mime}}
  try{
    const overLimit=blob.size>MAX_UPLOAD_BYTES;
    if(!overLimit){
      // Always re-encode, even a small image: this bakes the EXIF orientation into the pixels.
      // Passing the original through left a rotated phone photo rotated for OCR (which ignores
      // EXIF), so a real passport read as no document at all.
      const out=await encodeCanvas(bitmap,MAX_IMAGE_SIDE,mime,0.9);
      return out&&out.blob.size<=MAX_UPLOAD_BYTES?{blob:out.blob,mime}:{blob,mime};
    }
    let best:{blob:Blob;mime:string}={blob,mime};
    for(let i=0;i<IMAGE_ATTEMPTS.length;i++){
      const {maxSide,quality}=IMAGE_ATTEMPTS[i];
      // A PNG photo/scan over the limit only fits as JPEG; flatten on white.
      const out=await encodeCanvas(bitmap,maxSide,'image/jpeg',quality);
      onProgress?.(Math.min(99,Math.round(((i+1)/IMAGE_ATTEMPTS.length)*100)));
      if(out&&out.blob.size<best.blob.size)best={blob:out.blob,mime:'image/jpeg'};
      if(best.blob.size<=COMPRESS_TARGET_BYTES)break;
    }
    onProgress?.(100);
    return best;
  }finally{bitmap.close()}
}
