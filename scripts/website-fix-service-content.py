#!/usr/bin/env python3
"""Replace leftover SEO-template content on the 7 service pages (EN + AR) with correct clearance content.
Idempotent: every old string is looked up; nothing happens when it is already gone."""
import os, re, json
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'website')
D = W + '/_fc/sites/3GFs22EHXLhqJ6zE8fexVk-c1'
files = []
for r, _, fs in os.walk(W):
    if '/i18n' in r.replace('\\', '/'): continue
    for f in fs:
        if f.endswith(('.mjs', '.html', '.json')): files.append(os.path.join(r, f))
TXT = {f: open(f, encoding='utf-8').read() for f in files}
hits = {}
def note(k, n): hits[k] = hits.get(k, 0) + n
def plain(old, new, key=None):
    for f in TXT:
        c = TXT[f].count(old)
        if c: TXT[f] = TXT[f].replace(old, new); note(key or old[:30], c)
def lit(prefix, new, key=None, after=None):
    """replace the whole text literal / text node that starts with prefix (ends at ` or <)"""
    for f in TXT:
        s = TXT[f]; out = []; pos = 0; n = 0
        start_from = 0
        while True:
            if after:
                m = re.search(after, s[pos:])
                if not m: break
                search_from = pos + m.end()
            else: search_from = pos
            i = s.find(prefix, search_from)
            if i < 0: break
            j = i
            while j < len(s) and s[j] not in '`<': j += 1
            out.append(s[pos:i]); out.append(new); pos = j; n += 1
        if n: TXT[f] = ''.join(out) + s[pos:]; note(key or prefix[:30], n)
def stray(word):
    """remove a stray bold template word (and its colon) that trails a list sentence"""
    for f in TXT:
        s = TXT[f]
        s2 = re.sub(r'(?:,/\*#__PURE__\*/ [ain]\(`strong`,\{children:`' + re.escape(word) + r'`\}\),`:`)\]', ']', s)
        s2 = re.sub(r'\s?<strong class="framer-text">' + re.escape(word) + r'</strong>:</p></li>', '</p></li>', s2)
        if s2 != s: note('stray ' + word, 1); TXT[f] = s2

# ---- service detail lists ----
stray('Monitoring and Analysis'); stray('المراقبة والتحليل')
stray('Content Creation and Optimization'); stray('إنشاء المحتوى وتحسينه')
stray('Link Building'); stray('بناء الروابط')
plain('Technical SEO', 'Business Activity Selection'); plain('تحسين محركات البحث التقني (Business Activity Selection)', 'اختيار النشاط التجاري')
plain('تحسين محركات البحث التقني (Technical SEO)', 'اختيار النشاط التجاري')
lit('Addressing technical aspects of the website', 'Helping entrepreneurs understand the business activities available for their proposed company and the licensing authority that applies to each.')
lit('معالجة الجوانب التقنية للموقع الإلكتروني', 'مساعدة رواد الأعمال على فهم الأنشطة التجارية المتاحة لشركتهم المقترحة وجهة الترخيص المعنية بكل نشاط.')
plain('Content Creation and Optimization', 'Medical Fitness and Emirates ID Coordination'); plain('إنشاء المحتوى وتحسينه', 'تنسيق الفحص الطبي والهوية الإماراتية')
lit('Developing high-quality, informative, and engaging content', 'We explain the medical fitness and Emirates ID steps that follow an approved residency application and help coordinate the related appointments.')
lit('تطوير محتوى عالي الجودة', 'نشرح خطوات الفحص الطبي والهوية الإماراتية التي تلي الموافقة على طلب الإقامة ونساعد في تنسيق المواعيد ذات الصلة.')
lit('Continuously monitoring website performance', 'We help applicants keep track of their application progress and understand the next administrative step.')
lit('مراقبة مستمرة لأداء الموقع الإلكتروني', 'نساعد المتقدمين في متابعة تقدم طلباتهم وفهم الخطوة الإدارية التالية.')
plain('Reporting and Insights', 'Additional Requirements Follow-Up'); plain('التقارير والرؤى', 'متابعة المتطلبات الإضافية')
lit('We help clients identify the documents required for eligible notarisation', 'We help clients organise supporting documents and coordinate administrative follow-up on eligible payment collection matters through the appropriate channels.', 'debt-en', after=r'Debt Collection (?:&amp;|&) Payment Follow-Up')
lit('نساعد العملاء في تحديد المستندات المطلوبة لإجراءات التوثيق', 'نساعد العملاء في تنظيم المستندات الداعمة وتنسيق المتابعة الإدارية لمسائل تحصيل المدفوعات المؤهلة عبر القنوات المناسبة.', 'debt-ar', after=r'تحصيل الديون ومتابعة المدفوعات')
lit('Building high-quality backlinks', 'We help coordinate communication between landlords, tenants and authorised representatives on the documents and information needed for the Ejari transaction.')
lit('بناء روابط خلفية عالية الجودة', 'نساعد في تنسيق التواصل بين الملاك والمستأجرين والممثلين المعتمدين بشأن المستندات والمعلومات اللازمة لمعاملة إيجاري.')

# ---- "why you need this service" accordion (was an SEO template) ----
EN_T = ['Clear Requirements', 'Document Review', 'Time Saved', 'Step-by-Step Updates', 'Transparent Costs', 'Confidential Handling', 'Authority-Specific Guidance', 'Support Until Completion']
EN_A = ['We explain the documents and steps your request needs in simple language, so you know what to prepare before you start.',
        'We check your documents for completeness before submission to help reduce avoidable delays.',
        'We handle the administrative follow-up so you can focus on your business and family.',
        'We keep you informed about available status updates and the next steps until your request is complete.',
        'We explain our service fees upfront. Government fees are paid directly to the authority; we never collect them.',
        'Your documents are used only for your request and handled with care.',
        'Requirements differ by authority and case; we help you follow the ones that apply to your situation.',
        'We follow up with you until the administrative process for your request is complete.']
AR_T = ['وضوح المتطلبات', 'مراجعة المستندات', 'توفير الوقت', 'تحديثات خطوة بخطوة', 'تكاليف واضحة', 'سرية المعلومات', 'إرشادات حسب الجهة', 'دعم حتى الإنجاز']
AR_A = ['نشرح لك المستندات والخطوات المطلوبة لطلبك بلغة بسيطة، لتعرف ما عليك تجهيزه قبل البدء.',
        'نراجع مستنداتك للتأكد من اكتمالها قبل التقديم للمساعدة في تقليل التأخير الذي يمكن تجنبه.',
        'نتولى المتابعة الإدارية لتتفرغ لعملك وأسرتك.',
        'نبقيك على اطلاع بتحديثات الحالة المتاحة والخطوات التالية حتى يكتمل طلبك.',
        'نوضح رسوم خدماتنا مسبقاً، وتُدفع الرسوم الحكومية مباشرة إلى الجهة المعنية ولا نحصّلها نحن.',
        'تُستخدم مستنداتك لطلبك فقط وتُعامل بعناية.',
        'تختلف المتطلبات بحسب الجهة والحالة، ونساعدك على اتباع ما ينطبق على وضعك.',
        'نتابع معك حتى تكتمل الإجراءات المتعلقة بطلبك.']
OLD_EN_T = ['Increased Visibility', 'Targeted Traffic', 'Credibility and Trust', 'Better User Experience', 'Cost-Effective Marketing', 'Long-Term Results', 'Competitive Advantage', 'Local Search Optimization']
OLD_AR_T = ['زيادة الظهور', 'حركة مرور مستهدفة', 'المصداقية والثقة', 'تجربة مستخدم أفضل', 'تسويق فعال من حيث التكلفة', 'نتائج طويلة المدى', 'الميزة التنافسية', 'تحسين محركات البحث المحلي']
# old answers come right after the old title in the data modules
en_src = open(D + '/guE108gWcufcgqoiPbhd0tCSIO_q_JW6r4SlkdUxcGc.BdUYsoMw.mjs', encoding='utf-8').read() if os.path.exists(D + '/guE108gWcufcgqoiPbhd0tCSIO_q_JW6r4SlkdUxcGc.BdUYsoMw.mjs') else ''
en_src = TXT.get(D + '/guE108gWcufcgqoiPbhd0tCSIO_q_JW6r4SlkdUxcGc.BdUYsoMw.mjs', en_src)
for k, t in enumerate(OLD_EN_T):
    m = re.search(r'UkcAZJv33:V\(`v\d+`,u\)\?\?`([^`]*)`,variant:K\(`jFa3XLSJL`\),width:`100%`,WRs60KRTn:V\(`v\d+`,u\)\?\?`[^`]*`,zNMII1rLe:V\(`v\d+`,u\)\?\?`' + re.escape(t) + '`', en_src)
    if m: plain(m.group(1), EN_A[k], 'acc-ans-en')
for k, t in enumerate(OLD_EN_T): plain(t, EN_T[k], 'acc-title-en')
for f in [f for f in TXT if f.endswith('.mjs') and '-0.' in f]:
    s = TXT[f]
    for k, t in enumerate(OLD_AR_T):
        m = re.search('`' + re.escape(t) + r'`,\w+=`([^`]*)`', s)
        if m: s = s.replace(m.group(1), AR_A[k]); note('acc-ans-ar', 1)
    TXT[f] = s
for k, t in enumerate(OLD_AR_T): plain(t, AR_T[k], 'acc-title-ar')
for k in range(8):  # Arabic-Indic numbering -> western digits (same as English)
    plain('`٠%d.`' % (k + 1), '`0%d.`' % (k + 1), 'num-ar')
    plain('>٠%d.<' % (k + 1), '>0%d.<' % (k + 1), 'num-ar-html')

for f, s in TXT.items():
    if s != open(f, encoding='utf-8').read(): open(f, 'w', encoding='utf-8').write(s)
print(json.dumps(hits, ensure_ascii=False, indent=1))

# ---- translations for ru / zh / fr / ur (keyed by the new English text) ----
TR = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'website-service-content-i18n.json'), encoding='utf-8'))
for lang in ('ru', 'zh', 'fr', 'ur'):
    p = W + '/i18n/%s.json' % lang
    d = json.load(open(p, encoding='utf-8'))
    for en, tr in TR.items():
        if lang in tr: d[en] = tr[lang]
    json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=0 if False else None, separators=(',', ':'))
print('i18n updated')
