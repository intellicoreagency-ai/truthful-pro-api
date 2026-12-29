// Government and service-centre fees shown to the customer for information only, at the payment step. They are paid to
// the authority or the centre, never to us, and are separate from our fee. Sources (read 7 Dec 2026):
// - MOHRE services directory, mohre.gov.ae (amounts exclude tax and collection charges);
// - Amer centre package price sheets for new visas (estimated, VAT not included, subject to change);
// - Al Adheed centre sheets for private notary and Dubai Courts services.
// Re-check the source before relying on a figure: these amounts are set by others and change.
type Line={ar:string;en:string;aed:string};
/** totals: the outside fees added up per case (AED), so the customer sees outside fees + our fee as one estimate. */
/** aed null: no published total — confirmed by the authority's quote; our fixed fee still applies (feeForCase). */
export type GovTotal={ar:string;en:string;aed:number|null};
/** lump: an all-in price (outside costs and our fee together), so no fee is added on top. */
/** lump: all-in price (no fee on top). perPage: amounts are per page. fees: our fee per case set by the owner (else the 33% rule in servicePrices.ts). */
export type GovFees={title:{ar:string;en:string};note:{ar:string;en:string};lines:Line[];totals:GovTotal[];lump?:true;perPage?:true;fees?:number[]};
const T=(ar:string,en:string,aed:number|null):GovTotal=>({ar,en,aed});
const L=(ar:string,en:string,aed:string):Line=>({ar,en,aed});
const MOHRE={ar:'رسوم وزارة الموارد البشرية المنشورة (تُدفع للوزارة)',en:'MOHRE published fees (paid to the Ministry)'};
const MOHRE_NOTE={ar:'لا تشمل الضريبة ورسوم التحصيل، وقد تتغير حسب الوزارة.',en:'Excludes tax and collection charges; set by the Ministry and may change.'};
const AMER={ar:'الرسوم الحكومية التقديرية عبر مركز آمر (تُدفع للجهة)',en:'Estimated government fees via an Amer centre (paid to the authority)'};
const AMER_NOTE={ar:'أسعار تقديرية غير شاملة الضريبة وقابلة للتغيير. الفحص الطبي في أي مركز معتمد من الوزارة.',en:'Estimates, VAT not included, subject to change. Medical test at any ministry-approved centre.'};
const NOTARY={ar:'رسوم الكاتب العدل الخاص وأتعاب المركز (تُدفع للمركز)',en:'Private notary fees and centre fees (paid to the centre)'};
const NOTARY_NOTE={ar:'لكل طرف يوقّع على المحرر. انتقال الكاتب العدل خارج مقره: 1,000 درهم أتعاب مركز.',en:'Per party signing the document. Notary travelling outside the office: AED 1,000 centre fee.'};
const COURTS={ar:'أسعار مراكز خدمة محاكم دبي (شاملة الضريبة، تُدفع للمركز)',en:'Dubai Courts service-centre prices (VAT included, paid to the centre)'};
const COURTS_NOTE={ar:'رسوم المحكمة نفسها تُحدد حسب الدعوى وتُدفع للمحكمة.',en:'The court’s own fees depend on the case and are paid to the court.'};

const permit:GovFees={title:MOHRE,note:MOHRE_NOTE,totals:[T('الفئة 1','Category 1',300),T('الفئة 2','Category 2',1250),T('الفئة 3','Category 3',3500)],lines:[
  L('طلب تصريح العمل (رسم اتحادي)','Work permit application (federal fee)','50'),
  L('تصريح العمل لسنتين: الفئة 1 / 2 / 3','Two-year work permit: category 1 / 2 / 3','250 / 1,200 / 3,450'),
  L('عمولة مراكز الخدمة (حد أقصى لكل خدمة)','Service-centre commission (maximum per service)','72'),
]};
const establishment:GovFees={title:MOHRE,note:MOHRE_NOTE,totals:[T('رسوم الوزارة','Ministry fees',406)],lines:[L('رسم تقييم','Ta’qeem fee','406'),L('عمولة مراكز الخدمة (حد أقصى)','Service-centre commission (maximum)','72')]};
const cancelPermit:GovFees={title:MOHRE,note:MOHRE_NOTE,totals:[T('عمولة المركز (حد أقصى)','Centre commission (maximum)',72)],lines:[L('عمولة مراكز الخدمة (حد أقصى)، وأي غرامات تأخير إن وجدت','Service-centre commission (maximum), plus any late fines','72')]};
// MOHRE, verified 7 Dec 2026: https://mohre.gov.ae/en/services/modification-of-work-permits-employment-contracts-2022
const amendPermit:GovFees={title:MOHRE,note:MOHRE_NOTE,totals:[T('الرسم الاتحادي','Federal fee',50)],lines:[
  L('الرسم الاتحادي','Federal fee','50'),
  L('عمولة مركز الخدمة عند استخدامه (حد أقصى)','Service-centre commission when used (maximum)','72'),
]};
const workVisa:GovFees={title:AMER,note:AMER_NOTE,totals:[T('داخل الدولة','Inside the country',3054),T('خارج الدولة','Outside the country',1729)],lines:[
  L('إذن دخول: داخل الدولة / خارجها','Entry permit: inside / outside the country','1,125 / 475'),
  L('تعديل وضع (داخل الدولة فقط)','Change of status (inside the country only)','675'),
  L('الفحص الطبي (النتيجة خلال 24 ساعة)','Medical fitness test (result in 24 hours)','323'),
  L('الهوية الإماراتية (سنتان)','Emirates ID (2 years)','385'),
  L('تثبيت الإقامة','Visa stamping','546'),
]};
// Family visa: the owner's centre sheet, 10 Dec 2026 (docs/price-sources/family-visa-documents-and-fees.jpg).
const familyVisa:GovFees={title:{ar:'الرسوم الحكومية لتأشيرة العائلة (تُدفع للجهة)',en:'Family visa government fees (paid to the authority)'},
  note:{ar:'حسب جدول المركز، وقد تتغير حسب الجهة. قد يُطلب ضمان أو رسوم إضافية حسب الحالة.',en:'From the centre price sheet; may change. A deposit or extra fees may apply depending on the case.'},
  totals:[T('داخل الدولة','Inside the country',253+1088+638+320+385+510),T('خارج الدولة','Outside the country',253+438+320+385+510)],lines:[
  L('فتح ملف كفالة','Sponsor file','253'),
  L('إذن دخول: داخل الدولة / خارجها','Entry permit: inside / outside the country','1,088 / 438'),
  L('تعديل وضع (داخل الدولة فقط)','Change of status (inside the country only)','638'),
  L('الفحص الطبي','Medical fitness test','320'),
  L('الهوية الإماراتية (سنتان)','Emirates ID (2 years)','385'),
  L('تثبيت الإقامة','Visa stamping','510'),
]};
const entryPermit:GovFees={title:AMER,note:AMER_NOTE,totals:[T('داخل الدولة','Inside the country',1125),T('خارج الدولة','Outside the country',475)],lines:[L('إذن دخول عمل: داخل الدولة / خارجها','Employment entry permit: inside / outside the country','1,125 / 475')]};
const poa:GovFees={title:NOTARY,note:NOTARY_NOTE,totals:[T('لكل طرف','Per party',300)],lines:[L('التصديق على الوكالة العامة أو الخاصة','Attestation of a general or special power of attorney','100 + 200')]};
const signatures:GovFees={title:NOTARY,note:NOTARY_NOTE,totals:[T('لكل طرف، محرر حتى 100,000','Per party, document up to 100,000',500),T('لكل طرف، محرر غير محدد القيمة','Per party, unspecified value',400)],lines:[
  L('عقد أو إقرار لا تزيد قيمته عن 100,000 درهم','Contract or declaration up to AED 100,000','300 + 200'),
  L('عقد أو إقرار تزيد قيمته عن 100,000 درهم (0.5% بحد أقصى 15,000)','Contract or declaration above AED 100,000 (0.5%, max 15,000)','0.5% + 200'),
  L('محرر غير محدد القيمة','Document of unspecified value','200 + 200'),
]};
const notice:GovFees={title:NOTARY,note:NOTARY_NOTE,totals:[T('لكل طرف','Per party',400)],lines:[L('التصديق على الإنذار العدلي','Attestation of a legal notice','200 + 200')]};
const caseFiling:GovFees={title:COURTS,note:COURTS_NOTE,totals:[T('تسجيل الدعوى أو التنفيذ','Case or execution registration',262.5)],lines:[
  L('تسجيل الدعاوى والتنفيذ','Registration of cases and execution','262.50'),
  L('تسجيل دعوى عمالية من العامل','Labour claim registration by a worker','105'),
  L('تسجيل حالات الأحوال الشخصية','Personal status case registration','52.50'),
]};
const caseRequests:GovFees={title:COURTS,note:COURTS_NOTE,totals:[T('طلب في دعوى','Case request',31.5)],lines:[
  L('طلبات الدعاوى (تقديم ومتابعة حتى القرار)','Case requests (submitted and followed until the decision)','31.50'),
  L('طلبات العمال في الدعاوى العمالية (مطالبة دون 100,000)','Worker requests in labour cases (claim under 100,000)','21'),
  L('كشف الدعاوى','Statement of cases','10.50'),
]};
// Legal translation, owner 11 Dec 2026: Arabic → English AED 70 + our fee 20 per page; another language → Arabic AED 170 + our fee 30 per page.
const translation:GovFees={perPage:true,fees:[20,30],title:{ar:'رسوم الترجمة القانونية لكل صفحة',en:'Legal translation fee per page'},
  note:{ar:'السعر لكل صفحة؛ يُضرب في عدد الصفحات.',en:'Price per page; multiplied by the number of pages.'},
  lines:[L('من العربية إلى الإنجليزية','Arabic to English','70'),L('من لغة أخرى إلى العربية','Another language to Arabic','170')],
  totals:[T('من العربية إلى الإنجليزية','Arabic to English',70),T('من لغة أخرى إلى العربية','Another language to Arabic',170)]};

const one=(lines:Line[],totals:GovTotal[]):GovFees=>({title:AMER,note:{ar:'أسعار مركز آمر المنشورة (ameralthaki.ae)، وقد تتغير حسب الجهة.',en:'Published Amer centre prices (ameralthaki.ae); may change.'},lines,totals});
const cancelRes=one([L('إلغاء إقامة موظف: داخل الدولة / خارجها','Cancel employee residency: inside / outside','225 / 325')],[T('داخل الدولة','Inside the country',225),T('خارج الدولة','Outside the country',325)]);
const cancelFam=one([L('إلغاء إقامة فرد من الأسرة: داخل الدولة / خارجها','Cancel family residency: inside / outside','188 / 288')],[T('داخل الدولة','Inside the country',188),T('خارج الدولة','Outside the country',288)]);
const amendVisa=one([L('تعديل بيانات الإقامة','Modify visa','188')],[T('تعديل الإقامة','Visa amendment',188)]);
const eid=one([L('هوية لسنتين / 5 سنوات / 10 سنوات (مقيم)','Resident ID: 2 / 5 / 10 years','385 / 685 / 1,185')],[T('سنتان','2 years',385),T('5 سنوات','5 years',685),T('10 سنوات','10 years',1185)]);
const eidReplace=one([L('بدل فاقد أو تالف','Replace Emirates ID','485')],[T('بدل فاقد','Replacement',485)]);
const fines=one([L('لجنة المخالفات','Violation committee','280 – 325'),L('إذن خروج (Out-pass)','Out-pass','425 – 525')],[T('لجنة المخالفات','Violation committee',280),T('إذن خروج','Out-pass',425)]);
const amer=(rows:[string,string,string][],totals:GovTotal[]):GovFees=>one(rows.map(([ar,en,aed])=>L(ar,en,aed)),totals);
const NEW:Record<string,GovFees>={
  'immigration-visas:amend-status':amer([['تعديل وضع (شركة)','Change status (company)','675']],[T('تعديل وضع','Change of status',675)]),
  'immigration-visas:issue-establishment-card':amer([['تسجيل منشأة جديدة','Register a new establishment','475']],[T('بطاقة منشأة','Establishment card',475)]),
  'immigration-visas:renew-establishment-card':amer([['تجديد المنشأة / مع مستخدم إلكتروني','Renew establishment / with online user','575 / 1,575']],[T('تجديد','Renewal',575),T('مع مستخدم إلكتروني','With online user',1575)]),
  'immigration-visas:amend-establishment-card':amer([['تعديل بطاقة المنشأة','Modify establishment card','375']],[T('تعديل','Modification',375)]),
  'immigration-visas:cancel-establishment-card':amer([['إلغاء بطاقة المنشأة','Cancel establishment card','255']],[T('إلغاء','Cancellation',255)]),
  'immigration-visas:issue-pro-card':amer([['بطاقة مندوب: سنة / سنتان','PRO card: 1 / 2 years','475 / 575']],[T('سنة','1 year',475),T('سنتان','2 years',575)]),
  'immigration-visas:renew-pro-card':amer([['تجديد بطاقة المندوب: سنة / سنتان','Renew PRO card: 1 / 2 years','475 / 575']],[T('سنة','1 year',475),T('سنتان','2 years',575)]),
  'immigration-visas:cancel-pro-card':amer([['إلغاء بطاقة المندوب','Cancel PRO card','225']],[T('إلغاء','Cancellation',225)]),
  'immigration-visas:register-online-user':amer([['مستخدم إلكتروني جديد','New online user','2,380']],[T('مستخدم جديد','New user',2380)]),
  'immigration-visas:review-travel-report':amer([['تقرير سفر','Travel report','235']],[T('تقرير','Report',235)]),
  'immigration-visas:review-sponsor-report':amer([['تقرير الكفيل والمكفولين','Sponsor and sponsored report','255']],[T('تقرير','Report',255)]),
  'immigration-visas:file-absconding':amer([['إغلاق مؤقت مع بلاغ انقطاع','Temporary closure with absconding','488']],[T('بلاغ','Report',488)]),
  'residency-individuals:issue-visit-visa':amer([['زيارة سياحية: 30 / 60 / 90 يوماً','Tourist visit: 30 / 60 / 90 days','1,480 / 1,650 / 1,750']],[T('30 يوماً','30 days',1480),T('60 يوماً','60 days',1650),T('90 يوماً','90 days',1750)]),
  'residency-individuals:issue-golden-visa':amer([['إقامة ذهبية جديدة','New golden visa','2,710']],[T('إقامة ذهبية','Golden visa',2710)]),
  'residency-individuals:amend-status':amer([['تعديل وضع من تأشيرة زيارة','Change status from visit visa','650']],[T('تعديل وضع','Change of status',650)]),
  'residency-individuals:renew-entry-permit':amer([['تمديد إذن الدخول','Extend entry permit','845']],[T('تمديد','Extension',845)]),
  'residency-individuals:issue-return-permit':amer([['إذن عودة، ويضاف 100 عن كل شهر بعد الستة','Return permit, plus 100 for each month after six','238 + 100/month']],[T('أول 6 أشهر','First 6 months',238)]),
  'residency-individuals:amend-nationality':amer([['تحديث الجنسية','Update nationality','256']],[T('تحديث','Update',256)]),
  'residency-individuals:issue-medical':amer([['عادي (24 ساعة) / فحص الإناث','Regular (24 h) / female examination','323 / 370'],['VIP خلال 6 ساعات أو 30 دقيقة / خلال ساعتين','VIP in 6 h or 30 min / in 2 h','750 / 1,070']],[T('عادي','Regular',323),T('VIP','VIP',750),T('VIP ساعتان','VIP 2 hours',1070)]),
  'family-sponsorship:issue-newborn':amer([['إقامة مولود جديد / إقامة ذهبية للمولود','Newborn residency / newborn golden visa','510 / 1,310']],[T('إقامة','Residency',510),T('ذهبية','Golden',1310)]),
  'family-sponsorship:issue-golden-family':amer([['إقامة ذهبية للعائلة (10 سنوات)','Family golden visa (10 years)','2,710']],[T('إقامة ذهبية','Golden visa',2710)]),
  'family-sponsorship:issue-family-warranty':amer([['إذن دخول للعائلة مع ضمان (خارج الدولة)','Family entry permit with guarantee (outside)','3,499']],[T('مع الضمان','With guarantee',3499)]),
  'family-sponsorship:open-sponsor-file':amer([['فتح ملف كفالة','Open sponsorship file','253']],[T('فتح ملف','Open file',253)]),
  'residency-fines:file-violation':amer([['لجنة المخالفات','Violations committee','280 – 325']],[T('من','From',280)]),
  'residency-fines:issue-outpass':amer([['إذن خروج: عائلة / بدون دفع المخالفة','Out-pass: family / without paying the fine','425 / 525']],[T('عائلة','Family',425),T('بدون دفع المخالفة','Without paying the fine',525)]),
  'residency-fines:remove-ban':amer([['رفع حظر','Remove ban','275']],[T('رفع حظر','Remove ban',275)]),
};
// Owner approval, 7 Dec 2026: AED 5,000 all in for registration and renewal, for company and commercial transactions only.
const ejari:GovFees={lump:true,title:{ar:'إيجاري: مبلغ ثابت شامل',en:'Ejari: fixed all-in price'},note:{ar:'يشمل رسوم المعاملة وأتعابنا.',en:'Includes the transaction fees and our fee.'},
  lines:[],totals:[T('المبلغ الشامل','All-in total',5000)]};
// Renewals: residency fee plus the medical test and Emirates ID the renewal needs (Amer prices, 7 Dec 2026).
const MED=L('الفحص الطبي (عادي)','Medical fitness test (regular)','323'),EID=L('الهوية الإماراتية (سنتان)','Emirates ID (2 years)','385');
const renewWork=one([L('تثبيت الإقامة','Visa stamping','546'),MED,EID],[T('تجديد إقامة موظف','Employee residency renewal',546+323+385)]);
const renewResident=one([L('إقامة جديدة أو تجديد','New or renewed residency','509'),L('إقامة 5 سنوات','Residence visa, 5 years','809'),MED,EID],[T('تجديد إقامة','Residency renewal',509+323+385),T('إقامة 5 سنوات','5-year residence visa',809+323+385)]);
const renewFamily=one([L('إقامة جديدة أو تجديد (عائلة)','New / renew residency (family)','509'),L('تجديد إقامة العائلة سنة واحدة','Renew family residency, 1 year','410'),MED,EID],[T('تجديد','Renewal',509+323+385),T('تجديد سنة واحدة','1-year renewal',410+323+385)]);
// Owner, 11 Dec 2026: updating phone, email and address on the Emirates ID: AED 275 government fee (our fee AED 150).
const eidUpdate:GovFees={title:{ar:'رسوم تحديث بيانات الهوية (تُدفع للجهة)',en:'Emirates ID update fee (paid to the authority)'},note:{ar:'حسب سعر الجهة، وقد يتغير.',en:'Set by the authority; may change.'},
  lines:[L('تحديث الهاتف والبريد والعنوان','Update phone, email and address','275')],totals:[T('تحديث البيانات','Details update',275)]};
// Company set-up (owner, 29 Dec 2026): one price case per mainland/free-zone variant, in companySetup order.
// Published authority totals only; null where unpublished or rent is mandatory («يُؤكد بعرض الجهة»).
import {COMPANY_VARIANTS} from './companySetup';
const setupFees=(renewal:boolean):GovFees=>({title:{ar:'رسوم الجهة (تُدفع للجهة مباشرة)',en:'Authority fees (paid to the authority directly)'},
  note:{ar:'الأسعار الرسمية المنشورة، تحقق 2026-12-29. حيث لا إجمالي منشور أو الإيجار إلزامي يُؤكد الإجمالي بعرض الجهة. أتعابنا ثابتة: إصدار 5,000 وتجديد 2,500 درهم في كل الإمارات والمناطق الحرة.',
        en:'Published official prices, verified 2026-12-29. Where no total is published or premises rent is mandatory, the total is confirmed by the authority’s quote. Our fee is fixed: AED 5,000 to issue and 2,500 to renew, in every emirate and free zone.'},
  lines:[],totals:COMPANY_VARIANTS.map(v=>T(v.ar,v.en,renewal?v.renewAed:v.issueAed))});
const BY:Record<string,GovFees>={
  'company-formation:form-company':setupFees(false),'company-formation:issue-licence':setupFees(false),
  'trade-licenses:renew-licence':setupFees(true),
  'emirates-id:amend-id':eidUpdate,
  'immigration-visas:renew-residency':renewWork,'residency-individuals:renew-residency':renewResident,'family-sponsorship:renew-family':renewFamily,
  'immigration-visas:transfer-residency':workVisa,'labor-employment:renew-permit':permit,'work-permits:renew-permit':permit,
  'courts-legal-companies:collect-claims':caseFiling,'courts-individuals:file-evidence':caseRequests,
  'ejari-individuals:register-tenancy':ejari,'ejari-individuals:renew-tenancy':ejari,'commercial-ejari:issue-ejari':ejari,'commercial-ejari:renew-ejari':ejari,'ejari-companies:register-tenancy':ejari,'ejari-companies:renew-tenancy':ejari,
  ...NEW,
  'immigration-visas:cancel-residency':cancelRes,'immigration-visas:amend-residency':amendVisa,'residency-individuals:amend-residency':amendVisa,
  'family-sponsorship:cancel-family':cancelFam,
  'emirates-id:issue-id':eid,'emirates-id:renew-id':eid,'emirates-id:replace-id':eidReplace,
  'residency-fines:review-options':fines,
  'labor-employment:issue-permit':permit,'labor-employment:transfer-worker':permit,'work-permits:issue-permit':permit,
  'labor-employment:cancel-permit':cancelPermit,'work-permits:cancel-permit':cancelPermit,
  'labor-employment:amend-permit':amendPermit,'work-permits:amend-permit':amendPermit,
  'mohre-company-registration:register-company':establishment,'mohre-company-registration:amend-company':establishment,'labor-employment:manage-establishment':establishment,
  'immigration-visas:issue-residency':workVisa,'residency-individuals:issue-residency':workVisa,'immigration-visas:issue-entry-visa':entryPermit,
  'family-sponsorship:issue-family':familyVisa,
  'notary-individuals:notarize-poa':poa,'notary-companies:notarize-poa':poa,
  'notary-individuals:notarize-declaration':signatures,'notary-individuals:notarize-instrument':signatures,'notary-companies:notarize-contract':signatures,'notary-companies:notarize-resolution':signatures,
  'courts-legal-companies:respond-notice':notice,
  'courts-legal-companies:file-claim':caseFiling,'courts-legal-companies:enforce-judgment':caseFiling,'courts-legal-companies:review-cheque':caseFiling,
  'courts-individuals:file-request':caseRequests,'courts-individuals:review-case':caseRequests,
  'legal-translation-individuals:translate-legal':translation,
  'legal-translation-companies:translate-document':translation,'legal-translation-companies:translate-contract':translation,'legal-translation-companies:translate-incorporation':translation,
};
/** Published or estimated outside fees for this transaction, or undefined when we have none. */
export const govFeesFor=(serviceId:string,actionId:string):GovFees|undefined=>BY[serviceId+':'+actionId];
