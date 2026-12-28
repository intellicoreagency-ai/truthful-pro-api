from bcommon import *
ink,mut,blue="#1c1c1c","#555a60","#0a5cf5"
def H(x,s=20): return t(x,s,ink,"8px 24px 2px",1,"right")
def B(x): return t(x,13,mut,"2px 24px",al="right")
def K(x): return t(x,12,mut,"18px 24px 0",1,"right")
def step(x,on): 
    c=blue if on else "#c9ccd2"
    return f'<tr><td dir="rtl" align="right" style="padding:8px 24px;font-size:14px;font-weight:800;color:{ink}"><span style="display:inline-block;width:22px;height:22px;line-height:22px;border:2px solid {c};border-radius:22px;text-align:center;color:{c};font-size:12px">&#10003;&#65038;</span>&nbsp; {x}</td></tr>'
def svc(h,x): return f'<tr><td dir="rtl" align="right" style="padding:14px 24px;border-top:1px solid #e6e6e6;font-size:12px;line-height:1.8;color:{mut}"><b style="font-size:15px;color:{ink}">{h}</b><br>{x}</td></tr>'
r=(logo()+K("تم تأكيد حسابك")+H("حسابك جاهز",24)+B("كل معاملاتك في تطبيق واحد، في مكان واحد: تطلب، ترفع مستنداتك، وتتابع حتى الإصدار.")
+btn(P("new_request_url"),"ابدأ معاملتك الأولى",blue,"#ffffff")
+K("خطواتك التالية")+step("اختر خدمتك من مكان واحد",1)+step("ارفع مستنداتك مرة واحدة",0)+step("تابع معاملتك حتى الإصدار",0)
+H("من هنا تبدأ كل معاملاتك")+B("إقامة، هوية، رخصة، إيجاري وتصديق — اختر خدمتك، ونحن نكمل معاملتك حتى الإصدار.")
+svc("خدمات الأفراد والعائلة","الإقامة والهوية ولمّ الشمل بمتابعة واضحة")+svc("خدمات الشركات","تأسيس وتجديد الرخص وبطاقة المنشأة")+svc("التصديق والإيجاري","تصديق المستندات وتسجيل العقود دون تنقّل")
+btn(P("companies_url"),"اكتشف خدماتنا","#ffffff",blue,blue)
+box(K("رسومك الحكومية بأمان ووضوح")+H("لا نستلم رسومك الحكومية أبدًا",17)+B("عند استحقاق أي رسوم حكومية، نرسل لك رابط الدفع الرسمي الصادر من الجهة الحكومية المختصة، فتدفعها مباشرة للجهة وتحتفظ بالإيصال. نحن نتقاضى أتعابنا فقط، ونكمل معاملتك حتى الإصدار.")+btn(APP,"افتح التطبيق","#ffffff",blue,blue),"#f5f5f5")
+t("تحتاج مساعدة؟",17,ink,"14px 16px 0",1)+t("فريق تروثفل جاهز يرشدك لخدمتك الصحيحة من أول خطوة.",13,mut)+wa()+foot(mut,blue))
done("04",page("تم تأكيد حسابك",r,"#ffffff"))
