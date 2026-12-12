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
