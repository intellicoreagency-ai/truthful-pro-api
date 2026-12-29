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
  // Transaction slots whose full name carries detail the tile has no room for; the full name still shows in lists and review.
  photo:{ar:'صورة شخصية',en:'Personal photo'},passport:{ar:'جواز السفر',en:'Passport'},residency:{ar:'الإقامة',en:'Residence'},visa:{ar:'التأشيرة',en:'Visa'},
  moa:{ar:'عقد التأسيس',en:'MOA'},tenancy:{ar:'عقد الإيجار',en:'Tenancy contract'},lease:{ar:'عقد الإيجار',en:'Tenancy contract'},
  'employment-contract':{ar:'عقد العمل',en:'Employment contract'},offer:{ar:'عرض العمل',en:'Job offer'},medical:{ar:'فحص اللياقة الطبية',en:'Medical fitness'},
  'icp-card':{ar:'بطاقة المنشأة',en:'Establishment card'},'establishment-card':{ar:'بطاقة المنشأة',en:'Establishment card'},establishment:{ar:'بطاقة المنشأة',en:'Establishment card'},
  degree:{ar:'الشهادة الدراسية',en:'Degree'},'pro-licence':{ar:'الترخيص المهني',en:'Professional licence'},'cancel-proof':{ar:'مستند الإلغاء',en:'Cancellation document'},
  'cancel-form':{ar:'نموذج الإلغاء',en:'Cancellation form'},'home-id':{ar:'الهوية الوطنية',en:'National ID'},'mb-number':{ar:'رقم تصريح العمل',en:'Work permit number'},
  birth:{ar:'شهادة الميلاد',en:'Birth certificate'},'newborn-birth':{ar:'شهادة ميلاد المولود',en:'Newborn birth certificate'},marriage:{ar:'عقد الزواج',en:'Marriage certificate'},
  resolution:{ar:'قرار الشركاء',en:'Shareholders’ resolution'},signatory:{ar:'هوية المفوض',en:'Signatory ID'},extra:{ar:'مستندات إضافية',en:'Additional documents'},
  'bank-statement':{ar:'كشف حساب',en:'Bank statement'},'police-clearance':{ar:'شهادة حسن السيرة',en:'Police clearance'},'company-noc':{ar:'رسالة عدم ممانعة',en:'Company NOC'},
  support:{ar:'المستندات الداعمة',en:'Supporting documents'},evidence:{ar:'المستندات الداعمة',en:'Supporting documents'},translation:{ar:'ترجمة قانونية',en:'Legal translation'},
  poa:{ar:'وكالة قانونية',en:'Power of attorney'},vehicle:{ar:'ملكية المركبة',en:'Vehicle registration'},audit:{ar:'تقرير المدقق',en:'Auditor’s report'},
  payroll:{ar:'مستندات الأجور',en:'Payroll documents'},sale:{ar:'عقد التنازل',en:'Transfer agreement'},property:{ar:'إثبات الملكية',en:'Property evidence'},
  activity:{ar:'مستندات النشاط',en:'Activity documents'},contracts:{ar:'عقود القضية',en:'Case contracts'},original:{ar:'المستند الأصلي',en:'Original document'},
  voucher:{ar:'إذن دفع التجديد',en:'Renewal voucher'},declaration:{ar:'البيان الجمركي',en:'Customs declaration'},invoice:{ar:'الفاتورة التجارية',en:'Commercial invoice'},
  shipment:{ar:'مستندات الشحنة',en:'Shipment documents'},'entry-permit':{ar:'إذن الدخول',en:'Entry permit'},ticket:{ar:'تذكرة السفر',en:'Flight ticket'},
  'fine-letter':{ar:'خطاب المخالفة',en:'Fine letter'},'sponsor-id':{ar:'هوية الكفيل',en:'Sponsor ID'},'sponsor-passport':{ar:'جواز الكفيل',en:'Sponsor passport'},
  'sponsor-residency':{ar:'إقامة الكفيل',en:'Sponsor residence'},'sponsored-id':{ar:'هوية المكفول',en:'Sponsored person ID'},'amend-passport':{ar:'جواز المكفول',en:'Sponsored passport'},
  'employee-id':{ar:'هوية الموظف',en:'Employee ID'},permit:{ar:'تصريح العمل',en:'Work permit'},identity:{ar:'إثبات الهوية',en:'ID proof'},
  language:{ar:'اللغة المطلوبة',en:'Target Language'},target:{ar:'اللغة المطلوبة',en:'Target Language'},
  'address-proof':{ar:'إثبات عنوان',en:'Proof of address'},'business-plan':{ar:'خطة عمل',en:'Business plan'},
  'application-form':{ar:'نموذج الطلب',en:'Application form'},'ehs-approval':{ar:'موافقة EHS',en:'EHS approval'},
  'founding-resolution':{ar:'قرار التأسيس',en:'Founding resolution'},noc:{ar:'عدم ممانعة',en:'NOC letter'},
  'feasibility-study':{ar:'دراسة جدوى',en:'Feasibility study'},'business-summary':{ar:'ملخص النشاط',en:'Business summary'},
};
/** Tile order: ID, passport, photo, licence, founding contract, tenancy, power of attorney, then the rest; "other documents" always last. */
const RANK:[RegExp,number][]=[[/residency|visa|visit|entry-permit/,2.5],[/bank/,7],[/photo/,2],[/passport/,1],[/(^|-)id($|-)|emirates-id|signatory|owner-id/,0],[/licen[cs]e|trade/,3],[/moa/,4],[/ejari|tenancy|contract/,5],[/poa|authority|approval/,6],[/other|extra/,99]];
export const rank=(id:string)=>RANK.find(([re])=>re.test(id))?.[1]??50;
/** Drops words the tile already implies: "copy", "recent", "Emirati" (owner, 6 Dec 2026). */
/** Conditions ("if needed", "if available", "according to ...") stay in the full name; the tile shows the document itself. */
const COND=/\s+(?:عند\s+(?:الحاجة|انطباقه|التعديل|الاقتضاء|اللزوم)|إن\s+(?:وجدت?|توفرت|طُلب|صدر|لم\s+.*)|إذا\s+.*|حسب\s+.*|لمن\s+.*|الخاصة\s+به|وفق\s+.*|بخلفية\s+بيضاء|مصدقة?\s+من\s+.*|المعتمد\s+من\s+الوزارة.*|الرسمي\s+من\s+الوزارة.*)$|,?\s+(?:if|when|as|according|for applicants)\b.*$/i;
const trim=(s:string)=>s.replace(COND,'').replace(COND,'').replace(/^(نسخة|صورة)\s+(?!شخصية)/,'').replace(/\s+(?:حديثة|ملونة)/g,'').replace(/الهوية الإماراتية/g,'الهوية').replace(/^Recent\s+/i,'').replace(/\s+copy\b/gi,'').replace(/,?\s+(?:Signed by Both Parties|for Private Sponsor|depending on legal form|where applicable).*$/i,'').trim();
/** Same id, different wording per transaction: shorten by what the full name actually says, so every tile label fits one line. */
const BY_NAME:[RegExp,{ar:string;en:string}][]=[
  [/قيادة|Driving/,{ar:'رخصة القيادة',en:'Driving licence'}],[/ملحق الشركاء|Partners Addendum/,{ar:'ملحق الشركاء',en:'Partners addendum'}],
  [/جوازات المفوضين|Signatories.*Passport/,{ar:'هويات المفوضين',en:'Signatories’ IDs'}],[/جوازات الشركاء|Partners.*Passport/,{ar:'هويات الشركاء',en:'Partners’ IDs'}],
  [/عقد عمل الكفيل|Sponsor Labour/,{ar:'عقد عمل الكفيل',en:'Sponsor labour contract'}],[/إيجار|Tenancy/,{ar:'عقد الإيجار',en:'Tenancy contract'}],
  [/عقد العمل|Employment Contract/,{ar:'عقد العمل',en:'Employment contract'}],[/كنسلة|Cancellation copy/,{ar:'الكنسلة',en:'Cancellation'}],
  [/إلغاء أو التصفية|liquidation/,{ar:'مستندات الإلغاء',en:'Cancellation documents'}],[/شهادة التصديق|Previous Attestation/,{ar:'شهادة التصديق',en:'Attestation certificate'}],
  [/صلاحية التوقيع|Signing Authority/,{ar:'إثبات الصلاحية',en:'Signing authority'}],[/للممثل|Representative Authorization/,{ar:'تفويض الممثل',en:'Representative authorization'}],
  [/وكالة أو تفويض|Authorization or POA/,{ar:'وكالة / تفويض',en:'Authorization / POA'}],[/مالك العقار|المالك أو التفويض|Landlord/,{ar:'مستندات المالك',en:'Landlord documents'}],
  [/ترجمته|Translate/,{ar:'مستند الترجمة',en:'Document to translate'}],[/توثيقه|Notarization/,{ar:'مستند التوثيق',en:'Document to notarize'}],
  [/هوية المالك|Owner ID|Owner or Authorized|Owner\/Authorized|Owner or Signatory/,{ar:'هوية المالك',en:'Owner ID'}],
  [/هوية المفوض|Signatory ID|Authorized Person ID/,{ar:'هوية المفوض',en:'Signatory ID'}],[/المستأجر|Tenant/,{ar:'هوية المستأجر',en:'Tenant ID'}],
  [/صاحب المنشأة|Establishment Owner/,{ar:'هوية صاحب المنشأة',en:'Establishment owner ID'}],[/الموافقة الأولية|Initial Approval/,{ar:'الموافقة الأولية',en:'Initial approval'}],
  [/إشعار المخالفة|Fine Notice/,{ar:'إشعار المخالفة',en:'Fine notice'}],[/إشعار المحكمة|Court Notice/,{ar:'إشعار المحكمة',en:'Court notice'}],
  [/إشعار القضية|Case Notice/,{ar:'إشعار القضية',en:'Case notice'}],[/الإقامة الحالية للمكفول|Sponsored Person Current Residence/,{ar:'الإقامة الحالية',en:'Current residence'}],
];
export const tileName=(d:{id:string;ar:string;en:string},lang:Lang)=>{const sh=SHORT[d.id]??BY_NAME.find(([re])=>re.test(d.ar)||re.test(d.en))?.[1];return trim(sh?tr(sh,lang):tr(d,lang).replace(/\s*[\(（].*?[\)）]/g,'').trim())};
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
