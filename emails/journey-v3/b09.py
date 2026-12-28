from bcommon import *
ink,mut,blue,soft="#0b1526","#3f4756","#0a6cf0","#f4f6fb"
def row(k,v,line=True):
    b=";border-bottom:1px solid #d6d9e0" if line else ""
    return f'<tr><td dir="rtl" align="right" style="padding:12px 0;font-size:14px;font-weight:800;color:{ink};white-space:nowrap{b}">{k}</td><td dir="rtl" align="left" style="padding:12px 0;font-size:14px;color:{mut}{b}">{v}</td></tr>'
def stage(h,x,c): return f'<tr><td dir="rtl" align="right" style="padding:8px 16px;border-right:3px solid {c};font-size:12px;line-height:1.7;color:#6b7280"><b style="font-size:15px;color:{ink}">{h}</b><br>{x}</td></tr>'
r=(logo()+t("تم استلام طلبك<br>ونحن نكمل معاملتك",23,ink,"4px 12px",1)+rule()
+box(t("طلبك بأيدٍ أمينة",15,ink,"16px 12px 2px",1)+t("بدأنا العمل، وسنخبرك عند كل خطوة",13,mut,"0 12px 16px"),soft)
+box(f'<tr><td style="padding:4px 14px">{T} dir="rtl">'+row("المعاملة",P("transaction_name"))+row("رقم الطلب",ltr(P("reference")))+row("الحالة","قيد المراجعة",False)+'</table></td></tr>'
 +box(t("رسومك الحكومية لا نستلمها أبدًا؛ سنرسل لك رابط الدفع الرسمي من الجهة الحكومية المختصة، تدفع مباشرة وتحتفظ بالإيصال، ونتقاضى أتعابنا فقط.",13,mut,"12px"),soft,"4px 12px 14px"),"#ffffff","10px 16px","#e3e6ee")
+t("رحلة معاملتك",20,ink,"14px 22px 0",1,"right")+rule(w=56,al="right")+t("كل معاملاتك في تطبيق واحد، في مكان واحد",13,"#062a5e","4px 22px 8px",1,"right")
+'<tr><td style="padding:0 22px">'+T+' dir="rtl">'+stage("استلمنا طلبك","الخطوة التالية: ارفع مستنداتك المطلوبة","#10d9a0")+stage("ارفع مستنداتك المطلوبة","ارفع كل مستند في مكانه داخل التطبيق","#10b5c0")+stage("نراجع ونكمل حتى الإصدار","نتابع مع الجهة حتى تستلم مستندك",blue)+'</table></td></tr>'
+t("&nbsp;",4)+btn(P("request_url"),"تابع معاملتك في التطبيق",blue,"#ffffff")+wa()+t("ونكمل معاملتك حتى الإصدار",14,"#062a5e","14px 16px",1)+foot(mut,"#0b6fbd"))
done("09",page("تم استلام طلبك",r,"#ffffff"),{"transaction_name":"تجديد إقامة عائلة","reference":"TR-2026-0001"})
