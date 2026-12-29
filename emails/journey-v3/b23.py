from b19_27_common import *
n="#1c1836";g="#5f5b72";pu="#3b1a6b";gold="#c5a15c"
grad="background-image:linear-gradient(#5b2d9a,#0d0c1c);"
def cmp(x,last=""): return f'<tr><td dir="rtl" align="right" style="padding:9px 6px;border-bottom:1px solid #e3e1ea;font-size:12px;font-weight:800;color:{n};">{x}</td><td width="44" align="center" style="border-bottom:1px solid #e3e1ea;color:#aaa7b5;">—</td><td width="66" align="center" bgcolor="#e6e1f4" style="border-bottom:1px solid #e3e1ea;color:{pu};font-weight:800;">&#10004;&#65038;</td></tr>'
start=btn(p("renewal_url"),"ابدأ التجديد الآن",pu,"#ffffff")
rows=logo(n)+t("&nbsp;",6)
rows+=box(t("تجديدك القادم مع تروثفل",18,"#fff","18px 10px 12px",800)+box(t("موعد الانتهاء يقترب",15,n,"14px 10px 2px",800)+t(p("transaction_name"),13,n,"0 10px",800)+t("تاريخ الانتهاء: "+ltr(p("expiry_date")),12,g,"2px 10px 12px")+rule("70%",gold,3)+t("&nbsp;",6),"#ffffff",pad="0 18px 10px")+t("مستنداتك محفوظة",12,pu,"6px 10px",800,"background:#e6e1f4;")+t("&nbsp;",6),pu,extra=grad)
rows+=box(t("تذكير التجديد",22,n,"18px 10px 4px",800)+rule("60px",gold,3)+t("تتذكّر معاملتك السابقة مع تروثفل؟",14,n,"12px 12px 4px",800)
 +t("استلمنا مستنداتك، راجعناها في مكانها، تابعنا معك خطوة بخطوة، وأكملنا المعاملة حتى الإصدار. واليوم نذكّرك قبل الموعد، لأن موعد "+p("transaction_name")+" يقترب.",13,g,"0 14px 10px")
 +t("البدء من الآن هو المنطق الصحيح: يمنحنا وقتًا كافيًا لمراجعة مستنداتك المحفوظة، وطلب ما ينقص إن وُجد، وتجهيز التجديد وتقديمه قبل الانتهاء دون استعجال في اللحظة الأخيرة.",13,g,"0 14px 10px")
 +t("لن تبدأ من الصفر. حسابك ومستنداتك وطلبك السابق في التطبيق،",13,g,"0 14px")+t("وكل معاملاتك في تطبيق واحد، في مكان واحد.",13,pu,"0 14px 12px",800)
 +t("رقم الطلب السابق: "+ltr(p("reference")),12,g,"6px 10px 12px",400,"background:#e6e1f4;")+t("&nbsp;",6)+start,"#f7f6fa")
rows+=box(t("لماذا تبدأ مع تروثفل من الآن؟",17,n,"18px 10px 4px",800)+rule("60px",gold,3)+t("لأن التجديد ليس موعدًا فقط؛ هو نفس الرحلة التي تعرفها: مستندات محفوظة، فحص واضح، ومتابعة حتى الإصدار.",13,g,"10px 14px")
 +block(f'<tr><td dir="rtl" align="right" style="padding:8px 6px;font-size:12px;font-weight:800;color:{n};">المقارنة</td><td dir="rtl" align="center" style="font-size:11px;color:{g};">وحدك</td><td dir="rtl" align="center" bgcolor="#e6e1f4" style="border-top:4px solid {pu};font-size:11px;font-weight:800;color:{pu};">مع تروثفل</td></tr>'+"".join(cmp(x) for x in ["مستنداتك محفوظة","فحص كل مستند في مكانه","تنبيه قبل الموعد","متابعة كل خطوة في التطبيق","رسوم منفصلة وواضحة","نكمل حتى الإصدار"]),"0 10px","",'dir="rtl"')
 +t("وخدماتك كلها تبقى قريبة: إقامة العائلة، الهوية، الرخص، التصديق، وإيجاري — من التطبيق نفسه.",12,g,"10px 14px 16px"),"#ffffff")
rows+=start+btn(WA,"WhatsApp","#25d366","#ffffff")+t("الرسوم الحكومية تُدفع للجهة المختصة مباشرة عبر رابط الدفع الرسمي، ولا نستلمها أبدًا؛ أتعاب تروثفل منفصلة ومعلنة.",11,g,"0 20px")+footer(text=n,muted=g,line=pu)
save(23,"تذكير التجديد",rows,"#e8e8ee")
