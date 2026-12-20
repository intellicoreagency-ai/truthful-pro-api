# Project rules

This repository has three parts:

- `mobile/` — the customer app, built using **Expo (React Native) and TypeScript** for **iOS and Android**.
- `dashboard/` — the staff web dashboard (React + Vite, web).
- `api/` — the Cloudflare Worker backend, including server-generated HTML documents and email templates.

## `mobile/` (strict)

This is a mobile app for iOS and Android. In `mobile/`:

- NEVER generate HTML, CSS, or web-based code.
- Always use React Native components (`View`, `Text`, `Pressable`, `ScrollView`, etc.).
- Style **only with React Native's standard `StyleSheet`** (`StyleSheet.create`). NativeWind is not used in this project and must not be added.
- Use `Pressable` from `mobile/src/Touch.tsx` for touch feedback (Android ripple, iOS highlight) and handle the Android system back button on every closable screen.
- Follow the Apple design guidelines from `.claude/skills/apple-design/SKILL.md`.

## `dashboard/`, `api/` and HTML templates

These are web-based, so they may freely use HTML, CSS and web APIs. The strict mobile rules above do not apply to them.

## شاشات مجمّدة (قرار المالك، 6 ديسمبر 2026): لا تُعدَّل أبدًا
- **شاشة تسجيل الدخول** و**شاشة إنشاء الحساب** (`mobile/src/auth/*`): اعتُمدتا نهائيًا بتصميمهما الحالي (صورة Dubai الليلية + الزجاج الشفاف + الخط العربي Cairo).
- لا تغيّر فيهما ألوانًا ولا خطوطًا ولا ترتيبًا ولا شفافية. التعديل الوحيد المسموح: ربط Google وApple بالباك إند (مفتاح `SOCIAL_AUTH_ENABLED` في `social.ts`) وإصلاح أخطاء برمجية، وبعد موافقة المالك.
- أي عمل جديد في التطبيق يُصمَّم أولًا في **Figma Pro** بأسلوب **Apple**، ويُعرض على المالك قبل التنفيذ.
- ممنوع استعمال تصميم البيج/الكريمي/البني (مرفوض). الهوية: أزرق كحلي + ذهبي + فضي لامع.

## قاعدة العمل على الصفحات (من المالك)
- لا تُنشأ صفحات أو تصاميم جديدة من الصفر في فيجما. نعمل على صفحات التطبيق الموجودة فعلاً (الكود الحقيقي والصور الحقيقية) ونحسّنها فقط.
- أسلوب أبل يُطبَّق على الأزرار والشريط والعناصر داخل الصفحات الموجودة، دون تغيير هويتها.
- مسودة فيجما التي رُسمت من الصفر (الكبسولة + الخلفية المؤقتة) مرفوضة ومحذوفة ولا تُستعمل.

## ثوابت المحادثة (أمر المالك، دائماً)
عند أي بداية محادثة أو رسالة من المالك، التزم بثلاثة أمور دون أن يُذكّرك:
1. **graphify**: استعمل مهارة `/graphify` (أو الرسم الموجود في `graphify-out/`) لأي سؤال عن بنية الكود قبل البحث في الملفات.
2. **TypeSafe AI**: يُراجع المالك العمل عبره؛ جهّز ملفات المراجعة (مثل `docs/APP-OVERVIEW-FOR-REVIEW.md`) وحدّثها، وأرسل للمالك ما يلزم إيصاله له.
3. **Figma**: ارسم الأيقونات والأصول فيه أو استعمله مرجعاً (ملف MiMNeVFIdS1enOQBDrvH92)، على الصفحات الموجودة فقط، لا صفحات جديدة من الصفر.
4. **Ponytail** (أصغر حل صحيح، بلا تعقيد)، و**RTK** (يختصر مخرجات الأوامر؛ `rtk init -g`)، و**UI UX Pro Max** (`anthropic-skills:ui-ux-pro-max`) لأي عمل على الواجهات.
إن لم تكن Ponytail وRTK مثبتتين في الجلسة فثبّتهما أول المحادثة: `claude plugin marketplace add DietrichGebert/ponytail && claude plugin install ponytail@ponytail`، وRTK يُبنى من `rtk-ai/rtk` بـ `cargo install --path . --locked --no-default-features --root ~/.local` ثم `rtk init -g --auto-patch`.
واختر دائماً المهارة أو الإضافة المناسبة من المتاحة قبل البدء. لا تبنِ APK إلا إذا طلبه المالك صراحة.

## Project skills

- Use `nano-banana-pro` when the owner asks to generate or edit images with Nano Banana. Read [.claude/skills/nano-banana-pro/SKILL.md](.claude/skills/nano-banana-pro/SKILL.md) for the workflow.
- Load `GEMINI_API_KEY` from the environment's secrets. Keep it out of Git and chat. Never send customer IDs, passports, or extracted document text to Gemini without the owner's approval.

## توليد الصور (مهارة nano-banana-pro) — عند الطلب فقط
- إن وُجدت `.claude/skills/nano-banana-pro/` (أو `.agents/skills/nano-banana-pro/` لـCodex) فاستعملها لتوليد صور الموقع عندما يطلب المالك؛ لا تولّد صوراً من تلقاء نفسك. إن لم توجد فلا تفترض وجودها: اطلب من المالك رابط المصدر ثم اقرأ ملفاتها كاملة قبل التثبيت.
- المفتاح من `GEMINI_API_KEY` في أسرار البيئة فقط؛ لا يُكتب في المستودع ولا في المحادثة. إن غاب أو رجع 429 (حصة `gemini-3-pro-image` المجانية صفر) فأخبر المالك ولا تلتف على ذلك.
- لا تُرسل هويات أو جوازات أو مستندات العملاء إلى أي خدمة توليد. الأوصاف نصية وعامة فقط، بالهوية المعتمدة (أزرق كحلي + ذهبي + فضي، لا بيج).
