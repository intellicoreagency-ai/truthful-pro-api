"""Company outreach emails (Arabic). python3 build.py -> NN-ar.html. Variables: Brevo {{ params.x }}.
Fees come from Drive TRUTHFUL-Pricing-App-Matched-2026.xlsx. PRO cost is the owner's estimate. Nothing is sent here."""
import pathlib
from urllib.parse import quote

HERE = pathlib.Path(__file__).parent
RAW = 'https://raw.githubusercontent.com/intellicoreagency-ai/truthful-pro-api/design/email-journey-v3/emails/companies/img/'
LOGO = 'https://img.mailinblue.com/12673796/images/rnb/original/6b3163759fe0467731aa4551.png'
NAVY, GOLD, INK, MUTE, SOFT = '#0b1a3a', '#c9a55c', '#191523', '#6b6778', '#f0f4f8'
CO, SIG = '{{ params.company }}', '{{ params.need_signal }}'

def div(text, size=14, color=INK, weight=400, pad='0', align='center', extra=''):
    return f'<div dir="rtl" style="font-size:{size}px;font-weight:{weight};color:{color};line-height:1.7;padding:{pad};text-align:{align};{extra}">{text}</div>'
def row(inner, bg='#ffffff', pad='0 22px'):
    return f'<tr><td bgcolor="{bg}" style="background:{bg};padding:{pad};">{inner}</td></tr>'
def table(cells, extra=''):
    return f'<table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;{extra}">{cells}</table>'
def box(inner, bg=SOFT, pad='16px', border=''):
    return table(f'<tr><td bgcolor="{bg}" style="background:{bg};border-radius:16px;padding:{pad};{border}">{inner}</td></tr>')
def gap(h=18, bg='#ffffff'):
    return f'<tr><td height="{h}" bgcolor="{bg}" style="font-size:0;line-height:0;">&nbsp;</td></tr>'

def buttons(n, primary='افتحوا حساب شركتكم', wa='أرغب بمعرفة خدمات الشركات'):
    app = f'https://app.truthfulclearance.com/?utm_source=brevo&utm_medium=email&utm_campaign=companies&utm_content={n}'
    pill = 'display:inline-block;border-radius:28px;font-size:15px;font-weight:800;text-decoration:none;padding:14px 34px;'
    out = f'<a href="{app}" style="{pill}background:{NAVY};color:#ffffff;">{primary}</a>' if primary else ''
    out += f'<div style="height:10px;line-height:10px;font-size:0;">&nbsp;</div><a href="https://wa.me/971585144005?text={quote(wa)}" style="{pill}background:#25d366;color:#ffffff;">WhatsApp</a>'
    return gap(24) + row(f'<div style="text-align:center;">{out}</div>') + gap(26)

# the approved customer-journey footer
FOOTER = (f'<tr><td bgcolor="{NAVY}" style="background:{NAVY};border-top:3px solid {GOLD};padding:14px 12px 22px;">'
    + div('كل معاملاتك في تطبيق واحد،<br>في مكان واحد.', 14, '#ffffff', 800) + div('تروثفل لخدمات التخليص ذ.م.م', 12, '#ffffff', 800, '12px 0 0')
    + div('<a href="https://www.google.com/maps/search/?api=1&amp;query=Al+Qusais+Plaza+Dubai" style="color:#c3cee3;text-decoration:none;">القصيص بلازا - دبي</a>', 11, '#c3cee3')
    + div('<a href="https://truthfulclearance.com/privacy" style="color:#c3cee3;text-decoration:none;">سياسة الخصوصية</a> &nbsp;·&nbsp; <a href="mailto:support@truthfulclearance.com?subject=Unsubscribe" style="color:#c3cee3;text-decoration:none;">إلغاء الاشتراك</a>', 11, '#c3cee3')
    + div('<a href="mailto:support@truthfulclearance.com" style="color:#c3cee3;text-decoration:none;">support@truthfulclearance.com</a>', 11, '#c3cee3', 700) + '</td></tr>')

def page(title, body):
    head = (f'<tr><td align="center" bgcolor="{NAVY}" style="background:{NAVY};border-bottom:3px solid {GOLD};padding:20px 12px 14px;">'
            f'<img src="{LOGO}" width="72" height="72" alt="Truthful" style="display:block;border:0;margin:0 auto;">' + div('تروثفل لخدمات التخليص ذ.م.م', 13, '#ffffff', 800, '8px 0 0') + '</td></tr>')
    return (f'<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title}</title><link href="https://fonts.googleapis.com/css2?family=Almarai:wght@400;700;800&display=swap" rel="stylesheet"></head>'
            f'<body style="margin:0;padding:0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">'
            f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="max-width:600px;background:#ffffff;font-family:Almarai,Tahoma,Arial,sans-serif;">'
            f'{head}{body}{FOOTER}</table></td></tr></table></body></html>')

def shot(name, w='100%'):
    return f'<img src="{RAW}app-{name}.jpg" width="{w}" alt="تطبيق تروثفل" style="display:block;width:{w};height:auto;border-radius:18px;border:2px solid {GOLD};margin:0 auto;">'
def hero(headline, sub, bg=INK):
    return row(div(headline, 24, '#ffffff', 800) + div(sub, 14, '#d5d0e0', 400, '8px 0 0'), bg, '22px 20px')

M = []
# 1 — app showcase
M.append(('معاملات شركتكم من جوالكم', hero('معاملات شركتكم كلها<br>من جوالكم', f'السادة إدارة {CO}، لاحظنا {SIG}.') + gap(20)
  + row(table('<tr>' + ''.join(f'<td width="33%" valign="top" style="padding:0 3px;">{shot(x)}{div(c, 12, INK, 800, "8px 0 0")}</td>' for x, c in (('home', 'رئيسية واحدة'), ('services', 'خدمات الشركات'), ('request', 'طلب في دقيقة'))) + '</tr>'), pad='0 14px')
  + gap(14) + row(div('ترون كل معاملة وكلفتها وحالتها في مكان واحد.', 15, MUTE)) + buttons('01-app')))
# 2 — cost comparison
line = lambda a, b: f'<tr><td align="right" style="padding:9px 0;border-bottom:1px solid #e3e6ec;font-size:13px;color:{MUTE};">{a}</td><td align="left" style="padding:9px 0;border-bottom:1px solid #e3e6ec;font-size:13px;font-weight:800;color:{INK};">{b}</td></tr>'
M.append(('كم يكلفكم موظف PRO؟', hero('كم يكلفكم<br>موظف PRO في السنة؟', 'قبل أن توظفوا، قارنوا.', NAVY) + gap(20)
  + row(box(div('موظف ثابت، تقديرنا للحد الأدنى', 13, MUTE, 800) + div('+120,000', 44, NAVY, 800, extra='direction:ltr;') + div('درهم سنويًا', 13, MUTE) + table(line('الراتب', 'شهريًا طوال السنة') + line('سيارة وبترول وسالك', 'إن مُنحت له') + line('إقامته', '4,835 – 7,500 درهم') + line('إجازات وغياب ودوران', 'عليكم'))))
  + gap(12) + row(box(div('مع تروثفل', 13, GOLD, 800) + div('1,000', 44, '#ffffff', 800) + div('درهم أتعاب إصدار الإقامة أو تصريح العمل<br>ولا راتب ولا التزام شهري', 13, '#d5d0e0'), NAVY))
  + gap(14) + row(div('<b>مثال:</b> 30 معاملة من هذا النوع في السنة = 30,000 درهم أتعاب. الرسوم الحكومية تدفعونها في الحالتين.', 13, MUTE)) + buttons('02-cost', wa='أرغب بمقارنة الكلفة لشركتنا')))
# 3 — how payment works
step = lambda n, t, d: f'<tr><td width="46" valign="top" style="padding:0 0 18px;"><div style="width:34px;height:34px;line-height:34px;border-radius:17px;background:{GOLD};color:{INK};font-weight:800;text-align:center;">{n}</div></td><td valign="top" style="padding:0 10px 18px 0;">{div(t, 15, NAVY, 800, align="right")}{div(d, 13, MUTE, align="right")}</td></tr>'
M.append(('تعرفون الكلفة قبل أن نبدأ', hero('تعرفون الكلفة<br>قبل أن نبدأ', 'لا مبالغ مخفية.') + gap(22)
  + row(table(step(1, 'يصلكم عرض السعر', 'رسوم الحكومة وأتعابنا، كلٌّ في سطر') + step(2, 'توافقون', 'لا نبدأ قبل موافقتكم') + step(3, 'رسوم الحكومة للجهة مباشرة', 'برابط الدفع الرسمي، ولا نستلمها أبدًا') + step(4, 'أتعابنا لحساب الشركة', 'وتظهر الفاتورة في التطبيق')))
  + buttons('03-payment', wa='أرغب بمعرفة طريقة الدفع')))
# 4 — case by case
price = lambda name, fee, note: f'<td width="50%" valign="top" style="padding:5px;">{box(div(name, 13, INK, 800) + div(fee, 28, NAVY, 800) + div(note, 11, MUTE), pad="14px 8px")}</td>'
M.append(('لا تريدون باقة؟ معاملة بمعاملة', hero('لا تريدون باقة؟<br>لا مشكلة', 'ادفعوا عن كل معاملة تحتاجونها فقط.', NAVY) + gap(16)
  + row(table('<tr>' + price('تصريح عمل', '1,000', 'إصدار أو تجديد') + price('إقامة جديدة', '1,000', 'لموظف') + '</tr><tr>' + price('تجديد إقامة', '414', 'لموظف') + price('تجديد الرخصة', '2,500', 'التجارية') + '</tr>'), pad='0 17px')
  + gap(10) + row(div('أتعاب تروثفل بالدرهم. رسوم الحكومة منفصلة وتدفع للجهة مباشرة.', 12, MUTE)) + buttons('04-case', 'افتحوا حسابًا وابدؤوا بواحدة', 'نرغب بمعاملة واحدة')))
# 5 — already has a PRO
chip = lambda t, d: row(box(div(t, 15, NAVY, 800, align='right') + div(d, 13, MUTE, align='right'), '#ffffff', '14px 16px', f'border-right:5px solid {GOLD};'), SOFT, '0 20px 10px')
M.append(('عندكم PRO؟ نسنده', hero('عندكم PRO؟<br>ممتاز، نسنده', 'وقت الضغط، لا بدلًا عنه.') + gap(18, SOFT)
  + chip('توظيف جماعي', 'دفعة تصاريح وإقامات في وقت واحد') + chip('تجديدات متزامنة', 'حتى لا يفوت موعد') + chip('إجازة موظفكم', 'المعاملات لا تتوقف') + buttons('05-backup', 'جرّبونا بملف واحد', 'عندنا PRO ونرغب بتجربة ملف')))
# 6 — three steps with a phone
M.append(('افتحوا الحساب في ثلاث خطوات', hero('ثلاث خطوات<br>وتبدأ أول معاملة', 'من الجوال أو الكمبيوتر.', NAVY) + gap(20)
  + row(table(f'<tr><td width="45%" valign="middle">{shot("request")}</td><td valign="middle" style="padding:0 14px 0 0;">' + ''.join(div(n, 30, GOLD, 800, align='right') + div(t, 14, INK, 800, '0 0 14px', 'right') for n, t in (('1', 'افتحوا حسابًا بالإيميل'), ('2', 'اختاروا الخدمة'), ('3', 'ارفعوا المستندات'))) + '</td></tr>')) + buttons('06-steps')))
# 7 — call
M.append(('10 دقائق تكفي', row(div('10', 110, NAVY, 800, extra='line-height:1;') + div('دقائق تكفي', 26, NAVY, 800) + div('نراجع معكم أقرب ملف عندكم، ونقارن الكلفة بأرقامكم.', 15, MUTE, pad='10px 10px 0'), pad='34px 22px 0')
  + gap(20) + row(box(div('الاثنين – السبت، من 9 صباحًا إلى 4 مساءً', 14, INK, 800))) + buttons('07-call', '', 'الوقت المناسب للمكالمة: ')))
# 8 — polite last one
M.append(('لن نكرر المراسلة', row(div('بابنا مفتوح', 28, NAVY, 800) + table(f'<tr><td align="center"><div style="width:60px;height:3px;background:{GOLD};margin:12px auto;font-size:0;">&nbsp;</div></td></tr>') + div(f'السادة إدارة {CO}، لن نكرر المراسلة.<br>يوم تحتاجون تصريحًا أو إقامة أو تجديد رخصة، حسابكم ينتظركم.', 15, MUTE), pad='46px 26px 16px') + buttons('08-last', wa='أحتاج معاملة')))

names = ['01-app', '02-cost', '03-payment', '04-case', '05-backup', '06-steps', '07-call', '08-last']
for n, (title, body) in zip(names, M):
    (HERE / f'{n}-ar.html').write_text(page(title, body), encoding='utf-8')
