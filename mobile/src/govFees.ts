// Government fees published by MOHRE (mohre.gov.ae services directory, retrieved 7 Dec 2026). Information only:
// the customer pays them to the Ministry, never to us, and they are separate from our fee. MOHRE notes that the
// amounts exclude tax and collection charges. Re-check the source pages before relying on a figure.
type Line={ar:string;en:string;aed:string};
export type GovFees={source:string;lines:Line[]};
const SRC='https://mohre.gov.ae/en/services/services-directory';
const permit:GovFees={source:SRC,lines:[
  {ar:'طلب تصريح العمل (رسم اتحادي)',en:'Work permit application (federal fee)',aed:'50'},
  {ar:'تصريح العمل لسنتين: الفئة 1 / 2 / 3',en:'Two-year work permit: category 1 / 2 / 3',aed:'250 / 1,200 / 3,450'},
  {ar:'عمولة مراكز الخدمة (حد أقصى لكل خدمة)',en:'Service-centre commission (maximum per service)',aed:'72'},
]};
const establishment:GovFees={source:SRC,lines:[
  {ar:'رسم تقييم',en:"Ta'qeem fee",aed:'406'},
  {ar:'عمولة مراكز الخدمة (حد أقصى)',en:'Service-centre commission (maximum)',aed:'72'},
]};
const cancel:GovFees={source:SRC,lines:[
  {ar:'عمولة مراكز الخدمة (حد أقصى)، وأي غرامات تأخير إن وجدت',en:'Service-centre commission (maximum), plus any late fines',aed:'72'},
]};
const BY:Record<string,GovFees>={
  'labor-employment:issue-permit':permit,'labor-employment:transfer-worker':permit,'work-permits:issue-permit':permit,
  'labor-employment:cancel-permit':cancel,'work-permits:cancel-permit':cancel,
  'mohre-company-registration:register-company':establishment,'mohre-company-registration:amend-company':establishment,
  'labor-employment:manage-establishment':establishment,
};
/** MOHRE's published fees for this transaction, or undefined when none are published for it. */
export const govFeesFor=(serviceId:string,actionId:string):GovFees|undefined=>BY[serviceId+':'+actionId];
