# ربط واتساب بالتحقق (مع بقاء الرقم على تطبيق الأعمال)

> **تصحيح (21 ديسمبر 2026، بعد مراجعة وثائق Meta الحالية):** Coexistence لا يُفعَّل من لوحة التطبيق ولا من
> «Add phone number». الوثائق الرسمية تشترط **Embedded Signup** وأن تكون الجهة **Solution Partner أو Tech Provider**
> (أو عبر مزود BSP). لذلك الخطوة ٢ أدناه **غير متاحة مباشرة** لشركة عادية. البديل الموصى به: رقم مخصص للتحقق الآلي
> على Cloud API، وبقاء 005 على تطبيق الأعمال لخدمة العملاء. التفاصيل في ردّ المحادثة بتاريخ 21/12.

الهدف: أن يستقبل الـAPI رسالة التحقق التي يرسلها العميل إلى رقم الشركة `+971 58 514 4005`،
ويبقى الرقم يعمل على تطبيق WhatsApp Business في جوالك (ميزة **Coexistence**).

> تنبيه: أسماء الأزرار في Meta تتغيّر. إن اختلف شيء فاتبع الاسم الأقرب، ولا تضغط أي خيار
> يذكر «حذف الرقم من التطبيق» أو «تسجيل الرقم لـ Cloud API» أو «Migrate».
> الأسرار (App Secret، التوكنات) تُنسخ مباشرة إلى Cloudflare، ولا تُرسل في أي محادثة.

## قبل البدء
- [ ] تطبيق WhatsApp Business على جوالك محدَّث لآخر إصدار، والرقم يعمل عليه.
- [ ] حساب Facebook يملك أو يدير **Meta Business Portfolio** للشركة (يُفضَّل موثَّقًا).
- [ ] الجوال بيدك (ستوافق من التطبيق أو تمسح رمزًا).

## ١) إنشاء تطبيق Meta
1. افتح `developers.facebook.com` ← **My Apps** ← **Create App**.
2. نوع التطبيق: **Business**. الاسم مثلًا «Truthful Pro». اربطه بمحفظة الشركة.
3. من لوحة التطبيق أضف المنتج **WhatsApp** (Set up).

## ٢) ربط رقمك مع بقائه على تطبيق الأعمال (Coexistence)
1. داخل **WhatsApp** ابحث عن **Embedded Signup** أو **Connect your WhatsApp Business app**
   (خيار «لدي تطبيق WhatsApp Business بالفعل»).
2. اختر **Connect existing WhatsApp Business app number** (وليس إضافة رقم جديد).
3. أدخل `+971 58 514 4005`، وسيظهر لك رمز QR أو طلب موافقة داخل تطبيق الأعمال على جوالك.
4. وافق من الجوال. يجب أن يبقى الرقم يعمل في التطبيق بعد الانتهاء.
5. إن ظهر خطأ (مثل `#1690130`): تأكد أن التطبيق والحساب ليسا في محفظة تجارية متعارضة،
   وأرسل لي لقطة الشاشة.

## ٣) نسخ القيم المطلوبة
| القيمة | أين تجدها | أين تضعها |
|---|---|---|
| **App Secret** | التطبيق ← App settings ← Basic ← App secret (Show) | Cloudflare Secret: `WA_APP_SECRET` |
| **Verify token** | نص عشوائي طويل تخترعه أنت (٣٢ حرفًا فأكثر) | Cloudflare Secret: `WA_VERIFY_TOKEN` وفي Meta (الخطوة ٤) |
| **Phone number ID** | WhatsApp ← API Setup (تحت رقمك) | كوديكس يضعه في `wrangler.toml` (غير سري) |
| **Access token** (اختياري) | Business settings ← System users ← توكن دائم، صلاحية `whatsapp_business_messaging` | Cloudflare Secret: `WA_TOKEN` |

## ٤) تسجيل الـWebhook في Meta
1. WhatsApp ← **Configuration** ← Webhook ← Edit.
2. **Callback URL:** `https://truthful-pro-api-v2.mrkmallah.workers.dev/webhooks/whatsapp`
3. **Verify token:** نفس نص `WA_VERIFY_TOKEN`.
4. اضغط **Verify and save**. (يفشل إن لم تضع `WA_VERIFY_TOKEN` في Cloudflare قبلها، فنفّذ الخطوة ٥ أولًا.)
5. تحت **Webhook fields** اشترك في **messages**.

## ٥) وضع الأسرار في Cloudflare
1. `dash.cloudflare.com` ← Workers & Pages ← **truthful-pro-api-v2** ← Settings ← **Variables and Secrets**.
2. Add ← النوع **Secret**: `WA_APP_SECRET` ثم `WA_VERIFY_TOKEN` (ثم `WA_TOKEN` إن أردت).
3. احفظ. ثم اطلب من كوديكس إعادة نشر Worker الإنتاج (لا يلزم تغيير كود) وإضافة `WA_PHONE_NUMBER_ID`.
   ملاحظة: إن حذف النشر القادم الأسرار فتأكد أنها مضافة كـ **Secrets** في الـWorker نفسه لا في ملف.

## ٦) الاختبار (برقم آخر غير رقم الشركة)
1. افتح `https://app.truthfulclearance.com` من **جوال برقم مختلف** (ليس +971 58 514 4005).
2. سجّل، وفي خطوة الجوال اكتب رقم ذلك الجوال، واضغط تأكيد عبر واتساب.
3. أرسل الرسالة الجاهزة التي تفتح في واتساب.
4. المتوقع: يكتمل التأكيد خلال ثوانٍ ويكمل التطبيق. (رسالة «تم التحقق» تحتاج `WA_TOKEN`.)
5. إن لم يكتمل: اطلب من كوديكس فحص سجلات الـWorker لمسار `/webhooks/whatsapp`.

## ما لا يجوز
- اختبار التحقق من رقم الشركة نفسه (الرسالة إلى النفس لا تصل إلى الـWebhook).
- تسجيل الرقم كرقم Cloud API عادي (يفصله عن تطبيق الأعمال).
- لصق App Secret أو التوكنات في أي محادثة أو ملف في المستودع.
