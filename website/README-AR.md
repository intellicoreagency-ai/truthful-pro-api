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
- نموذج الحجز يعتمد على خدمة Framer، وقد يتوقف إذا انتهى اشتراك Framer. بدّله بنموذج Cloudflare أو WhatsApp.
- مقالا الدليل الجديدان (work permit و business setup) لم يُضافا بعد: هما في `docs/WEBSITE-GUIDE-DRAFTS-2026-12-15.md`.
