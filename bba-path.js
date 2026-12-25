/* bba-path.js — the 15-minute path (25 Dec 2026, pilot).
   One question opens the page, a few short steps follow one at a time, and the
   question comes back at the end with a marked answer.

   A page says what it needs in HTML:
     <section data-hook="…question…" data-options="A|B|C">        the opening question (a vote, never marked)
     <section data-core="Name of the step" data-min="3">          one step of the Set task (marked by the shared kit)
     <select data-cards data-answer="…" data-hint="…" data-why>   shown as buttons to tap
     <p data-echo>                                                 where the student's first answer is recalled
     <div data-can>…</div>                                         what the student can now do
     <div data-build="Title" data-lines='["…{id}…", …]'>           something that grows with each right answer
     <div data-extra>                                              the Extension
     <a data-door href="…">                                        where to go next
     <div class="listen"> with <span data-mp3="file.mp3">          a text to hear: press Listen, or tap a sentence
   Marking, saving, the counter and the code for the teacher stay in the kit.
   Nothing is ever locked: every step can be opened at any time. */
(function(){
"use strict";
var ES = (document.documentElement.lang||"fr").slice(0,2)==="es";
var W = ES ? {next:"Siguiente", check:"Comprobar", back:"Atrás"} : {next:"Suivant", check:"Vérifier", back:"Retour"};
var FILE = decodeURIComponent(location.pathname.split("/").pop()||"index"), KEY="bba-path:"+FILE;
var P={vote:null,at:0}; try{ P=Object.assign(P,JSON.parse(localStorage.getItem(KEY)||"{}")); }catch(e){}
function keep(){ try{ localStorage.setItem(KEY,JSON.stringify(P)); }catch(e){} }
function el(t,c,h){ var n=document.createElement(t); if(c)n.className=c; if(h!=null)n.innerHTML=h; return n; }
function all(s,r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }

var css=
"body.bba-path{background:#FBF7EE;color:#1a2433;font:17px/1.55 Calibri,'Segoe UI',Arial,sans-serif;margin:0;padding:0 0 130px}"+
".bba-path .pg{max-width:760px;margin:0 auto;padding:14px 16px}"+
".bba-path header .k{font-size:13px;color:#5f6675;margin:0}.bba-path h1{font-size:1.5rem;line-height:1.2;margin:2px 0 8px;color:#1a2433}"+
".bba-path h2{font-size:1.22rem;line-height:1.25;margin:0 0 8px;color:#1a2433}.bba-path h3{font-size:1.05rem;margin:0 0 6px}"+
".pstep h2:focus,.pstep .hookq:focus{outline:none}.bba-path p{margin:0 0 10px}.bba-path .how{color:#4a5364}"+
"#pathbar{position:sticky;top:0;z-index:30;background:#FBF7EE;padding:8px 0 9px;margin:0 0 12px;border-bottom:1px solid #DDD3BE}"+
"#pathbar ol{list-style:none;display:flex;gap:5px;margin:0;padding:0}#pathbar li{flex:1 1 0}"+
"#pathbar button{all:unset;box-sizing:border-box;cursor:pointer;width:100%;height:26px;display:flex;align-items:center;justify-content:center;border-radius:6px;background:#E9E0CC;color:#4a5364;font:600 13px/1 Calibri,Arial,sans-serif}"+
"#pathbar button:focus-visible{outline:3px solid #2B4C9B;outline-offset:1px}#pathbar li.on button{background:#2B4C9B;color:#fff}#pathbar li.ok button{background:#CFE5D5;color:#1d5a3a}#pathbar li.ok.on button{background:#1d7a4a;color:#fff}#pathbar li.mid button{background:#F3DDA8;color:#5b4300}#pathbar li.mid.on button{background:#8a5a00;color:#fff}"+
"#pathbar .now{margin:6px 0 0;font-size:14px;color:#4a5364;display:flex;justify-content:space-between;gap:10px}#pathbar .now b{color:#1a2433}"+
".pstep{display:none}.pstep.show{display:block}.pnav{display:flex;gap:10px;align-items:center;margin:20px 0 6px;flex-wrap:wrap}"+
".pbtn{font:600 17px/1.2 Calibri,Arial,sans-serif;border-radius:9px;padding:12px 20px;cursor:pointer;border:2px solid #2B4C9B;background:#fff;color:#2B4C9B;text-decoration:none;display:inline-block}.pbtn.go{background:#2B4C9B;color:#fff}"+
".pbtn.quiet{border-color:transparent;background:transparent;padding:12px 6px;font-weight:400}.pnav .say{color:#4a5364;font-size:15px}"+
".hookq{font-size:1.45rem;line-height:1.25;font-weight:700;margin:8px 0 14px}"+
".cards{display:grid;gap:8px;margin:6px 0 4px}.cards button{all:unset;box-sizing:border-box;cursor:pointer;width:100%;padding:11px 14px;border:1.5px solid #CFC4AB;border-radius:9px;background:#fff;color:#1a2433;font:17px/1.35 Calibri,Arial,sans-serif}"+
".cards button:hover{border-color:#2B4C9B}.cards button:focus-visible{outline:3px solid #2B4C9B;outline-offset:1px}.cards button.pick{border-color:#2B4C9B;background:#EAF0FC}"+
".cards button.no{color:#7b8190;background:#F3EFE4;text-decoration:line-through}.cards button.yes{border-color:#1d7a4a;background:#E8F4EC;font-weight:600}"+
".q{margin:0 0 20px}.q>.t{font-weight:600;margin:0 0 6px}.q .en{font-weight:400;color:#5f6675}.hid{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);opacity:0;pointer-events:none}"+
".hintline{font-size:15.5px;color:#7a4b00;margin:4px 0 0}.bba-path .bba-tip{display:block;font-size:15.5px!important;line-height:1.4;margin:6px 0 0}"+
".ext{border-left:4px solid #B9A77F;padding:4px 0 4px 14px;margin:0 0 16px;font-size:1.08rem}.ext p:last-child{margin-bottom:0}"+
".bank{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}.bank span{background:#EFE7D5;border-radius:6px;padding:3px 10px}"+
".gapt{line-height:2.3}.bba-path input[type=text]{font:17px Calibri,Arial,sans-serif;padding:6px 9px;border:1.5px solid #B9AD92;border-radius:7px;background:#fff;color:#1a2433;max-width:100%;box-sizing:border-box}.gapt input[type=text]{width:9.2em;margin:0 2px}"+
".one{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.one input[type=text]{flex:1 1 12em}.ck{font:600 15px/1 Calibri,Arial,sans-serif;padding:10px 13px;border-radius:7px;border:1.5px solid #2B4C9B;background:#fff;color:#2B4C9B;cursor:pointer}"+
".ideas{list-style:none;margin:6px 0 10px;padding:0}.ck{white-space:nowrap;flex:none}.one .bba-tip{flex:1 1 100%;order:9}"+
".build{border:1.5px solid #CFC4AB;background:#fff;border-radius:10px;padding:12px 16px;margin:16px 0}.build .bt{font-weight:700;margin:0 0 6px}.build .bn{color:#5f6675;font-weight:400}.build ul{margin:0;padding-left:1.1em}.build li{margin:5px 0}.build li.wait{color:#9aa0ad;list-style:none;margin-left:-1.1em;letter-spacing:.12em}"+
".echo{border-left:4px solid #2B4C9B;padding:2px 0 2px 14px;margin:0 0 16px}.fin{border:2px solid #CFC4AB;border-radius:12px;padding:14px 18px;margin:22px 0;background:#fff}.fin.won{border-color:#1d7a4a}.fin h2{margin-bottom:6px}.fin .doors{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0 2px}"+
".listen{border-left:4px solid #B9A77F;padding:4px 0 4px 14px;margin:0 0 16px;font-size:1.08rem;line-height:1.7}.listen p:last-child{margin:0}.listen .hd{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:4px}.listen [data-mp3]{cursor:pointer;border-radius:3px}.listen [data-mp3]:hover{background:#F1E9D6}.listen [data-mp3].now{background:#FFE9A8}"+
".bba-path .gl{border-bottom:1.5px dotted #8a6d2f;cursor:help}.glbox{font-size:15.5px;color:#5b4300;margin:4px 0 0!important}"+
"#bba-core,#bba-core-end{display:none!important}.bba-path details{margin:0 0 14px}.bba-path summary{cursor:pointer;color:#2B4C9B;font-weight:600}.bba-path table{border-collapse:collapse;margin:0 0 10px;max-width:100%}.bba-path td,.bba-path th{border:1px solid #DDD3BE;padding:5px 10px;text-align:left}"+
".bba-path textarea{width:100%;min-height:150px;box-sizing:border-box;font:17px/1.5 Calibri,Arial,sans-serif;padding:10px;border:1.5px solid #B9AD92;border-radius:8px;background:#fff;color:#1a2433}"+
".bba-path .scrollx{overflow-x:auto}.xhead{border-top:2px solid #DDD3BE;padding-top:16px;margin-top:26px}"+
"@media print{#pathbar,.pnav{display:none}.pstep{display:block}}";

function kitState(){ try{ return JSON.parse(localStorage.getItem("bba2:"+FILE)||"{}"); }catch(e){ return {}; } }
var MEM={};                                     /* verdicts seen on screen: quicker than the saved copy */
function stateOf(f){
  if(f.classList.contains("bba-ok")) return MEM[f.id]=2;
  if(f.classList.contains("bba-bad")) return MEM[f.id]=1;
  if(MEM[f.id]) return MEM[f.id];
  var s=kitState(),k="#"+f.id; return (s.done&&s.done[k])?2:((s.shown&&s.shown[k])?1:0);
}
function fieldsOf(n){ return all("select[data-answer],input[data-answer]",n); }

/* ---- choices as buttons ---- */
function cards(sel){
  var box=el("div","cards"), hint=el("p","hintline"); hint.hidden=true; box.setAttribute("role","group");
  var bs=[];
  all("option",sel).forEach(function(o,i){
    if(!o.value && !o.text.trim()) return; if(o.getAttribute("value")==="") return;
    var b=el("button"); b.type="button"; b.textContent=o.text; b.setAttribute("aria-pressed","false");
    b.addEventListener("click",function(){
      if(stateOf(sel)===2) return;
      sel.selectedIndex=i; bs.forEach(function(x){x.classList.remove("pick");x.setAttribute("aria-pressed","false");});
      b.classList.add("pick"); b.setAttribute("aria-pressed","true");
      sel.dispatchEvent(new Event("change",{bubbles:true}));
      if(window.BBA) window.BBA.checkField(sel, sel.getAttribute("data-answer"));
      if(sel.classList.contains("bba-warn")||sel.classList.contains("bba-bad")) b.classList.add("no");
      show(); refresh();
    });
    bs.push(b); box.appendChild(b);
  });
  sel.classList.add("hid"); sel.tabIndex=-1; sel.setAttribute("aria-hidden","true");
  sel.parentNode.insertBefore(box,sel); 
  function show(){
    var st=stateOf(sel), h=sel.getAttribute("data-hint");
    bs.forEach(function(b){ var good=b.textContent===sel.getAttribute("data-answer"); b.classList.toggle("yes",st>0&&good); if(st===2){ b.classList.remove("no"); } });
    hint.hidden=!(h && st===0 && sel.classList.contains("bba-warn")); hint.textContent=h||"";
  }
  sel.parentNode.insertBefore(hint,sel.nextSibling);
  sel._show=show; show();
}

var STEPS=[], bar, now, hookSec, extras=[], fin, xOpen=false;
function go(i,quiet){
  xOpen=false; P.at=i; keep();
  STEPS.forEach(function(s,j){ s.n.classList.toggle("show",j===i); });
  extras.forEach(function(x){ x.style.display="none"; });
  refresh(); try{ window.speechSynthesis&&speechSynthesis.cancel(); }catch(e){}
  hush(); all(".lire.on").forEach(function(b){ b.click(); });
  if(!quiet){ window.scrollTo(0,0); var h=STEPS[i].n.querySelector("h2,.hookq"); if(h){ h.tabIndex=-1; h.focus({preventScroll:true}); } }
}
function openExtra(){
  xOpen=true; STEPS.forEach(function(s){ s.n.classList.remove("show"); });
  var g=document.querySelector("#bba-core-end button.go"); 
  if(extras.some(function(x){return x.hasAttribute("hidden");})&&g) g.click();
  extras.forEach(function(x){ x.removeAttribute("hidden"); x.style.display="block"; }); refresh(); window.scrollTo(0,0);
}
function stat(s){ var f=fieldsOf(s.n), r={n:f.length,d:0,ok:0}; f.forEach(function(x){ var t=stateOf(x); if(t)r.d++; if(t===2)r.ok++; }); return r; }
function refresh(){
  var left=0, tot={n:0,d:0,ok:0}, wrong=[];
  STEPS.forEach(function(s,i){
    var z=s.hook?{n:1,d:P.vote==null?0:1,ok:P.vote==null?0:1}:stat(s); s.z=z;
    var full=z.d>=z.n; if(!full) left+=s.min*(1-z.d/z.n);
    if(!s.hook){ tot.n+=z.n; tot.d+=z.d; tot.ok+=z.ok; if(z.d-z.ok>0) wrong.push({i:i,n:z.d-z.ok,t:s.t}); }
    var allok=z.ok>=z.n; s.li.className=(full?(allok?"ok ":"mid "):"")+(!xOpen&&i===P.at?"on":""); s.b.textContent=full?(allok?"✓":z.ok+"/"+z.n):(i+1); s.b.setAttribute("aria-label","Step "+(i+1)+": "+s.t+(full?(allok?", all right":", "+z.ok+" of "+z.n+" right"):""));
    if(s.go){ s.go.classList.toggle("go",full); s.say.textContent=full?"":(z.d?(z.n-z.d)+" to go":""); }
  });
  var c=STEPS[P.at];
  now.innerHTML=xOpen?"<b>Extension</b><span>optional</span>":"<b></b><span></span>";
  if(!xOpen){ now.firstChild.textContent=c.t; now.lastChild.textContent=left<0.3?(STEPS.every(function(s){return s.hook||s.z.d>=s.z.n;})&&tot.ok>=Math.ceil(tot.n*0.8-1e-9)?"Set task done ✓":"all answered"):"about "+Math.max(1,Math.round(left))+" min left"; }
  all("[data-build]").forEach(grow);
  all("input[data-hint]").forEach(function(i){ if(i._hint) i._hint.hidden=!(stateOf(i)===0&&i.classList.contains("bba-warn")); });
  /* finish */
  var need=Math.ceil(tot.n*0.8-1e-9), done=tot.d>=tot.n, won=done&&tot.ok>=need, h=fin.querySelector("h2"), p=fin.querySelector(".r"), can=fin.querySelector(".c"), w=fin.querySelector(".w");
  fin.classList.toggle("won",won); w.innerHTML="";
  fin.hidden=!(tot.d && STEPS[STEPS.length-1].z.d>=STEPS[STEPS.length-1].z.n);
  h.textContent=won?"Set task done — "+tot.ok+" of "+tot.n+" right":(done?tot.ok+" of "+tot.n+" right so far: "+need+" needed":(tot.n-tot.d)+" answers still to give");
  p.textContent=won?(tot.ok===tot.n?"Every answer right.":"You can still put the others right."):(done?"Tap a step below, then choose or type the right answer. It counts.":"Open the steps that still show their number at the top of the page.");
  can.style.display=won?"":"none";
  wrong.forEach(function(o){ var b=el("button","pbtn quiet"); b.type="button"; b.textContent="Step "+(o.i+1)+" · "+o.t+": "+o.n+" to put right"; b.addEventListener("click",function(){ go(o.i); }); w.appendChild(b); });
  all("[data-echo]").forEach(function(n){ var o=(hookSec.getAttribute("data-options")||"").split("|"); n.innerHTML=""; n.className="echo";
    n.appendChild(document.createTextNode(hookSec.getAttribute("data-hook"))); n.appendChild(el("br")); var b=el("b"); b.textContent=P.vote==null?"You have not answered yet: step 1.":"You said: "+o[P.vote]; n.appendChild(b); });
}
function grow(n){
  var L=JSON.parse(n.getAttribute("data-lines")), ul=n.querySelector("ul"), got=0;
  if(!ul){ n.className="build"; n.appendChild(el("p","bt")); ul=el("ul"); n.appendChild(ul); L.forEach(function(){ ul.appendChild(el("li")); }); }
  L.forEach(function(l,i){ var ids=l.need, ok=ids.every(function(id){ var f=document.getElementById(id); return f&&stateOf(f)>0; }), li=ul.children[i]; if(ok)got++; li.className=ok?"":"wait"; if(ok) li.innerHTML=l.t; else li.textContent="· · ·"; });
  n.querySelector(".bt").innerHTML=n.getAttribute("data-build")+' <span class="bn">'+got+" of "+L.length+"</span>";
}

/* ---- a text to hear and read ---- */
var au=null, job=0;
function hush(){ job++; if(au) try{au.pause();}catch(e){} all(".listen .now").forEach(function(x){x.classList.remove("now");}); all(".listen .ck").forEach(function(b){b.textContent="▶ "+HEAR;}); }
var HEAR=ES?"Escuchar":"Écouter", STOP=ES?"■ Parar":"■ Arrêter";
function play(box,k){
  var sp=all("[data-mp3]",box), b=box.querySelector(".ck"); hush(); var j=job; if(!window.Audio) return; if(!au) au=new Audio();
  b.textContent=STOP;
  (function next(){
    if(j!==job) return; if(k>=sp.length){ hush(); return; }
    all(".now",box).forEach(function(x){x.classList.remove("now");}); sp[k].classList.add("now");
    au.onended=function(){ if(j===job){ k++; setTimeout(next,250); } }; au.onerror=function(){ if(j===job) hush(); };
    au.src=sp[k].getAttribute("data-mp3"); var p=au.play(); if(p&&p.catch) p.catch(function(){ if(j===job) hush(); });
  })();
}
function listen(box){
  var hd=el("div","hd"), h=el("b"), b=el("button","ck","▶ "+HEAR); b.type="button"; h.textContent=box.getAttribute("data-title")||""; hd.appendChild(h); hd.appendChild(b); box.insertBefore(hd,box.firstChild);
  b.addEventListener("click",function(){ if(b.textContent===STOP) hush(); else play(box,0); });
  all("[data-mp3]",box).forEach(function(s,i){ s.addEventListener("click",function(e){ if(e.target.classList.contains("gl")) return; play(box,i); }); });
}
/* word help: tap or hover */
document.addEventListener("click",function(e){
  var g=e.target.closest&&e.target.closest(".gl"); if(!g) return; var box=g.closest(".listen,.ext,p"), o=box.querySelector(".glbox"); 
  if(!o){ o=el("p","glbox"); box.appendChild(o); } o.textContent=g.textContent+" = "+g.title;
});

function build(){
  var st=el("style"); st.textContent=css; document.head.appendChild(st); document.body.classList.add("bba-path");
  hookSec=document.querySelector("[data-hook]"); var core=all("[data-core]"); extras=all("[data-extra]").filter(function(x){return !x.parentNode.closest("[data-extra]");}); if(!hookSec||!core.length) return;
  var i0=0; fieldsOf(document).forEach(function(f){ if(!f.id) f.id="p"+(++i0); });
  all("select[data-cards]").forEach(cards); all(".listen").forEach(listen);
  all("input[data-answer]").forEach(function(inp){
    if(!inp.closest(".one")) return; var b=el("button","ck",W.check); b.type="button"; inp.insertAdjacentElement("afterend",b);
    b.addEventListener("click",function(){ if(window.BBA) window.BBA.checkField(inp,inp.getAttribute("data-answer")); refresh(); });
    if(inp.getAttribute("data-hint")){ var h=el("p","hintline"); h.style.flex="1 1 100%"; h.textContent=inp.getAttribute("data-hint"); h.hidden=true; inp.parentNode.appendChild(h); inp._hint=h; }
  });
  all("textarea[data-model]").forEach(function(t){ var b=el("button","ck","Feedback"); b.type="button"; b.style.margin="8px 0 0"; t.insertAdjacentElement("afterend",b);
    var out=el("div"); out.setAttribute("aria-live","polite"); b.insertAdjacentElement("afterend",out);
    b.addEventListener("click",function(){
      var v=t.value.toLowerCase(), n=v.trim().split(/\s+/).filter(Boolean).length, ul=el("ul","ideas"), hit=0, list=(t.getAttribute("data-ideas")||"").split(";").filter(Boolean);
      out.innerHTML=""; if(n<15){ out.appendChild(el("p","hintline","Write two or three sentences first, then press Feedback.")); return; }
      list.forEach(function(x){ var p=x.split("::"), ok=p[1].split("|").some(function(q){return v.indexOf(q.toLowerCase())>=0;}), li=el("li"); if(ok)hit++; li.textContent=(ok?"✓ ":"○ ")+p[0]+(ok?"":": not found yet"); ul.appendChild(li); });
      out.appendChild(el("p","hintline",n+" words · "+hit+" of "+list.length+" ideas found. It looks for key words: a guide, not a mark.")); out.appendChild(ul);
      if(n>=40){ var d=el("details","","<summary>Compare with an example answer</summary>"), m=el("p"); m.textContent=t.getAttribute("data-model"); d.appendChild(m); out.appendChild(d); }
    }); });
  all("[data-gaps]").forEach(function(g){ var b=el("button","ck",W.check); b.type="button"; g.appendChild(b);
    b.addEventListener("click",function(){ fieldsOf(g).forEach(function(f){ if(f.value.trim()&&stateOf(f)!==2&&window.BBA) window.BBA.checkField(f,f.getAttribute("data-answer")); }); refresh(); }); });

  var pg=hookSec.parentNode; bar=el("nav"); bar.id="pathbar"; bar.setAttribute("aria-label","Steps"); var ol=el("ol"); now=el("div","now"); bar.appendChild(ol); bar.appendChild(now); pg.insertBefore(bar,hookSec);
  [hookSec].concat(core).forEach(function(n,i){
    var s={n:n,hook:!i,t:i?n.getAttribute("data-core"):"The question",min:+(n.getAttribute("data-min")||(i?3:1))}; n.classList.add("pstep");
    s.li=el("li"); s.b=el("button"); s.b.type="button"; s.b.addEventListener("click",function(){ go(i); }); s.li.appendChild(s.b); ol.appendChild(s.li);
    STEPS.push(s);
  });
  /* the opening question */
  var q=el("p","hookq"); q.textContent=hookSec.getAttribute("data-hook"); var bx=el("div","cards"), after=el("p","how"); after.hidden=true;
  hookSec.insertBefore(q,hookSec.firstChild); q.insertAdjacentElement("afterend",bx); bx.insertAdjacentElement("afterend",after);
  var opts=hookSec.getAttribute("data-options").split("|");
  function voted(){ all("button",bx).forEach(function(b,i){ b.classList.toggle("pick",i===P.vote); }); after.hidden=P.vote==null; after.textContent=hookSec.getAttribute("data-after")||"Keep that in mind. You will see at the end whether you still agree."; }
  opts.forEach(function(o,i){ var b=el("button"); b.type="button"; b.textContent=o; b.addEventListener("click",function(){ P.vote=i; keep(); voted(); refresh(); }); bx.appendChild(b); }); voted();
  STEPS.forEach(function(s,i){
    var n=el("div","pnav"); if(i<STEPS.length-1){ s.go=el("button","pbtn",W.next+" →"); s.go.type="button"; s.go.addEventListener("click",function(){ go(i+1); }); s.say=el("span","say"); n.appendChild(s.go); n.appendChild(s.say); }
    s.n.appendChild(n);
  });
  /* the finish */
  var last=STEPS[STEPS.length-1].n; fin=el("div","fin",'<h2></h2><p class="r"></p><p class="c"></p><div class="w"></div><div class="doors"></div>'); fin.setAttribute("aria-live","polite");
  var can=document.querySelector("[data-can]"); if(can){ fin.querySelector(".c").innerHTML="<b>You can now</b> "+can.innerHTML; can.remove(); }
  var d=fin.querySelector(".doors");
  if(extras.length){ var x=el("button","pbtn","Extension · "+(ES?"profundización":"approfondissement")); x.type="button"; x.addEventListener("click",openExtra); d.appendChild(x); }
  all("a[data-door]").forEach(function(a){ a.className="pbtn"; d.appendChild(a); });
  last.insertBefore(fin,last.lastChild);
  if(extras.length){ var bk=el("button","pbtn","← "+W.back); bk.type="button"; bk.addEventListener("click",function(){ go(STEPS.length-1); }); extras[extras.length-1].appendChild(bk); }
  if(!(P.at>=0&&P.at<STEPS.length)) P.at=0;
  go(P.at,true);
  /* the kit marks typed answers itself: follow it */
  var t=null; new MutationObserver(function(){ clearTimeout(t); t=setTimeout(function(){ all("select[data-cards]").forEach(function(s){ if(s._show) s._show(); }); refresh(); },60); }).observe(pg,{subtree:true,attributes:true,attributeFilter:["class"],attributeOldValue:false,childList:false});
  /* "Start again" in the shared bar: the kit empties the boxes, so the path starts again too */
  document.addEventListener("click",function(e){ if(!e.target.closest||!e.target.closest("#bba-kit")) return; setTimeout(function(){ var s=kitState(); if(!s.done||!Object.keys(s.done).length&&!Object.keys(s.shown||{}).length){ if(Object.keys(MEM).length&&!all(".bba-ok,.bba-bad").length){ MEM={}; P={vote:null,at:0}; keep(); location.reload(); } } },700); },true);
  setTimeout(refresh,900);
  /* opened without the shared marking file beside it: say so instead of doing nothing */
  setTimeout(function(){ if(window.BBA) return; var n=el("p","hintline","<b>Answers cannot be checked here.</b> The marking file ("+(ES?"bba-kit-es.js":"bba-kit-fr.js")+") is not in the same folder as this page. Open the page on the website, or put that file beside it."); n.style.cssText="border:2px solid #b06f00;border-radius:8px;padding:10px 14px;margin:0 0 14px"; bar.parentNode.insertBefore(n,bar); },1500);
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",build); else build();
})();
