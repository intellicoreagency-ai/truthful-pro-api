#!/usr/bin/env python3
"""Luxury marketing email (intro to Truthful + 7 services) in 6 languages -> emails/<lang>/luxury-intro.html. Brevo marketing syntax."""
import os, html, importlib.util
here = os.path.dirname(__file__)
spec = importlib.util.spec_from_file_location('be', os.path.join(here, 'build-emails.py'))
# reuse shared constants without re-running the build: exec only the data part
src = open(os.path.join(here, 'build-emails.py'), encoding='utf-8').read().split('def page(')[0]
ns = {'__file__': os.path.join(here, 'build-emails.py')}
exec(src, ns)
S, FONT, RTL, SOC, IMG, WA, SITE, LANGS, HI = (ns[k] for k in ('S', 'FONT', 'RTL', 'SOC', 'IMG', 'WA', 'SITE', 'LANGS', 'HI'))
OR, GOLD, CARD, TXT, MUT = '#ff991c', '#f5c26b', '#0a0a0a', '#e6e6e6', '#9a9a9a'
L = {
 'eye': {'ar': 'خدمات حكومية · PRO', 'en': 'GOVERNMENT & PRO SERVICES', 'ru': 'ГОСУСЛУГИ И PRO-СЕРВИС', 'zh': '政府事务与 PRO 服务', 'fr': 'SERVICES GOUVERNEMENTAUX & PRO', 'ur': 'سرکاری اور PRO خدمات'},
 'h1': {'ar': 'معاملاتك الحكومية في الإمارات، بدقة وهدوء', 'en': 'Your UAE government transactions, handled with precision', 'ru': 'Ваши госпроцедуры в ОАЭ — чётко и без хлопот', 'zh': '您在阿联酋的政府事务，精准、从容办理', 'fr': 'Vos démarches administratives aux Émirats, traitées avec précision', 'ur': 'یو اے ای میں آپ کی سرکاری کارروائیاں، درستی اور سکون کے ساتھ'},
 'sub': {'ar': 'نساعد الأفراد والشركات في تجهيز المستندات ومتابعة المعاملات في دبي والإمارات، من أول خطوة حتى الإنجاز.', 'en': 'We help individuals and companies prepare documents and follow up on transactions across Dubai and the UAE, from the first step to completion.', 'ru': 'Мы помогаем частным лицам и компаниям готовить документы и сопровождать процедуры в Дубае и ОАЭ — от первого шага до результата.', 'zh': '我们协助个人和企业在迪拜及阿联酋准备文件并跟进办理，从第一步到完成。', 'fr': "Nous aidons particuliers et entreprises à préparer leurs documents et à suivre leurs démarches à Dubaï et aux Émirats, du premier pas jusqu'à l'aboutissement.", 'ur': 'ہم افراد اور کمپنیوں کو دبئی اور یو اے ای میں دستاویزات تیار کرنے اور کارروائیوں کی پیروی میں پہلے قدم سے تکمیل تک مدد دیتے ہیں۔'},
 'cta': {'ar': 'ابدأ على واتساب', 'en': 'Start on WhatsApp', 'ru': 'Начать в WhatsApp', 'zh': '通过 WhatsApp 开始', 'fr': 'Commencer sur WhatsApp', 'ur': 'واٹس ایپ پر شروع کریں'},
 'cta2': {'ar': 'تصفّح كل الخدمات', 'en': 'Browse all services', 'ru': 'Все услуги', 'zh': '查看全部服务', 'fr': 'Voir tous les services', 'ur': 'تمام خدمات دیکھیں'},
 'sh': {'ar': 'خدماتنا', 'en': 'Our services', 'ru': 'Наши услуги', 'zh': '我们的服务', 'fr': 'Nos services', 'ur': 'ہماری خدمات'},
 'st': {'ar': [('+2000', 'عميل يثق بنا في الإمارات'), ('7', 'خدمات رئيسية'), ('6', 'لغات')],
        'en': [('2000+', 'clients trust us in the UAE'), ('7', 'core services'), ('6', 'languages')],
        'ru': [('2000+', 'клиентов в ОАЭ'), ('7', 'основных услуг'), ('6', 'языков')],
        'zh': [('2000+', '阿联酋客户信赖'), ('7', '项核心服务'), ('6', '种语言')],
        'fr': [('2000+', 'clients aux Émirats'), ('7', 'services clés'), ('6', 'langues')],
        'ur': [('2000+', 'یو اے ای میں کلائنٹس'), ('7', 'بنیادی خدمات'), ('6', 'زبانیں')]},
 'sv': {
  'ar': [('تأسيس الشركات', 'الرخصة والتسجيل والمتطلبات'), ('الإقامة والتأشيرات', 'إصدار وتجديد وتعديل الوضع'), ('خدمات العمل', 'معاملات وزارة الموارد البشرية والتوطين'), ('الهوية الإماراتية والفحص الطبي', 'طلبات الهوية والفحص'), ('تصديق المستندات', 'تجهيز وتصديق الوثائق'), ('المحاكم والقانوني', 'متابعة الإجراءات القانونية'), ('عقود الإيجار (إيجاري)', 'تسجيل وتجديد العقود')],
  'en': [('Company formation', 'Licence, registration and requirements'), ('Residency & visas', 'Issue, renewal and status change'), ('Labour services', 'MOHRE transactions'), ('Emirates ID & medical', 'ID applications and medical tests'), ('Document attestation', 'Preparation and attestation of documents'), ('Courts & legal', 'Follow-up of legal procedures'), ('Tenancy contracts (Ejari)', 'Registration and renewal')],
  'ru': [('Регистрация компаний', 'Лицензия, регистрация, требования'), ('Резидентство и визы', 'Оформление, продление, смена статуса'), ('Трудовые услуги', 'Процедуры MOHRE'), ('Emirates ID и медосмотр', 'Заявки на ID и медосмотры'), ('Легализация документов', 'Подготовка и заверение документов'), ('Суды и юридические вопросы', 'Сопровождение юридических процедур'), ('Договоры аренды (Ejari)', 'Регистрация и продление')],
  'zh': [('公司设立', '执照、注册与合规要求'), ('居留与签证', '签发、续期与身份变更'), ('劳工服务', 'MOHRE 相关办理'), ('Emirates ID 与体检', 'ID 申请与体检安排'), ('文件认证', '文件准备与认证'), ('法院与法律事务', '法律程序跟进'), ('租赁合同（Ejari）', '登记与续期')],
  'fr': [('Création de société', 'Licence, enregistrement et exigences'), ('Résidence et visas', 'Émission, renouvellement et changement de statut'), ('Services du travail', 'Démarches MOHRE'), ('Emirates ID et visite médicale', 'Demandes d’ID et examens médicaux'), ('Attestation de documents', 'Préparation et attestation des documents'), ('Tribunaux et juridique', 'Suivi des procédures juridiques'), ('Contrats de location (Ejari)', 'Enregistrement et renouvellement')],
  'ur': [('کمپنی کا قیام', 'لائسنس، رجسٹریشن اور تقاضے'), ('اقامت اور ویزا', 'اجراء، تجدید اور حیثیت میں تبدیلی'), ('لیبر سروسز', 'MOHRE کی کارروائیاں'), ('ایمرٹس آئی ڈی اور میڈیکل', 'آئی ڈی کی درخواستیں اور میڈیکل'), ('دستاویزات کی تصدیق', 'دستاویزات کی تیاری اور تصدیق'), ('عدالتیں اور قانونی امور', 'قانونی کارروائی کی پیروی'), ('کرایہ نامے (ایجاری)', 'رجسٹریشن اور تجدید')]},
 'hw': {'ar': ('كيف نعمل', ['أخبرنا بما تحتاجه', 'نجهّز المستندات ونتابع المعاملة', 'تصلك النتيجة وتبقى على اطلاع']),
        'en': ('How we work', ['Tell us what you need', 'We prepare the documents and follow up', 'You get the result and stay informed']),
        'ru': ('Как мы работаем', ['Расскажите, что нужно', 'Готовим документы и ведём процедуру', 'Вы получаете результат и остаётесь в курсе']),
        'zh': ('我们的流程', ['告诉我们您的需求', '我们准备文件并跟进办理', '您获得结果并随时了解进度']),
        'fr': ('Comment nous travaillons', ['Dites-nous ce dont vous avez besoin', 'Nous préparons les documents et suivons le dossier', 'Vous recevez le résultat et restez informé']),
        'ur': ('ہمارا طریقہ کار', ['ہمیں بتائیں آپ کو کیا چاہیے', 'ہم دستاویزات تیار کرتے اور کارروائی کی پیروی کرتے ہیں', 'آپ کو نتیجہ ملتا ہے اور آپ باخبر رہتے ہیں'])},
 'sj': {'ar': 'عرض تعريفي بتروثفول · خدماتنا في مكان واحد', 'en': 'Meet Truthful · our services in one place', 'ru': 'Знакомьтесь: Truthful · наши услуги в одном месте', 'zh': '认识 Truthful · 我们的服务一站了解', 'fr': 'Découvrez Truthful · nos services au même endroit', 'ur': 'ٹروتھفل سے ملیے · ہماری خدمات ایک جگہ'},
 'pre': {'ar': 'سبع خدمات، ست لغات، وفريق يتابع معك.', 'en': 'Seven services, six languages, one team following up.', 'ru': 'Семь услуг, шесть языков, одна команда.', 'zh': '七项服务、六种语言、一支全程跟进的团队。', 'fr': 'Sept services, six langues, une équipe à vos côtés.', 'ur': 'سات خدمات، چھ زبانیں، اور ایک ٹیم جو ساتھ رہتی ہے۔'},
}
def page(lang):
    rtl = lang in RTL; d = 'rtl' if rtl else 'ltr'; al = 'right' if rtl else 'left'; ff = FONT[lang]
    stats = ''.join('<td width="33%%" align="center" style="padding:16px 6px;border-%s:1px solid #2a2a2a"><div style="font-size:24px;font-weight:800;color:%s">%s</div><div style="font-size:12px;color:%s;margin-top:4px;line-height:1.5">%s</div></td>' % (('right' if rtl else 'left') if i else 'width', OR, a, MUT, b) for i, (a, b) in enumerate(L['st'][lang]))
    stats = stats.replace('border-width:1px solid #2a2a2a', '')
    sv = ''.join('<tr><td width="44" style="padding:14px 0;border-bottom:1px solid #1f1f1f;font-size:15px;font-weight:800;color:%s;vertical-align:top">%02d</td><td style="padding:14px 0;border-bottom:1px solid #1f1f1f"><div style="font-size:16px;font-weight:700;color:#fff">%s</div><div style="font-size:13px;color:%s;margin-top:3px;line-height:1.6">%s</div></td></tr>' % (OR, i + 1, n, MUT, t) for i, (n, t) in enumerate(L['sv'][lang]))
    hwt, hws = L['hw'][lang]
    hw = ''.join('<tr><td width="34" style="padding:9px 0;vertical-align:top"><div style="width:26px;height:26px;line-height:26px;border-radius:13px;background:%s;color:#0a0a0a;text-align:center;font-weight:800;font-size:13px">%d</div></td><td style="padding:9px 0;color:%s;font-size:15px;line-height:1.7">%s</td></tr>' % (OR, i + 1, TXT, s) for i, s in enumerate(hws))
    soc = ' &nbsp;·&nbsp; '.join('<a href="%s" style="color:%s;text-decoration:none;font-size:15px;font-weight:600">%s</a>' % (u, OR, n) for n, u in SOC)
    btn = lambda url, txt, solid: ('<td style="background:%s;border-radius:12px">' % OR if solid else '<td style="border:1px solid %s;border-radius:12px">' % OR) + '<a href="%s" style="display:block;text-align:center;padding:15px 16px;color:%s;font-size:15px;font-weight:700;text-decoration:none;font-family:%s">%s</a></td>' % (url, '#0a0a0a' if solid else OR, ff, txt)
    return f'''<!DOCTYPE html>
<html lang="{lang}" dir="{d}" xmlns="http://www.w3.org/1999/xhtml">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&family=Noto+Nastaliq+Urdu:wght@400;700&family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet"><title>{html.escape(L['sj'][lang], quote=False)}</title></head>
<body style="margin:0;padding:0;background:#000000;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#000000">{L['pre'][lang]}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#000000"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:{CARD};border:1px solid #2a2a2a;border-radius:20px;overflow:hidden;font-family:{ff};direction:{d};text-align:{al}">
<tr><td style="height:5px;line-height:5px;font-size:0;background:{OR};background-image:linear-gradient(90deg,{OR},{GOLD},{OR})">&nbsp;</td></tr>
<tr><td style="padding:30px 22px 0"><div style="font-size:24px;font-weight:800;letter-spacing:.04em;color:{OR}">{S['brand'][lang]}</div><div style="font-size:12px;color:{MUT};margin-top:4px">{S['tag'][lang]}</div></td></tr>
<tr><td style="padding:34px 22px 0"><div style="font-size:11px;letter-spacing:.18em;color:{GOLD};font-weight:700">{L['eye'][lang]}</div>
<h1 style="margin:12px 0 14px;font-size:32px;line-height:1.35;color:#ffffff;font-weight:800">{L['h1'][lang]}</h1>
<p style="margin:0 0 6px;color:{TXT};font-size:16px;line-height:1.8">{HI[lang]} {{{{ contact.FIRSTNAME | default : "" }}}}</p>
<p style="margin:0 0 22px;color:{TXT};font-size:16px;line-height:1.8">{L['sub'][lang]}</p>
<table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr>{btn(WA, L['cta'][lang], True)}</tr><tr><td height="10" style="font-size:0;line-height:0">&nbsp;</td></tr><tr>{btn(SITE + '/services', L['cta2'][lang], False)}</tr></table></td></tr>
<tr><td style="padding:30px 22px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#101010;border:1px solid #2a2a2a;border-radius:14px"><tr>{stats}</tr></table></td></tr>
<tr><td style="padding:34px 22px 0"><div style="font-size:11px;letter-spacing:.18em;color:{GOLD};font-weight:700;margin-bottom:6px">{L['sh'][lang]}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0">{sv}</table></td></tr>
<tr><td style="padding:30px 22px 0"><div style="font-size:11px;letter-spacing:.18em;color:{GOLD};font-weight:700;margin-bottom:6px">{hwt}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0">{hw}</table></td></tr>
<tr><td style="padding:20px 22px 0"><p style="margin:0;color:{MUT};font-size:12px;line-height:1.8;border-{'right' if rtl else 'left'}:3px solid {OR};padding-{'right' if rtl else 'left'}:12px">{S['govfee'][lang]}</p></td></tr>
<tr><td style="padding:28px 22px 0"><p style="margin:0;color:{TXT};font-size:15px">{S['regards'][lang]}</p><p style="margin:6px 0 0;color:#fff;font-size:20px;font-weight:800">{S['team'][lang]}</p><div style="width:64px;height:3px;background:{OR};margin:14px 0 0;border-radius:2px"></div></td></tr>
<tr><td style="padding:26px 22px 0" align="center"><a href="{SITE}"><img src="{IMG}" width="536" alt="{html.escape(S['alt'][lang])}" style="display:block;width:100%;max-width:536px;height:auto;border:0;border-radius:14px"></a></td></tr>
<tr><td style="padding:22px 22px 0"><p style="margin:0;color:{MUT};font-size:12px;line-height:1.8">{S['disc'][lang]}</p></td></tr>
<tr><td style="padding:22px 22px 0" align="center">{soc}</td></tr>
<tr><td style="padding:18px 22px 30px;text-align:center"><p style="margin:0;color:{MUT};font-size:12px;line-height:1.7">{S['why_m'][lang]}</p><p style="margin:6px 0 0;color:#6f6f6f;font-size:12px">{S['addr'][lang]}</p><p style="margin:12px 0 0"><a href="{{{{ unsubscribe }}}}" style="color:{MUT};font-size:13px">{S['unsub'][lang]}</a></p></td></tr>
</table></td></tr></table></body></html>
'''
for lang in LANGS:
    open(os.path.join(here, '..', 'emails', lang, 'luxury-intro.html'), 'w', encoding='utf-8').write(page(lang))
print('luxury ok')
