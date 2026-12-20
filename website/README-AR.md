# موقع truthfulclearance.com (نسخة ثابتة لـ Cloudflare Pages)

نسخة مطابقة للموقع المنشور على Framer (54 صفحة: إنجليزي + عربي) مع تعديلات السيو الجديدة على العناوين والأوصاف.
لا تحتاج بناءً (Build). الملفات الثابتة جاهزة للنشر مباشرة.

## النشر المجاني على Cloudflare Pages
1. Cloudflare ← Workers & Pages ← Create ← Pages ← Connect to Git ← اختر المستودع `truthful-pro-api`.
2. Branch: `claude/loving-brown-7bbqas`. Build command: اتركه فارغاً. Build output directory: `website`.
3. بعد أول نشر افحص الرابط `*.pages.dev`، ثم Custom domains ← أضف `truthfulclearance.com` و`www`.
4. الدومين يجب أن يستعمل DNS الخاص بـ Cloudflare (أو يُضاف سجل CNAME حسب تعليمات Cloudflare).

## ما يختلف عن Framer
- الصفحات والتصميم والصور والخطوط محفوظة داخل `_fc/`، ولا اعتماد على سيرفرات Framer.
- المقالات وحالات النجاح (CMS) مضمَّنة كما هي وقت النسخ. لإضافة مقال جديد يلزم تعديل يدوي أو العودة إلى Framer.
- الحجز يتم عبر Brevo Meetings (خارج Framer) ويعمل كما هو. نموذج «التواصل» يرسل الآن إلى Formspree (`form-shim.js`)، وإن فشل الإرسال يفتح واتساب برسالة جاهزة. تأكد من وصول رسالة تجريبية إلى بريدك بعد النشر.
- المقالان الجديدان أُضيفا بالإنجليزية والعربية: `/articles/dubai-work-permit-visa-after-job-offer` و`/articles/business-setup-dubai-from-abroad` وما يقابلهما تحت `/ar/articles/`. تُولَّد من `scripts/build-website-guides.py` (شغّله من داخل `website/`). لا تظهر في قائمة المدونة المبنية بـ Framer، فأضف رابطاً لها يدوياً.
- راجع الخطوات الحكومية في المقالين مع الفريق قبل التحويل النهائي.
