"""One identical header/footer on all 36, no beige, no dead buttons. Run once after the b*.py builders."""
import re
from lib import LOGO, TABLE, footer, t, check
APP = "https://app.truthfulclearance.com/"
Q = {"companies_url": "services=companies", "individuals_url": "services=individuals", "residents_url": "services=residents",
     "new_request_url": "new=1", "documents_url": "documents=1", "receipt_url": "documents=1", "document_url": "documents=1",
     "quote_url": "quote=1", "review_url": "review=1", "renewal_url": "renewal=1", "checklist_url": "checklist=1",
     "followup_yes_url": "followup=yes", "followup_help_url": "followup=help"}
TINT = {1: "#eaf1fb", 3: "#eef0fc", 4: "#eef6ff", 5: "#eef3fb", 7: "#eef1f6", 9: "#e9f5f3", 13: "#eaf6f0", 14: "#f1eef7",
        15: "#e8f3f4", 16: "#eef2f8", 21: "#e7f6ee", 22: "#f0eefb"}
HEADER = ('<tr><td align="center" bgcolor="#0b1a3a" style="background:#0b1a3a;border-bottom:3px solid #c9a55c;padding:20px 12px 14px;">'
          f'<img src="{LOGO}" width="72" height="72" alt="Truthful" style="display:block;border:0;margin:0 auto;">'
          '<div dir="rtl" style="padding-top:8px;font-size:13px;font-weight:800;color:#ffffff;line-height:1.6;">تروثفل لخدمات التخليص ذ.م.م</div></td></tr>')
SLOGAN = "كل معاملاتك في تطبيق واحد،<br>في مكان واحد."
def url(k):
    if k == "booking_url": return "https://truthfulclearance.com/book"
    return APP + ("?" + Q[k] if k in Q else "")
def cool(m):
    r, g, b = (int(m[1][i:i + 2], 16) for i in (0, 2, 4))
    # warm, light, unsaturated = cream/beige (forbidden by the brand): mirror it to a cool tint.
    return f"#{b:02x}{g:02x}{r:02x}" if min(r, g, b) > 195 and 5 < r - b < 60 and g >= b else m[0]

def apply(n, h):
    if "<!--themed-->" in h: return h
    # header
    m = re.search(r'<tr><td[^>]*><img src="%s"[^>]*></td></tr>' % re.escape(LOGO), h)
    assert m, (n, "logo")
    rest = re.sub(r'^<tr><td dir="rtl"[^>]*>تروثفل لخدمات التخليص ذ\.م\.م</td></tr>', "", h[m.end():])
    h = h[:m.start()] + rest
    o = re.search(r'<table[^>]*max-width:600px[^>]*>', h)
    h = h[:o.end()] + HEADER + h[o.end():]
    h = h.replace("border-top:8px solid #b08d57;", "")
    # footer: from the slogan row to the support-mail row
    a = h.rfind("<tr>", 0, h.rfind(SLOGAN)); z = h.index("</td></tr>", h.index("mailto:support@truthfulclearance.com", a)) + 10
    foot = footer("#ffffff", "#c3cee3", "#33486f")
    if n in (6, 7, 8):  # security codes: unsubscribing would block the customer's own codes
        foot = foot.replace(' &nbsp;·&nbsp; <a href="{{ unsubscribe }}" style="color:#c3cee3;text-decoration:none;">إلغاء الاشتراك</a>', "")
    h = h[:a] + f'<tr><td bgcolor="#0b1a3a" style="background:#0b1a3a;border-top:3px solid #c9a55c;padding:0;">{TABLE}>{foot}</table></td></tr>' + h[z:]
    # colours
    if n in TINT:
        o = re.search(r'<table[^>]*max-width:600px[^>]*>', h)
        tag = re.sub(r'bgcolor="#[0-9a-f]+"', f'bgcolor="{TINT[n]}"', o[0])
        tag = re.sub(r'background:#[0-9a-f]+', f'background:{TINT[n]}', tag)
        h = h[:o.start()] + tag + h[o.end():]
    h = h.replace("#ffe14d", "#e7f6ee")
    if n == 1: h = h.replace("background:#111111", "background:#123a7a")
    h = re.sub(r'#([0-9a-fA-F]{6})\b', cool, h)
    # every button has somewhere to go, even in a Brevo test with no params
    h = re.sub(r'href="\{\{ params\.(\w+) \}\}"', lambda m: f'href="{{{{ params.{m[1]} | default: \'{url(m[1])}\' }}}}"', h)
    return h.replace("</body>", "<!--themed--></body>")

if __name__ == "__main__":
    for n in range(1, 37):
        f = f"{n:02d}.html"
        h = apply(n, open(f).read()); open(f, "w").write(h)
        w = check(h, f"{n:02d}", {"amount": "1,250.00", "transaction_name": "تجديد إقامة العائلة", "reference": "A1B2C3D4", "documents": "جواز السفر، صورة شخصية", "code": "123456"})
        bare = len(re.findall(r'href="\{\{ params\.\w+ \}\}"|href="#?"', h))
        print(n, w, len(h), "bare=%d" % bare, "logo=%d" % h.count(LOGO.split('/')[-1]))
