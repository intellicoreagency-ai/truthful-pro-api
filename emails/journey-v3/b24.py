from b19_27_common import *
n="#191523";g="#6b6778";gold="#c5a15c";l="#e2ddcf"
rows=logo("#d5d0e0")+t("تم تأكيد حجز موعدك",23,"#fff","12px 12px 4px",800)+rule("80px",gold,3)+t("موعدك محفوظ عندنا، وسنكون بانتظارك في الوقت المحدد.",14,"#d5d0e0","12px 16px 2px")+t("كل معاملاتك في تطبيق واحد، في مكان واحد.",12,"#e6cd95","0 12px 16px",800)
time=("<tr>"+f'<td dir="rtl" width="40%" align="center" bgcolor="#d5b470" style="border-radius:12px;padding:12px 4px;"><div style="font-size:11px;font-weight:800;color:{n};">يوم الموعد</div><div style="font-size:32px;font-weight:800;color:{n};line-height:1.3;">{p("appointment_day")}</div><div dir="rtl" style="font-size:12px;font-weight:800;color:{n};">{p("appointment_month")}</div></td><td width="8"></td>'
 +f'<td dir="rtl" align="center" bgcolor="#ffffff" style="border-radius:12px;border:1px solid {l};padding:12px 4px;"><div style="font-size:11px;font-weight:800;color:{g};">الساعة</div><div dir="ltr" style="font-size:30px;font-weight:800;color:{n};line-height:1.3;white-space:nowrap;">{p("time")}</div><div style="font-size:12px;font-weight:800;color:{gold};">بتوقيت دبي</div></td></tr>')
ticket=(block(time,"14px 14px 10px","border-collapse:separate;",'dir="rtl"')+rule("90%",l,2)
 +lines(row("المكان","القصيص بلازا، القصيص الصناعية ٢، دبي",l,gold,n)+row("رقم الحجز",ltr(p("reference")),l,gold,n)+row("الحالة","مؤكد","",gold,n))
 +t("أضف الموعد إلى تقويمك حتى لا يفوتك،<br>وإن تغيّر ظرفك عدّله أو ألغه من التطبيق قبل الموعد.",12,g,"8px 12px")+t("سنذكّرك قبل الموعد، ونرسل لك قائمة التحضير والمستندات المطلوبة.",12,n,"0 12px 16px",800))
body=(t("&nbsp;",6)+box(ticket,"#f7f6f0",gold)+btn(p("calendar_url"),"أضف إلى التقويم",gold,n)+outline(p("appointment_url"),"تعديل أو إلغاء الموعد",n,gold,"#ffffff").replace("border-radius:28px","border-radius:12px")+btn(WA,"WhatsApp","#25d366","#ffffff")
 +t("حضّر مستنداتك من التطبيق قبل الحضور، وسنراجعها معك في الموعد ونكمل معاملتك حتى الإصدار. الرسوم الحكومية تُدفع للجهة المختصة مباشرة عبر رابط الدفع الرسمي، ولا نستلمها أبدًا.",12,g,"6px 18px 18px"))
rows+=block(body,"0","background:#e8e8ee;")+footer(muted="#c9c4d4",line=gold)
save(24,"تم حجز موعدك",rows,n)
