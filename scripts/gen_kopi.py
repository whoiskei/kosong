import os, re, random

OUT = "out/project"
PREV = "out/preview"
os.makedirs(OUT, exist_ok=True)
os.makedirs(PREV, exist_ok=True)

K, KA, KM, KP = "#4B2E1E", "#F3B565", "#EAD8CA", "rgba(255,255,255,.14)"
PRIM, GREY, LINE, GREEN, SOFT = "#7A4A2E", "#5F6472", "#EEE7E1", "#13803D", "#F6EEE7"
AV = {"You": ("Me", KA), "Wei Jie": ("WJ", "#DDE4FF"), "Aisyah": ("AI", "#D7F2DF"),
      "Priya": ("PR", "#FFF0C2"), "Marcus": ("MC", "#FFE1DC")}

# ---------- drawings (64 x 64, same line style as the G bowl) ----------
def svg(inner, size, ink, label, extra=""):
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 64 64" fill="none" stroke="{ink}" stroke-width="2.4" '
            f'stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="{label}" {extra}>{inner}</svg>')

def bowl(size, ink="#000000", fill=KA, rice="#FFFFFF", bg="#FFFFFF", extra=""):
    return svg(f'<path d="M24 17c-2-2.5 2-4.5 0-7M32 15c-2-2.5 2-4.5 0-7M40 17c-2-2.5 2-4.5 0-7" opacity=".7"></path>'
               f'<path d="M12 33c1-7 9-11 20-11s19 4 20 11z" fill="{rice}"></path>'
               f'<path d="M34 31L57 12M37 32L60 16"></path>'
               f'<path d="M8 33h48c0 12-10.7 21-24 21S8 45 8 33z" fill="{fill}"></path>'
               f'<path d="M25 54l-1.5 4h17L39 54" fill="{fill}"></path>', size, ink, "Bowl of rice with chopsticks", extra)

def cup(size, ink="#000000", fill=KA, extra=""):
    return svg(f'<path d="M22 16c-2-2.5 2-4.5 0-7M30 14c-2-2.5 2-4.5 0-7M38 16c-2-2.5 2-4.5 0-7" opacity=".7"></path>'
               f'<path d="M44 29h4a6 6 0 0 1 0 12h-5"></path>'
               f'<path d="M14 24h30v14a15 15 0 0 1-30 0z" fill="{fill}"></path>'
               f'<path d="M8 53c8 3 34 3 42 0"></path>', size, ink, "Cup of kopi", extra)

def shuttle(size, ink="#000000", fill="#FFFFFF", cork="#F2B950", extra=""):
    return svg(f'<path d="M23 45L13 14c12-5 26-5 38 0L41 45z" fill="{fill}"></path>'
               f'<path d="M32 45V10M17 27c10-3 20-3 30 0"></path>'
               f'<path d="M23 45h18v3a9 9 0 0 1-18 0z" fill="{cork}"></path>', size, ink, "Shuttlecock", extra)

def car(size):
    return svg('<path d="M8 43v-8c0-2 1.5-3.5 3.5-3.5L18 22c1-1.5 2.5-2.5 4.5-2.5h19c2 0 3.5 1 4.5 2.5l6.5 9.5c2 0 3.5 1.5 3.5 3.5v8z" fill="#6CC495"></path>'
               '<path d="M21 31.5l4.5-6.5h13l4.5 6.5z" fill="#FFFFFF"></path><circle cx="20" cy="44" r="5.5" fill="#FFFFFF"></circle>'
               '<circle cx="44" cy="44" r="5.5" fill="#FFFFFF"></circle>', size, "#000000", "Car")

def bag(size):
    return svg('<path d="M37 27l10-18" stroke-width="3.4"></path><path d="M47 9c4 0 6 3 4.5 6.5L44 14z" fill="#6CC495"></path>'
               '<path d="M25 27v-4a7 7 0 0 1 14 0v4"></path><path d="M15 27h34l-3.5 27h-27z" fill="#F7A47F"></path>', size, "#000000", "Grocery bag")

def case(size):
    return svg('<path d="M26 21v-6h12v6"></path><rect x="14" y="21" width="36" height="31" rx="6" fill="#8FA7FF"></rect>'
               '<path d="M24 21v31M40 21v31M20 52v4M44 52v4"></path>', size, "#000000", "Suitcase")

def icon(d, size=22, color="currentColor", sw="2.1"):
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{color}" stroke-width="{sw}" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{d}"></path></svg>')

I = dict(back="M15 5l-7 7 7 7", close="M6 6l12 12M18 6L6 18", chev="M9 6l6 6-6 6", more="M5 12h.01M12 12h.01M19 12h.01",
         bell="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0", tick="M5 12l5 5 9-10",
         share="M12 3v13M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5", copy="M9 9h11v11H9zM5 15V4h11",
         edit="M4 20h4L19 9l-4-4L4 16zM13 7l4 4", plus="M12 5v14M5 12h14", search="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
         flash="M13 2L4 14h7l-1 8 9-12h-7z", image="M4 5h16v14H4zM4 15l5-5 5 5 2-2 4 4M15 9h.01", lock="M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4",
         download="M12 3v13M7 11l5 5 5-5M5 21h14")

def avatar(name, size=42, fs=15, ring=""):
    ini, bg = AV[name]
    return (f'<div style="width:{size}px;height:{size}px;border-radius:50%;background:{bg};flex-shrink:0;display:flex;align-items:center;'
            f'justify-content:center;font-size:{fs}px;font-weight:700;color:#000000;box-sizing:border-box;{ring}">{ini}</div>')

def mini(name, ini=None, bg=None, size=26):
    if name in AV: ini, bg = AV[name]
    return (f'<div style="width:{size}px;height:{size}px;border-radius:50%;background:{bg};border:2px solid #FFFFFF;margin-left:-8px;'
            f'display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700">{ini}</div>')

def btn(text, bg=K, color="#FFFFFF", border="0", ic="", extra=""):
    return (f'<button style="width:100%;height:54px;border-radius:27px;border:{border};background:{bg};color:{color};font-size:17px;'
            f'font-weight:700;display:flex;align-items:center;justify-content:center;gap:8px;{extra}">{ic}{text}</button>')

def header(title, right="", dark=False, back=True):
    c = "#FFFFFF" if dark else "#000000"
    b = (f'<button aria-label="Back" style="width:40px;height:40px;border:0;background:transparent;color:{c};padding:0;display:flex;align-items:center">'
         f'{icon(I["back"], 24)}</button>') if back else '<div style="width:40px"></div>'
    return (f'<div style="height:44px;margin-top:12px;padding:0 20px 0 14px;display:flex;align-items:center;justify-content:space-between;color:{c}">'
            f'{b}<span style="font-size:17px;font-weight:700">{title}</span><div style="min-width:40px;display:flex;justify-content:flex-end;font-size:14px;color:{GREY if not dark else KM}">{right}</div></div>')

def tabbar(active):
    items = [("Home", "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"), ("Tabs", "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"),
             ("Scan", "M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16"),
             ("Groups", "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 12 0v1M16 3.5a4 4 0 0 1 0 7.5M22 21v-1a6 6 0 0 0-4-5.6"),
             ("You", "M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM3 22a9 9 0 0 1 18 0")]
    out = ""
    for name, d in items:
        if name == "Scan":
            out += (f'<button aria-label="Scan a receipt" style="border:0;background:transparent;display:flex;justify-content:center;padding:0">'
                    f'<span style="width:52px;height:52px;margin-top:-6px;border-radius:50%;background:{K};color:#FFFFFF;display:flex;align-items:center;justify-content:center">{icon(d)}</span></button>')
        else:
            c = PRIM if name == active else GREY
            out += (f'<button style="border:0;background:transparent;display:flex;flex-direction:column;align-items:center;gap:4px;padding:0;color:{c};font-size:11px;font-weight:600">'
                    f'<span style="height:28px;display:flex;align-items:center">{icon(d)}</span>{name}</button>')
    return (f'<div style="position:absolute;left:0;right:0;bottom:0;height:84px;background:#FFFFFF;border-top:1px solid #E7E9EF;display:grid;'
            f'grid-template-columns:repeat(5,minmax(0,1fr));align-items:start;padding-top:8px;box-sizing:border-box">{out}</div>')

def page(inner, bg="#FFFFFF"):
    return (f'<div style="position:relative;width:390px;height:844px;background:{bg};color:#000000;font-family:\'Onest\',system-ui,sans-serif;overflow:hidden">'
            f'{inner}</div>')

def sheet(top, inner, pad="20px 20px 0", bg="#FFFFFF"):
    return (f'<div style="position:absolute;left:0;right:0;top:{top}px;bottom:0;background:{bg};border-radius:26px 26px 0 0;padding:{pad};'
            f'display:flex;flex-direction:column">{inner}</div>')

def pill(text, bg, color):
    return f'<span style="font-size:12px;font-weight:600;border-radius:10px;padding:3px 8px;background:{bg};color:{color};white-space:nowrap">{text}</span>'

def tile(draw, bg, size=56, r=18):
    return f'<div style="width:{size}px;height:{size}px;border-radius:{r}px;background:{bg};flex-shrink:0;display:flex;align-items:center;justify-content:center">{draw}</div>'

def browserbar():
    return (f'<div style="position:absolute;left:0;right:0;bottom:0;height:78px;background:#F4F4F4;border-top:1px solid #E2E2E2;padding:10px 16px 0;box-sizing:border-box">'
            f'<div style="height:40px;border-radius:12px;background:#FFFFFF;display:flex;align-items:center;justify-content:center;gap:6px;font-size:15px;color:#333333">'
            f'{icon(I["lock"], 14, "#333333", "2.2")}kosong.app</div></div>')

# ---------- data ----------
DISHES = [("Cereal prawns", "", "26.00", "all"), ("Sambal kangkong", "", "12.00", "all"), ("Beef hor fun", "", "16.00", "all"),
          ("Salted egg sotong", "", "20.00", "all"), ("Rice", "×5", "5.00", "all"), ("Coconut", "×2", "9.00", ["Wei Jie", "Marcus"]),
          ("Iced lemon tea", "×2", "6.40", ["Aisyah", "Priya"]), ("Lime juice", "", "3.60", ["You"])]
SHARES = [("You", "23.26"), ("Wei Jie", "24.33"), ("Aisyah", "22.77"), ("Priya", "22.79"), ("Marcus", "24.35")]

# ---------- screens ----------
S = {}

S["K01-Setup"] = ("1 · Set up (first open)", page(
    f'<div style="padding:22px 24px 0;color:#FFFFFF">'
    f'<div style="display:flex;align-items:center;gap:8px;font-size:20px;font-weight:800">{bowl(30, "#FFFFFF", KA, "rgba(255,255,255,.28)")}Kosong</div>'
    f'<div style="display:flex;justify-content:center;margin-top:6px">{cup(150, "#FFFFFF", KA)}</div>'
    f'<h1 style="margin:6px 0 0;font-size:31px;line-height:1.12;font-weight:800;letter-spacing:-.02em">Stop chasing.<br>Your tabs tick themselves.</h1>'
    f'<p style="margin:12px 0 0;font-size:16px;line-height:1.4;color:{KM}">Split the bill, send one link, and Kosong ticks people off when their PayNow lands.</p></div>'
    + sheet(450,
        f'<h2 style="margin:0 0 4px;font-size:20px;font-weight:700">Set up</h2>'
        f'<div style="padding:12px 0;border-bottom:1px solid {LINE};display:flex;flex-direction:column;gap:2px"><span style="font-size:13px;color:{GREY}">Your name</span><span style="font-size:17px;font-weight:600">Kei</span></div>'
        f'<div style="padding:12px 0;border-bottom:1px solid {LINE};display:flex;flex-direction:column;gap:2px"><span style="font-size:13px;color:{GREY}">PayNow number</span><span style="font-size:17px;font-weight:600">+65 8123 4567</span></div>'
        f'<div style="padding:12px 0;display:flex;gap:12px;align-items:center"><div style="flex:1;display:flex;flex-direction:column;gap:3px"><span style="font-size:17px;font-weight:600">Payment alerts</span>'
        f'<span style="font-size:14px;line-height:1.35;color:{GREY}">Lets Kosong read PayNow alerts on this phone. Only who paid leaves your phone.</span></div>'
        f'<button style="height:36px;border-radius:18px;border:0;background:{KA};color:#000000;font-size:15px;font-weight:700;padding:0 16px">Turn on</button></div>'
        f'<div style="position:absolute;left:20px;right:20px;bottom:34px">{btn("Start my first tab")}</div>'), K))

S["K02-Home"] = ("2 · Home", None)  # filled from StyleH4-Kopi

receipt_lines = "".join(
    f'<div style="display:flex;justify-content:space-between;padding:2px 4px;margin:0 -4px;border-radius:3px;background:rgba(243,181,101,.28)"><span>{n} {q}</span><span>{p}</span></div>'
    for n, q, p, _ in DISHES)
S["K03-Scan"] = ("3 · Scan the receipt", page(
    header("Scan receipt", icon(I["flash"], 22, "#FFFFFF"), dark=True).replace(icon(I["back"], 24), icon(I["close"], 24))
    + f'<div style="position:absolute;left:66px;top:118px;width:258px;height:452px;background:#FBF8F3;transform:rotate(-2deg);box-shadow:0 12px 40px rgba(0,0,0,.45);'
      f'padding:22px 20px;box-sizing:border-box;font-size:12.5px;line-height:1.55;color:#3A3330">'
      f'<div style="text-align:center;font-size:15px;font-weight:700">Hup Lee Zi Char</div><div style="text-align:center;color:#7B726C">Table 12, Fri 4 Dec, 7:48pm</div>'
      f'<div style="border-top:1px dashed #B9AEA6;margin:10px 0"></div>{receipt_lines}'
      f'<div style="border-top:1px dashed #B9AEA6;margin:10px 0"></div>'
      f'<div style="display:flex;justify-content:space-between"><span>Subtotal</span><span>98.00</span></div>'
      f'<div style="display:flex;justify-content:space-between"><span>Service charge 10%</span><span>9.80</span></div>'
      f'<div style="display:flex;justify-content:space-between"><span>GST 9%</span><span>9.70</span></div>'
      f'<div style="display:flex;justify-content:space-between;font-weight:700;font-size:14px;margin-top:4px"><span>Total</span><span>117.50</span></div></div>'
    + "".join(f'<div style="position:absolute;{v}:{a}px;{h}:{b}px;width:34px;height:34px;border-{v}:4px solid {KA};border-{h}:4px solid {KA};border-{v}-{h}-radius:14px"></div>'
              for v, a, h, b in [("top", 96, "left", 40), ("top", 96, "right", 40), ("bottom", 254, "left", 40), ("bottom", 254, "right", 40)])
    + f'<div style="position:absolute;left:0;right:0;top:612px;display:flex;justify-content:center"><span style="height:36px;border-radius:18px;background:rgba(255,255,255,.14);'
      f'color:#FFFFFF;font-size:15px;display:flex;align-items:center;gap:8px;padding:0 16px"><span style="width:8px;height:8px;border-radius:50%;background:{KA}"></span>Found 8 dishes, service charge and GST</span></div>'
    + f'<div style="position:absolute;left:0;right:0;bottom:44px;height:84px;padding:0 32px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;color:#FFFFFF">'
      f'<button aria-label="Pick a photo" style="width:48px;height:48px;border-radius:14px;border:0;background:rgba(255,255,255,.14);color:#FFFFFF;display:flex;align-items:center;justify-content:center">{icon(I["image"])}</button>'
      f'<button aria-label="Take photo" style="width:78px;height:78px;border-radius:50%;border:4px solid #FFFFFF;background:transparent;padding:5px;box-sizing:border-box"><span style="display:block;width:100%;height:100%;border-radius:50%;background:#FFFFFF"></span></button>'
      f'<button style="justify-self:end;border:0;background:transparent;color:#FFFFFF;font-size:15px;font-weight:600">Type it in</button></div>', "#21160F"))

rows = ""
for n, q, p, _ in DISHES:
    flag = n == "Salted egg sotong"
    sub = f'<span style="font-size:13px;color:#8A5A00">Blurry on the photo, check the price</span>' if flag else ""
    rows += (f'<div style="min-height:42px;display:flex;align-items:center;gap:8px;{"background:#FFF4E0;border-radius:12px;padding:6px 10px;margin:2px -10px" if flag else f"border-bottom:1px solid {LINE}"}">'
             f'<div style="flex:1;display:flex;flex-direction:column"><span style="font-size:16px">{n} <span style="color:{GREY}">{q}</span></span>{sub}</div>'
             f'<span style="font-size:16px;font-weight:600">${p}</span></div>')
S["K04-Check"] = ("4 · Check the receipt", page(
    header("Check the receipt", "Step 1 of 3")
    + f'<div style="padding:8px 20px 0">'
      f'<div style="display:flex;align-items:center;gap:14px">{tile(bowl(40), SOFT)}<div style="display:flex;flex-direction:column;gap:2px">'
      f'<span style="font-size:20px;font-weight:700;display:flex;align-items:center;gap:6px">Zi char, Friday {icon(I["edit"], 16, GREY)}</span>'
      f'<a href="#" style="font-size:14px;font-weight:600;color:{PRIM};text-decoration:none">Change picture</a></div></div>'
      f'<div style="margin-top:18px;display:flex;justify-content:space-between;font-size:14px;color:{GREY}"><span>8 dishes, tap one to fix it</span><a href="#" style="color:{PRIM};font-weight:600;text-decoration:none">Add dish</a></div>'
      f'<div style="margin-top:4px;display:flex;flex-direction:column">{rows}</div>'
      f'<div style="margin-top:14px;display:flex;flex-direction:column;gap:6px;font-size:15px;color:{GREY}">'
      f'<div style="display:flex;justify-content:space-between"><span>Subtotal</span><span>$98.00</span></div>'
      f'<div style="display:flex;justify-content:space-between"><span>Service charge 10%</span><span>$9.80</span></div>'
      f'<div style="display:flex;justify-content:space-between"><span>GST 9%, on top of service</span><span>$9.70</span></div>'
      f'<div style="display:flex;justify-content:space-between;color:#000000;font-size:20px;font-weight:800;margin-top:4px"><span>Total</span><span>$117.50</span></div>'
      f'<span style="display:flex;align-items:center;gap:6px;color:{GREEN};font-weight:600">{icon(I["tick"], 16, GREEN, "2.8")}Matches the receipt</span></div></div>'
    + f'<div style="position:absolute;left:20px;right:20px;bottom:34px">{btn("Next: who had what")}</div>'))

people = ""
for n, _ in SHARES:
    sel = n == "Marcus"
    ring = f"border:3px solid {K};" if sel else ""
    people += (f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px;font-weight:{700 if sel else 500}">'
               f'{avatar(n, 52, 16, ring)}{n}</div>')
people += (f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px;color:{GREY}"><div style="width:52px;height:52px;border-radius:50%;'
           f'border:2px dashed #C9C3BD;box-sizing:border-box;display:flex;align-items:center;justify-content:center">{icon(I["plus"], 20, GREY)}</div>Add</div>')
drows = ""
for n, q, p, who in DISHES:
    if who == "all":
        right = pill("Everyone", SOFT, PRIM)
    else:
        right = '<div style="display:flex;padding-left:8px">' + "".join(mini(w) for w in who) + "</div>"
    has_m = who == "all" or "Marcus" in who
    drows += (f'<div style="height:48px;display:flex;align-items:center;gap:10px;border-bottom:1px solid {LINE}">'
              f'<span style="width:4px;height:24px;border-radius:2px;background:{K if has_m else "transparent"}"></span>'
              f'<span style="flex:1;font-size:16px">{n} <span style="color:{GREY}">{q}</span></span><span style="font-size:14px;color:{GREY};width:54px;text-align:right">${p}</span>'
              f'<div style="width:86px;display:flex;justify-content:flex-end">{right}</div></div>')
summ = "".join(f'<div style="display:flex;flex-direction:column;align-items:center;gap:4px">{avatar(n, 32, 12)}<span style="font-size:14px;font-weight:700">${a}</span></div>' for n, a in SHARES)
S["K05-Split"] = ("5 · Who had what", page(
    header("Who had what", "Step 2 of 3")
    + f'<div style="padding:4px 20px 0"><p style="margin:0;font-size:15px;color:{GREY}">Pick a person, then tap what they had. Shared dishes split evenly.</p>'
      f'<div style="margin-top:14px;display:flex;justify-content:space-between">{people}</div>'
      f'<div style="margin-top:12px;display:flex;flex-direction:column">{drows}</div></div>'
    + f'<div style="position:absolute;left:0;right:0;bottom:0;height:226px;background:{SOFT};border-radius:24px 24px 0 0;padding:16px 20px 0;box-sizing:border-box">'
      f'<span style="font-size:13px;color:{GREY}">Each person pays, with service charge and GST</span>'
      f'<div style="margin-top:10px;display:flex;justify-content:space-between">{summ}</div>'
      f'<div style="position:absolute;left:20px;right:20px;bottom:34px">{btn("Next: send to the group")}</div></div>'))

msg_lines = "".join(f'<div style="display:flex;justify-content:space-between"><span>{n}</span><span>${a}</span></div>' for n, a in SHARES[1:])
S["K06-Send"] = ("6 · Send to the group", page(
    header("Send to the group", "Step 3 of 3", dark=True)
    + f'<div style="padding:6px 24px 0;color:#FFFFFF;display:flex;align-items:center;justify-content:space-between">'
      f'<div style="display:flex;flex-direction:column;gap:4px"><span style="font-size:36px;font-weight:800;letter-spacing:-.03em">$117.50</span>'
      f'<span style="font-size:15px;color:{KM}">split 5 ways, 4 to collect</span></div>{bowl(96, "#FFFFFF", KA, "rgba(255,255,255,.28)")}</div>'
      f'<p style="margin:10px 24px 0;font-size:14px;line-height:1.4;color:{KM}">Each amount ends in different cents, so Kosong can tell who paid.</p>'
    + sheet(262,
        f'<span style="font-size:13px;color:{GREY}">What your friends get</span>'
        f'<div style="margin-top:10px;background:{SOFT};border-radius:20px 20px 20px 6px;padding:14px 16px;font-size:15px;line-height:1.5;display:flex;flex-direction:column">'
        f'<span>Zi char, Friday: $117.50 for 5, with service and GST.</span><div style="margin:6px 0;display:flex;flex-direction:column">{msg_lines}</div>'
        f'<div style="margin-top:6px;background:#FFFFFF;border-radius:14px;padding:10px;display:flex;align-items:center;gap:10px">{tile(bowl(30), SOFT, 44, 12)}'
        f'<div style="display:flex;flex-direction:column"><span style="font-size:15px;font-weight:700">Pay Kei by PayNow</span><span style="font-size:13px;color:{GREY}">Tap your name, scan, done</span></div></div></div>'
        f'<div style="margin-top:20px;display:flex;flex-direction:column;gap:10px">{btn("Share to group chat", ic=icon(I["share"], 20))}'
        f'<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
        f'<button style="height:48px;border-radius:24px;border:1.5px solid #D9D0C8;background:#FFFFFF;font-size:15px;font-weight:600">Copy message</button>'
        f'<button style="height:48px;border-radius:24px;border:1.5px solid #D9D0C8;background:#FFFFFF;font-size:15px;font-weight:600">Send one by one</button></div></div>'), K))

def person_row(n, sub, amount, tag, amount_color="#000000"):
    return (f'<div style="height:60px;display:flex;align-items:center;gap:12px;border-bottom:1px solid {LINE}">{avatar(n)}'
            f'<div style="flex:1;display:flex;flex-direction:column;gap:3px"><span style="font-size:16px;font-weight:600;display:flex;align-items:center;gap:8px">{n}{tag}</span>'
            f'<span style="font-size:13px;color:{GREY}">{sub}</span></div><span style="font-size:16px;font-weight:700;color:{amount_color}">{amount}</span></div>')
alert = pill("Bank alert", "#DDF3E4", "#0E6B33")
S["K07-TabDetail"] = ("7 · Tab detail", page(
    header("", f'<span style="color:#FFFFFF">{icon(I["more"], 24, "#FFFFFF", "3")}</span>', dark=True)
    + f'<div style="padding:0 24px;color:#FFFFFF;position:relative;height:200px">{bowl(118, "#FFFFFF", KA, "rgba(255,255,255,.28)", extra="style=\"position:absolute;right:12px;top:-14px\"")}'
      f'<h1 style="margin:0;font-size:28px;font-weight:800;letter-spacing:-.02em">Zi char, Friday</h1>'
      f'<span style="display:block;margin-top:4px;font-size:15px;color:{KM}">Fri 4 Dec, Hup Lee, 5 people</span>'
      f'<span style="display:block;margin-top:26px;font-size:15px;color:{KM}">Paid back</span>'
      f'<span style="display:block;margin-top:2px;font-size:30px;font-weight:800;letter-spacing:-.02em">$69.89 <span style="font-size:17px;font-weight:600;color:{KM}">of $94.24</span></span>'
      f'<div style="margin-top:12px;display:grid;grid-template-columns:repeat(4,1fr);gap:5px">' + '<div style="height:5px;border-radius:3px;background:#FFFFFF"></div>' * 3
      + f'<div style="height:5px;border-radius:3px;background:rgba(255,255,255,.26)"></div></div></div>'
    + sheet(290,
        f'<h2 style="margin:0 0 2px;font-size:20px;font-weight:700">People</h2>'
        + person_row("Marcus", "Next reminder tomorrow, 9am", "$24.35", pill("Waiting", "#FFE9D6", "#8A4A00"))
        + person_row("Priya", "Paid Tuesday, 9:30pm", "+$22.79", alert, GREEN)
        + person_row("Aisyah", "Paid Friday, 8:57pm", "+$22.77", alert, GREEN)
        + person_row("Wei Jie", "Paid in cash Friday", "+$24.33", pill("Ticked by you", SOFT, PRIM), GREEN)
        + person_row("You", "Your own share", "$23.26", "", GREY)
        + "".join(f'<div style="height:46px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid {LINE};font-size:16px">'
                  f'<span>{a}</span><span style="display:flex;align-items:center;gap:6px;color:{GREY};font-size:15px">{b}{icon(I["chev"], 18, GREY)}</span></div>'
                  for a, b in [("Receipt and split", "8 dishes"), ("Reminders", "Gentle, every 2 days")])
        + f'<div style="position:absolute;left:20px;right:20px;bottom:34px">{btn("Remind Marcus now", ic=icon(I["bell"], 20))}</div>'), K))

members = [("You", "Me", KA, True), ("Jun", "JN", "#DDE4FF", True), ("Hui Min", "HM", "#FFE1DC", True), ("Farhan", "FA", "#D7F2DF", True),
           ("Sarah", "SA", "#FFF0C2", False), ("Dev", "DV", "#E8DDFF", True), ("Wei Jie", "WJ", "#DDE4FF", True), ("Marcus", "MC", "#FFE1DC", True)]
mem = "".join(f'<div style="display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;font-weight:500;opacity:{1 if c else .4}">'
              f'<div style="position:relative;width:36px;height:36px;border-radius:50%;background:{bg};display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700">{ini}'
              + (f'<span style="position:absolute;right:-3px;bottom:-3px;width:16px;height:16px;border-radius:50%;background:{K};border:2px solid #FFFFFF;display:flex;align-items:center;justify-content:center">{icon(I["tick"], 9, "#FFFFFF", "4")}</span>' if c else "")
              + f'</div>{n if c else "Away"}</div>' for n, ini, bg, c in members)
def grow(ini, bg, n, sub, amt, color="#000000", tag=""):
    return (f'<div style="height:58px;display:flex;align-items:center;gap:12px;border-bottom:1px solid {LINE}"><div style="width:40px;height:40px;border-radius:50%;background:{bg};'
            f'display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700">{ini}</div><div style="flex:1;display:flex;flex-direction:column;gap:2px">'
            f'<span style="font-size:16px;font-weight:600;display:flex;gap:8px;align-items:center">{n}{tag}</span><span style="font-size:13px;color:{GREY}">{sub}</span></div>'
            f'<span style="font-size:16px;font-weight:700;color:{color}">{amt}</span></div>')
S["K08-Group"] = ("8 · Weekly group (Pro)", page(
    header("", pill("Pro", KA, "#000000"), dark=True, back=False)
    + f'<div style="padding:0 24px;color:#FFFFFF;position:relative;height:250px">{shuttle(124, "#FFFFFF", "rgba(255,255,255,.22)", KA, "style=\"position:absolute;right:16px;top:-6px\"")}'
      f'<h1 style="margin:0;font-size:28px;line-height:1.1;font-weight:800;letter-spacing:-.02em">Wednesday<br>badminton</h1>'
      f'<span style="display:block;margin-top:6px;font-size:15px;color:{KM}">Every Wed, 8 to 10pm, 8 members</span>'
      f'<span style="display:block;margin-top:24px;font-size:15px;color:{KM}">This week, $42 court for 7 people</span>'
      f'<span style="display:block;margin-top:2px;font-size:44px;font-weight:800;letter-spacing:-.03em">$6.00 <span style="font-size:18px;font-weight:600;color:{KM}">each</span></span></div>'
    + sheet(312,
        f'<div style="display:flex;justify-content:space-between;align-items:baseline"><h2 style="margin:0;font-size:20px;font-weight:700">Who came, 9 Dec</h2>'
        f'<a href="#" style="font-size:15px;font-weight:600;color:{PRIM};text-decoration:none">Edit</a></div>'
        f'<div style="margin-top:14px;display:flex;justify-content:space-between">{mem}</div>'
        f'<h2 style="margin:22px 0 2px;font-size:20px;font-weight:700">Still to pay</h2>'
        + grow("JN", "#DDE4FF", "Jun", "This week and last week", "$12.01", tag=pill("2 weeks", "#FFE9D6", "#8A4A00"))
        + grow("HM", "#FFE1DC", "Hui Min", "This week, link sent 8:02pm", "$5.99")
        + grow("DV", "#E8DDFF", "Dev", "Paid 8:15pm", "+$6.02", GREEN, pill("Bank alert", "#DDF3E4", "#0E6B33"))
        + f'<div style="position:absolute;left:20px;right:20px;bottom:100px">{btn("Remind Jun and Hui Min", ic=icon(I["bell"], 20))}</div>'), K)
    + tabbar("Groups"))

def tabrow(draw, bg, name, sub, right, rc="#000000"):
    return (f'<div style="height:66px;display:flex;align-items:center;gap:12px">{tile(draw, bg, 50, 16)}<div style="flex:1;display:flex;flex-direction:column;gap:2px">'
            f'<span style="font-size:16px;font-weight:600">{name}</span><span style="font-size:13px;color:{GREY}">{sub}</span></div>'
            f'<span style="font-size:15px;font-weight:600;color:{rc}">{right}</span></div>')
S["K09-Tabs"] = ("9 · All tabs", page(
    f'<div style="padding:20px 20px 0"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0;font-size:32px;font-weight:800;letter-spacing:-.02em">Tabs</h1>'
    f'<button style="height:38px;border-radius:19px;border:0;background:{K};color:#FFFFFF;font-size:15px;font-weight:700;padding:0 16px;display:flex;align-items:center;gap:6px">{icon(I["plus"], 18)}New tab</button></div>'
    f'<div style="margin-top:16px;height:44px;border-radius:22px;background:{SOFT};display:flex;align-items:center;gap:8px;padding:0 16px;color:{GREY};font-size:15px">{icon(I["search"], 18, GREY)}Search tabs and people</div>'
    f'<h2 style="margin:22px 0 2px;font-size:17px;font-weight:700">Still collecting</h2>'
    + tabrow(bowl(36), SOFT, "Zi char, Friday", "Marcus still owes", "$24.35")
    + tabrow(shuttle(36), "#FFF0C2", "Wednesday badminton", "Jun and Hui Min owe", "$18.00")
    + f'<h2 style="margin:20px 0 2px;font-size:17px;font-weight:700">Settled</h2>'
    + tabrow(cup(36), "#F3E3D3", "Kopi run", "All paid back, 3 Dec", "$14.80", GREY)
    + tabrow(bag(36), "#FFE3DD", "Groceries, house", "All paid back, 2 Dec", "$86.40", GREY)
    + tabrow(car(36), "#E1F3E7", "Taxi home", "All paid back, 29 Nov", "$31.20", GREY)
    + tabrow(case(36), "#E3E8FF", "Bali trip", "All paid back, 12 Nov", "$1,240.00", GREY)
    + '</div>' + tabbar("Tabs")))

def setrow(title, sub, right=""):
    return (f'<div style="height:60px;display:flex;align-items:center;gap:12px;border-bottom:1px solid {LINE}"><div style="flex:1;display:flex;flex-direction:column;gap:2px">'
            f'<span style="font-size:16px;font-weight:600">{title}</span><span style="font-size:13px;color:{GREY}">{sub}</span></div>{right}{icon(I["chev"], 18, GREY)}</div>')
S["K10-You"] = ("10 · You and settings", page(
    f'<div style="padding:24px 20px 0"><div style="display:flex;align-items:center;gap:14px">{avatar("You", 64, 20)}'
    f'<div style="display:flex;flex-direction:column;gap:2px"><span style="font-size:24px;font-weight:800">Kei</span><span style="font-size:15px;color:{GREY}">PayNow +65 8123 4567</span></div></div>'
    f'<div style="margin-top:22px;background:{K};border-radius:24px;padding:20px;color:#FFFFFF;position:relative;overflow:hidden">'
    f'{shuttle(96, "#FFFFFF", "rgba(255,255,255,.2)", KA, "style=\"position:absolute;right:-6px;top:10px\"")}'
    f'<span style="font-size:22px;font-weight:800">Kosong Pro</span>'
    f'<p style="margin:6px 0 14px;width:210px;font-size:15px;line-height:1.4;color:{KM}">Weekly groups, reminders on a schedule, history and export.</p>'
    f'<button style="height:40px;border-radius:20px;border:0;background:{KA};color:#000000;font-size:15px;font-weight:700;padding:0 18px">See Pro</button></div>'
    f'<div style="margin-top:12px;display:flex;flex-direction:column">'
    + setrow("Payment alerts", "On, reading PayNow alerts on this phone", f'<span style="width:10px;height:10px;border-radius:50%;background:{GREEN}"></span>')
    + setrow("Reminder style", "Gentle, with a bit of Singlish")
    + setrow("PayNow details", "Mobile number, shown to friends")
    + setrow("Privacy and your data", "Download or delete everything")
    + setrow("Help", "How matching works, contact us")
    + '</div></div>' + tabbar("You")))

random.seed(7)
N, cell = 25, 6
mods = ""
def finder(x, y):
    return (f'<rect x="{x*cell}" y="{y*cell}" width="{7*cell}" height="{7*cell}" fill="#000000"></rect><rect x="{(x+1)*cell}" y="{(y+1)*cell}" width="{5*cell}" height="{5*cell}" fill="#FFFFFF"></rect>'
            f'<rect x="{(x+2)*cell}" y="{(y+2)*cell}" width="{3*cell}" height="{3*cell}" fill="#000000"></rect>')
for yy in range(N):
    for xx in range(N):
        inf = (xx < 8 and yy < 8) or (xx > N - 9 and yy < 8) or (xx < 8 and yy > N - 9) or (9 <= xx <= 15 and 9 <= yy <= 15)
        if not inf and random.random() < 0.5:
            mods += f'<rect x="{xx*cell}" y="{yy*cell}" width="{cell}" height="{cell}"></rect>'
qr = (f'<svg width="150" height="150" viewBox="0 0 {N*cell} {N*cell}" role="img" aria-label="PayNow QR code (sample)"><g fill="#000000">{mods}</g>'
      f'{finder(0,0)}{finder(N-7,0)}{finder(0,N-7)}<rect x="{9*cell}" y="{9*cell}" width="{7*cell}" height="{7*cell}" rx="8" fill="{K}"></rect>'
      f'<g transform="translate({9*cell+5},{9*cell+5}) scale(.5)">{bowl(64, "#FFFFFF", KA, "rgba(255,255,255,.3)")}</g></svg>')
S["K11-FriendLink"] = ("11 · Friend's link (web, no app)", page(
    f'<div style="padding:18px 24px 0;color:#FFFFFF;display:flex;flex-direction:column;align-items:center;text-align:center">'
    f'<span style="align-self:flex-start;font-size:16px;font-weight:800;display:flex;align-items:center;gap:6px">{bowl(22, "#FFFFFF", KA, "rgba(255,255,255,.28)")}Kosong</span>'
    f'<div style="margin-top:2px">{bowl(84, "#FFFFFF", KA, "rgba(255,255,255,.28)")}</div>'
    f'<span style="font-size:15px;color:{KM}">Kei paid for zi char on Friday</span>'
    f'<span style="margin-top:12px;font-size:17px;font-weight:600">Marcus, your share is</span>'
    f'<span style="font-size:54px;line-height:1.05;font-weight:800;letter-spacing:-.03em">$24.35</span>'
    f'<a href="#" style="margin-top:6px;font-size:14px;color:{KA}">Not Marcus? Pick your name</a></div>'
    + sheet(318,
        f'<div style="align-self:center;padding:12px;border-radius:20px;border:1.5px solid {LINE};display:flex;flex-direction:column;align-items:center;gap:8px">{qr}'
        f'<span style="font-size:13px;color:{GREY}">PayNow to Kei, $24.35 fixed</span></div>'
        f'<p style="margin:10px 0 0;text-align:center;font-size:14px;color:{GREY}">Scan from another phone, or save it and open in your bank app.</p>'
        f'<div style="margin-top:12px;display:grid;grid-template-columns:1fr 1fr;gap:10px">'
        f'<button style="height:44px;border-radius:22px;border:1.5px solid #D9D0C8;background:#FFFFFF;font-size:15px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:6px">{icon(I["download"], 18)}Save QR</button>'
        f'<button style="height:44px;border-radius:22px;border:1.5px solid #D9D0C8;background:#FFFFFF;font-size:15px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:6px">{icon(I["copy"], 18)}Copy number</button></div>'
        f'<div style="margin-top:10px">{btn("I&#39;ve paid")}</div>'
        f'<div style="margin-top:6px;height:40px;display:flex;align-items:center;justify-content:space-between;font-size:15px"><span>What you had</span>'
        f'<span style="display:flex;align-items:center;gap:4px;color:{GREY};font-size:14px">5 shared dishes, coconut{icon(I["chev"], 16, GREY)}</span></div>')
    + browserbar(), K))

S["K12-Paid"] = ("12 · After paying (web)", page(
    f'<div style="padding:60px 28px 0;color:#FFFFFF;display:flex;flex-direction:column;align-items:center;text-align:center">'
    f'<div style="position:relative">{bowl(150, "#FFFFFF", KA, "rgba(255,255,255,.28)")}'
    f'<span style="position:absolute;right:-4px;bottom:16px;width:52px;height:52px;border-radius:50%;background:{KA};border:4px solid {K};display:flex;align-items:center;justify-content:center">{icon(I["tick"], 26, "#000000", "3")}</span></div>'
    f'<h1 style="margin:14px 0 0;font-size:34px;font-weight:800;letter-spacing:-.02em">Thanks, Marcus</h1>'
    f'<p style="margin:8px 0 0;font-size:16px;line-height:1.4;color:{KM}">Kei sees you&#39;ve paid as soon as the bank alert comes in. No screenshot needed.</p></div>'
    + f'<div style="position:absolute;left:20px;right:20px;top:432px;background:#FFFFFF;border-radius:22px;padding:6px 18px">'
    + "".join(f'<div style="height:50px;display:flex;align-items:center;justify-content:space-between;font-size:15px;{"border-bottom:1px solid " + LINE if i < 2 else ""}">'
              f'<span style="color:{GREY}">{a}</span><span style="font-weight:{700 if i == 0 else 500}">{b}</span></div>'
              for i, (a, b) in enumerate([("Paid to Kei", "$24.35"), ("For", "Zi char, Friday"), ("Paid by", "PayNow, just now")]))
    + '</div>'
    + f'<div style="position:absolute;left:24px;right:24px;top:640px;color:#FFFFFF;display:flex;align-items:center;gap:14px">'
      f'<span style="flex:1;font-size:15px;line-height:1.35">Always the one paying first? Kosong chases people for you. Free.</span>'
      f'<button style="height:44px;border-radius:22px;border:0;background:{KA};color:#000000;font-size:15px;font-weight:700;padding:0 18px;white-space:nowrap">Get Kosong</button></div>'
    + browserbar(), K))

WRAP = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>%s</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700;800&amp;display=swap" rel="stylesheet">
<style>
body{margin:0}
a{color:%s}
button{font-family:inherit;cursor:pointer;color:inherit}
</style>
</helmet>
%s
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":390,"height":844}}'>
class Component extends DCLogic {
  renderVals() {
    return {};
  }
}
</script>
</body>
</html>
'''

for f, (title, html) in S.items():
    if html is None:
        continue
    doc = WRAP % (title, PRIM, html)
    open(f"{OUT}/{f}.dc.html", "w").write(doc)
    open(f"{PREV}/{f}.html", "w").write("<!doctype html><html><head><meta charset='utf-8'>"
        "<link href='https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700;800&display=swap' rel='stylesheet'>"
        f"<style>body{{margin:0}}a{{color:{PRIM}}}button{{font-family:inherit;cursor:pointer;color:inherit}}</style></head><body>{html}</body></html>")
print(" ".join(S))
