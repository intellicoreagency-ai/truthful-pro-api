from lib import *
SCRATCH="/tmp/claude-0/-home-claude-truthful-pro-api/3b69db0c-bd80-5feb-b346-d725a895f51c/scratchpad"
I="https://img.mailinblue.com/12673796/images/rnb/original/"
def P(n): return "{{ params.%s }}"%n
def img(src,w,alt): return f'<tr><td align="center" style="padding:0;"><img src="{I}{src}" width="{w}" alt="{alt}" style="display:block;width:100%;max-width:{w}px;height:auto;border:0;"></td></tr>'
def head(title,sub,tc="#ffffff",sc="#d5ddec",ac="#c5a15a"):
    return t(title,21,tc,"10px 12px 6px",800)+rule("70px",ac,3)+t(sub,14,sc,"12px 16px 16px")
def foot(line,hl="#e8cf98",muted="#c3cbe0"):
    f=footer("#ffffff",muted,line).replace('color:#ffffff;line-height:1.6;">كل',f'color:{hl};line-height:1.6;">كل')
    return f
def card(inner,bg,border,pad="0 16px 12px"): return block(inner,pad,f"border:1px solid {border};border-radius:14px;border-collapse:separate;background:{bg};")
def two(a,b): return f'<tr><td style="padding:0 16px 10px;">{TABLE} dir="rtl"><tr><td width="49%" valign="top">{a}</td><td width="2%">&nbsp;</td><td width="49%" valign="top">{b}</td></tr></table></td></tr>'
def box(rows,bg,border): return f'{TABLE} style="border:1px solid {border};border-radius:12px;border-collapse:separate;background:{bg};">{rows}</table>'
def chip(x,bg,fg,bd="",size=12,pad="0 16px 12px"): return f'<tr><td align="center" style="padding:{pad};"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td dir="rtl" align="center" style="padding:7px 18px;border-radius:30px;background:{bg};border:1px solid {bd or bg};font-size:{size}px;font-weight:800;color:{fg};">{x}</td></tr></table></td></tr>'
def num(n,text,c="#ffffff",sub="",bg="#0f3479",fg="#ffffff",line=""):
    b=f"border-bottom:1px solid {line};" if line else ""
    s=f'<div dir="rtl" style="font-size:12px;font-weight:400;color:#c3cbe0;">{sub}</div>' if sub else ""
    return f'<tr><td width="34" valign="top" style="padding:9px 0;{b}">{dot(bg,26,13,n,fg)}</td><td dir="rtl" align="right" style="padding:9px 10px;{b}font-size:13px;font-weight:{800 if sub else 400};color:{c};line-height:1.6;">{text}{s}</td></tr>'
def three(items,bg,fg,tc): return '<tr><td style="padding:4px 10px 14px;">'+TABLE+' dir="rtl"><tr>'+''.join(f'<td width="33%" valign="top" align="center">{dot(bg,30,14,n,fg)}<div dir="rtl" style="font-size:11px;font-weight:800;color:{tc};padding-top:6px;">{x}</div></td>' for n,x in items)+'</tr></table></td></tr>'
E={}
G="#c5a15a"
LG=f'<tr><td align="center" style="padding:24px 0 4px;"><img src="{LOGO}" width="72" height="72" alt="Truthful" style="display:block;border:0;"></td></tr>'
def who(av,a,b,bd): return box(f'<tr><td align="center" style="padding:14px 4px 6px;">{av}</td></tr>'+t(a,13,"#ffffff","0 4px",800)+t(b,11,"#c3cbe0","0 4px 12px"),"#0f3479",bd)
def field(k,v): return t(k,12,"#e8cf98","10px 8px 0",800)+t(v,13,"#ffffff","0 8px")
# 28
E[28]=("تم تأكيد استشارتك",page("تم تأكيد استشارتك",LG+head("تم تأكيد استشارتك","حجزنا لك جلسة استشارة مع فريق تروثفل،<br>وهذه تفاصيلها وجدولها باختصار:")
 +card(t("جلسة استشارة",13,"#ffffff","12px 8px 8px",800)+'<tr><td>'+TABLE+'>'+two(who(f'<img src="{LOGO}" width="48" height="48" alt="" style="display:block;">',"مستشار تروثفل","فريق المعاملات الحكومية",G),who(dot("#d6e4f7",48,13,"أنت","#0b1f4f"),"العميل","من التطبيق مباشرة","#6096e0"))+'</table></td></tr>'+field("الموعد","يوم الجلسة — بتوقيت دبي")+field("رقم الاستشارة",ltr(P("reference")))+t("&nbsp;",6),"#0b1f4f","#6096e0")
 +card(t("جدول الاستشارة",17,"#0b1530","14px 8px 4px",800)+'<tr><td style="padding:0 12px 10px;">'+TABLE+' dir="rtl">'+num("1","نستمع لمعاملتك ونحدد المطلوب بدقة","#0b1530")+num("2","نراجع مستنداتك ونخبرك بالناقص إن وُجد","#0b1530")+num("3","نوضح الخطوات والرسوم قبل أن تبدأ","#0b1530")+'</table></td></tr>',"#faf8f2",G)
 +t("حضّر مستنداتك في التطبيق قبل الجلسة،<br>وسنرسل لك قائمة التحضير قبل الموعد.",13,"#d5ddec","4px 16px 14px")
 +btn(P("consultation_join_url"),"انضم إلى الاستشارة",G,"#0b1530")+btn(P("calendar_url"),"أضف إلى التقويم","#ffffff","#0b1530")+btn(P("consultation_url"),"تعديل أو إلغاء الاستشارة","#d6e4f7","#0b1530")+btn(WA,"WhatsApp","#25d366","#ffffff")+foot(G),"#0b1f4f"))
# 29
def doc(mark,mc,icon,name,tag,tbg): return box(f'<tr><td align="left" style="padding:6px 6px 0;">{dot(mc,22,12,mark,"#ffffff")}</td></tr>'+t(icon,34,"#4a2580","0 4px")+t(name,13,"#1d1040","2px 4px 8px",800)+chip(tag,tbg,"#ffffff",size=11,pad="0 4px 12px"),"#faf8f2",G)
E[29]=("حضّر مستنداتك",page("حضّر مستنداتك",LG+head("حضّر مستنداتك","قبل موعدك، هذه قائمة مستندات معاملتك.<br>ارفع كل مستند في خانته في التطبيق:")
 +chip("موعدك: يوم الموعد — بتوقيت دبي","#190c33","#e8cf98",G)
 +two(doc("&#10004;&#65038;","#16955a","&#128216;","جواز سفر","محفوظ عندنا","#16955a"),doc("&#8593;",G,"&#128100;","صورة شخصية","حضّرها في التطبيق","#4a2580"))
 +two(doc("&#8593;",G,"&#129706;","الهوية إن وُجدت","حضّرها في التطبيق","#4a2580"),doc("&#8593;",G,"&#128193;","مستندات أخرى","حسب معاملتك","#4a2580"))
 +card(t("كل خانة تُفحص فورًا في مكانها:",13,"#e8cf98","12px 8px 4px",800)+t("الصحيح يظهر أخضر ومقبولًا، والمختلف يصلك تنبيه واضح داخل الخانة لرفع الملف الصحيح. وملف أكبر من ٥ ميغابايت يُضغط تلقائيًا.",12,"#d5ddec","0 12px 12px"),"#190c33","#c4a8e8")
 +btn(P("documents_url"),"ارفع مستنداتك في التطبيق",G,"#190c33")+btn(P("checklist_url"),"احفظ القائمة","#ffffff","#190c33")+btn(WA,"WhatsApp","#25d366","#ffffff")
 +t("نراجعها معك في الموعد، ونكمل حتى الإصدار.",13,"#d5ddec","8px 16px 0")+foot(G),"#331a63"))
# 30
def stage(n,title,body,bg): return box(f'<tr><td align="center" style="padding:12px 4px 6px;">{dot("#bd9650",32,15,n,"#0b0d14")}</td></tr>'+t(title,13,"#ffffff","0 4px",800)+t(body,11,"#e5e8f0","4px 8px 14px"),bg,"#bd9650")
f30=foot("#bd9650","#171a26","#4a5066").replace("color:#ffffff;line-height:1.6;\">تروثفل","color:#171a26;line-height:1.6;\">تروثفل")
E[30]=("كيف نكمل معاملتك",page("كيف نكمل معاملتك",LG+head("كيف نكمل معاملتك؟","أربع محطات واضحة، من مستنداتك حتى الإصدار.","#171a26","#4a5066","#bd9650")
 +chip(f'معاملتك: {P("transaction_name")} — رقم الطلب {ltr(P("reference"))}',"#0b0d14","#f0d9a0")
 +two(stage("١","نراجع مستنداتك","نتأكد أن كل مستند صحيح ومكتمل، ونخبرك فورًا إن نقص شيء.","#0f0f17"),stage("٢","عرض أتعابنا","أتعاب تروثفل وحدها، واضحة ومعلنة قبل أن تبدأ المعاملة.","#4b1d5c"))
 +two(stage("٣","الرسوم الحكومية","عند استحقاقها نرسل رابط الجهة الرسمي، وتدفع لها مباشرة وتحتفظ بالإيصال.","#13335c"),stage("٤","التقديم والإصدار","نقدّم معاملتك ونتابعها في التطبيق حتى تصدر وثيقتك.","#0b4a3d"))
 +card(t("لا نستلم الرسوم الحكومية أبدًا.",14,"#f0d9a0","12px 8px 0",800)+t("أتعابنا منفصلة، والرسوم الحكومية للجهة مباشرة.",12,"#ffffff","0 8px 12px"),"#0b0d14","#bd9650")
 +btn(P("request_url"),"أكمل معاملتك في التطبيق","#bd9650","#0b0d14")+btn(WA,"WhatsApp","#25d366","#ffffff")+f30,"#ecebe6"))
# 31
def f31(k,v): return t(k,11,"#737b8c","10px 12px 0",800)+t(v,14,"#14181f","0 12px 8px",800)
E[31]=("طلبك محفوظ",page("طلبك محفوظ",LG+chip("مسودة محفوظة","#07130f","#f0d9a0","#c29a4e",pad="6px 16px 4px")+head("طلبك محفوظ","بدأت طلبك ولم تكمله، فحفظناه لك كما تركته تمامًا.")
 +card(t("مسودة طلبك",17,"#14181f","14px 8px 2px",800)+f31("اسم المسودة",P("transaction_name"))+f31("تاريخ الحفظ",P("saved_date"))+f31("توقفت عند","رفع المستندات")+chip("محفوظ","#f6f0e3","#0f5444","#0f5444",14),"#f6f0e3","#c29a4e","0 24px 0")
 +card('<tr><td style="padding:14px 8px 2px;">'+TABLE+'>'+chip("طلبك بانتظارك","#c29a4e","#14181f")+'</table></td></tr>',"#0f5042","#c29a4e")
 +t("ما أدخلته ورفعته باقٍ كما هو، ولن تبدأ من الصفر.",14,"#f0d9a0","8px 16px 4px",800)+t("أكمل من خطوتك نفسها متى شئت، ونكمل معك حتى الإصدار.",13,"#d5ddec","0 16px 14px")
 +btn(P("draft_url"),"أكمل طلبك من حيث توقفت","#c29a4e","#14181f")+btn(WA,"WhatsApp","#25d366","#ffffff")
 +t("إن كنت قد أكملت طلبك بالفعل، فتجاهل هذا الإيميل.",12,"#a9b4b0","8px 16px 0")+foot("#c29a4e","#ffffff","#b9c4c0"),"#071a15"))
# 32
def place(icon,a,b): return f'<tr><td width="42" style="padding:10px 0;border-bottom:1px solid #6b552b;">{dot("#1c160a",34,15,icon,"#c59c52")}</td><td dir="rtl" align="right" style="padding:10px;border-bottom:1px solid #6b552b;font-size:14px;font-weight:800;color:#f0d9a0;">{a}<div dir="rtl" style="font-size:12px;font-weight:400;color:#d6d1c6;">{b}</div></td></tr>'
E[32]=("احجز موعدًا",page("احجز موعدًا",LG+chip("دعوة خاصة لموعدك","#c59c52","#0c0a07",pad="14px 16px 6px")+head("احجز موعدًا","قابل فريق تروثفل في مكتبنا بدبي، أو بمكالمة من التطبيق — واختر الوقت الذي يناسبك.")
 +'<tr><td style="padding:0 20px 12px;">'+TABLE+' dir="rtl">'+place("&#128205;&#65038;","في المكتب","القصيص بلازا - دبي")+place("&#127909;&#65038;","مكالمة من التطبيق","أينما كنت، دون الحاجة لزيارة المكتب")+'</table></td></tr>'
 +card(t("الاثنين – السبت · ٩ صباحًا – ٤ عصرًا · الأحد مغلق",12,"#ffffff","10px 8px",800),"#101012","#8a6e37","0 20px 12px")
 +three([("١","اختر الخدمة"),("٢","اختر الوقت"),("٣","أكّد الحجز")],"#c59c52","#0c0a07","#ffffff")
 +t("بعد الحجز يصلك تأكيد موعدك وتذكير قبل الموعد وقائمة تحضير مستنداتك.",12,"#d6d1c6","0 16px 14px")
 +btn(P("booking_url"),"احجز موعدك الآن","#c59c52","#0c0a07")+btn(WA,"WhatsApp","#25d366","#ffffff")+foot("#c59c52","#ffffff","#cfc8b8"),"#0c0a07"))
# 33
def pill(href,label): return f'<tr><td align="center" style="padding:6px 16px 16px;"><a href="{href}" style="display:inline-block;padding:13px 28px;background:#ffffff;border-radius:30px;font-size:14px;font-weight:800;color:#000000;text-decoration:none;-webkit-tap-highlight-color:transparent;">{label}</a></td></tr>'
def feat(k,h,b): return f'<tr><td style="padding:0 0 8px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#19191c">'+f'<tr><td dir="rtl" align="right" style="padding:16px 18px;"><div dir="rtl" style="font-size:12px;font-weight:800;color:#d68a69;">{k}</div><div dir="rtl" style="font-size:16px;font-weight:800;color:#ffffff;padding:2px 0 4px;">{h}</div><div dir="rtl" style="font-size:12px;color:#e4e4e4;line-height:1.7;">{b}</div></td></tr></table></td></tr>'
f33=foot("#3c3c3c","#ffffff","#aaaaaa")
a,b=f33.split('<tr><td align="center"><div style="width:80%',1)
E[33]=("هل اكتملت معاملتك؟",page("هل اكتملت معاملتك؟",LG+t("هل اكتملت<br>معاملتك؟",24,"#ffffff","12px 12px 6px",800)+t("بضغطة واحدة أخبرنا أين وصلت. إن احتجت مساعدة، نكمل معك من النقطة نفسها دون أن تبدأ من الصفر.",14,"#e4e4e4","0 18px 8px")
 +pill(P("followup_yes_url"),"نعم، اكتملت معاملتي")+img("6b3163779d126152dcec20e3.jpg",600,"تطبيق تروثفل")
 +t("ونكمل معك حتى الإصدار",17,"#ffffff","16px 12px 2px",800)+t("مستنداتك محفوظة عندنا — لن تبدأ من الصفر",11,"#aaaaaa","0 12px 14px")
 +feat("خدماتك كلها هنا","كل خدماتك... بضغطة واحدة","إقامة، هوية، رخصة، إيجاري، تصديق، وخدمات شركتك وعائلتك. اختر معاملتك وابدأ من التطبيق، واترك الباقي علينا.")
 +feat("مستنداتك بأمان","محفوظة عندنا","لكل مستند خانته، ويُفحص فور رفعه. ما رفعته باقٍ عندنا، وإن نقص شيء عرفت مكانه مباشرة دون إعادة الشرح.")
 +feat("رسومك الحكومية مباشرة","لا نستلم رسومك الحكومية أبدًا","تدفعها بنفسك عبر رابط الجهة الحكومية الرسمي. أتعابنا فقط معلنة ومنفصلة من البداية، فتعرف كل مبلغ أين يذهب.")
 +pill(P("followup_help_url"),"أحتاج مساعدة لإكمالها")
 +card(t("شاهد معاملتك<br>وهي تتقدم",20,"#ffffff","18px 12px 6px",800)+t("من الاستلام إلى التقديم ثم الإصدار، كل خطوة أمامك. الجواب داخل التطبيق.",12,"#e4e4e4","0 16px 10px")+pill(P("request_url"),"تابع معاملتك في التطبيق")+f'<tr><td align="center"><img src="{I}6b316378a5d5d48c2f64dd6d.jpg" width="165" alt="تطبيق تروثفل" style="display:block;border:0;"></td></tr>',"#232326","#232326","0 12px 6px")
 +a+t("إن أكملت معاملتك بالفعل، تجاهل هذه الرسالة.",12,"#aaaaaa","0 16px 12px")+btn(WA,"WhatsApp","#25d366","#ffffff")+'<tr><td align="center"><div style="width:80%'+b,"#000000"))
# 34
def jr(n,h,b): return box('<tr><td style="padding:2px 12px;">'+TABLE+' dir="rtl">'+num(n,h,"#ffffff",b,"#2a1a5c","#e8cf98")+'</table></td></tr>',"#2b1b66","#5a4a94")
def svc(a,b): return box(t("&#10003; "+a,13,"#ffffff","10px 4px 0",800)+t(b,11,"#c3b8e0","0 4px 10px"),"#2b1b66","#5a4a94")
def wrapj(x): return f'<tr><td style="padding:0 16px 8px;">{x}</td></tr>'
G4="#d4af37"
E[34]=("سعدنا بخدمتك",page("سعدنا بخدمتك",LG+chip("سعدنا بخدمتك","#3a1a70","#e8cf98",G4,pad="6px 16px 4px")+t('شكرًا لثقتك<br><span style="color:#e8cf98;">بتروثفل</span>',24,"#ffffff","8px 12px 6px",800)+rule("70px",G4,3)
 +t("اكتملت معاملتك، وبقيت علاقتنا. من أول مستند رفعته إلى لحظة الإصدار، كنا معك خطوة بخطوة — وسنبقى هنا لمعاملتك القادمة، لك ولعائلتك ولشركتك.",13,"#e2dcf5","12px 18px 12px")
 +img("6b3163779d126152dcec20e3.jpg",600,"تطبيق تروثفل")
 +t("تطبيقك جاهز دائمًا",17,"#ffffff","14px 12px 4px",800)+t("خدماتك ومستنداتك ومعاملاتك محفوظة في مكان واحد، تفتحها متى احتجتها دون أن تبدأ من الصفر.",13,"#e2dcf5","0 18px 12px")+btn(P("new_request_url"),"ابدأ معاملة جديدة",G4,"#1d1040")
 +t("رحلتك معنا، كما كانت",17,"#ffffff","16px 12px 10px",800)
 +wrapj(jr("١","استلمنا مستنداتك وفحصناها","كل مستند في خانته، يُفحص فور رفعه: الصحيح يُقبل، والمختلف يصلك تنبيه واضح لرفع الصحيح."))
 +wrapj(jr("٢","وضّحنا أتعابنا من البداية","أتعاب تروثفل وحدها، معلنة ومنفصلة، تعرفها قبل أن تبدأ دون مفاجآت."))
 +wrapj(jr("٣","دفعت الرسوم الحكومية بنفسك","عبر رابط الجهة الحكومية الرسمي مباشرة، واحتفظت بإيصالك. لم نستلم رسومك الحكومية أبدًا."))
 +wrapj(jr("٤","تابعنا معك حتى الإصدار","من المراجعة إلى التقديم ثم الإصدار، كل خطوة أمامك في التطبيق حتى اكتملت معاملتك."))
 +t("ومعاملتك القادمة عندنا أيضًا",17,"#ffffff","14px 12px 4px",800)+t("خدمات الأفراد والعائلات والشركات، في التطبيق نفسه وبفريق تعرفه.",13,"#e2dcf5","0 18px 10px")
 +two(svc("إقامة العائلة","تجديد وإصدار وكفالة"),svc("الهوية الإماراتية","إصدار وتجديد"))+two(svc("الرخص التجارية","تأسيس وتجديد"),svc("إيجاري","تسجيل وتجديد العقود"))+two(svc("التصديق","شهادات ومستندات"),svc("تأسيس الشركات","حتى صدور الرخصة"))
 +card(t("مستنداتك محفوظة عندنا",16,"#ffffff","14px 8px 4px",800)+t("عند التجديد أو معاملة جديدة، ما رفعته باقٍ في خاناته. نراجعه ونخبرك بالناقص فقط، ونذكّرك قبل موعد التجديد حتى لا يفوتك شيء.",12,"#e2dcf5","0 14px 6px")+t("لن تبدأ من الصفر أبدًا.",13,"#e8cf98","0 8px 10px",800)+f'<tr><td align="center"><img src="{I}6b316378a5d5d48c2f64dd6d.jpg" width="165" alt="تطبيق تروثفل" style="display:block;border:0;"></td></tr>',"#241a5e","#5a4a94")
 +t("سعدنا بخدمتك، وننتظرك دائمًا",17,"#ffffff","10px 12px 4px",800)+t("احجز موعدك في المكتب أو مكالمة من التطبيق، أو كلّمنا مباشرة.",12,"#e2dcf5","0 18px 12px")
 +btn(P("booking_url"),"احجز موعدًا","#ffffff","#1d1040")+btn(WA,"WhatsApp","#25d366","#ffffff")+t("كل معاملاتك في تطبيق واحد، في مكان واحد.",13,"#e8cf98","8px 12px",800)+foot("#5a4a94","#e8cf98","#c3b8e0").split("</tr>",1)[1],"#321466"))
# 35, 36
def receipt(c,bg,title,sub,extra): return None
def rrow(k,v,line="#d8d0ee"): return row(k,v,line,"#5b5278","#1d1040")
E[35]=("وصل الرسوم قيد التأكد",page("وصل الرسوم قيد التأكد",logo("#d5ccf0")+chip("قيد التأكد","#56309a","#ffffff","#d9b36a",pad="8px 16px")+head("وصلنا وصل الرسوم الحكومية","استلمنا الإيصال الذي رفعته في التطبيق،<br>ونتحقق منه الآن مع بيانات معاملتك.","#ffffff","#c9bfe6","#d9b36a")
 +card(t("إيصال الرسوم الحكومية",15,"#ffffff","12px 8px 0",800,"background:#3d1c70;")+t("قيد التأكد",12,"#d9b36a","0 8px 10px",800,"background:#3d1c70;")
   +'<tr><td style="padding:0 14px;">'+TABLE+' dir="rtl">'+rrow("المعاملة",P("transaction_name"))+rrow("مرحلة الرسوم",P("stage_name"))+rrow("رقم الطلب",ltr(P("reference")))+rrow("الحالة","قيد التأكد من الإيصال","")+'</table></td></tr>'
   +t("المبلغ المدفوع للجهة الحكومية",12,"#5b5278","12px 8px 0",800)+t(P("amount")+"&nbsp;درهم",26,"#1d1040","0 8px",800,"white-space:nowrap;")+t("رسوم حكومية فقط — لم نستلمها، دفعتها للجهة مباشرة",11,"#5b5278","0 8px 14px"),"#f2eefa","#f2eefa")
 +three([("١","نتحقق من الإيصال"),("٢","نطابق البيانات"),("٣","نخبرك فور التأكد")],"#d9b36a","#1d1040","#ffffff")
 +card(t("لا تدفع مرة أخرى إن كنت قد دفعت فعلًا.",13,"#ffffff","12px 8px 0",800)+t("أتعاب تروثفل منفصلة تمامًا عن الرسوم الحكومية.",11,"#c9bfe6","0 8px 12px"),"#2a1150","#d9b36a")
 +btn(P("request_url"),"تابع طلبك في التطبيق","#d9b36a","#1d1040")+btn(WA,"WhatsApp","#25d366","#ffffff")+foot("#9a78d8","#ffffff","#c9bfe6"),"#251048"))
s36=open(SCRATCH+"/t36v2.html").read()
for old,new in (("620.00&nbsp;درهم",P("amount")+"&nbsp;درهم"),("تجديد إقامة العائلة",P("transaction_name")),("رسوم الإقامة",P("stage_name")),("TR-2026-0001",P("reference")),("https://app.truthfulclearance.com/",P("request_url"))):
    assert old in s36; s36=s36.replace(old,new)
i=s36.rindex('<tr><td dir="rtl"',0,s36.index("كل معاملاتك في تطبيق")); j=s36.index("</table></td></tr></table></div>")
s36=s36[:i]+footer("#ffffff","#9fb0cc","#3a5683")+s36[j:]
assert "max-width:480px" in s36; s36=s36.replace("max-width:480px","max-width:600px")
E[36]=("تم التأكد من وصل الرسوم",s36)
SAMPLE={"reference":"TR-2026-0001","transaction_name":"تجديد إقامة العائلة","saved_date":"28/12/2026","amount":"620.00","stage_name":"رسوم الإقامة"}
import os
for n,(title,html) in E.items():
    html=html.replace(' role="presentation"',"").replace("font-weight:400;color","color") if n else html
    open(f"{n}.html","w").write(html)
    print(n,len(html),check(html,f"{SCRATCH}/r{n}",SAMPLE))
