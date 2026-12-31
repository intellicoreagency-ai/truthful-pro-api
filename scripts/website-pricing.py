#!/usr/bin/env python3
"""Inject the transaction fees and company packages section on /services and /ar/services (before the store strip). Run inside website/. Idempotent."""
import json, pathlib
F = '-apple-system,"SF Arabic","SF Pro Text",system-ui,"Segoe UI",Tahoma,sans-serif'
CSS = ('<style id="pricing-css">.pp{position:relative;z-index:5;background:#0a0a0a;color:#fff;padding:72px 20px 64px;font-family:' + F + '}'
 '.pp *{box-sizing:border-box}.pp .w{max-width:1180px;margin:0 auto}.pp .k{display:inline-block;color:#ff991c;border:1px solid #ff991c66;border-radius:999px;padding:4px 14px;font-size:.8rem;letter-spacing:.06em}'
 '.pp h2{margin:16px 0 8px;font-size:clamp(1.8rem,4vw,2.8rem);line-height:1.15;font-weight:700}.pp .s{margin:0 0 40px;color:#ffffffb3;font-size:1.05rem;line-height:1.6;max-width:680px}'
 '.pp .g{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}@media(max-width:900px){.pp .g{grid-template-columns:1fr}.pp{padding:48px 16px}}'
 '.pp .c{background:#141414;border:1px solid #ffffff1f;border-radius:24px;padding:28px 24px;display:flex;flex-direction:column}'
 '.pp .c.f{background:#ff991c;color:#0a0a0a;border-color:#ff991c}.pp .t{font-size:1.15rem;font-weight:700;margin:0}.pp .u{margin:4px 0 0;font-size:.9rem;opacity:.75}'
 '.pp .pr{margin:20px 0 4px;font-size:2.4rem;font-weight:800;line-height:1}.pp .pr small{font-size:.9rem;font-weight:500;opacity:.75}'
 '.pp .i{margin:0 0 4px;font-size:.85rem;opacity:.75}.pp ul{list-style:none;margin:20px 0 24px;padding:0;display:flex;flex-direction:column;gap:10px;flex:1}'
 '.pp li{position:relative;padding-inline-start:24px;font-size:.95rem;line-height:1.5}.pp li:before{content:"\\2713";position:absolute;inset-inline-start:0;top:0;color:#ff991c;font-weight:700}'
 '.pp .c.f li:before{color:#0a0a0a}.pp .b{display:flex;align-items:center;justify-content:center;text-align:center;text-decoration:none;font-weight:700;font-size:1.05rem;line-height:1.2;padding:14px 22px;border-radius:999px;background:#ff991c;color:#0a0a0a;min-height:52px;box-shadow:0 2px 0 #0003;transition:transform .15s}.pp .b:active{transform:scale(.97)}'
 '.pp .c.f .b{background:#0a0a0a;color:#fff}.pp .b:focus-visible{outline:2px solid #fff;outline-offset:3px}.pp .n{margin:28px 0 0;color:#ffffff8c;font-size:.85rem;line-height:1.6;max-width:860px}'
 '.pp .a{background:#141414;border:1px solid #ff991c4d;border-radius:20px;padding:24px;margin:0 0 28px}.pp .a h3{margin:0 0 14px;font-size:1.15rem;color:#ff991c}.pp .a ul{margin:0;display:grid;grid-template-columns:repeat(2,1fr);gap:10px 24px}@media(max-width:900px){.pp .a ul{grid-template-columns:1fr}}.pp .q{margin:0 0 12px;font-size:clamp(2rem,5vw,3.4rem);line-height:1.1;font-weight:800;color:#ff991c;letter-spacing:-.01em}.pp .qs{margin:0 0 20px;color:#ffffffcc;font-size:1.1rem;line-height:1.6;max-width:760px}.pp .tr{display:flex;flex-direction:row;flex:none;align-items:flex-start;flex-wrap:wrap;gap:10px;margin:0 0 56px;padding:0;list-style:none}.pp .tr li{padding:8px 16px;border:1px solid #ff991c66;border-radius:999px;font-size:.9rem;color:#fff}.pp .tr li:before{display:none}.pp .tr li{padding-inline-start:16px}.pp .tg{margin:14px 0 0;font-size:.95rem;line-height:1.5;opacity:.9}.pp .mo{margin:2px 0 0;font-size:.95rem;font-weight:600;color:#ff991c}.pp .c.f .mo{color:#0a0a0a}.pp .mo small{font-weight:500;opacity:.8}.pp .tag{align-self:flex-start;background:#0a0a0a;color:#ff991c;border-radius:999px;font-size:.75rem;font-weight:700;padding:3px 12px;margin-bottom:12px}'
 '.pp .fees{margin:0 0 56px}.pp .fg{display:grid;grid-template-columns:repeat(2,1fr);gap:0 40px;margin:0}@media(max-width:900px){.pp .fg{grid-template-columns:1fr}}.pp .fr{display:flex;align-items:baseline;justify-content:space-between;gap:16px;padding:14px 0;border-bottom:1px solid #ffffff1f}.pp .fr dt{font-size:1rem;line-height:1.5}.pp .fr dd{margin:0;font-size:1.05rem;white-space:nowrap;font-weight:700;color:#ff991c}</style>')
T = {
 'en': dict(d='ltr', k='PACKAGES', h='Packages for companies', s='Annual government-transaction packages by company size. Choose the package that fits your team; every package is handled by a dedicated TRUTHFUL coordinator.',
   per='/ year', cta='Start on WhatsApp', pop='Most requested', wa='https://wa.me/971585144005?text=Hello%20TRUTHFUL%2C%20I%20am%20interested%20in%20the%20',
   q='Why pay more while you can pay less?', qs='A full-time PRO employee costs salary, visa, insurance, an office and end-of-service pay, and is still just one person. Our packages give you a whole team for one fixed yearly price.', mo='/ month', TR=['Fixed yearly price','No hidden service charges','One dedicated coordinator'], TG=['Government paperwork handled, so your small team can focus on growing.','Best value: more employees, more licences and your own account manager.','Complete government-relations cover for large organisations.'],
   ah='Why hire TRUTHFUL instead of an in-house PRO team?', A=['No salary, visa, insurance, office or end-of-service costs for a full-time PRO employee','A whole team covering every authority, not one person who may be on leave or resign','One predictable yearly cost instead of fluctuating payroll and overtime','Wider coverage: licences, visas, labour, tenancy, attestation, tax and legal coordination','Faster follow-up through established channels and experience with the authorities','Scale up or down as your company grows, with no hiring or training'],
   n='Prices are in UAE dirhams. Government fees, typing-centre charges and third-party costs are paid by the client directly through the official links and are not included. TRUTHFUL provides administrative support and transaction coordination only; approvals and processing times are decided by the relevant authorities. This is not legal or tax advice.',
   P=[('Small business', 'Up to 25 employees', '35,000', 'Essentials', ['Trade licence renewal coordination (1 licence)', 'Up to 25 employee visa, Emirates ID and labour card transactions', 'Ejari and tenancy contract registration (1 office)', 'Up to 5 document attestations', 'WhatsApp support during business hours']),
      ('Medium business', 'Up to 100 employees', '50,000', 'Everything in Small, plus', ['Up to 100 employee transactions', 'Up to 2 licences or branches', 'MOHRE and WPS follow-up, labour quota applications', 'Up to 15 document attestations', 'Dedicated account manager and monthly status report']),
      ('Large business', 'Up to 200 employees', '75,000', 'Everything in Medium, plus', ['Up to 200 employee transactions', 'Up to 5 licences or branches', 'Priority handling of urgent transactions', 'VAT and corporate tax registration coordination', 'Court and legal administration coordination', 'Quarterly compliance calendar and document pick-up'])]),
 'ar': dict(d='rtl', k='الباقات', h='باقات للشركات', s='باقات سنوية لمعاملاتكم الحكومية حسب حجم الشركة. اختاروا الباقة المناسبة لفريقكم، وكل باقة يتولاها منسّق مخصص من تروثفول.',
   per='/ سنويًا', cta='ابدأ عبر واتساب', pop='الأكثر طلبًا', wa='https://wa.me/971585144005?text=%D9%85%D8%B1%D8%AD%D8%A8%D9%8B%D8%A7%20%D8%AA%D8%B1%D9%88%D8%AB%D9%81%D9%88%D9%84%D8%8C%20%D8%A3%D8%B1%D8%BA%D8%A8%20%D8%A8%D8%A7%D9%84%D8%A8%D8%A7%D9%82%D8%A9%20',
   q='لماذا تدفع أكثر وبإمكانك أن تدفع أقل؟', qs='موظف علاقات عامة بدوام كامل يكلّفك راتبًا وتأشيرة وتأمينًا ومكتبًا ومكافأة نهاية خدمة، ويبقى شخصًا واحدًا. باقاتنا تمنحك فريقًا كاملًا بسعر سنوي ثابت.', mo='/ شهريًا', TR=['سعر سنوي ثابت','لا رسوم خدمة مخفية','منسّق مخصص لك'], TG=['معاملاتكم الحكومية منجزة، ليتفرغ فريقكم الصغير للنمو.','الأفضل قيمة: موظفون أكثر ورخص أكثر ومدير حساب خاص بكم.','تغطية متكاملة للعلاقات الحكومية للمؤسسات الكبيرة.'],
   ah='لماذا تعيّن تروثفول بدل توظيف فريق علاقات عامة؟', A=['لا رواتب ولا تأشيرات ولا تأمين ولا مكتب ولا مكافأة نهاية خدمة لموظف علاقات عامة بدوام كامل','فريق كامل يغطي كل الجهات، وليس شخصًا واحدًا قد يكون في إجازة أو يستقيل','تكلفة سنوية واضحة بدل رواتب متغيرة وساعات إضافية','تغطية أوسع: الرخص والتأشيرات والعمل والإيجار والتصديق والضرائب والتنسيق القانوني','متابعة أسرع عبر قنوات معتمدة وخبرة في التعامل مع الجهات','توسّع أو تقليص حسب نمو شركتكم دون توظيف أو تدريب'],
   n='الأسعار بالدرهم الإماراتي. الرسوم الحكومية ورسوم مراكز الطباعة وأي تكاليف لجهات أخرى يدفعها العميل مباشرة عبر الروابط الرسمية وهي غير مشمولة. تقدّم تروثفول دعمًا إداريًا وتنسيقًا للمعاملات فقط، والموافقات ومدد الإنجاز تقررها الجهات المختصة. هذا ليس استشارة قانونية أو ضريبية.',
   P=[('الشركات الصغيرة', 'حتى 25 موظفًا', '35,000', 'الأساسيات', ['تنسيق تجديد الرخصة التجارية (رخصة واحدة)', 'حتى 25 معاملة تأشيرات وهوية إماراتية وبطاقات عمل للموظفين', 'تسجيل عقد الإيجار في إيجاري (مكتب واحد)', 'حتى 5 مستندات للتصديق', 'دعم عبر واتساب خلال ساعات العمل']),
      ('الشركات المتوسطة', 'حتى 100 موظف', '50,000', 'كل ما في الصغيرة، إضافة إلى', ['حتى 100 معاملة للموظفين', 'حتى رخصتين أو فرعين', 'متابعة وزارة الموارد البشرية ونظام حماية الأجور وطلبات حصص العمالة', 'حتى 15 مستندًا للتصديق', 'مدير حساب مخصص وتقرير حالة شهري']),
      ('الشركات الكبيرة', 'حتى 200 موظف', '75,000', 'كل ما في المتوسطة، إضافة إلى', ['حتى 200 معاملة للموظفين', 'حتى 5 رخص أو فروع', 'أولوية في إنجاز المعاملات العاجلة', 'تنسيق تسجيل ضريبة القيمة المضافة وضريبة الشركات', 'تنسيق إداري للمعاملات القضائية والقانونية', 'تقويم امتثال ربع سنوي واستلام المستندات من مقركم'])]),
}
# Fee per transaction. App prices come from the app's own export, so the two can never differ; a plain number is a
# service sold only through the office (owner's Google Business profile, 1 Jan 2027).
APP = json.loads((pathlib.Path(__file__).resolve().parent.parent / 'api/src/prices.generated.json').read_text())
FEES = [
 ('New residence visa', 'إصدار إقامة جديدة', 'residency-individuals:issue-residency'),
 ('Residence visa renewal', 'تجديد الإقامة', 'residency-individuals:renew-residency'),
 ('Residence visa cancellation', 'إلغاء الإقامة', 'immigration-visas:cancel-residency'),
 ('Family residence visa', 'إقامة العائلة', 'family-sponsorship:issue-family'),
 ('Entry permit', 'إذن الدخول', 'immigration-visas:issue-entry-visa'),
 ('Change of status', 'تعديل الوضع', 'residency-individuals:amend-status'),
 ('Golden visa', 'الإقامة الذهبية', 'residency-individuals:issue-golden-visa'),
 ('Green visa', 'الإقامة الخضراء', 1500),
 ('Freelance visa', 'إقامة العمل الحر', 1000),
 ('Job seeker visa', 'تأشيرة الباحث عن عمل', 1000),
 ('UAE visit visa', 'تأشيرة زيارة الإمارات', 'residency-individuals:issue-visit-visa'),
 ('Multiple-entry visit visa', 'تأشيرة زيارة متعددة الدخول', 1500),
 ('Schengen visa file', 'ملف تأشيرة شنغن', 1500),
 ('Medical fitness test', 'الفحص الطبي للإقامة', 'residency-individuals:issue-medical'),
 ('Work permit', 'تصريح العمل', 'work-permits:issue-permit'),
 ('Wage Protection System (WPS)', 'نظام حماية الأجور', 'wage-protection:register-wps'),
 ('Company formation', 'تأسيس شركة', 'company-formation:form-company'),
 ('Trade licence renewal', 'تجديد الرخصة التجارية', 'trade-licenses:renew-licence'),
 ('Attestation inside the UAE', 'التصديق داخل الدولة', 'attestation-individuals:attest-document'),
 ('Attestation outside the UAE', 'التصديق خارج الدولة', 2350),
 ('Ejari, all fees included', 'إيجاري، شامل كل الرسوم', 'ejari-individuals:register-tenancy'),
]
def aed(v):
    if isinstance(v, int): return v
    fees = set(APP[v]['fees']); assert len(fees) == 1, v
    return fees.pop() // 100
FH = {'en': ('Our fee for each transaction', 'Our fee is fixed and known before you start. Government fees are separate and paid directly to the authority, except Ejari, which includes them.'),
      'ar': ('أتعابنا لكل معاملة', 'أتعابنا ثابتة ومعروفة قبل البدء. الرسوم الحكومية منفصلة وتُدفع للجهة مباشرة، ما عدا إيجاري فهي مشمولة فيه.')}
def fees(l):
    rows = ''.join(f'<div class="fr"><dt>{en if l == "en" else ar}</dt><dd>AED {aed(v):,}</dd></div>' for en, ar, v in FEES)
    return f'<div class="fees" id="prices"><h2>{FH[l][0]}</h2><p class="s">{FH[l][1]}</p><dl class="fg">{rows}</dl></div>'
def block(l):
    t = T[l]; cards = ''
    for i, (name, up, price, lead, items) in enumerate(t['P']):
        f = ' f' if i == 1 else ''
        mon = format(round(int(price.replace(',', '')) / 12), ',')
        tag = f'<span class="tag">{t["pop"]}</span>' if i == 1 else ''
        li = ''.join(f'<li>{x}</li>' for x in items)
        msg = name if l == 'en' else name
        href = t['wa'] + (name.replace(' ', '%20') if l == 'en' else '')
        cards += (f'<article class="c{f}">{tag}<h3 class="t">{name}</h3><p class="u">{up}</p><p class="pr">AED {price} <small>{t["per"]}</small></p><p class="mo">≈ AED {mon} <small>{t["mo"]}</small></p><p class="tg">{t["TG"][i]}</p>'
                  f'<p class="i">{lead}</p><ul>{li}</ul><a class="b" href="{href}" target="_blank" rel="noopener">{t["cta"]}</a></article>')
    d = '' if l == 'en' else f' dir="{t["d"]}"'
    trust = ''.join(f'<li>{x}</li>' for x in t['TR'])
    adv = ''.join(f'<li>{x}</li>' for x in t['A'])
    return (f'<section class="pp" id="pricing" lang="{l}"{d} aria-labelledby="pp-q"><div class="w"><h2 class="q" id="pp-q">{t["q"]}</h2><p class="qs">{t["qs"]}</p><ul class="tr">{trust}</ul>{fees(l)}<span class="k">{t["k"]}</span>'
            f'<h2 id="pp-h">{t["h"]}</h2><p class="s">{t["s"]}</p><div class="a"><h3>{t["ah"]}</h3><ul>{adv}</ul></div><div class="g">{cards}</div><p class="n">{t["n"]}</p></div></section>')
n = 0
for f, l in (('services.html', 'en'), ('ar/services.html', 'ar')):
    p = pathlib.Path(f); s = p.read_text(encoding='utf-8')
    if 'id="pricing"' in s:
        a = s.index('<style id="pricing-css">'); e = s.index('</section>', s.index('id="pricing"')) + 10
        s = s[:a] + s[e:]
    marker = '<style id="store-badges-css">'
    assert marker in s
    s = s.replace(marker, CSS + block(l) + marker, 1)
    p.write_text(s, encoding='utf-8'); n += 1
print('injected', n)
