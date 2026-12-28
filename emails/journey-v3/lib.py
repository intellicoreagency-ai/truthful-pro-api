"""Shared blocks for the 36 journey emails (approved sample: #36, Brevo template 897).
Gmail Android strips <head> and dir, and enlarges text: inline styles only, dir="rtl" on every text cell,
side padding <= 24px, no media queries, nowrap for amounts/references, icons centred in a td."""
import re, sys
LOGO = "https://img.mailinblue.com/12673796/images/rnb/original/6b3163759fe0467731aa4551.png"
WA = "https://wa.me/971585144005"
TABLE = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"'

def t(x, size=14, c="#ffffff", pad="0 16px", w=400, extra=""):
    return f'<tr><td dir="rtl" align="center" style="padding:{pad};font-size:{size}px;font-weight:{w};color:{c};line-height:1.6;{extra}">{x}</td></tr>'
def rule(width="90px", c="#d9b36a", h=3):
    return f'<tr><td align="center"><div style="width:{width};height:{h}px;line-height:{h}px;font-size:0;background:{c};margin:0 auto;">&nbsp;</div></td></tr>'
def logo(company_line_color="#d5ddec"):
    return (f'<tr><td align="center" style="padding:24px 0 4px;"><img src="{LOGO}" width="72" height="72" alt="Truthful" style="display:block;border:0;"></td></tr>'
            + t("تروثفل لخدمات التخليص ذ.م.م", 12, company_line_color, "0 12px", 700))
def dot(c="#1f8f66", size=64, font=28, mark="&#10004;&#65038;", fg="#ffffff"):
    return f'<table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr><td width="{size}" height="{size}" align="center" valign="middle" bgcolor="{c}" style="width:{size}px;height:{size}px;border-radius:{size}px;font-size:{font}px;line-height:1;color:{fg};font-family:Arial;">{mark}</td></tr></table>'
def row(k, v, line="#3a5683", kc="#9fb0cc", vc="#ffffff"):
    b = f"border-bottom:1px solid {line};" if line else ""
    return f'<tr><td dir="rtl" align="right" style="padding:11px 0;{b}font-size:12px;color:{kc};white-space:nowrap;">{k}</td><td dir="rtl" align="left" style="padding:11px 0;{b}font-size:14px;font-weight:800;color:{vc};">{v}</td></tr>'
def ltr(v):
    return f'<span dir="ltr" style="white-space:nowrap;">{v}</span>'
def btn(href, label, bg, fg):
    return f'<tr><td align="center" style="padding:0 24px 10px;"><a href="{href}" style="display:block;padding:14px 8px;background:{bg};border-radius:12px;font-size:15px;font-weight:800;color:{fg};text-decoration:none;-webkit-tap-highlight-color:transparent;">{label}</a></td></tr>'
def block(inner_rows, pad="0 20px 10px", style="", attrs=""):
    return f'<tr><td style="padding:{pad};">{TABLE} {attrs} style="{style}">{inner_rows}</table></td></tr>'
def footer(text="#ffffff", muted="#9fb0cc", line="#3a5683"):
    a = f"color:{muted};text-decoration:none;"
    return (t("كل معاملاتك في تطبيق واحد،<br>في مكان واحد.", 14, text, "14px 12px 12px", 800) + rule("80%", line, 2)
            + t("تروثفل لخدمات التخليص ذ.م.م", 12, text, "12px 12px 0", 800)
            + t(f'<a href="https://www.google.com/maps/search/?api=1&amp;query=Al+Qusais+Plaza+Dubai" style="{a}">القصيص بلازا - دبي</a>', 11, muted, "2px 12px 0")
            + t(f'<a href="https://truthfulclearance.com/privacy" style="{a}">سياسة الخصوصية</a> &nbsp;·&nbsp; <a href="mailto:support@truthfulclearance.com?subject=Unsubscribe" style="{a}">إلغاء الاشتراك</a>', 11, muted, "2px 12px 0")
            + t(f'<a href="mailto:support@truthfulclearance.com" style="{a}">support@truthfulclearance.com</a>', 11, muted, "2px 8px 22px", 700))
def page(title, rows, bg="#0b1530"):
    return ('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<title>{title}</title></head><body style="margin:0;padding:0;"><div dir="rtl">{TABLE}><tr><td align="center">'
            f'{TABLE} bgcolor="{bg}" style="max-width:600px;background:{bg};font-family:Almarai,Tahoma,Arial,sans-serif;">{rows}</table></td></tr></table></div></body></html>')

def check(html, path_prefix, sample):
    """Screenshot at phone width, head stripped, text enlarged 1.35x (worst case seen in Gmail Android)."""
    from playwright.sync_api import sync_playwright
    for k, v in sample.items():
        html = html.replace("{{ params.%s }}" % k, v)
    body = "<body" + html.split("<body", 1)[1]
    big = re.sub(r"font-size:(\d+)px", lambda m: f"font-size:{round(int(m[1]) * 1.35)}px" if int(m[1]) else m[0], body)
    with sync_playwright() as p:
        b = p.chromium.launch(); g = b.new_page(viewport={"width": 360, "height": 700})
        g.set_content(big); g.screenshot(path=path_prefix + ".png", full_page=True)
        w = g.evaluate("document.documentElement.scrollWidth"); b.close()
    return w
