from common_b import *
p="#4f3a57";k="#242230";m="#6a6676";ln="#e2e6ee"
sumr=rows_(row("أتعاب تروثفل لإنجاز المعاملة",money(P("amount")),ln,m,k)+row("الرسوم الحكومية","منفصلة، لا تشملها الفاتورة",ln,m,k)+row("إجمالي الفاتورة",money(P("amount")),"",k,k),"0 20px 14px","background:#f0f4fa;padding:6px 14px;")
emit(14,"الفاتورة",sec(p,logo("#ffffff")+gap())
+h("فاتورتك من تروثفل",k,"20px 12px 8px",23)+rule("60px",p)+t("فاتورة أتعاب تروثفل لمعاملتك، جاهزة في التطبيق",13,m,"12px 16px 2px")+t("رقم الطلب "+ltr(P("reference")),12,m,"0 16px 14px")
+rows_(row("المستحق الآن",money(P("amount")),ln,m,k)+row("المعاملة",P("transaction_name"),ln,m,k)+row("الحالة","بانتظار الدفع","",m,k))
+h("ملخص الفاتورة",k,"18px 16px 6px",18)+rule("50px",p)+gap()+sumr
+btn(P("invoice_url"),"ادفع الفاتورة في التطبيق",p,"#ffffff")+outline(P("invoice_pdf_url"),"تنزيل الفاتورة",p)
+t("هذه الفاتورة لأتعاب تروثفل فقط. الرسوم الحكومية منفصلة،<br>تدفعها للجهة المختصة مباشرة عبر رابط الدفع الرسمي،<br>وتحتفظ بالإيصال؛ لا نستلم الرسوم الحكومية أبدًا،<br>ونكمل معاملتك حتى الإصدار.",13,m,"10px 16px 16px")+wa()+footer(k,m,ln),"#ffffff")
