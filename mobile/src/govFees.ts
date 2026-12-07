// Government and service-centre fees shown to the customer for information only, at the payment step. They are paid to
// the authority or the centre, never to us, and are separate from our fee. Sources (read 7 Dec 2026):
// - MOHRE services directory, mohre.gov.ae (amounts exclude tax and collection charges);
// - Amer centre package price sheets for new visas (estimated, VAT not included, subject to change);
// - Al Adheed centre sheets for private notary and Dubai Courts services.
// Re-check the source before relying on a figure: these amounts are set by others and change.
type Line={ar:string;en:string;aed:string};
/** totals: the outside fees added up per case (AED), so the customer sees outside fees + our fee as one estimate. */
export type GovTotal={ar:string;en:string;aed:number};
export type GovFees={title:{ar:string;en:string};note:{ar:string;en:string};lines:Line[];totals:GovTotal[]};
const T=(ar:string,en:string,aed:number):GovTotal=>({ar,en,aed});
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
const workVisa:GovFees={title:AMER,note:AMER_NOTE,totals:[T('داخل الدولة','Inside the country',3054),T('خارج الدولة','Outside the country',1729)],lines:[
  L('إذن دخول: داخل الدولة / خارجها','Entry permit: inside / outside the country','1,125 / 475'),
  L('تعديل وضع (داخل الدولة فقط)','Change of status (inside the country only)','675'),
  L('الفحص الطبي (النتيجة خلال 24 ساعة)','Medical fitness test (result in 24 hours)','323'),
  L('الهوية الإماراتية (سنتان)','Emirates ID (2 years)','385'),
  L('تثبيت الإقامة','Visa stamping','546'),
]};
const familyVisa:GovFees={title:AMER,totals:[T('داخل الدولة','Inside the country',2894),T('خارج الدولة','Outside the country',1656)],note:{ar:AMER_NOTE.ar+' قد يُطلب ضمان (5,061) أو رسوم إلغاء إقامة (188) أو لجنة غرامات (238) حسب الحالة.',en:AMER_NOTE.en+' A deposit (5,061), residency cancellation (188) or violations committee (238) may apply depending on the case.'},lines:[
  L('إذن دخول: داخل الدولة / خارجها','Entry permit: inside / outside the country','1,038 / 438'),
  L('تعديل وضع (داخل الدولة فقط)','Change of status (inside the country only)','638'),
  L('الفحص الطبي (النتيجة خلال 24 ساعة)','Medical fitness test (result in 24 hours)','323'),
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
const translation:GovFees={title:COURTS,totals:[T('للورقة الواحدة','Per page',84)],note:{ar:'عربي ↔ إنجليزي، السعر للورقة الواحدة.',en:'Arabic ↔ English, price per page.'},lines:[L('الترجمة القانونية (للورقة)','Legal translation (per page)','84')]};

const one=(lines:Line[],totals:GovTotal[]):GovFees=>({title:AMER,note:{ar:'أسعار مركز آمر المنشورة (ameralthaki.ae)، وقد تتغير حسب الجهة.',en:'Published Amer centre prices (ameralthaki.ae); may change.'},lines,totals});
const cancelRes=one([L('إلغاء إقامة موظف: داخل الدولة / خارجها','Cancel employee residency: inside / outside','225 / 325')],[T('داخل الدولة','Inside the country',225),T('خارج الدولة','Outside the country',325)]);
const cancelFam=one([L('إلغاء إقامة فرد من الأسرة: داخل الدولة / خارجها','Cancel family residency: inside / outside','188 / 288')],[T('داخل الدولة','Inside the country',188),T('خارج الدولة','Outside the country',288)]);
const amendVisa=one([L('تعديل بيانات الإقامة','Modify visa','188')],[T('تعديل الإقامة','Visa amendment',188)]);
const renewFam=one([L('إقامة جديدة أو تجديد (عائلة)','New / renew residency (family)','509'),L('تجديد إقامة العائلة سنة واحدة','Renew family residency, 1 year','410')],[T('إقامة أو تجديد','New or renewal',509),T('تجديد سنة واحدة','1-year renewal',410)]);
const eid=one([L('هوية لسنتين / 5 سنوات / 10 سنوات (مقيم)','Resident ID: 2 / 5 / 10 years','385 / 685 / 1,185')],[T('سنتان','2 years',385),T('5 سنوات','5 years',685),T('10 سنوات','10 years',1185)]);
const eidReplace=one([L('بدل فاقد أو تالف','Replace Emirates ID','485')],[T('بدل فاقد','Replacement',485)]);
const fines=one([L('لجنة المخالفات','Violation committee','280 – 325'),L('إذن خروج (Out-pass)','Out-pass','425 – 525')],[T('لجنة المخالفات','Violation committee',280),T('إذن خروج','Out-pass',425)]);
const BY:Record<string,GovFees>={
  'immigration-visas:cancel-residency':cancelRes,'immigration-visas:amend-residency':amendVisa,'residency-individuals:amend-residency':amendVisa,
  'family-sponsorship:cancel-family':cancelFam,'family-sponsorship:renew-family':renewFam,
  'emirates-id:issue-id':eid,'emirates-id:renew-id':eid,'emirates-id:replace-id':eidReplace,
  'residency-fines:review-options':fines,
  'labor-employment:issue-permit':permit,'labor-employment:transfer-worker':permit,'work-permits:issue-permit':permit,
  'labor-employment:cancel-permit':cancelPermit,'work-permits:cancel-permit':cancelPermit,
  'mohre-company-registration:register-company':establishment,'mohre-company-registration:amend-company':establishment,'labor-employment:manage-establishment':establishment,
  'immigration-visas:issue-residency':workVisa,'residency-individuals:issue-residency':workVisa,'immigration-visas:issue-entry-visa':entryPermit,
  'family-sponsorship:issue-family':familyVisa,
  'notary-individuals:notarize-poa':poa,'notary-companies:notarize-poa':poa,
  'notary-individuals:notarize-declaration':signatures,'notary-individuals:notarize-instrument':signatures,'notary-companies:notarize-contract':signatures,'notary-companies:notarize-resolution':signatures,
  'courts-legal-companies:respond-notice':notice,
  'courts-legal-companies:file-claim':caseFiling,'courts-legal-companies:enforce-judgment':caseFiling,'courts-legal-companies:review-cheque':caseFiling,
  'courts-individuals:file-request':caseRequests,'courts-individuals:review-case':caseRequests,
  'legal-translation-individuals:translate-legal':translation,'legal-translation-individuals:translate-official':translation,
  'legal-translation-companies:translate-document':translation,'legal-translation-companies:translate-contract':translation,'legal-translation-companies:translate-incorporation':translation,
};
/** Published or estimated outside fees for this transaction, or undefined when we have none. */
export const govFeesFor=(serviceId:string,actionId:string):GovFees|undefined=>BY[serviceId+':'+actionId];
