// Writes the public legal-agreement pages (Arabic + English, the authoritative languages) from the same
// texts the app shows, for every agreement: dashboard/public/legal/<slug>.html (served at /legal/<slug>)
// and website/<slug>.html (truthfulclearance.com/<slug>), plus website/ar/<slug>.html for privacy/terms
// (truthfulclearance.com/ar/<slug>, listed in sitemap_ar-AE.xml; the root pages are in sitemap_en.xml).
// Also writes docs/legal/<slug>.md with the full
// text in all six languages (ar/en authoritative; ru/zh/fr/ur informational).
// Run: node --import ./scripts/ts-resolve.mjs scripts/export-legal-pages.mts
import {mkdirSync,writeFileSync} from 'node:fs';
import {LEGAL_DOCS,COMPANY,type LegalDoc} from '../src/legal.ts';

const DOCS:[string,LegalDoc][]=[
  ['terms',LEGAL_DOCS.TERMS],
  ['privacy',LEGAL_DOCS.PRIVACY],
  ['cookies',LEGAL_DOCS.COOKIES],
  ['refund',LEGAL_DOCS.REFUND],
  ['data-processing',LEGAL_DOCS.DATA_PROCESSING],
  ['acceptable-use',LEGAL_DOCS.ACCEPTABLE_USE],
];
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const block=(d:LegalDoc,l:'ar'|'en')=>`<section lang="${l}" dir="${l==='ar'?'rtl':'ltr'}">
<h1>${esc(d.title[l])}</h1>
<p>${esc(d.intro[l])}</p>
${d.sections.map(s=>`<h2>${esc(s.h[l])}</h2>\n<p>${esc(s.p[l])}</p>`).join('\n')}
</section>`;
const AR_PAGES=new Set(['privacy','terms']);
const headLinks=(slug:string,arVariant:boolean)=>AR_PAGES.has(slug)
  ? `<link rel="canonical" href="https://truthfulclearance.com/${arVariant?'ar/':''}${slug}"><link rel="alternate" hreflang="en" href="https://truthfulclearance.com/${slug}"><link rel="alternate" hreflang="ar-AE" href="https://truthfulclearance.com/ar/${slug}"><link rel="alternate" hreflang="x-default" href="https://truthfulclearance.com/${slug}">\n`
  : '';
const page=(slug:string,d:LegalDoc,logo:string,linkBase:string,arVariant=false)=>`<!doctype html>
<html lang="ar"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d.title.en)} · ${esc(d.title.ar)} · TRUTHFUL PRO</title>
${linkBase==='/'?headLinks(slug,arVariant):''}<style>
body{margin:0;background:#F3F5F8;color:#0E1526;font:16px/1.7 -apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,sans-serif}
main{max-width:760px;margin:0 auto;padding:32px 20px 64px}
header{display:flex;align-items:center;gap:12px;margin-bottom:24px}header img{width:48px;height:48px;border-radius:50%}
section{background:#fff;border:1px solid #E6E9F0;border-radius:18px;padding:20px 24px;margin:16px 0}
h1{font-size:26px;color:#0A1430;margin:0 0 8px}h2{font-size:18px;color:#1D3A9E;margin:20px 0 4px}
.note{background:#FFF6E5;border:1px solid #D9BC7E;border-radius:12px;padding:10px 14px;font-size:14px}
footer,.meta{font-size:13px;color:#5B6478}a{color:#1D3A9E}
footer{display:flex;flex-wrap:wrap;gap:14px}
</style></head><body><main>
<header><img src="${logo}" alt=""><div><strong>TRUTHFUL PRO · تروثفل برو</strong><div class="meta">${esc(COMPANY.name.en)} · ${esc(COMPANY.name.ar)}</div></div></header>
${slug==='privacy'?`<p class="meta" dir="rtl">النسخة ${esc(d.version)}</p><p class="meta">Version ${esc(d.version)}</p>`:`<p class="note" dir="rtl">مسودة بانتظار اعتماد المالك والمراجعة القانونية — لم تُعتمد بعد — النسخة ${esc(d.version)}.${slug==='refund'?' سياسة الاسترداد والإلغاء مقترح لاعتماد المالك.':''}</p><p class="note">Draft pending owner approval and legal review — not yet adopted — version ${esc(d.version)}.${slug==='refund'?' The Refund and Cancellation Policy is a proposal for owner adoption.':''}</p>`}
<p class="meta" dir="rtl">النسختان العربية والإنجليزية هما المعتمدتان.</p><p class="meta">The Arabic and English versions are the authoritative texts.</p>
${block(d,'ar')}
${block(d,'en')}
<footer>${DOCS.filter(([s])=>s!==slug).map(([s,doc])=>`<a href="${arVariant&&AR_PAGES.has(s)?'/ar/':linkBase}${s}">${esc(doc.title.ar)} · ${esc(doc.title.en)}</a>`).join('')}</footer>
</main></body></html>
`;
const LANG_NAMES:{[k:string]:string}={ar:'العربية (معتمدة)',en:'English (authoritative)',ru:'Русский (перевод для информации)',zh:'中文（译文，仅供参考）',fr:'Français (traduction informative)',ur:'اردو (معلوماتی ترجمہ)'};
const md=(d:LegalDoc)=>`# ${d.title.en} · ${d.title.ar}\n\nVersion ${d.version} — ${d===LEGAL_DOCS.PRIVACY?'adopted by the owner on 31 December 2026.':'draft pending owner approval and legal review; not yet adopted/published.'} Arabic and English are authoritative; ru/zh/fr/ur are informational translations with the same meaning.\n`+
  ['ar','en','ru','zh','fr','ur'].map(l=>`\n## ${LANG_NAMES[l]}\n\n# ${d.title[l as keyof typeof d.title]}\n\n${d.intro[l as keyof typeof d.intro]}\n`+
    d.sections.map(s=>`\n### ${s.h[l as keyof typeof s.h]}\n\n${s.p[l as keyof typeof s.p]}\n`).join('')).join('');

// the public website pages carry the consent-gated analytics hub
const web=(h:string)=>h.replace('</body>','<script src="/analytics-consent.js" defer></script></body>');
const dash=new URL('../../dashboard/public/legal/',import.meta.url);
const site=new URL('../../website/',import.meta.url);
const siteAr=new URL('../../website/ar/',import.meta.url);
const docs=new URL('../../docs/legal/',import.meta.url);
for(const dir of [dash,site,siteAr,docs])mkdirSync(dir,{recursive:true});
for(const [slug,doc] of DOCS){
  writeFileSync(new URL(`${slug}.html`,dash),page(slug,doc,'/logo.png','/legal/'));
  writeFileSync(new URL(`${slug}.html`,site),web(page(slug,doc,'/privacy-logo.png','/')));
  if(AR_PAGES.has(slug))writeFileSync(new URL(`${slug}.html`,siteAr),web(page(slug,doc,'/privacy-logo.png','/',true)));
  writeFileSync(new URL(`${slug}.md`,docs),md(doc));
  console.log(`Wrote ${slug}.html (dashboard + website) and docs/legal/${slug}.md (${doc.version}, ${doc.sections.length} sections)`);
}
