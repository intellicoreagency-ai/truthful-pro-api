import {Linking,Platform} from 'react-native';
import {File,Paths} from 'expo-file-system';

/** First-touch campaign source for KPIs: from a link like ...?utm_source=email&utm_campaign=pro-sept (web) or truthfulpro://?utm_source=... (app).
 *  Only a short tag is kept (no personal data). Stored once; no source means "direct". */
const key='truthful-attribution-v1';
export type Attribution={source:string;campaign?:string};
const tag=(v:string|null|undefined)=>{const s=(v??'').toLowerCase().replace(/[^a-z0-9_.:-]/g,'').slice(0,40);return s||undefined};
export const parseAttribution=(url:string|null|undefined):Attribution|null=>{
  if(!url)return null;
  const q=url.split('#')[0].split('?')[1];if(!q)return null;
  const p=new URLSearchParams(q);
  const source=tag(p.get('utm_source')??p.get('src')),campaign=tag(p.get('utm_campaign')??p.get('c'));
  return source?{source,...(campaign?{campaign}:{})}:null;
};
const read=():Attribution|null=>{try{const raw=Platform.OS==='web'?localStorage.getItem(key):new File(Paths.document,key+'.json').textSync();return raw?JSON.parse(raw) as Attribution:null}catch{return null}};
const write=(a:Attribution)=>{try{const raw=JSON.stringify(a);if(Platform.OS==='web')localStorage.setItem(key,raw);else new File(Paths.document,key+'.json').write(raw)}catch{/* never block the app */}};
let current:Attribution|null=null;
/** Call once at startup. Keeps the first source ever seen. */
export async function initAttribution(){
  current=read();
  if(current)return;
  try{const a=parseAttribution(Platform.OS==='web'?window.location.href:await Linking.getInitialURL());if(a){current=a;write(a)}}catch{/* ignore */}
}
export const attributionForRequest=():Attribution=>current??{source:'direct'};
