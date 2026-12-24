// Every Terms/Privacy clause must carry ru/zh/fr/ur, not only ar/en (owner, 24 Dec 2026):
// LEGAL_TR is keyed by the English text, so editing English silently drops translations.
import assert from 'node:assert/strict';
import {COMPANY,PRIVACY,TERMS} from '../src/legal.ts';

const LANGS=['ar','en','ru','zh','fr','ur'] as const;
const missing:string[]=[];
const check=(where:string,value:Record<string,string|undefined>)=>{
  for(const lang of LANGS)if(!value[lang]?.trim())missing.push(`${where} missing ${lang}: ${value.en??''}`);
};
check('COMPANY.name',COMPANY.name);
check('COMPANY.city',COMPANY.city);
for(const [name,doc] of [['TERMS',TERMS],['PRIVACY',PRIVACY]] as const){
  check(`${name}.title`,doc.title);
  check(`${name}.intro`,doc.intro);
  doc.sections.forEach((section,i)=>{
    check(`${name} clause ${i+1} heading`,section.h);
    check(`${name} clause ${i+1}`,section.p);
  });
}
assert.deepEqual(missing,[],'legal translations incomplete:\n'+missing.join('\n'));
console.log('legal translations complete: TERMS + PRIVACY in ar/en/ru/zh/fr/ur');
