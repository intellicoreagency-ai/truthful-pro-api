from b19_27_common import *
d="#3f3c42"
def half(c,w,pad,inner): return f'<div style="max-width:{w}px;margin:0 auto;background:{c};border-radius:{w//2}px {w//2}px 0 0;padding:{pad}px {pad}px 0;">{inner}</div>'
core='<div style="height:70px;line-height:70px;background:#f47d30;border-radius:80px 80px 0 0;color:#fff;font-size:40px;font-family:Arial;text-align:center;">&#10004;&#65038;</div>'
art=half("#ffcd00",300,24,half("#ffffff",252,28,core))
rows=logo(d)+t("اكتملت معاملتك",29,d,"12px 12px 2px",800)+rule("110px","#f47d30",4)+t("جاهز للتنزيل من التطبيق",18,d,"8px 12px 20px",800)
rows+=f'<tr><td align="center" style="padding:0 20px;">{art}</td></tr>'
inner=(t("صدرت وثيقتك، والنسخة النهائية موجودة الآن<br>في حسابك داخل التطبيق.",14,d,"20px 14px 10px")
 +t(p("transaction_name")+"<br>رقم الطلب "+ltr(p("reference")),13,"#6b686f","0 12px 14px")
 +pill(btn(p("document_url"),"نزّل وثيقتك من التطبيق","#f47d30","#ffffff"))+wa()
 +t("راجع بيانات الوثيقة واحتفظ بنسخة منها في مكان آمن، وسنذكّرك قبل موعد التجديد.<br>الرسوم الحكومية دُفعت للجهة المختصة مباشرة عبر رابط الدفع الرسمي، ولم نستلمها أبدًا.",12,"#6b686f","8px 14px"))
rows+=block(inner,"0","background:#fffbee;")
rows+=block(footer(muted="#d0ced3",line="#66626a"),"0","background:#3f3c42;")
save(21,"اكتملت معاملتك",rows,"#ffe14d")
