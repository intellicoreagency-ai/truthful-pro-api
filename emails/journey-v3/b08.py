from bcommon import *
ink,paper="#121212","#f2f0ea"
r=(logo("#0d0a05",64)
+f'<tr><td bgcolor="{paper}" style="background:{paper}">{T}>'
+t("تنبيه تغيير البريد",14,"#77746d","24px 22px 0",1)+t("تم تغيير بريدك الإلكتروني",23,ink,"4px 22px",1,"right")+rule("#b9954f",56,"right")
+t("تم تغيير البريد الإلكتروني المرتبط بحسابك في تروثفل. من الآن سجّل دخولك ببريدك الجديد، وستصلك عليه تحديثات معاملاتك وتنبيهاتها، ومعاملاتك ومستنداتك محفوظة كما هي.",14,"#222222","8px 22px",al="right")
+box(t("بريدك الجديد",14,ink,"14px 14px 0",1,"right")+t('<span dir="ltr">{{ params.new_email }}</span>',14,"#777777","2px 14px 14px",al="right"),"#ffffff","12px 22px","#c9c7c2")
+t(f'<a href="{WA}" style="color:{ink};text-decoration:none">لم أطلب هذا التغيير؟ أخبرنا فورًا</a>',15,ink,"8px 22px",1,"right")
+t("كل معاملاتك في تطبيق واحد، في مكان واحد.",13,"#0c2a57","10px 22px 24px",1,"right")+'</table></td></tr>'
+'<tr><td height="14" bgcolor="#2a1f0a" style="font-size:0;border-top:3px solid #d2a83c;border-bottom:3px solid #d2a83c">&nbsp;</td></tr>'
+t("&nbsp;",4)+wa()+btn(APP,"افتح التطبيق","#ffffff",ink,"#a9a9a9")+foot("#222222","#0b6fbd"))
done("08",page("تنبيه تغيير البريد",r,"#ffffff"),{"new_email":"new.email@example.com"})
