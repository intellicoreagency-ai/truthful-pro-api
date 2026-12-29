from b19_27_common import *
gold="#c5a15c";s="#b9ded3";c="#faf5e9";d="#0f2420";br="#7a6235";l="#e6dcc0"
rows=logo()+t("وصلنا استفسارك",25,"#fff","12px 12px 4px",800)+rule("80px",gold,3)+t("شكرًا لتواصلك مع تروثفل — استفسارك عندنا الآن،<br>وفريقنا يراجعه وسنرد عليك هنا وفي التطبيق.",13,s,"12px 16px 16px")
rows+=box(t("&nbsp;",8)+'<tr><td align="center">'+dot(gold,58,28,fg="#0f2420")+'</td></tr>'+t("تم فتح طلب دعم لاستفسارك",14,"#fff","10px 10px 18px",800),"#0b5c4d",gold,pad="0 28px 16px")
rows+=box(t("موضوع الاستفسار",12,br,"14px 10px 0",800)+t("«استفسار عن معاملة»",18,d,"2px 10px 8px",800)+rule("70%",gold,2)+lines(row("رقم الاستفسار",ltr(p("reference")),l,br,d)+row("الحالة","قيد المراجعة",l,br,d)+row("الرد","سيصلك في التطبيق وبالبريد","",br,d))+t("&nbsp;",6),c,gold)
rows+=(t("لا حاجة لإرسال الاستفسار مرة أخرى؛ إن أردت إضافة تفاصيل أو مستند، أضفه إلى الاستفسار نفسه من التطبيق.",12,s,"0 20px 14px")
 +pill(btn(p("inquiry_url"),"تابع استفسارك في التطبيق",gold,d))+pill(btn(p("inquiry_add_url"),"أضف تفاصيل أو مستندًا","#ffffff",d))+wa()+footer(text="#e6cd95",muted="#c5d5d0",line=gold))
save(26,"وصلنا استفسارك",rows,"#06372e")
