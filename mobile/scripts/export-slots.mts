// Writes the server's copy of the document slots (api/src/slots.generated.json) from the app's catalogue, so a slot id the
// app sends can be checked on the server against the request's service and transaction. `--check` fails if the file is stale.
import fs from 'node:fs';
import {SERVICES} from '../src/services.ts';
import {structureFor} from '../src/serviceDetails.ts';
import {withCoreDocs,tileName} from '../src/request/coreDocs.ts';
import {QUOTE_ONLY_PRICES,SERVICE_PRICES,feeForCase} from '../src/servicePrices.ts';
import {govFeesFor} from '../src/govFees.ts';
import {COMPANY_VARIANTS,documentsForVariant,isCompanySetup} from '../src/companySetup.ts';

type Slot={ar:string;en:string;required:boolean};
type RequiredSlots=Record<'resident'|'visitor',Record<string,number|null>>;
const out:{services:Record<string,{actions:Record<string,string[]>;required:Record<string,RequiredSlots>}>;slots:Record<string,Slot>}={services:{},slots:{}};
// Typed answers (trade names, target language…) also get readable names, for the staff dashboard (never the raw key).
const fields:Record<string,{ar:string;en:string}>={'applicant-status':{ar:'صفة المتقدم',en:'Applicant'},'applicant-dob':{ar:'تاريخ ميلاد المتقدم',en:'Applicant date of birth'},notes:{ar:'ملاحظات العميل',en:'Customer notes'},'company-kind':{ar:'نوع الشركة (بر رئيسي / منطقة حرة)',en:'Company type (mainland / free zone)'},emirate:{ar:'الإمارة',en:'Emirate'},'free-zone':{ar:'المنطقة الحرة',en:'Free zone'}};
for(const s of SERVICES){
  const st=structureFor(s.id);if(!st)continue;
  const actions:Record<string,string[]>={};
  const required:Record<string,RequiredSlots>={};
  for(const a of st.actions){
    const requiredByApplicant:RequiredSlots={resident:{},visitor:{}};
    const ids=new Set<string>();
    for(const status of ['resident','visitor'] as const)for(const d of withCoreDocs(a,s.id,status).docs){
      if(d.field){fields[d.id]??={ar:tileName(d,'ar'),en:tileName(d,'en')};continue} // typed answers, not files
      ids.add(d.id);
      if(!d.optional)requiredByApplicant[status][d.id]=d.minimumAge??null;
      const prev=out.slots[d.id];
      // Same id may carry slightly different wording per service: keep the first short name; "required" if required anywhere.
      out.slots[d.id]={ar:prev?.ar??tileName(d,'ar'),en:prev?.en??tileName(d,'en'),required:(prev?.required??false)||!d.optional};
    }
    if(isCompanySetup(s.id,a.id))for(const v of COMPANY_VARIANTS)for(const d of documentsForVariant(v,a.id)){
      ids.add(d.id);const prev=out.slots[d.id];
      out.slots[d.id]={ar:prev?.ar??tileName(d,'ar'),en:prev?.en??tileName(d,'en'),required:(prev?.required??false)||!d.optional};
    }
    actions[a.id]=[...ids].sort();
    required[a.id]=requiredByApplicant;
  }
  out.services[s.id]={actions,required};
}
for(const k of [...Object.keys(SERVICE_PRICES),...Object.keys(QUOTE_ONLY_PRICES)]){const [sid,aid]=k.split(':');if(!out.services[sid!]?.actions[aid!])throw new Error('unknown price key '+k)}
const files:[URL,string][]=[
  [new URL('../../api/src/slots.generated.json',import.meta.url),JSON.stringify(out,null,1)+'\n'],
  // fixed fees in fils, keyed "service:action"; every key must name a real transaction of the catalogue
  // the Company fee the server invoices at submission, in fils, per price case ("inside / outside", "per page" …), keyed "service:action"
  [new URL('../../api/src/prices.generated.json',import.meta.url),JSON.stringify(Object.fromEntries(Object.entries(out.services).flatMap(([sid,v])=>Object.keys(v.actions).flatMap(aid=>{
    const g=govFeesFor(sid,aid),n=g?g.totals.length:1;
    const fees=Array.from({length:n},(_,i)=>g?.lump?g.totals[i]!.aed:feeForCase(sid,aid,i));
    return fees.every(f=>f!==undefined)?[[sid+':'+aid,{fees:fees.map(f=>Math.round(f!*100)),...(g?.perPage?{perPage:true}:{}),...(g?.lump?{allIn:true}:{})}]]:[];
  })).sort(([a],[b])=>(a as string).localeCompare(b as string))),null,1)+'\n'],
  // what the team sees on a request: our fixed fee (AED) and the outside fees for that transaction
  [new URL('../../dashboard/src/pricing.generated.json',import.meta.url),JSON.stringify(Object.fromEntries(Object.entries(out.services).flatMap(([sid,v])=>Object.keys(v.actions).map(aid=>{const g=govFeesFor(sid,aid),f=SERVICE_PRICES[sid+':'+aid];const q=QUOTE_ONLY_PRICES[sid+':'+aid];return g||f!==undefined||q?[[sid+':'+aid,{fee:f??null,gov:g??null,ours:g&&!g.lump?g.totals.map((_,i)=>feeForCase(sid,aid,i)??null):[],...(q?{quoteOnly:q}:{})}]]:[]}).flat()).sort(([a],[b])=>a.localeCompare(b))),null,1)+'\n'],
  [new URL('../../dashboard/src/fieldLabels.generated.json',import.meta.url),JSON.stringify(Object.fromEntries(Object.entries(fields).sort(([a],[b])=>a.localeCompare(b))),null,1)+'\n'],
];
if(process.argv.includes('--check')){
  for(const [target,text] of files)if(!fs.existsSync(target)||fs.readFileSync(target,'utf8')!==text){console.error(target.pathname+' is stale: run node --import ./scripts/ts-resolve.mjs scripts/export-slots.mts');process.exit(1)}
  console.log('document slots and field labels in sync');
}else{for(const [target,text] of files)fs.writeFileSync(target,text);console.log('wrote',Object.keys(out.slots).length,'slots for',Object.keys(out.services).length,'services,',Object.keys(fields).length,'field labels')}
