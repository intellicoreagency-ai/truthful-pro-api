#!/usr/bin/env python3
"""Rewrite the website booking form (Framer code component) to use the mobile app catalogue and one language per page."""
import json, re, sys
F = 'website/_fc/sites/3GFs22EHXLhqJ6zE8fexVk-c1/pSWwtxlTcI3F_a1L_sSqvf0PXiKXCc0qYN1v2hK8TsU.BoxV-iXR.mjs'
CAT = sys.argv[1]
s = open(F, encoding='utf-8').read()
if 'NC=[' in s: sys.exit('already patched')
cat = json.load(open(CAT, encoding='utf-8'))
J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
LANGS = ['en', 'ar', 'ru', 'zh', 'fr', 'ur']
DOCS = [  # en, ar, ru, zh, fr, ur
 ('Passport','جواز السفر','Паспорт','护照','Passeport','پاسپورٹ'),
 ('Visa / entry permit','التأشيرة / إذن الدخول','Виза / разрешение на въезд','签证 / 入境许可','Visa / permis d’entrée','ویزا / داخلے کا اجازت نامہ'),
 ('Emirates ID (if any)','الهوية الإماراتية (إن وجدت)','Emirates ID (если есть)','阿联酋身份证（如有）','Emirates ID (le cas échéant)','ایمریٹس آئی ڈی (اگر ہو)'),
 ('Personal photo (white background)','صورة شخصية (خلفية بيضاء)','Фото (белый фон)','个人照片（白底）','Photo d’identité (fond blanc)','ذاتی تصویر (سفید پس منظر)'),
 ('Passport (owner / partners)','جواز السفر (المالك / الشركاء)','Паспорт (владелец / партнёры)','护照（所有人 / 合伙人）','Passeport (propriétaire / associés)','پاسپورٹ (مالک / شراکت دار)'),
 ('Emirates ID / Visa','الهوية الإماراتية / التأشيرة','Emirates ID / виза','阿联酋身份证 / 签证','Emirates ID / visa','ایمریٹس آئی ڈی / ویزا'),
 ('Trade licence (if renewal)','الرخصة التجارية (للتجديد)','Торговая лицензия (при продлении)','营业执照（续期时）','Licence commerciale (en cas de renouvellement)','تجارتی لائسنس (تجدید کی صورت میں)'),
 ('Ejari / tenancy contract','الإيجاري / عقد الإيجار','Ejari / договор аренды','Ejari / 租赁合同','Ejari / contrat de bail','ایجاری / کرایہ نامہ'),
 ('Employee passport','جواز سفر الموظف','Паспорт сотрудника','员工护照','Passeport de l’employé','ملازم کا پاسپورٹ'),
 ('Visa / Emirates ID','التأشيرة / الهوية','Виза / Emirates ID','签证 / 阿联酋身份证','Visa / Emirates ID','ویزا / ایمریٹس آئی ڈی'),
 ('Offer letter / labour contract','عرض العمل / عقد العمل','Оффер / трудовой договор','录用函 / 劳动合同','Offre d’emploi / contrat de travail','آفر لیٹر / لیبر معاہدہ'),
 ('Company trade licence','الرخصة التجارية للشركة','Торговая лицензия компании','公司营业执照','Licence commerciale de l’entreprise','کمپنی کا تجارتی لائسنس'),
 ('Emirates ID','الهوية الإماراتية','Emirates ID','阿联酋身份证','Emirates ID','ایمریٹس آئی ڈی'),
 ('Related document (title deed, Ejari, vehicle…)','المستند المتعلق (ملكية، إيجاري، مركبة…)','Связанный документ (право собственности, Ejari, ТС…)','相关文件（产权证、Ejari、车辆等）','Document concerné (titre de propriété, Ejari, véhicule…)','متعلقہ دستاویز (ملکیت، ایجاری، گاڑی…)'),
 ('Emirates ID / Passport','الهوية / جواز السفر','Emirates ID / паспорт','阿联酋身份证 / 护照','Emirates ID / passeport','ایمریٹس آئی ڈی / پاسپورٹ'),
 ('Case or contract documents','مستندات القضية أو العقد','Документы по делу или договору','案件或合同文件','Documents du dossier ou du contrat','مقدمے یا معاہدے کی دستاویزات'),
 ('Document to translate','المستند المطلوب ترجمته','Документ для перевода','待翻译文件','Document à traduire','ترجمہ کے لیے دستاویز'),
 ('Document to attest / shipping papers','المستند المطلوب تصديقه / أوراق الشحن','Документ для заверения / отгрузочные документы','待认证文件 / 货运单据','Document à légaliser / documents d’expédition','تصدیق کے لیے دستاویز / شپنگ کاغذات'),
 ('Trade licence','الرخصة التجارية','Торговая лицензия','营业执照','Licence commerciale','تجارتی لائسنس'),
 ('Ejari','الإيجاري','Ejari','Ejari','Ejari','ایجاری'),
 ('Owner Emirates ID / Passport','هوية / جواز المالك','Emirates ID / паспорт владельца','所有人阿联酋身份证 / 护照','Emirates ID / passeport du propriétaire','مالک کی ایمریٹس آئی ڈی / پاسپورٹ'),
 ('Other documents','مستندات أخرى','Другие документы','其他文件','Autres documents','دیگر دستاویزات'),
 ('Shipping papers','أوراق الشحن','Отгрузочные документы','货运单据','Documents d’expédition','شپنگ کاغذات'),
]
DL = {d[0]: dict(zip(LANGS, d)) for d in DOCS}
P, V, E_, ID_, OWN = 'Passport', 'Visa / entry permit', 'Emirates ID (if any)', 'Personal photo (white background)', 'Owner Emirates ID / Passport'
HR = {
 'residency': [P, V, E_, ID_], 'emirates-id': [P, V, E_, ID_],
 'business': ['Passport (owner / partners)', 'Emirates ID / Visa', 'Trade licence (if renewal)', 'Ejari / tenancy contract'],
 'labour': ['Employee passport', 'Visa / Emirates ID', 'Offer letter / labour contract', 'Company trade licence'],
 'ejari': ['Emirates ID', P, 'Related document (title deed, Ejari, vehicle…)'],
 'notary': ['Emirates ID / Passport', 'Case or contract documents'], 'courts': ['Emirates ID / Passport', 'Case or contract documents'],
 'translation': ['Document to translate', P, 'Emirates ID'],
 'attestation': ['Document to attest / shipping papers', P, 'Emirates ID'],
 'rta': ['Emirates ID', P, 'Related document (title deed, Ejari, vehicle…)'],
 'tax': ['Trade licence', 'Ejari', OWN],
 'bank': ['Trade licence', 'Passport (owner / partners)', 'Emirates ID / Visa'],
 'customs': ['Trade licence', 'Shipping papers'],
}
# --- new UI keys for every language
NEW = {
 'en': dict(q='Who is this request for?', ind='Individual', corp='Company', err='Please choose Individual or Company.', comp='Company / trade licence name', up_t='Upload your documents (optional, one by one)', up_add='Add more', up_btn='Upload', up_note='PDF or image · max 10MB per file · stored privately'),
 'ar': dict(q='لمن هذا الطلب؟', ind='فرد', corp='شركة', err='اختر فردًا أو شركة.', comp='اسم الشركة / الرخصة التجارية', up_t='ارفع مستنداتك (اختياري، كل مستند على حدة)', up_add='إضافة', up_btn='رفع', up_note='ملف PDF أو صورة · الحد الأقصى 10 ميجابايت للملف · تُحفظ ملفاتك بسرية'),
 'ru': dict(q='Для кого этот запрос?', ind='Частное лицо', corp='Компания', err='Выберите: частное лицо или компания.', comp='Название компании / торговой лицензии', up_t='Загрузите документы (необязательно, по одному)', up_add='Добавить ещё', up_btn='Загрузить', up_note='PDF или изображение · до 10 МБ на файл · хранится конфиденциально'),
 'zh': dict(q='此申请是为谁办理？', ind='个人', corp='公司', err='请选择个人或公司。', comp='公司名称 / 营业执照名称', up_t='上传您的材料（可选，逐个上传）', up_add='继续添加', up_btn='上传', up_note='PDF 或图片 · 每个文件最大 10MB · 严格保密存储'),
 'fr': dict(q='Pour qui est cette demande ?', ind='Particulier', corp='Entreprise', err='Veuillez choisir Particulier ou Entreprise.', comp='Nom de l’entreprise / de la licence commerciale', up_t='Téléversez vos documents (facultatif, un par un)', up_add='Ajouter', up_btn='Téléverser', up_note='PDF ou image · 10 Mo max par fichier · stockés de façon confidentielle'),
 'ur': dict(q='یہ درخواست کس کے لیے ہے؟', ind='فرد', corp='کمپنی', err='براہ کرم فرد یا کمپنی منتخب کریں۔', comp='کمپنی / تجارتی لائسنس کا نام', up_t='اپنی دستاویزات اپ لوڈ کریں (اختیاری، ایک ایک کر کے)', up_add='مزید شامل کریں', up_btn='اپ لوڈ', up_note='PDF یا تصویر · ہر فائل زیادہ سے زیادہ 10MB · رازداری سے محفوظ'),
}
FR = dict(trust='Plus de 2 000 clients nous font confiance aux Émirats', stepfmt='Étape {n} sur {t}', t1='Choisissez une catégorie de service', t2='Choisissez le service', t3='À propos de vous', t4='Coordonnées', back='Retour', cont='Continuer', submit='Envoyer la demande', consent='J’accepte de recevoir des informations et des offres.', secure='Vos informations restent strictement confidentielles.', loc_q='Où vous trouvez-vous ?', in_uae='Aux Émirats arabes unis', out_uae='En dehors des Émirats', ph_emirate='Choisissez votre émirat', ph_country='Choisissez votre pays', phone='Numéro de téléphone', email='Adresse e-mail', chosen='Sélection', e_name='Veuillez saisir votre nom.', e_loc='Veuillez indiquer où vous êtes.', e_place='Veuillez choisir votre émirat ou votre pays.', e_phone='Veuillez saisir un numéro valide.', e_email='Veuillez saisir un e-mail valide.', e_consent='Veuillez accepter pour continuer.', e_svc='Veuillez choisir un service.', ok_t='Demande reçue', ok_p='Un spécialiste vous contactera dans l’heure.', choose='Choisir un service', search_cc='Rechercher un pays', name='Nom complet', sending='Envoi en cours...', noconn='Pas de connexion Internet. Veuillez réessayer.', srch='Rechercher', none='Aucun résultat', nourl='Le formulaire n’est pas encore connecté.', em=['Abou Dabi','Dubaï','Charjah','Ajman','Oumm al-Qaïwaïn','Ras el Khaïmah','Fujaïrah'])
UR = dict(trust='امارات میں 2000 سے زائد کلائنٹس کا اعتماد', stepfmt='مرحلہ {n} از {t}', t1='سروس کیٹیگری منتخب کریں', t2='مخصوص سروس منتخب کریں', t3='آپ کے بارے میں', t4='رابطے کی تفصیلات', back='واپس', cont='جاری رکھیں', submit='درخواست بھیجیں', consent='میں اپ ڈیٹس اور آفرز وصول کرنے سے متفق ہوں۔', secure='آپ کی معلومات مکمل طور پر خفیہ رہتی ہیں۔', loc_q='آپ اس وقت کہاں ہیں؟', in_uae='امارات کے اندر', out_uae='امارات سے باہر', ph_emirate='اپنی امارت منتخب کریں', ph_country='اپنا ملک منتخب کریں', phone='فون نمبر', email='ای میل ایڈریس', chosen='منتخب کردہ', e_name='براہ کرم اپنا نام درج کریں۔', e_loc='براہ کرم اپنا مقام منتخب کریں۔', e_place='براہ کرم امارت یا ملک منتخب کریں۔', e_phone='براہ کرم درست فون نمبر درج کریں۔', e_email='براہ کرم درست ای میل درج کریں۔', e_consent='جاری رکھنے کے لیے قبول کریں۔', e_svc='براہ کرم سروس منتخب کریں۔', ok_t='آپ کی درخواست موصول ہو گئی', ok_p='ایک ماہر ایک گھنٹے کے اندر آپ سے رابطہ کرے گا۔', choose='سروس منتخب کریں', search_cc='ملک تلاش کریں', name='پورا نام', sending='بھیجا جا رہا ہے...', noconn='انٹرنیٹ کنکشن نہیں ہے۔ دوبارہ کوشش کریں۔', srch='تلاش', none='کوئی نتیجہ نہیں', nourl='فارم ابھی منسلک نہیں ہے۔', em=['ابوظہبی','دبئی','شارجہ','عجمان','ام القیوین','راس الخیمہ','فجیرہ'])

def rep(old, new, count=1):
    global s
    assert s.count(old) == count, (s.count(old), old[:80])
    s = s.replace(old, new)

# 1) data: new catalogue replaces gr/_r/vr (pr is recomputed right after)
a = s.index('gr=[{c:`Business Setup`'); b = s.index('yr=[`Abu Dhabi`')
newdata = ('NC=' + J(cat) + ',DL=' + J(DL) + ',HRS=' + J(HR) + ',gr=NC.map(e=>({c:e.t.en,id:e.id,t:e.t,i:e.ind,o:e.co,s:[]})),'
           'pr={Individual:gr.filter(e=>e.i.length).map(e=>e.c),Corporate:gr.filter(e=>e.o.length).map(e=>e.c)},_r=[],vr=[],')
s = s[:a] + newdata + s[b:]
rep('var pr,mr,hr,gr,_r,vr,', 'var pr,mr,hr,gr,_r,vr,NC,DL,HRS,')
# 2) language dictionaries: add keys, new fr/ur, drop hi/es from the picker (language follows the site)
rep('Er=[{c:`en`,n:`English`},{c:`ar`,n:`العربية`},{c:`hi`,n:`हिन्दी`},{c:`es`,n:`Español`},{c:`ru`,n:`Русский`},{c:`zh`,n:`中文`}],Dr={',
    'Er=[],Dr={')
i = s.index('Dr={en:{trust'); j = s.index('Or,kr;function Ar()') if 'Or,kr;function Ar()' in s else None
# append dictionary extensions right after Dr statement ends: find "},Or=" or ",Or="
m = re.search(r'\}\},?\s*(Or=|kr=|,Or)', s[i:])
tail_marker = None
# simplest: extend inside Ar() initialiser chain by wrapping access: define a post-processing at use site
rep('h=Dr[d]||Dr.en,', 'h=XD(d),')
ext = ('XD=l=>{let b=Dr.en,x=Dr[l]||{};return {...b,...x,...NEWD[l],...(l===`fr`?FRD:l===`ur`?URD:{})}},'
       'NEWD=' + J(NEW) + ',FRD=' + J(FR) + ',URD=' + J(UR) + ',')
rep('NC=' + J(cat), ext + 'NC=' + J(cat))
rep('var pr,mr,hr,gr,_r,vr,NC,DL,HRS,', 'var pr,mr,hr,gr,_r,vr,NC,DL,HRS,XD,NEWD,FRD,URD,')
# 3) language of the form = language of the page
rep('g=d===`ar`;', 'g=d===`ar`||d===`ur`;')
rep('f(Dr[e]?e:`en`)', 'f(Dr[e]||e===`fr`||e===`ur`?e:`en`)')
# 4) hard-coded D / E strings -> dictionary
a = s.index('D={q:E?'); b = s.index('[O,ae]=u(``)')
s = s[:a] + 'D={q:h.q,ind:h.ind,corp:h.corp,err:h.err,comp:h.comp,cat:``},' + s[b:]
rep('children:E?`ارفع مستنداتك (اختياري، كل مستند لحاله)`:`Upload your documents (optional, one by one)`', 'children:h.up_t')
rep('(hr[ne>=0?gr[ne].c:``]||[]).concat([[`Other documents`,`مستندات أخرى`]]).map(([e,t])=>{', '((ne>=0&&HRS[gr[ne].id]||[]).concat([`Other documents`])).map(e=>{')
rep('E?t:e,n.length?', '(DL[e]&&DL[e][d])||e,n.length?')
rep('n.length?E?`إضافة`:`Add more`:E?`رفع`:`Upload`', 'n.length?h.up_add:h.up_btn')
rep('children:E?`PDF أو صورة · حد أقصى 10MB للملف · ملفاتك تُحفظ بسرية`:`PDF or image · max 10MB per file · stored privately`', 'children:h.up_note')
# 5) categories / services from the app catalogue, labelled in the page language
rep('h.cats&&h.cats[t]||e.c', 'e.t[d]||e.c')
rep('De=ne<0?[]:gr[ne].s.map((e,t)=>({v:e,l:h.svcs&&h.svcs[vr[ne]+t]||e}))', 'De=ne<0?[]:(b===`Corporate`?gr[ne].o:gr[ne].i).map(e=>({v:e.t.en,l:e.t[d]||e.t.en}))')
rep('h.svcs&&h.svcs[_r.indexOf(O)]||O', '(De.find(e=>e.v===O)||{}).l||O')
# 6) no separate language dropdown inside the form
a = s.index('/*#__PURE__*/ m(`div`,{className:`tf-lg`,'); b = s.index('e.c))})})', a) + len('e.c))})})')
s = s[:a] + 'null' + s[b:]
# 7) no external Google Fonts @import (fonts are self-hosted site-wide)
rep("@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Cairo:wght@400;600;700&display=swap');\n", '')
rep('font-family:"${a}",system-ui,-apple-system', 'font-family:"TC Inter","${a}",system-ui,-apple-system')
open(F, 'w', encoding='utf-8').write(s)
print('patched', len(s))
