/** First-touch campaign source for KPIs (pure, no platform imports so it loads in Node tests). Set once at startup by attributionInit.ts. */
export type Attribution={source:string;campaign?:string};
const tag=(v:string|null|undefined)=>{const s=(v??'').toLowerCase().replace(/[^a-z0-9_.:-]/g,'').slice(0,40);return s||undefined};
export const parseAttribution=(url:string|null|undefined):Attribution|null=>{
  if(!url)return null;
  const q=url.split('#')[0].split('?')[1];if(!q)return null;
  const p=new URLSearchParams(q);
  const source=tag(p.get('utm_source')??p.get('src')),campaign=tag(p.get('utm_campaign')??p.get('c'));
  return source?{source,...(campaign?{campaign}:{})}:null;
};
let current:Attribution|null=null;
export const setAttribution=(a:Attribution|null)=>{current=a};
export const attributionForRequest=():Attribution=>current??{source:'direct'};
