/** Which documents a request asks for: company, resident or newcomer/visitor core set plus the transaction's own (owner, 6 Dec 2026). Pure, so it can be tested in Node. */
import type {DocumentRequirement,ServiceAction} from '../serviceDetails';
import {tr,type Lang} from '../i18n';
import {SERVICES} from '../services';

/** Core documents every applicant can attach once, each in its own labelled slot (the label is the document type sent with the file). */
export const INDIVIDUAL_ONLY=new Set(['emirates-id','family-sponsorship','residency-fines']);
/** Short tile names (a tile holds one short line). Other languages drop any bracketed detail from the full name. */
const SHORT:Record<string,{ar:string;en:string}>={
  'core-id':{ar:'الهوية الإماراتية',en:'Emirates ID'},'core-passport':{ar:'جواز السفر',en:'Passport'},'core-licence':{ar:'الرخصة التجارية',en:'Trade licence'},
  'core-ejari':{ar:'إيجاري',en:'Ejari'},'core-moa':{ar:'عقد التأسيس',en:'MOA'},'core-moa-addenda':{ar:'ملحق عقد التأسيس',en:'MOA addendum'},
  'core-poa':{ar:'الوكالات',en:'Powers of attorney'},'core-residency':{ar:'الإقامة',en:'Residence visa'},'core-visa':{ar:'التأشيرة',en:'Visa'},
  'core-photo':{ar:'صورة شخصية',en:'Personal photo'},'core-bank':{ar:'كشف حساب',en:'Bank statement'},'core-poa-notarial':{ar:'الوكالات العدلية',en:'Notarized POA'},'core-other':{ar:'مستندات أخرى',en:'Other documents'},
};
/** Tile order: ID, passport, photo, licence, founding contract, tenancy, power of attorney, then the rest; "other documents" always last. */
const RANK:[RegExp,number][]=[[/residency|visa|visit|entry-permit/,2.5],[/bank/,7],[/photo/,2],[/passport/,1],[/(^|-)id($|-)|emirates-id|signatory|owner-id/,0],[/licen[cs]e|trade/,3],[/moa/,4],[/ejari|tenancy|contract/,5],[/poa|authority|approval/,6],[/other|extra/,99]];
export const rank=(id:string)=>RANK.find(([re])=>re.test(id))?.[1]??50;
/** Drops words the tile already implies: "copy", "recent", "Emirati" (owner, 6 Dec 2026). */
/** Conditions ("if needed", "if available", "according to ...") stay in the full name; the tile shows the document itself. */
const COND=/\s+(?:عند\s+(?:الحاجة|انطباقه|التعديل|الاقتضاء)|إن\s+(?:وجدت?|توفرت|طُلب)|إذا\s+.*|حسب\s+.*|لمن\s+.*|الخاصة\s+به)$|,?\s+(?:if|when|as|according|for applicants)\b.*$/i;
const trim=(s:string)=>s.replace(COND,'').replace(COND,'').replace(/^(نسخة|صورة)\s+(?!شخصية)/,'').replace(/\s+حديثة/g,'').replace(/الهوية الإماراتية/g,'الهوية').replace(/^Recent\s+/i,'').replace(/\s+copy\b/gi,'').trim();
export const tileName=(d:{id:string;ar:string;en:string},lang:Lang)=>{const sh=SHORT[d.id];return trim(lang==='ar'&&sh?sh.ar:lang==='en'&&sh?sh.en:tr(d,lang).replace(/\s*[\(（].*?[\)）]/g,'').trim())};
/** Who the request is for: a company, a UAE resident (has Emirates ID), or a newcomer/visitor (passport and visa only). Owner, 6 Dec 2026. */
type Applicant='biz'|'resident'|'visitor';
const CORE:{id:string;ar:string;en:string;alias:string[];for:Applicant[]}[]=[
  {id:'core-id',ar:'الهوية الإماراتية (الوجه والخلف)',en:'Emirates ID (front and back)',alias:['id','owner-id','signatory','sponsor-id','sponsored-id','owners'],for:['biz','resident']},
  {id:'core-passport',ar:'صورة جواز السفر',en:'Passport copy',alias:['passport','amend-passport','sponsored-passport','sponsor-passport','partners'],for:['biz','resident','visitor']},
  {id:'core-photo',ar:'صورة شخصية',en:'Personal photo',alias:['photo'],for:['visitor','biz']},
  {id:'core-visa',ar:'التأشيرة',en:'Visa',alias:['visa','support-visit','entry-permit'],for:['visitor']},
  {id:'core-residency',ar:'الإقامة',en:'Residence visa',alias:['residency'],for:['resident','biz']},
  {id:'core-licence',ar:'الرخصة التجارية',en:'Trade licence',alias:['licence','trade'],for:['biz']},
  {id:'core-ejari',ar:'عقد الإيجار / إيجاري (PDF)',en:'Tenancy / Ejari contract (PDF)',alias:['tenancy','contract','ejari'],for:['biz','resident']},
  {id:'core-moa',ar:'عقد التأسيس',en:'Memorandum of Association',alias:['moa'],for:['biz']},
  {id:'core-moa-addenda',ar:'ملحقات عقد التأسيس',en:'MOA addenda',alias:[],for:['biz']},
  {id:'core-poa',ar:'الوكالات',en:'Powers of attorney',alias:['poa','authority','approval'],for:['resident']},
  {id:'core-poa-notarial',ar:'الوكالات العدلية',en:'Notarized powers of attorney',alias:['poa','authority','approval'],for:['biz']},
  {id:'core-bank',ar:'كشف الحساب البنكي',en:'Bank statement',alias:['bank','bank-statement'],for:['resident']},
  {id:'core-other',ar:'مستندات أخرى',en:'Other documents',alias:['extra'],for:['biz','resident']},
];
/** A newcomer/visitor is asked only for passport, photo and visa (plus any document the transaction strictly requires). */
export const isBusiness=(serviceId:string)=>!!SERVICES.find(s=>s.id===serviceId)?.business&&!INDIVIDUAL_ONLY.has(serviceId);
export function withCoreDocs(action:ServiceAction,serviceId:string,status:'resident'|'visitor'){
  const who:Applicant=isBusiness(serviceId)?'biz':status;
  const own=action.documents.filter(d=>!(who==='visitor'&&d.optional));
  const have=new Set(own.map(d=>d.id));
  const core=CORE.filter(c=>c.for.includes(who)&&!have.has(c.id)&&!c.alias.some(a=>have.has(a))).map((c):DocumentRequirement=>({id:c.id,ar:c.ar,en:c.en,optional:true}));
  const legacy=action.legacyDocuments??[];
  return {docs:[...core,...own,...legacy],coreIds:new Set([...core,...legacy].map(d=>d.id))};
}

/** Hide unused generic tiles while keeping files already attached to a draft visible and editable. */
export function visibleUploadDocs(docs:DocumentRequirement[],coreIds:ReadonlySet<string>,files:Readonly<Record<string,unknown>>){
  return docs.filter(d=>!d.field&&(!coreIds.has(d.id)||d.id==='core-other'||!!files[d.id]));
}
