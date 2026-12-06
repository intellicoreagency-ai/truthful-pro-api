// Writes the server's copy of the document slots (api/src/slots.generated.json) from the app's catalogue, so a slot id the
// app sends can be checked on the server against the request's service and transaction. `--check` fails if the file is stale.
import fs from 'node:fs';
import {SERVICES} from '../src/services.ts';
import {structureFor} from '../src/serviceDetails.ts';
import {withCoreDocs,tileName} from '../src/request/coreDocs.ts';

type Slot={ar:string;en:string;required:boolean};
const out:{services:Record<string,{actions:Record<string,string[]>}>;slots:Record<string,Slot>}={services:{},slots:{}};
for(const s of SERVICES){
  const st=structureFor(s.id);if(!st)continue;
  const actions:Record<string,string[]>={};
  for(const a of st.actions){
    const ids=new Set<string>();
    for(const status of ['resident','visitor'] as const)for(const d of withCoreDocs(a,s.id,status).docs){
      if(d.field)continue; // typed answers, not files
      ids.add(d.id);
      const prev=out.slots[d.id];
      // Same id may carry slightly different wording per service: keep the first short name; "required" if required anywhere.
      out.slots[d.id]={ar:prev?.ar??tileName(d,'ar'),en:prev?.en??tileName(d,'en'),required:(prev?.required??false)||!d.optional};
    }
    actions[a.id]=[...ids].sort();
  }
  out.services[s.id]={actions};
}
const target=new URL('../../api/src/slots.generated.json',import.meta.url);
const text=JSON.stringify(out,null,1)+'\n';
if(process.argv.includes('--check')){
  if(fs.readFileSync(target,'utf8')!==text){console.error('api/src/slots.generated.json is stale: run node --import ./scripts/ts-resolve.mjs scripts/export-slots.mts');process.exit(1)}
  console.log('document slots in sync');
}else{fs.writeFileSync(target,text);console.log('wrote',Object.keys(out.slots).length,'slots for',Object.keys(out.services).length,'services')}
