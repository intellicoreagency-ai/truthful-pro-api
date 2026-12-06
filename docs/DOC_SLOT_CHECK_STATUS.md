# التحقق من مطابقة المستند للخانة — حالة العمل (7 ديسمبر 2026، متوقف بسبب حد الاستخدام)

فرع محلي غير مدفوع: `feat/doc-slot-check` (من `feat/backoffice-phase2`). الفرق في `doc-slot-check.patch`.

## مُنجز
- `mobile/scripts/export-slots.mts` يصدّر الخانات من كتالوج التطبيق إلى `api/src/slots.generated.json` (72 خانة، 30 خدمة).
- `api/src/docMatch.ts`: أنواع الخانات، قواعد المطابقة (MRZ للجواز مع رقم التحقق، رقم الهوية 784، كلمات الرخصة/الفاتورة/إيجاري/عقد التأسيس/الوكالة/كشف الحساب/التأشيرة)، قرار match / mismatch / review / not_checked.
- `api/src/inspect.ts`: قراءة النص من خدمة الفحص الخاصة بنا (`/inspect`)، أو fake-test للاختبارات؛ لا خدمة خارجية، لا تخزين للنص.
- `api/migrations/0019_doc_slot_match.sql` (محلي فقط): doc_slot وmatch_status وmatch_reason في request_files، وdoc_slot في missing_documents.
- `PUT /v1/requests/:id/files`: يقرأ `x-doc-slot` ويتحقق أنه من خانات خدمة الطلب؛ الاستبدال يأخذ النوع من طلب الموظف ويُرفض missingId لطلب آخر قبل التخزين (404)؛ 422 `wrong_document` مع رسالة المستند المطلوب؛ المراجعة لا تُكمل طلب الاستبدال.
- طلب النواقص من الموظف يسجّل doc_slot (مختار أو مستنتج من الاسم). تفاصيل الطلب للموظف تعرض match_status.
- `api/test/docMatch.test.ts`: 10 اختبارات ناجحة.

## متبقٍّ
1. اختبارات المسار في `api/test/api.test.ts` (INSPECT_MODE=fake-test): مستند صحيح، فاتورة باسم passport.pdf، هوية في خانة جواز، صورة غير مقروءة، نفس القاعدة في الاستبدال، missingId لطلب آخر، خانة غير تابعة للخدمة. ثم تشغيل كل اختبارات api.
2. `scanner-service`: مسار `/inspect` (pdftotext ثم OCR بـ tesseract ara+eng) + Dockerfile (poppler-utils, tesseract) + تجربة محلية بعينات اصطناعية.
3. التطبيق: حقل `slot` في ClientFile، المعالج يضعه، `upload()` يرسل `x-doc-slot`، ومعالجة 422 في المزامنة حتى لا تتوقف (الملف المرفوض يُعلَّم ولا يُعاد رفعه).
4. إضافة `export-slots.mts --check` إلى `npm test` في mobile.
5. التقرير للمالك: الفرق، النتائج، المسارات المغطاة وغير المغطاة (عرض الرفض للعميل في الشاشة، اختيار نوع النقص في اللوحة، الخانات العامة غير المفحوصة).

ملاحظة: الشاشة في صور المالك (بطاقات كبيرة «المستندات الأساسية») من نسخة APK قديمة؛ الكود الحالي فيه المستطيلات البيضوية صفّين. تحتاج بناءً جديداً عند أمر «ابنِ».
