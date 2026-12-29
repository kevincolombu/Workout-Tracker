// ===== Steady redraws =====
// A normal draw() rebuilds the whole page. While you're typing or swiping that throws away the box you're in,
// closes the keyboard and lets the page jump. redraw() updates only what changed and leaves the rest in place.
const morph=(from,to)=>{
  const a=[...from.childNodes],b=[...to.childNodes];
  b.forEach((n,i)=>{const o=a[i];
    if(!o){from.appendChild(n);return}
    if(o.nodeType!==n.nodeType||o.nodeName!==n.nodeName||(o.id||"")!==(n.id||"")){o.replaceWith(n);return}
    if(o.nodeType!==1){if(o.nodeValue!==n.nodeValue)o.nodeValue=n.nodeValue;return}
    const blob=o.dataset&&o.dataset.kbBlob; // photo already swapped for its signed link
    for(const {name,value} of [...n.attributes])if(!(name==="src"&&blob===value)&&o.getAttribute(name)!==value)o.setAttribute(name,value);
    for(const {name} of [...o.attributes])if(!n.hasAttribute(name)&&!name.startsWith("data-kb")&&!(name==="src"&&blob))o.removeAttribute(name);
    if(o.nodeName==="INPUT"){if(o!==document.activeElement){if(o.value!==n.value)o.value=n.value;o.checked=n.checked}return}
    if(o.nodeName==="TEXTAREA"){if(o!==document.activeElement&&o.value!==n.value)o.value=n.value;return}
    morph(o,n)});
  a.slice(b.length).forEach(n=>n.remove())};
let steady=false;
const paint=(el,html)=>{if(!steady||!el.firstChild){el.innerHTML=html;return}const t=document.createElement("template");t.innerHTML=html;morph(el,t.content)};
const redraw=()=>{steady=true;try{draw()}finally{steady=false}};
const typing=()=>{const e=document.activeElement;return !!(e&&e.matches("input:not([type=file]):not([type=range]):not([type=checkbox]),textarea,select"))};
// The weight counts as you type it, so the button under it is ready on the first tap.
document.addEventListener("input",e=>{const t=e.target;if(!t.dataset?.wk||!S.act)return;const x=S.act.weigh[t.dataset.wk],v=+t.value;x.kg=v>=25&&v<=300?Math.round(v*10)/10:null;x.read=false;saveDraft();redraw()});
// Leaving Lock in: land on the current step, not wherever the page was left behind it.
const toNow=()=>{scrollTo(0,0);const c=document.querySelector("#app .now"),r=c&&c.getBoundingClientRect();if(r&&r.bottom>innerHeight-90)scrollTo(0,Math.max(0,r.height>innerHeight-180?r.top-20:r.top-(innerHeight-90-r.height)/2))};
