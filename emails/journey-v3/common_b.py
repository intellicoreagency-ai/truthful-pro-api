from lib import *
P=lambda x:"{{ params.%s }}"%x
def sec(bg,rows,pad="0"): return f"<tr><td bgcolor=\"{bg}\" style=\"padding:{pad};background:{bg};\">{TABLE}>{rows}</table></td></tr>"
def h(x,c,pad="0 16px 8px",s=21): return t(x,s,c,pad,800)
def gap(n=14): return f"<tr><td style=\"height:{n}px;line-height:{n}px;font-size:0;\">&nbsp;</td></tr>"
def outline(href,label,c): return f"<tr><td align=\"center\" style=\"padding:0 24px 10px;\"><a href=\"{href}\" style=\"display:block;padding:13px 8px;border:2px solid {c};border-radius:12px;font-size:15px;font-weight:800;color:{c};text-decoration:none;-webkit-tap-highlight-color:transparent;\">{label}</a></td></tr>"
def wa(): return btn(WA,"WhatsApp","#25d366","#ffffff")
def item(title,sub,c,dc="#57c98a",mark="&#10004;&#65038;"): return f"<tr><td dir=\"rtl\" align=\"right\" valign=\"top\" style=\"padding:0 0 14px;\"><div dir=\"rtl\" style=\"font-size:14px;font-weight:800;color:{c};\">{title}</div><div dir=\"rtl\" style=\"font-size:12px;color:{c};opacity:.8;padding-top:3px;\">{sub}</div></td><td width=\"38\" valign=\"top\" align=\"right\" style=\"padding:0 0 14px;\">{dot(dc,26,13,mark)}</td></tr>"
def items(rows): return block(rows,"0 24px","",'dir="ltr"')
def rows_(r,pad="0 24px",style=""): return block(r,pad,style,'dir="rtl"')
def money(v): return ltr(v) if False else f"<span style=\"white-space:nowrap;\">{v}&nbsp;درهم</span>"
def emit(n,title,rows,bg):
    open(f"{n}.html","w").write(page(title,rows,bg))
    print(n,check(page(title,rows,bg),f"{n}",{"amount":"1,250.00","transaction_name":"تجديد إقامة العائلة","reference":"A1B2C3D4","documents":"جواز السفر، صورة شخصية، الهوية"}),len(page(title,rows,bg)))

import re as _re
_emit = emit
def _slim(h):
    h = _re.sub(r'(<td dir="rtl"[^>]*font-size:1[123]px[^>]*>)(.*?)(</td>)', lambda m: m[1] + m[2].replace("<br>", " ") + m[3], h, flags=_re.S)
    for a in (' role="presentation"', "font-weight:400;", "-webkit-tap-highlight-color:transparent;"):
        if a != "-webkit-tap-highlight-color:transparent;": h = h.replace(a, "")
    return h
def emit(n, title, rows, bg):
    html = _slim(page(title, rows, bg))
    open(f"{n}.html", "w").write(html)
    print(n, check(html, f"{n}", {"amount": "1,250.00", "transaction_name": "تجديد إقامة العائلة", "reference": "A1B2C3D4", "documents": "جواز السفر، صورة شخصية، الهوية"}), len(html))
