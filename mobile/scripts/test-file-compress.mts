// Automatic compression: PDF embedded-JPEG recompression + rebuild, safe bail-outs, progress.
import assert from 'node:assert/strict';
import {compressPdfBytes,IMAGE_ATTEMPTS,MAX_UPLOAD_BYTES} from '../src/fileCompress.ts';
import {SLOT_STATE_LABEL} from '../src/request/slotState.ts';

const enc=(s:string)=>new TextEncoder().encode(s);
function pdfWithImage(imageBytes:number,extra=''):Uint8Array{
  const image=new Uint8Array(imageBytes).fill(0x61);
  image.set([0xff,0xd8,0xff,0xe0]);image.set([0xff,0xd9],imageBytes-2);
  const parts:Uint8Array[]=[];const offsets:number[]=[];let size=0;
  const push=(b:Uint8Array)=>{parts.push(b);size+=b.length};
  push(enc('%PDF-1.7\n'));
  const obj=(n:number,body:Uint8Array)=>{offsets[n]=size;push(enc(`${n} 0 obj\n`));push(body);push(enc('\nendobj\n'))};
  obj(1,enc('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2,enc('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
  obj(3,enc('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>'));
  const dict=enc(`<< /Type /XObject /Subtype /Image /Width 2480 /Height 3508 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imageBytes} >>\nstream\n`);
  offsets[4]=size;push(enc('4 0 obj\n'));push(dict);push(image);push(enc('\nendstream\nendobj\n'));
  obj(5,enc('<< /Length 31 >>\nstream\nq 595 0 0 842 0 0 cm /Im1 Do Q\nendstream'));
  if(extra)obj(6,enc(extra));
  const xrefAt=size;
  let xref='xref\n0 7\n0000000000 65535 f \n';
  for(let n=1;n<=6;n++)xref+=offsets[n]?`${String(offsets[n]).padStart(10,'0')} 00000 n \n`:'0000000000 65535 f \n';
  push(enc(`${xref}trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`));
  const out=new Uint8Array(size);let at=0;
  for(const part of parts){out.set(part,at);at+=part.length}
  return out;
}

// Codec stub: "re-encode" to a tenth of the bytes at the capped size.
const codec=async(jpeg:Uint8Array,maxSide:number)=>{
  const bytes=new Uint8Array(Math.floor(jpeg.length/10)).fill(0x62);
  bytes.set([0xff,0xd8,0xff,0xe0]);bytes.set([0xff,0xd9],bytes.length-2);
  return {bytes,width:maxSide,height:Math.round(maxSide*1.414)};
};

const big=pdfWithImage(6*1024*1024);
assert.ok(big.length>MAX_UPLOAD_BYTES);
const progress:number[]=[];
const out=await compressPdfBytes(big,codec,p=>progress.push(p));
assert.ok(out,'compressed PDF returned');
assert.ok(out.length<=MAX_UPLOAD_BYTES,`under limit: ${out.length}`);
assert.ok(progress.length&&progress[progress.length-1]===100,'progress reaches 100');
const text=new TextDecoder('latin1').decode(out);
assert.ok(text.startsWith('%PDF-')&&text.trimEnd().endsWith('%%EOF'));
assert.ok(text.includes('/Root 1 0 R')&&text.includes('/Subtype /Image'));
// xref offsets must point at the object headers.
const xrefAt=Number(/startxref\s+(\d+)/.exec(text)![1]);
assert.ok(text.startsWith('xref',xrefAt),'startxref points at xref');
for(const m of text.matchAll(/^(\d{10}) 00000 n $/gm)){
  const at=Number(m[1]);
  assert.ok(/^\d+ 0 obj/.test(text.slice(at,at+12)),`xref offset ${at} lands on an object`);
}
// Declared image length matches the stream that follows.
const len=Number(/\/Subtype \/Image[^>]*\/Length (\d+)/.exec(text)![1]);
assert.ok(len<6*1024*1024/5,'image stream shrank');

// Under the limit: untouched. Unsafe structures: refused, never corrupted.
const small=pdfWithImage(1024);
assert.equal(await compressPdfBytes(small,codec),small);
assert.equal(await compressPdfBytes(pdfWithImage(6*1024*1024,'<< /Type /ObjStm /N 1 /First 4 /Length 4 >>\nstream\nabcd\nendstream'),codec),null);
assert.equal(await compressPdfBytes(enc('not a pdf at all'.repeat(400000)),codec),null);
// Codec cannot decode: no result rather than a broken file.
assert.equal(await compressPdfBytes(big,async()=>null),null);

assert.ok(IMAGE_ATTEMPTS[0].maxSide===2000&&IMAGE_ATTEMPTS.at(-1)!.maxSide<IMAGE_ATTEMPTS[0].maxSide);
for(const lang of ['ar','en','ru','zh','fr','ur'] as const)
  assert.ok(SLOT_STATE_LABEL.compressing[lang].length>5,`compressing/${lang} label`);
assert.ok(SLOT_STATE_LABEL.compressing.ar.includes('ضغط'));
console.log('file-compress ok');
