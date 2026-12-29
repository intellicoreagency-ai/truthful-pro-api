from b19_27_common import *
def rate(x): return f'<td width="33%" align="center" style="padding:0 3px;"><a href="{p("review_url")}" style="display:block;padding:10px 2px;border:1px solid #fff;border-radius:22px;font-size:12px;font-weight:800;color:#fff;text-decoration:none;">{x}</a></td>'
inner=(t("رأيك يهمنا",27,"#fff","24px 12px 2px",800)+rule("60px","#ffffff",3)+t("اكتملت معاملتك، ونقدّر رأيك بصراحة.",15,"#fff","14px 12px 4px")+t("اختر ما يعبّر عن تجربتك، وسنقرأ كل ملاحظة.",13,"#bdbdbd","0 12px 16px")
 +block("<tr>"+rate("راضٍ جدًا")+rate("راضٍ")+rate("يحتاج تحسين")+"</tr>","0 12px 14px","",'dir="rtl"')
 +t(p("transaction_name")+"<br>رقم الطلب "+ltr(p("reference")),12,"#bdbdbd","0 12px 14px")
 +pill(btn(p("review_url"),"قيّم تجربتك الآن","#ffffff","#000000"))+wa()+footer(muted="#bdbdbd",line="#333333"))
rows=logo("#111111")+t("&nbsp;",6)+box(inner,"#000000",pad="0 14px 20px",radius=22)
save(22,"رأيك يهمنا",rows,"#ffffff")
