import {Alert,Linking,Platform,Share} from 'react-native';
import {Directory,File,Paths} from 'expo-file-system';
import * as Picker from 'expo-document-picker';
import * as Camera from 'expo-image-picker';
import {ImageManipulator,SaveFormat} from 'expo-image-manipulator';
import * as Sharing from 'expo-sharing';
import type {ClientRequest,ClientFile} from './clientModel';
import {makeId,migrateLegacyAction,validateFile,validateFileSignature,shareSummary} from './clientModel';
import {downloadRemote,hasSession} from './api';
import {tr,type Lang} from './i18n';
import {downscaleWebImage} from './imageScale';
const key='truthful-client-workspace-v1';
const db=()=>new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open('truthful-client-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
export function readRequests():ClientRequest[]{try{const raw=Platform.OS==='web'?localStorage.getItem(key):new File(Paths.document,key+'.json').textSync();if(!raw)return [];const a=JSON.parse(raw);return Array.isArray(a)?a.filter(r=>r&&typeof r.id==='string'&&Array.isArray(r.files)&&Array.isArray(r.events)&&r.money).map(migrateLegacyAction):[]}catch{return []}}
export function writeRequests(r:ClientRequest[]){if(Platform.OS==='web')localStorage.setItem(key,JSON.stringify(r));else new File(Paths.document,key+'.json').writeSync(JSON.stringify(r));}
async function storeBytes(id:string,blob:Blob){const d=await db();try{await new Promise<void>((res,rej)=>{const t=d.transaction('files','readwrite');t.objectStore('files').put(blob,id);t.oncomplete=()=>res();t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})}finally{d.close()}}
/** Deletes stored attachment bytes no saved request references (removed attachments, abandoned drafts, demo files).
 *  Call only at startup, before any unsaved in-memory draft holds new files. */
export async function pruneOrphanFiles(records:ClientRequest[]){const keep=new Set(records.flatMap(r=>r.files.map(f=>f.id)));if(Platform.OS!=='web'){for(const item of new Directory(Paths.document).list()){if(item instanceof File&&/^([a-z0-9]+-[a-z0-9]{1,7}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/.test(item.name)&&!keep.has(item.name)){try{item.delete()}catch{}}}return}const d=await db();try{await new Promise<void>((res,rej)=>{const t=d.transaction('files','readwrite');const store=t.objectStore('files');const r=store.getAllKeys();r.onsuccess=()=>{for(const k of r.result)if(!keep.has(String(k)))store.delete(k)};t.oncomplete=()=>res();t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})}finally{d.close()}}
async function getLocalBytes(f:ClientFile):Promise<Blob>{if(Platform.OS!=='web'){const bytes=await new File(Paths.document,f.id).bytes();return new Blob([new Uint8Array(bytes)],{type:f.mime})}const d=await db();try{return await new Promise<Blob>((res,rej)=>{const t=d.transaction('files','readonly');const r=t.objectStore('files').get(f.id);r.onsuccess=()=>r.result?res(r.result):rej(Error('missing'));r.onerror=()=>rej(r.error)})}finally{d.close()}}
/** Local copy first; falls back to the encrypted server copy (e.g. a request made on another device). */
export async function getBytes(f:ClientFile):Promise<Blob>{try{return await getLocalBytes(f)}catch(e){if(f.remoteId&&hasSession())return await downloadRemote(f.remoteId);throw e}}
async function savePickedFile(uri:string,name:string,declaredMime:string,label:ClientFile['label'],kind:ClientFile['kind']):Promise<ClientFile>{
  const id=makeId();
  let blob=Platform.OS==='web'?await (await fetch(uri)).blob():undefined;
  const source=blob?undefined:new File(uri);
  // Web: cap images at 2000px on the long side BEFORE storing/checking/uploading (native camera
  // capture already does this). Done before the size check, so a huge phone photo that shrinks
  // under the limit is accepted at its smaller size; the signature is still verified first.
  const ext=name.split('.').pop()?.toLowerCase();
  const imageMime=ext==='jpg'||ext==='jpeg'?'image/jpeg':ext==='png'?'image/png':null;
  if(blob&&imageMime){
    validateFileSignature(imageMime,new Uint8Array(await blob.slice(0,8).arrayBuffer()));
    blob=await downscaleWebImage(blob,imageMime);
  }
  const size=blob?.size??source!.size;
  const mime=validateFile(name,declaredMime,size);
  const bytes=blob?new Uint8Array(await blob.slice(0,8).arrayBuffer()):new Uint8Array((await source!.bytes()).slice(0,8));
  validateFileSignature(mime,bytes);
  if(blob)await storeBytes(id,blob);else source!.copy(new File(Paths.document,id));
  return {id,name,mime,size,kind,label,createdAt:new Date().toISOString()};
}

export async function pickClientFile(label:ClientFile['label'],kind:ClientFile['kind']='source'):Promise<ClientFile|null>{
  const result=await Picker.getDocumentAsync({type:['application/pdf','image/jpeg','image/png'],copyToCacheDirectory:true,multiple:false});
  const asset=result.canceled?undefined:result.assets[0];
  return asset?savePickedFile(asset.uri,asset.name,asset.mimeType??'',label,kind):null;
}

const documentPickerCopy:Record<Lang,readonly string[]>={
  ar:['إرفاق مستند','تصوير بالكاميرا','اختيار PDF أو صورة','إلغاء','الكاميرا غير متاحة. يمكنك اختيار ملف أو تفعيل الإذن في الإعدادات.','فتح الإعدادات'],
  en:['Attach a document','Take a photo','Choose PDF or image','Cancel','Camera access is unavailable. You can choose a file or enable access in Settings.','Open settings'],
  ru:['Прикрепить документ','Сделать фото','Выбрать PDF или изображение','Отмена','Камера недоступна. Выберите файл или разрешите доступ в настройках.','Открыть настройки'],
  zh:['附加文件','拍照','选择 PDF 或图片','取消','无法访问相机。您可以选择文件或在设置中允许访问。','打开设置'],
  fr:['Joindre un document','Prendre une photo','Choisir un PDF ou une image','Annuler','La caméra est inaccessible. Choisissez un fichier ou autorisez l’accès dans les réglages.','Ouvrir les réglages'],
  ur:['دستاویز منسلک کریں','تصویر کھینچیں','PDF یا تصویر منتخب کریں','منسوخ کریں','کیمرہ دستیاب نہیں۔ فائل منتخب کریں یا ترتیبات میں رسائی دیں۔','ترتیبات کھولیں'],
};

async function takeDocumentPhoto(label:ClientFile['label'],lang:Lang):Promise<ClientFile|null>{
  const [title,,choose,cancel,unavailable,settings]=documentPickerCopy[lang];
  const permission=await Camera.requestCameraPermissionsAsync();
  if(!permission.granted){
    return new Promise((resolve,reject)=>{
      Alert.alert(title,unavailable,[
        {text:cancel,style:'cancel',onPress:()=>resolve(null)},
        {text:choose,onPress:()=>{void pickClientFile(label).then(resolve,reject)}},
        {text:settings,onPress:()=>{void Linking.openSettings().then(()=>resolve(null),reject)}},
      ],{cancelable:true,onDismiss:()=>resolve(null)});
    });
  }
  const result=await Camera.launchCameraAsync({mediaTypes:['images'],quality:0.8,exif:false});
  const asset=result.canceled?undefined:result.assets[0];
  if(!asset)return null;
  let converted:string|undefined;
  try{
    const context=ImageManipulator.manipulate(asset.uri);
    if(Math.max(asset.width,asset.height)>2000)context.resize(asset.width>=asset.height?{width:2000}:{height:2000});
    const image=await context.renderAsync();
    converted=(await image.saveAsync({format:SaveFormat.JPEG,compress:0.8})).uri;
    return await savePickedFile(converted,'document.jpg','image/jpeg',label,'source');
  }finally{
    for(const uri of new Set([asset.uri,converted])){
      if(uri?.startsWith(Paths.cache.uri+'/')){
        try{new File(uri).delete()}catch{/* Cache cleanup is best effort. */}
      }
    }
  }
}

export function attachClientDocument(label:ClientFile['label'],lang:Lang):Promise<ClientFile|null>{
  if(Platform.OS==='web')return pickClientFile(label);
  const [title,camera,choose,cancel]=documentPickerCopy[lang];
  return new Promise((resolve,reject)=>{
    Alert.alert(title,undefined,[
      {text:cancel,style:'cancel',onPress:()=>resolve(null)},
      {text:camera,onPress:()=>{void takeDocumentPhoto(label,lang).then(resolve,reject)}},
      {text:choose,onPress:()=>{void pickClientFile(label).then(resolve,reject)}},
    ],{cancelable:true,onDismiss:()=>resolve(null)});
  });
}
export async function seedDemoFiles(records:ClientRequest[]){const r=records[1];if(Platform.OS==='web'){const f:ClientFile={id:'demo-delivery-'+makeId(),name:'sample-delivery.txt',mime:'text/plain',size:0,kind:'final',label:{ar:'ملف تسليم توضيحي',en:'Sample delivery file'},createdAt:new Date().toISOString()};const blob=new Blob(['TRUTHFUL PRO — DEMONSTRATION FILE ONLY. Not a government document.'],{type:'text/plain'});f.size=blob.size;await storeBytes(f.id,blob);r.files=[f]};return records;}
async function shareNativeFile(f:ClientFile){const stored=new File(Paths.document,f.id);if(!stored.exists){if(!f.remoteId||!hasSession())throw Error('missing');const blob=await downloadRemote(f.remoteId);stored.create();stored.write(new Uint8Array(await blob.arrayBuffer()))}if(!await Sharing.isAvailableAsync())throw Error('share-unavailable');const safe=f.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').slice(-120)||f.id;const copy=new File(Paths.cache,f.id+'-'+safe);if(copy.exists)copy.delete();stored.copySync(copy);await Sharing.shareAsync(copy.uri,{mimeType:f.mime,dialogTitle:f.name})}
export async function downloadFile(f:ClientFile){if(Platform.OS!=='web'){await shareNativeFile(f);return}const blob=await getBytes(f);const uri=URL.createObjectURL(blob);const a=document.createElement('a');a.href=uri;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(uri),60000)}
export async function previewFile(f:ClientFile){if(Platform.OS!=='web'){await shareNativeFile(f);return}const blob=await getBytes(f);const uri=URL.createObjectURL(blob);const a=document.createElement('a');a.href=uri;a.target='_blank';a.rel='noopener noreferrer';a.click();setTimeout(()=>URL.revokeObjectURL(uri),60000)}
export type ShareOutcome='opened'|'copied'|'dismissed';
export async function shareRequest(r:ClientRequest,lang:import('./i18n').Lang,financial:boolean,selected:string[],channel:'system'|'email'|'whatsapp',includeSummary=true,recipientEmail=''):Promise<ShareOutcome>{const text=includeSummary?shareSummary(r,lang,financial):'';const chosen=r.files.filter(f=>selected.includes(f.id));if(Platform.OS==='web'){const files=await Promise.all(chosen.map(async f=>new globalThis.File([await getBytes(f)],f.name,{type:f.mime})));if(files.length){if(channel!=='system'||!navigator.canShare?.({files}))throw Error('use-system');await navigator.share({title:tr(r.title,lang),text,files});return 'opened'}if(channel==='system'&&navigator.share){await navigator.share({title:tr(r.title,lang),text});return 'opened'}if(channel==='system'){await navigator.clipboard.writeText(text);return 'copied'}const url=channel==='email'?`mailto:${/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)?encodeURIComponent(recipientEmail):''}?subject=${encodeURIComponent(tr(r.title,lang))}&body=${encodeURIComponent(text)}`:`https://wa.me/?text=${encodeURIComponent(text)}`;const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.click();return 'opened'}if(chosen.length)throw Error('files-native');const result=await Share.share({message:text,title:tr(r.title,lang)});return result.action===Share.dismissedAction?'dismissed':'opened'}
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const PRINT:Record<import('./i18n').Lang,string>={ar:'طباعة / حفظ PDF',en:'Print / Save PDF',ru:'Печать / PDF',zh:'打印 / 保存 PDF',fr:'Imprimer / PDF',ur:'پرنٹ / PDF'};
export async function exportSummary(r:ClientRequest,lang:import('./i18n').Lang){const text=shareSummary(r,lang,true);if(Platform.OS!=='web'){await Share.share({message:text});return}const w=window.open('','_blank');if(!w)throw Error('popup');w.opener=null;w.document.write(`<!doctype html><html lang="${lang}" dir="${lang==='ar'?'rtl':'ltr'}"><head><meta charset="utf-8"><title>${esc(tr(r.title,lang))}</title><style>body{font-family:Arial;padding:36px;color:#0E1526}pre{font-family:inherit;white-space:pre-wrap;line-height:2}button{padding:12px}@media print{button{display:none}}</style></head><body><h1>${lang==='ar'?'تروثفل برو':'TRUTHFUL PRO'}</h1><pre>${esc(text)}</pre><button onclick="window.print()">${PRINT[lang]}</button></body></html>`);w.document.close()}

/** Saves the user's data export (JSON) to the device: a download on web, the share sheet on phones. */
export async function saveDataExport(data:unknown){const text=JSON.stringify(data,null,2);const name='truthful-pro-my-data.json';
 if(Platform.OS==='web'){const uri=URL.createObjectURL(new Blob([text],{type:'application/json'}));const a=document.createElement('a');a.href=uri;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(uri),60000);return}
 const f=new File(Paths.cache,name);if(f.exists)f.delete();f.create();f.write(text);
 if(!await Sharing.isAvailableAsync())throw Error('share-unavailable');await Sharing.shareAsync(f.uri,{mimeType:'application/json',dialogTitle:name})}

/** Shows a financial document (HTML): a new tab on web, the share sheet on phones. These are TEST copies. */
export async function openHtmlDocument(name:string,html:string){
 if(Platform.OS==='web'){const uri=URL.createObjectURL(new Blob([html],{type:'text/html'}));const a=document.createElement('a');a.href=uri;a.target='_blank';a.rel='noopener noreferrer';a.click();setTimeout(()=>URL.revokeObjectURL(uri),60000);return}
 const f=new File(Paths.cache,name.replace(/[^A-Za-z0-9._-]/g,'_')+'.html');if(f.exists)f.delete();f.create();f.write(html);
 if(!await Sharing.isAvailableAsync())throw Error('share-unavailable');await Sharing.shareAsync(f.uri,{mimeType:'text/html',dialogTitle:name})}
