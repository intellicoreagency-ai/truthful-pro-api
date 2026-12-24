# ربط +971585144005 بـ WhatsApp Cloud API مع بقاء WhatsApp Business (Coexistence)

الهدف: الرقم نفسه يبقى في تطبيق WhatsApp Business على الهاتف، ويتصل في الوقت نفسه بـ Cloud API حتى تصل رسائل تأكيد الدخول إلى webhook الخادم ويُرسل رد «تم التحقق ✅». هذا هو مسار Meta المسمى Coexistence / onboarding WhatsApp Business app users. لا تحذف حساب WhatsApp Business ولا تلغِ تسجيل الرقم منه؛ إلغاء التسجيل يكسر هذا المسار.

> الأسرار لا تُرسل في المحادثة أبدًا. تُدخل فقط في Meta/Cloudflare عبر المسارات الآمنة أدناه، ولا يغيّر الوكيل الأسرار أو إعدادات Cloudflare بنفسه (قاعدة المالك).

## قبل البدء

1. حدّث WhatsApp Business على الهاتف الذي يحمل +971585144005 إلى الإصدار 2.24.17 أو أحدث، وابقَ مسجلًا بهذا الرقم.
2. تأكد أنك مسؤول (Admin) في محفظة أعمال Meta الخاصة بـ Truthful، وأن الشركة موثقة لدى Meta إن طلبت ذلك أثناء الإعداد.
3. Coexistence يتم عبر Embedded Signup لدى مزوّد حلول/شريك تقني (BSP/Tech Provider) مفعّل لديه خيار ربط حساب WhatsApp Business الحالي، أو عبر تطبيق Meta الخاص بالشركة بعد اعتماده كـ Tech Provider. المسار العادي «Add number» في WhatsApp Manager يسجّل الرقم لـ Cloud API فقط وقد يخرجه من التطبيق — لا تستخدمه لهذا الرقم.
4. جهّز عنوان webhook الإنتاجي للخادم: `https://<api-domain>/webhooks/whatsapp` (المسار موجود في الكود). اختر قيمة عشوائية طويلة لـ Verify Token واحفظها في مدير كلمات مرور؛ ستضعها في Meta وفي Cloudflare secret بالاسم نفسه.

## خطوات الربط

1. من لوحة المزوّد/Embedded Signup اختر خيار ربط حساب WhatsApp Business الحالي (coexistence)، لا إنشاء رقم جديد.
2. أدخل الرقم +971585144005 كما هو مسجل في التطبيق.
3. سيعرض WhatsApp رمز تحقق للنسخ؛ انسخه.
4. ستصل رسالة من حساب Facebook Business الرسمي داخل تطبيق WhatsApp Business: افتحها واضغط **Connect** ثم **Connect to the Business Platform** ثم **Confirm**.
5. اختر مشاركة سجل المحادثات أو عدمها (المشاركة تنقل حتى 6 أشهر من محادثات 1:1 إلى جانب API؛ عدم المشاركة أبسط إن لم تحتجها).
6. الصق رمز التحقق وأكمل Embedded Signup حتى النهاية. سيتحدث التطبيق ويظهر أن الرقم متصل بمنصة الأعمال، ويبقى التطبيق يعمل للمحادثات اليدوية.
7. من Meta (WhatsApp Manager / App Dashboard) اجمع القيم التالية دون إرسالها في المحادثة:
   - `WA_PHONE_NUMBER_ID`: معرّف رقم الهاتف +971585144005 في Cloud API.
   - `WA_TOKEN`: توكن وصول دائم (System User) بصلاحيات `whatsapp_business_messaging` و`whatsapp_business_management`.
   - `WA_APP_SECRET`: سر تطبيق Meta الذي يوقّع webhooks.
   - `WA_VERIFY_TOKEN`: القيمة التي اخترتها في الخطوة التحضيرية.
   - `WA_BUSINESS_NUMBER`: ‏`971585144005` (موجود أصلًا في wrangler.toml).
8. في Meta App Dashboard ← WhatsApp ← Configuration: ضع Callback URL هو `https://<api-domain>/webhooks/whatsapp`، وVerify Token نفسه، واشترك في حقل webhook المسمى `messages`.
9. أدخل الأسرار في Cloudflare Worker الإنتاجي بنفسك (أو عبر بطاقة آمنة)، مثال الأسماء فقط:
   - `WA_APP_SECRET`
   - `WA_VERIFY_TOKEN`
   - `WA_TOKEN`
   - `WA_PHONE_NUMBER_ID`
   لا تضعها في git ولا في المحادثة. بعد إدخالها يصبح `GET /v1/auth/wa/available` يرجع `{"available":true}` ويظهر زر «المتابعة عبر واتساب» تلقائيًا؛ قبل اكتمالها يبقى الزر مخفيًا.
10. تحقق من حالة الرقم لدى Meta: `is_on_biz_app: true` و`platform_type: CLOUD_API` يعني أن التطبيق وAPI يعملان معًا.

## اختبار القبول (بعد موافقة نشر منفصلة)

1. من التطبيق: «المتابعة عبر واتساب» ← رقم مرتبط بحساب ← إرسال الرسالة الجاهزة دون تعديل.
2. يجب أن يصلك رد «تم التحقق ✅» مع رابط app.truthfulclearance.com فقط (لا رمز دخول في الرابط)، وأن يدخل التطبيق تلقائيًا عند الرجوع.
3. جرّب رقمًا غير مرتبط: يجب أن تظهر رسالة الربط من داخل الحساب ولا يُنشأ حساب جديد.
4. جرّب إرسال الرسالة مرتين: تحقق واحد ورد واحد.

## ملاحظات مهمة

- رسائل العميل الواردة ورد الخدمة داخل نافذة 24 ساعة لا تحتاج قالبًا مدفوعًا؛ القوالب التي تبدأها الشركة خارج النافذة مدفوعة وتحتاج وسيلة دفع لدى Meta. هذا التصميم لا يرسل قوالب.
- الرقم +971525949522 المسجل سابقًا في منصة WhatsApp Business Platform شيء منفصل؛ لا تخلط بينه وبين +971585144005 في الإعدادات.
- بعض مزايا تطبيق WhatsApp Business تتغير بعد الربط، والأجهزة المرتبطة (Companion) تُفصل أثناء الربط ويمكن إعادة ربطها بعده (عدا Windows/WearOS حسب Meta).
- توفر Coexistence يخضع لبلد/حساب Meta وقد يتغير؛ إن لم يظهر خيار ربط الحساب الحالي لدى المزوّد، توقف ولا تستخدم مسار التسجيل العادي.
