from bcommon import *
ink,mut,navy="#151b26","#596073","#0c2a57"
def code(): return f'<tr><td align="center" style="padding:14px 24px"><div dir="ltr" style="display:inline-block;padding:18px 16px 18px 24px;background:#f4f8fd;border:1px solid #dbe3ee;border-radius:16px;font-size:28px;font-weight:800;letter-spacing:8px;white-space:nowrap;color:{navy}">{P("code")}</div></td></tr>'
def chip(k,x): return btn(P(k),x,"#f4f8fd",navy,"#dbe3ee")
r=(box(logo("#121419")+t("رمز التحقق الخاص بك",21,ink,"20px 12px 4px",1)+rule()
 +t("استخدم هذا الرمز لإتمام تسجيل دخولك إلى حسابك في تروثفل.<br>الرمز صالح لمدة ١٠ دقائق فقط، ثم ينتهي تلقائيًا.",14,mut)+code()
 +t("لا تشارك هذا الرمز مع أي شخص؛ فريق تروثفل لن يطلبه منك أبدًا، لا بالهاتف ولا عبر WhatsApp.",13,ink,"4px 18px",1)
 +t("لم تطلب هذا الرمز؟ تجاهل هذه الرسالة، ولن يتغيّر شيء في حسابك. وإن تكرّر الأمر، تواصل معنا فورًا.",13,mut,"6px 18px")+wa()+t("&nbsp;",6),"#ffffff","12px")
+box(t("كل معاملاتك في تطبيق واحد، في مكان واحد",17,navy,"20px 18px 0",1,"right")+rule(w=60,al="right")
 +t("إقامة، هوية، رخصة تجارية، إيجاري وتصديق — تطلب وترفع مستنداتك وتتابع حتى الإصدار من حسابك نفسه.",13,mut,"6px 18px",al="right")
 +t("رسومك الحكومية لا نستلمها أبدًا: نرسل لك رابط الدفع الرسمي من الجهة الحكومية المختصة، فتدفعها مباشرة وتحتفظ بالإيصال، ونتقاضى أتعابنا فقط ونكمل معاملتك حتى الإصدار.",13,mut,"6px 18px",al="right")
 +chip("individuals_url","خدمات الأفراد")+chip("companies_url","خدمات الشركات")+chip("residents_url","خدمات الوافدين")+t("&nbsp;",6),"#ffffff","12px")
+foot(mut,"#0b6fbd"))
done("06",page("رمز التحقق",r,"#eef0f4"),{"code":"482916"})
