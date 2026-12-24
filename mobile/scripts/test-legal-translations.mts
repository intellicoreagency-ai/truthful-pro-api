// Every legal clause must carry ru/zh/fr/ur, not only ar/en (owner, 24 Dec 2026):
// LEGAL_TR is keyed by the English text, so editing English silently drops translations.
// Covers all agreements (Terms, Privacy, Cookies, Refund, Data Processing, Acceptable Use)
// and rejects orphan translation keys left behind by edited English text.
import assert from 'node:assert/strict';
import {COMPANY,LEGAL_DOCS} from '../src/legal.ts';
import {LEGAL_TR} from '../src/legalTranslations.ts';

const LANGS=['ar','en','ru','zh','fr','ur'] as const;
const missing:string[]=[];
const used=new Set<string>();
const check=(where:string,value:Record<string,string|undefined>)=>{
  if(value.en)used.add(value.en);
  for(const lang of LANGS)if(!value[lang]?.trim())missing.push(`${where} missing ${lang}: ${value.en??''}`);
};
check('COMPANY.name',COMPANY.name);
check('COMPANY.city',COMPANY.city);
for(const [name,doc] of Object.entries(LEGAL_DOCS)){
  check(`${name}.title`,doc.title);
  check(`${name}.intro`,doc.intro);
  doc.sections.forEach((section,i)=>{
    check(`${name} clause ${i+1} heading`,section.h);
    check(`${name} clause ${i+1}`,section.p);
  });
}
assert.deepEqual(missing,[],'legal translations incomplete:\n'+missing.join('\n'));
const orphans=Object.keys(LEGAL_TR).filter(k=>!used.has(k));
assert.deepEqual(orphans,[],'orphan legal translation keys (English edited?):\n'+orphans.join('\n'));
console.log(`legal translations complete: ${Object.keys(LEGAL_DOCS).join(' + ')} in ar/en/ru/zh/fr/ur (${used.size} keys, 0 orphans)`);
