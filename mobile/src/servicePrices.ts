// The Company's own fee (AED) per service and transaction, paid in advance when the request is submitted.
// Source: the owner's price file "TRUTHFUL1 Pricing and Commissions" (items marked approved there), 7 Dec 2026.
// Only exact matches are listed; every other transaction is priced by the team before any work starts.
// Government fees are separate: the customer pays them to the authority through the link the team sends.
// After editing, run `node --import ./scripts/ts-resolve.mjs scripts/export-slots.mts` (the server reads the exported copy).
export const SERVICE_PRICES:Record<string,number>={
  'immigration-visas:issue-residency':1000, // إصدار تأشيرة / إقامة جديدة
  'immigration-visas:issue-entry-visa':1000, // إصدار تأشيرة / إقامة جديدة
  'moa-amendments:amend-company':1000, // DED: تعديل شركاء أو بيانات
  'moa-amendments:amend-partners':1000, // DED: تعديل شركاء أو بيانات
  'moa-amendments:amend-activity':1000, // DED: إضافة نشاط
  'rta-companies:register-vehicle':1500, // RTA: معاملة أو تصريح جديد
  'rta-companies:renew-vehicle':1500, // RTA: تجديد تصريح أو معاملة
  'rta-companies:manage-fleet':2500, // RTA: خدمات مركبات أو شركات
  'courts-legal-companies:collect-claims':10000, // تحصيل الديون: فتح ملف تحصيل جديد + 15%
  'company-formation:issue-licence':5000, // إصدار رخصة جديدة (المناطق الحرة / SEDD)
  'trade-licenses:renew-licence':2500, // تجديد رخصة (المناطق الحرة / SEDD)
  'trade-licenses:amend-licence':1500, // DED: تعديل رخصة
  'trade-licenses:amend-trade-name':1000, // SEDD: تغيير اسم تجاري
  'trade-licenses:amend-activity':1000, // DED: إضافة نشاط
  'trade-licenses:add-partner':1000, // DED: تعديل شركاء أو بيانات
  'trade-licenses:remove-partner':1000, // DED: تعديل شركاء أو بيانات
  'trade-licenses:cancel-licence':2500, // DED: إلغاء رخصة
  'customs:review-declaration':500, // متابعة معاملة جمركية
  'residency-individuals:issue-residency':1000, // إصدار تأشيرة / إقامة جديدة
  'attestation-individuals:attest-document':1350, // تصديق مستند جديد
  'rta-individuals:renew-vehicle':1500, // RTA: تجديد تصريح أو معاملة
  'license-renewal:renew-licence':2500, // تجديد رخصة (المناطق الحرة / SEDD)
  'license-amendments:amend-details':1500, // DED: تعديل رخصة
  'license-amendments:amend-activity':1000, // DED: إضافة نشاط
  'license-amendments:amend-owners':1000, // DED: تعديل شركاء أو بيانات
};
/** Fixed fee in AED for this service and transaction, or undefined when the team prices it. */
export const priceFor=(serviceId:string,actionId:string):number|undefined=>SERVICE_PRICES[serviceId+':'+actionId];
/** The dirham is pegged to the US dollar at 3.6725; shown for information only (payment is in AED). */
/** Where a transaction has no fixed fee, our estimated fee is this share of the outside fees, never below FEE_MIN_AED.
 *  Owner's decision, 7 Dec 2026: 30%; under AED 500 of outside fees our fee is AED 150 (30% of 500 = 150, so this is the same as a 150 minimum). The team still confirms the quote. */
export const FEE_RATE:number|null=0.3;
export const FEE_MIN_AED=150;
export const rateFee=(govAed:number):number|undefined=>FEE_RATE===null?undefined:Math.max(FEE_MIN_AED,Math.round(govAed*FEE_RATE));
export const AED_PER_USD=3.6725;
/** "≈ $272.29" for an amount in fils: information only, the customer pays in AED. */

import {govFeesFor} from './govFees';
/**
 * Our fee (AED) for one price case of a transaction — the single rule both apps and the server use (owner, 11 Dec 2026):
 * 30% of the government fee of that case (AED 150 minimum); a fee the owner set for the case (translation) wins;
 * an all-in lump (Ejari) adds nothing on top; with no government price, the fixed price from the owner's file applies.
 */
export const feeForCase=(serviceId:string,actionId:string,i:number):number|undefined=>{
  const g=govFeesFor(serviceId,actionId);
  if(!g)return priceFor(serviceId,actionId);
  const t=g.totals[i];if(!t)return undefined;
  return g.lump?0:g.fees?.[i]??rateFee(t.aed);
};
