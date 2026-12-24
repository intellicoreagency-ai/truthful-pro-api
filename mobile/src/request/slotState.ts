import type { Lang } from '../i18n';

/** Verdict shown INSIDE the document slot itself, so the customer sees it where they tapped —
 *  not only in a message at the top of the screen. */
export type SlotState = 'accepted' | 'rejected' | 'review';

export const SLOT_STATE_LABEL: Record<SlotState, Record<Lang, string>> = {
  accepted: { ar: '✓ مقبول', en: '✓ Accepted', ru: '✓ Принято', zh: '✓ 已接受', fr: '✓ Accepté', ur: '✓ قبول شدہ' },
  rejected: { ar: '✗ مرفوض', en: '✗ Rejected', ru: '✗ Отклонено', zh: '✗ 已拒绝', fr: '✗ Refusé', ur: '✗ مسترد' },
  review: { ar: '! قيد المراجعة', en: '! In review', ru: '! На проверке', zh: '! 审核中', fr: '! En vérification', ur: '! جائزے میں' },
};
