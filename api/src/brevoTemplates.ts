// Brevo journey templates created 2026-12-25: 20 steps x 6 languages, IDs 190-309, all INACTIVE in Brevo.
// The server must not use them until the owner activates them in Brevo and sets BREVO_JOURNEY_ENABLED=true.
// Until then every email falls back to the built-in HTML, so merging this map sends nothing new by itself.
export const BREVO_LANGS = ['ar', 'en', 'ur', 'fr', 'ru', 'zh'] as const
export type BrevoLang = (typeof BREVO_LANGS)[number]
export type MailKind = 'welcome' | 'confirm_reminder' | 'confirmed' | 'code' | 'email_change_alert' | 'request_received' | 'documents_needed' | 'documents_received' | 'quote_sent' | 'government_fees' | 'invoice' | 'payment_reminder' | 'receipt_rejected' | 'payment_received' | 'under_review' | 'submitted' | 'status_update' | 'completed' | 'review_request' | 'renewal_reminder'
export const BREVO_KINDS: MailKind[] = ['welcome', 'confirm_reminder', 'confirmed', 'code', 'email_change_alert', 'request_received', 'documents_needed', 'documents_received', 'quote_sent', 'government_fees', 'invoice', 'payment_reminder', 'receipt_rejected', 'payment_received', 'under_review', 'submitted', 'status_update', 'completed', 'review_request', 'renewal_reminder']
export const BREVO_TEMPLATES: Record<MailKind, Record<BrevoLang, number>> = {
  welcome: { ar: 190, en: 191, ur: 192, fr: 193, ru: 194, zh: 195 },
  confirm_reminder: { ar: 196, en: 197, ur: 198, fr: 199, ru: 200, zh: 201 },
  confirmed: { ar: 202, en: 203, ur: 204, fr: 205, ru: 206, zh: 207 },
  code: { ar: 208, en: 209, ur: 210, fr: 211, ru: 212, zh: 213 },
  email_change_alert: { ar: 214, en: 215, ur: 216, fr: 217, ru: 218, zh: 219 },
  request_received: { ar: 220, en: 221, ur: 222, fr: 223, ru: 224, zh: 225 },
  documents_needed: { ar: 226, en: 227, ur: 228, fr: 229, ru: 230, zh: 231 },
  documents_received: { ar: 232, en: 233, ur: 234, fr: 235, ru: 236, zh: 237 },
  quote_sent: { ar: 238, en: 239, ur: 240, fr: 241, ru: 242, zh: 243 },
  government_fees: { ar: 244, en: 245, ur: 246, fr: 247, ru: 248, zh: 249 },
  invoice: { ar: 250, en: 251, ur: 252, fr: 253, ru: 254, zh: 255 },
  payment_reminder: { ar: 256, en: 257, ur: 258, fr: 259, ru: 260, zh: 261 },
  receipt_rejected: { ar: 262, en: 263, ur: 264, fr: 265, ru: 266, zh: 267 },
  payment_received: { ar: 268, en: 269, ur: 270, fr: 271, ru: 272, zh: 273 },
  under_review: { ar: 274, en: 275, ur: 276, fr: 277, ru: 278, zh: 279 },
  submitted: { ar: 280, en: 281, ur: 282, fr: 283, ru: 284, zh: 285 },
  status_update: { ar: 286, en: 287, ur: 288, fr: 289, ru: 290, zh: 291 },
  completed: { ar: 292, en: 293, ur: 294, fr: 295, ru: 296, zh: 297 },
  review_request: { ar: 298, en: 299, ur: 300, fr: 301, ru: 302, zh: 303 },
  renewal_reminder: { ar: 304, en: 305, ur: 306, fr: 307, ru: 308, zh: 309 },
}
export const BREVO_SUBJECTS: Record<MailKind, Record<BrevoLang, string>> = {
  welcome: { ar: "مرحباً بك في تروثفل", en: "Welcome to Truthful", ur: "ٹروتھفل میں خوش آمدید", fr: "Bienvenue chez Truthful", ru: "Добро пожаловать в Truthful", zh: "欢迎加入 Truthful" },
  confirm_reminder: { ar: "أكّد بريدك الإلكتروني", en: "Confirm your email", ur: "اپنی ای میل کی تصدیق کریں", fr: "Confirmez votre e-mail", ru: "Подтвердите вашу почту", zh: "确认您的邮箱" },
  confirmed: { ar: "تم تأكيد حسابك", en: "Your account is confirmed", ur: "آپ کا اکاؤنٹ تصدیق شدہ ہے", fr: "Votre compte est confirmé", ru: "Ваш аккаунт подтверждён", zh: "您的账户已确认" },
  code: { ar: "رمز التحقق", en: "Verification code", ur: "تصدیقی کوڈ", fr: "Code de vérification", ru: "Код подтверждения", zh: "验证码" },
  email_change_alert: { ar: "تنبيه تغيير البريد", en: "Email change alert", ur: "ای میل تبدیلی کی اطلاع", fr: "Alerte de changement d'e-mail", ru: "Изменение почты", zh: "邮箱变更提醒" },
  request_received: { ar: "تم استلام طلبك", en: "We received your request", ur: "آپ کی درخواست موصول ہو گئی", fr: "Votre demande est reçue", ru: "Ваша заявка получена", zh: "已收到您的申请" },
  documents_needed: { ar: "مستندات مطلوبة", en: "Documents needed", ur: "دستاویزات درکار ہیں", fr: "Documents requis", ru: "Нужны документы", zh: "需要补充文件" },
  documents_received: { ar: "تم استلام مستنداتك", en: "Documents received", ur: "دستاویزات موصول ہو گئیں", fr: "Documents reçus", ru: "Документы получены", zh: "已收到您的文件" },
  quote_sent: { ar: "عرض السعر الخاص بك", en: "Your quotation", ur: "آپ کی قیمت", fr: "Votre devis", ru: "Ваше предложение", zh: "您的报价" },
  government_fees: { ar: "رابط دفع الرسوم الحكومية", en: "Government fees payment", ur: "حکومتی فیس کی ادائیگی", fr: "Paiement des frais officiels", ru: "Оплата госпошлин", zh: "政府费用付款" },
  invoice: { ar: "فاتورتك جاهزة", en: "Your invoice is ready", ur: "آپ کا انوائس تیار ہے", fr: "Votre facture est prête", ru: "Ваш счёт готов", zh: "您的发票已就绪" },
  payment_reminder: { ar: "تذكير بالدفع", en: "Payment reminder", ur: "ادائیگی کی یاد دہانی", fr: "Rappel de paiement", ru: "Напоминание об оплате", zh: "付款提醒" },
  receipt_rejected: { ar: "إيصال الدفع غير مقبول", en: "Receipt not accepted", ur: "رسید قبول نہیں ہوئی", fr: "Reçu non accepté", ru: "Квитанция не принята", zh: "付款凭证未通过" },
  payment_received: { ar: "استلمنا دفعتك", en: "Payment received", ur: "ادائیگی موصول ہو گئی", fr: "Paiement reçu", ru: "Оплата получена", zh: "已收到您的付款" },
  under_review: { ar: "طلبك قيد المراجعة", en: "Your request is under review", ur: "آپ کی درخواست زیر جائزہ ہے", fr: "Votre demande est en examen", ru: "Ваша заявка на рассмотрении", zh: "您的申请审核中" },
  submitted: { ar: "قدّمنا معاملتك", en: "We submitted your application", ur: "ہم نے آپ کی درخواست جمع کر دی", fr: "Votre dossier est déposé", ru: "Мы подали вашу заявку", zh: "已提交您的申请" },
  status_update: { ar: "تحديث حالة طلبك", en: "Request status update", ur: "درخواست کی صورتحال", fr: "Mise à jour de votre demande", ru: "Обновление статуса заявки", zh: "申请状态更新" },
  completed: { ar: "اكتملت معاملتك", en: "Your transaction is complete", ur: "آپ کا معاملہ مکمل ہو گیا", fr: "Votre démarche est terminée", ru: "Ваша операция завершена", zh: "您的业务已完成" },
  review_request: { ar: "رأيك يهمّنا", en: "Your opinion matters", ur: "آپ کی رائے اہم ہے", fr: "Votre avis compte", ru: "Ваше мнение важно", zh: "您的意见很重要" },
  renewal_reminder: { ar: "تذكير بتجديد مستندك", en: "Document renewal reminder", ur: "دستاویز کی تجدید کی یاد دہانی", fr: "Rappel de renouvellement", ru: "Напоминание о продлении", zh: "文件续期提醒" },
}
/** Time-based waits (ms) and their exits, checked again at send time in mail.ts. */
export const BREVO_WAITS = {
  confirm_reminder: { waitMs: 24 * 3600000, exit: 'email confirmed, pending address changed, or account deleted' },
  payment_reminder: { waitMs: 3 * 86400000, exit: 'invoice paid, voided, or account deleted' },
  review_request: { waitMs: 2 * 86400000, exit: 'request no longer completed, or account deleted' },
  renewal_reminder: { waitMs: 0, exit: 'renewal already started, expiry changed, or account deleted; scheduled 30 and 7 days before expiry, max 2' },
} as const
export const brevoJourneyEnabled = (env: { BREVO_JOURNEY_ENABLED?: string }): boolean => env.BREVO_JOURNEY_ENABLED === 'true'
export function brevoTemplateId(kind: MailKind, lang?: string): number {
  // The S1-04 code templates still contain a hard-coded dummy code and no {{params.code}} placeholder.
  // Never send them: the code email stays on built-in HTML until those 6 templates are fixed in Brevo.
  if (kind === 'code') return NaN
  const l = (BREVO_LANGS as readonly string[]).includes(lang ?? '') ? (lang as BrevoLang) : 'en'
  return BREVO_TEMPLATES[kind][l]
}
