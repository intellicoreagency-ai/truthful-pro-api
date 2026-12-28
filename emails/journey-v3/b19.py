from b19_27_common import *
def step(m,a,b): return f'<td dir="rtl" width="33%" align="center" valign="top">{dot("#e3ecf7",48,20,m,"#0d6efd")}<div dir="rtl" style="font-size:13px;font-weight:800;color:#fff;padding-top:8px;">{a}</div><div dir="rtl" style="font-size:11px;color:#c5d3ea;line-height:1.5;">{b}</div></td>'
def li(x): return f'<tr><td dir="rtl" align="right" style="padding:5px 0;font-size:13px;color:#e3ecf7;line-height:1.6;">&#10004;&#65038; {x}</td></tr>'
k="#5b6b85";v="#0a1c3e";l="#c5d3ea"
rows=logo()+t("إشعار تقديم معاملة",12,"#8fbaf5","6px 12px 4px",700)+rule("76px","#0d6efd",3)+t("&nbsp;",6)
rows+=box(t("تم تقديم معاملتك",23,v,"20px 12px 4px",800)+rule("110px","#0d6efd",3)
 +t("قدّمنا معاملتك إلى الجهة المختصة،<br>وهي الآن قيد المعالجة لديها.<br>سنخبرك فور صدور أي تحديث<br>من التطبيق مباشرة.",13,k,"10px 12px")
 +t("لا حاجة لأي إجراء منك الآن",13,"#2563b8","0 12px 8px",800)
 +t("&#10004;&#65038; تم التقديم لدى الجهة المختصة",13,"#0d6efd","8px 12px",800,"border-top:2px dotted #0d6efd;")
 +lines(row("المعاملة",p("transaction_name"),l,k,v)+row("رقم الطلب",ltr(p("reference")),l,k,v)+row("قُدّمت إلى","الجهة المختصة",l,k,v)+row("الحالة","قيد المعالجة","",k,v))
 +t("احتفظ برقم الطلب لمتابعة معاملتك في التطبيق",11,k,"6px 12px 16px"),"#e3ecf7","#2563b8",radius=18)
rows+=block("<tr>"+step("&#10004;&#65038;","راجعنا","مستنداتك كاملة")+step("&#10004;&#65038;","قدّمنا","إلى الجهة المختصة")+step("&#8987;&#65038;","بانتظار","المعالجة والإصدار")+"</tr>","6px 12px 18px","",'dir="rtl"')
rows+=t("في هذه الأثناء",17,"#fff","6px 12px 6px",800)+lines(li("تابع حالة معاملتك من التطبيق في أي وقت")+li("إن طلبت الجهة المختصة أي شيء، سنخبرك فورًا")+li("عند اكتمال المعاملة سنعلمك مباشرة"))
rows+=box(t("الرسوم الحكومية منفصلة عن أتعاب تروثفل",13,"#fff","12px 10px 4px",800)+t("إن استحقت، تصلك برابط دفع رسمي من الجهة وتدفعها مباشرة مع الاحتفاظ بالإيصال؛ لا نستلمها أبدًا",11,"#c5d3ea","0 12px 12px"),"#0d2f5f","#2563b8")
rows+=pill(btn(p("request_url"),"تابع طلبك في التطبيق","#0d6efd","#ffffff"))+wa()+footer(muted="#c5d3ea",line="#2563b8")
save(19,"تم تقديم معاملتك",rows,"#081c3c")
