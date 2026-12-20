# رحلة الإيميلات للتطبيق

## ما يُرسَل ومتى (من الـAPI، تلقائيًا)
| الرسالة | الحدث | الشرط |
|---|---|---|
| ترحيب + تأكيد البريد | حفظ البريد في الحساب | (موجودة سابقًا) |
| استلمنا طلبك | العميل يرسل الطلب (`submitted`) | بريد مؤكَّد، مرة واحدة لكل طلب |
| مستندات مطلوبة | الموظف يطلب نواقص (`needs_documents`) | بريد مؤكَّد، ويُلغى إن أُجيب قبل الإرسال |
| فاتورة | العميل يقبل عرض السعر | (موجودة سابقًا) |
كل رسالة تخرج بلغة التطبيق (ar/en/ru/zh/fr/ur). نص «استلمنا» يوضح أن الطلب وصل للشركة ولم يُقدَّم للجهة بعد.

## للتفعيل (بموافقة المالك، لا شيء يُرسَل قبلها)
1. تطبيق migration `0023_journey_emails.sql` (يعيد بناء `email_outbox` ويضيف `users.email_lang`).
2. قوالب Brevo الجديدة: `emails/<lang>/app-welcome|app-request-received|app-documents-needed|app-invoice.html` (24 ملفًا). أنشئها كقوالب Transactional جديدة (لا تلمس 49/50/51 ولا القوالب القديمة).
3. صورة الفوتر `website/email/footer-banner.jpg` تعمل بعد رفع الموقع (website zip).
4. سرّ الـWorker `EMAIL_TEMPLATES`:
   `{"welcome":{"ar":N,...},"request_received":{...},"documents_needed":{...},"invoice":{...}}` (رقم القالب لكل لغة). بدونه يُستعمل HTML مدمج عربي/إنجليزي.
5. متغيرات: `EMAIL_MODE=brevo`, `EMAIL_FROM`, `APP_URL` (رابط تطبيق الويب).
Params: welcome `confirm_url` · request_received `request_ref, request_title_ar/en, app_url` · documents_needed `+ documents` (أسطر) · invoice كما كان.
