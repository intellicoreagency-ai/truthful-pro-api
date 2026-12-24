import type {Bilingual} from './serviceDetails';
// Kept import-free so the offline test can evaluate this file on its own (same rule as i18n.tr).
const tr=(b:{ar:string;en:string}&Partial<Record<string,string>>|undefined,l:string)=>b?(b[l]??b.en):'';
export type Status='draft'|'submitted'|'review'|'needs_documents'|'ready_for_authority'|'authority'|'decision'|'completed'|'cancelled'|'rejected';
/** slot = the document this file was attached for (sent as x-doc-slot so the server checks the content). rejected = the server found another document in it. */
export type ClientFile={id:string;remoteId?:string;name:string;mime:string;size:number;kind:'source'|'final'|'invoice';label:Bilingual;createdAt:string;slot?:string;rejected?:Bilingual};
export type MissingDocument={id:string;label:Bilingual;note:Bilingual;previous?:string;replacement?:string};
export type ClientGov={total:number;payUrl:string|null;verified:number;reported:number;remaining:number;state:string;entries:{id:string;amount:number;reference:string;status:'reported'|'verified'|'rejected';at:string;note?:string}[]};
export type QuoteLine={kind:'government_fee'|'service_fee';ar:string;en:string;amount:number};
/** pendingQuote: a quotation waiting for the customer's approval (no invoice exists for it until they accept). quote: the price they accepted. */
/** VAT on the company's fee (only when the company is registered for VAT). rateBp 500 = 5%. */
export type Vat={trn:string;rateBp:number;amount:number};
/** One government payment the team asked for (owner, 11 Dec 2026): paid at the authority, receipt uploaded here. */
export type GovStage={id:string;label:Bilingual;amount:number;payUrl:string|null;status:'due'|'reported'|'verified'|'rejected';note?:string};
export type ClientFinance={govStages?:GovStage[];companyPay?:{url:string|null;bank:{name:string|null;accountName:string|null;iban:string}|null};credit?:number;gov?:ClientGov;pendingQuote?:{id:string;version:number;number:string|null;documentId:string|null;total:number;vat?:Vat;items:QuoteLine[]};quote?:{id:string;version:number;status:'issued'|'accepted';number:string|null;total:number;vat?:Vat;items:{kind:'government_fee'|'service_fee';ar:string;en:string;amount:number}[]};invoice?:{id:string;number:string;total:number};payments:{id:string;kind:'payment'|'refund';amount:number;status:'pending_verification'|'approved'|'rejected';at:string;note?:string}[];documents:{id:string;type:'quote'|'invoice'|'receipt'|'credit_note';number:string;status:'issued'|'void';total:number;at:string}[];totals:{total:number;paid:number;refunded:number;pending:number;remaining:number;state:'unpriced'|'awaiting_payment'|'partial'|'paid'|'refunded'}};
/** Retired duplicate action: old drafts saved as translate-official are the same
 *  transaction as translate-legal. Migrate the id only; every other draft field
 *  (fields, files, pricing, title, events) is preserved exactly. */
export function migrateLegacyAction<T extends {serviceId:string;actionId:string}>(r:T):T{
  return r.serviceId==='legal-translation-individuals'&&r.actionId==='translate-official'?{...r,actionId:'translate-legal'}:r;
}
export type ClientRequest={id:string;serviceId:string;actionId:string;pricing?:{case:number;pages?:number};title:Bilingual;createdAt:string;updatedAt:string;expectedAt?:string;completedAt?:string;deliveredAt?:string;acknowledgedAt?:string;expiresAt?:string;status:Status;stage:1|2|3|4|5;name:string;phone:string;fields:Record<string,string>;files:ClientFile[];missing:MissingDocument[];events:{id:string;at:string;text:Bilingual}[];money:{government:number;handling:number;tax:number;extra:number;paid:number;refunded:number;quoted:boolean;taxConfigured?:boolean};finance?:ClientFinance;whatNow?:{ar:string;en:string;actionRequired:boolean};sample?:boolean;termsVersion?:string;termsAcceptedAt?:string;issue?:string;renewalOf?:string;remoteId?:string;syncedAt?:string;deliveryVersion?:number};
export const steps:Bilingual[]=[{ar:'الإرسال',en:'Sent'},{ar:'المراجعة',en:'Review'},{ar:'الجهة',en:'Authority'},{ar:'القرار',en:'Decision'},{ar:'مكتمل',en:'Complete'}];
export const statusLabels:Record<Status,Bilingual>={
  draft:{ar:'مسودة',en:'Draft',ru:'Черновик',zh:'草稿',fr:'Brouillon',ur:'مسودہ'},
  submitted:{ar:'تم الإرسال',en:'Submitted',ru:'Отправлена',zh:'已提交',fr:'Envoyée',ur:'بھیج دی گئی'},
  review:{ar:'قيد المراجعة',en:'Under review',ru:'На проверке',zh:'审核中',fr:'En cours d’examen',ur:'زیرِ جائزہ'},
  needs_documents:{ar:'مطلوب استكمال',en:'Action required',ru:'Требуется действие',zh:'需要处理',fr:'Action requise',ur:'کارروائی درکار ہے'},
  ready_for_authority:{ar:'جاهزة للتقديم',en:'Ready to submit',ru:'Готова к подаче',zh:'待递交',fr:'Prête à déposer',ur:'جمع کرانے کے لیے تیار'},
  authority:{ar:'لدى الجهة',en:'With authority',ru:'В госоргане',zh:'主管部门处理中',fr:'Auprès de l’autorité',ur:'متعلقہ ادارے کے پاس'},
  decision:{ar:'بانتظار القرار',en:'Decision pending',ru:'Ожидает решения',zh:'等待决定',fr:'Décision en attente',ur:'فیصلہ زیرِ التوا'},
  completed:{ar:'منجزة',en:'Completed',ru:'Завершена',zh:'已完成',fr:'Terminée',ur:'مکمل'},
  cancelled:{ar:'ملغاة',en:'Cancelled',ru:'Отменена',zh:'已取消',fr:'Annulée',ur:'منسوخ'},
  rejected:{ar:'مرفوضة',en:'Rejected',ru:'Отклонена',zh:'已拒绝',fr:'Refusée',ur:'مسترد'}};

export type RequestAlert={id:string;requestId:string;title:string;note:string;actionRequired:boolean};
const quoteAlert:Bilingual={ar:'عرض سعر جديد بانتظار موافقتك',en:'A new quote is awaiting your approval',ru:'Новое предложение ждёт вашего согласия',zh:'新报价等待您确认',fr:'Un nouveau devis attend votre accord',ur:'نیا تخمینہ آپ کی منظوری کا منتظر ہے'};
const documentAlert:Bilingual={ar:'طلب الفريق مستندات إضافية',en:'The team requested additional documents',ru:'Команда запросила дополнительные документы',zh:'团队要求补充文件',fr:'L’équipe a demandé des documents supplémentaires',ur:'ٹیم نے اضافی دستاویزات مانگی ہیں'};
export function requestAlerts(records:ClientRequest[],lang:import('./i18n').Lang):RequestAlert[]{
  return records.filter(r=>!r.sample&&r.status!=='draft').sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).flatMap(r=>{
    const alert=(id:string,note:string,actionRequired:boolean)=>({id:r.id+':'+id,requestId:r.id,title:tr(r.title,lang),note,actionRequired});
    const quote=r.finance?.pendingQuote,missing=r.status==='needs_documents'&&r.missing.length>0;
    return [
      ...(quote?[alert(quote.id,tr(quoteAlert,lang),true)]:[]),
      ...(missing?[alert('documents',tr(documentAlert,lang),true)]:[]),
      alert('status',tr(statusLabels[r.status],lang),!!r.whatNow?.actionRequired&&!quote&&!missing),
    ];
  });
}
/** What the customer owes the COMPANY. For synced requests government fees are paid to the authority and are not part of it (demo data still adds them up). */
export function total(r:ClientRequest){return (r.finance?0:r.money.government)+r.money.handling+r.money.tax+r.money.extra;}
export function remaining(r:ClientRequest){return Math.max(0,total(r)-r.money.paid+r.money.refunded);}
const LOCALE:Record<string,string>={ar:'ar-AE',en:'en-GB',ru:'ru-RU',zh:'zh-CN',fr:'fr-FR',ur:'ur-PK'};
const NOT_SET:Record<string,string>={ar:'غير محدد',en:'Not set',ru:'Не указано',zh:'未设定',fr:'Non défini',ur:'طے نہیں'};
export function money(cents:number,lang:import('./i18n').Lang){return new Intl.NumberFormat(LOCALE[lang]??'en-AE',{style:'currency',currency:'AED',minimumFractionDigits:2}).format(cents/100);}
export function renewalDue(r:ClientRequest,now=new Date()){if(r.status!=='completed'||!r.expiresAt)return false;const days=(new Date(r.expiresAt).getTime()-now.getTime())/86400000;return days<=90;}
export function dateText(value:string|undefined,lang:import('./i18n').Lang){if(!value)return NOT_SET[lang]??'Not set';return new Intl.DateTimeFormat(LOCALE[lang]??'en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Dubai'}).format(new Date(value));}
/** Calendar day in the UAE (UTC+4, no DST) for an ISO timestamp stored in UTC. */
export function dubaiDay(iso:string){return new Date(new Date(iso).getTime()+4*3600000).toISOString().slice(0,10);}
export const makeId=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
export function event(r:ClientRequest,ar:string,en:string):ClientRequest{const now=new Date().toISOString();return {...r,updatedAt:now,events:[...r.events,{id:makeId(),at:now,text:{ar,en}}]};}
export function validateFile(name:string,mime:string,size:number){const ext=name.split('.').pop()?.toLowerCase();const type=ext==='pdf'?'application/pdf':ext==='jpg'||ext==='jpeg'?'image/jpeg':ext==='png'?'image/png':null;if(!type||mime&&mime!==type&&mime!=='application/octet-stream')throw Error('format');if(size>5*1024*1024)throw Error('size');if(size<=0)throw Error('empty');return type;}
export function validateFileSignature(mime:ReturnType<typeof validateFile>,bytes:Uint8Array){
  const signatures={'application/pdf':[37,80,68,70,45],'image/jpeg':[255,216,255],'image/png':[137,80,78,71,13,10,26,10]};
  if(!signatures[mime].every((value,index)=>bytes[index]===value))throw Error('format');
}

export function classifyExpiry(documentType:'passport'|'id'|'licence',expiry:string|undefined,rules:{requiresValid:boolean;minimumMonths?:number},on=new Date()){if(!expiry)return 'manual-review';if(!/^\d{4}-\d{2}-\d{2}$/.test(expiry))return 'manual-review';const d=new Date(expiry+'T23:59:59Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==expiry)return 'manual-review';if(!rules.requiresValid)return 'allowed';const cutoff=new Date(on);const day=cutoff.getUTCDate();cutoff.setUTCDate(1);cutoff.setUTCMonth(cutoff.getUTCMonth()+(rules.minimumMonths??0));const last=new Date(Date.UTC(cutoff.getUTCFullYear(),cutoff.getUTCMonth()+1,0)).getUTCDate();cutoff.setUTCDate(Math.min(day,last));return d<cutoff?'not-eligible':'eligible';}
export function canSendMissing(r:ClientRequest){return r.status==='needs_documents'&&r.missing.length>0&&r.missing.every(x=>!!x.replacement&&r.files.some(f=>f.id===x.replacement));}
export function confirmReceipt(r:ClientRequest){if(r.status!=='completed'||!r.deliveredAt||!r.files.some(f=>f.kind==='final'))throw Error('not-delivered');if(r.acknowledgedAt)return r;return event({...r,acknowledgedAt:new Date().toISOString()},'أكد العميل استلام الملفات','Client confirmed file receipt');}
const SUMMARY:Record<'completed'|'total'|'paid',Record<string,string>>={
  completed:{ar:'تاريخ الإنجاز',en:'Completed',ru:'Завершена',zh:'完成日期',fr:'Terminée le',ur:'تکمیل کی تاریخ'},
  total:{ar:'الإجمالي',en:'Total',ru:'Итого',zh:'合计',fr:'Total',ur:'کل'},
  paid:{ar:'المدفوع',en:'Paid',ru:'Оплачено',zh:'已付',fr:'Payé',ur:'ادا شدہ'}};
export function shareSummary(r:ClientRequest,lang:import('./i18n').Lang,includeMoney:boolean){return [tr(r.title,lang),`#${r.id}`,tr(statusLabels[r.status],lang),`${SUMMARY.completed[lang]??'Completed'}: ${dateText(r.completedAt,lang)}`,...includeMoney&&r.money.quoted?[`${SUMMARY.total[lang]??'Total'}: ${money(total(r),lang)}`,`${SUMMARY.paid[lang]??'Paid'}: ${money(r.money.paid,lang)}`]:[]].join('\n');}
export function demoRequests():ClientRequest[]{const now=new Date().toISOString();const base:ClientRequest={id:'DEMO-1024',serviceId:'family-sponsorship',actionId:'renew-family',title:{ar:'تجديد إقامة الأسرة',en:'Family Residence Renewal'},createdAt:now,updatedAt:now,expectedAt:new Date(Date.now()+4*86400000).toISOString(),status:'needs_documents',stage:2,name:'',phone:'',fields:{},files:[],missing:[{id:'passport',label:{ar:'صورة جواز السفر',en:'Passport copy'},note:{ar:'الصورة غير واضحة. يرجى رفع صورة كاملة وملونة.',en:'The image is unclear. Upload a complete colour copy.'}},{id:'residence',label:{ar:'صورة الإقامة الحالية',en:'Current residence copy'},note:{ar:'يرجى إرفاق صورة الإقامة الحالية للمكفول.',en:'Upload the sponsored person’s current residence copy.'}}],events:[],money:{government:70000,handling:10000,tax:500,extra:4500,paid:85000,refunded:0,quoted:true},sample:true};return [base,{...base,id:'DEMO-0987',serviceId:'emirates-id',actionId:'renew-id',title:{ar:'تجديد الهوية الإماراتية',en:'Emirates ID Renewal'},status:'completed',stage:5,completedAt:now,deliveredAt:now,expectedAt:undefined,expiresAt:new Date(Date.now()+60*86400000).toISOString(),missing:[],money:{government:30000,handling:6000,tax:300,extra:700,paid:37000,refunded:0,quoted:true},files:[]}];}

export function phoneDigits(value:string){return value.replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/\D/g,'');}

export function applicantAge(birthDate:string,today=new Date()){if(!/^\d{4}-\d{2}-\d{2}$/.test(birthDate))return null;const birth=new Date(birthDate+'T00:00:00Z');if(!Number.isFinite(birth.getTime())||birth.toISOString().slice(0,10)!==birthDate||birth>today)return null;let age=today.getUTCFullYear()-birth.getUTCFullYear();if(today.getUTCMonth()<birth.getUTCMonth()||today.getUTCMonth()===birth.getUTCMonth()&&today.getUTCDate()<birth.getUTCDate())age--;return age;}
