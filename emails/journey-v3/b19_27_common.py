from lib import *
S={"reference":"TR-2026-0001","transaction_name":"تجديد إقامة العائلة","expiry_date":"15/03/2027","appointment_day":"15","appointment_month":"مارس 2027","time":"10:30"}
for k in "request_url document_url review_url renewal_url appointment_url calendar_url appointment_confirm_url inquiry_url inquiry_add_url inquiry_reply_url".split(): S[k]="https://app.truthfulclearance.com/"
def p(n): return "{{ params.%s }}"%n
def pill(h): return h.replace("border-radius:12px","border-radius:28px")
def wa(): return pill(btn(WA,"WhatsApp","#25d366","#ffffff"))
def outline(h,x,c,line,bg="transparent"): return f'<tr><td align="center" style="padding:0 24px 10px;"><a href="{h}" style="display:block;padding:12px 8px;background:{bg};border:2px solid {line};border-radius:28px;font-size:15px;font-weight:800;color:{c};text-decoration:none;-webkit-tap-highlight-color:transparent;">{x}</a></td></tr>'
def box(rows,bg,line="",pad="0 20px 14px",radius=16,extra=""):
    b=f"border:1px solid {line};" if line else ""
    return block(rows,pad,f"{b}border-radius:{radius}px;border-collapse:separate;background:{bg};{extra}")
def lines(rows): return block(rows,"0 16px 8px","",'dir="rtl"')
def save(n,title,rows,bg):
    h=page(title,rows,bg); open(f"{n}.html","w").write(h)
    print(n,len(h),check(h,f"/tmp/claude-0/-home-claude-truthful-pro-api/3b69db0c-bd80-5feb-b346-d725a895f51c/scratchpad/v-{n}",S))
