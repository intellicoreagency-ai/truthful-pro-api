"""B2B outreach emails (AR + EN). Source text: Drive 02-email-templates-ar-en.md, shortened.
Run: python3 build.py  -> NN-xx.html. Variables are Brevo {{ params.x }}. Nothing is sent from here."""
import pathlib
from urllib.parse import quote

HERE = pathlib.Path(__file__).parent
WA = 'https://wa.me/971585144005'
LOGO = 'https://img.mailinblue.com/12673796/images/rnb/original/6b3163759fe0467731aa4551.png'
P = lambda k: '{{ params.%s }}' % k
CO, SIG, CASE, TX = P('company'), P('need_signal'), P('pro_case_sentence'), P('transaction')

# key, subject, headline, lead, rows[(title, text)], note, button, whatsapp prefill
AR = [
 ('01-intro', f'تصاريح وإقامات {CO}', 'معاملات موظفيكم علينا', f'لاحظنا {SIG}. {CASE}',
  [('تصاريح وإقامات', 'إصدار وتجديد، مع WPS وبطاقة المنشأة'), ('رخصة وتوثيق', 'تعديلات الرخصة وكاتب العدل'), ('سعر قبل البدء', 'الرسوم للجهة مباشرة، وأتعابنا منفصلة')],
  'ابدؤوا بمعاملة واحدة لتقييم خدمتنا.', 'راسلونا على واتساب', 'أرغب بمعرفة خدمات الشركات'),
 ('02-followup', f'قائمة مستندات {TX}', 'مستند واحد ناقص يوقف الملف', f'نراجع مستندات {TX} قبل التقديم، ونرسل لكم ما ينقص بالضبط.',
  [('أرسلوا العدد', 'كم موظفًا قادمًا أو موعد تجديده'), ('نرد بالسعر', 'الرسوم الحكومية وأتعابنا كلٌّ على حدة')],
  '', 'أرسلوا العدد على واتساب', 'عدد الموظفين: '),
 ('03-close', f'نغلق الملف مؤقتًا — {CO}', 'لن نكرر المراسلة', 'إن احتجتم لاحقًا تصريحًا أو إقامة أو تجديدًا أو تعديل رخصة، تجدوننا على واتساب.',
  [], 'شكرًا لوقتكم.', 'احفظوا رقمنا على واتساب', 'أحتاج معاملة'),
 ('04-reply', 'ما المعاملة الأقرب عندكم؟', 'شكرًا لردكم', 'حتى نعطيكم سعرًا دقيقًا، أرسلوا لنا:',
  [('1. المعاملة', 'الأقرب عندكم الآن'), ('2. العدد', 'كم شخصًا تشمل')],
  'نرد بالرسوم الحكومية وأتعابنا والإجمالي، مع قائمة المستندات. وبعد اعتمادكم ترفعونها في <a href="https://app.truthfulclearance.com" style="color:#0b1a3a;">تطبيقنا</a>.', 'أرسلوا التفاصيل', 'المعاملة: \nالعدد: '),
 ('05-price', f'سعر {TX}', f'سعر {TX}', 'السعر مفصول دائمًا:',
  [('الرسوم الحكومية', P('gov_fees') + ' درهم، تدفعونها للجهة مباشرة'), ('أتعاب تروثفل', P('our_fee') + ' درهم، لحساب الشركة'), ('الإجمالي', P('total') + ' درهم'), ('غير مشمول', P('exclusions'))],
  'يشمل مراجعة المستندات والتقديم والمتابعة حتى الإصدار. إن تغيرت رسوم الجهة نعلمكم قبل أي دفع.', 'تأكيد السعر على واتساب', 'أوافق على السعر'),
 ('06-have-pro', 'وقت الذروة علينا', 'عندكم PRO؟ ممتاز', 'لا نقترح استبداله. نسنده وقت الضغط:',
  [('مواسم التوظيف', 'حتى لا تتراكم الملفات على شخص واحد'), ('ملفات عاجلة', 'وتجديدات جماعية')],
  'جرّبونا بملف واحد عند أول ضغط.', 'أرسلوا ملفًا للتجربة', 'عندنا PRO ونرغب بتجربة ملف واحد'),
 ('07-cost', 'قارنوا بالأرقام', 'قارنوا الكلفة كاملة', 'الرسوم الحكومية هي نفسها في الحالتين.',
  [('موظف ثابت', 'راتب وتأشيرة وتأمين وإجازة ودوران'), ('تروثفل', 'أتعاب لكل معاملة، عند الحاجة فقط')],
  'أرسلوا معاملة واحدة، واحكموا من الرقم.', 'أرسلوا معاملة للتسعير', 'أرغب بتسعير معاملة'),
 ('08-later', 'متى موعد تجديدكم القادم؟', 'ليس الآن؟ تمام', 'نوقف المراسلة. وإن رغبتم، نذكّركم مرة واحدة قبل موعد تجديدكم القادم.',
  [], '', 'أرسلوا موعد التجديد', 'موعد التجديد القادم: '),
 ('09-call', 'اتصال 10 دقائق', 'عشر دقائق تكفي', 'نراجع معكم أقرب ملف عندكم. اقترحوا وقتين يناسبانكم.',
  [('الدوام', 'الاثنين – السبت، 9:00 – 4:00'), ('الهاتف', '<a href="tel:+971525949522" dir="ltr" style="color:#0b1a3a;text-decoration:none;">+971 52 594 9522</a>')],
  '', 'اقترحوا وقتًا على واتساب', 'الوقت المناسب للمكالمة: '),
 ('10-stopped', 'أوقفنا المراسلة', 'تم', 'أوقفنا المراسلة، ولن تصلكم رسائل أخرى منا.', [], 'شكرًا لوقتكم.', '', ''),
]
EN = [
 ('01-intro', f'Permits and residencies for {CO}', 'Your staff paperwork, handled', f'We noticed {SIG}. {CASE}',
  [('Permits and visas', 'New and renewals, plus WPS and establishment card'), ('Licence and notary', 'Licence amendments and notary work'), ('Price first', 'Government fees go to the authority; our fee is separate')],
  'Start with one transaction and judge us.', 'Message us on WhatsApp', 'I would like to know about your company services'),
 ('02-followup', f'Document checklist: {TX}', 'One missing document stalls the file', f'We check your {TX} documents before filing and list exactly what is missing.',
  [('Send the number', 'Staff joining or due for renewal'), ('Get the price', 'Government fees and our fee, shown apart')],
  '', 'Send the number on WhatsApp', 'Number of staff: '),
 ('03-close', f'Closing the loop — {CO}', 'We will not keep writing', 'If a permit, residency, renewal or licence change comes up, we are on WhatsApp.',
  [], 'Thank you for your time.', 'Save our WhatsApp', 'I need help with a transaction'),
 ('04-reply', 'What is your nearest transaction?', 'Thank you for replying', 'For an exact price, send us:',
  [('1. Transaction', 'The nearest one you have'), ('2. People', 'How many it covers')],
  'We reply with government fees, our fee, the total and the document list. Once you approve, upload them in <a href="https://app.truthfulclearance.com" style="color:#0b1a3a;">our app</a>.', 'Send the details', 'Transaction: \nPeople: '),
 ('05-price', f'Price: {TX}', f'Price: {TX}', 'Always shown apart:',
  [('Government fees', 'AED ' + P('gov_fees') + ', paid by you to the authority'), ('Truthful fee', 'AED ' + P('our_fee') + ', to the company account'), ('Total', 'AED ' + P('total')), ('Not included', P('exclusions'))],
  'Covers document review, filing and follow-up until issuance. If authority fees change, we tell you before any payment.', 'Confirm the price', 'I approve the price'),
 ('06-have-pro', 'Cover for your peak', 'You have a PRO? Good', 'We are not replacing them. We back them up:',
  [('Hiring peaks', 'So files do not queue behind one person'), ('Urgent files', 'And bulk renewals')],
  'Try us with one file at your next peak.', 'Send one trial file', 'We have a PRO and want to try one file'),
 ('07-cost', 'Compare the numbers', 'Compare the full cost', 'Government fees are the same either way.',
  [('Fixed hire', 'Salary, visa, insurance, leave, turnover'), ('Truthful', 'A fee per transaction, only when needed')],
  'Send one transaction and judge the number.', 'Send a transaction to price', 'I would like a price for a transaction'),
 ('08-later', 'When is your next renewal?', 'Not now? Understood', 'We will stop writing. If you wish, we will remind you once before your next renewal.',
  [], '', 'Send the renewal date', 'Next renewal date: '),
 ('09-call', 'A 10-minute call', 'Ten minutes is enough', 'We review your nearest file. Suggest two times that suit you.',
  [('Hours', 'Monday – Saturday, 9:00 – 16:00'), ('Phone', '<a href="tel:+971525949522" style="color:#0b1a3a;text-decoration:none;">+971 52 594 9522</a>')],
  '', 'Suggest a time on WhatsApp', 'A good time for the call: '),
 ('10-stopped', 'We have stopped', 'Done', 'We have stopped. You will not receive further messages from us.', [], 'Thank you for your time.', '', ''),
]

def page(lang, key, subject, head, lead, rows, note, button, prefill):
    ar = lang == 'ar'
    d, al = ('rtl', 'right') if ar else ('ltr', 'left')
    name = 'تروثفل لخدمات التخليص ذ.م.م' if ar else 'Truthful Clearance Services LLC'
    addr = 'القصيص بلازا، القصيص الصناعية 2، دبي' if ar else 'Al Qusais Plaza, Al Qusais Industrial Area 2, Dubai'
    why = 'وصلتكم لأن بريد شركتكم منشور رسميًا.' if ar else 'You received this because your company email is publicly listed.'
    stop = 'إلغاء المراسلة' if ar else 'Unsubscribe'
    hello = (f'السادة إدارة {CO}،' if ar else f'Dear {CO} team,')
    t = lambda style, body: f'<tr><td dir="{d}" align="{al}" style="{style}">{body}</td></tr>'
    body = t('padding:32px 28px 0;font-size:13px;color:#7b8494;', hello)
    body += t('padding:8px 28px 0;font-size:26px;line-height:1.45;font-weight:800;color:#0b1a3a;', head)
    body += f'<tr><td align="{al}" style="padding:14px 28px 0;"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td width="44" height="3" bgcolor="#c9a55c" style="font-size:0;line-height:0;">&nbsp;</td></tr></table></td></tr>'
    body += t('padding:16px 28px 0;font-size:16px;line-height:1.8;color:#374151;', lead)
    if rows:
        inner = ''.join(t(f'padding:14px 18px;{"border-top:1px solid #e3e6ec;" if i else ""}',
                          f'<div style="font-size:15px;font-weight:800;color:#0b1a3a;line-height:1.6;">{a}</div><div style="font-size:14px;color:#5b6472;line-height:1.7;">{b}</div>') for i, (a, b) in enumerate(rows))
        body += f'<tr><td style="padding:22px 20px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f8;border-radius:16px;border-collapse:separate;">{inner}</table></td></tr>'
    if note:
        body += t('padding:20px 28px 0;font-size:14px;line-height:1.8;color:#374151;', note)
    if button:
        body += f'<tr><td align="center" style="padding:26px 24px 0;"><a href="{WA}?text={quote(prefill)}" style="display:inline-block;background:#0b1a3a;color:#ffffff;font-size:15px;font-weight:800;text-decoration:none;padding:15px 34px;border-radius:28px;">{button}</a></td></tr>'
    body += '<tr><td height="32" style="font-size:0;line-height:0;">&nbsp;</td></tr>'
    link = 'color:#c3cee3;text-decoration:none;'
    foot = (f'<b style="color:#ffffff;font-size:13px;">{name}</b><br>{addr}<br>'
            f'<a href="https://truthfulclearance.com" style="{link}">truthfulclearance.com</a> · <a href="mailto:support@truthfulclearance.com" style="{link}">support@truthfulclearance.com</a><br>'
            f'<a href="{WA}" style="{link}">WhatsApp <span dir="ltr">+971 58 514 4005</span></a><br><br>'
            f'{why} <a href="mailto:support@truthfulclearance.com?subject=Unsubscribe" style="color:#c3cee3;">{stop}</a>')
    return (f'<!DOCTYPE html><html lang="{lang}" dir="{d}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{subject}</title></head>'
            f'<body style="margin:0;padding:0;background:#e9ebf0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#e9ebf0"><tr><td align="center">'
            f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="max-width:600px;font-family:Almarai,Tahoma,Arial,sans-serif;">'
            f'<tr><td align="center" bgcolor="#0b1a3a" style="padding:22px 12px;border-bottom:3px solid #c9a55c;"><img src="{LOGO}" width="72" height="72" alt="Truthful" style="display:block;border:0;"></td></tr>'
            f'{body}<tr><td dir="{d}" align="center" bgcolor="#0b1a3a" style="padding:22px 20px 26px;border-top:3px solid #c9a55c;font-size:11px;line-height:2;color:#c3cee3;">{foot}</td></tr>'
            '</table></td></tr></table></body></html>')

for lang, mails in (('ar', AR), ('en', EN)):
    for m in mails:
        (HERE / f'{m[0]}-{lang}.html').write_text(page(lang, *m), encoding='utf-8')
