"""Builds the website guides, their covers, the sections on existing pages, the blog list and the sitemaps.
Run from the repo root: python3 scripts/build-website-keyword-guides.py  (covers need Playwright + Pillow; --no-covers skips them)."""
import html,json,os,re,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from website_guides_data import G,RU,P
W=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','website'); E=html.escape
BASE='https://truthfulclearance.com'; APP='https://app.truthfulclearance.com/'; WA='https://wa.me/971585144005'; DAY='2026-12-31'
S='stroke="#ff991c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"'
D='fill="#17171b" stroke="#4a4a52" stroke-width="3"'; L='stroke="#5d5d66" stroke-width="5" stroke-linecap="round" fill="none"'
ART={
'docs':f'<rect x="150" y="40" width="150" height="200" rx="14" {D} transform="rotate(8 225 140)"/><rect x="95" y="50" width="150" height="200" rx="14" {D}/><path d="M150 95h70M150 140h70M150 185h50" {L}/><path d="m112 94 8 8 14-16M112 139l8 8 14-16M112 184l8 8 14-16" {S}/>',
'laptop':f'<rect x="85" y="55" width="230" height="150" rx="14" {D}/><path d="M55 225h290l-18 20H73z" {D}/><path d="M115 90h70M115 120h110" {L}/><rect x="115" y="150" width="90" height="30" rx="15" {S}/><circle cx="265" cy="150" r="26" {S}/><path d="m253 151 9 9 16-19" {S}/>',
'map':f'<path d="m60 85 90-30 100 30 90-30v160l-90 30-100-30-90 30z" {D}/><path d="M150 55v160M250 85v160" {L}/><path d="M200 175s-38-40-38-68a38 38 0 0 1 76 0c0 28-38 68-38 68z" fill="#0a0a0c" stroke="#ff991c" stroke-width="5"/><circle cx="200" cy="106" r="12" {S}/>',
'cert':f'<rect x="75" y="50" width="250" height="170" rx="14" {D}/><path d="M110 90h110M110 118h150M110 146h80" {L}/><circle cx="265" cy="180" r="30" fill="#0a0a0c" stroke="#ff991c" stroke-width="5"/><path d="m250 206-8 42 23-13 23 13-8-42M253 181l8 8 15-17" {S}/>',
'tree':f'<rect x="155" y="40" width="90" height="60" rx="12" fill="#17171b" stroke="#ff991c" stroke-width="5"/><path d="M200 100v40M90 180v-40h220v40M200 140v40" {L}/><rect x="50" y="180" width="80" height="56" rx="12" {D}/><rect x="160" y="180" width="80" height="56" rx="12" {D}/><rect x="270" y="180" width="80" height="56" rx="12" {D}/><path d="M180 70h40" {S}/>',
'ship':f'<rect x="120" y="85" width="50" height="38" {D}/><rect x="174" y="85" width="50" height="38" {D}/><rect x="228" y="85" width="50" height="38" fill="#ff991c"/><rect x="147" y="43" width="50" height="38" fill="#ff991c"/><rect x="201" y="43" width="50" height="38" {D}/><path d="M70 130h260l-34 72H104z" {D}/><path d="M50 232c25-18 50-18 75 0s50 18 75 0 50-18 75 0 50 18 75 0" {S}/>',
'stamp':f'<path d="M180 50h40c14 0 20 14 14 28l-14 42h-40l-14-42c-6-14 0-28 14-28z" {D}/><rect x="130" y="120" width="140" height="42" rx="10" {D}/><rect x="110" y="190" width="180" height="50" rx="10" {S} stroke-dasharray="10 12"/><path d="M145 215h110" {S}/>',
'seal':f'<rect x="95" y="40" width="170" height="205" rx="14" {D}/><path d="M125 80h110M125 108h110M125 136h70" {L}/><circle cx="252" cy="185" r="50" fill="#0a0a0c" stroke="#ff991c" stroke-width="5"/><circle cx="252" cy="185" r="36" {S} stroke-dasharray="4 11"/><path d="m234 186 13 13 24-28" {S}/>',
'copy':f'<rect x="80" y="45" width="140" height="180" rx="14" {D}/><path d="M108 85h84M108 113h84M108 141h50" {L}/><rect x="185" y="70" width="140" height="180" rx="14" fill="#0a0a0c" stroke="#ff991c" stroke-width="5"/><path d="M213 110h84M213 138h84M213 166h50" {S}/>',
'key':f'<path d="M70 145 175 60l105 85v95H70z" {D}/><rect x="150" y="175" width="50" height="65" rx="4" {L}/><circle cx="280" cy="120" r="34" fill="#0a0a0c" stroke="#ff991c" stroke-width="5"/><circle cx="280" cy="108" r="7" {S}/><path d="M280 154v80M280 205h24M280 232h18" {S}/>',
'search':f'<rect x="80" y="45" width="170" height="195" rx="14" {D}/><path d="M110 85h110M110 115h80M110 145h60" {L}/><circle cx="245" cy="155" r="48" fill="#0a0a0c" stroke="#ff991c" stroke-width="6"/><path d="m280 190 48 48M232 172l8-34M250 172l8-34M226 149h40M223 163h40" {S}/>',
'id':f'<rect x="60" y="65" width="280" height="165" rx="18" {D}/><circle cx="125" cy="130" r="26" {S}/><path d="M85 200c4-28 20-38 40-38s36 10 40 38" {S}/><path d="M200 105h105M200 132h70" {L}/><path d="M195 185h30l12-26 18 48 14-22h36" {S}/>',
'plane':f'<rect x="85" y="40" width="150" height="205" rx="14" {D}/><circle cx="160" cy="120" r="36" {L}/><path d="M124 120h72M160 84c-22 22-22 50 0 72 22-22 22-50 0-72M125 205h70" {L}/><path d="m215 195 105-70-40 105-22-30zM258 200l62-75" fill="#0a0a0c" stroke="#ff991c" stroke-width="5" stroke-linejoin="round"/>',
'scale':f'<path d="M200 50v180M145 235h110" {L}/><path d="M95 90h210" {S}/><path d="m95 90-38 80h76zM305 90l-38 80h76z" {L}/><path d="M50 170a45 26 0 0 0 90 0zM260 170a45 26 0 0 0 90 0z" fill="#17171b" stroke="#ff991c" stroke-width="5"/><circle cx="200" cy="50" r="11" fill="#ff991c"/>',
'court':f'<path d="M65 105 200 40l135 65z" {D}/><path d="M100 120v90M150 120v90M200 120v90M250 120v90M300 120v90" stroke="#4a4a52" stroke-width="18"/><path d="M70 228h260M55 248h290" {S}/><circle cx="200" cy="82" r="10" fill="#ff991c"/>',
'wallet':f'<rect x="70" y="85" width="255" height="150" rx="20" {D}/><path d="M95 85 270 45v40" {L}/><rect x="250" y="135" width="90" height="52" rx="16" fill="#0a0a0c" stroke="#ff991c" stroke-width="5"/><circle cx="276" cy="161" r="7" fill="#ff991c"/><path d="M105 130h80M105 160h50" {L}/><path d="m105 200 14 14 26-30" {S}/>',
'folder':f'<path d="M60 75h95l22 28h165v137H60z" {D}/><rect x="110" y="45" width="180" height="120" rx="10" fill="#0f0f12" stroke="#5d5d66" stroke-width="3"/><path d="M140 80h120M140 108h80" {L}/><path d="M60 140h282l-20 100H80z" fill="#17171b" stroke="#ff991c" stroke-width="5" stroke-linejoin="round"/>',
}
def art(k): return f'<svg viewBox="0 0 400 290" aria-hidden="true">{ART[k]}</svg>'
T={
'en':dict(home='/',svc='Services',blog='Guides',contact='Contact',login='Sign in to the app',login_s='App login',start='Start your request online',wa='Ask on WhatsApp',faq='Common questions',rel='Related guides',src='Official sources',upd='Updated 31 December 2026',
 app='Use the Truthful app from your browser',appp='Nothing to download. Open it on your phone or computer, in Chrome or Safari.',steps=['Sign in or create your account','Choose the service and upload your documents','Follow every step until it is done'],svcl='See the service page',
 foot='Al Qusais Plaza, Dubai',note='Truthful is a private transaction clearance centre, not a government entity. Rules and fees can change; the authority\'s website is the final reference.',priv='Privacy',terms='Terms',tag=dict(vat='VAT',customs='Customs',attestation='Attestation',ejari='Ejari',visa='Visas and ID',legal='Courts and debt',labour='Labour',services='Services')),
'ar':dict(home='/ar/',svc='الخدمات',blog='الأدلة',contact='تواصل معنا',login='تسجيل الدخول للتطبيق',login_s='دخول التطبيق',start='ابدأ معاملتك أونلاين',wa='اسأل على واتساب',faq='أسئلة شائعة',rel='أدلة ذات صلة',src='مصادر رسمية',upd='حُدّث في 31 ديسمبر 2026',
 app='استعمل تطبيق تروثفول من المتصفح',appp='لا يحتاج إلى تنزيل. افتحه من هاتفك أو حاسوبك على جوجل كروم أو سفاري.',steps=['سجّل الدخول أو أنشئ حسابك','اختر الخدمة وارفع مستنداتك','تابع كل خطوة حتى الإنجاز'],svcl='صفحة الخدمة',
 foot='القصيص بلازا، دبي',note='تروثفول مركز خاص لتخليص المعاملات وليس جهة حكومية. قد تتغير القواعد والرسوم، والمرجع النهائي موقع الجهة الرسمية.',priv='الخصوصية',terms='الشروط',tag=dict(vat='ضريبة القيمة المضافة',customs='الجمارك',attestation='التصديق',ejari='إيجاري',visa='التأشيرات والهوية',legal='المحاكم والديون',labour='العمل',services='الخدمات')),
'ru':dict(home='/',svc='Услуги',blog='Статьи',contact='Контакты',login='Войти в приложение',login_s='Войти',start='Начать заявку онлайн',wa='Написать в WhatsApp',faq='Частые вопросы',rel='Другие статьи (англ.)',src='Официальные источники',upd='Обновлено 31 декабря 2026',
 app='Приложение Truthful работает в браузере',appp='Скачивать ничего не нужно: откройте его в Chrome или Safari.',steps=['Войдите или создайте аккаунт','Выберите услугу и загрузите документы','Следите за каждым шагом'],svcl='Страница услуг',
 foot='Al Qusais Plaza, Дубай',note='Truthful — частный центр оформления документов, не государственный орган. Правила и сборы могут меняться.',priv='Конфиденциальность',terms='Условия',tag=dict(vat='НДС')),
}
FONT='@font-face{font-family:Cairo;font-weight:200 1000;font-display:swap;src:url(/_fc/fonts/cairo-arabic-wght-normal.woff2) format("woff2");unicode-range:U+0600-06FF,U+0750-077F,U+08A0-08FF,U+FB50-FDFF,U+FE70-FEFF}@font-face{font-family:Cairo;font-weight:200 1000;font-display:swap;src:url(/_fc/fonts/cairo-latin-wght-normal.woff2) format("woff2");unicode-range:U+0000-00FF,U+2000-206F,U+20AC}'
CSS=FONT+""":root{--bg:#000;--card:#0c0c0f;--line:#232328;--ink:#fff;--text:#cfcfd4;--mute:#96969f;--gold:#ff991c}
*{box-sizing:border-box}html{scroll-behavior:smooth;-webkit-text-size-adjust:100%;background:var(--bg)}body{margin:0;background:var(--bg);color:var(--text);font:17px/1.75 Cairo,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
a{color:var(--gold)}a:focus-visible,summary:focus-visible{outline:2px solid var(--gold);outline-offset:3px;border-radius:6px}.w{max-width:1080px;margin:auto;padding:0 20px}
header{position:sticky;top:0;z-index:9;background:rgba(0,0,0,.78);backdrop-filter:saturate(160%) blur(16px);-webkit-backdrop-filter:saturate(160%) blur(16px);border-bottom:1px solid #1a1a1e}
.bar{display:flex;align-items:center;gap:8px;min-height:64px}.bar img{width:40px;height:40px;border-radius:10px;display:block}.bar nav{display:flex;margin-inline-start:auto}.bar nav a{color:#fff;text-decoration:none;font-size:15px;padding:12px 14px}.bar nav a:hover{color:var(--gold)}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:10px 24px;border-radius:999px;font-weight:700;text-decoration:none;background:var(--gold);color:#000;transition:transform .2s,background .2s}.btn:hover{background:#ffad47}.btn:active{transform:scale(.97)}.btn.o{background:transparent;color:#fff;border:1px solid #3a3a41}.btn.o:hover{border-color:var(--gold)}.bar .btn{min-height:44px;padding:8px 18px;font-size:14px}
.hero{padding:56px 0 40px;background:radial-gradient(60% 80% at 80% 10%,rgba(255,153,28,.16),transparent 70%)}.hero .w{display:grid;grid-template-columns:1.25fr .9fr;gap:40px;align-items:center}
.tag{color:var(--gold);font-weight:700;font-size:14px}h1{color:var(--ink);font-size:clamp(32px,5vw,54px);line-height:1.12;letter-spacing:-.025em;margin:10px 0 18px;text-wrap:balance}.lead{font-size:clamp(18px,2.1vw,21px);line-height:1.65;color:#ececef;margin:0 0 26px}.cta{display:flex;flex-wrap:wrap;gap:12px}
.pic svg{width:100%;height:auto;display:block}.pic{border:1px solid var(--line);border-radius:30px;background:linear-gradient(160deg,#141418,#050506);padding:26px}
.facts{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:8px auto 0}.facts div{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:18px 20px}.facts b{display:block;color:var(--ink);font-size:clamp(19px,2.4vw,26px);line-height:1.3}.facts span{color:var(--mute);font-size:14px;line-height:1.5;display:block}
article{max-width:760px;margin:auto;padding:28px 20px 0}h2{color:var(--ink);font-size:clamp(24px,3vw,32px);line-height:1.25;letter-spacing:-.015em;margin:52px 0 14px;text-wrap:balance}article p{margin:12px 0}
article ul{list-style:none;padding:0;margin:14px 0}article ul li{position:relative;padding:9px 0;padding-inline-start:26px;border-bottom:1px solid #17171b}article ul li:before{content:"";position:absolute;inset-inline-start:4px;top:1.25em;width:8px;height:8px;border-radius:50%;background:var(--gold)}
ol.st{list-style:none;counter-reset:s;padding:0;margin:18px 0}ol.st li{counter-increment:s;position:relative;padding:0 0 22px;padding-inline-start:58px;min-height:58px}ol.st li:before{content:counter(s);position:absolute;inset-inline-start:0;top:-3px;width:38px;height:38px;border-radius:50%;border:1px solid var(--gold);color:var(--gold);font-weight:700;display:grid;place-items:center;background:#000;z-index:1}ol.st li:not(:last-child):after{content:"";position:absolute;inset-inline-start:18px;top:36px;bottom:3px;width:1px;background:#33333a}
.tb{overflow-x:auto;border:1px solid var(--line);border-radius:18px;margin:18px 0;background:var(--card)}table{width:100%;border-collapse:collapse;font-size:16px;line-height:1.55}th,td{text-align:start;padding:13px 16px;border-bottom:1px solid #1b1b20;vertical-align:top}tr:last-child td{border-bottom:0}th{color:var(--mute);font-weight:600;font-size:14px}td:first-child{color:#fff;font-weight:600}
.app{margin:56px auto 0;max-width:1080px;padding:0 20px}.app>div{border:1px solid #3b2a10;border-radius:30px;padding:clamp(26px,4vw,48px);background:radial-gradient(90% 130% at 0 0,#2b1b06,#0b0b0d 62%)}.app h2{margin:0 0 8px}.app p{margin:0 0 22px}.app ol{list-style:none;counter-reset:a;padding:0;margin:0 0 26px;display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.app li{counter-increment:a;color:#fff;font-weight:600;line-height:1.5}.app li:before{content:counter(a);display:block;color:var(--gold);font-size:30px;font-weight:700}
details{border:1px solid var(--line);border-radius:16px;background:var(--card);margin:10px 0;padding:0 20px}summary{cursor:pointer;list-style:none;color:#fff;font-weight:600;min-height:56px;display:flex;align-items:center;justify-content:space-between;gap:14px}summary::-webkit-details-marker{display:none}summary:after{content:"+";color:var(--gold);font-size:24px;font-weight:400}details[open] summary:after{content:"\\2013"}details p{margin:0;padding:0 0 18px}
.rel{padding-top:20px;padding-bottom:64px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:16px}.gc{display:block;text-decoration:none;color:var(--text);background:var(--card);border:1px solid var(--line);border-radius:24px;padding:20px;transition:border-color .2s,transform .2s}.gc:hover{border-color:var(--gold);transform:translateY(-2px)}.gc svg{width:120px;height:auto;display:block;margin-bottom:12px}.gc b{display:block;color:#fff;font-size:18px;line-height:1.4}.gc small{color:var(--gold);font-size:13px;font-weight:700}
.src{color:var(--mute);font-size:14px;margin-top:34px}footer{border-top:1px solid #1a1a1e;color:var(--mute);font-size:14px;padding:30px 0 44px}footer a{color:#fff;text-decoration:none;display:inline-block;padding:10px 0;margin-inline-end:20px}footer p{margin:8px 0}
html[lang^=ar] h1,html[lang^=ar] h2{letter-spacing:0;line-height:1.4}
@media(max-width:760px){.bar nav a:not(:nth-child(2)){display:none}.hero{padding:34px 0 28px}.hero .w{grid-template-columns:1fr;gap:26px}.pic{order:-1;max-width:230px;padding:16px;border-radius:24px}.facts{gap:10px}.facts div{padding:14px 12px;border-radius:16px}.facts b{font-size:17px}.facts span{font-size:13px}.cta .btn{flex:1 1 100%}.app ol{grid-template-columns:1fr;gap:10px}.app li{display:flex;gap:14px;align-items:center}.app li:before{font-size:24px}h2{margin-top:42px}table{font-size:15px}th,td{padding:12px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important}}"""
def blocks(bs):
    o=''
    for b in bs:
        if isinstance(b,str): o+=f'<p>{E(b)}</p>'
        elif isinstance(b,list): o+='<ul>'+''.join(f'<li>{E(x)}</li>' for x in b)+'</ul>'
        elif b[0]=='ol': o+='<ol class="st">'+''.join(f'<li>{E(x)}</li>' for x in b[1])+'</ol>'
        else: o+='<div class="tb"><table><thead><tr>'+''.join(f'<th scope="col">{E(x)}</th>' for x in b[1])+'</tr></thead><tbody>'+''.join('<tr>'+''.join(f'<td>{E(c)}</td>' for c in r)+'</tr>' for r in b[2])+'</tbody></table></div>'
    return o
def app_link(slug): return f'{APP}?new=1&amp;utm_source=website&amp;utm_campaign=guide-{slug}'
def login(slug): return f'{APP}?utm_source=website&amp;utm_campaign=guide-{slug}'
def url(g,lang): return f"{'/ar' if lang=='ar' else '/ru' if lang=='ru' else ''}/articles/{g['slug']}"
def card(g,lang,heading='b'): return f'<a class="gc" href="{url(g,lang)}">{art(g["icon"])}<small>{E(T[lang]["tag"][g["topic"]])}</small><{heading}>{E(g[lang]["title"])}</{heading}></a>'
def page(g,lang):
    a=g[lang]; t=T[lang]; u=BASE+url(g,lang); pre='/ar' if lang=='ar' else ''; loc={'ar':'ar-AE'}.get(lang,lang)
    alt='' if lang=='ru' else ''.join(f'<link rel="alternate" hreflang="{h}" href="{BASE}{url(g,l)}">' for h,l in (('en','en'),('ar-AE','ar'),('x-default','en')))
    img=f'{BASE}/guides/{g["slug"]}-{lang}.jpg'
    org={"@type":"Organization","name":"Truthful Clearance Services","url":BASE}
    ld=[{"@context":"https://schema.org","@type":"Article","headline":a['title'],"description":a['desc'],"image":img,"inLanguage":loc,"datePublished":DAY,"dateModified":DAY,"mainEntityOfPage":u,"author":org,"publisher":org},
        {"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":x}} for q,x in a['faq']]},
        {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":t['blog'],"item":f"{BASE}{pre}/articles"},{"@type":"ListItem","position":2,"name":a['title'],"item":u}]}]
    others=[x for x in G if x['slug']!=g['slug']]; rl='en' if lang=='ru' else lang
    near=([x for x in others if x['topic']==g['topic']]+[x for x in others if x['topic']!=g['topic']])[:3]
    src=f'<p class="src">{E(t["src"])}: '+' · '.join(f'<a href="{E(h)}" rel="noopener">{E(n)}</a>' for n,h in g['src'])+'</p>' if g['src'] else ''
    svc=pre+g['svc']
    return f'''<!doctype html><html lang="{loc}" dir="{'rtl' if lang=='ar' else 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(a['seo'])}</title><meta name="description" content="{E(a['desc'])}"><link rel="canonical" href="{u}">{alt}
<meta property="og:type" content="article"><meta property="og:title" content="{E(a['seo'])}"><meta property="og:description" content="{E(a['desc'])}"><meta property="og:url" content="{u}"><meta property="og:image" content="{img}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#000000">
<link rel="icon" href="/logo.svg"><script type="application/ld+json">{json.dumps(ld,ensure_ascii=False).replace('<','\\u003c')}</script><style>{CSS}</style></head><body>
<header><div class="w bar"><a href="{t['home']}"><img src="/logo.svg" alt="Truthful Clearance Services" width="40" height="40"></a><nav><a href="{pre}/services">{t['svc']}</a><a href="{pre}/articles">{t['blog']}</a><a href="{pre}/contact-us">{t['contact']}</a></nav><a class="btn" href="{login(g['slug'])}">{t['login_s']}</a></div></header>
<main><section class="hero"><div class="w"><div><span class="tag">{E(t['tag'][g['topic']])}</span><h1>{E(a['title'])}</h1><p class="lead">{E(a['lead'])}</p><div class="cta"><a class="btn" href="{app_link(g['slug'])}">{t['start']}</a><a class="btn o" href="{WA}">{t['wa']}</a></div></div><div class="pic">{art(g['icon'])}</div></div></section>
<div class="w"><div class="facts">{''.join(f'<div><b>{E(n)}</b><span>{E(x)}</span></div>' for n,x in a['facts'])}</div></div>
<article>{''.join(f'<h2>{E(s[0])}</h2>{blocks(s[1:])}' for s in a['s'])}<p><a href="{svc}">{t['svcl']}</a></p><h2>{t['faq']}</h2>{''.join(f'<details><summary>{E(q)}</summary><p>{E(x)}</p></details>' for q,x in a['faq'])}{src}</article>
<section class="app"><div><h2>{t['app']}</h2><p>{t['appp']}</p><ol>{''.join(f'<li>{E(x)}</li>' for x in t['steps'])}</ol><div class="cta"><a class="btn" href="{login(g['slug'])}">{t['login']}</a><a class="btn o" href="{app_link(g['slug'])}">{t['start']}</a></div></div></section>
<section class="w rel"><h2>{t['rel']}</h2><div class="grid">{''.join(card(x,rl) for x in near)}</div></section></main>
<footer><div class="w"><a href="{pre}/services">{t['svc']}</a><a href="{pre}/articles">{t['blog']}</a><a href="{pre}/privacy">{t['priv']}</a><a href="{pre}/terms">{t['terms']}</a><a href="mailto:support@truthfulclearance.com">support@truthfulclearance.com</a><p>{t['foot']} · {t['upd']}</p><p>{E(t['note'])}</p></div></footer><script src="/analytics-consent.js" defer></script></body></html>
'''
# ---- sections on pages that already exist (Framer export): static in the HTML, moved above the footer in the browser
SG='<style id="seo-guide-css">'+FONT+'''.sg{position:relative;z-index:5;width:100%;box-sizing:border-box;align-self:stretch;flex:none;background:#000;color:#cfcfd4;padding:72px 20px;font:17px/1.75 Cairo,system-ui,sans-serif;border-top:1px solid #1a1a1e;text-align:start}.sg *{box-sizing:border-box}.sg .w{max-width:1080px;margin:auto}.sg h2{color:#fff;font:700 clamp(28px,4.4vw,44px)/1.3 Cairo,system-ui,sans-serif;margin:0 0 12px;text-wrap:balance}.sg .lead{font-size:clamp(18px,2vw,20px);color:#ececef;max-width:760px;margin:0 0 34px}.sg .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:16px}.sg .card{background:#0c0c0f;border:1px solid #232328;border-radius:24px;padding:26px}.sg h3{color:#fff;font:700 20px/1.45 Cairo,system-ui,sans-serif;margin:0 0 12px}.sg p{margin:0}.sg ul{list-style:none;margin:0;padding:0}.sg li{position:relative;padding-inline-start:22px;margin:10px 0}.sg li:before{content:"";position:absolute;inset-inline-start:2px;top:.75em;width:7px;height:7px;border-radius:50%;background:#ff991c}.sg .faq{margin-top:48px;max-width:760px}.sg details{border:1px solid #232328;border-radius:16px;background:#0c0c0f;margin:10px 0;padding:0 20px}.sg summary{cursor:pointer;color:#fff;font-weight:600;min-height:56px;display:flex;align-items:center;justify-content:space-between;gap:12px;list-style:none}.sg summary::-webkit-details-marker{display:none}.sg summary:after{content:"+";color:#ff991c;font-size:24px;font-weight:400}.sg details p{padding:0 0 18px}.sg .gt{margin:48px 0 16px}.sg .gc{display:block;text-decoration:none;color:#cfcfd4;background:#0c0c0f;border:1px solid #232328;border-radius:24px;padding:20px;transition:border-color .2s}.sg .gc:hover{border-color:#ff991c}.sg .gc svg{width:120px;height:auto;display:block;margin-bottom:12px}.sg .gc b{display:block;color:#fff;font-size:18px;line-height:1.4}.sg .gc small{color:#ff991c;font-size:13px;font-weight:700}.sg .cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:36px}.sg .btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:10px 24px;border-radius:999px;font-weight:700;text-decoration:none;background:#ff991c;color:#000}.sg .btn.o{background:transparent;color:#fff;border:1px solid #3a3a41}.sg a:focus-visible,.sg summary:focus-visible{outline:2px solid #ff991c;outline-offset:3px}@media(max-width:760px){.sg{padding:52px 20px}.sg .btn{flex:1 1 100%}}</style>'''
PLACE='<script>(function(){var s=document.querySelector("section.sg"),n=0;function put(){var f=[].filter.call(document.querySelectorAll("#main footer"),function(e){return e.offsetHeight>0})[0];if(!f)return;while(f.parentElement.children.length===1&&f.parentElement.id!=="main")f=f.parentElement;if(f.previousElementSibling!==s)f.parentElement.insertBefore(s,f)}var t=setInterval(function(){put();if(++n>30)clearInterval(t)},500);addEventListener("resize",function(){setTimeout(put,400)})})();</script>'
TOPIC={'articles/uae-tax-vat-registration-basics':'vat','articles/uae-customs-clearance-guide':'customs','document-attestation-dubai':'attestation','ejari-dubai':'ejari','emirates-id-medical-dubai':'visa','residency-visa-dubai':'visa','courts-legal-dubai':'legal','articles/uae-trade-licence-renewal-guide':'services','articles/uae-tourist-schengen-visa-services':'visa'}
def cta(lang,c):
    t=T[lang]; return f'<div class="cta"><a class="btn" href="{app_link(c)}">{t["start"]}</a><a class="btn o" href="{login(c)}">{t["login"]}</a><a class="btn o" href="{WA}">{t["wa"]}</a></div>'
def section(name,p):
    lang='ar' if name.startswith('ar/') else 'en'; t=T[lang]; key=name[3:] if lang=='ar' else name
    cards=''.join(f'<div class="card"><h3>{E(h)}</h3>'+(f'<p>{E(b)}</p>' if isinstance(b,str) else '<ul>'+''.join(f'<li>{E(x)}</li>' for x in b)+'</ul>')+'</div>' for h,b in p['sec'])
    faq=''.join(f'<details><summary>{E(q)}</summary><p>{E(a)}</p></details>' for q,a in p['faq'])
    ld={"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in p['faq']]}
    rel=''.join(card(g,lang) for g in G if g['topic']==TOPIC[key])
    return f'<!--seo-guide-->{SG}<section class="sg" lang="{lang}" dir="{"rtl" if lang=="ar" else "ltr"}"><div class="w"><h2>{E(p["h"])}</h2><p class="lead">{E(p["lead"])}</p><div class="grid">{cards}</div>{cta(lang,key.split("/")[-1])}<div class="faq"><h3>{t["faq"]}</h3>{faq}</div><h3 class="gt">{t["rel"]}</h3><div class="grid">{rel}</div></div></section>{PLACE}<script type="application/ld+json">{json.dumps(ld,ensure_ascii=False).replace("<",chr(92)+"u003c")}</script><!--/seo-guide-->\n'
def blog(lang):
    h,l=(('Guides to UAE transactions','Clear answers on VAT, customs, attestation, Ejari, visas and courts.') if lang=='en' else ('أدلة المعاملات في الإمارات','إجابات واضحة عن الضريبة والجمارك والتصديق وإيجاري والتأشيرات والمحاكم.'))
    ru=f'<a class="gc" href="{url(RU,"ru")}" lang="ru" dir="ltr">{art(RU["icon"])}<small>НДС</small><b>{E(RU["ru"]["title"])}</b></a>' if lang=='en' else ''
    return f'<!--seo-guide-->{SG}<section class="sg" lang="{lang}" dir="{"rtl" if lang=="ar" else "ltr"}"><div class="w"><h2>{h}</h2><p class="lead">{l}</p><div class="grid">{"".join(card(g,lang) for g in G)}{ru}</div>{cta(lang,"blog")}</div></section>{PLACE}<!--/seo-guide-->\n'
def read(f): return open(f'{W}/{f}',encoding='utf8').read()
def write(f,s):
    os.makedirs(os.path.dirname(f'{W}/{f}') or '.',exist_ok=True); open(f'{W}/{f}','w',encoding='utf8').write(s)
def inject(f,blk):
    s=re.sub(r'<!--seo-guide-->.*?<!--/seo-guide-->\n','',read(f),flags=re.S)
    anchor='<style id="store-badges-css">' if '<style id="store-badges-css">' in s else '</body>'
    i=s.rindex(anchor); return s[:i]+blk+s[i:]
def main():
    for g in G:
        write(f'articles/{g["slug"]}.html',page(g,'en')); write(f'ar/articles/{g["slug"]}.html',page(g,'ar'))
    write(f'ru/articles/{RU["slug"]}.html',page(RU,'ru'))
    ov=read('seo-override.js')
    for name,p in P.items():
        s=inject(name+'.html',section(name,p)); head,sep,rest=s.partition('</head>')
        head,n=re.subn(r'<title>.*?</title>',lambda m:f'<title>{E(p["t"])}</title>',head,count=1,flags=re.S); assert n==1,name
        for at,v in (('name="description"',p['d']),('property="og:description"',p['d']),('name="twitter:description"',p['d']),('property="og:title"',p['t']),('name="twitter:title"',p['t'])):
            head=re.sub(r'(<meta[^>]*'+at+r'[^>]*content=")[^"]*(")',lambda m:m[1]+E(v)+m[2],head)
        write(name+'.html',head+sep+rest)
        ent=f' "/{name}": {{\n  "t": {json.dumps(p["t"],ensure_ascii=False)},\n  "d": {json.dumps(p["d"],ensure_ascii=False)}\n }},\n'
        pat=r' "/'+re.escape(name)+r'": \{\s*"t": "(?:[^"\\]|\\.)*",\s*"d": "(?:[^"\\]|\\.)*"\s*\},?\n'
        ov,n=re.subn(pat,lambda m:ent,ov)
        if not n: ov=ov.replace('var M = {\n','var M = {\n'+ent,1)
    write('seo-override.js',ov)
    write('articles.html',inject('articles.html',blog('en'))); write('ar/articles.html',inject('ar/articles.html',blog('ar')))
    for lang,f in (('en','sitemap_en.xml'),('ar','sitemap_ar-AE.xml')):
        sm=read(f); touched=[url(g,lang) for g in G]+([url(RU,'ru')] if lang=='en' else [])+['/'+n for n in P if n.startswith('ar/')==(lang=='ar')]+['/ar/articles' if lang=='ar' else '/articles']
        for u in touched:
            loc=f'<loc>{BASE}{u}</loc>'; row=f'<url>{loc}<lastmod>{DAY}</lastmod></url>'
            sm=re.sub(r'<url>'+re.escape(loc)+r'(<lastmod>[^<]*</lastmod>)?</url>',row,sm) if loc in sm else sm.replace('</urlset>',row+'\n</urlset>')
        write(f,sm)
    if '--no-covers' not in sys.argv: covers()
def covers():
    from playwright.sync_api import sync_playwright
    from PIL import Image; import io,base64
    f64=lambda n:base64.b64encode(open(f'{W}/_fc/fonts/{n}','rb').read()).decode()
    font=''.join(f'@font-face{{font-family:{fam};font-weight:200 1000;src:url(data:font/woff2;base64,{f64(n)})}}' for fam,n in (('CA','cairo-arabic-wght-normal.woff2'),('CL','cairo-latin-wght-normal.woff2')))
    logo='data:image/svg+xml;base64,'+base64.b64encode(open(f'{W}/logo.svg','rb').read()).decode()
    os.makedirs(f'{W}/guides',exist_ok=True)
    jobs=[(g,l,w,h,x) for g in G for l,w,h,x in (('en',1200,630,''),('ar',1200,630,''),('ar',1080,1080,'-post'),('en',1080,1080,'-post'))]+[(RU,'ru',1200,630,'')]
    with sync_playwright() as p:
        b=p.chromium.launch(); pg=b.new_page()
        for g,l,w,h,x in jobs:
            sq=bool(x); pg.set_viewport_size({'width':w,'height':h}); a=g[l]
            pg.set_content(f'''<html dir="{'rtl' if l=='ar' else 'ltr'}"><style>{font}*{{box-sizing:border-box}}body{{margin:0;width:{w}px;height:{h}px;background:radial-gradient(70% 90% at {'20%' if l=='ar' else '80%'} 15%,#3a2407,#000 70%);color:#fff;font-family:CL,CA,sans-serif;padding:{72 if sq else 60}px;display:flex;flex-direction:column;justify-content:space-between}}
.m{{display:flex;flex-direction:{'column' if sq else 'row'};align-items:{'flex-start' if sq else 'center'};gap:40px;flex:1;justify-content:{'center' if sq else 'space-between'}}}svg{{width:{560 if sq else 420}px;flex:none}}h1{{font-size:{66 if sq else 56}px;line-height:1.28;margin:0;font-weight:800;text-wrap:balance}}small{{color:#ff991c;font-size:28px;font-weight:700;display:block;margin-bottom:12px}}.f{{display:flex;align-items:center;gap:18px;font-size:26px;color:#d5d5da}}.f img{{width:64px;height:64px;border-radius:14px}}</style>
<div class="m">{art(g['icon']) if sq else ''}<div><small>{E(T[l]['tag'][g['topic']])}</small><h1>{E(a['title'])}</h1></div>{'' if sq else art(g['icon'])}</div><div class="f"><img src="{logo}"><span dir="ltr">truthfulclearance.com</span></div></html>''')
            pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(120)
            Image.open(io.BytesIO(pg.screenshot())).convert('RGB').save(f"{W}/guides/{g['slug']}-{l}{x}.jpg",quality=84,optimize=True,progressive=not sq)
        b.close()
if __name__=='__main__': main()
