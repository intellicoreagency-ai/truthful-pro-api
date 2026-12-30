/**
 * Company set-up variants — the single source for the mainland / free-zone choice (owner, 29 Dec 2026).
 * Order is fixed and load-bearing: a variant's index is the pricing case (`pricing.case`) the server invoices
 * from prices.generated.json, so never reorder or insert in the middle; append only.
 * Authority fees are the published official figures verified 2026-12-29 (truthful-free-zones-ready-for-app.csv);
 * where no total is published (or premises rent is mandatory) issueAed/renewAed is null and the customer is told
 * the total is confirmed by the authority's quote — never invent a figure. Our fee is fixed everywhere:
 * AED 5,000 to issue, AED 2,500 to renew (servicePrices.ts), in Dubai, Sharjah, Ajman and every free zone.
 */
import type {DocumentRequirement} from './serviceDetails';

export type Emirate='dubai'|'sharjah'|'ajman';
export type CompanyKind='mainland'|'free-zone';
export const EMIRATES:{id:Emirate;ar:string;en:string}[]=[
  {id:'dubai',ar:'دبي',en:'Dubai'},{id:'sharjah',ar:'الشارقة',en:'Sharjah'},{id:'ajman',ar:'عجمان',en:'Ajman'},
];
export type CompanyVariant={
  id:string;kind:CompanyKind;emirate:Emirate;ar:string;en:string;
  /** Published authority fee text, exactly as verified; the numeric total only where a total is published. */
  govAr:string;govEn:string;visaAr:string;visaEn:string;source:string;verified:string;
  issueAed:number|null;renewAed:number|null;
  docs:'mainland'|'standard'|'jafza'|'dda'|'afz'|'saif'|'ifza';
};
const CONFIRM_AR='يُؤكد بعرض الجهة',CONFIRM_EN='Confirmed by authority quote';
const mainland=(emirate:Emirate,ar:string,en:string):CompanyVariant=>({id:'mainland-'+emirate,kind:'mainland',emirate,
  ar:'شركة بر رئيسي — '+ar,en:en+' mainland company',govAr:'رسوم الجهة حسب النشاط والشكل القانوني — '+CONFIRM_AR,
  govEn:'Authority fees depend on the activity and legal form — '+CONFIRM_EN,visaAr:CONFIRM_AR,visaEn:CONFIRM_EN,
  source:'',verified:'2026-12-29',issueAed:null,renewAed:null,docs:'mainland'});
export const COMPANY_VARIANTS:CompanyVariant[]=[
  mainland('dubai','دبي','Dubai'),mainland('sharjah','الشارقة','Sharjah'),mainland('ajman','عجمان','Ajman'),
  {"id": "meydan", "kind": "free-zone", "emirate": "dubai", "ar": "ميدان", "en": "Meydan Free Zone", "govAr": "من 12,500/سنة مكتب مرن؛ Fawri من 15,000", "govEn": "From AED 12,500/year flexi-desk; Fawri from 15,000", "visaAr": "إضافية: حصة ~1,850، مستثمر من 4,000", "visaEn": "Extra: visa quota ~1,850, investor visa from 4,000", "source": "https://www.meydanfz.ae/", "verified": "2026-12-29", "issueAed": 12500, "renewAed": 12500, "docs": "standard"},
  {"id": "dmcc", "kind": "free-zone", "emirate": "dubai", "ar": "مركز دبي للسلع المتعددة", "en": "DMCC", "govAr": "قطاعية من 31,000؛ Basic Biz 35,484؛ Jump Start 43,780", "govEn": "Sector packages from 31,000; Basic Biz 35,484; Jump Start 43,780", "visaAr": "Jump Start أهلية 3 + تأشيرة مجانية", "visaEn": "Jump Start: eligibility for 3 + one free visa", "source": "https://dmcc.ae/members/support/schedule-charges", "verified": "2026-12-29", "issueAed": 31000, "renewAed": 20265, "docs": "standard"},
  {"id": "jafza", "kind": "free-zone", "emirate": "dubai", "ar": "جبل علي", "en": "JAFZA", "govAr": "تسجيل 5,000 مرة + رخصة من 5,000 (عامة 15,000) + إيجار إلزامي", "govEn": "Registration 5,000 once + licence from 5,000 (general trading 15,000) + mandatory premises rent — total confirmed by authority quote", "visaAr": "يُؤكد بعرض الجهة", "visaEn": "Confirmed by authority quote", "source": "https://www.jafza.ae/resource-centre/guides/service/new-company-formation/", "verified": "2026-12-29", "issueAed": null, "renewAed": null, "docs": "jafza"},
  {"id": "dubai-south", "kind": "free-zone", "emirate": "dubai", "ar": "دبي الجنوب", "en": "Dubai South (DSBH)", "govAr": "0:12,500؛ 1:16,350؛ 2:18,200؛ 3:20,050", "govEn": "0 visas 12,500; 1: 16,350; 2: 18,200; 3: 20,050", "visaAr": "حصص تقديم؛ مستثمر 4,000 موظف 3,500", "visaEn": "Visa quotas; investor 4,000, employee 3,500", "source": "https://dubaisouthbh.com/launch-your-company-at-dubai-south-business-hub-free-zone", "verified": "2026-12-29", "issueAed": 12500, "renewAed": null, "docs": "standard"},
  {"id": "dafz", "kind": "free-zone", "emirate": "dubai", "ar": "مطار دبي", "en": "DAFZ/DAFZA", "govAr": "يُؤكد بعرض الجهة", "govEn": "Confirmed by authority quote", "visaAr": "يُؤكد بعرض الجهة", "visaEn": "Confirmed by authority quote", "source": "https://www.dafz.ae/en/start-your-business-in-dubai", "verified": "2026-12-29", "issueAed": null, "renewAed": null, "docs": "standard"},
  {"id": "dso", "kind": "free-zone", "emirate": "dubai", "ar": "واحة السيليكون", "en": "Dubai Silicon Oasis", "govAr": "يُؤكد بعرض الجهة", "govEn": "Confirmed by authority quote", "visaAr": "يُؤكد بعرض الجهة", "visaEn": "Confirmed by authority quote", "source": "https://dso.ae/business-setup-licensing", "verified": "2026-12-29", "issueAed": null, "renewAed": null, "docs": "standard"},
  {"id": "commercity", "kind": "free-zone", "emirate": "dubai", "ar": "كوميرسيتي", "en": "Dubai CommerCity", "govAr": "يُؤكد بعرض الجهة", "govEn": "Confirmed by authority quote", "visaAr": "يُؤكد بعرض الجهة", "visaEn": "Confirmed by authority quote", "source": "https://www.dubaicommercity.ae/faq", "verified": "2026-12-29", "issueAed": null, "renewAed": null, "docs": "standard"},
  {"id": "dic", "kind": "free-zone", "emirate": "dubai", "ar": "مدينة الإنترنت", "en": "Dubai Internet City", "govAr": "تسجيل 3,500 + رخصة 15,000 + إيجار", "govEn": "Registration 3,500 + licence 15,000 + rent — total confirmed by authority quote", "visaAr": "يُؤكد بعرض الجهة", "visaEn": "Confirmed by authority quote", "source": "https://dda.gov.ae/", "verified": "2026-12-29", "issueAed": null, "renewAed": null, "docs": "dda"},
  {"id": "dmc", "kind": "free-zone", "emirate": "dubai", "ar": "مدينة الإعلام", "en": "Dubai Media City", "govAr": "3,500 + 15,000 (إعلان 20,000) + إيجار", "govEn": "3,500 + 15,000 (advertising 20,000) + rent — total confirmed by authority quote", "visaAr": "يُؤكد بعرض الجهة", "visaEn": "Confirmed by authority quote", "source": "https://dda.gov.ae/", "verified": "2026-12-29", "issueAed": null, "renewAed": null, "docs": "dda"},
  {"id": "dkp", "kind": "free-zone", "emirate": "dubai", "ar": "مجمع المعرفة", "en": "Dubai Knowledge Park", "govAr": "3,500 + 15,000 + إيجار", "govEn": "3,500 + 15,000 + rent — total confirmed by authority quote", "visaAr": "يُؤكد بعرض الجهة", "visaEn": "Confirmed by authority quote", "source": "https://dda.gov.ae/", "verified": "2026-12-29", "issueAed": null, "renewAed": null, "docs": "dda"},
  {"id": "diac", "kind": "free-zone", "emirate": "dubai", "ar": "المدينة الأكاديمية", "en": "DIAC", "govAr": "3,500 + 15,000 + إيجار/KHDA", "govEn": "3,500 + 15,000 + rent/KHDA — total confirmed by authority quote", "visaAr": "يُؤكد بعرض الجهة", "visaEn": "Confirmed by authority quote", "source": "https://dda.gov.ae/", "verified": "2026-12-29", "issueAed": null, "renewAed": null, "docs": "dda"},
  {"id": "doc", "kind": "free-zone", "emirate": "dubai", "ar": "مدينة التعهيد", "en": "Dubai Outsource City", "govAr": "3,500 + 15,000 + إيجار", "govEn": "3,500 + 15,000 + rent — total confirmed by authority quote", "visaAr": "يُؤكد بعرض الجهة", "visaEn": "Confirmed by authority quote", "source": "https://dda.gov.ae/", "verified": "2026-12-29", "issueAed": null, "renewAed": null, "docs": "dda"},
  {"id": "dpc", "kind": "free-zone", "emirate": "dubai", "ar": "مدينة الإنتاج", "en": "Dubai Production City", "govAr": "3,500 + 15,000 (نشر 20,000 تصنيع 25,000) + إيجار", "govEn": "3,500 + 15,000 (publishing 20,000, manufacturing 25,000) + rent — total confirmed by authority quote", "visaAr": "يُؤكد بعرض الجهة", "visaEn": "Confirmed by authority quote", "source": "https://dda.gov.ae/", "verified": "2026-12-29", "issueAed": null, "renewAed": null, "docs": "dda"},
  {"id": "dsc", "kind": "free-zone", "emirate": "dubai", "ar": "مدينة الاستوديوهات", "en": "Dubai Studio City", "govAr": "3,500 + 15,000 (بث 25,000 شبكة 40,000) + إيجار", "govEn": "3,500 + 15,000 (broadcast 25,000, network 40,000) + rent — total confirmed by authority quote", "visaAr": "يُؤكد بعرض الجهة", "visaEn": "Confirmed by authority quote", "source": "https://dda.gov.ae/", "verified": "2026-12-29", "issueAed": null, "renewAed": null, "docs": "dda"},
  {"id": "dsp", "kind": "free-zone", "emirate": "dubai", "ar": "مجمع العلوم", "en": "Dubai Science Park", "govAr": "3,500 + 15,000 (تصنيع 25,000) + إيجار", "govEn": "3,500 + 15,000 (manufacturing 25,000) + rent — total confirmed by authority quote", "visaAr": "يُؤكد بعرض الجهة", "visaEn": "Confirmed by authority quote", "source": "https://dda.gov.ae/", "verified": "2026-12-29", "issueAed": null, "renewAed": null, "docs": "dda"},
  {"id": "d3", "kind": "free-zone", "emirate": "dubai", "ar": "حي التصميم", "en": "Dubai Design District d3", "govAr": "3,500 + 15,000 (تصنيع 20,000) + إيجار", "govEn": "3,500 + 15,000 (manufacturing 20,000) + rent — total confirmed by authority quote", "visaAr": "يُؤكد بعرض الجهة", "visaEn": "Confirmed by authority quote", "source": "https://dda.gov.ae/", "verified": "2026-12-29", "issueAed": null, "renewAed": null, "docs": "dda"},
  {"id": "dhcc", "kind": "free-zone", "emirate": "dubai", "ar": "المدينة الطبية", "en": "Dubai Healthcare City", "govAr": "سنة أولى مدعومة 16,550/26,550/36,550؛ قياسي 22,050/39,050/56,050", "govEn": "First year subsidised 16,550/26,550/36,550; standard 22,050/39,050/56,050", "visaAr": "رسوم تأشيرة مستثناة", "visaEn": "Visa fees excluded", "source": "https://www.dhcc.ae/business/partner/license/view/commercial-license-bundle", "verified": "2026-12-29", "issueAed": 16550, "renewAed": 22050, "docs": "standard"},
  {"id": "difc", "kind": "free-zone", "emirate": "dubai", "ar": "المركز المالي", "en": "DIFC", "govAr": "شركة خاصة تأسيس $8,000 + رخصة $12,000/سنة؛ ابتكار $100+$1,500", "govEn": "Private company: incorporation $8,000 + licence $12,000/year; Innovation $100 + $1,500 (shown in AED at the fixed peg)", "visaAr": "يُؤكد بعرض الجهة", "visaEn": "Confirmed by authority quote", "source": "https://www.difc.com/", "verified": "2026-12-29", "issueAed": 73450, "renewAed": 44070, "docs": "standard"},
  {"id": "expo-city", "kind": "free-zone", "emirate": "dubai", "ar": "مدينة إكسبو", "en": "Expo City Dubai", "govAr": "باقات من 12,520؛ Green 10,020/15,020 بلا تأشيرة", "govEn": "Packages from 12,520; Green Licence 10,020/15,020 without visa", "visaAr": "مستقل 9,020 مع تأشيرة", "visaEn": "Freelancer 9,020 with visa", "source": "https://www.expocitydubai.com/en/business-at-expo-city-dubai/business-setup/", "verified": "2026-12-29", "issueAed": 10020, "renewAed": null, "docs": "standard"},
  {"id": "dwtc", "kind": "free-zone", "emirate": "dubai", "ar": "التجاري العالمي", "en": "DWTC Free Zone", "govAr": "أساسي يُؤكد بعرض الجهة؛ إضافية 15,000؛ أصول افتراضية 23,000", "govEn": "Basic package confirmed by authority quote; additional licence 15,000; virtual assets 23,000", "visaAr": "يُؤكد بعرض الجهة", "visaEn": "Confirmed by authority quote", "source": "https://www.dwtc.com/en/free-zone/", "verified": "2026-12-29", "issueAed": null, "renewAed": null, "docs": "standard"},
  {"id": "dubai-humanitarian", "kind": "free-zone", "emirate": "dubai", "ar": "دبي الإنسانية", "en": "Dubai Humanitarian", "govAr": "NGO 11,250/من 18,274؛ تجاري داعم 20,800/من 32,064", "govEn": "NGO 11,250 / from 18,274; supporting commercial 20,800 / from 32,064", "visaAr": "أهلية تأشيرتين رسوم مستثناة", "visaEn": "Eligibility for 2 visas; visa fees excluded", "source": "https://dubaihumanitarian.ae/membership-partnership/", "verified": "2026-12-29", "issueAed": 11250, "renewAed": null, "docs": "standard"},
  {"id": "ifza", "kind": "free-zone", "emirate": "dubai", "ar": "إيفزا", "en": "IFZA", "govAr": "يُؤكد بعرض الجهة", "govEn": "Confirmed by authority quote — licensing authority to be confirmed in writing before sale", "visaAr": "يُؤكد بعرض الجهة", "visaEn": "Confirmed by authority quote", "source": "https://ifza.com/", "verified": "2026-12-29", "issueAed": null, "renewAed": null, "docs": "ifza"},
  {"id": "spc", "kind": "free-zone", "emirate": "sharjah", "ar": "مدينة الشارقة للنشر", "en": "SPC Free Zone", "govAr": "نشر إلكتروني 4,999؛ تجارة إلكترونية 5,750؛ قياسية 6,875", "govEn": "E-publishing 4,999; e-commerce 5,750; standard 6,875", "visaAr": "حصة 1,600؛ رخصة+تأشيرة 13,165/14,290", "visaEn": "Visa quota 1,600; licence + visa 13,165/14,290", "source": "https://www.spcfz.ae/pay-as-you-go/", "verified": "2026-12-29", "issueAed": 4999, "renewAed": 4999, "docs": "standard"},
  {"id": "shams", "kind": "free-zone", "emirate": "sharjah", "ar": "مدينة الشارقة للإعلام", "en": "Shams", "govAr": "من 5,750؛ Trader 6,500", "govEn": "From 5,750; Trader 6,500", "visaAr": "يُؤكد بعرض الجهة", "visaEn": "Confirmed by authority quote", "source": "https://www.shams.ae/", "verified": "2026-12-29", "issueAed": 5750, "renewAed": null, "docs": "standard"},
  {"id": "saif", "kind": "free-zone", "emirate": "sharjah", "ar": "مطار الشارقة", "en": "SAIF Zone", "govAr": "رخصة 7,500؛ فئات 10,000-15,000 (نموذج 2021) + منشأة مؤجرة", "govEn": "Licence 7,500; categories 10,000–15,000 (2021 form) + leased facility — total confirmed by authority quote", "visaAr": "يُؤكد بعرض الجهة", "visaEn": "Confirmed by authority quote", "source": "https://www.saif-zone.com/", "verified": "2026-12-29", "issueAed": null, "renewAed": null, "docs": "saif"},
  {"id": "hamriyah", "kind": "free-zone", "emirate": "sharjah", "ar": "الحمرية", "en": "Hamriyah Free Zone", "govAr": "رخصة 3,500 + خدمة 5,000 + تأسيس 9,000 مرة + تأمين مسترد 5,000", "govEn": "Licence 3,500 + service 5,000 + set-up 9,000 once + refundable deposit 5,000 — total confirmed by authority quote", "visaAr": "غير مشمولة، يُؤكد بعرض الجهة", "visaEn": "Confirmed by authority quote", "source": "https://hfza.ae/infrastructure-facilities/", "verified": "2026-12-29", "issueAed": null, "renewAed": null, "docs": "standard"},
  {"id": "srtip", "kind": "free-zone", "emirate": "sharjah", "ar": "مجمع البحوث والتكنولوجيا", "en": "SRTIP", "govAr": "0:5,500؛ 1:13,990؛ 2:17,795", "govEn": "0 visas 5,500; 1 visa 13,990; 2 visas 17,795", "visaAr": "باقة 1 تشمل هوية وقناة إلكترونية", "visaEn": "1-visa package includes Emirates ID and e-channel", "source": "https://srtip.ae/go-global-from-sharjahs-innovation-hub/", "verified": "2026-12-29", "issueAed": 5500, "renewAed": null, "docs": "standard"},
  {"id": "shcc", "kind": "free-zone", "emirate": "sharjah", "ar": "مدينة الشارقة للرعاية الصحية", "en": "SHCC", "govAr": "يُؤكد بعرض الجهة", "govEn": "Confirmed by authority quote", "visaAr": "يُؤكد بعرض الجهة", "visaEn": "Confirmed by authority quote", "source": "https://shcc.shj.ae/setup-business", "verified": "2026-12-29", "issueAed": null, "renewAed": null, "docs": "standard"},
  {"id": "afz", "kind": "free-zone", "emirate": "ajman", "ar": "منطقة عجمان الحرة", "en": "Ajman Free Zone AFZ", "govAr": "Kick Starter 4,444 عرض (قائمة 5,555)؛ Starter 10,505؛ Freedom 12,121؛ قائمة 1-10 تأشيرات 13,131-63,898", "govEn": "Kick Starter 4,444 offer (list 5,555); Starter 10,505; Freedom 12,121; list 1–10 visas 13,131–63,898", "visaAr": "Starter/Freedom تشمل تأشيرة وهوية وطبي", "visaEn": "Starter/Freedom include visa, ID and medical", "source": "https://afz.gov.ae/license-packages", "verified": "2026-12-29", "issueAed": 4444, "renewAed": null, "docs": "afz"},
  {"id": "amc", "kind": "free-zone", "emirate": "ajman", "ar": "مدينة عجمان الإعلامية الحرة", "en": "Ajman Media City AMC", "govAr": "0:4,999 تجديد 4,999؛ 1:12,999 تجديد 8,999؛ 2:17,999 تجديد 10,999؛ 3:22,999 تجديد 14,999", "govEn": "0 visas 4,999 (renewal 4,999); 1: 12,999 (8,999); 2: 17,999 (10,999); 3: 22,999 (14,999)", "visaAr": "مشمولة بعدد الباقة", "visaEn": "Visas included per package", "source": "https://www.amc.gov.ae/packages", "verified": "2026-12-29", "issueAed": 4999, "renewAed": 4999, "docs": "standard"},
];
export const variantById=(id:string|undefined)=>COMPANY_VARIANTS.find(v=>v.id===id);
export const variantIndex=(id:string)=>COMPANY_VARIANTS.findIndex(v=>v.id===id);
/** Owner 29 Dec 2026: only zones with a known published authority fee are offered; unknown-fee zones are removed from the picker (data rows stay for pricing-case indices of existing requests). */
export const zonesFor=(emirate:Emirate,renewal=false)=>COMPANY_VARIANTS.filter(v=>v.kind==='free-zone'&&v.emirate===emirate&&(renewal?v.renewAed!==null:v.issueAed!==null));
/** The three transactions that ask mainland-or-free-zone, then emirate, then zone. */
export const isCompanySetup=(serviceId:string,actionId:string)=>
  (serviceId==='company-formation'&&(actionId==='form-company'||actionId==='issue-licence'))||
  (serviceId==='trade-licenses'&&actionId==='renew-licence');
export const setupIsRenewal=(actionId:string)=>actionId==='renew-licence';

const doc=(id:string,ar:string,en:string,optional=false):DocumentRequirement=>({id,ar,en,optional});
/**
 * Documents asked in step 2 for the chosen variant, on top of the transaction's own documents.
 * Standard set where no official list is published (passport, photo, proof of address, residence/ID if resident,
 * business plan where needed) — the wizard tells the customer these are confirmed with the authority.
 * Zone-specific sets where known: JAFZA form + EHS + business plan; the nine DDA districts form + passports +
 * founding resolution; AFZ NOC + industrial feasibility study; SAIF form + business summary + passport;
 * IFZA form + colour passport copy + photo.
 */
export function documentsForVariant(v:CompanyVariant,actionId:string):DocumentRequirement[]{
  if(setupIsRenewal(actionId))
    return v.kind==='free-zone'?[doc('establishment-card','بطاقة المنشأة إن وجدت','Establishment Card, if any',true)]:[];
  if(v.kind==='mainland')return [];
  const standard=[doc('partners','جوازات الشركاء','Partners’ Passport Copies'),
    doc('photo','صورة شخصية','Personal Photo'),
    doc('address-proof','إثبات عنوان الشركاء إن طُلب','Partners’ Proof of Address, if requested',true),
    doc('id','الإقامة والهوية الإماراتية إن كان الشريك مقيماً','Residence Visa and Emirates ID, if a partner is resident',true),
    doc('business-plan','خطة عمل عند الحاجة','Business Plan, where needed',true)];
  switch(v.docs){
    case 'jafza':return [doc('application-form','نموذج طلب التأسيس','Company Formation Application Form'),
      doc('ehs-approval','موافقة البيئة والصحة والسلامة (EHS) عند انطباقها','EHS Approval, where applicable',true),
      doc('business-plan','خطة عمل','Business Plan'),...standard.filter(d=>d.id!=='business-plan')];
    case 'dda':return [doc('application-form','نموذج طلب التأسيس','Company Formation Application Form'),
      doc('partners','جوازات الشركاء','Partners’ Passport Copies'),
      doc('founding-resolution','قرار تأسيس الشركة','Company Founding Resolution'),
      doc('photo','صورة شخصية','Personal Photo'),
      doc('id','الإقامة والهوية الإماراتية إن كان الشريك مقيماً','Residence Visa and Emirates ID, if a partner is resident',true)];
    case 'afz':return [...standard,
      doc('noc','رسالة عدم ممانعة عند الحاجة','No-Objection Letter (NOC), where needed',true),
      doc('feasibility-study','دراسة جدوى للنشاط الصناعي عند انطباقه','Feasibility Study for Industrial Activity, where applicable',true)];
    case 'saif':return [doc('application-form','نموذج طلب التأسيس','Company Formation Application Form'),
      doc('business-summary','ملخص النشاط التجاري','Business Activity Summary'),...standard];
    case 'ifza':return [doc('application-form','نموذج طلب التأسيس','Company Formation Application Form'),
      doc('partners','جوازات الشركاء (نسخة ملونة)','Partners’ Passport Copies (colour)'),
      doc('photo','صورة شخصية','Personal Photo'),
      doc('id','الإقامة والهوية الإماراتية إن كان الشريك مقيماً','Residence Visa and Emirates ID, if a partner is resident',true)];
    default:return standard;
  }
}
