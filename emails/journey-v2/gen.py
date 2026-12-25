import re,os,base64
BASE='https://raw.githubusercontent.com/intellicoreagency-ai/truthful-pro-api/design/email-journey-v2/emails/journey-v2/img/'
BG,P,L='#0c0a08','#14110d','#2b2419'
F="font-family:Tahoma,Verdana,'Segoe UI',sans-serif;"
T='role="presentation" border="0" cellpadding="0" cellspacing="0" style="mso-table-lspace:0pt;mso-table-rspace:0pt;'
S5=['الاستلام','المستندات','الدفع','التقديم','الإنجاز']
A3=['أنشأت حسابك','أكّد بريدك','ابدأ معاملتك']
def txt(s,size,col,lh=1.7,pad='0',b=400,tag='div',cls=''):
    return f'<table width="100%" {T}"><tr><td class="{cls}" align="center" style="padding:{pad};"><{tag} dir="rtl" style="margin:0;color:{col};direction:rtl;{F}font-size:{size}px;font-weight:{b};line-height:{lh};text-align:center;">{s}</{tag}></td></tr></table>'
def btn(t,u):
    return f'''<table width="100%" {T}"><tr><td align="center" style="padding:34px 21px 13px;"><a href="{u}" target="_blank" style="color:#1c1204;text-decoration:none;"><!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="{u}" style="height:56px;width:290px;v-text-anchor:middle;" arcsize="50%" fillcolor="#e3b557" stroke="f"><w:anchorlock/><center dir="rtl" style="color:#1c1204;font-family:Tahoma,sans-serif;font-size:19px;font-weight:bold;"><![endif]--><span dir="rtl" style="display:inline-block;width:290px;max-width:100%;box-sizing:border-box;padding:13px 21px;border-radius:29px;border:1px solid #ffe7ae;background-color:#e3b557;background-image:linear-gradient(180deg,#fbe5a9 0%,#e9bf66 42%,#c9933b 100%);color:#1c1204;{F}font-size:19px;font-weight:700;line-height:30px;text-align:center;">{t}</span><!--[if mso]></center></v:roundrect><![endif]--></a></td></tr></table>'''
def panel(inner,pad='21px 8px'):
    return f'<table width="100%" {T}"><tr><td style="padding:0 13px 13px;"><table width="100%" bgcolor="{P}" {T}background-color:{P};border-radius:21px;"><tr><td style="padding:{pad};">{inner}</td></tr></table></td></tr></table>'
def thread(cur,lab,done=False):
    n=len(lab); f=f"{n}-{'done' if done else cur}-rtl.png"
    c=''.join(f'<td width="{100/n:.2f}%" align="center" valign="top" style="padding:5px 1px 0;direction:rtl;{F}font-size:{13 if n==5 else 15}px;line-height:1.5;text-align:center;color:{"#f4d28f" if i==cur else "#cfc4ae" if i<cur or done else "#9c907a"};font-weight:{700 if i==cur else 400};">{x}</td>' for i,x in enumerate(lab))
    return panel(f'<img src="{BASE}{f}" width="558" alt="الخطوة {cur+1} من {n}" style="display:block;width:100%;height:auto;border:0;"><table dir="rtl" width="100%" {T}table-layout:fixed;"><tr>{c}</tr></table>')
def rows(r):
    o=''
    for i,(k,v) in enumerate(r):
        bb='' if i==len(r)-1 else f'border-bottom:1px solid {L};'
        o+=f'<tr><td dir="rtl" align="right" valign="top" style="padding:13px 0;{bb}{F}font-size:15px;line-height:1.6;color:#9c907a;text-align:right;">{k}</td><td dir="rtl" align="left" valign="top" style="padding:13px 13px 13px 0;{bb}{F}font-size:16px;line-height:1.6;color:#fbf3e2;font-weight:700;text-align:left;">{v}</td></tr>'
    return panel(f'<table dir="rtl" width="100%" {T}">{o}</table>','8px 21px')
def lst(r):
    o=''
    for i,x in enumerate(r):
        bb='' if i==len(r)-1 else f'border-bottom:1px solid {L};'
        o+=f'<tr><td width="26" valign="top" style="padding:13px 0;{bb}"><table {T}"><tr><td style="padding-top:9px;"><table {T}"><tr><td width="8" height="8" bgcolor="#e3b557" style="width:8px;height:8px;border-radius:4px;background-color:#e3b557;font-size:0;line-height:0;">&nbsp;</td></tr></table></td></tr></table></td><td dir="rtl" align="right" style="padding:13px 0;{bb}{F}font-size:16px;line-height:1.7;color:#e9dfcb;text-align:right;">{x}</td></tr>'
    return panel(f'<table dir="rtl" width="100%" {T}">{o}</table>','8px 21px')
def code(v): return panel(f'<div dir="ltr" style="direction:ltr;{F}font-size:42px;line-height:1.5;font-weight:700;letter-spacing:8px;color:#f4d28f;text-align:center;">{v}</div>','21px 8px')
def note(t): return panel(txt(t,16,'#e9dfcb'),'21px')
APP='{{params.app_url}}'
REQ=('رقم الطلب','{{params.request_ref}}'); SV=('الخدمة','{{params.request_title_ar}}')
INV=('رقم الفاتورة','{{params.invoice_number}}'); AM=('المبلغ','{{params.amount}} درهم')
# id, name, subject, title, body, button, url, hint, panels, unsubscribe
M=[
('a01','confirm','أكّد بريدك لتفعيل حسابك','أكّد بريدك الإلكتروني','أهلًا بك في تروثفل. اضغط الزر ليصبح حسابك جاهزًا وتبدأ معاملتك الأولى.','تأكيد البريد','{{params.confirm_url}}','الرابط صالح لمدة 7 أيام.',[thread(1,A3)],0),
('a02','confirm-reminder','بقيت خطوة واحدة لتفعيل حسابك','بريدك ما زال بانتظار التأكيد','دون تأكيد البريد لن تصلك تحديثات طلبك ولا فواتيرك. الأمر يحتاج ضغطة واحدة.','تأكيد البريد','{{params.confirm_url}}','لم تنشئ حسابًا لدينا؟ تجاهل هذه الرسالة.',[thread(1,A3)],0),
('a03','account-ready','حسابك جاهز','حسابك جاهز','اختر الخدمة، وارفع مستنداتك من هاتفك، وتابع كل خطوة من مكانك.','ابدأ أول طلب',APP,'',[thread(2,A3)],0),
('a04','password-code','رمز تغيير كلمة المرور','رمز كلمة المرور','اكتب هذا الرمز في التطبيق لتختار كلمة مرور جديدة.','','','صالح لمدة 10 دقائق. لا تشاركه مع أحد، ولن يطلبه منك فريقنا.',[code('{{params.code}}')],0),
('a05','security-alert','تنبيه أمني على حسابك','تغيير جديد في حسابك','سجّلنا هذا التغيير الآن. إن كنت أنت من أجراه، فلا يلزمك شيء.','لم أكن أنا','{{params.secure_account_url}}','',[rows([('التغيير','{{params.change_label}}'),('الوقت','{{params.changed_at}}')])],0),
('a06','account-deleted','تم حذف حسابك','تم حذف حسابك','نفّذنا طلبك وحذفنا حسابك. قد نحتفظ ببعض السجلات بالقدر الذي يفرضه القانون فقط.','','','لم تطلب الحذف؟ راسلنا فورًا.',[],0),
('a07','draft','طلبك لم يكتمل بعد','أكمل من حيث توقفت','حفظنا ما أدخلته. لن نبدأ العمل على الطلب حتى ترسله.','أكمل الطلب',APP,'',[rows([SV,('الحالة','مسودة')])],0),
('a08','request-received','استلمنا طلبك','استلمنا طلبك','سيراجع فريقنا التفاصيل، ونخبرك هنا بكل ما نحتاجه منك.','متابعة الطلب',APP,'',[thread(0,S5),rows([REQ,SV])],0),
('a09','documents-needed','نحتاج مستندات لإكمال طلبك','نحتاج منك مستندات','ارفعها من هاتفك لنكمل طلبك. تأكد أن الصورة واضحة وكاملة الأطراف.','رفع المستندات',APP,'',[lst(['{{params.documents}}']),thread(1,S5)],0),
('a10','documents-reminder','مستنداتك ما زالت مطلوبة','طلبك ينتظر مستنداتك','توقف العمل على طلبك حتى تصلنا المستندات التالية.','رفع المستندات',APP,'رفعتها قبل قليل؟ تجاهل هذه الرسالة.',[lst(['{{params.documents}}']),thread(1,S5)],0),
('a11','under-review','مستنداتك قيد المراجعة','نراجع مستنداتك الآن','وصلتنا مستنداتك. إن احتجنا إلى تصحيح أو مستند إضافي، نخبرك مباشرة.','متابعة الطلب',APP,'',[thread(1,S5),rows([REQ,SV])],0),
('a12','quote-ready','عرض السعر جاهز لموافقتك','عرض السعر جاهز','راجع التفاصيل ووافق عليها من التطبيق. لا نبدأ ولا نطلب أي دفعة قبل موافقتك.','مراجعة العرض',APP,'',[rows([SV,AM]),thread(2,S5)],0),
('a13','quote-reminder','عرض السعر ينتظر ردك','عرضك ما زال بانتظارك','إن كان لديك سؤال عن السعر أو الخطوات، راسلنا ونوضح لك قبل أن تقرر.','مراجعة العرض',APP,'',[rows([SV,AM])],0),
('a14','invoice','فاتورتك {{params.invoice_number}}','فاتورتك جاهزة','هذه فاتورة أتعاب خدمتنا فقط. الرسوم الحكومية منفصلة عنها.','عرض الفاتورة',APP,'',[rows([INV,SV,AM]),thread(2,S5)],0),
('a15','payment-reminder','تذكير بالفاتورة {{params.invoice_number}}','فاتورتك لم تُدفع بعد','نكمل العمل على طلبك بعد استلام الدفعة.','عرض الفاتورة',APP,'دفعتها بالفعل؟ ارفع الإيصال من التطبيق.',[rows([INV,AM])],0),
('a16','payment-received','استلمنا دفعتك','استلمنا دفعتك','شكرًا لك. إيصالك محفوظ في التطبيق، وننتقل الآن إلى الخطوة التالية.','عرض الإيصال',APP,'',[rows([('رقم الإيصال','{{params.receipt_number}}'),AM]),thread(3,S5)],0),
('a17','receipt-rejected','نحتاج إيصالًا أوضح','لم نتمكن من اعتماد الإيصال','راجع السبب أدناه، ثم ارفع إيصالًا صحيحًا من التطبيق.','رفع إيصال صحيح',APP,'',[rows([('السبب','{{params.reason}}'),INV])],0),
('a18','government-fees','رسوم حكومية مطلوبة لإكمال طلبك','رسوم حكومية مطلوبة','تدفع هذه الرسوم للجهة الحكومية مباشرة، وليست جزءًا من أتعابنا.','تفاصيل الدفع',APP,'',[rows([('الجهة','{{params.authority}}'),('الرسوم','{{params.gov_amount}} درهم'),SV])],0),
('a19','invoice-adjusted','تعديل على فاتورتك','عدّلنا فاتورتك','تجد أدناه ما تغيّر. الفاتورة المحدّثة محفوظة في التطبيق.','عرض التفاصيل',APP,'',[rows([INV,('التعديل','{{params.adjustment}}'),('المبلغ الجديد','{{params.amount}} درهم')])],0),
('a20','submitted','قدّمنا معاملتك للجهة المختصة','قدّمنا معاملتك','معاملتك الآن لدى الجهة المختصة. نخبرك فور صدور أي تحديث منها.','متابعة الطلب',APP,'',[thread(3,S5),rows([('الجهة','{{params.authority}}'),('رقم المرجع','{{params.authority_ref}}')])],0),
('a21','completed','اكتملت معاملتك','اكتملت معاملتك','مستنداتك النهائية جاهزة في التطبيق. شكرًا لثقتك بنا.','تحميل المستندات',APP,'',[thread(4,S5,True),rows([REQ,SV])],0),
('a22','important-update','تحديث مهم على طلبك','تحديث مهم على طلبك','نعرف أن هذا ليس الخبر الذي تنتظره. هذا ما حدث، وهذه خطوتك التالية.','تواصل معنا','https://wa.me/971585144005','',[rows([('ما حدث','{{params.reason}}'),('الخطوة التالية','{{params.next_step}}'),REQ])],0),
('a23','rate','كيف كانت تجربتك معنا؟','كيف كانت تجربتك؟','رأيك يصل إلى فريقنا مباشرة، ويساعدنا على خدمتك بشكل أفضل.','قيّم الخدمة','{{params.review_url}}','يأخذ منك أقل من دقيقة.',[rows([SV])],0),
('a24','renewal','مستندك ينتهي قريبًا','مستندك ينتهي قريبًا','ابدأ التجديد مبكرًا لتتجنب الغرامات والتأخير.','ابدأ التجديد',APP,'',[rows([('المستند','{{params.document}}'),('تاريخ الانتهاء','{{params.expiry_date}}')])],1),
('l1','lead-received','استلمنا رسالتك','وصلتنا رسالتك','يتواصل معك أحد أفراد فريقنا. وإن كان الأمر عاجلًا، راسلنا على واتساب.','راسلنا على واتساب','https://wa.me/971585144005','',[lst(['نفهم ما تحتاجه','نرسل لك المستندات المطلوبة والسعر','نبدأ بعد موافقتك'])],1),
('l2','lead-documents','المستندات المطلوبة عادةً','جهّز مستنداتك مبكرًا','تختلف المتطلبات حسب الخدمة، لكن هذه أكثر ما يُطلب.','تأكد من متطلبات خدمتك','https://wa.me/971585144005','أرسل المستندات من التطبيق فقط، لا عبر البريد.',[lst(['جواز سفر ساري المفعول','الهوية الإماراتية أو الإقامة','صورة شخصية بخلفية بيضاء','الرخصة التجارية، للشركات'])],1),
('l3','lead-how','كيف نعمل، وماذا تدفع','كيف نعمل','خمس خطوات تتابعها كلها من هاتفك.','ابدأ طلبك','https://app.truthfulclearance.com','',[thread(0,S5),lst(['ترى السعر وتوافق عليه قبل أن نبدأ','أتعابنا منفصلة عن الرسوم الحكومية','الرسوم الحكومية تدفعها للجهة مباشرة'])],1),
('l4','lead-last','هل ما زلت تحتاج المساعدة؟','هل ما زلت تحتاج المساعدة؟','هذه آخر رسالة نرسلها لك بخصوص استفسارك. متى احتجت إلينا، نحن هنا.','راسلنا على واتساب','https://wa.me/971585144005','',[],1),
('m1','services','خدماتنا في مكان واحد','معاملاتك في مكان واحد','من الإقامة إلى تأسيس الشركة، فريق واحد يتابع معك من البداية إلى النهاية.','اختر خدمتك','https://app.truthfulclearance.com','',[lst(['الإقامة والتأشيرات','الهوية والمستندات الشخصية','تأسيس الشركات والرخص','تصديق المستندات'])],1),
('m2','business','معاملات شركتك، دون انتظار','ركّز على شركتك','نتولى معاملات موظفيك ورخصتك، وتتابعها أنت من شاشة واحدة.','تحدث معنا عن شركتك','https://wa.me/971585144005','',[lst(['تأشيرات الموظفين وتجديدها','تجديد الرخصة التجارية','تذكير قبل انتهاء كل مستند'])],1),
('m4','call','احجز مكالمة معنا','تحدث معنا قبل أن تبدأ','اشرح لنا ما تحتاجه، ونخبرك بالخطوات والمستندات والتكلفة.','احجز مكالمة','https://wa.me/971585144005','المكالمة لا تلزمك بشيء.',[],1),
]
def html(m):
    k,n,sub,ti,bo,bt,u,hint,pan,un=m
    first=pan[0] if k=='a04' else ''
    rest=pan[1:] if k=='a04' else pan
    top=f'<img src="{BASE}{k}.jpg" width="600" alt="" style="display:block;width:100%;height:auto;border:0;">'+txt(ti,34,'#fbf3e2',1.45,'13px 21px 0',700,'h1','h')+txt(bo,18,'#cfc4ae',1.7,'8px 34px 0')
    top+= (f'<div style="height:34px;line-height:34px;font-size:0;">&nbsp;</div>'+first) if first else ''
    top+= btn(bt,u) if bt else ''
    top+= txt(hint,15,'#9c907a',1.6,'0 34px 0' if bt else '13px 34px 0') if hint else ''
    gap='<div style="height:34px;line-height:34px;font-size:0;">&nbsp;</div>' if rest else ''
    foot=f'<table width="100%" {T}"><tr><td align="center" style="padding:34px 21px 13px;"><img src="{BASE}emblem.jpg" width="84" height="84" alt="TRUTHFUL" style="display:block;border:0;"></td></tr></table>'+txt('تحتاج مساعدة؟ <a href="https://wa.me/971585144005" style="color:#e9c27a;text-decoration:underline;">راسلنا على واتساب</a>',16,'#cfc4ae',1.7,'0 21px')
    foot+=txt('تروثفل لخدمات التخليص ذ.م.م<br>القصيص بلازا، دبي، الإمارات<br><a href="https://truthfulclearance.com/privacy" style="color:#9c907a;text-decoration:underline;">سياسة الخصوصية</a>'+(' &nbsp; <a href="{{ unsubscribe }}" style="color:#9c907a;text-decoration:underline;">إلغاء الاشتراك</a>' if un else ''),14,'#9c907a',1.8,'13px 21px 34px')
    return f'''<!DOCTYPE html><html lang="ar" dir="rtl" xmlns:v="urn:schemas-microsoft-com:vml"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>{sub}</title><style>body{{margin:0;padding:0}}@media (max-width:620px){{.h h1{{font-size:30px!important}}}}</style></head><body style="margin:0;padding:0;background-color:{BG};"><div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;">{bo}</div><table width="100%" bgcolor="{BG}" {T}background-color:{BG};"><tr><td align="center"><!--[if mso]><table width="600"><tr><td><![endif]--><table width="100%" bgcolor="{BG}" {T}width:100%;max-width:600px;margin:0 auto;background-color:{BG};"><tr><td>{top}{gap}{"".join(rest)}{foot}</td></tr></table><!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>'''
SMP={'code':'482 913','change_label':'تغيير كلمة المرور','changed_at':'25 ديسمبر، 11:40 مساءً','request_title_ar':'تجديد إقامة','request_ref':'<span dir="ltr">TR-4F82A1</span>','documents':'صورة جواز السفر، الصفحة الأولى','invoice_number':'<span dir="ltr">INV-2041</span>','amount':'850','receipt_number':'<span dir="ltr">RC-1187</span>','reason':'رقم العملية غير ظاهر في الصورة','authority':'الجهة المختصة','gov_amount':'420','adjustment':'خصم 100 درهم','authority_ref':'<span dir="ltr">58213907</span>','next_step':'تصحيح البيانات وإعادة التقديم','document':'الإقامة','expiry_date':'24 يناير 2027'}
if __name__=='__main__':
    import sys
    from playwright.sync_api import sync_playwright
    os.makedirs('out',exist_ok=True);os.makedirs('shot',exist_ok=True)
    fnt=''.join(f"@font-face{{font-family:Tahoma;font-weight:{w};src:url(data:font/woff2;base64,{base64.b64encode(open(f'node_modules/@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-{w}-normal.woff2','rb').read()).decode()});unicode-range:U+600-6FF,U+750-77F,U+FB50-FDFF,U+FE70-FEFF}}" for w in(400,700))
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for w,tag in((390,'m'),(680,'d')):
            pg=b.new_page(viewport={'width':w,'height':300},device_scale_factor=2)
            for m in M:
                h=html(m);open(f'out/{m[0]}-{m[1]}-ar.html','w').write(h)
                if m[0]=='a22':h=h.replace('{{params.reason}}','أعادت الجهة الطلب لتصحيح الاسم')
                if tag=='d' and m[0] not in('a01','a08'):continue
                h=re.sub(r'\{\{ ?params\.(\w+) ?\}\}',lambda q:SMP.get(q[1],'#'),h)
                body=re.search(r'<body[^>]*>(.*)</body>',h,re.S)[1]
                for f in set(re.findall(re.escape(BASE)+r'([\w.-]+)',body)):
                    pth=f'hero/{f}' if os.path.exists(f'hero/{f}') else f'th/{f}' if os.path.exists(f'th/{f}') else '../wt/emails/journey-v2/img/'+f
                    body=body.replace(BASE+f,'file://'+os.path.abspath(pth))
                # as a mail app shows it: LTR host page, white gutter, no <head> direction
                open('/tmp/p.html','w').write(f'<!DOCTYPE html><html dir="ltr"><meta charset=utf-8><style>{fnt}body{{margin:0;background:#fff}}@media (max-width:620px){{.h h1{{font-size:30px!important}}}}</style><body>{body}')
                pg.goto('file:///tmp/p.html');pg.evaluate('document.fonts.ready')
                sw=pg.evaluate('document.documentElement.scrollWidth')
                if sw>w:print('OVERFLOW',m[0],sw)
                pg.screenshot(path=f'shot/{m[0]}-{tag}.png',full_page=True)
