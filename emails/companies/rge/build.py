"""Company journey on the owner's picked RGE templates (layout and colours only; our words, logo, app screens).
python3 build.py -> NN.html. Brevo variables {{ params.x }}. Nothing is sent or uploaded here.
6 is an office-visit invitation (Sendoso layout); companies with a PRO are not targeted.
Price variables (total, gov_fees, our_fee) carry their own unit, e.g. "1,000 درهم"."""
import pathlib, sys
from urllib.parse import quote
sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))
from build import FOOTER, LOGO, RAW  # approved journey footer, logo, app screenshots
LOGO = f'{RAW}logo-round.png'  # round transparent logo (docs/BRAND-LOGO.md)

HERE = pathlib.Path(__file__).parent
FOOTER = FOOTER.replace('كل معاملاتك في تطبيق واحد،<br>في مكان واحد.', 'إدارة معاملات شركتكم<br>من حساب واحد.')
assert 'من حساب واحد' in FOOTER
MAILTO = 'mailto:support@truthfulclearance.com?subject=Unsubscribe'
assert MAILTO in FOOTER
FOOTER = FOOTER.replace(MAILTO, '{{ unsubscribe }}')  # Brevo's one-click unsubscribe
# Fallbacks used when the sender passes no value. Our fee is the system price of work-permits:issue-permit
# (api/src/prices.generated.json: 100000 fils); government fees are only known after review.
DEFAULTS = {'company': 'شركتكم', 'transaction': 'تصريح العمل', 'our_fee': '1,000 درهم',
            'gov_fees': 'تُحدد بعد المراجعة', 'total': 'يُحدد بعد المراجعة', 'exclusions': 'يُحدد حسب حالة الطلب'}
# The company name comes from the Brevo contact list; the cost fields of email 05 come with the send.
P = lambda k: '{{ %s | default: "%s" }}' % ('contact.COMPANY_NAME' if k == 'company' else 'params.' + k, DEFAULTS[k])

def d(t, s=15, c='#222222', w=400, pad='0', a='right', extra=''):
    return f'<div dir="rtl" style="font-size:{s}px;font-weight:{w};color:{c};line-height:{1.45 if s >= 21 else 1.7};padding:{pad};text-align:{a};{extra}">{t}</div>'
def row(x, bg='#ffffff', pad='0 24px'):
    return f'<tr><td bgcolor="{bg}" style="background:{bg};padding:{pad};">{x}</td></tr>'
def tb(rows, st=''):
    return f'<table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;{st}">{rows}</table>'
def card(x, bg, pad='18px', r=12, st=''):
    return tb(f'<tr><td bgcolor="{bg}" style="background:{bg};border-radius:{r}px;padding:{pad};{st}">{x}</td></tr>')
def sp(h=20, bg='#ffffff'):
    return f'<tr><td height="{h}" bgcolor="{bg}" style="font-size:0;line-height:0;">&nbsp;</td></tr>'
def url(n):
    return f'https://app.truthfulclearance.com/?utm_source=brevo&utm_medium=email&utm_campaign=companies&utm_content={n}'
def wa(text):
    return f'https://wa.me/971585144005?text={quote(text)}'
def btn(text, href, bg, fg='#ffffff', r=30, block=False, border=None):
    w = 'display:block;' if block else 'display:inline-block;'
    return f'<a href="{href}" style="{w}background:{bg};color:{fg};border-radius:{r}px;border:1px solid {border or bg};padding:13px 30px;font-size:15px;font-weight:800;text-decoration:none;text-align:center;">{text}</a>'
def center(x, pad='4px 0'):
    return f'<div style="text-align:center;padding:{pad};">{x}</div>'
def walink(text='تواصلوا عبر واتساب', msg='أرغب بمعرفة خدمات الشركات'):
    return center(btn(text, wa(msg), '#ffffff', '#176b4a', 10, border='#176b4a'), '10px 0 0')
def logo(s=56, a='right'):
    m = {'right': '0 0 0 auto', 'center': '0 auto'}[a]
    return f'<img src="{LOGO}" width="{s}" height="{s}" alt="تروثفل" style="display:block;border:0;margin:{m};">'
def shot(n, st=''):
    return f'<img src="{RAW}app-{n}.jpg" width="100%" alt="تطبيق تروثفل" style="display:block;width:100%;height:auto;border-radius:14px;{st}">'
def cols(cells, va='top'):
    return tb('<tr>' + ''.join(f'<td width="{w}" valign="{va}" style="padding:0 5px;">{x}</td>' for w, x in cells) + '</tr>')

def page(subject, body, outer='#ffffff'):
    return ('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<title>{subject}</title><link href="https://fonts.googleapis.com/css2?family=Almarai:wght@400;700;800&display=swap" rel="stylesheet"></head>'
            f'<body style="margin:0;padding:0;background:{outer};"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="{outer}"><tr><td align="center">'
            '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;font-family:Almarai,Tahoma,Arial,sans-serif;">'
            f'{body}{FOOTER}</table></td></tr></table></body></html>')

M = {}
CTA = 'افتحوا حساب شركتكم'
HI = f'السادة إدارة {P("company")}،'
def add(name, subject, body, outer='#ffffff'):
    M[name] = (subject, page(subject, body, outer))

# Mobbin: white, small logo, numbered steps with grey picture frames, black pill
def step(n, title, pic, text):
    num = f'<td width="30" height="30" align="center" bgcolor="#f1f1f1" style="border-radius:15px;font-size:13px;font-weight:800;">{n}</td>'
    head = f'<table role="presentation" dir="rtl" cellpadding="0" cellspacing="0"><tr>{num}<td style="padding-right:10px;font-size:17px;font-weight:800;color:#111111;">{title}</td></tr></table>'
    frame = card(f'<div style="max-width:230px;margin:0 auto;">{shot(pic)}</div>', '#f2f2f2', '22px 18px', 16)
    return row(head, pad='22px 24px 12px') + row(frame) + row(d(text, 14, '#6f6f6f'), pad='12px 24px 4px')
dark = btn(CTA, url('01-intro'), '#111111', block=True)
add('01-mobbin', 'شريككم في إدارة معاملات الشركات',
    row(logo(44), pad='28px 24px 14px')
    + row(d('شريككم في إدارة<br>معاملات الشركات', 22, '#111111', 800, pad='0 0 12px') + d(HI, 15, '#111111', 800) + d('إذا كانت شركتكم تدير معاملات الموظفين دون مندوب متخصص، أو تبحث عن بديل أكثر مرونة، توفر تروثفل خدمات تخليص المعاملات في دبي عبر حساب موحد للشركات.', 15, '#6f6f6f', pad='0 0 16px') + dark)
    + step(1, 'حساب مخصص لشركتكم', 'companies', 'نظموا طلبات الشركة واطلعوا على حالة كل معاملة من مكان واحد.')
    + step(2, 'خدمات حسب احتياجكم', 'services', 'تصاريح العمل والإقامات وتجديد الرخص، مع فريق يتولى المتابعة وفق نطاق كل خدمة.')
    + step(3, 'قدموا الطلب إلكترونيًا', 'request', 'اطلعوا على تفاصيل التكلفة قبل الموافقة، وتابعوا الطلب حتى انتهاء إجراءاته.')
    + row(dark + walink(), pad='24px 24px 30px'))

# Copilot: pale sky hero with tiles, dark square button, three rows with input-box art (emails 2 and 11)
def prompt(n, q, title, text):
    art = card(card(d(q, 11, '#222222') + d('● ←', 11, '#1f1b1a', 800, a='left'), '#ffffff', '10px', 14, 'border:1px solid #dcebf3;'), '#e3f5fb', '16px 10px', 6)
    return row(cols((('46%', art), ('54%', d(f'{n}. {title}', 16, '#111111', 800) + d(text, 13, '#333333'))), 'middle'), pad='0 19px 16px')
def copilot(name, subject, hero, intro, over, strong, items):
    pic = f'<div style="max-width:240px;margin:0 auto;">{shot("companies")}</div>'
    top = d(hero, 27, '#111111', 800, a='center', pad='0 0 10px') + d(intro, 15, '#222222', a='center', pad='0 0 20px') + pic
    cta = center(btn(CTA, url(name), '#27211f', r=3))
    add(name, subject, row(logo(44), pad='18px 24px') + row(top, '#eef9fd', '28px 24px')
        + row(cta, pad='20px 24px') + row(d(over, 27, '#111111', a='center') + d(strong, 24, '#111111', 700, a='center'), pad='0 24px 20px')
        + ''.join(prompt(i, *x) for i, x in enumerate(items, 1)) + row(cta + walink(), pad='8px 24px 24px'))
copilot('02-copilot', 'مراجعة المستندات قبل التقديم', 'مراجعة المستندات<br>قبل التقديم',
    'نراجع الوثائق المطلوبة وفق نوع الخدمة ونوضح النواقص قبل تقديم الطلب، لتقليل إعادة العمل.', 'ثلاث نقاط أساسية', 'تحققوا منها قبل بدء المعاملة.',
    (('هل بيانات الهوية والجواز متطابقة؟', 'الاسم', 'قد يؤدي اختلاف البيانات إلى طلب تصحيح أو استكمال.'),
     ('هل صلاحية الجواز كافية للخدمة؟', 'الصلاحية', 'نتحقق من الصلاحية المطلوبة بحسب المعاملة.'),
     ('هل وثائق المنشأة سارية حيث تُطلب؟', 'ملف الشركة', 'نوضح الوثائق التي تحتاج إلى تحديث أو تجديد.')))
copilot('11-copilot', 'من التوظيف إلى الإقامة', 'من التوظيف<br>إلى الإقامة',
    'تخطيط معاملات الموظفين يبدأ بتحديد نوع التصريح والإقامة، والوثائق اللازمة لكل حالة. نسهل عليكم إدارة الطلبات ومتابعتها من التطبيق.', 'مسار معاملات الموظف', 'ثلاث خطوات لإدارة الطلب وفق نوع الخدمة.',
    (('تحديد نوع المعاملة', 'تصريح العمل', 'إصدار أو تجديد التصريح بحسب حالة الموظف والمنشأة.'),
     ('وثائق الموظف', 'الإقامة والهوية', 'تحديد الوثائق والإجراءات المطلوبة بحسب الحالة.'),
     ('متابعة حالة الطلب', 'إدارة الطلبات', 'تتبع الطلب والوثائق المطلوبة من حساب الشركة.')))

# Duolingo: centred logo, rounded 3D blue button, two tip rows split by hairlines
hr = row('<div style="border-top:2px solid #f0f0f0;font-size:0;">&nbsp;</div>')
duo = center(f'<a href="{url("03-first")}" style="display:inline-block;background:#007ab8;border-bottom:4px solid #00638f;border-radius:12px;color:#ffffff;font-weight:800;font-size:15px;text-decoration:none;padding:13px 32px;">{CTA}</a>', '8px 0')
def badge(t, bg):
    return f'<div style="width:96px;height:96px;line-height:96px;border-radius:48px;background:{bg};color:#ffffff;font-size:34px;font-weight:800;text-align:center;margin:0 auto;">{t}</div>'
add('03-duolingo', 'ابدؤوا بمعاملة واحدة',
    row(logo(96, 'center'), pad='30px 24px 6px') + row(d('ابدؤوا بمعاملة واحدة', 26, '#3c3c3c', 800, a='center') + d(HI + ' لا يتطلب تقييم خدماتنا نقل جميع معاملاتكم دفعة واحدة. اختاروا طلبًا قائمًا، واطلعوا على نطاق العمل والتكلفة قبل الموافقة.', 15, '#777777', a='center', pad='8px 14px 14px') + duo, pad='0 24px 24px') + hr
    + row(cols((('32%', badge('✓', '#ff9600')), ('68%', d('اختبروا الخدمة عمليًا', 17, '#3c3c3c', 800) + d('ابدؤوا بملف واحد لتقييم جودة المتابعة ووضوح الإجراءات.', 14, '#777777'))), 'middle'), pad='24px 19px') + hr
    + row(cols((('68%', d('شفافية التكلفة', 17, '#3c3c3c', 800) + d('تُعرض رسوم الجهة وأتعاب الخدمة بشكل منفصل، وتتابعون الطلب عبر التطبيق.', 14, '#777777')), ('32%', badge('AED', '#58cc02'))), 'middle'), pad='24px 19px')
    + row(duo + walink(), pad='4px 24px 30px'))

# Ticket Tailor: cream page, big title, colour blocks, indigo buttons
TT = '#3b3277'
def block(title, inner, bg):
    return row(card(d(title, 22, '#1f1b3a', 800, a='center', pad='0 0 14px') + inner, bg, '24px 18px', 22), '#f8f3ee', '0 12px 16px')
def item(t, x):
    return d(t, 15, '#1f1b3a', 800) + d(x, 13, '#333333', pad='2px 0 14px')
tt = center(btn(CTA, url('04-how'), TT, r=4))
add('04-ticket-tailor', 'آلية العمل مع شركتكم',
    row(cols((('72%', d('خدمات الشركات في دبي', 14, '#b8432f', 800) + d('آلية العمل<br>مع شركتكم', 28, '#1f1b3a', 800)), ('28%', logo(64, 'center'))), 'middle'), '#f8f3ee', '24px 19px')
    + row(d(HI + '<br>لتحديد نطاق الخدمة والتكلفة، نحتاج إلى نوع المعاملة وعدد الموظفين المعنيين وأي تفاصيل مرتبطة بالملف.', 14, '#1f1b3a'), '#f8f3ee', '0 24px 20px')
    + block('من الطلب إلى المتابعة', item('1. حددوا الخدمة', 'حددوا نوع المعاملة وعدد المعنيين بها.') + item('2. مراجعة وعرض تكلفة', 'نوضح المستندات والتكلفة وفق حالة الطلب.') + item('3. الموافقة وبدء الإجراءات', 'يبدأ التنفيذ بعد موافقتكم واستكمال المتطلبات.') + tt, '#ffe0a3')
    + block('أتعاب خدمات مختارة', d('تصريح عمل (إصدار أو تجديد): <b>1,000 درهم</b><br>إقامة جديدة: <b>1,000 درهم</b><br>تجديد إقامة: <b>414 درهم</b><br>تجديد الرخصة التجارية: <b>2,500 درهم</b>', 14, '#1f1b3a', a='center') + d('أتعاب الخدمة فقط؛ رسوم الجهات الحكومية منفصلة وتُدفع للجهة وفق الإجراء المعتمد.', 12, '#444444', a='center', pad='10px 0 0'), '#ffc9bd')
    + block('إدارة معاملاتكم من حساب واحد', f'<div style="max-width:210px;margin:0 auto 14px;">{shot("services")}</div>' + tt + walink(), '#b8d4ce'))

# Canopy: soft ivory, editorial hero, mint outlined buttons, alternating picture/text
MINT, IVORY = '#aee0d4', '#f7f4f1'
# Sent by the API for a real company quote (api/src/mail.ts), which passes its own link and wording
Q = lambda k, v: "{{ params.%s | default: '%s' }}" % (k, v)
mint = center(btn(Q('cta', CTA), Q('quote_url', url('05-price')), MINT, '#111111', 4, border='#111111'))
def alt(pic, title, text, pic_first=True):
    a, b = ('46%', shot(pic, 'border:1px solid #111111;border-radius:8px;')), ('54%', d(title, 17, '#111111', 800) + d(text, 13, '#222222', pad='8px 0 0'))
    return row(cols((a, b) if pic_first else (b, a), 'middle'), IVORY, '0 19px 18px')
add('05-canopy', f'عرض تكلفة {P("transaction")}',
    row(logo(52, 'center'), IVORY, '14px') + row(d('عرض تكلفة واضح<br>قبل الموافقة', 30, '#111111', 700, a='center') + d(f'تفصيل تكلفة {P("transaction")} وفق بيانات طلبكم، مع بيان الرسوم والأتعاب والاستثناءات.', 15, '#222222', a='center', pad='10px 0 18px') + mint + f'<div style="max-width:240px;margin:20px auto 0;">{shot("request")}</div>', '#ece5de', '30px 24px')
    + row(d('إجمالي العرض التقديري', 13, '#111111', a='center') + d(P('total'), 30, '#111111', 700, a='center'), IVORY, '26px 24px 8px')
    + row(card(d(f'رسوم الحكومة: <b>{P("gov_fees")}</b><br>تُدفع رسوم الجهة وفق آلية الدفع الرسمية الخاصة بالخدمة.', 14) + d(f'أتعاب تروثفل: <b>{P("our_fee")}</b><br>تُدفع لتروثفل وفق تعليمات الفاتورة.', 14, pad='12px 0 0') + d(f'لا يشمل: {P("exclusions")}', 12, '#555555', pad='12px 0 0'), '#ffffff', '18px', 8, 'border:1px solid #111111;'), IVORY, '8px 24px 24px')
    + alt('companies', 'نطاق أتعاب الخدمة', 'مراجعة المستندات والتقديم والمتابعة ضمن نطاق المعاملة، والقرار للجهة المختصة.')
    + alt('services', 'أي تعديل<br>في رسوم الجهة', 'نوضح أي تغيير في التكلفة قبل اعتماد الدفع.', False)
    + row(d(Q('cta_heading', 'ابدؤوا طلبكم عبر حساب الشركة'), 21, '#111111', 700, a='center', pad='0 0 14px') + mint + walink(), IVORY, '14px 24px 30px'), IVORY)

# Sendoso: teal rounded hero card, when/where columns, arrow list, dark teal pill
SD = '#1c4452'
def col2(k, v):
    return d(k, 11, '#6b7b80', 800) + d(v, 14, SD, 800)
def arrow(t):
    return row(d(f'<span style="color:#e8772e;font-weight:800;">←</span>&nbsp; {t}', 13, '#222222', extra='border-bottom:1px solid #ece7e1;', pad='0 0 9px'), pad='0 24px 9px')
add('06-sendoso', 'دعوة لزيارة مكتبنا',
    sp(12) + row(card(logo(56) + d('دعوة لزيارة مكتبنا', 12, '#9fd3df', 800, pad='22px 0 4px') + d('نراجع ملفكم معًا', 28, '#ffffff', 800) + d(HI + ' إن كنتم تفضلون النقاش<br>وجهًا لوجه، زورونا في المكتب. أحضروا أقرب معاملة، ونوضح لكم المتطلبات ونطاق الخدمة والتكلفة.', 14, '#e3eef0', pad='10px 0 0'), SD, '24px 20px', 14), pad='0 12px')
    + row(cols((('50%', col2('وقت الزيارة', '12:00 – 2:00 ظهرًا')), ('50%', col2('المكان', 'القصيص بلازا - دبي')))), pad='18px 19px')
    + row(d('ماذا نراجع معًا؟', 12, '#6b7b80', 800), pad='0 24px 10px') + arrow('المستندات المطلوبة لمعاملتكم') + arrow('رسوم الجهة وأتعابنا، كلٌّ على حدة') + arrow('خطوات العمل بعد موافقتكم') + arrow('مواعيد التجديد القادمة')
    + row(btn('احجزوا موعد الزيارة عبر واتساب', wa('أرغب بزيارة المكتب. اليوم المناسب: '), '#062c33', block=True) + center(btn(CTA, url('06-visit'), '#ffffff', SD, 30, border=SD), '10px 0 0'), pad='14px 24px 30px'))

# Chargebee: navy-teal top bar, orange headline, letter with a quote bar, signature
CB, OR = '#012a38', '#d62b00'
def para(t):
    return row(d(t, 15, '#55666d'), pad='0 28px 14px')
bar = cols((('50%', logo(44)), ('50%', d('من فريق خدمات الشركات', 12, '#8fe3f0', 800, a='left'))), 'middle')
add('07-chargebee', 'التكلفة الثابتة أم الخدمة عند الحاجة؟',
    sp(20, '#f8f9fa') + row(bar, CB, '14px 23px') + row(d('التكلفة الثابتة<br>أم الخدمة عند الحاجة؟', 25, OR, 800) + d('قارنوا التكلفة السنوية وفق حجم معاملاتكم الفعلي.', 15, '#55666d', pad='4px 0 14px') + '<div style="border-top:1px solid #e5e9ea;font-size:0;">&nbsp;</div>', pad='24px 28px 14px')
    + para(HI) + para('التكلفة الإجمالية للموظف المتفرغ لا تقف عند الراتب: معه المزايا والإقامة والتنقل والإجازات، بحسب طبيعة العمل وعقد التوظيف.')
    + row(card(d('بتقديرنا، تصل كلفة الموظف المتفرغ إلى نحو <b style="color:#012a38;">120,000 درهم سنويًا</b>، في أشهر الضغط وأشهر الهدوء سواء.', 15, '#55666d'), '#f8f9fa', '18px', 0, f'border-right:4px solid {OR};'), pad='4px 28px 18px')
    + para('مع تروثفل ترتبط الأتعاب بالخدمة المطلوبة. مثلًا: أتعاب إصدار إقامة أو تصريح عمل 1,000 درهم لكل خدمة، دون رسوم الجهة الحكومية.')
    + para('اختاروا الخدمة حسب احتياجكم، وقارنوا إجمالي أتعابها بتكلفة إدارة المعاملات داخليًا.')
    + row(center(btn(CTA, url('07-cost'), CB, r=6)) + walink(), pad='4px 28px 20px')
    + row(cols((('20%', logo(52)), ('80%', d('فريق تروثفل', 15, CB, 800) + d('تروثفل لخدمات التخليص، دبي', 13, '#55666d'))), 'middle'), pad='16px 23px 28px'), '#f8f9fa')

# Dwell: cream, green banner and route, big picture sections, outlined coral button
DW, GR, CR = '#b8432f', '#0a7a47', '#f5f0eb'
def ob(t, h):
    return center(btn(t, h, CR, DW, 4, border=DW))
def house(title, sub, pic, text):
    return row(d(title, 17, '#111111', 800, extra='border-bottom:1px solid #d9d2cb;') + d(sub, 13, '#111111', pad='6px 0 8px') + card(f'<div style="max-width:230px;margin:0 auto;">{shot(pic)}</div>', '#e9e2da', '20px', 0) + d(text, 14, '#111111', pad='14px 0 0'), CR, '22px 24px 14px')
stops = cols(tuple(('33%', d(n, 30, '#ffffff', 800, a='center') + d(t, 12, '#ffffff', 800, a='center')) for n, t in (('1', 'تحديد الموعد'), ('2', 'مراجعة المتطلبات'), ('3', 'اعتماد الطلب'))))
add('08-dwell', 'خططوا للتجديدات المقبلة',
    row(logo(56), CR, '14px 24px') + row(d('خططوا للتجديدات المقبلة', 27, '#ffffff', 800, a='center'), GR, '30px 12px')
    + row(d(HI + ' تنظيم مواعيد انتهاء الرخص والإقامات يساعد على التخطيط للمعاملات وتوزيع الموارد. يمكنكم التواصل معنا لتنسيق التجديد القادم.', 14, '#111111', pad='0 0 14px') + ob('راسلونا بالموعد على واتساب', wa('أقرب تجديد عندنا بتاريخ: ')), CR, '16px 24px') + row(stops, GR, '20px 8px')
    + house('تجديد الرخصة التجارية', 'أتعابنا 2,500 درهم', 'services', 'الأتعاب المذكورة لا تشمل رسوم الجهات الحكومية.')
    + house('تجديد الإقامة', 'أتعابنا 414 درهم', 'request', 'قدموا المستندات عبر حساب الشركة وتابعوا حالة الطلب.')
    + row(d('نطاق خدماتنا:', 15, '#111111', 800) + d('• توضيح التكلفة قبل الموافقة<br>• مراجعة المستندات<br>• متابعة إجراءات الطلب', 14, '#111111', pad='6px 0 16px') + ob(CTA, url('08-renew')) + walink(), CR, '10px 24px 30px'), CR)

# Stripe: grey page, white sheet, colour-shape banner, icon list in two groups, purple pill (emails 9 and 12)
ST, TX = '#5a52e8', '#425466'
def app_item(ch, bg, name, text):
    icon = f'<div style="width:54px;height:54px;line-height:54px;border-radius:12px;background:{bg};color:#ffffff;font-size:22px;font-weight:800;text-align:center;">{ch}</div>'
    return row(cols((('18%', icon), ('82%', d(name, 14, ST, 800) + d(text, 13, TX))), 'middle'), pad='0 27px 18px')
shapes = ''.join(f'<span style="display:inline-block;width:{w}px;height:{h}px;background:{c};border-radius:8px;margin:0 2px;vertical-align:bottom;"></span>' for w, h, c in ((34, 44, '#80e9ff'), (34, 70, '#ffbb00'), (34, 96, ST)))
def stripe(name, subject, hero, intro, heading, items, first, second, wa_end=''):
    add(name, subject, sp(24, '#f6f9fc') + row(logo(56), pad='26px 32px 18px') + row(cols((('60%', d(hero, 23, '#0a2540', 800, '0 32px 6px 0')), ('40%', f'<div style="text-align:left;">{shapes}</div>')), 'bottom'), '#f6f9fc', '20px 0 0 0')
        + row(d(HI + '<br>' + intro, 14, TX), pad='22px 32px') + row(d(heading, 14, TX, 800), pad='0 32px 14px')
        + ''.join(app_item(str(i), bg, *x) for i, (bg, x) in enumerate(zip((ST, '#0a2540', '#007a5a'), items), 1))
        + row(d('خدمات الشركات', 14, TX, 800), pad='6px 32px 14px') + app_item('✓', '#f5a300', 'تصاريح العمل', 'إصدار وتجديد.') + app_item('✓', '#e4695b', 'الإقامات', 'جديدة وتجديد.') + app_item('✓', '#1f8fbf', 'الرخص', 'تجديد وتعديل.')
        + row(center(first), pad='6px 32px 20px') + row(card(f'<div style="max-width:220px;margin:0 auto;">{shot("companies")}</div>', '#f6f9fc', '20px', 0), pad='0 32px')
        + row(second + wa_end + d('فريق تروثفل', 14, TX, pad='14px 0 0'), pad='18px 32px 28px'), '#f6f9fc')
stripe('09-stripe', 'مكالمة تعريفية من 10 دقائق', 'مكالمة تعريفية<br>من 10 دقائق',
    'ناقشوا مع فريقنا أقرب معاملة لشركتكم لنوضح نطاق الخدمة والخطوات وتقدير التكلفة. اقترحوا موعدًا مناسبًا عبر واتساب، ويؤكد الفريق توافره.', 'ماذا نناقش؟',
    (('المستندات', 'الوثائق اللازمة بحسب نوع الخدمة.'), ('السعر', 'تفصيل رسوم الجهة وأتعاب الخدمة.'), ('الخطوات', 'ترتيب الخطوات بعد اعتماد الطلب.')),
    btn('اطلبوا موعد مكالمة عبر واتساب', wa('أرغب بمكالمة 10 دقائق. الوقت المناسب: '), ST), center(btn(CTA, url('09-call'), ST, r=4)), walink())
stripe('12-stripe', 'معاملات شركتكم في مكان واحد', 'معاملات شركتكم<br>في مكان واحد',
    'اجمعوا طلبات شركتكم في حساب مخصص، بدل توزيع المعلومات بين المحادثات والملفات. اختاروا الخدمة وقدموا الطلب وتابعوا حالته عبر التطبيق.', 'ماذا يقدم لكم الحساب؟',
    (('تقديم الطلب', 'اختيار الخدمة وإرفاق الوثائق المطلوبة.'), ('تفاصيل التكلفة', 'الاطلاع على الرسوم والأتعاب قبل اعتماد الطلب.'), ('متابعة المعاملة', 'متابعة المعاملة بعد اعتماد الطلب.')),
    btn(CTA, url('12-one'), ST), walink())

# Customer.io: white card on grey, colour banner with a pill, short letter, sign-off
CI = '#00323f'
add('10-customer-io', 'تم إلغاء الاشتراك',
    sp(20, '#f4f4f4') + row(logo(48), pad='14px 24px')
    + row(center('<span style="display:inline-block;background:#59003a;color:#ffffff;border-radius:40px;padding:18px 34px;font-size:18px;font-weight:800;">تم إلغاء الاشتراك</span>'), '#b8698f', '52px 12px')
    + row(d(HI, 15) + d('تم إلغاء اشتراككم في رسائل تروثفل التسويقية. لن تُرسل إليكم رسائل تسويقية أخرى ما لم تختاروا الاشتراك مجددًا.', 15, pad='14px 0 0') + d('لا يلزم اتخاذ أي إجراء', 21, CI, 800, pad='20px 0 6px')
          + d('نشكركم على وقتكم ونحترم تفضيلات التواصل الخاصة بكم.', 15) + d('للاستفسارات المتعلقة بخدمة قائمة، يمكنكم التواصل مع فريق الدعم:', 15, pad='14px 0 0') + walink('تواصلوا مع الدعم عبر واتساب', 'مرحبًا، لدي استفسار عن خدمة قائمة') + d('مع التقدير،', 15, pad='18px 0 12px')
          + cols((('22%', logo(64)), ('78%', d('فريق تروثفل', 16, CI, 800) + d('تروثفل لخدمات التخليص', 13, '#444444'))), 'middle'), pad='28px 32px 34px'), '#f4f4f4')

for name, (_, html) in M.items():
    (HERE / f'{name}.html').write_text(html)
