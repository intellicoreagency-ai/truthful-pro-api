import html,re,os
E=html.escape
LOGO='/_fc/images/qJ6ivUzHfQgf2f49UPkIiJ6rtU4.png'
NAV=[('Home','/'),('About','/about'),('Services','/services'),('Case Study','/case-studies'),('Reviews','/review'),('Blog','/articles'),('Contact','/contact-us')]
G=[
dict(slug='dubai-work-permit-visa-after-job-offer',title="Dubai Work Permit and Visa After a Job Offer",seo="Dubai Work Permit & Visa After a Job Offer | Truthful",
 desc="Dubai work permit and residence visa after a job offer: documents from abroad, degree attestation, medical test and Emirates ID steps.",
 short="The steps between a Dubai job offer and your residence visa, and the paperwork to prepare early.",cat="Tips",
 body=[
 ("p","A job offer in Dubai is the start of the process, not the end. Before you can live and work legally, several government steps must be completed in the right order. This guide explains the usual path and what to prepare, so nothing delays your start date. If you would rather have a specialist handle it, our team manages [residence visa services](/residency-visa-dubai) from start to finish."),
 ("h2","1. Confirm the offer and the employer’s side"),("p","Your employer normally arranges the work permit through the labour authorities. Ask which entity is your sponsor and who in the company is your contact."),
 ("h2","2. Prepare your documents early"),("p","Typical items: passport with enough validity, passport photo, educational certificates, and previous experience letters if requested. Certificates from abroad often need attestation first; see [document attestation](/document-attestation-dubai)."),
 ("h2","3. Entry and status change"),("p","Depending on where you are, you may enter on an employment entry permit or change status inside the country. Confirm the option that applies to you before you travel."),
 ("h2","4. Medical fitness test and Emirates ID"),("p","After entry, a medical test and biometrics are usually required for the residence visa and Emirates ID. See [Emirates ID and medical tests](/emirates-id-medical-dubai)."),
 ("h2","5. Residence visa stamping"),("p","The visa is issued after the permit, the medical result and the Emirates ID application are in place."),
 ("h2","Common delays"),("p","Unattested certificates, expired passport validity, mismatched names across documents, and missing employer approvals."),
 ("h2","How Truthful helps"),("p","We review your documents, prepare each step in the correct order, and follow the transaction until it is completed. Message us on WhatsApp or visit our Al Qusais office."),
 ("p","Need your residence visa handled? Contact our team about [residence visa services in Dubai](/residency-visa-dubai)."),
 ]),
dict(slug='business-setup-dubai-from-abroad',title="Business Setup in Dubai From Abroad: A Foreigner’s Guide",seo="Business Setup in Dubai From Abroad: Guide | Truthful",
 desc="Business setup in Dubai for foreigners abroad: activity, mainland or free zone, trade licence, approvals and documents to prepare.",
 short="The main steps to set up a Dubai company while you are still abroad, and the documents to prepare.",cat="Article",
 body=[
 ("p","Many founders plan a Dubai company before they arrive. Much of the process can be prepared remotely, but some steps still need your signature or presence. This guide covers the usual path. Our team handles [company formation and trade licences](/company-formation-dubai) for clients abroad."),
 ("h2","1. Choose the activity and licence type"),("p","The business activity decides the licence and the approvals needed, and whether a mainland or a free zone setup suits you."),
 ("h2","2. Reserve the trade name"),("p","The name must follow the naming rules and be approved before the licence is issued."),
 ("h2","3. Prepare shareholder documents"),("p","Passport copies and, for foreign companies, corporate documents that often require attestation. See [document attestation](/document-attestation-dubai)."),
 ("h2","4. Initial approval and agreements"),("p","After the initial approval, the memorandum or articles of association are prepared and signed. Signing may be done through a representative with a power of attorney, if the authority allows it."),
 ("h2","5. Office address and Ejari"),("p","A registered office tenancy is usually part of the licence. See [Ejari registration](/ejari-dubai)."),
 ("h2","6. Licence issuance and establishment card"),("p","Once approvals and fees are completed with the authority, the licence and establishment card are issued. Fees are paid by the client to the government through the official links; Truthful does not collect government fees."),
 ("h2","Common delays"),("p","Unattested foreign documents, a name that is not approved, and missing activity approvals."),
 ("h2","How Truthful helps"),("p","We organise your documents, coordinate each approval, and follow the application until the licence is issued. See a real example in our [case studies](/case-studies/uae-company-formation-australian-entrepreneur)."),
 ("p","Planning to start a company from abroad? Speak to our team about [company formation in Dubai](/company-formation-dubai)."),
 ]),
]
def inl(t):
    t=E(t,quote=False)
    return re.sub(r'\[([^\]]+)\]\(([^)]+)\)',r'<a href="\2">\1</a>',t)
CSS="""*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:#0a0a0a;color:#e8e8e8;font:18px/1.7 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif}
a{color:#ff991c}a:hover{color:#ffb34d}header{position:sticky;top:0;background:rgba(10,10,10,.9);backdrop-filter:blur(10px);border-bottom:1px solid #222;z-index:5}
.bar{max-width:1100px;margin:auto;display:flex;align-items:center;gap:20px;padding:12px 20px}.bar img{width:44px;height:44px;border-radius:8px}
nav{display:flex;gap:6px;flex-wrap:wrap;flex:1}nav a{color:#fff;text-decoration:none;padding:8px 12px;border-radius:20px;font-size:14px;font-weight:600;text-transform:uppercase;letter-spacing:.02em}nav a:hover{background:#1c1c1c}
.btn{background:#ff991c;color:#0a0a0a!important;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:30px;display:inline-block}
main{max-width:760px;margin:auto;padding:48px 20px 24px}.tag{display:inline-block;background:#ff991c;color:#0a0a0a;font-size:12px;font-weight:700;padding:4px 10px;border-radius:6px;text-transform:uppercase}
h1{font-size:clamp(30px,5vw,46px);line-height:1.15;margin:16px 0 8px;color:#fff}.meta{color:#999;font-size:14px;margin-bottom:28px}h2{font-size:24px;color:#fff;margin:34px 0 4px}p{margin:12px 0}
.cta{margin:44px 0;padding:28px;border:1px solid #2a2a2a;border-radius:20px;background:#121212}footer{border-top:1px solid #222;color:#999;font-size:14px;padding:28px 20px;text-align:center}
@media(max-width:700px){.bar .btn{display:none}body{font-size:17px}}"""
def page(g):
    url=f"https://truthfulclearance.com/articles/{g['slug']}"
    body=''.join(f"<h2>{inl(t)}</h2>" if k=='h2' else f"<p>{inl(t)}</p>" for k,t in g['body'])
    ld=('{"@context":"https://schema.org","@type":"Article","headline":%s,"description":%s,"datePublished":"2026-12-15","dateModified":"2026-12-15","mainEntityOfPage":"%s","author":{"@type":"Organization","name":"Truthful Clearance Services"},"publisher":{"@type":"Organization","name":"Truthful Clearance Services","logo":{"@type":"ImageObject","url":"https://truthfulclearance.com%s"}}}'
        %(__import__('json').dumps(g['title']),__import__('json').dumps(g['desc']),url,LOGO))
    nav=''.join(f'<a href="{h}">{E(n)}</a>' for n,h in NAV)
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(g['seo'])}</title><meta name="description" content="{E(g['desc'])}"><link rel="canonical" href="{url}">
<meta property="og:type" content="article"><meta property="og:title" content="{E(g['seo'])}"><meta property="og:description" content="{E(g['desc'])}"><meta property="og:url" content="{url}">
<link rel="icon" href="{LOGO}"><script type="application/ld+json">{ld}</script><style>{CSS}</style></head><body>
<header><div class="bar"><a href="/"><img src="{LOGO}" alt="Truthful Clearance Services"></a><nav>{nav}</nav><a class="btn" href="https://wa.me/971585144005">WhatsApp</a></div></header>
<main><article><span class="tag">{E(g['cat'])}</span><h1>{E(g['title'])}</h1><div class="meta">15 December 2026 · Truthful Clearance Services, Dubai</div>{body}
<div class="cta"><strong>Talk to a specialist</strong><p>Send us your documents on WhatsApp and we will tell you the exact steps.</p><a class="btn" href="https://wa.me/971585144005">WhatsApp expert</a></div></article></main>
<footer>Al Qosais Plaza, Dubai · +971 52 594 9522 · support@truthfulclearance.com<br>© Truthful Clearance Services. Government fees are paid by the client through the official links.</footer></body></html>"""
sm=open('sitemap_en.xml',encoding='utf8').read()
for g in G:
    d=f"articles/{g['slug']}"; os.makedirs(d,exist_ok=True); open(d+'/index.html','w',encoding='utf8').write(page(g))
    loc=f"https://truthfulclearance.com/{d}"
    if loc not in sm: sm=sm.replace('</urlset>',f'<url><loc>{loc}</loc><lastmod>2026-12-15</lastmod></url>\n</urlset>')
open('sitemap_en.xml','w',encoding='utf8').write(sm); print('ok')
