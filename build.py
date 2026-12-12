"""Turn the claude.ai artifact page into the web-hosted page.
Usage: python3 build.py src/artifact.html site/index.html
Every patch must match exactly once, so a changed artifact fails loudly instead of half-patching."""
import sys

src, out = sys.argv[1], sys.argv[2]
s = open(src, encoding="utf-8").read()

HEAD = '''<title>Kettlebell</title>
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Kettlebell">
<meta name="theme-color" content="#0c0a0a">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<script src="/config.js"></script>
<script src="/vendor/supabase.js"></script>
<script src="/shim.js"></script>'''

LIBROW_OLD = 'const libRow=x=>`<div class="lwrap ${S.hold==="l"+x[0]?"held":""}" data-hold="l${esc(x[0])}">${exRow(x,"einfo")}${S.hold==="l"+x[0]?`<div class="tray">${[["einfo","Form"],["eedit","Edit"],["lquick","Train it now"],["ldel","Delete"]].map(([a,l],j)=>`<button class="tp" style="--j:${j}" data-a="${a}" data-id="${esc(x[0])}">${l}</button>`).join("")}<button class="tp g" style="--j:4" data-a="hclose">✕</button></div>`:""}<div style="padding:0 4px">${musLine(x[1])}</div>${vids(x[1])}</div>`;'
LIBROW_NEW = ('const libRow=([id,e])=>{const prov=/^Not identified/.test(e.how||""),cu=lines(e.cues),mi=lines(e.mistakes);'
 'return `<div class="lwrap xc" data-xc="${esc(id)}"><button class="xh" data-a="lx" data-id="${esc(id)}" aria-expanded="false">${bell(e.load,e.equip)}'
 '<span class="t"><strong>${esc(e.name)}</strong>${e.review?` <span class="flag">to confirm</span>`:""}'
 '<span class="xm">${esc(loadTxt(e.load,e.n,e.equip))} · ${esc(amtTxt(e.amount,e.unit,e.perSide,e.sets))}</span>'
 '<span class="xmi">${(e.m1||[]).slice(0,4).map(m=>micon(m,20)).join("")}<span>${esc((e.m1||[]).map(cap).join(", ")||(e.tags||[]).join(", "))}</span></span></span>'
 '<span class="xch" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></span></button>'
 '<div class="xb"><div class="xbi">${musLine(e)}${vids(e)}<div class="xn"><h4>How it\'s done</h4><p>${esc(e.how||"No description yet.")}</p>'
 '${cu.length?`<h4>Form cues</h4><ul>${cu.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}'
 '${mi.length?`<h4>Common mistakes</h4><ul>${mi.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}'
 '${prov||e.review?`<div class="prov">${prov?"Move not confirmed yet, so muscles and form notes are provisional. ":""}${esc(e.review||"")}</div>`:""}</div>'
 '<div class="xa"><button class="btn p sm" data-a="lquick" data-id="${esc(id)}">Train it now</button><button class="btn sm" data-a="einfo" data-id="${esc(id)}">Details</button><button class="btn sm" data-a="eedit" data-id="${esc(id)}">Edit</button><button class="btn d sm" data-a="ldel" data-id="${esc(id)}">Delete</button></div></div></div></div>`};')

PATCHES = [
    ("<title>Kettlebell routines</title>", HEAD),
    ('<span class="mute">Connect Spotify in claude.ai Settings, Connectors to see what\'s playing</span>',
     '<button class="lnk" data-a="spconnect">Connect Spotify</button>'),
    ('<span class="mute">Reconnect Spotify in claude.ai Settings, Connectors</span>',
     '<button class="lnk" data-a="spconnect">Reconnect Spotify</button>'),
    ('<button class="lnk" data-a="npask">Show what\'s playing</button>',
     '<button class="lnk" data-a="spconnect">Connect Spotify</button>'),
    ("const npHTML=()=>{const n=S.np;",
     'const npHTML=()=>window.KBSP?.connected()?window.KBSP.mini():window.KBSP?window.KBSP.hd():npInner();const npInner=()=>{const n=S.np;'),
    ('<a class="btn p sm" href="${esc(pl.url)}" target="_blank" rel="noopener">Open ↗</a>',
     '<button class="btn p sm" data-a="spplay" data-u="${esc(pl.url)}">▶ Play</button>'),
    ('<div id="npl" class="npl">${npHTML()}</div></div><button class="btn g sm" data-a="spl" aria-label="Change playlist">Change</button><button class="btn p sm" data-a="spplay" data-u="${esc(pl.url)}">▶ Play</button></div>',
     '</div><button class="btn g sm" data-a="spl" aria-label="Change playlist">Change</button><button class="btn p sm" data-a="spplay" data-u="${esc(pl.url)}">▶ Play</button><div id="npl" class="npl">${npHTML()}</div></div>'),
    # carousel wobble: card scale/opacity transitions lagged behind the scroll, and scaled cards nudged a vertical scroll
    ('.car>.sug{transition:transform .2s linear,opacity .2s linear;will-change:transform}',
     '.car>.sug,.car>.sug.tap,.car>.sug.tap:active,.car>.card.tap:active{transition:none!important;transform:none!important;opacity:1!important}.car{overflow-y:hidden;overscroll-behavior-y:none;touch-action:pan-x pan-y;align-items:stretch}'),
    # no scale/fade on the cards while swiping: with frosted-glass cards iOS redraws them every frame, which reads as a wobble
    ('const depth=()=>{if(RM)return;', 'const depth=()=>{return;'),
    ('c.onscroll=()=>{edge();depth();',
     'let rq=0;c.onscroll=()=>{if(rq)return;rq=requestAnimationFrame(()=>{rq=0;edge();depth()});'),
    # Library: one self-contained card per exercise that expands in place (toggle + animation live in shim.js)
    (LIBROW_OLD, LIBROW_NEW),
]
REPLACE_ALL = [
    ("Open this page signed in to claude.ai.", "Check your connection and reload."),
    ("or open this page signed in to claude.ai.", "and reload."),
]

for old, new in PATCHES:
    n = s.count(old)
    if n != 1:
        sys.exit(f"patch matched {n} times: {old[:70]!r}")
    s = s.replace(old, new)
for old, new in REPLACE_ALL:
    s = s.replace(old, new)
open(out, "w", encoding="utf-8").write(s)
print("ok", len(s))
