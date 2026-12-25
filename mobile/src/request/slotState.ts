import type { Lang } from '../i18n';

/** Verdict shown INSIDE the document slot itself, immediately when the file is placed there —
 *  green when correct, red with "upload the correct file" when wrong — so the customer fixes
 *  that slot at once instead of discovering the error after filling everything. */
export type SlotState = 'compressing' | 'checking' | 'accepted' | 'rejected' | 'review';

export const SLOT_STATE_LABEL: Record<SlotState, Record<Lang, string>> = {
  compressing: { ar: '… جارٍ ضغط الملف تلقائيًا', en: '… Compressing file automatically', ru: '… Автоматическое сжатие файла', zh: '… 正在自动压缩文件', fr: '… Compression automatique du fichier', ur: '… فائل خودکار طور پر کمپریس ہو رہی ہے' },
  checking: { ar: '… جارٍ فحص الملف', en: '… Checking file', ru: '… Проверка файла', zh: '… 正在检查文件', fr: '… Vérification du fichier', ur: '… فائل جانچی جا رہی ہے' },
  accepted: { ar: '✓ مقبول', en: '✓ Accepted', ru: '✓ Принято', zh: '✓ 已接受', fr: '✓ Accepté', ur: '✓ قبول شدہ' },
  rejected: { ar: '✗ ملف غير صحيح — ارفع الملف الصحيح', en: '✗ Wrong file — upload the correct one', ru: '✗ Неверный файл — загрузите правильный', zh: '✗ 文件不正确 — 请上传正确文件', fr: '✗ Mauvais fichier — téléversez le bon', ur: '✗ غلط فائل — درست فائل اپ لوڈ کریں' },
  review: { ar: '! قيد المراجعة', en: '! In review', ru: '! На проверке', zh: '! 审核中', fr: '! En vérification', ur: '! جائزے میں' },
};
