"""Company journey on the owner's picked RGE templates (layout and colours only; our words, logo, app screens).
python3 build.py -> NN.html. Brevo variables {{ params.x }}. Nothing is sent or uploaded here.
6 (has a PRO) is left out: companies with a PRO are not targeted."""
import pathlib, sys
from urllib.parse import quote
sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))
from build import FOOTER, LOGO, RAW  # approved journey footer, logo, app screenshots

HERE = pathlib.Path(__file__).parent
P = lambda k: '{{ params.%s }}' % k

def d(t, s=15, c='#222222', w=400, pad='0', a='right', extra=''):
    return f'<div dir="rtl" style="font-size:{s}px;font-weight:{w};color:{c};line-height:1.7;padding:{pad};text-align:{a};{extra}">{t}</div>'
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
def walink(c, text='أو راسلونا واتساب'):
    return center(f'<a href="{wa("أرغب بمعرفة خدمات الشركات")}" style="color:{c};font-size:13px;font-weight:800;">{text}</a>', '12px 0 0')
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

# 1 Mobbin: white, small logo, numbered steps each with a grey picture frame, black pill
def step(n, title, pic, text):
    num = f'<td width="30" height="30" align="center" bgcolor="#f1f1f1" style="border-radius:15px;font-size:13px;font-weight:800;">{n}</td>'
    head = f'<table role="presentation" dir="rtl" cellpadding="0" cellspacing="0"><tr>{num}<td style="padding-right:10px;font-size:17px;font-weight:800;color:#111111;">{title}</td></tr></table>'
    frame = card(f'<div style="max-width:230px;margin:0 auto;">{shot(pic)}</div>', '#f2f2f2', '22px 18px', 16)
    return row(head, pad='22px 24px 12px') + row(frame) + row(d(text, 14, '#6f6f6f'), pad='12px 24px 4px')
M['01-mobbin'] = ('توظّفون؟ خلّوا المعاملات علينا', page('توظّفون؟ خلّوا المعاملات علينا',
    row(logo(44), pad='28px 24px 14px')
    + row(d(f'السادة إدارة {P("company")}،', 16, '#111111', 800) + d(f'لاحظنا {P("need_signal")}. كل موظف جديد يعني تصريح عمل وإقامة ومواعيد تجديد. من هنا تبدأون:', 16, '#6f6f6f'))
    + step(1, 'افتحوا حساب الشركة', 'home', 'حساب واحد لمعاملات شركتكم، من الجوال أو الكمبيوتر.')
    + step(2, 'اختاروا الخدمة', 'services', 'تصاريح العمل والإقامات والتجديدات والرخص، بدل موظف PRO ثابت.')
    + step(3, 'أرسلوا الطلب', 'request', 'السعر واضح قبل البدء، وتتابعون حالة المعاملة حتى صدورها.')
    + row(btn('افتحوا حساب شركتكم', url('01-intro'), '#111111', block=True) + walink('#111111'), pad='24px 24px 30px')))

# 2 Copilot: pale sky hero with tiles, dark square button, "3 things" rows with input-box art
def prompt(n, q, title, text):
    art = card(card(d(q, 11, '#222222') + d('● ←', 11, '#1f1b1a', 800, a='left'), '#ffffff', '10px', 14, 'border:1px solid #dcebf3;'), '#e3f5fb', '16px 10px', 6)
    return row(cols((('46%', art), ('54%', d(f'{n}. {title}', 16, '#111111', 800) + d(text, 13, '#333333'))), 'middle'), pad='0 19px 22px')
tiles = cols((('28%', shot('home', 'border:6px solid #7fc8f8;')), ('44%', d('مستندات كاملة<br>من أول مرة', 25, '#111111', 800, a='center')), ('28%', shot('request', 'border:6px solid #a5e075;'))), 'middle')
M['02-copilot'] = ('مستند واحد ناقص يوقف المعاملة', page('مستند واحد ناقص يوقف المعاملة',
    row(logo(44), pad='18px 24px') + row(tiles + d('نراجع مستنداتكم قبل التقديم ونرسل لكم قائمة دقيقة بالناقص.', 14, '#222222', a='center', pad='14px 8px 0'), '#eef9fd', '24px 12px')
    + row(center(btn('ابدؤوا المعاملة', url('02-docs'), '#27211f', r=3)), pad='18px 24px 30px')
    + row(d('جاهزين تبدأون؟', 28, '#111111', 400, a='center') + d('راجعوا هذه الثلاثة أولًا.', 26, '#111111', 700, a='center'), pad='0 24px 26px')
    + prompt(1, 'هل الاسم في الجواز يطابق الهوية؟', 'الاسم', 'اختلاف حرف واحد قد يوقف الملف.')
    + prompt(2, 'هل الجواز ساري لمدة كافية؟', 'الصلاحية', 'نراجع تواريخ المستندات قبل التقديم.')
    + prompt(3, 'هل الرخصة وبطاقة المنشأة ساريتان؟', 'ملف الشركة', 'ننبهكم لما يحتاج تجديدًا قبل أن نبدأ.')
    + row(center(btn('افتحوا حساب شركتكم', url('02-docs'), '#27211f', r=3)) + walink('#27211f'), pad='6px 24px 30px')))

# 3 Duolingo: centred logo and line art, rounded 3D blue button, two tip rows split by hairlines
hr = row('<div style="border-top:2px solid #f0f0f0;font-size:0;">&nbsp;</div>')
def duo(t, u='03-close'):
    return center(f'<a href="{url(u)}" style="display:inline-block;background:#1cb0f6;border-bottom:4px solid #1899d6;border-radius:12px;color:#ffffff;font-weight:800;font-size:15px;text-decoration:none;padding:13px 52px;">{t}</a>', '8px 0')
def badge(t, bg):
    return f'<div style="width:96px;height:96px;line-height:96px;border-radius:48px;background:{bg};color:#ffffff;font-size:34px;font-weight:800;text-align:center;margin:0 auto;">{t}</div>'
M['03-duolingo'] = ('لن نزعجكم مرة ثانية', page('لن نزعجكم مرة ثانية',
    row(logo(96, 'center'), pad='30px 24px 6px') + row(d('بابنا مفتوح', 26, '#3c3c3c', 800, a='center') + d(f'{P("company")}، لن نكرر المراسلة. متى احتجتم تصريحًا أو إقامة أو تجديدًا، نحن موجودون.', 15, '#777777', a='center', pad='8px 14px 14px') + duo('افتحوا حسابًا'), pad='0 24px 24px') + hr
    + row(cols((('32%', badge('✓', '#ff9600')), ('68%', d('نصيحة: ابدؤوا بمعاملة واحدة', 17, '#3c3c3c', 800) + d('جرّبوا الخدمة بملف واحد واحكموا بأنفسكم.', 14, '#777777'))), 'middle'), pad='24px 19px') + hr
    + row(cols((('68%', d('السعر قبل البدء', 17, '#3c3c3c', 800) + d('رسوم الحكومة وأتعابنا كلٌّ في سطر، وتتابعون المعاملة من التطبيق.', 14, '#777777')), ('32%', badge('AED', '#58cc02'))), 'middle'), pad='24px 19px')
    + row(duo('ابدؤوا الآن') + walink('#1899d6'), pad='4px 24px 30px')))

# 4 Ticket Tailor: cream page, big title, wavy colour blocks, indigo buttons
TT = '#3b3277'
def block(title, inner, bg):
    return row(card(d(title, 23, '#1f1b3a', 800, a='center', pad='0 0 14px') + inner, bg, '24px 18px', 22), '#f8f3ee', '0 12px 16px')
def item(t, x, b):
    return d(t, 15, '#1f1b3a', 800) + d(x, 13, '#333333', pad='2px 0 8px') + f'<div style="text-align:right;border-bottom:2px solid #1f1b3a;padding-bottom:14px;margin-bottom:14px;">{btn(b, url("04-reply"), TT, r=4)}</div>'
M['04-ticket-tailor'] = ('شكرًا لردكم: هذا ما نحتاجه', page('شكرًا لردكم: هذا ما نحتاجه',
    row(cols((('72%', d('شكرًا لردكم', 14, '#d4614f', 800) + d('دليلكم للبدء', 30, '#1f1b3a', 800)), ('28%', logo(64, 'center'))), 'middle'), '#f8f3ee', '24px 19px')
    + row(d(f'السادة إدارة {P("company")}،<br>حتى نعطيكم سعرًا دقيقًا: ما أقرب معاملة عندكم، وكم شخصًا تشمل؟', 14, '#1f1b3a'), '#f8f3ee', '0 24px 20px')
    + block('كيف نبدأ؟', item('1. أرسلوا المعاملة', 'النوع وعدد الأشخاص.', 'أرسلوا الطلب') + item('2. يصلكم السعر', 'مع قائمة المستندات المطلوبة.', 'افتحوا الحساب') + item('3. توافقون ونبدأ', 'ولا نبدأ قبل موافقتكم.', 'تابعوا من التطبيق'), '#ffe0a3')
    + block('أتعابنا على معاملات شائعة', d('تصريح عمل (إصدار أو تجديد): <b>1,000 درهم</b><br>إقامة جديدة: <b>1,000 درهم</b><br>تجديد إقامة: <b>414 درهم</b><br>تجديد الرخصة التجارية: <b>2,500 درهم</b>', 14, '#1f1b3a', a='center') + d('رسوم الحكومة منفصلة وتدفع للجهة مباشرة.', 12, '#555555', a='center', pad='10px 0 0'), '#ffc9bd')
    + block('كل شيء في التطبيق', f'<div style="max-width:210px;margin:0 auto 14px;">{shot("services")}</div>' + center(btn('افتحوا حساب شركتكم', url('04-reply'), TT, r=4)) + walink(TT), '#b8d4ce')))

# 5 Canopy: soft ivory, editorial hero, mint outlined buttons, alternating picture/text
MINT, IVORY = '#aee0d4', '#f7f4f1'
def cbtn(t):
    return center(btn(t, url('05-price'), MINT, '#111111', 4, border='#111111'))
def alt(pic, title, text, pic_first=True):
    a, b = ('46%', shot(pic, 'border:1px solid #111111;border-radius:8px;')), ('54%', d(title, 17, '#111111', 800) + d(text, 13, '#222222', pad='8px 0 0'))
    return row(cols((a, b) if pic_first else (b, a), 'middle'), IVORY, '0 19px 18px')
M['05-canopy'] = (f'سعر {P("transaction")} لشركتكم', page(f'سعر {P("transaction")} لشركتكم',
    row(logo(52, 'center'), IVORY, '14px') + row(d('تعرفون الكلفة<br>قبل أن نبدأ', 32, '#111111', 700, a='center') + d(f'سعر {P("transaction")} مفصول، بلا مبالغ مخفية.', 15, '#222222', a='center', pad='10px 0 18px') + cbtn('اطلبوا المعاملة') + f'<div style="max-width:240px;margin:20px auto 0;">{shot("request")}</div>', '#ece5de', '30px 24px')
    + row(d('تفاصيل السعر', 13, '#111111', a='center') + d(f'{P("total")} درهم', 34, '#111111', 700, a='center'), IVORY, '26px 24px 8px')
    + row(card(d(f'رسوم الحكومة: <b>{P("gov_fees")} درهم</b><br>تدفعونها للجهة مباشرة برابطها الرسمي، ولا نستلمها.', 14) + d(f'أتعاب تروثفل: <b>{P("our_fee")} درهم</b><br>تحوّل لحساب الشركة.', 14, pad='12px 0 0') + d(f'لا يشمل: {P("exclusions")}', 12, '#666666', pad='12px 0 0'), '#ffffff', '18px', 8, 'border:1px solid #111111;'), IVORY, '8px 24px 24px')
    + alt('home', 'ما يشمله السعر', 'مراجعة المستندات والتقديم والمتابعة حتى الصدور.')
    + alt('services', 'إن تغيّرت رسوم الجهة', 'نعلمكم قبل أي دفع.', False)
    + row(d('معاملتكم على بُعد طلب واحد', 22, '#111111', 700, a='center', pad='0 0 14px') + cbtn('افتحوا حساب شركتكم') + walink('#111111'), IVORY, '14px 24px 30px'), IVORY))

# 7 Chargebee: navy-teal top bar, orange headline, founder letter with a quote bar, signature
CB, OR = '#012a38', '#ff3300'
def para(t):
    return row(d(t, 15, '#55666d'), pad='0 28px 14px')
bar = cols((('50%', logo(44)), ('50%', d('رسالة من فريق تروثفل', 12, '#8fe3f0', 800, a='left'))), 'middle')
M['07-chargebee'] = ('كم يكلف الموظف الثابت فعلًا؟', page('كم يكلف الموظف الثابت فعلًا؟',
    sp(20, '#f8f9fa') + row(bar, CB, '14px 23px') + row(d('الغالي ليس الأتعاب', 26, OR, 800) + d('قارنوا كلفة سنة كاملة، لا كلفة معاملة واحدة.', 15, '#55666d', pad='4px 0 14px') + '<div style="border-top:1px solid #e5e9ea;font-size:0;">&nbsp;</div>', pad='24px 28px 14px')
    + para(f'السادة إدارة {P("company")}،') + para('حين توظفون شخصًا ثابتًا للمعاملات، لا تدفعون راتبًا فقط. معه إقامة وإجازات، وربما سيارة وبترول وسالك، ثم البحث عن بديل إن ترك العمل.')
    + row(card(d('بتقديرنا، تتجاوز كلفته <b style="color:#012a38;">120,000 درهم سنويًا</b>، في أشهر الضغط وأشهر الهدوء سواء.', 15, '#55666d', extra='font-style:italic;'), '#f8f9fa', '18px', 0, f'border-right:4px solid {OR};'), pad='4px 28px 18px')
    + para('معنا تدفعون وقت الحاجة فقط. مثلًا: إصدار إقامة أو تصريح عمل أتعابه 1,000 درهم، والرسوم الحكومية تدفعونها للجهة في الحالتين.') + para('ولا يلزمكم باقة: معاملة بمعاملة. ابدؤوا بواحدة، وقارنوا الرقم بأنفسكم.')
    + row(d(f'<a href="{url("07-cost")}" style="color:{OR};font-weight:800;">افتحوا حساب شركتكم</a> &nbsp;أو&nbsp; <a href="{wa("أرغب بمقارنة الكلفة")}" style="color:{OR};font-weight:800;">راسلونا واتساب</a>', 16), pad='4px 28px 20px')
    + row(cols((('20%', logo(52)), ('80%', d('فريق تروثفل', 15, CB, 800) + d('تروثفل لخدمات التخليص، دبي', 13, '#55666d'))), 'middle'), pad='16px 23px 28px'), '#f8f9fa'))

# 8 Dwell: cream, coral logo side, green banner + route, big picture sections, outlined coral button
DW, GR, CR = '#e4695b', '#0c9157', '#f5f0eb'
def ob(t, h):
    return f'<div style="text-align:right;">{btn(t, h, CR, DW, 4, border=DW)}</div>'
def house(title, sub, pic, text):
    return row(d(title, 17, '#111111', 800, extra='border-bottom:1px solid #d9d2cb;') + d(sub, 13, '#111111', pad='6px 0 8px') + card(f'<div style="max-width:230px;margin:0 auto;">{shot(pic)}</div>', '#e9e2da', '20px', 0) + d(text, 14, '#111111', pad='14px 0 0'), CR, '12px 24px 14px')
stops = cols(tuple(('33%', d(n, 30, '#ffffff', 800, a='center') + d(t, 12, '#ffffff', 800, a='center')) for n, t in (('1', 'نسجل الموعد'), ('2', 'نذكّركم مرة'), ('3', 'تقررون'))))
M['08-dwell'] = ('متى أقرب تجديد عندكم؟', page('متى أقرب تجديد عندكم؟',
    row(d(logo(56), pad='0'), CR, '14px 24px') + row(d('مش هلأ؟ تمام', 34, '#ffffff', 800, a='center'), GR, '30px 12px')
    + row(d(f'{P("company")}، لن نستعجلكم. أخبرونا فقط متى أقرب تجديد رخصة أو دفعة إقامات، ونذكّركم قبله مرة واحدة إن رغبتم.', 14, '#111111', pad='0 0 14px') + ob('أرسلوا الموعد', wa('أقرب تجديد عندنا بتاريخ: ')), CR, '16px 24px') + row(stops, GR, '20px 8px')
    + house('تجديد الرخصة التجارية', 'أتعابنا 2,500 درهم', 'services', 'رسوم الحكومة منفصلة وتدفع للجهة مباشرة.')
    + house('تجديد الإقامة', 'أتعابنا 414 درهم', 'request', 'أرسلوا المستندات من التطبيق وتابعوا الحالة.')
    + row(d('مع كل معاملة:', 15, '#111111', 800) + d('• سعر قبل البدء<br>• مراجعة المستندات<br>• متابعة حتى الصدور', 14, '#111111', pad='6px 0 16px') + ob('افتحوا حساب شركتكم', url('08-later')), CR, '10px 24px 30px'), CR))

# 9 Stripe: grey page, white sheet, colour-shape banner, icon list in two groups, purple pill
ST, TX = '#635bff', '#425466'
def app_item(ch, bg, name, text):
    icon = f'<div style="width:54px;height:54px;line-height:54px;border-radius:12px;background:{bg};color:#ffffff;font-size:22px;font-weight:800;text-align:center;">{ch}</div>'
    return row(cols((('18%', icon), ('82%', d(name, 14, ST, 800) + d(text, 13, TX))), 'middle'), pad='0 27px 18px')
shapes = ''.join(f'<span style="display:inline-block;width:{w}px;height:{h}px;background:{c};border-radius:8px;margin:0 2px;vertical-align:bottom;"></span>' for w, h, c in ((34, 44, '#80e9ff'), (34, 70, '#ffbb00'), (34, 96, ST)))
M['09-stripe'] = ('10 دقائق على أقرب ملف عندكم', page('10 دقائق على أقرب ملف عندكم',
    sp(24, '#f6f9fc') + row(logo(56), pad='26px 32px 18px') + row(cols((('60%', d("مكالمة 10 دقائق", 25, "#0a2540", 800, "0 32px 6px 0")), ('40%', f'<div style="text-align:left;">{shapes}</div>')), 'bottom'), '#f6f9fc', '20px 0 0 0')
    + row(d(f'السادة إدارة {P("company")}،<br>نراجع معكم أقرب ملف ونوضح الخطوات والكلفة. اقترحوا وقتين، الاثنين–السبت من 9 صباحًا إلى 4 مساءً.', 14, TX), pad='22px 32px')
    + row(d('نراجع معكم.', 14, TX, 800), pad='0 32px 14px') + app_item('1', ST, 'المستندات', 'الناقص منها قبل التقديم.') + app_item('2', '#0a2540', 'السعر', 'رسوم الحكومة وأتعابنا، كلٌّ في سطر.') + app_item('3', '#00a37a', 'الخطوات', 'ماذا يحدث بعد موافقتكم.')
    + row(d('ونعالج لكم.', 14, TX, 800), pad='6px 32px 14px') + app_item('✓', '#f5a300', 'تصاريح العمل', 'إصدار وتجديد.') + app_item('✓', '#e4695b', 'الإقامات', 'جديدة وتجديد.') + app_item('✓', '#1f8fbf', 'الرخص', 'تجديد وتعديل.')
    + row(center(btn('احجزوا المكالمة', wa('أرغب بمكالمة 10 دقائق. الوقتان المناسبان: '), ST)), pad='6px 32px 20px') + row(card(f'<div style="max-width:220px;margin:0 auto;">{shot("home")}</div>', '#f6f9fc', '20px', 0), pad='0 32px')
    + row(d(f'أو <a href="{url("09-call")}" style="color:{ST};">افتحوا حساب شركتكم</a> وابدؤوا مباشرة.<br>— فريق تروثفل', 14, TX), pad='18px 32px 28px'), '#f6f9fc'))

# 10 Customer.io: white card on grey, colour banner with a pill, short letter, sign-off
CI = '#00323f'
M['10-customer-io'] = ('تم إيقاف المراسلة', page('تم إيقاف المراسلة',
    sp(20, '#f4f4f4') + row(logo(48), pad='14px 24px')
    + row(center('<span style="display:inline-block;background:#59003a;color:#ffffff;border-radius:40px;padding:18px 34px;font-size:18px;font-weight:800;">✉&nbsp; تم إيقاف المراسلة</span>'), '#b8698f', '52px 12px')
    + row(d(f'السادة إدارة {P("company")}،', 15) + d('<b>أوقفنا المراسلة، ولن تصلكم رسائل أخرى منا.</b>', 15, pad='14px 0 0') + d('ماذا يعني ذلك لكم؟', 21, CI, 700, pad='20px 0 6px')
          + d('لا تحتاجون إلى أي خطوة. شكرًا لوقتكم.', 15) + d(f'إن احتجتمونا لاحقًا، فواتساب الشركة: <a href="{wa("مرحبًا")}" style="color:{CI};font-weight:800;" dir="ltr"><span style="white-space:nowrap;">+971 58 514 4005</span></a>', 15, pad='14px 0 0') + d('مع التقدير،', 15, pad='18px 0 12px')
          + cols((('22%', logo(64)), ('78%', d('فريق تروثفل', 16, CI, 800) + d('تروثفل لخدمات التخليص', 13, '#444444'))), 'middle'), pad='28px 32px 34px'), '#f4f4f4'))

for name, (_, html) in M.items():
    (HERE / f'{name}.html').write_text(html)
