from lib import LOGO, WA, check, ltr, footer
S="/tmp/claude-0/-home-claude-truthful-pro-api/3b69db0c-bd80-5feb-b346-d725a895f51c/scratchpad/bshot"
I="https://img.mailinblue.com/12673796/images/rnb/original/"
APP="{{ params.app_url }}"
T='<table role="presentation" width="100%" cellpadding="0" cellspacing="0"'
def P(k): return "{{ params.%s }}"%k
def t(x,s=14,c="#3a4048",p="4px 20px",b=0,al="center"):
    w=";font-weight:800" if b else ""
    return f'<tr><td dir="rtl" align="{al}" style="padding:{p};font-size:{s}px;line-height:1.6;color:{c}{w}">{x}</td></tr>'
def logo(bg="",sz=72):
    b=f' bgcolor="{bg}"' if bg else ""
    return f'<tr><td align="center"{b} style="padding:20px 0 10px"><img src="{LOGO}" width="{sz}" height="{sz}" alt="Truthful" style="display:block;border:0"></td></tr>'
def rule(c="#b9954f",w=80,al="center"):
    m={"center":"0 auto","right":"0 0 0 auto"}[al]
    return f'<tr><td style="padding:6px 20px"><div style="width:{w}px;height:3px;font-size:0;background:{c};margin:{m}">&nbsp;</div></td></tr>'
def a(h,x,bg,fg,line=""):
    bd=f";border:2px solid {line}" if line else ""
    return f'<a href="{h}" style="display:block;padding:14px 8px;background:{bg};border-radius:999px;font-size:15px;font-weight:800;text-align:center;color:{fg};text-decoration:none;-webkit-tap-highlight-color:transparent{bd}">{x}</a>'
def btn(h,x,bg,fg,line=""): return f'<tr><td style="padding:8px 24px">{a(h,x,bg,fg,line)}</td></tr>'
def wa(): return btn(WA,"WhatsApp","#25d366","#ffffff")
def img(n,p="10px 20px",r=16,alt=""):
    return f'<tr><td style="padding:{p}"><img src="{I}{n}" width="100%" alt="{alt}" style="display:block;width:100%;height:auto;border:0;border-radius:{r}px"></td></tr>'
def foot(c="#3a4048",link="#0b6fbd"): return footer(c,link,"#d6d6d4")
def box(rows,bg,p="8px 16px",line=""):
    bd=f";border:1px solid {line}" if line else ""
    return f'<tr><td style="padding:{p}">{T} bgcolor="{bg}" style="background:{bg};border-radius:16px;border-collapse:separate{bd}">{rows}</table></td></tr>'
def page(title,rows,bg,out="#ffffff"):
    return (f'<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title}</title></head>'
     f'<body style="margin:0;padding:0;background:{out}"><div dir="rtl">{T}><tr><td align="center">{T} bgcolor="{bg}" style="max-width:600px;background:{bg};border-top:8px solid #b08d57;font-family:Almarai,Tahoma,Arial,sans-serif">{rows}</table></td></tr></table></div></body></html>')
def done(n,html,sample=None):
    open(f"{n}.html","w").write(html)
    print(n,len(html),check(html,S+n,sample or {}))
