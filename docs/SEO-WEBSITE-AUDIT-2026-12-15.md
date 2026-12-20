# SEO — truthfulclearance.com: فحص المنشور (15 ديسمبر 2026) + تعديلات مقترحة

الفحص: Playwright (قراءة فقط) على الموقع المنشور، 27 رابطًا من `sitemap_en.xml`، وصفحات `/ar/` للتحقق. **لم يُعدَّل شيء في Framer.**
قاعدة المالك: لا تغيير بصري، والنشر عند المالك. حالة استعادة المسودة لم تُؤكَّد بعد، فلا كتابة في Framer قبل ذلك.

## ما هو سليم
robots.txt وsitemap سليمان · canonical على كل صفحة · hreflang صحيح (`en` و`ar-AE` و`x-default`، لا قيمة فارغة) · `lang`/`dir` صحيحان في العربية · صفحة 404 ترجع 404 · عناوين صفحات الخدمات 44–59 حرفًا وأوصافها 101–139 · الصفحات العربية مترجمة بعناوينها وأوصافها.

## المشاكل (حسب الأولوية)
| # | المشكلة | الأثر | الإصلاح |
|---|---|---|---|
| 1 | **مقالات ودراسات الحالة: العناوين 92–147 حرفًا والأوصاف 270–450 حرفًا** (الحد المعقول 60 و155) | يُقتطع في Google، وتضيع الكلمة المفتاحية | جدول 3 أدناه |
| 2 | **المقال `/articles/uae-residency-emirates-id-guide` محتواه ضريبة القيمة المضافة (VAT)** | تضارب رابط/عنوان، يضرّ الترتيب والثقة | تغيير الرابط إلى `uae-vat-registration-guide` + تحويل 301 من القديم (يحتاج موافقة) |
| 3 | علامات ركيكة في العناوين: `?` في "From Overstay to Residency ? How…"، و`!` في "Recovery !"، وفاصلة ناقصة في "Customs Clearance in the UAE Documents…" و"UAE Visa Services Tourist Visas…" | مظهر غير مهني في النتائج | داخل جدول 3 |
| 4 | **H1 الرئيسية مقسّم إلى 5 عناصر h1** (`The / Best / Document / Clearance / Agency.`) ولا يذكر "Dubai" (النسخة العربية تذكر "في دبي") | تشويش على Google وإهدار أهم إشارة | انظر القسم 2 |
| 5 | Schema واحد (`ProfessionalService`) مكرر على كل الصفحات (حتى المقالات و404). ينقصه: `image` و`geo` و`openingHoursSpecification` و`priceRange` و`@id` و`hasMap` | لا نتائج غنية | القسم 4 |
| 6 | صفحات رفيعة المحتوى: `/services` 277 كلمة، `/articles` 188، `/case-studies` 271، `/book` 152 | ضعف الترتيب على كلمات الخدمات | إضافة فقرات نصية (تغيير بصري، تحتاج موافقة) |
| 7 | صورتان بلا alt (معاينة فيديو YouTube في الرئيسية) | إهمال بسيط | alt: «Truthful Clearance Services – company overview video» |
| 8 | نصوص h1/h2 مكررة في DOM (نسختا سطح المكتب والجوال) | غير ضار غالبًا | لا تغيير |

## 1) الصفحة الرئيسية (EN)
| الحقل | الحالي | المقترح |
|---|---|---|
| Title (52) | PRO Services & Document Clearing in Dubai \| Truthful | **Document Clearance Services in Dubai \| PRO Experts \| Truthful** (58) |
| Description (128) | Visas, Emirates ID, trade licences, MOHRE, Ejari and attestation in Dubai. Fast, accurate, confidential. Message us on WhatsApp. | **Document clearance & PRO services in Dubai: visas, Emirates ID, trade licences, MOHRE, Ejari, attestation. Al Qusais office. WhatsApp us.** (≈139) |

## 2) H1 الرئيسية (يمس البنية: اختبر بلقطات قبل/بعد)
خياران، الأول أسلم بصريًا:
- **A:** إبقاء العناصر الخمسة كما هي بصريًا، وتغيير وسم أربعة منها إلى `p`، وإضافة H1 واحد نصي مخفي بصريًا (sr-only) يقول «Document Clearance Services in Dubai». لا يتغير شيء مرئي، لكن النص المخفي يُفضَّل أن يطابق المرئي.
- **B:** دمج الكلمات في عنصر واحد بإبقاء تنسيق الكلمة الملونة داخل النص نفسه (span): أنظف، لكن قد يُغيّر التباعد.
لا أنفّذ قبل اختيارك ومطابقة لقطات (سطح مكتب وجوال).

## 3) مقالات ودراسات الحالة (مقترح العناوين والأوصاف)
القالب يضيف لاحقة ` | Case Study | Truthful Clearance Dubai` (38 حرفًا)، فأقترح حقل SEO مستقلًا في CMS إن توفر، وإلا تقصير العنوان. المقترح:

| الرابط | Title (≤60) | Description (≤155) |
|---|---|---|
| case-studies/uae-company-formation-australian-entrepreneur | UAE Company Formation for an Australian Investor \| Truthful | How we guided a foreign investor through UAE company formation: licence options, documents and approvals. |
| case-studies/turkish-national-uae-residency-emirates-id | Overstay to UAE Residency & Emirates ID \| Truthful | A client with an overstay regularised his UAE status: work permit, visa, fines, medical test and Emirates ID. |
| case-studies/commercial-debt-recovery-legal-action-uae | Commercial Debt Recovery in the UAE \| Truthful | How we coordinated claims, documents and legal follow-up until a business recovered its unpaid commercial debts. |
| case-studies/company-ownership-change-ejari-renewal-uae | Company Ownership Change & Ejari Renewal Dubai \| Truthful | Partners removed and Ejari renewed while the owner was abroad: Notary Public, economic department and Ejari handled. |
| case-studies/document-attestation-coordination-uae | Document Attestation Case Study UAE \| Truthful | How we organised and coordinated document attestation for use in a UAE administrative or business process. |
| case-studies/uae-wps-compliance-establishment-block-resolution | WPS Compliance & Establishment Block Fix \| Truthful | A company establishment block caused by WPS salary issues, resolved with MOHRE and a WPS salary account. |
| articles/uae-trade-licence-renewal-guide | UAE Trade Licence Renewal: Documents & Process \| Truthful | Renew your UAE trade licence: required documents, timelines and how our PRO team handles the application for you. |
| articles/uae-customs-clearance-guide | UAE Customs Clearance Guide: Documents & Steps \| Truthful | How UAE customs clearance works, the documents usually required and how to prepare for import and export. |
| articles/uae-residency-emirates-id-guide (يُنقل إلى uae-vat-registration-guide) | UAE VAT Registration: Requirements & TRN \| Truthful | VAT registration for UAE businesses: documents, EmaraTax steps and how to obtain your Tax Registration Number. |
| articles/appointing-legal-experts-uae | Appointing a Legal Expert in UAE Courts \| Truthful | How a legal expert is appointed in a UAE court case or dispute, and the document coordination we handle for you. |
| articles/uae-company-liquidation-services | UAE Company Liquidation: Steps & Requirements \| Truthful | Closing a company in the UAE: liquidation procedures, documents and coordination with the licensing authority. |
| articles/uae-tourist-schengen-visa-services | UAE Tourist & Schengen Visa Services \| Truthful | Help with UAE tourist visas and Schengen applications: requirements, document preparation and follow-up. |
ملاحظة: صحة الادعاءات في الأوصاف (مثل «Notary Public») مأخوذة من نصوص الصفحات نفسها، وراجعها قبل الاعتماد. أوصاف العربية تُكتب بنفس القيود.

## 4) Schema (Custom Code، لا أثر بصري)
- تحسين كتلة `ProfessionalService` الحالية: إضافة `@id`، `image`/`logo`، `geo` (إحداثيات Al Qusais Plaza)، `openingHoursSpecification` (الاثنين–السبت 9:00–16:00 حسب صفحة الحجز)، `priceRange`، `hasMap`، `availableLanguage` (en, ar)، و`knowsAbout`. **أي قيمة لا أعرفها (إحداثيات، تقييمات) تُؤخذ منك، ولا أختلقها.** لا `aggregateRating` إلا إذا طابقت تقييمات حقيقية ظاهرة في الصفحة.
- `Article` + `BreadcrumbList` لصفحات المقالات، و`BreadcrumbList` للدراسات.
- `FAQPage` فقط بعد إضافة أسئلة ظاهرة فعلًا للزائر (قاعدة Google).
- إزالة كتلة المنظمة من صفحة 404.

## 5) محتوى (يحتاج موافقتك لأنه يضيف نصوصًا ظاهرة)
مقترحات مستندة إلى بحث الكلمات في 13 ديسمبر: صفحات/أقسام لـ «Emirates ID renewal Al Qusais» و«typing centre Al Qusais» (المنافس oasistyping في الحي نفسه)، و«تخليص معاملات دبي»، وأسئلة شائعة (على نمط fakservices: ما معنى document clearance؟ من يصدّق المستندات في دبي؟)، وفقرات تمهيدية لصفحات `/services` و`/articles` و`/case-studies`. الكلمات والأحجام بلا Ahrefs/GSC، ولا أدّعي أرقام بحث.

## الخطوات
1. أنت: استعادة النسخة المنشورة من Version history (ثم أتحقق بقراءة جديدة).
2. أنت: اعتماد/تعديل الجداول أعلاه، واختيار A أو B للـ H1.
3. أنا: كتابة الميتاداتا والـ Schema في مسودة Framer فقط، وعرض ما تغيّر.
4. أنت: المعاينة والنشر.
