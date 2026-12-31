// The Company's own fee (AED) per service and transaction, paid in advance when the request is submitted.
// Source: the owner's price file "TRUTHFUL1 Pricing and Commissions" (items marked approved there), 7 Dec 2026,
// as updated by the owner's decision and price list of 24 Dec 2026 (33% / AED 150 minimum; AED 1,000 fixed cases below).
// Prices of the owner's Google Business profile added on 1 Jan 2027 (his decision; attestation stays 1,350).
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
  'company-formation:form-company':5000, // تأسيس شركة: بر رئيسي أو منطقة حرة، كل الإمارات (29 Dec 2026)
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
  'labor-employment:issue-permit':1000, // إصدار تصريح عمل (ثابتة، 24 Dec 2026)
  'labor-employment:renew-permit':1000, // تجديد تصريح العمل (ثابتة، 24 Dec 2026)
  'labor-employment:transfer-worker':1000, // نقل العامل (ثابتة، 24 Dec 2026)
  'work-permits:issue-permit':1000, // إصدار تصريح عمل (ثابتة، 24 Dec 2026)
  'work-permits:renew-permit':1000, // تجديد تصريح العمل (ثابتة، 24 Dec 2026)
  // Google Business prices (owner, 1 Jan 2027): fixed in every case, they replace the 33% rule
  'immigration-visas:renew-residency':1000,
  'residency-individuals:renew-residency':1000,
  'family-sponsorship:renew-family':1000,
  'immigration-visas:cancel-residency':1000,
  'family-sponsorship:cancel-family':1000,
  'family-sponsorship:issue-family':1000,
  'immigration-visas:amend-status':1000,
  'residency-individuals:amend-status':1000,
  'residency-individuals:issue-golden-visa':2500,
  'family-sponsorship:issue-golden-family':2500,
  'residency-individuals:issue-visit-visa':500,
  'residency-individuals:issue-medical':500,
  'labor-employment:register-wps':1000,
  'wage-protection:register-wps':1000,
};
/**
 * Quote-only transactions (owner, 24 Dec 2026): never invoiced automatically at submission.
 * Debt collection: from AED 10,000 upfront (the team confirms the actual upfront amount for the claim)
 * plus 15% of the awarded amount only. The team prices it by a manual quotation the customer approves.
 */
export const QUOTE_ONLY_PRICES:Record<string,{fromAed:number;awardedRate:number}>={
  'courts-legal-companies:collect-claims':{fromAed:10000,awardedRate:0.15},
};
export const quoteOnlyFor=(serviceId:string,actionId:string)=>QUOTE_ONLY_PRICES[serviceId+':'+actionId];
/** Fixed fee in AED for this service and transaction, or undefined when the team prices it. */
export const priceFor=(serviceId:string,actionId:string):number|undefined=>SERVICE_PRICES[serviceId+':'+actionId];
/** The dirham is pegged to the US dollar at 3.6725; shown for information only (payment is in AED). */
/** Where a transaction has no fixed fee, our estimated fee is this share of the outside fees, never below FEE_MIN_AED.
 *  Owner's decision, 24 Dec 2026: 33% of the government fees, with an AED 150 minimum. The team still confirms the quote. */
export const FEE_RATE:number|null=0.33;
export const FEE_MIN_AED=150;
export const rateFee=(govAed:number):number|undefined=>FEE_RATE===null?undefined:Math.max(FEE_MIN_AED,Math.round(govAed*FEE_RATE));
export const AED_PER_USD=3.6725;
/** "≈ $272.29" for an amount in fils: information only, the customer pays in AED. */

import {govFeesFor} from './govFees';
/**
 * Our fee (AED) for one price case of a transaction — the single rule both apps and the server use
 * (owner, 11 Dec 2026, rate updated 24 Dec 2026):
 * quote-only transactions (debt collection) have no automatic fee; an all-in lump (Ejari) adds nothing on top;
 * a fixed fee the owner set (e.g. AED 1,000 for new residency, entry visa, work permit issue/renewal, worker
 * transfer) wins over the percentage; a fee set for the case (translation) wins next; otherwise 33% of the
 * government fee of that case, AED 150 minimum.
 */
export const feeForCase=(serviceId:string,actionId:string,i:number):number|undefined=>{
  if(quoteOnlyFor(serviceId,actionId))return undefined;
  const g=govFeesFor(serviceId,actionId);
  if(g&&!g.totals[i])return undefined;
  if(g?.lump)return 0;
  // A fixed fee wins even when the authority total is unpublished (aed null, e.g. a free zone confirmed by
  // the authority's quote): billing our AED 5,000/2,500 must not fall away with the missing government figure.
  const fixed=priceFor(serviceId,actionId);
  if(fixed!==undefined)return fixed;
  if(!g)return undefined;
  const t=g.totals[i];if(!t||t.aed===null)return g.fees?.[i];
  return g.fees?.[i]??rateFee(t.aed);
};
