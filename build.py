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
LIBROW_NEW = ('const libRow=([id,e])=>{const prov=/^Not identified/.test(e.how||""),cu=lines(e.cues),mi=lines(e.mistakes),kc=kbCol(e.load,e.equip)||"#8f8787",lt=(lastLine(id,e.equip)||"").replace(/^Last time /,""),pl=+e.n>1?" ×"+e.n:"";'
 'return `<div class="lwrap xc" data-xc="${esc(id)}" style="--kc:${kc}">'
 '<div class="xh" role="button" tabindex="0" data-a="lx" aria-expanded="false"><span class="xt">${bell(e.load,e.equip)}</span>'
 '<span class="t"><strong>${esc(e.name)}</strong>${e.review?`<span class="flag">to confirm</span>`:""}'
 '<span class="xm">${esc(amtTxt(e.amount,e.unit,e.perSide,e.sets))} · ${esc(loadTxt(e.load,e.n,e.equip))}</span></span>'
 '<button class="xp" data-a="lx" aria-label="Open"><svg class="i1" viewBox="0 0 24 24" width="14" height="14"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg><svg class="i2" viewBox="0 0 24 24" width="12" height="12"><rect x="5" y="5" width="14" height="14" rx="3" fill="currentColor"/></svg></button></div>'
 '<div class="xb"><div class="xbi">'
 '<div class="xs"><span class="xv"><span class="dot">${e.load?esc(e.load):"BW"}</span><small>${e.load?"kg"+pl:"bodyweight"}</small></span><span class="xv"><span class="dot">${esc(e.amount||"–")}</span><small>${esc(unitL(e.unit))}${e.perSide?" each side":""}</small></span></div>'
 '<div class="xin"><span>Last time</span><b class="dot">${lt?esc(lt):"—"}</b></div>'
 '${musLine(e)}${vids(e)}<div class="xn"><h4>How it\'s done</h4><p>${esc(e.how||"No description yet.")}</p>'
 '${cu.length?`<h4>Form cues</h4><ul>${cu.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}'
 '${mi.length?`<h4>Common mistakes</h4><ul>${mi.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}'
 '${prov||e.review?`<div class="prov">${prov?"Move not confirmed yet, so muscles and form notes are provisional. ":""}${esc(e.review||"")}</div>`:""}</div>'
 '<div class="xa">${window.KB3D?.has(id)?`<button class="btn p sm" data-a="v3d" data-id="${esc(id)}">Watch in 3D</button>`:""}<button class="btn p sm" data-a="lquick" data-id="${esc(id)}">Train it now</button><button class="btn sm" data-a="einfo" data-id="${esc(id)}">Details</button><button class="btn sm" data-a="eedit" data-id="${esc(id)}">Edit</button><button class="btn d sm" data-a="ldel" data-id="${esc(id)}">Delete</button></div></div></div></div>`};')

VMUS_OLD = 'const vMus=()=>{const sc=musWeek(),rows=Object.entries(sc).filter(r=>r[1]>0).sort((a,b)=>b[1]-a[1]),mx=rows[0]?.[1]||1,miss=ALLM.filter(m=>!(sc[m]>0));\n  return `<div class="card"><h3>Muscles worked <em>this week</em></h3><p class="sm mute" style="margin:4px 0 10px">Sets where it\'s a main muscle count 1, “also works” counts ½. Week starts Monday.</p>${bodyMap({},{heat:sc,ctx:"heat"})}${rows.length?rows.map(([m,v])=>`<div class="mb"><span class="mbn">${micon(m,24)}${esc(cap(m))}</span><span class="tr"><i style="width:${v/mx*100}%"></i></span><span class="v">${Math.round(v*10)/10}</span></div>`).join(""):`<p class="mute">No sets logged this week yet.</p>`}${rows.length&&miss.length?`<p class="sm mute" style="margin-top:10px">Not hit yet: ${esc(miss.join(", "))}</p>`:""}</div>`};\n'
VMUS_NEW = 'const vMus=()=>{const sc=musWeek(),rows=Object.entries(sc).filter(r=>r[1]>0).sort((a,b)=>b[1]-a[1]),mx=rows[0]?.[1]||1,miss=ALLM.filter(m=>!(sc[m]>0));const ls=sesList()[0]?.[1]?.start,t0=new Date().setHours(0,0,0,0),ds=ls?Math.max(0,Math.round((t0-new Date(ls).setHours(0,0,0,0))/86400000)):null;\n  return `<div class="card mhv"><h3>Muscles worked <em>this week</em></h3><div class="mhs"><div><b class="dot">${ds===null?"–":ds}</b><span>Days since your<br>last workout</span></div><div><b class="dot">${miss.length}</b><span>Fresh muscle<br>groups</span></div></div>${bodyMap({},{heat:sc,ctx:"heat"})}${rows.length?`<div class="mth">${rows.map(([m,v],k)=>`<button class="mtb" data-mt="${m}" style="--k:${k}">${micon(m,52)}<b>${Math.round(v/mx*100)}%</b><small>${esc(cap(m))}</small></button>`).join("")}</div>`:`<p class="mute" style="text-align:center">No sets logged this week yet.</p>`}<p class="sm mute" style="margin:12px 0 0;text-align:center">A set counts 1 for its main muscles and ½ for “also works”. Week starts Monday.</p></div>`};\n'

PATCHES = [
    (VMUS_OLD, VMUS_NEW),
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


# Body figure: traced from the BodyParts3D / Z-Anatomy 3D model (CC BY-SA). Regenerate with tools/body3d/.
import os as _os, re as _re
_body = open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "src", "body.js"), encoding="utf-8").read()
_i, _j = s.index("const BSIL="), s.index("const BM={")
_j = s.index("]]};", _j) + 4
s = s[:_i] + _body.split("\nconst MICO=")[0].rstrip() + s[_j:]
_m = s.index("const MICO=")
s = s[:_m] + "const MICO=" + _body.split("\nconst MICO=")[1].split("\n")[0] + s[s.index("};", _m) + 2:]
_dc = _re.search(r"//DC (.*)", _body).group(1)
_vb = _re.search(r"//VB (.*)", _body).group(1)
assert s.count('cx="100" cy="140" rx="22" ry="30"') == 2
s = s.replace('cx="100" cy="140" rx="22" ry="30"', _dc)
assert s.count('class="body" viewBox="20 0 160 400"') == 1
s = s.replace('class="body" viewBox="20 0 160 400"', 'class="body" viewBox="' + _vb + '"')
assert s.count("${BSIL}") == 2
s = s.replace("${BSIL}", "${BSIL[f]}")
_mir = '<path d="${dd}"/><path d="${dd}" transform="matrix(-1 0 0 1 200 0)"/>'
assert s.count(_mir) == 2
s = s.replace(_mir, '<path d="${dd}"/>')

# ---- Training, insights and polish extras (src/extras.js holds the new code) ----
NAV_INS = '<a href="#insights" data-v="insights" aria-label="Insights" title="Insights"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 17.5l5-5.5 4 3.5 7.5-8.5"/><path d="M15.5 7h4.5v4.5"/></svg></a>'
PATCHES += [
    ('const heavier=(id,load)=>{const hs=exHist(id).slice(0,4);if(hs.length<4)return null;if(!hs.every(x=>x.full&&x.unit==="reps"&&x.min>=12&&x.load>=num(load)))return null;const nx=KBW.find(w=>w>num(load));return nx?{to:nx,from:num(load)}:null};',
     'const heavier=(id,load)=>{const e=exFor(id);return prog(id,load,e.amount,e.unit)};'),
    ('${hv?`<div class="hvy">Ready to go heavier: you\'ve hit 12+ reps on every round 4 times. Try <b>${hv.to} kg</b>.</div>`:""}',
     '${hv?`<div class="hvy">${esc(hv.why)}. Try ${hv.to?`<b>${hv.to} kg</b>`:""}${hv.to&&hv.reps?" or ":""}${hv.reps?`<b>${hv.reps} ${esc(unitL(hv.unit))}</b>`:""}.</div>`:""}'),
    ('+(hv?`<button class="hvyb" data-a="useh" data-k="${a.cur}" data-w="${hv.to}">↑ Ready to go heavier · use ${hv.to} kg</button>`:"")',
     '+nudgeHTML(ci,a.cur)'),
    ('${(()=>{const hv=heavier(i.ex,i.load);return hv?`<button class="hvyb" data-a="useh" data-k="${k}" data-w="${hv.to}">↑ Ready to go heavier · use ${hv.to} kg</button>`:""})()}',
     '${nudgeHTML(i,k)}'),
    ('["train","routines","library","history"].includes(h)', '["train","routines","library","history","insights"].includes(h)'),
    ('{train:vTrain,routines:vRoutines,library:vLibrary,history:vHistory}[S.v]', '{train:vTrain,routines:vRoutines,library:vLibrary,history:vHistory,insights:vInsights}[S.v]'),
    ('{routines:"Routines",library:"Library",history:"History"}[S.v]', '{routines:"Routines",library:"Library",history:"History",insights:"Insights"}[S.v]'),
    ('const beep=n=>{const c=audio();', 'const beep=n=>{cue(n);const c=audio();'),
    # scale photos are read by api/scale (window.kbScale in shim.js); if that fails the weight is typed in
    ('const readScale=async b=>{try{', 'const readScale=async(b,f)=>{const dr=await window.kbReadDigits?.(f||b).catch(()=>null);if(dr&&dr.conf>=0.1&&wLike(dr.kg))return dr.kg;if(window.KB_CONFIG?.aiScale&&window.kbScale)return window.kbScale(b);try{'),
    ('const kg=await readScale(b);', 'const kg=await readScale(b,f);'),
    ('<button data-a="wst" data-w="${w}" data-d="0.1" aria-label="More">+</button></div></div></div></div>`};', '<button data-a="wst" data-w="${w}" data-d="0.1" aria-label="More">+</button></div>${beamUI(w,x)}</div></div></div>`};'),
    ('else toast("Couldn\'t read the number. Type it in.")', 'else{toast("Couldn\'t read the scale. Photo saved, type the weight in.");setTimeout(()=>document.querySelector(`[data-wk="${w}"]`)?.focus(),300)}'),
    ('</svg></a></nav>', '</svg></a>' + NAV_INS + '</nav>'),
    ('\n// ---------- data\nroute();', '\n' + open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "src", "extras.js"), encoding="utf-8").read() + '\n// ---------- data\nroute();'),
]

# ---- Lock in mode + editing finished sessions (src/lockin.js) ----
LOCKB = '<button class="btn sm lockb" data-a="lockin" aria-label="Lock in mode"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>Lock in</button>'
PATCHES += [
    ('<button class="btn sm fin ${state==="done"?"p":""}" data-a="finish">Finish</button>',
     '<span style="display:flex;gap:8px">' + LOCKB + '<button class="btn sm fin ${state==="done"?"p":""}" data-a="finish">Finish</button></span>'),
    ('s.k==="spl"?splForm(s):confirmForm(s)', 's.k==="spl"?splForm(s):s.k==="hedit"?heditForm(s):confirmForm(s)'),
    ('  after();\n};', '  after();lockDraw();\n};'),
    ('<button class="btn d sm" data-a="hdel" data-id="${esc(id)}">Delete session</button>',
     '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-a="hedit" data-id="${esc(id)}">Edit stats</button><button class="btn d sm" data-a="hdel" data-id="${esc(id)}">Delete session</button></div>'),
    ('// ---------- data\nroute();', open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "src", "lockin.js"), encoding="utf-8").read() + '\n' + open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "src", "weighin.js"), encoding="utf-8").read() + '\n// ---------- data\nroute();'),
]


# ---- Split session timer, treadmill photo (src/split.js, src/treadmill.js) ----
_src = lambda f: open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "src", f), encoding="utf-8").read()
_wb = s.index(':k==="warm"?`<h2 style="font-size:26px">Warm-up · treadmill</h2>')
_we = s.index(':`<h2 style="font-size:26px">Steam room</h2>', _wb)
s = s[:_wb] + ':k==="warm"?tmBody(a,sk)\n  ' + s[_we:]
PATCHES += [
    # the clock starts with the session; phases are stamped on every save
    ('const saveDraft=()=>{try{', 'const saveDraft=()=>{try{if(S.act&&window.phTick)window.phTick(S.act);'),
    ('${musicBar(a)}${!allDone&&ci&&preStep(a,dn)', '${segBar(a)}${musicBar(a)}${!allDone&&ci&&preStep(a,dn)'),
    ('acts.spause(null,null,true);toast("All rounds done. Tap Finish to save.")', 'a.curSince=null;a.restSince=null;toast("All rounds done. Warm-down: weigh out, then the steam room.")'),
    ('${state==="done"?"":`<button class="bigplay', '${state==="done"&&!a.run&&!a.acc?"":`<button class="bigplay'),
    ('{a.curSince=null;a.restSince=now}a.wasSet=false', '{a.curSince=null;a.restSince=phNow(a)==="wo"?now:null}a.wasSet=false'),
    ('active:a.acc||0,', 'active:a.acc||0,seg:segsOf(a),'),
    ('${Math.round((s.active||s.end-s.start)/60000)} min${s.effort', '${Math.round((s.active||s.end-s.start)/60000)} min${segTxt(s)}${s.effort'),
    ('${s.pre.warm?.done?` · treadmill ${Math.round(s.pre.warm.speed*s.pre.warm.min/60*100)/100} km @ ${s.pre.warm.incline}%`:""}', '${s.pre.warm?.done?` · treadmill ${tmTxt(s.pre.warm)}`:""}'),
    ('${s.notes?`<p class="hnote">', '${s.pre?.warm?.photo?`<div class="hw"><figure><img src="${esc(s.pre.warm.photo)}" alt="Treadmill console"><figcaption>Treadmill · ${esc(tmTxt(s.pre.warm))}</figcaption></figure></div>`:""}${s.notes?`<p class="hnote">'),
    ('// ---------- data\nroute();', _src("treadmill.js") + '\n' + _src("split.js") + '\n// ---------- data\nroute();'),
]
PATCHES += [
    ('<p class="mute">${a.items.reduce((t,i)=>t+Object.keys(i.done).length,0)} sets in ${fmtEl(clk(a))}</p><button class="btn p big" data-a="lfinish">Finish and save</button>',
     '<p class="mute">${a.items.reduce((t,i)=>t+Object.keys(i.done).length,0)} sets in ${fmtEl(segsOf(a).wo)}${postStep(a)?" · warm-down running":""}</p>${postStep(a)?`<button class="btn p big" data-a="lunlock">Warm-down: weigh out, steam</button><button class="btn" data-a="lfinish">Finish and save</button>`:`<button class="btn p big" data-a="lfinish">Finish and save</button>`}${addRoundBtn(a)}'),
]
PATCHES += [
    # round break: a full card (and lock-in view) between rounds until the next set starts
    ('if(nx<=a.items.indexOf(i)&&curRound(a)>cr)toast("Round "+cr+" done. Round "+curRound(a)+" next.")', 'if(curRound(a)>cr){a.rbrk={r:cr,at:now};roundCue()}'),
    ('sset:()=>{const a=S.act,now=Date.now();', 'sset:()=>{const a=S.act,now=Date.now();if(a)a.rbrk=null;'),
    ('sskip:()=>{const a=S.act,', 'sskip:()=>{if(S.act)S.act.rbrk=null;const a=S.act,'),
    ('scur:d=>{const a=S.act,', 'scur:d=>{if(S.act)S.act.rbrk=null;const a=S.act,'),
    (':!allDone&&ci?`<div class="card now', ':!allDone&&ci&&a.rbrk&&!a.curSince?roundBreak(a):!allDone&&ci?`<div class="card now'),
    (':allDone&&postStep(a)?stepCard(a,postStep(a),dn):allDone?`<div class="card now slide"><h2>All <em>done</em></h2>', ':allDone&&postStep(a)?addRoundBtn(a)+stepCard(a,postStep(a),dn):allDone?addRoundBtn(a)+`<div class="card now slide"><h2>All <em>done</em></h2>'),
    ('  if(!ci)return top;\n', '  if(!ci)return top;\n  if(a.rbrk&&!a.curSince&&a.run)return top+`<button class="lkz lktap rbz" data-a="ltap" aria-label="Start the next round">${rbBody(a,1)}</button>`;\n'),
]
REPLACE_ALL += [
    ('S.wprev={};S.act={acc:0,run:false,cur:0,', 'S.wprev={};S.tprev=null;S.tmRead=null;S.act={acc:0,run:true,since:Date.now(),curSince:null,ph:[{p:"wu",at:0}],cur:0,'),
    ('full-body mobility. Not counted in session time.', 'full-body mobility. Counts as warm-up.'),
    ('. Recovery, not counted in session time.', '. Part of your warm-down.'),
    ('"Before you start":"Cool-down"', '"Before you start":"Warm-down"'),
    ('Optional · not counted in session time', 'Optional · part of warm-down'),
]

# ---- Gym pass icon beside the greeting (src/pass.js) ----
PASSB = '<button class="passb" id="passb" data-a="pass" aria-label="Gym pass" title="Gym pass"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M8 8.5v7M11 8.5v7M13.5 8.5v7M16 8.5v7"/></svg></button>'
PATCHES += [
    ('<small id="today"></small></div></div>', '<small id="today"></small></div>' + PASSB + '</div>'),
    ('if(t)t.textContent=d.toLocaleDateString(', 'document.getElementById("passb").hidden=S.v!=="train";if(t)t.textContent=d.toLocaleDateString('),
    ('// ---------- data\nroute();', _src("pass.js") + '\n// ---------- data\nroute();'),
]

# ---- Combined History (src/hist.js): replaces the Strain tab, the History map and the Insights muscle balance card ----
PATCHES += [
    ('// ---------- data\nroute();', _src("hist.js") + '\n// ---------- data\nroute();'),
    ('history:vHistory,insights:vInsights}[S.v]', 'history:vHist,insights:vInsights}[S.v]'),
    ('const h=location.hash.slice(1);const nv=["train","routines","library","history","insights"]', 'let h=location.hash.slice(1);if(h==="strain")h="history";const nv=["train","routines","library","history","insights"]'),
]

# ---- Supplements + nutrition tab (src/fuel.js) ----
NAVF = '<a href="#nutrition" data-v="nutrition" aria-label="Supplements and nutrition" title="Nutrition"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2.8" y="8.2" width="18.4" height="7.6" rx="3.8" transform="rotate(-45 12 12)"/><path d="M9.3 9.3l5.4 5.4"/></svg></a>'
PATCHES += [
    ('// ---------- data\nroute();', _src("fuel.js") + '\n' + _src("fuelinfo.js") + '\n// ---------- data\nroute();'),
    (NAV_INS + '</nav>', NAV_INS + NAVF + '</nav>'),
    ('const nv=["train","routines","library","history","insights"]', 'const nv=["train","routines","library","history","insights","nutrition"]'),
    ('history:vHist,insights:vInsights}[S.v]', 'history:vHist,insights:vInsights,nutrition:vFuel}[S.v]'),
    ('history:"History",insights:"Insights"}[S.v]', 'history:"History",insights:"Insights",nutrition:"Nutrition"}[S.v]'),
    ('s.k==="hedit"?heditForm(s):', 's.k==="hedit"?heditForm(s):s.k==="fuitem"?fuItemForm(s):s.k==="fuday"?fuDayForm(s):s.k==="fupaste"?fuPasteForm(s):'),
    ('  after();lockDraw();\n};', '  after();lockDraw();fuBadge();\n};'),
]

# ---- Library tab: routines + exercises (src/library.js) ----
def _cut(a, b):  # the exact text from a up to (not including) b in the page
    i = s.index(a); return s[i:s.index(b, i)]
PATCHES += [
    ('// ---------- data\nroute();', _src("library.js") + '\n// ---------- data\nroute();'),
    (_cut('<a href="#routines" data-v="routines"', '<a href="#library"'), ''),
    ('if(h==="strain")h="history";const nv=["train","routines","library",', 'if(h==="strain")h="history";if(h==="routines")h="library";const nv=["train","library",'),
    ('if(nv!==S.v)S.anim="enter";', 'if(nv!==S.v){S.anim="enter";if(nv==="library"){S.lib="r";delete S.pills.lib}}'),
    ('routines:vRoutines,library:vLibrary,history:vHist,', 'library:vLib,history:vHist,'),
    ('{routines:"Routines",library:"Library",', '{library:"Library",'),
    ('s.k==="fupaste"?fuPasteForm(s):', 's.k==="fupaste"?fuPasteForm(s):s.k==="fuinfo"?fuInfoForm(s):s.k==="libadd"?libAddForm():'),
    ('pillMove(document.querySelector(".seg"),"seg");', 'pillMove(document.querySelector(".seg"),"seg");pillMove(document.querySelector(".lseg"),"lib");'),
    ('data-a="rback">← Routines</button>', 'data-a="rback">← Back</button>'),
    ('<strong>${k+1}. ${esc(e.name)}</strong> ${e.review', '<button class="exl" data-a="einfo" data-id="${esc(it.ex)}">${k+1}. ${esc(e.name)}</button> ${e.review'),
    ("${musLine(e)}${vids(e)}<div class=\"notes\"><h4>How it's done", "${usedHTML(id)}${musLine(e)}${vids(e)}<div class=\"notes\"><h4>How it's done"),
    (_cut('const vRoutines=()=>{', 'const vREdit='), ''),
    (_cut('const vLibrary=()=>{', 'const weekStart='), ''),
    ('<div class="xa">${window.KB3D?.has(id)', '${usedHTML(id)}<div class="xa">${window.KB3D?.has(id)'),
]

# ---- Standard moves: built-in catalogue + form guides (src/standard.js) ----
PATCHES += [
    ('// ---------- data\nroute();', _src("standard.js") + '\n// ---------- data\nroute();'),
    ('s.k==="libadd"?libAddForm():', 's.k==="libadd"?libAddForm():s.k==="std"?stdForm():'),
    ('data-a="efromlink">From a video link</button></div>`;', 'data-a="efromlink">From a video link</button><button class="btn big" data-a="stdopen">From the standard moves</button></div>`;'),
    ('if(t.id==="q"){S.q=t.value;const l=document.getElementById("ll");if(l)l.innerHTML=', 'if(t.id==="q"){S.q=t.value;const l=document.getElementById("ll");if(l)l.innerHTML=!S.sheet&&S.v==="library"&&!S.er?libList():'),
    # guides sit around the exercise's own cues, in the library card and in Details
    ('<p>${esc(e.how||"No description yet.")}</p>${cu.length', '<p>${esc(e.how||"No description yet.")}</p>${gSteps(id)}${cu.length'),
    ('</ul>`:""}${prov||e.review?', '</ul>`:""}${gMore(id)}${prov||e.review?'),
    ('<p style="margin:0">${esc(e.how||"No description yet.")}</p>\n', '<p style="margin:0">${esc(e.how||"No description yet.")}</p>${gSteps(id)}\n'),
    ('</ul>`:""}\n${prov||e.review?', '</ul>`:""}\n${gMore(id)}${prov||e.review?'),
]

# ---- Steady redraws (src/steady.js): typing a weight or swiping in Lock in no longer rebuilds the page underneath ----
PATCHES += [
    ('\nconst draw=()=>{\n', '\n' + _src("steady.js") + 'const draw=()=>{\n'),
    ('else app.innerHTML=({train:', 'else paint(app,({train:'),
    ('}[S.v]||vTrain)();', '}[S.v]||vTrain)());'),
    ('const s=S.sheet;sh.innerHTML=s?', 'const s=S.sheet;paint(sh,s?'),
    (':confirmForm(s)}</div></div>`:"";', ':confirmForm(s)}</div></div>`:"");'),
    # weigh-in: show the number as soon as it's read (the photo keeps uploading), and never move the page or steal the cursor
    ('saveDraft();await up;draw()};', 'saveDraft();redraw()};'),
    ('S.wbusy=w;x.at=Date.now();draw();\n  const up=(async()=>', 'S.wbusy=w;x.at=Date.now();redraw();\n  (async()=>'),
    ('type the weight in.");setTimeout(()=>document.querySelector(`[data-wk="${w}"]`)?.focus(),300)}', 'type the weight in.")}'),
    ('const readScale=async(b,f)', '// A misread is far from the last weigh-in; better to leave the box empty than fill in a wrong number.\nconst wLike=kg=>{const l=sesList().some(([,s])=>s.weigh?.pre?.kg||s.weigh?.post?.kg)?wLast():0;return !l||Math.abs(kg-l)<=12};\nconst readScale=async(b,f)'),
    ('.read=false;saveDraft();draw();return}if(t.dataset&&t.dataset.pf', '.read=false;saveDraft();redraw();return}if(t.dataset&&t.dataset.pf'),
    ('=Math.max(0,+t.value||0);saveDraft();draw()}});', '=Math.max(0,+t.value||0);saveDraft();redraw()}});'),
    ('+ +d.d)*10)/10);x.read=false;saveDraft();draw()}', '+ +d.d)*10)/10);x.read=false;saveDraft();redraw()}'),
    ('w[f]=Math.max(0,Math.round((+w[f]+ +d.d)*10)/10);saveDraft();draw()}', 'w[f]=Math.max(0,Math.round((+w[f]+ +d.d)*10)/10);saveDraft();redraw()}'),
    ('const ae=document.activeElement;if(ae&&ae.matches("input,textarea,select")&&ae.id)return;draw()}', 'if(typing())return;S.act&&S.anim!=="enter"?redraw():draw()}'),
    # Lock in: a swipe from the screen edge is the phone's Back, which used to drop you into another tab mid-session
    ('"train";if(nv!==S.v){', '"train";if(S.lock&&S.act&&S.v==="train"&&nv!=="train"&&!S.sheet){history.replaceState(null,"","#train");return}if(nv!==S.v){'),
]

# ---- Nothing lost (src/keep.js): typed edits survive a sync, ask before dropping them, undo a delete, sign-in + data cards ----
PATCHES += [
    ('// ---------- data\nroute();', _src("keep.js") + '\n// ---------- data\nroute();'),
    ('({train:vTrain,library:vLib,history:vHist,', '({train:vTrainK,library:vLib,history:vHistK,'),
    ('  after();lockDraw();fuBadge();\n};', '  keepEdits();after();lockDraw();fuBadge();\n};'),
    ('()=>del("sessions/"+d.id)', '()=>delU("sessions",d.id,"Session deleted")'),
    ('await del("routines/"+S.er.id);S.er=null', 'await delU("routines",S.er.id,"Routine deleted");S.er=null'),
    ('()=>del("exercises/"+id)', '()=>delU("exercises",id,"Exercise deleted")'),
    ('  rback:()=>{S.er=null;draw()},', '  rback:()=>{if(erDirty())return askDrop(()=>{S.er=null});S.er=null;draw()},'),
    ('  close:()=>{S.sheet=null;draw()},', '  close:()=>{shut()},'),
    ('if(ev.target.classList.contains("dim")){S.sheet=null;draw()}', 'if(ev.target.classList.contains("dim"))shut()'),
]

# ---- Bail out (src/bail.js): end the workout early from any exercise, warm-up step or round break ----
PATCHES += [
    ('// ---------- data\nroute();', _src("bail.js") + '\n// ---------- data\nroute();'),
    ('Tap Finish to save it to your history.</p></div>`:""}\n', 'Tap Finish to save it to your history.</p></div>`:""}${allDone?"":bailBtn()}\n'),
    ('data-a="lstep" data-p="wpre">Skip</button></div></div>`;', 'data-a="lstep" data-p="wpre">Skip</button></div></div><div class="lkb">${bailLk}</div>`;'),
    ('Skip ${k==="stretch"?"stretch":"warm-up"}</button></div>`}', 'Skip ${k==="stretch"?"stretch":"warm-up"}</button>${bailLk}</div>`}'),
    ('data-a="lskip">Skip</button>', 'data-a="lskip">Skip</button>${bailLk}'),
    ('${rbBody(a,1)}</button>`;', '${rbBody(a,1)}</button><div class="lkb">${bailLk}</div>`;'),
    # Lock in's Back steps belong to one workout only
    ('const lockDraw=()=>{', 'const lockDraw=()=>{if(!S.act)LKH.length=0;'),
]

# ---- Modules: groups of 3-4 exercises to train alone or combine (src/modules.js) ----
PATCHES += [
    ('// ---------- data\nroute();', _src("modules.js") + '\n// ---------- data\nroute();'),
    ('["sessions","ses"]].forEach(', '["sessions","ses"],["modules","md"]].forEach('),
    ('if(!seen[k]){seen[k]=1;S.got++;', 'if(!seen[k]&&k!=="md"){seen[k]=1;S.got++;'),  # the page opens once the first three are in
    ('s.k==="std"?stdForm():', 's.k==="std"?stdForm():s.k==="mdi"?mdInfoForm(s):s.k==="mdb"?mdBuildForm(s):s.k==="mde"?mdEditForm(s):s.k==="mda"?mdAddForm():'),
    ('<div class="card bes"><div><h3>Bespoke session</h3>', '${mdCard()}<div class="card bes"><div><h3>Bespoke session</h3>'),
    ('data-a="pick">+ Add exercise from library</button>', 'data-a="pick">+ Add exercise from library</button><button class="btn" style="width:100%;margin-top:8px" data-a="mdadda">+ Add a module</button>'),
    ('const startR=id=>{const r=S.rt[id];', 'const startR=(id,made)=>{const r=made||S.rt[id];'),
    ('return{ex:it.ex,name:e.name,unit:it.unit||e.unit,', 'return{ex:it.ex,mod:it.mod,name:e.name,unit:it.unit||e.unit,'),
    ('items:a.items.map(i=>({ex:i.ex,name:i.name,', 'items:a.items.map(i=>({ex:i.ex,mod:i.mod,name:i.name,'),
    ('return `<div class="tile ${k===a.cur&&!allDone', 'return mdHead(a,k)+`<div class="tile ${k===a.cur&&!allDone'),
    # signed out with nothing saved on this device: the workouts are safe online, so say that rather than "No routines yet"
    ('`<div class="empty">No routines yet. <a href="#routines">Build one</a>', '(needIn()&&!Object.keys(S.ex).length)?awayNote():`<div class="empty">No routines yet. <a href="#routines">Build one</a>'),
    ('.map(([,r])=>r.name);if(used.length)', '.map(([,r])=>r.name).concat(mdUsing(id));if(used.length)'),
]

# ---- 3D anatomy demo (src/anim3d.js): Watch in 3D on the Single-arm Swing, model from the owner-only kb-models bucket ----
PATCHES += [
    ('// ---------- data\nroute();', _src("anim3d.js") + '\n// ---------- data\nroute();'),
]

# ---- Tab bar pinned to the bottom of the screen (src/nav.js) ----
PATCHES += [
    ('// ---------- data\nroute();', _src("nav.js") + '\n// ---------- data\nroute();'),
]

# ---- Gym entry log + weight after the steam room (src/gymlog.js) ----
PATCHES += [
    ('// ---------- data\nroute();', _src("gymlog.js") + '\n// ---------- data\nroute();'),
    ('["modules","md"]].forEach(', '["modules","md"],["gymlog","gymlog"]].forEach('),
    ('if(!seen[k]&&k!=="md"){', 'if(!seen[k]&&k!=="md"&&k!=="gymlog"){'),
    ('if(a&&!a.weigh)a.weigh={pre:{},post:{}};', 'if(a&&!a.weigh)a.weigh={pre:{},post:{}};if(a&&!a.weigh.steam)a.weigh.steam={};'),
    ('value="${x.kg??""}" placeholder="${wLast()}"', 'value="${x.kg??""}" placeholder="${wBase(w)}"'),
    ('((+x.kg||wLast())+ +d.d)', '((+x.kg||wBase(d.w))+ +d.d)'),
    ('${stpF("steam","min",1,"Time","min",P.steam.min)}</div>', '${stpF("steam","min",1,"Time","min",P.steam.min)}</div>${steamW(a)}'),
    ('data-p="steam" data-f="min" data-d="1" aria-label="More">+</button></div><small class="mute">min</small></div></div>', 'data-p="steam" data-f="min" data-d="1" aria-label="More">+</button></div><small class="mute">min</small></div></div>${steamW(a)}'),
    ('weigh:(a.weigh&&(a.weigh.pre.kg||a.weigh.post.kg))?{pre:{kg:a.weigh.pre.kg||null,photo:a.weigh.pre.photo||null},post:{kg:a.weigh.post.kg||null,photo:a.weigh.post.photo||null}}:null,', 'weigh:wSave(a),gym:gymFor(a.start),'),
]

# ---- UX review, 31 Dec 2026 (src/ux.js holds the behaviour and styles; these are the markup changes) ----
PATCHES += [
    ('// ---------- data\nroute();', _src("ux.js") + '\n// ---------- data\nroute();'),
    # leaving a workout keeps it running (S.away); a Resume bar shows on the other screens
    ('  if(S.act)return vSession();', '  if(inSess())return vSession();'),
    ('const vTrainK=()=>S.act?vTrain()', 'const vTrainK=()=>inSess()?vTrain()'),
    ('const draw=()=>{', 'const draw=()=>{if(!S.act)S.away=false;'),
    ('toggle("insess",!!S.act&&S.v==="train")', 'toggle("insess",inSess()&&S.v==="train")'),
    ('keepEdits();after();lockDraw();fuBadge();', 'keepEdits();after();lockDraw();fuBadge();rsmDraw();'),
    ('data-a="cancel" aria-label="Discard session"', 'data-a="sleave" aria-label="Home, workout keeps running"'),
    ('ask("Session in progress","Finish or discard the current session first.","OK",()=>{});return}',
     'ask("Workout already running","Finish "+S.act.name+" before you start another.","Back to workout",()=>acts.sresume());S.sheet.keep="Not now";draw();return}'),
    ('<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,11em);gap:8px;margin-bottom:8px"><input type="search" id="q"', '<div style="margin-bottom:8px"><input type="search" id="q"'),
    # last card and finish sheet
    ('${dn} sets in ${fmtEl(clk(a))}. Tap Finish to save it to your history.</p></div>', '${dn} sets in ${fmtEl(segsOf(a).wo)}.</p><div class="nowb"><button class="btn p big" data-a="finish">Finish and save</button></div></div>'),
    # numbers
    ('avg=secs.length?secs.reduce((x,y)=>x+y,0)/secs.length:0;', 'avg=(l=>l.length?l.reduce((x,y)=>x+y,0)/l.length:0)(setSecs(a));'),
    ('<b>${fmtEl(avg*1000)}</b>', '<b>${avg?fmtEl(avg*1000):"–"}</b>'),
    ('const sMin=s=>Math.round(((s.active||0)', 'const sMin=s=>Math.round((s.seg?.wo||(s.active||0)'),
    ('if(id===next)why.push("Next in your rotation");why.push(lr?(ds<1?"Done today":"Last done "+Math.floor(ds)+" day"+(Math.floor(ds)===1?"":"s")+" ago"):"Not done yet");',
     'why.push(lr?(agoD(lr.start)<1?"Done today":agoD(lr.start)===1?"Done yesterday":"Last done "+agoD(lr.start)+" days ago"):"Not done yet");'),
    ('return{id,r,s:Math.min(ds,14)+(id===next?3:0)+hits.length*1.5-(ds<1?20:0),why}});\n  return sc.sort((a,b)=>b.s-a.s)};',
     'return{id,r,s:Math.min(ds,14)+(id===next?3:0)+hits.length*1.5-(lr&&agoD(lr.start)<1?20:0),why}});\n  sc.sort((a,b)=>b.s-a.s);if(sc[0].id===next)sc[0].why.unshift("Next in your rotation");return sc};'),
    ('${wSets} / 288</span>', '${wSets} / ${setGoal()}</span>'),
    ('Math.min(1,wSets/288)', 'Math.min(1,wSets/setGoal())'),
    ('const wkStats=from=>{const to=from+WK+3600000;', 'const wkStats=(from,upto)=>{const to=upto||from+WK+3600000;'),
    ('a=wkStats(cw),b=wkStats(lw),st=streaks();', 'a=wkStats(cw),b=wkStats(lw,day0(lw,(new Date().getDay()+6)%7+1)),st=streaks();'),
    ('Compared with last week${b.n?` (${b.n} session${b.n===1?"":"s"})`:""}.', 'Compared with last week by the same day${b.n?` (${b.n} session${b.n===1?"":"s"})`:""}.'),
    ("`${a.n} so far. 4 isn't reachable on weekdays now, so make the next one count.`", '`${a.n} so far this week. ${left?left+" weekday"+(left===1?"":"s")+" left.":"A fresh week starts Monday."}`'),
    ('return `Last time ${h0.n}×${h0.amt}${h0.unit==="reps"?"":unitL(h0.unit)}×${h0.nb>1?h0.nb+"×":""}${h0.load}kg`', 'return `Last time ${h0.n}×${h0.amt}${h0.unit==="reps"?"":unitL(h0.unit)} · ${+h0.load?(h0.nb>1?h0.nb+"×":"")+h0.load+"kg":"BW"}`'),
    ('const bits=[s.pre?.stretch?.done', 'const bits=[s.seg?.wu?"warm-up "+Math.round(s.seg.wu/60000)+" min":"",s.seg?.wd?"warm-down "+Math.round(s.seg.wd/60000)+" min":"",s.pre?.stretch?.done'),
    # exercise rows: sets × amount on the left, load only below the name
    ('<span class="rx">${a.rounds} × ${esc(i.amount)}</span>', '<span class="rx"><span class="${ca?"ov":""}">${a.rounds} × ${esc(i.amount)}${i.unit&&i.unit!=="reps"?" "+esc(unitL(i.unit)):""}</span>${i.perSide?"<em>each side</em>":""}</span>'),
    ('${esc(loadTxt(i.load,i.n,e.equip))}</span> × <span class="${ca?"ov":""}">${esc(i.amount)}</span> ${esc(unitL(i.unit))}${i.t?', '${esc(loadTxt(i.load,i.n,e.equip))}</span>${i.sets>1?` · ${i.sets} sets a round`:""}${i.t?'),
]
REPLACE_ALL += [("Finish or discard the current session first", "Finish the workout that's running first")]

# ---- Account screen with gym gear (src/account.js); "Your data" moves here from History ----
PATCHES += [
    ('// ---------- data\nroute();', _src("account.js") + '\n// ---------- data\nroute();'),
    ('<span class="mark" aria-hidden="true">', '<button class="mark" data-a="account" aria-label="Account" title="Account">'),
    ('<circle cx="12" cy="15" r="6" fill="currentColor"/></svg></span><div><h1 id="greet">', '<circle cx="12" cy="15" r="6" fill="currentColor"/></svg></button><div><h1 id="greet">'),
    ('insights:"Insights",nutrition:"Nutrition"}[S.v]||"Kettlebell routines"', 'insights:"Insights",nutrition:"Nutrition",account:"Account"}[S.v]||"Kettlebell routines"'),
    ('["train","library","history","insights","nutrition"].includes(h)', '["train","library","history","insights","nutrition","account"].includes(h)'),
    ('insights:vInsights,nutrition:vFuel}[S.v]', 'insights:vInsights,nutrition:vFuel,account:vAcct}[S.v]'),
    ('const vHistK=()=>vHist()+dataCard();', 'const vHistK=()=>vHist();'),
    ('s.k==="mda"?mdAddForm():', 's.k==="mda"?mdAddForm():s.k==="gear"?grForm(s):'),
    ('["gymlog","gymlog"]].forEach(', '["gymlog","gymlog"],["gear","gr"]].forEach('),
    ('&&k!=="gymlog"){seen[k]=1', '&&k!=="gymlog"&&k!=="gr"){seen[k]=1'),
    ('s?.k==="fuitem"||s?.k==="mde"?JSON.stringify(s.e)', 's?.k==="fuitem"||s?.k==="mde"||s?.k==="gear"?JSON.stringify(s.e)'),
]

# ---- Breathing guide for rests + edge glow (src/breathe.js) ----
PATCHES += [
    ('if(S.rb!==a.restSince){S.rb=a.restSince;S.rbs={}}if(t>=15000&&!S.rbs[15]){S.rbs[15]=1;beep(1)}if(t>=30000&&!S.rbs[30]){S.rbs[30]=1;beep(2)}', 'restCue(a,t)'),
    ('// ---------- data\nroute();', _src("breathe.js") + '\n// ---------- data\nroute();'),
    ('s.k==="std"?stdForm():', 's.k==="br"?brForm():s.k==="std"?stdForm():'),
    ('lockDraw();fuBadge();rsmDraw();', 'lockDraw();fuBadge();rsmDraw();brGo();'),
    ('<div class="xt ${a.run&&!a.curSince?"rest":""}"><b id="xt">', '<div class="xt ${a.run&&!a.curSince?"rest"+(BR==="off"?"":" brx"):""}">${a.run&&!a.curSince?brDisc():""}<b id="xt">'),
    ('<span>${a.run&&!a.curSince?"resting":"this set"}</span></div></div>', '${a.run&&!a.curSince?brWord()||"<span>resting</span>":"<span>this set</span>"}</div></div>'),
    ('data-a="einfo" data-id="${esc(ci.ex)}">Form</button></div></div>`', 'data-a="einfo" data-id="${esc(ci.ex)}">Form</button></div>${a.run&&!a.curSince?brChip():""}</div>`'),
]

# ---- Home: dark workout cards in the Start a session section (src/home.js) ----
PATCHES += [
    ('// ---------- data\nroute();', _src("home.js") + '\n// ---------- data\nroute();'),
    ('fuBadge();rsmDraw();brGo();', 'fuBadge();rsmDraw();homeDraw();brGo();'),
]

# ---- You and the look: name, initials, light or dark, colours (src/look.js) ----
PATCHES += [
    ('// ---------- data\nroute();', _src("look.js") + '\n// ---------- data\nroute();'),
    ('document.body.classList.add("dk");', 'lookApply();'),
    ('+", Kevin"', '+", "+firstName()'),
    ('{library:"Library",', '{library:"Workouts",'),
    ('<svg viewBox="0 0 24 24" width="22" height="22"><path d="M8.5 9.5V8a3.5 3.5 0 0 1 7 0v1.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="15" r="6" fill="currentColor"/></svg></button><div><h1 id="greet">', '<span id="inits"></span></button><div><h1 id="greet">'),
    ('["gear","gr"]].forEach(', '["gear","gr"],["prefs","pf"]].forEach('),
    ('&&k!=="gr"){seen[k]=1', '&&k!=="gr"&&k!=="pf"){seen[k]=1'),
    ('snap.docs.forEach(d=>o[d.id]=d.data());S[k]=o;', 'snap.docs.forEach(d=>o[d.id]=d.data());S[k]=o;if(k==="pf")lookIn();'),
    # swiping a row in My Exercises or the Library: all the way does it, part-way shows the button
    ('const hist=g.k[0]==="h";if(g.dx<-190){if(hist){', 'const hist=/^[hx]/.test(g.k);if(g.dx<-190){if(g.k[0]==="x"){S.swiped=null;g.el.style.transform="";acts.star({id:g.k.slice(1)});return}if(hist){'),
    ('</span></span><button class="xp" data-a="lx"', '</span></span>${starB(id,!e.off,e.name)}<button class="xp" data-a="lx"'),
]

for old, new in PATCHES:
    n = s.count(old)
    if n != 1:
        sys.exit(f"patch matched {n} times: {old[:70]!r}")
    s = s.replace(old, new)
for old, new in REPLACE_ALL:
    s = s.replace(old, new)

# ---- UX review: moves too long for exact-match patches ----
def cut(a, b):
    """Take out the text from a up to (not including) b; a must appear exactly once."""
    global s
    if s.count(a) != 1:
        sys.exit(f"cut matched {s.count(a)} times: {a[:60]!r}")
    i = s.index(a); j = s.index(b, i); t = s[i:j]; s = s[:i] + s[j:]
    return t
def put(old, new):
    global s
    if s.count(old) != 1:
        sys.exit(f"put matched {s.count(old)} times: {old[:60]!r}")
    s = s.replace(old, new)
import re
# workout screen: the current step sits right under the title; stats, split bar and music follow it
stats = cut('\n  <div class="sstats">', '</div>\n  ${segBar(a)}${musicBar(a)}')
put('</div>\n  ${segBar(a)}${musicBar(a)}', '</div>\n  ')
put('${allDone?"":bailBtn()}', '<div class="smore">' + stats.strip() + '${segBar(a)}${musicBar(a)}</div>${allDone?"":bailBtn()}')
# finish sheet: Save is the big button, always in view
foot = cut('<div class="cfb">${c.alt?`<button class="btn d" data-a="cfalt">', '`;')
put('const confirmForm=c=>`', 'const cfFoot=c=>c.alt?`<div class="cfin"><button class="btn p big" data-a="yes">${esc(c.ok)}</button><div><button class="btn g d" data-a="cfalt">${esc(c.alt.ok)}</button><button class="btn g" data-a="close">${esc(c.keep||"Keep")}</button></div></div>`:`' + foot + '`;\nconst confirmForm=c=>`')
i = s.index("const confirmForm=c=>`"); j = s.index("`;", s.index('placeholder="Notes: how it felt', i)); s = s[:j] + "${cfFoot(c)}" + s[j:]
# Home: the original page stays; its "Start a session" section comes from src/home.js
cut('<section class="ss ${ssO?"open done":""}">', '\n  <div class="act8">')
put('  const ssO=!S.ssC;\n  return `\n', '  return `${homeStart(sg)}\n')
cut('const rackOf=', 'const ICO=')
cut('s.k==="std"?stdForm():', 's.k==="mdi"')
# the Library tab is called Workouts
put('data-v="library" aria-label="Library" title="Library"', 'data-v="library" aria-label="Workouts" title="Workouts"')
# exercises taken out of My Exercises (off:true) aren't offered in pickers, random workouts or swaps
for a in ['const exHit=m=>Object.entries(S.ex).filter(([,x])=>', 'const filtered=()=>Object.entries(S.ex).filter(([,e])=>', 'const pool=Object.entries(S.ex).filter(([,e])=>',
          'const sim=Object.entries(S.ex).filter(([id,e])=>', 'const c=Object.entries(S.ex).filter(([id,e])=>', 'const l=Object.entries(S.ex).filter(([id,x])=>', 'return Object.entries(S.ex).filter(([,e])=>!/^Not']:
    v = 'x' if 'x])' in a else 'e'
    put(a, a.replace('!/^Not', '') + f'!{v}.off&&' + ('!/^Not' if '!/^Not' in a else ''))

# ---- Colours follow the choice in Account (src/look.js), and the newer dark-only styles work on light too ----
s = re.sub(r'rgba\(216, ?48, ?54,', 'rgba(var(--actc),', s)
s = re.sub(r'rgba\((?:61, ?139, ?255|80, ?152, ?255),', 'rgba(var(--restc),', s)
def css_light(css):
    def rule(m):
        sel, body = m[1], m[2]
        if re.search(r'\.dk|#lock|\.lk[a-z]|\.ss[ .{]|\.ssh|\.ca\b|\.brd|#edge|\.burst|#rsm|\.toast|#undo|\.hsw|:root', sel):
            return m[0]
        body = re.sub(r'rgba\(255, ?255, ?255,', 'rgba(var(--w),', body)
        body = re.sub(r'(?<![-\w])color:#(?:ff8a8e|ff8d8d|ff9a9d)', 'color:var(--hot)', body)
        return sel + '{' + body + '}'
    return re.sub(r'([^{}]*)\{([^{}]*)\}', rule, css)
i = s.index('/* ---------- anatomical body map ---------- */'); j = s.index('</style>', i)
s = s[:i] + css_light(s[i:j]) + s[j:]
s = re.sub(r'(st\.textContent=`)(.*?)(`;document\.head)', lambda m: m[1] + css_light(m[2]) + m[3], s, flags=re.S)

# no text under 12 px
s = re.sub(r'font-size:(?:10|10\.5|11|11\.5)px', 'font-size:12px', s)
open(out, "w", encoding="utf-8").write(s)
print("ok", len(s))
