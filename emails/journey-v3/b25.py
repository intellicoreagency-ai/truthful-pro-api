from b19_27_common import *
gold="#c5a15c";s="#cfc2ea";c="#1b1438";l="#3d3566"
clock=f'<table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr><td width="210" height="210" align="center" valign="middle" style="width:210px;height:210px;border:7px solid #d5d8e4;border-radius:115px;"><div dir="rtl" style="font-size:12px;font-weight:800;color:{s};">موعدك الساعة</div><div dir="ltr" style="font-size:36px;font-weight:800;color:#fff;line-height:1.3;white-space:nowrap;">{p("time")}</div><div dir="rtl" style="font-size:12px;font-weight:800;color:#e6cd95;">بتوقيت دبي</div></td></tr></table>'
rows=logo()+t("تذكير بموعدك",25,"#fff","12px 12px 4px",800)+rule("80px",gold,3)+t("نراك قريبًا — هذا تذكير بموعدك المحفوظ عندنا.",14,s,"12px 16px 16px")+f'<tr><td align="center" style="padding:0 0 18px;">{clock}</td></tr>'
rows+=box(lines(row("المكان","القصيص بلازا، القصيص الصناعية ٢، دبي",l,"#e6cd95")+row("رقم الحجز",ltr(p("reference")),"","#e6cd95"))+t("حضّر المستندات المطلوبة من التطبيق قبل الحضور، وسنراجعها معك في الموعد ونكمل معاملتك حتى الإصدار.",12,s,"4px 12px 14px"),c,gold)
rows+=(pill(btn(p("appointment_confirm_url"),"أكّد حضورك",gold,c))+pill(btn("https://www.google.com/maps/search/?api=1&amp;query=Al+Qusais+Plaza+Al+Qusais+Industrial+Area+2+Dubai","الاتجاهات إلى الموقع","#ffffff",c))
 +outline(p("appointment_url"),"تعديل أو إلغاء الموعد","#ffffff","#d5d8e4")+wa()+t("إن تغيّر ظرفك عدّل الموعد أو ألغه من التطبيق قبل الموعد، حتى نحفظ وقتك ووقت غيرك.",12,s,"6px 18px")+footer(muted=s,line=gold))
save(25,"تذكير بموعدك",rows,"#2a1c5e")
