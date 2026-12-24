/* =====================================================================
   BBA games — the shared engine for the game in each section of both hubs.
   A game page holds its own content (window.GAME) and loads this file.
   To change a sentence, an answer or an explanation, edit the game page:
   nothing about content lives here.

   Scores go through the activity kit (BBAMeter), so a game is recorded,
   mastered (all answered, 80 % right) and sent to the teacher exactly like
   any other activity. The Word revision sheet comes from the kit too.
   ===================================================================== */
(function(){
"use strict";
var G = window.GAME, ES = G.lang === "es";
var L = ES ? {check:"Comprobar",next:"Siguiente",hint:"Pista",round:"Ronda",defi:"Reto",air:"¡En antena!",send:"Enviar",zap:"¡Despierta!",drop:"Soltar",obj:"¡PROTESTO!",alone:"Sin pareja",q:["«","»"]}
             : {check:"Vérifier",next:"Suivant",hint:"Indice",round:"Manche",defi:"Défi",air:"À l'antenne !",send:"Envoyer",zap:"Éveille-toi !",drop:"Lâcher",obj:"OBJECTION !",alone:"Sans partenaire",q:["« "," »"]};
var FILE = decodeURIComponent(location.pathname.split("/").pop()||"game"), KEY = "bba-game:"+FILE;
var S = {m:{}}; try{ S = JSON.parse(localStorage.getItem(KEY))||S; }catch(e){}
if (S.rev !== (G.rev||1)) S = {m:{}, rev:G.rev||1};
function save(){ S.t = Date.now(); try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }

/* ---------------------------------------------------------------- small tools */
function md(s){ s=String(s==null?"":s); if(ES) s=s.replace(/« /g,"«").replace(/ »/g,"»"); return s.replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/\{\{(.+?)\|(.+?)\}\}/g,'<span class="gl" tabindex="0" data-gloss="$2">$1</span>'); }
function plain(s){ return String(s==null?"":s).replace(/\*\*/g,"").replace(/\{\{(.+?)\|.+?\}\}/g,"$1").replace(/\[\[|\]\]|\(\(|\)\)/g,"").replace(/<[^>]+>/g,""); }
function el(tag, cls, html, on){ var n = document.createElement(tag); if (cls) n.className = cls; if (html!=null) n.innerHTML = html; if (on) n.addEventListener("click", on); if (tag==="button") n.type = "button"; return n; }
function add(p){ for (var i=1;i<arguments.length;i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
function shuffle(a){ a = a.slice(); for (var i=a.length-1;i>0;i--){ var j = Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
function norm(s){ return String(s||"").toLowerCase().replace(/[’‘`´]/g,"'").replace(/[«»"“”.,;:!?¡¿…]/g," ").replace(/\s+/g," ").replace(/ ?' ?/g,"'").trim(); }
function bare(s){ return norm(s).normalize("NFD").replace(/[\u0300-\u036f]/g,""); }
function judge(v, list){ if (!norm(v)) return "empty"; if (list.some(function(a){ return norm(a)===norm(v); })) return "ok";
  if (list.some(function(a){ return bare(a)===bare(v); })) return "accent"; return "no"; }
function svg(s){ var d = document.createElement("div"); d.innerHTML = s; return d.firstElementChild; }
function fbox(){ var f = el("div","fb"); f.setAttribute("aria-live","polite"); f.say = function(k, h){ f.className = "fb "+k; f.innerHTML = md(h); try{ var r = f.getBoundingClientRect(), kit = document.getElementById("bba-kit"), low = innerHeight-(kit?kit.offsetHeight:0)-12; if (r.bottom>low) scrollBy({top:r.bottom-low, behavior:"smooth"}); }catch(e){} }; return f; }

/* sound: off until the student asks for it */
var AC = null, SND = false; try{ SND = localStorage.getItem("bba-game-sound")==="1"; }catch(e){}
function tone(f, d, t, type){ if (!SND) return; try{ AC = AC||new (window.AudioContext||window.webkitAudioContext)(); var o=AC.createOscillator(), g=AC.createGain(), n=AC.currentTime+(t||0); o.type=type||"triangle"; o.frequency.value=f; g.gain.setValueAtTime(.0001,n); g.gain.exponentialRampToValueAtTime(.13,n+.02); g.gain.exponentialRampToValueAtTime(.0001,n+(d||.25)); o.connect(g); g.connect(AC.destination); o.start(n); o.stop(n+(d||.25)+.05); }catch(e){} }
function good(){ tone(523,.2); tone(659,.2,.1); tone(784,.35,.2); } function bad(){ tone(180,.25,0,"sawtooth"); }

/* ---------------------------------------------------------------- marks */
var ENG = {}, E, ROUNDS, stage, dots, cur = 0, endBox;
function ids(){ var out = []; ROUNDS.forEach(function(r,i){ E.items(r).forEach(function(k){ out.push(pre()+i+"."+k); }); }); return out; }
function pre(){ return G.works ? "w"+S.work+":" : ""; }
/* mark(k, ok, info): k = which question of the round. A later right answer replaces an earlier wrong one. */
function mark(k, ok, o){ var id = pre()+cur+"."+k, p = S.m[id]; if (p && p.ok && !ok) return;
  S.m[id] = {ok:!!ok, q:plain(o.q), a:plain(o.a), want:plain(o.want), why:plain(o.why), tries:o.tries||1}; save(); report(); paintDots(); ok ? good() : bad(); }
/* the Word revision sheet also gets one line per round played: the right answer and the reason, right or wrong */
function recap(){ var d=document.getElementById("g-recap"); if(!d){ d=el("div"); d.id="g-recap"; d.hidden=true; document.querySelector("main.g").appendChild(d); } d.innerHTML=""; var one=function(t){ return String(t||"").replace(/\s+/g," ").replace(/[.!?…]+(\s)/g," ;$1").replace(/;( ;)+/g,";"); };
  ROUNDS.forEach(function(r,i){ var ms=E.items(r).map(function(k){ return S.m[pre()+i+"."+k]; }).filter(Boolean); if(!ms.length) return; var m=ms[ms.length-1], ans=m.want, b=el("div","rule"); b.appendChild(el("h4",null,plain(r.title||(i+1)))); b.appendChild(el("p",null,one(ans)+" — "+one(m.why)+"                                                                                ")); d.appendChild(b); }); }
function report(){ try{ recap(); }catch(e){} var I = ids(), a=0, c=0; I.forEach(function(i){ var m=S.m[i]; if(m){ a++; if(m.ok) c++; } }); if (window.BBAMeter && a) BBAMeter.set(a, c, I.length); else if (window.BBAMeter) BBAMeter.set(0,0,I.length,{record:false}); return {a:a,c:c,n:I.length}; }
window.BBA_REVISION = function(){ var its = []; ROUNDS.forEach(function(r,i){ E.items(r).forEach(function(k){ var m = S.m[pre()+i+"."+k]; if (m) its.push({h:r.title||"", q:m.q, a:m.a, want:m.want, why:m.why, ok:m.ok, tries:m.tries, code:m.ok?"ok":"no"}); }); });
  if (G.defi && S.defi) its.push({h:L.defi, q:plain(G.defi.task), a:S.defi, open:true, model:plain(G.defi.model), missing:S.miss||[], found:S.hits||[]}); return {items:its}; };
function paintDots(){ dots.innerHTML=""; ROUNDS.forEach(function(r,i){ var ks=E.items(r), d=0, o=0; ks.forEach(function(k){ var m=S.m[pre()+i+"."+k]; if(m){d++; if(m.ok)o++;} });
  var b = el("button", (i===cur?"cur ":"")+(o===ks.length?"ok":d?"part":""), o===ks.length?"✓":String(i+1), function(){ go(i); }); b.setAttribute("aria-label", L.round+" "+(i+1)); b.title = r.title||""; dots.appendChild(b); }); }

/* ---------------------------------------------------------------- the frame every round shares */
function go(i){ cur = i; stage.innerHTML=""; paintDots(); var r = ROUNDS[i];
  stage.appendChild(el("h2",null,L.round+" "+(i+1)+(r.title?" · "+md(r.title):""))); E.play(r, stage); }
function nextBtn(row){ if (row.querySelector(".nx")) return; var last = cur===ROUNDS.length-1;
  row.appendChild(el("button","b p nx", last?"Finish":L.next+" →", function(){ if (last) finish(); else { go(cur+1); stage.scrollIntoView({behavior:"smooth",block:"start"}); } })); }
function again(row){ if (!row.querySelector(".ag")) row.appendChild(el("button","b ag","Play this round again",function(){ go(cur); })); }
function finish(){ var z = report(), left = []; ROUNDS.forEach(function(r,i){ if (!E.items(r).every(function(k){ var m=S.m[pre()+i+"."+k]; return m&&m.ok; })) left.push(i); });
  endBox.innerHTML=""; endBox.appendChild(el("p","big", left.length? z.c+" of "+z.n+" right so far":"All "+z.n+" right"));
  if (left.length){ endBox.appendChild(el("p",null,"Replay a round to put it right. Every one you correct counts.")); var rw=el("div","row"); left.forEach(function(i){ rw.appendChild(el("button","b",L.round+" "+(i+1),function(){ go(i); stage.scrollIntoView({behavior:"smooth"}); })); }); endBox.appendChild(rw); }
  else endBox.appendChild(el("p",null,"Try the "+L.defi+" below, or download your revision sheet from the bar at the bottom."));
  endBox.scrollIntoView({behavior:"smooth",block:"center"}); }

/* choose the best of several sentences. done(ok, option, tries) */
function choose(host, opts, done, noShuffle){ var box = el("div","row"), f = fbox(), n = 0, over = false;
  (noShuffle?opts:shuffle(opts)).forEach(function(o){ var b = el("button","b q",md(o.t),function(){ if (over) return; n++;
    if (o.ok){ over = true; b.classList.add("ok"); f.say("ok", (o.why?"**Yes.** "+o.why:"**Yes.**")); box.querySelectorAll("button").forEach(function(x){ x.disabled=true; }); if (n>1) f.innerHTML+="<br>Found on try "+n+": play the round again to make it count."; done(n===1, o, n); }
    else { b.classList.add("no"); b.disabled = true; bad(); f.say("no", o.why||"Not this one. Try again."); } }); box.appendChild(b); });
  add(host, box, f); }

/* sentence with slots filled from a word bank. {0} {1} … */
function slots(host, text, bank, ans, done){ var vals = [], act = 0, p = el("p","read"), bk = el("div","bank"), f = fbox(), row = el("div","row"), tries = 0;
  p.innerHTML = md(text).replace(/\{(\d)\}/g, '<span class="slot" role="button" tabindex="0" data-i="$1">…</span>');
  var sl = p.querySelectorAll(".slot"); function foc(i){ act=i; sl.forEach(function(s,j){ s.classList.toggle("act",j===i); }); }
  sl.forEach(function(s,i){ s.onclick=function(){ foc(i); }; s.onkeydown=function(e){ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); foc(i); } }; });
  shuffle(bank).forEach(function(w){ bk.appendChild(el("button","b",w,function(){ if (over) return; vals[act]=w; sl[act].textContent=w; sl[act].classList.remove("no"); for (var k=0;k<sl.length;k++){ var j=(act+k+1)%sl.length; if(!vals[j]){ foc(j); return; } } })); });
  var over=false, c = el("button","b p",L.check,function(){ if (over) return; if (ans.some(function(a,i){return !vals[i];})){ f.say("hint","Fill every gap first: tap a gap, then a word."); return; } tries++; var ok=true;
    ans.forEach(function(a,i){ var g = [].concat(a).indexOf(vals[i])>=0; ok=ok&&g; sl[i].classList.toggle("ok",g); sl[i].classList.toggle("no",!g); });
    if (ok || tries>=3){ over=true; if(!ok) ans.forEach(function(a,i){ sl[i].textContent=[].concat(a)[0]; }); c.disabled=true; done(ok, vals.slice(), tries, f, row); }
    else { bad(); f.say("no","Not yet. The words in red do not fit."); } });
  add(row,c); add(host,p,bk,row,f); foc(0); }

/* ================================================================ 1 · CURVE */
ENG.curve = {items:function(){ return ["draw","say"]; }, play:function(r, h){
  var sm=innerWidth<600, W=sm?410:700,H=sm?330:360,l=sm?44:58,ri=20,t=20,bo=44, x0=r.x[0],x1=r.x[1],y0=r.y[0],y1=r.y[1], N=140, ys=new Array(N+1), tries=0, over=false;
  function X(v){ return l+(v-x0)/(x1-x0)*(W-l-ri); } function Y(v){ return t+(y1-v)/(y1-y0)*(H-t-bo); }
  add(h, el("p","task","Read, then draw the curve with your finger or mouse, from left to right."), el("p","read",md(r.text)));
  var s = '<svg class="cv" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="graph to draw on">';
  r.yt.forEach(function(v){ s+='<line x1="'+l+'" x2="'+(W-ri)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="#E6E1D2"/><text x="'+(l-8)+'" y="'+(Y(v)+5)+'" text-anchor="end" font-size="15" fill="#5b6377">'+String(v).replace(".",",")+'</text>'; });
  (sm&&r.xt.length>5?r.xt.filter(function(v,i){return i%2===0;}):r.xt).forEach(function(v){ s+='<line y1="'+t+'" y2="'+(H-bo)+'" x1="'+X(v)+'" x2="'+X(v)+'" stroke="#EFEBDF"/><text x="'+X(v)+'" y="'+(H-bo+22)+'" text-anchor="middle" font-size="15" fill="#5b6377">'+v+'</text>'; });
  /* a start point near the top would sit on the axis title, so the title moves to the right */
  var hi=(r.real[0][1]-y0)/(y1-y0)>.84; s+='<text x="'+(hi?W-ri-4:l+4)+'" y="'+(t+13)+'"'+(hi?' text-anchor="end"':'')+' font-size="14" fill="#737A8C">'+r.unit+'</text><rect class="z" y="'+t+'" height="'+(H-t-bo)+'" x="0" width="0" fill="#F6C9C3" opacity=".6"/><path class="re" fill="none" stroke="#1F7A4A" stroke-width="5" stroke-linejoin="round"/><path class="me" fill="none" stroke="#2B4C9B" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle class="s" r="9" fill="#C0342B" cx="'+X(r.real[0][0])+'" cy="'+Y(r.real[0][1])+'"/><g class="pts"></g></svg>';
  var v = svg(s), me=v.querySelector(".me"), last=null, f=fbox(), row=el("div","row");
  ys[0]=r.real[0][1];
  function paint(){ var d="",on=false; for (var i=0;i<=N;i++){ if (ys[i]==null){ on=false; continue; } d+=(on?"L":"M")+X(x0+(x1-x0)*i/N).toFixed(1)+" "+Y(ys[i]).toFixed(1); on=true; } me.setAttribute("d",d); }
  function pos(e){ var b=v.getBoundingClientRect(), px=(e.clientX-b.left)*W/b.width, py=(e.clientY-b.top)*H/b.height; return {i:Math.max(0,Math.min(N,Math.round((px-l)/(W-l-ri)*N))), y:Math.max(y0,Math.min(y1,y1-(py-t)/(H-t-bo)*(y1-y0)))}; }
  function put(p){ if (last && Math.abs(last.i-p.i)>0){ var a=last,b=p,st=a.i<b.i?1:-1; for (var i=a.i;i!==b.i+st;i+=st) ys[i]=a.y+(b.y-a.y)*(i-a.i)/(b.i-a.i); } else ys[p.i]=p.y; last=p; paint(); tone(160+520*(p.y-y0)/(y1-y0),.05,0,"sine"); }
  v.addEventListener("pointerdown",function(e){ if(over) return; v.setPointerCapture(e.pointerId); e.preventDefault(); var p=pos(e);
    /* starting beyond the drawn part joins it up with a straight line, so tapping point by point works too */
    var j=p.i; while(j>=0&&ys[j]==null) j--; last=(j>=0&&j<p.i)?{i:j,y:ys[j]}:null; put(p); });
  v.addEventListener("pointermove",function(e){ if(!over && last && (e.buttons||e.pointerType==="touch")) put(pos(e)); });
  v.addEventListener("pointerup",function(){ last=null; });
  function at(x){ return ys[Math.round((x-x0)/(x1-x0)*N)]; }
  function test(){ for (var e=N-9;e<=N;e++) if (ys[e]==null&&ys[e-1]!=null) ys[e]=ys[e-1]; paint(); for (var i=0;i<=N;i++) if (ys[i]==null) return {gap:true, m:"Your line stops before the end. Carry on to "+x1+"."};
    var span=y1-y0; for (var k=0;k<r.rules.length;k++){ var q=r.rules[k], a=at(q.a), b=q.b!=null?at(q.b):0, d=(b-a)/span, ok;
      if (q.at!=null) ok=Math.abs(at(q.a)-q.at)<=(q.tol||span*.12);
      else if (q.dir==="up") ok=d>=(q.min||.06); else if (q.dir==="down") ok=d<=-(q.min||.06);
      else { ok=Math.abs(d)<=(q.max||.09); for (var x=q.a;ok&&x<=q.b;x+=(q.b-q.a)/8) ok=Math.abs(at(x)-(a+b)/2)/span<=.1; }
      if (!ok) return q; } return null; }
  function reveal(ok){ over=true; ck.disabled=true; var P=r.real.map(function(p,i){ return (i?"L":"M")+X(p[0])+" "+Y(p[1]); }).join(""), re=v.querySelector(".re"); re.setAttribute("d",P); var len=re.getTotalLength(); re.style.strokeDasharray=len; re.style.strokeDashoffset=len; re.getBoundingClientRect(); re.style.transition="stroke-dashoffset 1.8s"; re.style.strokeDashoffset=0; me.style.opacity=.35; v.querySelector(".z").setAttribute("width",0);
    var g=""; r.real.forEach(function(p,i){ g+='<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="5" fill="#1F7A4A"/>'; if (r.lab.indexOf(p[0])>=0) g+='<text x="'+Math.min(W-34,Math.max(l+26,X(p[0])))+'" y="'+(Y(p[1])+((r.below||[]).indexOf(p[0])>=0?24:-12))+'" text-anchor="middle" font-size="16" font-weight="700" fill="#14532F" stroke="#FFFEFA" stroke-width="5" stroke-linejoin="round" paint-order="stroke">'+String(p[1]).replace(".",",")+'</text>'; }); v.querySelector(".pts").innerHTML=g;
    f.say(ok?"ok":"hint",(ok?"**Your curve says what the text says.** ":"**Here is the real curve.** ")+"In green: the real figures. "+r.note); mark("draw",ok,{q:"Draw: "+r.text,a:ok?"right shape":"not yet",want:r.key,why:r.note,tries:tries});
    if (!ok) again(row); var s2=el("div"); s2.style.marginTop="18px"; h.appendChild(s2); s2.appendChild(el("p","task","Now describe it yourself. Fill the gaps from the word bank.")); slots(s2,r.say.t,r.say.bank,r.say.ans,function(k,vals,n,fb,rw){ fb.say(k?"ok":"hint",(k?"**Right.** ":"**The words that fit are now in place.** ")+r.say.why); mark("say",k,{q:r.say.t.replace(/\{\d\}/g,"…"),a:vals.join(" ; "),want:r.say.ans.map(function(a){return [].concat(a)[0];}).join(" ; "),why:r.say.why,tries:n}); if(!k) again(rw); nextBtn(rw); }); }
  var ck=el("button","b p",L.check,function(){ var q=test(); if (q&&q.gap){ f.say("hint",q.m); return; } tries++; if (!q) return reveal(true); if (tries>=4) return reveal(false); bad();
    var z=v.querySelector(".z"), a=X(q.a), b=q.b!=null?X(q.b):a+14; z.setAttribute("x",q.b!=null?a:a-14); z.setAttribute("width",q.b!=null?b-a:28); f.say("no",q.m+" Redraw the pink part."); });
  add(row,ck,el("button","b","Clear",function(){ if(over)return; ys=new Array(N+1); ys[0]=r.real[0][1]; paint(); f.className="fb"; })); add(h,v,row,f); paint(); }};

/* ================================================================ 2 · MIXING DESK */
var FC=["#FF9F43","#54C7EC","#C792EA"], FP=["#FFE3C2","#CFEFFA","#EBD9F8"];
ENG.mixer = {items:function(){ return ["mix","tap"]; }, play:function(r,h){
  var pos=r.start||[1,1,1], order=[0,1,2], tries=0, over=false, f=fbox(), row=el("div","row"); if (!r.fixed) order=shuffle(order);
  var flip=[Math.random()<.5,Math.random()<.5,Math.random()<.5];
  add(h, el("div","brief","<b>"+(G.briefLabel||"The producer says:")+"</b> "+md(r.brief)), el("p","task","The three faders have lost their labels. Move one, watch the words that change, and work out what it controls."));
  var desk=el("div","desk"), fs=el("div","faders"), air=el("div","air"), vu=el("div","vu"), p=el("p","read"); for (var i=0;i<16;i++) vu.appendChild(el("i")); add(air,vu,p); add(desk,fs,air);
  function render(ch){ p.innerHTML=r.seg.map(function(s,i){ return typeof s==="string"?s:'<span class="sg" data-i="'+i+'" data-f="'+s[0]+'">'+s[1+pos[s[0]]]+'</span>'; }).join(""); if (ch!=null) p.querySelectorAll('[data-f="'+ch+'"]').forEach(function(n){ n.style.background=FP[order.indexOf(ch)]; setTimeout(function(){ n.style.background="transparent"; },1500); });
    vu.querySelectorAll("i").forEach(function(b,i){ b.style.height=(18+Math.abs(Math.sin(i*1.3+pos[0]*2+pos[1]*3+pos[2]))*82)+"%"; }); }
  order.forEach(function(ax,k){ var d=el("div","fad"); d.style.setProperty("--fc",FC[k]); var tr=el("div","tr"), kn=el("div","kn"), nm=el("div","nm","?"); [27,85,143].forEach(function(y){ var q=el("div","tk"); q.style.top=y+"px"; tr.appendChild(q); });
    tr.setAttribute("role","slider"); tr.tabIndex=0; tr.setAttribute("aria-label","Fader "+(k+1)); tr.setAttribute("aria-valuemin",0); tr.setAttribute("aria-valuemax",2);
    function vis(){ var v=flip[ax]?2-pos[ax]:pos[ax]; kn.style.top=(12+58*v)+"px"; tr.setAttribute("aria-valuenow",v); }
    function set(v){ if(over) return; v=Math.max(0,Math.min(2,v)); var n=flip[ax]?2-v:v; if (n===pos[ax]) return; pos=pos.slice(); pos[ax]=n; vis(); render(ax); tone([220,277,330][v]*(k+1)/1,.3); }
    var drag=false; function from(e){ var b=tr.getBoundingClientRect(); set(Math.round((e.clientY-b.top-27)/58)); }
    tr.addEventListener("pointerdown",function(e){ drag=true; tr.setPointerCapture(e.pointerId); from(e); }); tr.addEventListener("pointermove",function(e){ if(drag) from(e); }); tr.addEventListener("pointerup",function(){ drag=false; });
    tr.addEventListener("keydown",function(e){ var v=flip[ax]?2-pos[ax]:pos[ax]; if (e.key==="ArrowUp"){ e.preventDefault(); set(v-1); } if (e.key==="ArrowDown"){ e.preventDefault(); set(v+1); } });
    d.reveal=function(){ nm.textContent=r.axes[ax].n; }; vis(); tr.appendChild(kn); add(d,tr,nm); fs.appendChild(d); });
  render();
  var ck=el("button","b p",G.goLabel||L.air,function(){ if(over) return; tries++; var w=[]; r.target.forEach(function(t,i){ if (pos[i]!==t) w.push(i); });
    if (!w.length || tries>=4){ var ok=!w.length; over=true; ck.disabled=true; if(!ok){ pos=r.target.slice(); render(); } fs.querySelectorAll(".fad").forEach(function(d){ d.reveal(); });
      f.say(ok?"ok":"hint",(ok?(G.goLabel?"**That is the sentence.** ":"**On air.** "):"**This is the version you were asked for.** ")+r.why); mark("mix",ok,{q:r.brief,a:ok?plain(p.textContent):"not yet",want:p.textContent,why:r.why,tries:tries}); if(!ok) again(row); tap(); }
    else { bad(); f.say("no",(w.length===3?"":"**"+(3-w.length)+" of the 3 faders "+(3-w.length===1?"is":"are")+" right.** ")+r.axes[w[0]].no); } });
  add(row,ck); add(h,desk,row,f);
  function tap(){ var b=el("div"), f2=fbox(), rw=el("div","row"), n=0, end=false; b.style.marginTop="18px"; add(b,el("p","task",md(r.tap.q))); var q=el("p","read"); q.innerHTML=r.seg.map(function(s,i){ var t=typeof s==="string"?s:s[1+r.target[s[0]]]; return typeof s==="string"?t.replace(/(\S+)/g,'<span class="w" data-i="x">$1</span>'):'<span class="w" tabindex="0" role="button" data-i="'+i+'">'+t+'</span>'; }).join("");
    q.addEventListener("click",hit); q.addEventListener("keydown",function(e){ if(e.key==="Enter") hit(e); });
    function hit(e){ var w=e.target.closest(".w"); if(!w||end) return; n++; if (r.tap.hit.indexOf(+w.dataset.i)>=0){ end=true; w.classList.add("ok"); f2.say("ok","**Yes.** "+r.tap.why); mark("tap",n<=2,{q:r.tap.q,a:w.textContent,want:w.textContent,why:r.tap.why,tries:n}); if(n>2) again(rw); nextBtn(rw); } else { w.classList.add("no"); bad(); f2.say("no",n<2?"Not that one. "+(r.tap.hint||"Which word would you take out to make the news sound certain?"):"Not that one. Look at the words that the faders changed."); } }
    add(b,q,f2,rw); h.appendChild(b); }
}};

/* ================================================================ 3 · RUMOUR */
function tokens(s){ /* [[lie]] ((harmless|why)) */ var out=[], re=/\[\[(.+?)\]\]|\(\((.+?)\|(.+?)\)\)|(\S+)|(\s+)/g, m; while((m=re.exec(s))) out.push(m[1]!=null?{t:m[1],lie:1}:m[2]!=null?{t:m[2],fine:m[3]}:m[4]!=null?{t:m[4]}:{sp:m[5]}); return out; }
ENG.rumour = {items:function(){ return ["find","mend"]; }, play:function(r,h){
  var n=r.chain.length, tries=0, over=false, f=fbox(), row=el("div","row"), bad0=r.chain.findIndex(function(c){ return /\[\[/.test(c); });
  add(h,el("div","orig",'<b>What the source says</b><p class="read" style="margin:4px 0 0">'+md(r.src)+"</p>"));
  var W=700, s='<svg class="net" viewBox="0 0 700 84" aria-hidden="true">'; for (var i=0;i<n;i++){ var a=50+i*(600/n), b=50+(i+1)*(600/n); s+='<line class="e'+i+'" x1="'+a+'" y1="'+(i%2?58:26)+'" x2="'+b+'" y2="'+(i%2?26:58)+'" stroke="#B9C0CF" stroke-width="4"/>'; }
  for (i=0;i<=n;i++){ var x=50+i*(600/n), y=i%2?58:26; s+='<circle class="n'+i+'" cx="'+x+'" cy="'+y+'" r="17" fill="'+(i?"#B9C0CF":"#1F7A4A")+'"/><text x="'+x+'" y="'+(y+6)+'" text-anchor="middle" font-size="17" font-weight="700" fill="#fff">'+(i||"★")+"</text>"; } var net=svg(s+"</svg>");
  add(h,net,el("p","task","The story is passed on from phone to phone. Some changes are harmless. One breaks the meaning. Tap the words where it breaks."));
  var box=el("div"), shown=0; h.appendChild(box);
  function show(){ var i=shown++; var b=el("div","bub"); b.appendChild(el("span","who","Phone "+(i+1))); tokens(r.chain[i]).forEach(function(k){ if(k.sp){ b.appendChild(document.createTextNode(" ")); return; } var w=el("span","w",k.t,function(){ hit(w,k,i); }); w.tabIndex=0; w.setAttribute("role","button"); w.onkeydown=function(e){ if(e.key==="Enter") hit(w,k,i); }; b.appendChild(w); }); box.appendChild(b); net.querySelector(".n"+(i+1)).setAttribute("fill","#4A5570"); net.querySelector(".e"+i).setAttribute("stroke","#4A5570"); tone(300+i*40,.12); if (shown>=n) more.style.display="none"; }
  var more=el("button","b","Next phone",show);
  function hit(w,k,i){ if (over) return; tries++; if (k.lie) return found(true,w,i); w.classList.add(k.fine?"fine":"no"); if (tries>=4){ while(shown<n) show(); var x=null; box.querySelectorAll(".bub")[bad0].querySelectorAll(".w").forEach(function(q){ if (q.textContent===tokens(r.chain[bad0]).filter(function(t){return t.lie;})[0].t) x=q; }); return found(false,x,bad0); } bad(); f.say(k.fine?"hint":"no",(k.fine?"**Harmless.** "+k.fine:"Nothing wrong with « "+k.t+" »: the source says the same.")+(tries===2?" The break is at phone "+(bad0+1)+(shown<=bad0?" (not shown yet)":"")+".":"")); }
  function found(ok,w,i){ over=true; more.style.display="none"; while(shown<n) show(); w.classList.add("ok"); for (var j=0;j<=n;j++){ var c=j<=i?"#1F7A4A":"#C0342B"; net.querySelector(".n"+j).setAttribute("fill",c); if(j<n) net.querySelector(".e"+j).setAttribute("stroke",j<i?"#1F7A4A":"#C0342B"); } box.querySelectorAll(".bub").forEach(function(b,j){ if (j>i) b.classList.add("sick"); });
    f.say(ok?"ok":"hint",(ok?"**That is where it broke.** ":"**It broke at phone "+(i+1)+": « "+w.textContent+" ».** ")+r.why); mark("find",ok,{q:r.src,a:ok?w.textContent:"not found",want:w.textContent,why:r.why,tries:tries}); if(!ok) again(row);
    var d=el("div"); d.style.marginTop="16px"; add(d,el("p","task","Send a correction. Which words put the truth back?")); h.appendChild(d); choose(d,r.fix,function(k,o,t){ net.querySelectorAll("circle").forEach(function(c){ c.setAttribute("fill","#1F7A4A"); }); net.querySelectorAll("line").forEach(function(c){ c.setAttribute("stroke","#1F7A4A"); }); box.querySelectorAll(".sick").forEach(function(b){ b.classList.remove("sick"); }); box.querySelectorAll('.bub')[i].innerHTML='<span class="who">'+(ES?'Corregido':'Corrigé')+'</span>'+md(r.fixed); mark("mend",k,{q:"Correct the rumour: "+plain(r.chain[i]),a:o.t,want:o.t,why:o.why,tries:t}); if(!k) again(row); nextBtn(row); d.appendChild(row); }); }
  add(row,more); add(h,row,f); show(); show(); }};

/* ================================================================ 4 · HOUSE OF CARDS */
ENG.cards = {items:function(){ return ["fall","si"]; }, play:function(r,h){
  var tries=0, over=false, sel={}, f=fbox(), row=el("div","row"), T=el("div","tower"), need=[]; r.cards.forEach(function(c,i){ if(c.f) need.push(i); });
  add(h,el("p","task","Pull out the dark card. Which cards cannot stand without it? Tap them, then press the button."));
  var rows=Math.max.apply(null,r.cards.map(function(c){return c.r;})), hh=Math.floor(92/ (rows+1)); var N=[];
  r.cards.forEach(function(c,i){ var same=r.cards.filter(function(x){return x.r===c.r;}), k=same.indexOf(c), w=Math.min(31.5,96/same.length-1), off=(100-same.length*(w+1.2))/2;
    var b=el("button","kc"+(c.pull?" pull":""),'<span>'+(c.y?'<span class="y">'+c.y+'</span>':"")+md(c.t)+'</span>',function(){ if(over||c.pull) return; sel[i]=!sel[i]; b.classList.toggle("sel",!!sel[i]); b.setAttribute("aria-pressed",!!sel[i]); tone(sel[i]?420:330,.1); });
    b.style.cssText="left:"+(off+k*(w+1.2))+"%;width:"+w+"%;bottom:"+(c.r*(hh+2))+"%;height:"+hh+"%"; N.push(b); T.appendChild(b); });
  var ck=el("button","b p","Pull the card",function(){ if(over) return; tries++; var miss=need.filter(function(i){return !sel[i];}), extra=Object.keys(sel).filter(function(i){ return sel[i]&&need.indexOf(+i)<0; }), ok=!miss.length&&!extra.length;
    if (!ok&&tries<3){ bad(); f.say("no",(extra.length?"« "+plain(r.cards[extra[0]].t)+" » would stand: "+r.cards[extra[0]].w:"One more card falls. "+(r.hint||"Follow each card down: what made it possible?"))); return; }
    over=true; ck.disabled=true; var pull=r.cards.findIndex(function(c){return c.pull;}); N[pull].classList.add("out"); need.forEach(function(i,k){ var b=N[i]; b.classList.remove("sel"); b.style.setProperty("--d",(.35+k*.16)+"s"); b.style.setProperty("--r1",(k%2?7:-7)+"deg"); b.style.setProperty("--r2",(k%2?200:-240)+"deg"); b.style.setProperty("--tx",(k%2?60:-50)+"px"); b.classList.add("fall"); tone(240-k*25,.2,.35+k*.16,"square"); }); r.cards.forEach(function(c,i){ if(!c.pull&&!c.f) N[i].classList.add("right"); });
    f.say(ok?"ok":"hint",(ok?"**The rest stands.** ":"**This is what falls.** ")+r.why); mark("fall",ok,{q:"Without "+plain(r.cards[pull].t)+": what falls?",a:ok?need.map(function(i){return plain(r.cards[i].t);}).join(" ; "):"not yet",want:need.map(function(i){return plain(r.cards[i].t);}).join(" ; "),why:r.why,tries:tries}); if(!ok) again(row); si(); });
  add(row,ck); add(h,T,row,f);
  function si(){ var d=el("div"), p=el("p","read"), f2=fbox(), rw=el("div","row"), t=0, end=false; d.style.marginTop="16px"; add(d,el("p","task",md(ES?"Say what did not have to happen. Put the verbs in the right tense: **si + hubiera…, habría…**":"Say what did not have to happen. Put the verbs in the right tense: **si + plus-que-parfait, conditionnel passé**")));
    p.innerHTML=md(r.si.t).replace(/\{(\d)\}/g,function(_,i){ return '<input class="t" size="'+Math.max(14,r.si.a[i][0].length+3)+'" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="verb '+(+i+1)+'" placeholder="'+r.si.v[i]+'">'; });
    var In=p.querySelectorAll("input"); var c=el("button","b p",L.check,go2); In.forEach(function(x){ x.addEventListener("keydown",function(e){ if(e.key==="Enter"){ e.preventDefault(); go2(); } }); });
    function go2(){ if(end) return; var js=[].map.call(In,function(x,i){ return judge(x.value,r.si.a[i]); }); if (js.indexOf("empty")>=0){ f2.say("hint","Complete both verbs."); return; } In.forEach(function(x,i){ x.classList.toggle("ok",js[i]==="ok"); x.classList.toggle("no",js[i]!=="ok"); }); var ok=js.every(function(j){return j==="ok";});
      if (!ok&&js.indexOf("no")<0){ f2.say("hint","Nearly: the verbs are right. Check the accent."); return; } t++; if (ok||t>=3){ end=true; c.disabled=true; var given=[].map.call(In,function(x){return x.value;}).join(" ; "); if(!ok) In.forEach(function(x,i){ x.value=r.si.a[i][0]; }); f2.say(ok?"ok":"hint",(ok?"**Right.** ":"**The verbs that fit are now in place.** ")+(r.si.why||"")); mark("si",ok,{q:r.si.t.replace(/\{(\d)\}/g,function(_,i){return "("+r.si.v[i]+")";}),a:given,want:r.si.a.map(function(a){return a[0];}).join(" ; "),why:r.si.why,tries:t}); if(!ok) again(rw); nextBtn(rw); }
      else { bad(); f2.say("no",t===1?(js[0]!=="ok"?(ES?"After **si**, the unreal past: **hubiera** + participle.":"After **si**, the plus-que-parfait: **avait** or **était** + past participle."):(ES?"In the result: **habría** + participle.":"In the result: **aurait** or **serait** + past participle.")):(ES?"Auxiliary first: singular or plural? Then the participle.":"Auxiliary first: avoir or être, singular or plural? Then the participle, and its agreement.")); } }
    add(rw,c); add(d,p,rw,f2); h.appendChild(d); }
}};

/* ================================================================ 5 · THE TRIAL */
ENG.court = {items:function(){ return ["ev","plea","ev2"]; }, play:function(r,h){
  var C=G.works?G.works[S.work]:r.caseOf, pool=r.cards||C.cards, tries=0, over=false, f=fbox(), row=el("div","row");
  var sc=svg('<svg viewBox="0 0 150 120" aria-hidden="true"><g stroke="#4B3A55" stroke-width="5" fill="none"><path d="M75 14V104M48 108H102"/><g class="bm" style="transform-origin:75px 22px;transition:transform .9s cubic-bezier(.3,1.7,.5,1)"><path d="M20 22H130"/><path stroke-width="2" d="M20 22L6 66M20 22L34 66M130 22L116 66M130 22L144 66"/><path fill="#B8860B" stroke="none" d="M2 66h36a18 14 0 0 1-36 0zM112 66h36a18 14 0 0 1-36 0z"/></g></g></svg>'), bm=sc.querySelector(".bm"); bm.style.transform="rotate(-11deg)";
  var cl=el("div","claim","<small>"+(ES?"La acusación afirma":"L'accusation affirme")+"</small>"+md(r.claim)), top=el("div","court"); add(top,sc,cl);
  add(h,top,el("p","task","Which piece of evidence answers this claim? Play one card."));
  var hand=el("div","hand"); shuffle(Object.keys(pool)).forEach(function(k){ var c=pool[k], b=el("button","ev","<small>"+c.s+"</small>"+md(c.t),function(){ if(over) return; tries++; if (k===r.ev) return win(tries<=2,b); b.classList.add("no"); b.disabled=true; if (tries>=3) return win(false,hand.querySelector('[data-k="'+r.ev+'"]')); bad(); bm.style.transform="rotate(-16deg)"; f.say("no","**Overruled.** That card shows "+c.p+". "+(tries===1?r.hint||"It does not answer this claim.":"Look for a moment that shows the opposite of the claim.")); }); b.dataset.k=k; hand.appendChild(b); });
  add(h,hand,row,f);
  function win(ok,b){ over=true; b.classList.add("ok"); cl.appendChild(el("div","stamp",L.obj)); bm.style.transform="rotate(12deg)"; tone(110,.3,0,"square"); hand.querySelectorAll(".ev").forEach(function(x){ if(x!==b) x.style.display="none"; else x.disabled=true; });
    f.say(ok?"ok":"hint",(ok?"**Sustained.** ":"**This was the card to play.** ")+r.why); mark("ev",ok,{q:r.claim,a:ok?pool[r.ev].t:"another card",want:pool[r.ev].t,why:r.why,tries:tries}); if(!ok) again(row);
    plead(b); }
  /* step 2: build the sentence from pieces. Two pieces do not belong: one retells or goes wrong, one breaks the logic */
  function plead(b){ var d=el("div"), line=el("div","pline"), tray=el("div","row"), f2=fbox(), rw=el("div","row"), put=[], t=0, end=false, N=r.build.length;
    d.style.marginTop="16px"; add(d,el("p","task","Now plead. Build one sentence from "+N+" of these pieces. Two of them do not belong."),line,tray,rw,f2); h.appendChild(d); d.appendChild(row);
    var all=shuffle(r.build.map(function(x,i){ return {t:x,i:i}; }).concat(r.decoy.map(function(x){ return {t:x[0],why:x[1]}; })));
    all.forEach(function(x){ x.b=el("button","b pc",md(x.t),function(){ if(end||put.length>=N||put.indexOf(x)>=0) return; put.push(x); draw(); tone(320+put.length*50,.08); }); tray.appendChild(x.b); });
    function draw(cls){ line.innerHTML=""; for(var i=0;i<N;i++) (function(i){ var x=put[i], c=el(x?"button":"span","ps"+(cls&&x?" "+cls[i]:""),x?md(x.t):String(i+1),x?function(){ if(end) return; put.splice(i,1); draw(); }:null); line.appendChild(c); })(i); all.forEach(function(x){ x.b.style.display=put.indexOf(x)>=0?"none":""; }); }
    draw();
    rw.appendChild(el("button","b p",L.check,function(){ if(end) return; if(put.length<N){ f2.say("hint","Put "+N+" pieces in place first. Tap a placed piece to take it back."); return; } t++;
      var dec=put.filter(function(x){return x.why;})[0], ok=put.every(function(x,i){return x.i===i;});
      if(!ok&&t<3){ bad(); draw(put.map(function(x,i){return x.i===i?"ok":"no";})); f2.say("no",dec?"« "+plain(dec.t).replace(/[ ,.;:]+$/,"")+" » does not belong. "+dec.why:"These are the right pieces, in the wrong order. Look at the capital letter and the full stop."); return; }
      end=true; this.disabled=true; var given=put.map(function(x){return plain(x.t);}).join(" "), want=r.build.join(" "); put=r.build.map(function(x,i){ return all.filter(function(y){return y.i===i;})[0]; }); draw(put.map(function(){return "ok";})); tray.style.display="none"; var good1=ok&&t<=2;
      f2.say(ok?"ok":"hint",(ok?"**Well pleaded.** ":"**This is the plea.** ")+r.okw+(ok&&t>2?"<br>Found on try "+t+": play the round again to make it count.":"")); mark("plea",good1,{q:"Answer the claim: "+plain(r.claim),a:ok?want:given,want:want,why:r.okw,tries:t}); if(!good1) again(row); object(b); })); }
  /* step 3: the prosecution answers back, and a second piece of evidence is needed */
  function object(b){ var d=el("div"), f3=fbox(), hd=el("div","hand"), t=0, end=false; bm.style.transform="rotate(-9deg)"; d.style.marginTop="18px";
    add(d,el("div","claim back","<small>"+(ES?"La acusación replica":"L'accusation réplique")+"</small>"+md(r.obj)),el("p","task","The prosecution is not finished. Which second piece of evidence answers **this** objection?".replace(/\*\*(.+?)\*\*/,"<b>$1</b>")));
    shuffle(Object.keys(pool)).forEach(function(k){ if(k===r.ev) return; var c=pool[k], x=el("button","ev","<small>"+c.s+"</small>"+md(c.t),function(){ if(end) return; t++; var ok=k===r.ev2; if(!ok&&t<2){ x.classList.add("no"); x.disabled=true; bad(); f3.say("no","That card shows "+c.p+". Read the objection again: what exactly does it deny?"); return; }
        end=true; var w=hd.querySelector('[data-k="'+r.ev2+'"]'); w.classList.add("ok"); hd.querySelectorAll(".ev").forEach(function(y){ if(y!==w) y.style.display="none"; else y.disabled=true; }); bm.style.transform="rotate(14deg)"; if(ok) d.firstChild.appendChild(el("div","stamp",L.obj)); var one=ok&&t===1;
        f3.say(ok?"ok":"hint",(ok?"**Case closed.** ":"**This was the second card.** ")+r.why2+(ok&&!one?"<br>Found on try 2: play the round again to make it count.":"")); mark("ev2",one,{q:r.obj,a:ok?pool[r.ev2].t:c.t,want:pool[r.ev2].t,why:r.why2,tries:t}); if(!one) again(row); nextBtn(row); d.appendChild(row); }); x.dataset.k=k; hd.appendChild(x); });
    add(d,hd,f3); h.appendChild(d); }
}};

/* ================================================================ 6 · TELEGRAM */
function wc(s){ return (s.match(/[^\s.,;:!?«»—–()]+/g)||[]).length; }
ENG.telegram = {items:function(){ return ["send","press"]; }, play:function(r,h){
  var tries=0, over=false, f=fbox(), row=el("div","row"), cut={}, tot=r.ch.reduce(function(a,c){return a+wc(c[0]);},0); if (!r.max) r.max=r.ch.reduce(function(a,c){return a+(c[1]?wc(c[0]):0);},0)+3;
  add(h,el("p","task","Every word costs money. Tap the words you can do without. Keep the essentials: "+r.keys.length+" key ideas in "+r.max+" words or fewer."));
  var p=el("div","tele"), cn=el("div","cnt",'<span class="n"></span><span class="bar"><i></i></span>');
  function cost(){ return r.ch.reduce(function(a,c,i){return a+(cut[i]?0:wc(c[0]));},0); }
  function paint(){ var c=cost(); cn.querySelector(".n").textContent=c+" words / "+r.max; cn.querySelector("i").style.width=Math.min(100,100*c/tot)+"%"; cn.classList.toggle("good",c<=r.max); }
  r.ch.forEach(function(c,i){ var s=el("span","ch",c[0],function(){ if(over) return; cut[i]=!cut[i]; s.classList.toggle("cut",cut[i]); s.classList.remove("bleed"); s.setAttribute("aria-pressed",!!cut[i]); paint(); tone(cut[i]?700:500,.05,0,"square"); }); s.tabIndex=0; s.setAttribute("role","button"); s.onkeydown=function(e){ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); s.click(); } }; c.n=s; add(p,s,document.createTextNode(" ")); });
  var ck=el("button","b p",L.send,function(){ if(over) return; var lost=r.ch.map(function(c,i){return c[1]&&cut[i]?i:-1;}).filter(function(i){return i>=0;}), c=cost(); if (c>r.max&&!lost.length&&tries<4){ tries+=.5; f.say("hint","Still "+(c-r.max)+" word"+(c-r.max>1?"s":"")+" too many. "+(tries>=1?"Look for: "+r.look:"What would the reader never miss?")); return; } tries=Math.floor(tries)+1;
    if (lost.length&&tries<3){ bad(); r.ch[lost[0]].n.classList.add("bleed"); f.say("no","**The message is broken.** Your reader now thinks: "+r.ch[lost[0]][2]); return; }
    var ok=!lost.length&&c<=r.max; over=true; ck.disabled=true; if(!ok) r.ch.forEach(function(c,i){ cut[i]=!c[1]; c.n.classList.toggle("cut",!c[1]); c.n.classList.remove("bleed"); }); paint(); r.ch.forEach(function(c,i){ if(cut[i]) c.n.style.display="none"; }); tone(880,.07,0,"square"); tone(880,.07,.12,"square"); tone(880,.2,.24,"square");
    f.say(ok?"ok":"hint",(ok?"**Delivered in "+cost()+" words instead of "+tot+".** ":"**This telegram says it all.** ")+"The key ideas: "+r.keys.join(" ; ")+"."); var short=r.ch.filter(function(c,i){return !cut[i];}).map(function(c){return c[0];}).join(" "); mark("send",ok,{q:"Cut to "+r.max+" words: "+r.ch.map(function(c){return c[0];}).join(" ").slice(0,90)+"…",a:ok?short:"not yet",want:r.ch.filter(function(c){return c[1];}).map(function(c){return c[0];}).join(" "),why:r.keys.join(" ; "),tries:tries}); if(!ok) again(row);
    var d=el("div"); d.style.marginTop="16px"; add(d,el("p","task",md("Save even more. Which single word says « **"+r.press.t+"** »?"))); h.appendChild(d); choose(d,r.press.o,function(k,o,t){ mark("press",k,{q:"One word for « "+r.press.t+" »",a:o.t,want:o.t,why:o.why,tries:t}); if(!k) again(row); nextBtn(row); d.appendChild(row); }); });
  add(row,ck,el("button","b","Put everything back",function(){ if(over)return; cut={}; r.ch.forEach(function(c){ c.n.classList.remove("cut","bleed"); }); paint(); })); add(h,p,cn,row,f); paint(); }};

/* ================================================================ 7 · THE MONSTER */
var MON='<svg viewBox="0 0 220 300" aria-hidden="true"><g class="bod"><rect class="part" data-p="3" x="66" y="226" width="30" height="58" rx="8"/><rect class="part" data-p="3" x="124" y="226" width="30" height="58" rx="8"/><path class="part" data-p="2" d="M52 128L20 200l20 10 26-52zM168 128l32 72-20 10-26-52z"/><rect class="part" data-p="1" x="52" y="122" width="116" height="108" rx="14"/><path d="M110 128v96M98 146h24M98 168h24M98 190h24" stroke="#3B4357" stroke-width="3"/><rect class="part" data-p="0" x="64" y="24" width="92" height="94" rx="16"/><path d="M64 44h92V34a12 12 0 0 0-12-12H76a12 12 0 0 0-12 12z" fill="#2B2233"/><path d="M76 58h28M116 58h28" stroke="#3B4357" stroke-width="4"/><g class="eyes"><path d="M80 70h18M122 70h18" stroke="#3B4357" stroke-width="4"/></g><path class="mo" d="M88 98h44" stroke="#3B4357" stroke-width="4" fill="none"/><path d="M56 78h8M156 78h8" stroke="#737A8C" stroke-width="12"/><path d="M134 36l12 20M132 48l14-4" stroke="#8A4A44" stroke-width="3"/></g></svg>';
function lev(a,b){ var p=[],i,j; for(j=0;j<=b.length;j++) p[j]=j; for(i=1;i<=a.length;i++){ var q=[i]; for(j=1;j<=b.length;j++) q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1)); p=q; } return p[b.length]; }
/* one faulty translation, no options: find the diseased pieces, rewrite them. Which pieces are faulty changes every time. */
ENG.monster = {items:function(){ return ["find","fix"]; }, play:function(r,h){
  var n=r.ch.length, over=false, zaps=0, cuts=0, shown=0, fixOk=true, f=fbox(), row=el("div","row"), lab=el("div","lab"), left=el("div"), right=el("div"), m=svg(MON), tx=el("p","read cut"), ops=el("div");
  var k=[1,2,2,3,3,4][Math.floor(Math.random()*6)], sick=shuffle(r.ch.map(function(c,i){return i;})).slice(0,Math.min(k,n));
  var P=r.ch.map(function(c,i){ var x=sick.indexOf(i)>=0?c.bad[Math.floor(Math.random()*c.bad.length)]:null; return {c:c,sick:!!x,why:x?x[1]:"",v:x?x[0]:c.ok,st:"idle"}; });
  add(h,el("p","read",md(r.src)),el("p","task","A machine has translated this. Some parts are healthy, some are not, and it will not say how many. Tap what is wrong, then rewrite it."));
  left.appendChild(m); add(right,tx,ops); add(lab,left,right);
  function parts(i){ return m.querySelectorAll('[data-p="'+Math.min(3,Math.floor(i*4/n))+'"]'); }
  function draw(){ tx.innerHTML=""; P.forEach(function(p,i){ var g=el("span","pg "+p.st); p.v.split(" ").forEach(function(w){ var x=el("span","w",w,function(){ tap(i); }); x.tabIndex=0; x.setAttribute("role","button"); x.onkeydown=function(e){ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); tap(i); } }; g.appendChild(x); g.appendChild(document.createTextNode(" ")); }); g.dataset.i=i; if(p.sick) g.dataset.s=1; tx.appendChild(g); }); }
  function tap(i){ var p=P[i]; if(over||p.st!=="idle") return; if(!p.sick){ cuts++; p.st="well"; draw(); bad(); f.say("no","That part is healthy. Leave it alone."+(cuts===2?" One more healthy cut and « finding the errors » will not count.":"")); return; } p.st="open"; draw(); tone(240,.12); f.say("hint","Yes, something is wrong there. Rewrite that piece."); open(p,i); }
  function open(p,i){ var d=el("div","op"), t=el("textarea","t"), g=fbox(), t0=0, rw=el("div","row"); t.rows=1; t.style.minHeight="48px"; t.value=p.v; t.setAttribute("aria-label","Rewrite: "+p.v); t.setAttribute("spellcheck","false"); add(d,t,rw,g); ops.appendChild(d);
    function done(ok,msg){ p.v=ok?t.value.trim().replace(/\s+/g," "):p.c.ok; p.st=ok?"fixed":"given"; if(!ok||t0>2) fixOk=false; p.a=t.value.trim(); d.remove(); draw(); f.say(ok?"ok":"hint",msg); }
    var ck=el("button","b p",L.check,function(){ var v=norm(t.value); if(!v) return; t0++; if(new RegExp("^(?:"+p.c.re+")$").test(v)){ tone(660,.15); done(true,"**Healed.** "+p.why); return; } bad(); if(t0>=3){ done(false,"**A healthy version:** « "+p.c.ok.replace(/[,.]$/,"")+" ». "+p.why+" If yours means exactly the same, ask your teacher: the machine only knows the usual versions."); return; }
      g.say("no",(lev(v,norm(p.c.ok))<=2?"Nearly. Check the spelling. ":t0===1?"":"The French says: « ".replace("French",ES?"Spanish":"French")+plain(p.c.s).replace(/[,.]$/,"")+" ». ")+p.why); }); rw.appendChild(ck); t.onkeydown=function(e){ if(e.key==="Enter"&&!e.shiftKey){ e.preventDefault(); ck.click(); } }; try{ t.focus({preventScroll:true}); }catch(e){} }
  var z=el("button","b p","⚡ "+L.zap,function(){ if(over) return; if(P.some(function(p){return p.st==="open";})){ f.say("hint","Finish the piece you have opened first."); return; } zaps++; m.classList.remove("zap"); void m.getBoundingClientRect(); m.classList.add("zap"); tone(90,.4,0,"sawtooth"); var leftOver=P.filter(function(p){return p.sick&&p.st==="idle";});
    if(leftOver.length&&zaps<3){ bad(); f.say("no","**It twitches, and falls back.** Something in there is still wrong. "+(zaps===1?"Read the original again, one piece at a time.":"Check the small words: tense, who does what, false friends.")); return; }
    over=true; z.disabled=true; leftOver.forEach(function(p){ shown++; fixOk=false; p.old=p.v; p.st="given"; p.v=p.c.ok; }); draw(); P.forEach(function(p,i){ parts(i).forEach(function(x){ x.classList.add("live"); }); }); leftOver.forEach(function(p){ parts(P.indexOf(p)).forEach(function(x){ x.classList.remove("live"); x.classList.add("bad"); }); });
    var fo=!shown&&cuts<3, full=r.ch.map(function(c){return c.ok;}).join(" "), errs=P.filter(function(p){return p.sick;});
    if(!shown){ m.querySelector(".bod").classList.add("up"); m.querySelector(".eyes").innerHTML='<circle cx="89" cy="70" r="9" fill="#fff" stroke="#3B4357" stroke-width="3"/><circle cx="131" cy="70" r="9" fill="#fff" stroke="#3B4357" stroke-width="3"/><circle cx="91" cy="71" r="4"/><circle cx="133" cy="71" r="4"/>'; m.querySelector(".mo").setAttribute("d","M84 94q26 20 52 0"); }
    f.say(shown?"hint":"ok",(shown?"**You missed "+shown+".** "+leftOver.map(function(p){return "« "+p.old.replace(/[,.]$/,"")+" »: "+p.why;}).join("<br>")+"<br>":"**It's alive.** ")+"One good translation: « "+full+" »<br>"+r.why);
    mark("find",fo,{q:r.src,a:shown?"missed "+shown:cuts>2?"cut "+cuts+" healthy parts":"all found",want:"Errors: "+errs.map(function(p){return p.c.s+" → "+p.c.ok;}).join(" ; "),why:r.why,tries:zaps});
    mark("fix",fixOk,{q:r.src,a:P.map(function(p){return p.st==="given"?(p.a||p.old||""):p.v;}).join(" "),want:full,why:r.why,tries:1});
    if(!(fo&&fixOk)) again(row); else row.appendChild(el("button","b ag","New errors, same sentence",function(){ go(cur); })); nextBtn(row); });
  add(row,z); add(h,lab,row,f); draw();
}};

/* ================================================================ 8 · THE LOOM */
var TH=["#C0342B","#2B4C9B","#B8860B","#1F7A4A","#7A3E9D","#D0662B","#0E7C86","#A03060","#5B6B1E","#4A5570"];
ENG.loom = {items:function(){ return ["weave","type"]; }, play:function(r,h){
  var act=null, snaps=0, done=0, f=fbox(), row=el("div","row"), box=el("div","loom"), top=el("div","lr"), bot=el("div","lr"), sv=document.createElementNS("http://www.w3.org/2000/svg","svg"), lines=[];
  var cloth=el("div","cloth"); (S.cloth||[]).forEach(function(c){ cloth.appendChild(strip(c)); }); h.appendChild(cloth);
  add(h,el("p","task","Tie each English piece to its "+(ES?"Spanish":"French")+" partner: tap one, then the other. A piece with no partner goes to the knot."));
  var groups=[]; r.en.concat(r.tl).forEach(function(x){ if(x[1]&&groups.indexOf(x[1])<0) groups.push(x[1]); }); var total=groups.length+r.en.concat(r.tl).filter(function(x){return !x[1];}).length;
  function mk(x,side){ var b=el("button","chip",x[0],function(){ if(b.dn) return; if(act&&act.side!==side) return tie(act,b); if(act) act.classList.remove("act"); act=act===b?null:b; if(act) b.classList.add("act"); }); b.g=x[1]; b.side=side; b.why=x[2]; return b; }
  r.en.forEach(function(x){ top.appendChild(mk(x,0)); }); r.tl.forEach(function(x){ bot.appendChild(mk(x,1)); });
  var kn=el("button","b","🪢 "+L.alone,function(){ if(!act){ f.say("hint","Tap a piece first, then the knot."); return; } if(!act.g){ var a=act; a.dn=true; a.classList.remove("act"); a.classList.add("done"); a.style.borderStyle="dashed"; act=null; done++; tone(440,.15); f.say("ok","**"+a.textContent+"**: "+(a.why||"no partner on the other side.")); end(); } else snap(act); });
  function snap(a){ snaps++; a.classList.remove("act"); a.classList.add("shake"); setTimeout(function(){a.classList.remove("shake");},400); act=null; bad(); f.say("no","The thread snaps. Those two do not carry the same meaning."); }
  function tie(a,b){ if(a.g&&a.g===b.g){ var c=TH[groups.indexOf(a.g)%TH.length]; [a,b].forEach(function(x){ x.dn=true; x.classList.remove("act"); x.classList.add("done"); x.style.borderColor=c; }); var ln=document.createElementNS("http://www.w3.org/2000/svg","path"); ln.setAttribute("fill","none"); ln.setAttribute("stroke",c); ln.setAttribute("stroke-width","5"); ln.setAttribute("stroke-linecap","round"); sv.appendChild(ln); lines.push([ln,a.side?b:a,a.side?a:b]); draw(); act=null; done++; tone(300+done*50,.18); end(); } else snap(a); }
  function draw(){ var o=box.getBoundingClientRect(); lines.forEach(function(q){ var a=q[1].getBoundingClientRect(), b=q[2].getBoundingClientRect(), x1=a.left+a.width/2-o.left, y1=a.bottom-o.top, x2=b.left+b.width/2-o.left, y2=b.top-o.top, my=(y1+y2)/2; q[0].setAttribute("d","M"+x1+" "+y1+"C"+x1+" "+my+" "+x2+" "+my+" "+x2+" "+y2); }); }
  addEventListener("resize",draw); add(box,top,el("div","gap"),bot,sv); add(row,kn); add(h,box,row,f);
  function strip(c){ var d=el("div"); for (var k=0;k<3;k++) c.forEach(function(x){ var i=el("i"); i.style.background=TH[x%TH.length]; d.appendChild(i); }); return d; }
  function end(){ if(done<total) return; kn.style.display="none"; var ok=snaps<=2, pat=r.tl.map(function(x){ return x[1]?groups.indexOf(x[1]):9; }); S.cloth=S.cloth||[]; if((S.woven||[]).indexOf(cur)<0){ S.woven=(S.woven||[]).concat(cur); S.cloth.push(pat); cloth.appendChild(strip(pat)); save(); }
    f.say("ok","**Woven.** "+r.why); mark("weave",ok,{q:"Match the pieces: "+r.en.map(function(x){return x[0];}).join(" "),a:ok?"woven":snaps+" broken threads",want:r.tl.map(function(x){return x[0];}).join(" "),why:r.why,tries:1}); if(!ok) again(row);
    var d=el("div"), p=el("p","task","Now cover the "+(ES?"Spanish":"French")+" and write the sentence yourself."), t=el("input","t"), f2=fbox(), rw=el("div","row"), n=0, over=false; d.style.marginTop="14px"; t.style.width="100%"; t.setAttribute("autocomplete","off"); t.spellcheck=false; t.setAttribute("aria-label","your translation");
    var c=el("button","b p",L.check,chk), sh=el("button","b","Hide the pieces",function(){ var hid=bot.style.visibility==="hidden"; bot.style.visibility=hid?"":"hidden"; sv.style.visibility=hid?"":"hidden"; sh.textContent=hid?"Hide the pieces":"Show the pieces again"; }); bot.style.visibility="hidden"; sv.style.visibility="hidden"; sh.textContent="Show the pieces again"; t.addEventListener("keydown",function(e){ if(e.key==="Enter"){ e.preventDefault(); chk(); } });
    function chk(){ if(over) return; var j=judge(t.value,r.ans); if(j==="empty") return; if(j==="accent"){ f2.say("hint","Every word is right. One accent is missing or wrong."); return; } n++; if(j==="ok"||n>=3){ over=true; c.disabled=true; f2.say(j==="ok"?"ok":"hint",(j==="ok"?"**Right.** ":"**Answer:** ")+r.ans[0]); mark("type",j==="ok",{q:r.en.map(function(x){return x[0];}).join(" "),a:t.value,want:r.ans[0],why:r.why,tries:n}); bot.style.visibility=""; sv.style.visibility=""; sh.style.display="none"; if(j!=="ok") again(rw); nextBtn(rw); }
      else { bad(); var w=norm(t.value).split(" "), best=r.ans[0], bs=-1; r.ans.forEach(function(a){ var k=norm(a).split(" ").filter(function(x){return w.indexOf(x)>=0;}).length; if(k>bs){bs=k;best=a;} }); var ex=w.filter(function(x){ return norm(best).split(" ").indexOf(x)<0; })[0], ms=norm(best).split(" ").filter(function(x){return w.indexOf(x)<0;}); f2.say("no",ex?"Look again at « **"+ex+"** »."+(n>1&&ms[0]?" Think of « "+ms[0].charAt(0)+"… ».":""):ms.length?"A word is missing, before the end or in the middle: « "+ms[0].charAt(0)+"… ».":"The words are right, the order is not."); } }
    add(rw,c,sh); add(d,p,t,rw,f2); h.appendChild(d); t.focus({preventScroll:true}); }
}};

/* ================================================================ 9 · THE MOBILE */
ENG.mobile = {items:function(){ return ["bal"]; }, play:function(r,h){
  var tries=0, over=false, f=fbox(), row=el("div","row"), M=el("div","mob"), beam=el("div","beam"), n=r.w.length, P=[], ang=0, vel=0, tgt=0, raf=0;
  add(h,el("p","task","The red word has just changed. Turn the other plates until the sentence is right again, then let go. Not every plate has to change."),el("p","meta",md("Before: « "+r.before+" »")));
  M.appendChild(el("div","cord")); M.appendChild(beam);
  r.w.forEach(function(w,i){ var g=el("div","hang"), st=el("div","st"), can=Array.isArray(w), b=el("button","pl"+(can?" can":i===r.trig?" trig":""),can?w[0]:w); st.style.height=[34,92,150][i%3]+"px"; g.style.left=(n===1?50:100*(i+.5)/n)+"%"; add(g,st,b); g.b=b; g.i=0; if(can) b.addEventListener("click",function(){ if(over) return; g.i=(g.i+1)%w.length; b.textContent=w[g.i]; b.classList.remove("heavy"); vel+=(i-(n-1)/2)*.25; run(); tone(380+i*30,.08); }); else b.tabIndex=-1; beam.appendChild(g); P.push(g); });
  function lay(){ P.forEach(function(g){ g.style.marginLeft=(-g.offsetWidth/2)+"px"; var bw=beam.offsetWidth, x=g.offsetLeft, w=g.offsetWidth; if(x<-14) g.style.marginLeft=(-g.offsetWidth/2-x-10)+"px"; if(x+w>bw+14) g.style.marginLeft=(-g.offsetWidth/2-(x+w-bw-10))+"px"; }); }
  function step(){ vel+=(tgt-ang)*.03; vel*=.955; ang+=vel; beam.style.transform="rotate("+ang.toFixed(2)+"deg)"; P.forEach(function(g,i){ g.style.transform="rotate("+(-ang+vel*2.2*(1+i%3*.4)).toFixed(2)+"deg)"; }); lay(); if(Math.abs(vel)+Math.abs(tgt-ang)>.03&&document.contains(M)) raf=requestAnimationFrame(step); else raf=0; } function run(){ if(!raf) raf=requestAnimationFrame(step); }
  var ck=el("button","b p",L.drop,function(){ if(over) return; tries++; var wr=[]; r.w.forEach(function(w,i){ if(Array.isArray(w)&&w[P[i].i]!==r.sol[i]) wr.push(i); }); var ok=!wr.length;
    if(!ok&&tries<3){ tgt=Math.max(-11,Math.min(11,wr.reduce(function(a,i){return a+(i-(n-1)/2);},0)*4||6)); wr.forEach(function(i){ if(tries>1) P[i].b.classList.add("heavy"); }); run(); bad(); f.say("no",tries===1?wr.length+" plate"+(wr.length>1?"s are":" is")+" still too heavy. "+r.hint:"The red plates pull it down."); return; }
    over=true; ck.disabled=true; tgt=0; vel+=1.1; run(); var given=r.w.map(function(w,i){return Array.isArray(w)?w[P[i].i]:w;}).join(" "); r.w.forEach(function(w,i){ if(Array.isArray(w)){ P[i].b.textContent=r.sol[i]; P[i].b.classList.remove("heavy"); P[i].b.classList.add("good"); } }); lay(); var full=r.w.map(function(w,i){return Array.isArray(w)?r.sol[i]:w;}).join(" ").replace(/' /g,"'"); f.say(ok?"ok":"hint",(ok?"**In balance.** ":"**Balanced for you.** ")+"« "+full+" »<br>"+r.why); mark("bal",ok,{q:r.before+" → "+r.w[r.trig]+" …",a:given.replace(/' /g,"'"),want:full,why:r.why,tries:tries}); if(!ok) again(row); nextBtn(row); });
  add(row,ck); add(h,M,row,f); requestAnimationFrame(function(){ lay(); vel=1.2; tgt=5; run(); }); addEventListener("resize",lay); }};

/* ================================================================ 10 · THE CHAMELEON */
var CC=["#E0702B","#1E88A8","#8E44AD"], CH='<svg viewBox="0 0 330 190" aria-hidden="true"><path d="M10 150H320" stroke="#7B5B3A" stroke-width="11" stroke-linecap="round"/><path d="M262 150c18 2 24 10 40 6" stroke="#7B5B3A" stroke-width="6" fill="none"/><g class="skin" fill="#7FA65A"><path d="M92 120c-34 4-52 20-52 40 0 15 12 24 24 24s20-9 20-18-7-14-14-14-11 5-11 10" fill="none" stroke="#7FA65A" stroke-width="13" stroke-linecap="round" class="tail"/><path d="M80 118C84 66 140 44 190 58c12-20 34-26 46-22 6 10 6 20 2 28 22 6 40 22 44 34-4 12-26 20-52 20-22 18-122 26-150 0z"/><path d="M118 122l-8 26h16l8-24zM206 120l6 28h16l-8-32z"/></g><circle cx="238" cy="78" r="17" fill="#fff" opacity=".92"/><circle class="pu" cx="242" cy="78" r="7" fill="#1A2440"/><path d="M232 104q26 6 48-4" stroke="#1A2440" stroke-width="3" fill="none"/><path class="to" d="M278 100L278 100" stroke="#D8485F" stroke-width="6" stroke-linecap="round"/></svg>';
ENG.chameleon = {items:function(){ return ["word","sense"]; }, play:function(r,h){
  var shown=1, tries=0, over=false, f=fbox(), row=el("div","row"), box=el("div","cam"), c=svg(CH), sb=el("div"), GAP="______", a0=[].concat(r.a);
  function col(x){ c.querySelector(".skin").setAttribute("fill",x); c.querySelector(".tail").setAttribute("stroke",x); } box.appendChild(c);
  add(h,box,el("p","task","One word fits every sentence, but it changes meaning each time. Find it in as few sentences as you can."),sb);
  function paint(){ sb.innerHTML=""; for (var i=0;i<shown;i++){ var d=el("div","sen",md(r.s[i][0]).replace("___",over?"<b style='color:"+CC[i]+"'>"+(r.s[i][2]||a0[0])+"</b>":GAP)); if(over) d.style.borderColor=CC[i]; sb.appendChild(d); } }
  paint(); var t=el("input","t"), ck=el("button","b p",L.check,chk), more=el("button","b","Show me another sentence",function(){ shown=Math.min(r.s.length,shown+1); paint(); col(CC[shown-1]); if(shown===r.s.length) more.style.display="none"; tone(500,.1); }); t.setAttribute("autocomplete","off"); t.spellcheck=false; t.setAttribute("aria-label","the word"); t.addEventListener("keydown",function(e){ if(e.key==="Enter"){ e.preventDefault(); chk(); } });
  function chk(){ if(over) return; var v=t.value.replace(/^\s*(le|la|les|l'|l’|un|une|des|el|los|las|una|unos|unas)\s+/i,"").replace(/^l['’]/i,""), j=judge(v,a0); if(j==="empty") return; if(j==="accent") j="ok"; tries++;
    if(j==="ok"||tries>=4){ over=true; var ok=j==="ok"; t.disabled=true; ck.style.display=more.style.display="none"; t.className="t "+(ok?"ok":"no"); var used=shown; shown=r.s.length; paint(); col(CC[0]); c.querySelector(".to").setAttribute("d","M278 100Q305 84 322 60"); setTimeout(function(){ c.querySelector(".to").setAttribute("d","M278 100L278 100"); },600); f.say(ok?"ok":"hint",(ok?"**Caught"+(used===1?" with a single sentence":"")+": "+a0[0]+".**":"**The word is « "+a0[0]+" ».**")); mark("word",ok,{q:r.s.map(function(s){return plain(s[0]).replace("___","…");}).join(" / "),a:t.value,want:a0[0],why:r.s.map(function(s){return s[1];}).join(" ; "),tries:tries}); if(!ok) again(row); sense(0,0); }
    else { bad(); if(shown<r.s.length){ shown++; paint(); col(CC[shown-1]); if(shown===r.s.length) more.style.display="none"; f.say("no",(r.near&&r.near[bare(v)]?r.near[bare(v)]:"« "+v+" » does not fit them all.")+" Here is another sentence."); } else f.say("no",(r.near&&r.near[bare(v)]?r.near[bare(v)]+" ":"")+"It starts with « **"+a0[0].slice(0,tries>2?3:1)+"…** », "+a0[0].length+" letters."); } }
  add(row,t,ck,more); add(h,row,f);
  function sense(i,miss){ var d=h.querySelector(".sns")||el("div","sns"); h.appendChild(d); d.innerHTML=""; d.style.marginTop="14px"; if(i>=r.s.length){ var f3=fbox(), rw=el("div","row"); add(d,rw,f3); f3.say("ok","**Same word, "+r.s.length+" lives.** "+r.why); mark("sense",miss<=1,{q:"The meanings of « "+a0[0]+" »",a:miss<=1?"matched":miss+" slips",want:r.s.map(function(s){return s[1];}).join(" ; "),why:r.why,tries:1}); if(miss>1) again(rw); nextBtn(rw); return; }
    col(CC[i]); sb.querySelectorAll(".sen").forEach(function(s,k){ s.style.opacity=k===i?1:.45; }); var rw2=el("div","row"), f2=fbox(); add(d,el("p","task","What does it mean in sentence "+(i+1)+"?"),rw2,f2); shuffle(r.s.map(function(s){return s[1];})).forEach(function(m){ rw2.appendChild(el("button","b",m,function(){ if(m===r.s[i][1]){ this.classList.add("ok"); tone(600+i*80,.15); setTimeout(function(){ sense(i+1,miss); if(i+1>=r.s.length) sb.querySelectorAll(".sen").forEach(function(s){s.style.opacity=1;}); },450); } else { miss++; this.classList.add("no"); this.disabled=true; f2.say("no","That is its meaning in another sentence."); bad(); } })); }); }
}};

/* ================================================================ 11 · THE DUEL */
function fencer(x,flip,c){ return '<g class="fen f'+(flip?1:0)+'"><g transform="translate('+x+' 0)'+(flip?" scale(-1 1)":"")+'"><circle cx="0" cy="34" r="15" fill="'+c+'"/><path d="M-9 28h20v12h-20z" fill="#20242F" opacity=".55"/><path d="M-12 50h22l8 40h-38z" fill="'+c+'"/><path d="M-14 88l-22 40M8 88l26 22 4 18" stroke="'+c+'" stroke-width="12" stroke-linecap="round" fill="none"/><path d="M6 60l34 0" stroke="'+c+'" stroke-width="9" stroke-linecap="round"/><path d="M40 60h70" stroke="#5b6377" stroke-width="3"/><circle cx="42" cy="60" r="7" fill="#B8860B"/><path d="M-10 58l-22-16" stroke="'+c+'" stroke-width="8" stroke-linecap="round"/></g></g>'; }
ENG.duel = {items:function(){ return ["weak","rip"]; }, play:function(r,h){
  var tries=0, over=false, f=fbox(), row=el("div","row"), sc=svg('<svg class="piste" viewBox="0 0 700 150" aria-hidden="true"><path d="M20 134H680" stroke="#C9B68A" stroke-width="12"/><path d="M350 128v12M190 128v12M510 128v12" stroke="#fff" stroke-width="4"/>'+fencer(200,0,"#2B4C9B")+fencer(500,1,"#8C2F28")+'<circle class="lg" cx="40" cy="26" r="13" fill="#D9DCE4"/><circle class="lr2" cx="660" cy="26" r="13" fill="#D9DCE4"/></svg>');
  function mv(a,b){ sc.querySelector(".f0").style.transform="translateX("+a+"px)"; sc.querySelector(".f1").style.transform="translateX("+b+"px)"; } mv(-10,-40);
  add(h,sc,el("p","meta",md(r.stim)),el("p","task","Your opponent attacks. Every bad argument has a weak word. Tap it."));
  var at=el("div","att"); tokens(r.att).forEach(function(k){ if(k.sp){ at.appendChild(document.createTextNode(" ")); return; } var w=el("span","w",k.t,function(){ hit(w,k); }); w.tabIndex=0; w.setAttribute("role","button"); w.onkeydown=function(e){ if(e.key==="Enter") hit(w,k); }; if(k.lie) w.dataset.x=1; at.appendChild(w); }); add(h,at); if(voice()) h.appendChild(el("button","b","🔊 "+(ES?"Escuchar":"Écouter"),function(){ say(plain(r.att)); })); add(h,row,f);
  function hit(w,k){ if(over) return; tries++; var ok=!!k.lie; if(!ok&&tries<3){ w.classList.add("no"); mv(-60,-70); bad(); f.say("no",tries===1?"That word is solid. "+(r.hint||"Look for the word that claims too much."):"Look for a word that means « all », « always », « only » or « because »."); return; } over=true; if(!ok) w=at.querySelector("[data-x]"); w.classList.add("ok"); mv(60,-10); sc.querySelector(".lg").setAttribute("fill",ok?"#2FA765":"#D9DCE4"); f.say(ok?"ok":"hint",(ok?"**Parried.** ":"**The weak word was « "+w.textContent+" ».** ")+r.why); mark("weak",ok,{q:r.att,a:ok?w.textContent:"another word",want:w.textContent,why:r.why,tries:tries}); if(!ok) again(row);
    strike(); }
  /* step 2: answer aloud in twenty seconds. The recording stays in this page's memory and disappears with the round. */
  function strike(){ var d=el("div"), bar=el("div","tbar","<i></i>"), rw=el("div","row"), f2=fbox(), au=el("div"), help=el("details",null,"<summary>Help: three things to say</summary><p class='meta'>"+md("1. Concede: **"+r.say[0]+"** · 2. Turn: **"+r.say[1]+"** · 3. Prove it with your fact.")+"</p>"), wrote=false;
    d.style.marginTop="18px"; add(d,el("p","task","Now answer him aloud. You have 20 seconds: concede, turn, prove."),el("p","ammo",md("**"+(ES?"Tu munición":"Tes munitions")+"** · "+r.ammo)),help,bar,rw,f2,au); h.appendChild(d);
    var go1=el("button","b p",(canMic()?"🎤 ":"⏱ ")+"Face him: 20 seconds",start), stop=el("button","b","I have finished",function(){ if(fin) fin(); }), skip=el("button","b","I can't speak here",function(){ go1.style.display=skip.style.display="none"; f2.say("hint","Say it in your head at speaking speed, then write it."); write(); }), fin=null; stop.style.display="none"; add(rw,go1,stop,skip);
    function start(){ go1.style.display=skip.style.display="none"; au.innerHTML=""; f2.className="fb"; f2.innerHTML=""; mic(function(rec){ f2.say("hint",(rec?"**He attacks.** The microphone opens when he stops.":"**He attacks.** No microphone here: say your answer to a partner or to the wall. It still counts as training.")); mv(-60,-70); say(r.attp||plain(r.att),function(){ if(!d.isConnected){ if(rec) rec.kill(); return; } run(rec); }); }); }
    function run(rec){ var T=20, t0=Date.now(), iv, end=false, i=bar.querySelector("i"); mv(60,-10); stop.style.display=""; if(rec) rec.go(); f2.say("hint",rec?"**Recording. Speak!**":"**Speak!**"); 
      fin=function(){ if(end) return; end=true; clearInterval(iv); i.style.width="0"; stop.style.display="none"; mv(150,40); sc.querySelector(".lg").setAttribute("fill","#2FA765"); if(rec) rec.stop(function(url){ if(url){ au.innerHTML=""; var a=el("audio"); a.controls=true; a.src=url; add(au,el("p","meta","Listen to yourself. Did you concede, turn and prove? Nobody else can hear this: it is not saved or sent."),a); } }); go1.textContent=(rec?"🎤 ":"⏱ ")+"Once more, better"; go1.style.display=""; f2.say("ok","**Touché.** "+(rec?"Play it back, then write down your best version.":"Now write down your best version.")); write(); };
      iv=setInterval(function(){ if(!d.isConnected){ clearInterval(iv); if(rec) rec.kill(); return; } var z=T-(Date.now()-t0)/1000; i.style.width=Math.max(0,100*z/T)+"%"; if(z<=0) fin(); },100); }
    /* step 3: write the best version. The three ingredients are checked; grammar is not. */
    function write(){ if(wrote) return; wrote=true; var w=el("div"), t=el("textarea","t"), f3=fbox(), r3=el("div","row"), n=0, over3=false, md3=el("div"); w.style.marginTop="16px"; t.setAttribute("aria-label","Your reply"); 
      add(w,el("p","task","Write your best version in one or two sentences."),t,r3,f3,md3); h.appendChild(w);
      r3.appendChild(el("button","b p",L.check,function(){ if(over3) return; if(wc(t.value)<8){ f3.say("hint","Write the whole reply: at least one full sentence."); return; } n++; var v=" "+bare(t.value)+" ", both=ES?/ (aunque|a pesar de|pese a|si bien) /:/ (bien qu|meme si|malgre|quoiqu)/, has=[["a concession",both.test(v)||(ES?/ (es (verdad|cierto|logico|innegable)|lo reconozco|reconozco|no lo niego|no niego|sin duda|por supuesto|claro que|admito|de acuerdo|tiene razon|es posible|desde luego|puede que) /:/ (il est (vrai|exact|certain|indeniable)|c'est (vrai|exact|certain)|certes|je vous l'accorde|je l'accorde|bien sur|bien entendu|on ne peut pas (le )?nier|sans doute|j'admets|je l'admets|je reconnais|d'accord|evidemment|en effet|effectivement|vous avez raison|tu as raison|il y a eu|peut-etre) /).test(v)],["a turn",both.test(v)||(ES?/ (pero|sin embargo|ahora bien|no obstante|con todo|en cambio|sino|aun asi|mientras que) /:/ (mais|cependant|pourtant|toutefois|neanmoins|en revanche|or|alors que|tandis que|il n'empeche|en realite) /).test(v)],["your fact",new RegExp(r.fact).test(v)]], miss=has.filter(function(x){return !x[1];}), ok=!miss.length;
        if(!ok&&n<3){ bad(); f3.say("no","**Still missing:** "+miss.map(function(x){return x[0];}).join(" ; ")+". "+(miss[0][0]==="your fact"?"Use your ammunition: "+r.ammo+".":"For example: « "+r.say[miss[0][0]==="a turn"?1:0]+" ».")); return; }
        over3=true; t.disabled=true; this.disabled=true; sc.querySelector(".lr2").setAttribute("fill",ok?"#C9372C":"#D9DCE4"); f3.say(ok?"ok":"hint",(ok?"**All three are there.** ":"**One way to do it is below.** ")+"This checks your argument, not your grammar: compare with the model."); md3.innerHTML="<p class='modele read' style='margin-top:12px'>"+md(r.model)+"</p><p class='meta'>"+md(r.mwhy)+"</p>"; if(voice()){ var hb=el("button","b","🔊 Hear the model",function(){ say(r.model); }); md3.appendChild(hb); }
        mark("rip",ok,{q:r.att,a:t.value.trim(),want:r.model,why:r.mwhy,tries:n}); if(!ok) again(row); nextBtn(row); w.appendChild(row); })); }
  }
}};
/* the browser's own voice, in the right language if the device has one */
function voice(){ try{ var q=G.lang==="es"?"es":"fr", v=speechSynthesis.getVoices().filter(function(x){ return x.lang.toLowerCase().indexOf(q)===0; }); return v.filter(function(x){return /-(fr|es)$/i.test(x.lang);})[0]||v[0]||null; }catch(e){ return null; } }
try{ speechSynthesis.getVoices(); }catch(e){}
function say(t,cb){ var v=voice(), done=false, end=function(){ if(done) return; done=true; if(cb) cb(); }; if(!v){ setTimeout(end,900); return; } try{ speechSynthesis.cancel(); var u=new SpeechSynthesisUtterance(plain(t)); u.voice=v; u.lang=v.lang; u.rate=.95; u.onend=u.onerror=end; speechSynthesis.speak(u); setTimeout(end,1500+plain(t).length*110); }catch(e){ end(); } }
function canMic(){ return !!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder); }
var lastUrl=null;
function mic(cb){ if(!canMic()) return cb(null); var gone=false; navigator.mediaDevices.getUserMedia({audio:true}).then(function(st){ var mr; try{ mr=new MediaRecorder(st); }catch(e){ st.getTracks().forEach(function(t){t.stop();}); return cb(null); } var bits=[]; mr.ondataavailable=function(e){ if(e.data&&e.data.size) bits.push(e.data); }; function off(){ st.getTracks().forEach(function(t){t.stop();}); }
  cb({go:function(){ mr.start(); },stop:function(k){ mr.onstop=function(){ off(); if(lastUrl) URL.revokeObjectURL(lastUrl); lastUrl=bits.length?URL.createObjectURL(new Blob(bits,{type:mr.mimeType})):null; k(lastUrl); }; try{ mr.stop(); }catch(e){ off(); k(null); } },kill:function(){ try{ if(mr.state!=="inactive") mr.stop(); }catch(e){} off(); }}); },function(){ cb(null); }); }

/* ================================================================ page */
function boot(){
  E = ENG[G.engine]; if (G.works && S.work==null) S.work = 0; pickRounds();
  document.documentElement.style.setProperty("--g", G.color||"#2B4C9B"); if (G.tint) document.documentElement.style.setProperty("--gp", G.tint);
  var m = document.querySelector("main.g"); m.innerHTML="";
  add(m, svg('<a class="back" href="index.html#'+G.section+'">← '+(ES?"A-Level Spanish":"A-Level French")+" · "+G.sectionName+"</a>"), el("h1",null,md(G.title)), el("p","lead",md(G.lead)), el("p","meta",md(G.meta)));
  var how = el("details",null,"<summary>How to play</summary><ul>"+G.how.map(function(x){return "<li>"+md(x)+"</li>";}).join("")+"</ul>"); m.appendChild(how);
  var sb = el("button","b",SND?"🔊 Sound on":"🔈 Sound off",function(){ SND=!SND; try{ localStorage.setItem("bba-game-sound",SND?"1":"0"); }catch(e){} sb.textContent=SND?"🔊 Sound on":"🔈 Sound off"; tone(520,.15); }); sb.style.cssText="float:right;padding:6px 12px;min-height:34px;font-size:.86rem"; m.insertBefore(sb,m.children[1]);
  if (G.works){ var wr=el("div","row"); wr.style.margin="0 0 12px"; G.works.forEach(function(w,i){ var b=el("button","b"+(i===S.work?" on":""),w.name,function(){ S.work=i; save(); pickRounds(); wr.querySelectorAll(".b").forEach(function(x,j){ x.classList.toggle("on",i===j); }); endBox.innerHTML=""; report(); go(0); }); wr.appendChild(b); }); m.appendChild(el("p","task","Choose the work you study. Each case counts on its own.")); m.appendChild(wr); }
  dots=el("div","dots"); stage=el("section","stage"); endBox=el("div","end"); add(m,dots,stage,endBox);
  if (G.defi){ var d=el("section","defi"), t=el("textarea","t"), f=fbox(), md2=el("div"); t.value=S.defi||""; t.setAttribute("aria-label",L.defi);
    add(d,el("h2",null,L.defi),el("p",null,md(G.defi.task)),el("p","meta",md("**To help you:** "+G.defi.start)),t);
    var r=el("div","row"); add(r,el("button","b p",L.check,function(){ S.defi=t.value.trim(); if(wc(S.defi)<8){ f.say("hint","Write at least one full sentence, then check it."); return; } S.hits=[]; S.miss=[]; G.defi.ideas.forEach(function(i){ (new RegExp(i[1],"i").test(bare(S.defi))?S.hits:S.miss).push(i[0]); }); save(); f.say(S.miss.length?"hint":"ok",(S.hits.length?"**You have:** "+S.hits.join(" ; ")+".<br>":"")+(S.miss.length?"**Still to add:** "+S.miss.join(" ; ")+".":"All the ingredients are there.")+"<br>Not counted in your score. Now compare with the model."); md2.innerHTML="<p class='modele read' style='margin-top:12px'>"+md(G.defi.model)+"</p>"; })); add(d,r,f,md2); m.appendChild(d); }
  if (G.src){ m.appendChild(el("details","src","<summary>"+(G.srcTitle||"Where the facts come from")+"</summary><ul>"+G.src.map(function(s){ return "<li>"+(s[1]?'<a href="'+s[1]+'" target="_blank" rel="noopener">'+s[0]+"</a>":s[0])+"</li>"; }).join("")+"</ul>")); }
  var first = 0; for (var i=0;i<ROUNDS.length;i++){ if (!E.items(ROUNDS[i]).every(function(k){return S.m[pre()+i+"."+k];})){ first=i; break; } } go(first);
  var n=0, iv=setInterval(function(){ if (window.BBAMeter && document.getElementById("bba-kit")){ clearInterval(iv); report(); } else if(++n>50) clearInterval(iv); },100);
}
function pickRounds(){ ROUNDS = G.works ? G.works[S.work].rounds : G.rounds; }
window.BBAGames = {go:function(i){ go(i); }, state:function(){ return S; }, report:report, game:G};
if (document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot); else boot();
})();
