from bcommon import *
ink,mut,navy="#121720","#596073","#0c2a57"
code=f'<tr><td align="center" style="padding:14px 24px"><div dir="ltr" style="display:inline-block;padding:18px 16px 18px 24px;background:#f7f8fb;border:1px solid #dfe3ea;border-radius:16px;font-size:28px;font-weight:800;letter-spacing:8px;white-space:nowrap;color:{navy}">{P("code")}</div></td></tr>'
r=(logo()+t("إعادة تعيين كلمة المرور",22,ink,"18px 12px 4px",1)+rule("#c4a155")
+t("وصلنا طلب إعادة تعيين كلمة مرور حسابك في تروثفل. افتح التطبيق وأدخل الرمز التالي لتعيين كلمة مرور جديدة، وتبقى معاملاتك ومستنداتك محفوظة كما هي.",14,mut,"10px 22px")
+code+btn(APP,"افتح تطبيق تروثفل",ink,"#ffffff")
+t("هذا الرمز لمرة واحدة فقط، وصالح لمدة ١٠ دقائق.",14,ink,"10px 20px",1)
+t("لم تطلب إعادة تعيين كلمة المرور؟ تجاهل هذه الرسالة، ولن تتغيّر كلمة مرورك. لا تشارك الرمز مع أي شخص؛ فريق تروثفل لن يطلبه منك أبدًا.",13,mut,"4px 22px")
+t("كل معاملاتك في تطبيق واحد، في مكان واحد.",13,navy,"12px 20px",1)+wa()+foot(mut,"#0b6fbd"))
done("07",page("إعادة تعيين كلمة المرور",r,"#ffffff"),{"code":"739052"})
