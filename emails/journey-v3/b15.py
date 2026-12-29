from common_b import *
d="#004247";k="#06393d";m="#4d6163";ln="#d5e6df"
emit(15,"تذكير الدفع",sec(d,logo("#d6f3e6")+h("تذكير لطيف<br><span style=\"color:#c9efd9;\">بفاتورتك</span>","#ffffff","16px 12px 8px",23)+rule("60px","#c9efd9")+t("خطوة واحدة<br>ونكمل معاملتك",17,"#ffffff","12px 16px 24px",800))
+t("مرحبًا بك،",18,k,"20px 16px 8px",800)+t("نذكّرك بأن فاتورة أتعاب تروثفل لمعاملتك ما زالت<br>بانتظار الدفع في التطبيق. عند إتمام الدفع نكمل<br>معاملتك مباشرة حتى الإصدار.",13,m,"0 16px 16px")
+rows_(row("المعاملة",P("transaction_name"),ln,m,k)+row("رقم الطلب",ltr(P("reference")),ln,m,k)+row("المستحق الآن",money(P("amount")),"",m,k),"0 20px 16px","background:#e9f7f0;border-radius:16px;border-collapse:separate;padding:4px 14px;")
+btn(P("invoice_url"),"ادفع الفاتورة في التطبيق",d,"#ffffff")+outline(P("invoice_url"),"عرض الفاتورة",d)
+t("إذا كنت قد دفعت بالفعل، فتجاهل هذا التذكير؛<br>سيُحدَّث طلبك في التطبيق عند تأكيد الدفع.",13,m,"8px 16px 14px")+rule("80%",ln,1)
+t("هذه الفاتورة لأتعاب تروثفل فقط. الرسوم الحكومية منفصلة،<br>تدفعها للجهة المختصة مباشرة عبر رابط الدفع الرسمي،<br>وتحتفظ بالإيصال؛ لا نستلم الرسوم الحكومية أبدًا.",13,m,"14px 16px 16px")+wa()+footer(k,m,ln),"#ffffff")
