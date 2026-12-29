from b19_27_common import *
gold="#c5a15c";s="#e6c6d6";c="#faf5e9";d="#2a0c1e";br="#8d6a32";wine="#7d1d48";l="#e6dcc0"
rows=logo()+t("ردّنا على استفسارك",24,"#fff","12px 12px 4px",800)+rule("90px",gold,3)+t("فريق تروثفل راجع استفسارك، وهذا ردّنا عليك:",14,s,"12px 16px 16px")
rows+=box(t("&#8221;",44,wine,"6px 10px 0",800,"line-height:1;")+t("سؤالك",12,br,"0 10px",800)+t("«استفسار عن معاملة»",13,"#6d5a63","2px 10px 8px")+rule("85%",gold,2)
 +t("ردّ فريق تروثفل",13,wine,"10px 10px 4px",800)+t("شكرًا لتواصلك معنا. راجعنا استفسارك، وتجد ردّنا كاملًا مع كل تفاصيل معاملتك داخل التطبيق.",14,d,"0 16px 10px")
 +lines(row("رقم الاستفسار",ltr(p("reference")),l,br,d)+row("الحالة","تم الرد","",br,d))+t("&nbsp;",6),c,gold)
rows+=(t("إن بقي أي شيء غير واضح، ردّ علينا في الاستفسار نفسه من التطبيق، وسنكمل معك من حيث توقّفنا.",12,s,"0 20px 14px")
 +pill(btn(p("inquiry_url"),"اقرأ الرد كاملاً في التطبيق",gold,d))+pill(btn(p("inquiry_reply_url"),"رد على استفسارك","#ffffff",d))+wa()+footer(text="#e6cd95",muted="#dcc7d2",line=gold))
save(27,"ردّنا على استفسارك",rows,"#4a1233")
