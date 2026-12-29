"""Owner's chosen button (test email, shape 3): centred rounded pill, whole pill tappable. Run after theme.py."""
import re
from lib import check
tot = 0
def pill(m):
    global tot
    td, a = m[1], m[2]
    if "background:" not in a and "border:2px solid" not in a:
        return m[0]
    tot += 1
    a = re.sub(r"display:(inline-)?block", "display:inline-block", a)
    a = re.sub(r"padding:1[34]px (8|28)px", "padding:14px 36px", a)
    a = re.sub(r"border-radius:\d+px", "border-radius:28px", a)
    if "text-align:center" not in a:
        a = a.replace("display:inline-block;", "display:inline-block;text-align:center;")
    td = re.sub(r' align="\w+"', "", td)
    return td[:-1] + ' align="center">' + a
for n in range(1, 37):
    f = f"{n:02d}.html"; h = open(f).read()
    h = re.sub(r"(<td[^>]*>)\s*(<a href=[^>]*display:(?:inline-)?block[^>]*>)", pill, h)
    open(f, "w").write(h)
    w = check(h, f"{n:02d}", {"amount": "1,250.00", "transaction_name": "تجديد إقامة العائلة", "reference": "A1B2C3D4", "code": "123456"})
    if w > 360: print("overflow", n, w)
print("buttons", tot)
