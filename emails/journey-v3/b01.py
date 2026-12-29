from bcommon import *
ink,mut="#111111","#3a4048"
def phones(*n): return '<tr><td style="padding:10px 14px">'+T+'><tr>'+''.join(f'<td width="33%" style="padding:3px"><img src="{I}{x}" width="100%" alt="" style="display:block;width:100%;height:auto;border:2px solid #111;border-radius:16px"></td>' for x in n)+'</tr></table></td></tr>'
def feat(n,h,x,right):
    im=f'<td width="40%" valign="middle" style="padding:6px"><img src="{I}{n}" width="100%" alt="" style="display:block;width:100%;height:auto;border:2px solid #111;border-radius:18px"></td>'
    tx=f'<td dir="rtl" width="60%" valign="middle" align="right" style="padding:6px;font-size:13px;line-height:1.6;color:{mut}"><b style="font-size:16px;color:{ink}">{h}</b><br>{x}</td>'
    return f'<tr><td style="padding:6px 14px">{T} dir="rtl"><tr>{im+tx if right else tx+im}</tr></table></td></tr>'
S1,S2,S3,S4,S5="6b30eeb62986719b0bf22fe1.jpg","6b30eeada5d5d48c2f64d834.jpg","6b30eeb79d126152dcec1a78.jpg","6b30eeb09fe0467731aa400a.jpg","6b30eeb49d126152dcec1a77.jpg"
def para(x): return t(x,14,mut,"6px 20px",al="right")
r=(logo()+t("معاملتك الحكومية<br>تبدأ من هنا",23,ink,"4px 16px",1)
+t("اكتشف طريقة أوضح لإنجاز معاملاتك في الإمارات: اختر خدمتك، ارفع مستنداتك من هاتفك، وتابع كل خطوة حتى صدور مستندك - دون أن تضيع بين الجهات والمتطلبات.")
+btn(P("app_download_url"),"نزّل التطبيق",ink,"#ffffff")+t("من داخل الإمارات أو من خارجها",13,mut,"2px 16px",1)+phones(S1,S2,S3)
+t("مرحبًا بك،",16,ink,"10px 20px 0",1,"right")
+para("هل جرّبت تروثفل من قبل؟ نحن فريق لخدمات التخليص والمعاملات الحكومية في دبي، نرافقك من أول سؤال حتى صدور النتيجة: تأسيس الشركات والرخص التجارية، إقامات العائلة والموظفين، الهوية الإماراتية، تصديق المستندات، إيجاري، ومعاملات العمل والهجرة.")
+para("حسابك جاهز، والخطوة التالية تأكيد بريدك الإلكتروني: بعد التأكيد اختر الخدمة، وستجد كل مستند مطلوب في مكانه، يُفحص فور رفعه حتى لا تكتشف الخطأ بعد أيام. وأتعابنا معلنة ومنفصلة، أما الرسوم الحكومية فتدفعها بنفسك عبر الرابط الحكومي الرسمي.")
+para("بعد تأكيد بريدك ستصلك تحديثات معاملتك أولًا بأول، لتعرف دائمًا: أين وصلت؟ وماذا تبقّى؟")
+btn(P("confirm_url"),"أكّد بريدك أولاً",ink,"#ffffff")
+feat(S4,"اختر خدمتك بلا حيرة","شركة جديدة؟ تجديد رخصة؟ إقامة لعائلتك أو موظفيك؟ ستجد لكل خدمة متطلباتها واضحة من البداية، قبل أن تدفع أو ترفع أي مستند.",False)
+feat(S2,"مستنداتك تُفحص فورًا","ارفع من هاتفك، ولو كان الملف كبيرًا نضغطه تلقائيًا. كل مستند يُفحص داخل مكانه: الأخضر يعني مقبول، والأحمر يخبرك فورًا بالمستند الصحيح المطلوب.",True)
+feat(S5,"تابع حتى الإصدار","لن تسأل بعد اليوم: ما الذي حدث لمعاملتي؟ حالتها أمامك خطوة بخطوة، ونستمر معك حتى يصدر المستند أو تكتمل المعاملة.",False)
+btn("https://truthfulclearance.com","اكتشف خدماتنا",ink,"#ffffff")+wa()+foot())
done("01",page("أهلًا بك في تروثفل",r,"#f5f5f4"))
