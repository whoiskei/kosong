import json, re, os, sys

OUT = "out/project"
PREV = "out/preview"
os.makedirs(OUT, exist_ok=True)
os.makedirs(PREV, exist_ok=True)

THEMES = [
    dict(file="StyleH1-Jade", title="H1 · Jade", bg="#0B7F5C", ink="#FFFFFF", muted="#D3EEE2",
         pill="rgba(255,255,255,.16)", track="rgba(255,255,255,.3)", accent="#FFC94D", rice="rgba(255,255,255,.28)",
         primary="#0B7F5C", me="#FFC94D"),
    dict(file="StyleH2-RacingGreen", title="H2 · British racing green", bg="#0F3B2A", ink="#FFFFFF", muted="#C3D6CB",
         pill="rgba(255,255,255,.13)", track="rgba(255,255,255,.25)", accent="#D9B26F", rice="rgba(255,255,255,.24)",
         primary="#0F5A3F", me="#D9B26F"),
    dict(file="StyleH3-Aubergine", title="H3 · Aubergine", bg="#4A1D45", ink="#FFFFFF", muted="#E8D2E3",
         pill="rgba(255,255,255,.14)", track="rgba(255,255,255,.26)", accent="#FF9EB6", rice="rgba(255,255,255,.26)",
         primary="#7A2F71", me="#FF9EB6"),
    dict(file="StyleH4-Kopi", title="H4 · Kopi", bg="#4B2E1E", ink="#FFFFFF", muted="#EAD8CA",
         pill="rgba(255,255,255,.14)", track="rgba(255,255,255,.26)", accent="#F3B565", rice="rgba(255,255,255,.26)",
         primary="#7A4A2E", me="#F3B565"),
    dict(file="StyleH5-Tangerine", title="H5 · Tangerine", bg="#FF7A30", ink="#000000", muted="#3D1A06",
         pill="rgba(255,255,255,.34)", track="rgba(0,0,0,.16)", accent="#FFE7A3", rice="rgba(255,255,255,.6)",
         primary="#B8430A", me="#FFE7A3"),
]

TEMPLATE = r'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>%%TITLE%%</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700;800&amp;display=swap" rel="stylesheet">
<style>
body{margin:0}
a{color:%%PRIMARY%%}
button{font-family:inherit;cursor:pointer}
</style>
</helmet>
<div style="position:relative;width:390px;height:844px;background:%%BG%%;color:#000000;font-family:'Onest',system-ui,sans-serif;overflow:hidden">

  <div style="padding:12px 20px 0;color:%%INK%%;display:flex;flex-direction:column">
    <div style="height:44px;display:flex;align-items:center;gap:10px">
      <div style="width:36px;height:36px;border-radius:50%;background:%%ME%%;color:#000000;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700">Me</div>
      <div style="flex:1;height:38px;border-radius:19px;background:%%PILL%%;display:flex;align-items:center;gap:8px;padding:0 14px;font-size:15px;color:%%MUTED%%">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-4-4"></path></svg>Search tabs
      </div>
      <button aria-label="Notifications" style="width:38px;height:38px;border-radius:50%;border:0;background:%%PILL%%;color:%%INK%%;display:flex;align-items:center;justify-content:center">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></svg>
      </button>
    </div>

    <div style="position:relative;margin-top:18px;height:170px">
      <svg width="150" height="150" viewBox="0 0 64 64" fill="none" stroke="%%INK%%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Bowl of rice with chopsticks" style="position:absolute;right:-12px;top:-8px">
        <path d="M24 17c-2-2.5 2-4.5 0-7M32 15c-2-2.5 2-4.5 0-7M40 17c-2-2.5 2-4.5 0-7" opacity=".7"></path>
        <path d="M12 33c1-7 9-11 20-11s19 4 20 11z" fill="%%RICE%%"></path>
        <path d="M23 27.5l1.2-.6M30 25.5l1.3.2M38 27l1 .7M27 30l1.2.3M35 30.5l1.1-.5" stroke-width="1.6"></path>
        <path d="M34 31L57 12M37 32L60 16"></path>
        <path d="M8 33h48c0 12-10.7 21-24 21S8 45 8 33z" fill="%%ACCENT%%"></path>
        <path d="M14 40c4 4 10 6.5 18 6.5" stroke="%%BG%%" opacity=".35"></path>
        <path d="M25 54l-1.5 4h17L39 54" fill="%%ACCENT%%"></path>
      </svg>
      <button style="position:absolute;left:0;top:0;height:34px;border-radius:17px;border:0;background:%%PILL%%;color:%%INK%%;font-size:15px;font-weight:600;display:flex;align-items:center;gap:6px;padding:0 14px">
        Zi char, Friday
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg>
      </button>
      <span style="position:absolute;left:0;top:50px;font-size:60px;line-height:1;font-weight:800;letter-spacing:-.04em">$24.35</span>
      <span style="position:absolute;left:0;top:118px;font-size:16px;color:%%MUTED%%">left to collect from Marcus</span>
      <div style="position:absolute;left:0;right:0;top:158px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px">
        <div style="height:5px;border-radius:3px;background:%%INK%%"></div>
        <div style="height:5px;border-radius:3px;background:%%INK%%"></div>
        <div style="height:5px;border-radius:3px;background:%%INK%%"></div>
        <div style="height:5px;border-radius:3px;background:%%TRACK%%"></div>
      </div>
    </div>

    <div style="margin-top:22px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">
      <sc-for list="{{actions}}" as="a" hint-placeholder-count="4">
        <button style="border:0;background:transparent;color:%%INK%%;display:flex;flex-direction:column;align-items:center;gap:7px;padding:0;font-size:13px;font-weight:500">
          <span style="width:52px;height:52px;border-radius:50%;background:%%PILL%%;display:flex;align-items:center;justify-content:center">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{{a.icon}}"></path></svg>
          </span>
          {{a.label}}
        </button>
      </sc-for>
    </div>
  </div>

  <div style="position:absolute;left:0;right:0;top:366px;bottom:0;background:#FFFFFF;border-radius:26px 26px 0 0;padding:20px 20px 0;display:flex;flex-direction:column">
    <div style="display:flex;justify-content:space-between;align-items:baseline">
      <h2 style="margin:0;font-size:20px;font-weight:700">Activity</h2>
      <a href="#" style="font-size:15px;font-weight:600;text-decoration:none">See all</a>
    </div>
    <div style="margin-top:4px;display:flex;flex-direction:column">
      <sc-for list="{{rows}}" as="r" hint-placeholder-count="3">
        <div style="height:60px;display:flex;align-items:center;gap:12px">
          <div style="width:42px;height:42px;border-radius:50%;background:{{r.bg}};display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:700">{{r.ini}}</div>
          <div style="flex:1;display:flex;flex-direction:column;gap:1px">
            <span style="font-size:16px;font-weight:600">{{r.name}}</span>
            <span style="font-size:14px;color:#5F6472">{{r.sub}}</span>
          </div>
          <span style="font-size:16px;font-weight:700;color:{{r.color}}">{{r.amount}}</span>
        </div>
      </sc-for>
    </div>

    <h2 style="margin:16px 0 0;font-size:20px;font-weight:700">Your other tabs</h2>
    <div style="margin-top:12px;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px">
      <div style="display:flex;flex-direction:column;align-items:center;gap:6px">
        <div style="width:60px;height:60px;border-radius:20px;background:#FFF0C2;display:flex;align-items:center;justify-content:center">
          <svg width="40" height="40" viewBox="0 0 64 64" fill="none" stroke="#000000" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Shuttlecock">
            <path d="M23 45L13 14c12-5 26-5 38 0L41 45z" fill="#FFFFFF"></path>
            <path d="M32 45V10M17 27c10-3 20-3 30 0"></path>
            <path d="M23 45h18v3a9 9 0 0 1-18 0z" fill="#F2B950"></path>
          </svg>
        </div>
        <span style="font-size:12px;font-weight:500;white-space:nowrap">Badminton</span>
      </div>
      <div style="display:flex;flex-direction:column;align-items:center;gap:6px">
        <div style="width:60px;height:60px;border-radius:20px;background:#E1F3E7;display:flex;align-items:center;justify-content:center">
          <svg width="40" height="40" viewBox="0 0 64 64" fill="none" stroke="#000000" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Car">
            <path d="M8 43v-8c0-2 1.5-3.5 3.5-3.5L18 22c1-1.5 2.5-2.5 4.5-2.5h19c2 0 3.5 1 4.5 2.5l6.5 9.5c2 0 3.5 1.5 3.5 3.5v8z" fill="#6CC495"></path>
            <path d="M21 31.5l4.5-6.5h13l4.5 6.5z" fill="#FFFFFF"></path>
            <circle cx="20" cy="44" r="5.5" fill="#FFFFFF"></circle>
            <circle cx="44" cy="44" r="5.5" fill="#FFFFFF"></circle>
          </svg>
        </div>
        <span style="font-size:12px;font-weight:500;white-space:nowrap">Taxi</span>
      </div>
      <div style="display:flex;flex-direction:column;align-items:center;gap:6px">
        <div style="width:60px;height:60px;border-radius:20px;background:#FFE3DD;display:flex;align-items:center;justify-content:center">
          <svg width="40" height="40" viewBox="0 0 64 64" fill="none" stroke="#000000" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Grocery bag">
            <path d="M37 27l10-18" stroke-width="3.4"></path>
            <path d="M47 9c4 0 6 3 4.5 6.5L44 14z" fill="#6CC495"></path>
            <path d="M25 27v-4a7 7 0 0 1 14 0v4"></path>
            <path d="M15 27h34l-3.5 27h-27z" fill="#F7A47F"></path>
          </svg>
        </div>
        <span style="font-size:12px;font-weight:500;white-space:nowrap">Groceries</span>
      </div>
      <div style="display:flex;flex-direction:column;align-items:center;gap:6px">
        <div style="width:60px;height:60px;border-radius:20px;background:#E3E8FF;display:flex;align-items:center;justify-content:center">
          <svg width="40" height="40" viewBox="0 0 64 64" fill="none" stroke="#000000" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Suitcase">
            <path d="M26 21v-6h12v6"></path>
            <rect x="14" y="21" width="36" height="31" rx="6" fill="#8FA7FF"></rect>
            <path d="M24 21v31M40 21v31M20 52v4M44 52v4"></path>
          </svg>
        </div>
        <span style="font-size:12px;font-weight:500;white-space:nowrap">Bali trip</span>
      </div>
      <div style="display:flex;flex-direction:column;align-items:center;gap:6px">
        <div style="width:60px;height:60px;border-radius:20px;border:2px dashed #C9CCD4;box-sizing:border-box;display:flex;align-items:center;justify-content:center;color:#5F6472">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>
        </div>
        <span style="font-size:12px;font-weight:500;white-space:nowrap;color:#5F6472">New tab</span>
      </div>
    </div>
  </div>

  <div style="position:absolute;left:0;right:0;bottom:0;height:84px;background:#FFFFFF;border-top:1px solid #E7E9EF;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));align-items:start;padding-top:8px;box-sizing:border-box">
    <sc-for list="{{tabs}}" as="t" hint-placeholder-count="5">
      <button aria-label="{{t.label}}" style="border:0;background:transparent;display:flex;flex-direction:column;align-items:center;gap:4px;padding:0;color:{{t.color}};font-size:11px;font-weight:600">
        <span style="width:{{t.size}};height:{{t.size}};border-radius:50%;background:{{t.bg}};color:{{t.iconColor}};display:flex;align-items:center;justify-content:center;margin-top:{{t.lift}}">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{{t.icon}}"></path></svg>
        </span>
        {{t.text}}
      </button>
    </sc-for>
  </div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":390,"height":844}}'>
class Component extends DCLogic {
  renderVals() {
    return %%VALS%%;
  }
}
</script>
</body>
</html>
'''

def vals(t):
    grey = "#5F6472"
    def tab(label, text, icon, active=False, scan=False):
        if scan:
            return dict(label=label, text=text, icon=icon, color=grey, bg=t["bg"], iconColor=t["ink"], size="52px", lift="-6px")
        c = t["primary"] if active else grey
        return dict(label=label, text=text, icon=icon, color=c, bg="transparent", iconColor=c, size="28px", lift="0")
    return dict(
        actions=[
            dict(label="Remind", icon="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"),
            dict(label="Mark paid", icon="M5 12l5 5 9-10"),
            dict(label="Share link", icon="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"),
            dict(label="Edit split", icon="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"),
        ],
        rows=[
            dict(ini="MC", name="Marcus", sub="Owes you, reminded Saturday", amount="$24.35", bg="#FFE1DC", color="#000000"),
            dict(ini="PR", name="Priya", sub="Paid you Tuesday, 9:30pm", amount="+$22.75", bg="#FFF0C2", color="#13803D"),
            dict(ini="AI", name="Aisyah", sub="Paid you Friday, 8:57pm", amount="+$22.73", bg="#D7F2DF", color="#13803D"),
        ],
        tabs=[
            tab("Home", "Home", "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z", active=True),
            tab("Tabs", "Tabs", "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"),
            tab("Scan a receipt", "", "M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16", scan=True),
            tab("Groups", "Groups", "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 12 0v1M16 3.5a4 4 0 0 1 0 7.5M22 21v-1a6 6 0 0 0-4-5.6"),
            tab("You", "You", "M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM3 22a9 9 0 0 1 18 0"),
        ],
    )

def fill(t):
    s = TEMPLATE
    for k in ["title", "bg", "ink", "muted", "pill", "track", "accent", "rice", "primary", "me"]:
        s = s.replace("%%" + k.upper() + "%%", t[k])
    return s

def preview(html, v):
    body = re.search(r"<x-dc>(.*)</x-dc>", html, re.S).group(1)
    head = re.search(r"<helmet>(.*)</helmet>", body, re.S).group(1)
    body = re.sub(r"<helmet>.*</helmet>", "", body, flags=re.S)
    def expand(m):
        name, alias, inner = m.group(1), m.group(2), m.group(3)
        out = []
        for item in v[name]:
            out.append(re.sub(r"\{\{" + alias + r"\.(\w+)\}\}", lambda mm: str(item[mm.group(1)]), inner))
        return "".join(out)
    body = re.sub(r'<sc-for list="\{\{(\w+)\}\}" as="(\w+)"[^>]*>(.*?)</sc-for>', expand, body, flags=re.S)
    assert "{{" not in body, re.findall(r"\{\{[^}]*\}\}", body)
    return "<!doctype html><html><head><meta charset='utf-8'>" + head + "</head><body>" + body + "</body></html>"

for t in THEMES:
    v = vals(t)
    html = fill(t).replace("%%VALS%%", json.dumps(v, indent=2).replace("\n", "\n    "))
    assert "%%" not in html
    open(f"{OUT}/{t['file']}.dc.html", "w").write(html)
    open(f"{PREV}/{t['file']}.html", "w").write(preview(html, v))
print("ok")
