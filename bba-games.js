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
  var fo=document.querySelector("details.fold"); if(fo) fo.open=true; endBox.scrollIntoView({behavior:"smooth",block:"center"}); }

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
/* the people of the online coaching sessions, all invented */
var CAST=[{n:["Camille","Álex"],skin:"#E8B98F",hair:"#3A2418",top:"#2F7D62",style:"curly",glasses:1},
 {n:["Gaspard","Gonzalo"],skin:"#F4CDAE",hair:"#8A4B22",top:"#3B4F8C",style:"side"},
 {n:["Inès","Inés"],skin:"#C98E63",hair:"#17131A",top:"#B4384F",style:"long",ear:1},
 {n:["Malik","Samuel"],skin:"#8A5736",hair:"#17120F",top:"#D9982B",style:"short",beard:1},
 {n:["Naomi","Noa"],skin:"#6F4429",hair:"#1B1210",top:"#2E86A8",style:"bun",ear:1}];
/* invented examiners: no real person, no exam board */
var EXAM=[{n:"Brenda",from:"Billericay",brow:"#8A5A12",skin:"#F2C6A6",hair:"#F0CF6B",top:"#D6478A",style:"curly",ear:1,glasses:1,bore:"nails",say:"has marked two hundred essays since Tuesday"},
 {n:"Gareth",from:"Grimsby",skin:"#EDBE9C",hair:"#8C3F1D",top:"#33506B",style:"short",beard:1,bore:"watch",say:"has a train at ten and a red pen in every pocket"},
 {n:"Clive",from:"Clacton-on-Sea",brow:"#6F7480",skin:"#F4D3BC",hair:"#D5D7DE",top:"#5B2E3F",style:"side",tache:1,bow:1,bore:"watch",say:"last smiled at an essay in 1998"},
 {n:"Maureen",from:"Morecambe",brow:"#6B6E7C",skin:"#F0C9AE",hair:"#B9BCC8",top:"#6A4C93",style:"bun",pearls:1,glasses:1,bore:"phone",say:"knits while she marks, and never drops a stitch"},
 {n:"Sandra",from:"Sunderland",skin:"#F3CDB2",hair:"#B5421F",top:"#1E8A85",style:"long",ear:1,bore:"phone",say:"can hear a plot summary coming from three streets away"},
 {n:"Barry",from:"Bolton",brow:"#5B5F6B",skin:"#F0C4A4",hair:"#7A7F8C",top:"#1C2F5C",style:"short",tache:1,bore:"phone",say:"has never marked an essay without shouting at it"}];
/* every pose is a set of numbers, so faces and arms can glide from one to the next */
var POSE={
 wait:{bl:0,br:0,bly:0,bry:0,px:0,py:0,lid:.12,m:0,mo:0,lx:-52,ly:196,rx:52,ry:196,t:0,s:1},
 brow:{bl:8,br:-16,bly:3,bry:-13,px:0,py:0,lid:.3,m:-.25,mo:0,lx:-52,ly:196,rx:52,ry:196,t:-3,s:1},
 yawn:{bl:-8,br:8,bly:-8,bry:-8,px:0,py:0,lid:.9,m:0,mo:1,lx:-52,ly:196,rx:16,ry:112,t:5,s:1},
 watch:{bl:-4,br:-12,bly:0,bry:-7,px:-5,py:5,lid:.35,m:-.6,mo:0,lx:-34,ly:150,rx:-8,ry:160,t:-4,s:1,p:"watch"},
 phone:{bl:0,br:-10,bly:0,bry:-5,px:5,py:6,lid:.45,m:-.3,mo:0,lx:-52,ly:196,rx:42,ry:140,t:6,s:1,p:"phone"},
 nails:{bl:0,br:-14,bly:0,bry:-9,px:6,py:3,lid:.4,m:-.4,mo:0,lx:-52,ly:196,rx:50,ry:126,t:5,s:1,p:"nails"},
 roll:{bl:-6,br:6,bly:-9,bry:-9,px:3,py:-7,lid:.05,m:-.5,mo:0,lx:-30,ly:192,rx:30,ry:192,t:-6,s:1},
 more:{bl:-10,br:10,bly:-10,bry:-10,px:0,py:0,lid:0,m:.1,mo:.25,lx:-78,ly:140,rx:78,ry:140,t:3,s:1},
 lost:{bl:18,br:-6,bly:5,bry:-12,px:-3,py:-2,lid:.1,m:-.45,mo:.12,lx:-52,ly:196,rx:36,ry:62,t:11,s:1,p:"q"},
 palm:{bl:14,br:-14,bly:4,bry:4,px:0,py:4,lid:.95,m:-.7,mo:0,lx:-52,ly:196,rx:4,ry:70,t:8,s:1},
 coat:{bl:14,br:-14,bly:3,bry:3,px:-6,py:0,lid:.25,m:-.8,mo:0,lx:-60,ly:150,rx:60,ry:150,t:-3,s:1,p:"hat"},
 lean:{bl:-6,br:6,bly:-10,bry:-10,px:0,py:1,lid:0,m:.55,mo:.1,lx:-24,ly:128,rx:24,ry:128,t:0,s:1.09},
 wow:{bl:-10,br:10,bly:-15,bry:-15,px:0,py:0,lid:0,m:.7,mo:.55,lx:-20,ly:120,rx:20,ry:120,t:0,s:1.08},
 clap:{bl:-6,br:6,bly:-11,bry:-11,px:0,py:0,lid:.05,m:1,mo:.4,lx:-9,ly:118,rx:9,ry:118,t:0,s:1.08,p:"clap"},
 sweat:{bl:-14,br:14,bly:-4,bry:-4,px:7,py:1,lid:.05,m:-.4,mo:.1,lx:-52,ly:196,rx:20,ry:86,t:-5,s:1,p:"sweat"},
 glad:{bl:-4,br:4,bly:-7,bry:-7,px:5,py:0,lid:.1,m:.8,mo:.1,lx:-52,ly:196,rx:52,ry:196,t:3,s:1.02}};
var calm=false; try{ calm=matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){}
function person(c){
  var g=document.createElementNS("http://www.w3.org/2000/svg","g"), hb="", hf="";
  if(c.style==="long") hb='<path d="M-44 44C-52-14 52-14 44 44l8 92h-104z" fill="'+c.hair+'"/>';
  if(c.style==="curly") hb=[[-36,16],[-40,38],[36,16],[40,38],[-26,-4],[26,-4],[0,-12],[-38,58],[38,58]].map(function(p){return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="18" fill="'+c.hair+'"/>';}).join("");
  if(c.style==="bun") hb='<circle cx="0" cy="-20" r="17" fill="'+c.hair+'"/><ellipse cx="0" cy="24" rx="41" ry="36" fill="'+c.hair+'"/>';
  hf={long:'<path d="M-38 34C-40-14 40-14 38 34 24 12 4 6-8 4-14 18-28 24-38 34z"/>',curly:'<path d="M-36 24C-34-10 34-10 36 24 20 6-20 6-36 24z"/>',bun:'<path d="M-37 30C-40-12 40-12 37 30 26 10 10 4 0 4S-26 10-37 30z"/>',side:'<path d="M-38 32C-44-16 34-24 39 26 24 14 4 12-18 8-26 14-32 22-38 32z"/>',short:'<path d="M-37 28C-40-14 40-14 37 28 34 12 22 6 0 6S-34 12-37 28z"/>'}[c.style].replace("<path",'<path fill="'+c.hair+'"');
  g.innerHTML='<g class="body"><path d="M-74 220c0-70 22-94 74-94s74 24 74 94z" fill="'+c.top+'"/><path d="M-13 92h26v34c-6 12-20 12-26 0z" fill="'+c.skin+'"/>'+(c.pearls?'<path d="M-24 126q24 26 48 0" fill="none" stroke="#FFF7E6" stroke-width="6" stroke-dasharray="1 8" stroke-linecap="round"/>':'')+(c.bow?'<path d="M0 130l-17-9v18zM0 130l17-9v18z" fill="#C0392B"/>':'')+'</g>'+
   '<g class="head"><g>'+hb+'</g><circle cx="-38" cy="50" r="8" fill="'+c.skin+'"/><circle cx="38" cy="50" r="8" fill="'+c.skin+'"/>'+(c.ear?'<circle cx="-39" cy="64" r="4" fill="#E8C24A"/><circle cx="39" cy="64" r="4" fill="#E8C24A"/>':'')+
   '<ellipse cx="0" cy="50" rx="37" ry="46" fill="'+c.skin+'"/>'+(c.beard?'<path d="M-36 56c0 34 18 46 36 46s36-12 36-46c-6 14-14 16-36 16s-30-2-36-16z" fill="'+c.hair+'"/>':'')+hf+
   '<ellipse cx="-15" cy="47" rx="9" ry="8" fill="#fff"/><ellipse cx="15" cy="47" rx="9" ry="8" fill="#fff"/><g class="pu"><circle cx="-15" cy="47" r="4.4" fill="#201A18"/><circle cx="15" cy="47" r="4.4" fill="#201A18"/></g>'+
   '<rect class="l1" x="-25" y="38" width="20" height="0" fill="'+c.skin+'"/><rect class="l2" x="5" y="38" width="20" height="0" fill="'+c.skin+'"/>'+
   (c.glasses?'<g fill="none" stroke="#222B45" stroke-width="2.4"><circle cx="-15" cy="47" r="12.5"/><circle cx="15" cy="47" r="12.5"/><path d="M-3 46q3-3 6 0"/></g>':'')+
   '<path class="b1" d="M-27 32q12-7 23 0" fill="none" stroke="'+(c.brow||c.hair)+'" stroke-width="5.5" stroke-linecap="round"/><path class="b2" d="M4 32q12-7 23 0" fill="none" stroke="'+(c.brow||c.hair)+'" stroke-width="5.5" stroke-linecap="round"/>'+
   '<path d="M0 50q6 9 0 12" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="2.6" stroke-linecap="round"/><path class="mo" fill="#7A2230" stroke="'+(c.beard?"#E9B9A0":"#7A2230")+'" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'+(c.tache?'<path d="M0 68c-8-6-20-2-24 5 10-1 18 2 24-1 6 3 14 0 24 1-4-7-16-11-24-5z" fill="'+c.hair+'"/>':'')+
   '<path class="hat" d="M-52 12h104v7h-104zM-32 13c0-42 64-42 64 0z" fill="#2B2F3D" opacity="0"/></g>'+
   '<path class="a1" fill="none" stroke="'+c.top+'" stroke-width="22" stroke-linecap="round"/><path class="a2" fill="none" stroke="'+c.top+'" stroke-width="22" stroke-linecap="round"/><g class="h1"><circle r="13" fill="'+c.skin+'"/><g class="wa" opacity="0"><rect x="-16" y="8" width="30" height="9" rx="3" fill="#333"/><circle cx="0" cy="12" r="9" fill="#F3E9C8" stroke="#333" stroke-width="2.4"/><path d="M0 12V7M0 12h4" stroke="#333" stroke-width="1.6"/></g></g>'+
   '<g class="h2"><g class="ph" opacity="0"><rect x="-13" y="-30" width="22" height="38" rx="4" fill="#20242F"/><rect x="-10" y="-26" width="16" height="28" fill="#9FD4F5"/></g><g class="gla" opacity="0"><path d="M-10-42h20l-3 22c-3 8-11 8-14 0z" fill="#B4384F" stroke="#fff" stroke-opacity=".7" stroke-width="2"/><path d="M0-14V8" stroke="#fff" stroke-width="3"/></g><circle r="13" fill="'+c.skin+'"/><g class="na" opacity="0" fill="#E2476B"><circle cx="-8" cy="-10" r="3"/><circle cx="0" cy="-13" r="3"/><circle cx="8" cy="-10" r="3"/></g></g>'+
   '<text class="qq" x="48" y="4" font-size="42" font-weight="800" fill="#F6E9B8" opacity="0">?</text><path class="sw" d="M-44 14c-7 11-5 17 0 17s7-6 0-17z" fill="#8FD0F0" opacity="0"/>';
  var now={}, q=function(s){return g.querySelector(s);}, raf=0, prop="";
  function draw(v,tm){ var o=v.mo, m=v.m, cy=80, w=13-3*o, top=cy-o*6, d, cl=prop==="clap"&&!calm?Math.abs(Math.sin(tm/90))*13:0, bob=calm?0:Math.sin(tm/900)*1.2;
    q(".head").setAttribute("transform","translate(0 "+bob+") rotate("+v.t+" 0 96)");
    q(".b1").setAttribute("transform","translate(0 "+v.bly+") rotate("+v.bl+" -15 32)"); q(".b2").setAttribute("transform","translate(0 "+v.bry+") rotate("+v.br+" 15 32)");
    q(".pu").setAttribute("transform","translate("+v.px+" "+v.py+")"); var bl=!calm&&(tm%3900)<130?1:v.lid; q(".l1").setAttribute("height",18*bl); q(".l2").setAttribute("height",18*bl);
    d="M"+(-w)+" "+(top-m*4)+"Q0 "+(top+m*9-o*4)+" "+w+" "+(top-m*4); d+= o>.06||m>.75 ? "Q0 "+(cy+m*13+o*24)+" "+(-w)+" "+(top-m*4)+"z" : ""; q(".mo").setAttribute("d",d); q(".mo").setAttribute("fill-opacity",o>.06||m>.75?1:0);
    var L=[v.lx-cl,v.ly],R=[v.rx+cl,v.ry]; q(".a1").setAttribute("d","M-60 160Q"+(-86+(L[0]+52)*.1)+" "+(200+(L[1]-196)*.25)+" "+L[0]+" "+L[1]); q(".a2").setAttribute("d","M60 160Q"+(86+(R[0]-52)*.1)+" "+(200+(R[1]-196)*.25)+" "+R[0]+" "+R[1]);
    q(".h1").setAttribute("transform","translate("+L+")"); q(".h2").setAttribute("transform","translate("+R+")"); }
  function pr(n){ prop=n||""; [["wa","watch"],["ph","phone"],["gla","glass"],["na","nails"],["qq","q"],["hat","hat"],["sw","sweat"]].forEach(function(x){ q("."+x[0]).setAttribute("opacity",x[1]===prop?1:0); }); }
  var from=null,to=null,t0=0; for(var z in POSE.wait) now[z]=POSE.wait[z];
  function loop(tm){ if(!g.isConnected){ raf=0; return; } if(to){ var k=calm?1:Math.min(1,(tm-t0)/420), e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2; for(var z in POSE.wait) now[z]=from[z]+(to[z]-from[z])*e; if(k>=1) to=null; }
    draw(now,tm); if(!calm||to) raf=requestAnimationFrame(loop); else raf=0; }
  g.pose=function(n){ var P=POSE[n]; from={}; for(var z in POSE.wait) from[z]=now[z]; to=P; t0=performance.now(); pr(P.p); g.dataset.pose=n; if(!raf) raf=requestAnimationFrame(loop); };
  draw(now,1000); return g; }
function mini(c){ var s=document.createElementNS("http://www.w3.org/2000/svg","svg"); s.setAttribute("viewBox","-62 -42 124 176"); s.setAttribute("aria-hidden","true"); s.appendChild(person(c)); s.querySelectorAll(".a1,.a2,.h1,.h2").forEach(function(x){ x.remove(); }); return s; }
function guests(){ return S.who||(S.who={me:0,you:0}); }
function nameOf(i){ return CAST[i].n[ES?1:0]; }
/* ================================================================ EN LIGNE
   An online coaching session: a video call, a chat whose answers arrive with a delay, and voice messages.
   One sentence, one slider for each part. Every slider runs from plain to too much. The connector is the slider that
   matters: it decides which kind of ending may follow. "Search the internet" is the cheat: boastful rubbish and one
   sober, useful result; the coach always notices. */
POSE.type={bl:3,br:-3,bly:2,bry:2,px:-3,py:6,lid:.35,m:-.15,mo:0,lx:-30,ly:190,rx:30,ry:190,t:5,s:1};
POSE.glare={bl:16,br:-16,bly:5,bry:5,px:-2,py:0,lid:.42,m:-.3,mo:0,lx:-52,ly:196,rx:52,ry:196,t:-7,s:1.06};
/* each coach has a picture on the wall: 150 x 108, drawn here, no brand and no badge */
var WALL={
 Brenda:["#5E7F93","#F3B9CB",'<path d="M14 90q0-8 14-11 24-6 42-27 12-16 26-28 8-6 15 2 5 8 1 20-5 12-16 16-14 5-22 16-8 13-24 13H20q-6 0-6-1z" fill="#fff" stroke="#6B6F80" stroke-width="2.5" stroke-linejoin="round"/><path d="M58 63q8 2 18-6 14-11 24-32" fill="#E9DDE3" stroke="#6B6F80" stroke-width="2" stroke-linejoin="round"/><path d="M112 44q3 26 4 47h-6q-1-20-13-30 11-5 15-17z" fill="#fff" stroke="#6B6F80" stroke-width="2.5" stroke-linejoin="round"/>'],
 Gareth:["#4B5D52","#DCE9EC",'<path d="M26 54q34-34 74 0-40 34-74 0z" fill="#8FB0BC" stroke="#4E6A75" stroke-width="2.5"/><path d="M98 54l26-20v40z" fill="#8FB0BC" stroke="#4E6A75" stroke-width="2.5" stroke-linejoin="round"/><circle cx="44" cy="49" r="4" fill="#20242F"/><path d="M58 40q8 14 0 28M70 38q8 16 0 32" fill="none" stroke="#4E6A75" stroke-width="2"/>'],
 Clive:["#5C4A55","#BFE1EE",'<path d="M0 78h150v30H0z" fill="#EBD39B"/><path d="M38 88L98 30M98 88L52 40" stroke="#8A5A2B" stroke-width="5" stroke-linecap="round"/><path d="M54 34q10 30 50 44l-8 10Q52 74 44 44z" fill="#fff" stroke="#C9372C" stroke-width="2"/><path d="M57 45q14 24 44 36M50 40q12 30 48 45" stroke="#C9372C" stroke-width="4" fill="none"/><circle cx="124" cy="22" r="11" fill="#F5C542"/>'],
 Maureen:["#6D6483","#D6E8EE",'<path d="M0 88h150v20H0z" fill="#E6D3A3"/><path d="M40 48q31-58 62 0" fill="none" stroke="#7E8794" stroke-width="3"/><g transform="translate(50 42) rotate(-18)"><path d="M-11 3A11 11 0 1 1 11 3L3 10H-3z" fill="#F6E7CB" stroke="#A07C48" stroke-width="1.8" stroke-linejoin="round"/><path d="M0 9V-8M-1 9L-7-5M1 9L7-5M-2 9L-10 1M2 9L10 1" stroke="#C39A60" stroke-width="1.3"/></g><g transform="translate(71 37) rotate(6)"><path d="M-11 3A11 11 0 1 1 11 3L3 10H-3z" fill="#F6E7CB" stroke="#A07C48" stroke-width="1.8" stroke-linejoin="round"/><path d="M0 9V-8M-1 9L-7-5M1 9L7-5M-2 9L-10 1M2 9L10 1" stroke="#C39A60" stroke-width="1.3"/></g><g transform="translate(92 41) rotate(20)"><path d="M-11 3A11 11 0 1 1 11 3L3 10H-3z" fill="#F6E7CB" stroke="#A07C48" stroke-width="1.8" stroke-linejoin="round"/><path d="M0 9V-8M-1 9L-7-5M1 9L7-5M-2 9L-10 1M2 9L10 1" stroke="#C39A60" stroke-width="1.3"/></g><g transform="translate(60 26) rotate(-8)"><path d="M-11 3A11 11 0 1 1 11 3L3 10H-3z" fill="#F6E7CB" stroke="#A07C48" stroke-width="1.8" stroke-linejoin="round"/><path d="M0 9V-8M-1 9L-7-5M1 9L7-5M-2 9L-10 1M2 9L10 1" stroke="#C39A60" stroke-width="1.3"/></g><g transform="translate(82 25) rotate(14)"><path d="M-11 3A11 11 0 1 1 11 3L3 10H-3z" fill="#F6E7CB" stroke="#A07C48" stroke-width="1.8" stroke-linejoin="round"/><path d="M0 9V-8M-1 9L-7-5M1 9L7-5M-2 9L-10 1M2 9L10 1" stroke="#C39A60" stroke-width="1.3"/></g><path d="M36 48h70l-9 50H45z" fill="#C9372C" stroke="#7E1F18" stroke-width="2.5" stroke-linejoin="round"/><path d="M36 48h70l-2 10H38z" fill="#E05A4E"/>'],
 Sandra:["#3F6F78","#E7ECF2",'<path d="M16 76v-14q2-8 14-10l12-2q12-20 34-20h16q18 0 28 20l10 3q6 3 6 12v11z" fill="#C9372C" stroke="#7E1F18" stroke-width="2.5" stroke-linejoin="round"/><path d="M50 50q8-13 24-13h4v13zM84 50V37h8q12 0 19 13z" fill="#CFE6F2"/><circle cx="42" cy="77" r="12" fill="#262B36"/><circle cx="42" cy="77" r="5" fill="#C8CDD8"/><circle cx="110" cy="77" r="12" fill="#262B36"/><circle cx="110" cy="77" r="5" fill="#C8CDD8"/><path d="M130 60h6" stroke="#F5C542" stroke-width="5" stroke-linecap="round"/>'],
 Barry:["#52606E","#CFE3C6",'<path d="M46 24l16-8q13 10 26 0l16 8 14 22-15 9-6-9v44H53V46l-6 9-15-9z" fill="#fff" stroke="#1C2F5C" stroke-width="2.5" stroke-linejoin="round"/><path d="M62 16q13 12 26 0" fill="none" stroke="#1C2F5C" stroke-width="5"/><path d="M34 48l13 7M116 48l-13 7" stroke="#C9372C" stroke-width="4"/><circle cx="124" cy="86" r="13" fill="#fff" stroke="#20242F" stroke-width="2"/><path d="M124 79l6 5-2 7h-8l-2-7z" fill="#20242F"/>']};
var TALK={Brenda:["I had this very sentence on Tuesday. Forty times.","Better. I have put my nail file away.","I may have to tell my sister about this one."],
 Gareth:["At this rate I'll be logged off by five past.","I've turned the kettle off for this. Carry on.","Forget the time. Say that again."],
 Clive:["I have seen parking tickets with more to say.","Hm. One of my eyebrows moved. Did you see?","That was a smile. It will not happen again."],
 Maureen:["I've knitted a whole sleeve waiting for the point.","Ooh. I nearly dropped a stitch.","There. You've made me drop one."],
 Sandra:["I heard that one coming from Newcastle.","Now I'm listening with both ears.","Say that again. Slowly. I want to enjoy it."],
 Barry:["That's gone over the bar and into the car park.","On target. The keeper saved it.","Top corner! Get in!"]};
var CAUGHT={Brenda:["Your face has just gone blue. Is that another window?","The blue face again. I am not saying anything. I am only writing it down."],
 Gareth:["I can hear typing. I'm not typing.","That's your typing, that is. I've got a cat and even she noticed."],
 Clive:["Your eyes are going from left to right. I am in the middle.","You are reading. I can always tell. It is my only joy."],
 Maureen:["What are you looking up, there?","That's two rows I've knitted while you were on the internet."],
 Sandra:["I can see a search box in your eyeballs.","Same search box. Same eyeballs."],
 Barry:["Offside! You're looking at another window.","That's a second yellow. Eyes on the pitch."]};
var SITES=ES?[["frases-magicas","★★★★★ Guaranteed A*! Teachers HATE this phrase!"],["deberes-en-2-minutos","Copied by 14,000 students. What could go wrong?"],["lo-dijo-mi-profe","My cousin used it and he passed, I think."],["top-10-de-frases","Number 4 will amaze your examiner!"]]:[["phrases-magiques","★★★★★ Guaranteed A*! Teachers HATE this phrase!"],["devoirs-finis-en-2-minutes","Copied by 14,000 students. What could go wrong?"],["ma-prof-ma-dit","My cousin used it and he passed, I think."],["top-10-des-phrases","Number 4 will amaze your examiner!"]];
var NOTE={desc:["DESCRIPTIVE","RELIES ON DESCRIPTION RATHER THAN ANALYSIS","GENERALISED COMMENTS"],rep:["REPETITIVE EXPRESSION","REPETITIVE","REPETITIVE"],vag:["LIMITED INTERPRETATION","MOSTLY GENERALISED","LIMITED JUSTIFICATION"],over:["SIMPLISTIC JUSTIFICATION","LIMITED JUSTIFICATION","LIMITED JUSTIFICATION"],off:["LOSES FOCUS ON THE QUESTION","LOSS OF FOCUS","LOSES FOCUS ON THE WRITTEN SOURCES"],con:["CONFUSION","CONTRADICTORY","LACKS CLARITY"],gram:["COMPLEX LANGUAGE… ALMOST","COMPLEX LANGUAGE… ALMOST","COMPLEX LANGUAGE… ALMOST"],int:["","REQUIRES PROMPTING",""],one:["","","LIMITED REFERENCE TO NAMED WRITTEN SOURCES"],str:["STRAIGHTFORWARD","STRAIGHTFORWARD","STRAIGHTFORWARD"]};
var NOTE2={3:{lift:"UNTARGETED LIFT",con:"REJECT",vag:"NO ELABORATION",over:"REJECT",off:"REJECT: NOT IN THE TEXT",pro:"WRONG USE OF PRONOUN",cmp:"NO COMPARISON",str:"ACCEPTED, BUT THIN"},
 4:{lit:"REJECT: NOT ENGLISH YET",con:"REJECT: CHANGES THE MEANING",tense:"REJECT: TENSE",over:"REJECT: YOU HAVE ADDED SOMETHING",str:"ACCEPTABLE"},
 5:{tense:"REJECT: TENSE",verb:"REJECT: VERB ENDING",agr:"REJECT: AGREEMENT",lit:"REJECT: WORD FOR WORD",gram:"REJECT: STRUCTURE",con:"REJECT: CHANGES THE MEANING",str:"ACCEPTABLE"}};
function noteOf(k,P){ return P<3?NOTE[k||"str"][P]:NOTE2[P][k||"str"]; }
var AOS={"4":"Ideas and analysis (AO4)","3":"Range of language (AO3)","1":"Interaction (AO1)","2":"Response to written sources (AO2)"}, BAND=["low","lower middle","upper middle","top"];

/* speech to text, on the device or not at all: the voice of a student never goes to an outside service. */
var SR=window.SpeechRecognition||window.webkitSpeechRecognition||null, TR={mode:null,chosen:null}, TL=function(){ return ES?"es-ES":"fr-FR"; };
function trCheck(cb){ if(!SR||typeof SR.available!=="function"){ TR.mode="none"; return cb(); } if(TR.chosen){ TR.mode=TR.chosen; return cb(); }
  var done=false, fin=function(m){ if(!done){ done=true; TR.mode=m; cb(); } }; setTimeout(function(){ fin("none"); },2500); try{ SR.available({langs:[TL()],processLocally:true}).then(function(s){ fin(s==="available"?"local":s==="downloadable"||s==="downloading"?"pack":"none"); },function(){ fin("none"); }); }catch(e){ fin("none"); } }
function listen(live){ var r, txt="", on=true, last="", err=""; try{ r=new SR(); r.lang=TL(); r.continuous=true; r.interimResults=true; if(!("processLocally" in r)) return null; r.processLocally=true; }catch(e){ return null; }
  var base=""; r.onresult=function(e){ txt=""; var mid=""; for(var i=0;i<e.results.length;i++){ if(e.results[i].isFinal) txt+=e.results[i][0].transcript+" "; else mid+=e.results[i][0].transcript; } last=(base+txt+mid).replace(/\s+/g," ").trim(); live(last); };
  r.onerror=function(e){ err=e.error||"error"; if(/not-allowed|service|language|audio-capture|network/.test(err)) on=false; }; r.onend=function(){ if(!on) return; base=last?last+" ":""; try{ r.start(); }catch(e){ on=false; } };
  try{ r.start(); }catch(e){ return null; }
  return {stop:function(cb){ on=false; try{ r.stop(); }catch(e){} setTimeout(function(){ cb(last,err); },900); },kill:function(){ on=false; try{ r.abort(); }catch(e){} }}; }

ENG.coach={items:function(){ return ["build","keep"]; }, play:function(r,h){
  var W=guests(), tutor=r.place==="tutor", X=EXAM[tutor?1:W.you], N=X.n, P=r.paper||0, sends=0, over=false, val=r.parts.map(function(){ return 0; }), flag={}, looked=0, bill=S.bill||0, idle=0;
  if(P>2&&!r.mixed){ r.mixed=1; r.parts.forEach(function(p){ if(!p.opts) return; do{ p.opts=shuffle(p.opts); }while(p.opts[0].q>0); }); }
  var ci=-1; r.parts.forEach(function(p,i){ if(p.conn) ci=i; }); if(ci>=0) r.parts[ci].conn.forEach(function(c){ if(!c.mix) c.mix=shuffle(c.ends); });
  function opts(i){ var p=r.parts[i]; return p.conn?p.conn:p.after?r.parts[ci].conn[val[ci]].mix:p.opts; }
  function opt(i){ return opts(i)[val[i]]; }
  var pick=el("details","who",'<summary>Who is on the call: you are <b>'+nameOf(W.me)+'</b>'+(tutor?"":', your coach is <b>'+N+' from '+X.from+'</b>')+'. Change</summary>'); if(!S.chosen) pick.open=true;
  [["me","You are",CAST],["you","Your coach",EXAM]].slice(0,tutor?1:2).forEach(function(z){ var b=el("div","casting"); b.appendChild(el("p","task",z[1])); z[2].forEach(function(c,i){ var x=el("button","b face"+(W[z[0]]===i?" on":""),"",function(){ W[z[0]]=i; S.chosen=1; save(); go(cur); }); x.appendChild(mini(c)); x.appendChild(el("span",null,c.from?c.n+"<small>"+c.from+"</small>":nameOf(i))); x.setAttribute("aria-pressed",W[z[0]]===i); b.appendChild(x); }); pick.appendChild(b); }); h.appendChild(pick);
  var D=WALL[N], uid="k"+Math.random().toString(36).slice(2,7);
  var sc=svg('<svg class="dt" viewBox="0 0 640 400" role="img" aria-label="A video call. The coach fills the screen; you are in a small window."><defs><clipPath id="'+uid+'a"><rect width="640" height="352" rx="10"/></clipPath><clipPath id="'+uid+'b"><rect x="476" y="222" width="150" height="116" rx="9"/></clipPath></defs><rect width="640" height="400" rx="12" fill="#14181F"/><g clip-path="url(#'+uid+'a)"><rect width="640" height="352" fill="'+D[0]+'"/><g transform="translate(18 44)"><rect x="-7" y="-7" width="164" height="122" rx="3" fill="#5A3E28"/><rect width="150" height="108" fill="'+D[1]+'"/>'+D[2]+'</g><g class="pB" transform="translate(310 92) scale(1.28)"></g><g class="frz" opacity="0"><rect width="640" height="352" fill="#14181F" fill-opacity=".45"/><circle cx="320" cy="176" r="20" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="80 60"/><text x="320" y="232" text-anchor="middle" font-size="19" font-weight="700" fill="#fff">Reconnecting…</text></g></g>'+
   '<g><rect x="473" y="219" width="156" height="122" rx="11" fill="#fff"/><g clip-path="url(#'+uid+'b)"><rect x="476" y="222" width="150" height="116" fill="#D8CDB9"/><g class="pA" transform="translate(551 242) scale(.66)"></g><rect class="blue" x="476" y="222" width="150" height="116" fill="#3E8BFF" opacity="0"/></g><text x="486" y="331" font-size="13" font-weight="700" fill="#fff" stroke="#14181F" stroke-width="3" paint-order="stroke">You</text></g>'+
   '<text x="14" y="342" font-size="15" font-weight="700" fill="#fff" stroke="#14181F" stroke-width="3" paint-order="stroke">'+N+' · '+X.from+'</text><g transform="translate(248 358)"><rect width="36" height="34" rx="9" fill="#2E3542"/><path d="M18 7a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0v-6a4 4 0 0 1 4-4zM10 17a8 8 0 0 0 16 0M18 25v4" fill="none" stroke="#fff" stroke-width="2"/><rect x="50" width="36" height="34" rx="9" fill="#2E3542"/><path d="M58 11h12v12H58zM72 15l7-4v12l-7-4z" fill="#fff"/><rect x="100" width="48" height="34" rx="9" fill="#C9372C"/><path d="M112 20q12-9 24 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>'+
   (tutor?'<text class="mt" x="622" y="381" text-anchor="end" font-family="ui-monospace,Menlo,monospace" font-size="17" font-weight="700" fill="#FF8A4C"></text>':'')+'</svg>');
  var me=person(CAST[W.me]), you=person(X); sc.querySelector(".pA").appendChild(me); sc.querySelector(".pB").appendChild(you);
  function pose(n){ if(n==="bore") n=X.bore; you.pose(n); }
  var box=el("div","dtb"), bub=el("div","bub"), sub=el("div","subt"), chat=el("div","chat"), log=el("div","log"), typing=el("p","typing"), tbl=el("div","tbl"), sent=el("p","read nsent"), dl=el("div","dials"+(P>2?" flat":"")), row=el("div","row"), net=el("div","net"), low=el("div");
  log.setAttribute("aria-live","polite"); log.tabIndex=0; add(box,sc,bub,sub); add(chat,el("p","chh","Chat with "+N),log,typing); add(tbl,box,chat,net);
  var hd=P===0?"Essay question: ":P===1&&!tutor?N+" says: ":P===3?"Question: ":"", src=null;
  add(h,el("p","task",hd+md(r.q)));
  if(r.text){ src=el("div","srct"+(r.listen?" shut":"")); if(r.listen){ var bar2=el("div","row"), hv=!!voice(), openT=function(){ src.classList.remove("shut"); };
      if(hv){ bar2.appendChild(el("button","b","▶ Voice message",function(){ say(r.text); })); bar2.appendChild(el("button","b","▶ Slower",function(){ say(r.text,null,.78); })); } else { src.appendChild(el("p","wh","This device has no "+(ES?"Spanish":"French")+" voice, so read the message instead.")); }
      src.appendChild(el("p","wh","A "+(ES?"Spanish":"French")+" friend of "+N+" left this message. You may play it as often as you like.")); src.appendChild(bar2); src.appendChild(el("p","read tx",md(r.text))); if(!hv) openT(); else src.appendChild(el("button","b rd","I need to read it",function(){ openT(); this.remove(); })); }
    else src.appendChild(el("p","read tx",md(r.text))); h.appendChild(src); }
  add(h,tbl,el("p","meta",P===1||P===2?"What you say":P===4?"Your translation":P===3?"Your answer":P===5?"Your translation":"Your sentence"),sent,dl,row,low);
  function bubble(t,k){ bub.className="bub on "+(k||""); bub.textContent=t; }
  function money(n){ bill+=n; S.bill=bill; var m=sc.querySelector(".mt"); if(m) m.textContent="Session £"+bill.toFixed(2); } if(tutor) money(0);
  /* the chat: messages wait in a queue and arrive one by one. A tap on the chat brings them all at once. */
  var Q=[], tm=0;
  function put(m){ var d=el("div","msg "+(m.me?"me ":"")+(m.c||""),m.h); log.appendChild(d); if(m.fr&&voice()) d.appendChild(el("button","b vb","▶ Voice message",function(){ say(m.fr); })); if(m.b) d.appendChild(m.b); if(m.f) m.f(); log.scrollTop=log.scrollHeight; }
  function next(){ clearTimeout(tm); if(!Q.length){ typing.textContent=""; return; } typing.textContent=N+" is typing…"; tm=setTimeout(function(){ if(!h.isConnected||!log.isConnected) return; put(Q.shift()); next(); },calm?0:Q[0].w||950); }
  function post(a){ a.forEach(function(m){ if(m.me) put(m); else Q.push(m); }); next(); }
  function flush(){ clearTimeout(tm); while(Q.length) put(Q.shift()); typing.textContent=""; }
  log.addEventListener("click",function(e){ if(Q.length&&!e.target.closest("button")) flush(); });
  function stub(s){ return typeof s==="string"?s:s[opt(0).m||"ind"]; }
  function text(){ return r.parts.map(function(p,i){ return (p.pre?md(stub(p.pre))+" ":"")+'<span class="pt'+(p.after?" cn":"")+(flag[i]===0?" bad":"")+'">'+md(p.conn?"":opt(i).t)+"</span>"+(p.post||""); }).join(" ").replace(/<span class="pt[^"]*"><\/span>/g,"").replace(/\s+/g," ").replace(/ (<span class="[^"]*">)([,.])/g,"$1$2").replace(/ ([,.])/g,"$1").replace(ES?/ ([;:?!])/g:/(?!)/g,"$1").replace(ES?/ (<span class="[^"]*">)([;:])/g:/(?!)/g,"$1$2").replace(ES?/(?!)/g:/(que|Que) (<span[^>]*>)?(il |ils |on |une |un |elle |à )/g,function(m,a,b,c){ return a.slice(0,-1)+"'"+(b||"")+c; }).trim(); }
  function paint(){ sent.innerHTML=text(); dl.querySelectorAll(".dial").forEach(function(d){ d.upd(); }); }
  function setTo(i,v){ val[i]=v; delete flag[i]; if(r.parts[i].conn) r.parts.forEach(function(q,j){ if(q.after){ val[j]=0; delete flag[j]; } }); }
  r.parts.forEach(function(p,i){ var d=el("div","dial"+(p.conn?" key":"")), lab=el("label","dl",md(p.k)), inp=el("input"), v=el("div","dv"), a=el("p","da"); inp.type="range"; inp.min=0; inp.step=1; inp.id="dial"+i; lab.htmlFor=inp.id;
    d.upd=function(){ var O=opts(i), o=O[val[i]]; inp.max=O.length-1; inp.value=val[i]; inp.setAttribute("aria-valuetext",plain(o.t)); v.innerHTML=md(p.conn?"<b>"+o.t+"</b>":o.t.replace(/^[,;.] ?/,""))+(o.en?' <span class="den">'+o.en+"</span>":""); d.classList.toggle("hit",flag[i]===0); d.classList.toggle("yes",flag[i]===2); d.classList.toggle("mid",flag[i]===1); if(p.conn) a.innerHTML=md("**It asks you:** "+o.asks); };
    inp.addEventListener("input",function(){ if(over) return; setTo(i,+inp.value); paint(); pose("type"); if(!Q.length){ typing.textContent=N+" is typing…"; clearTimeout(idle); idle=setTimeout(function(){ if(!Q.length) typing.textContent=N+" has stopped typing."; },1100); } tone(300+val[i]*60,.06); });
    add(d,lab,inp,v,p.conn?a:null); dl.appendChild(d); });
  function clashes(){ return (r.clash||[]).filter(function(c){ return c.w.every(function(z){ return opt(z[0]).t===z[1]; }); }); }
  function show(){ var b=(src&&src.style.display!=="none"?src:tbl).getBoundingClientRect(); if(b.top<0||tbl.getBoundingClientRect().bottom>innerHeight+60) scrollBy({top:b.top-8,behavior:calm?"auto":"smooth"}); }
  function send(){ if(over) return; flush(); clearTimeout(idle); sends++; net.innerHTML=""; tbl.classList.remove("srch"); blue(false); if(tutor) money(4.5); flag={}; var notes=[], sum={}, cnt={}, zero={}, plainN=0, C=clashes();
    r.parts.forEach(function(p,i){ var o=opt(i); flag[i]=o.q; if(o.q<2) notes.push({i:i,q:o.q,n:noteOf(o.k,P),w:o.w}); });
    C.forEach(function(c){ c.w.forEach(function(z){ flag[z[0]]=0; }); notes.push({i:c.w[1][0],q:0,n:noteOf(c.k,P),w:c.why}); });
    r.parts.forEach(function(p,i){ var z=p.ao; sum[z]=(sum[z]||0)+flag[i]; cnt[z]=(cnt[z]||0)+1; if(flag[i]===0) zero[z]=1; if(flag[i]===1) plainN++; });
    if(P>2){ sum={}; } notes.sort(function(a,b){ return a.q-b.q; }); var bads=notes.filter(function(n){ return n.q===0; }).length, won=!bads&&plainN<=1, avg=0; r.parts.forEach(function(p,i){ avg+=flag[i]; }); avg/=2*r.parts.length;
    var rows=Object.keys(sum).sort().reverse().map(function(z){ var b=Math.floor(3*sum[z]/(2*cnt[z])); if(zero[z]) b=Math.min(b,1); if(won) b=3; return "<p class='bd'><b>"+AOS[z]+"</b> <span class='bx'>"+[0,1,2,3].map(function(q){ return "<i class='"+(q<=b?"f":"")+"'></i>"; }).join("")+"</span> "+BAND[b]+"</p>"; }).join(""); if(P>2){ var pt=r.parts.filter(function(p,i){ return flag[i]>0; }).length; rows="<p class='bd'><b>Marks</b> <span class='bx'>"+r.parts.map(function(_,i){ return "<i class='"+(i<pt?"f":"")+"'></i>"; }).join("")+"</span> "+pt+" out of "+r.parts.length+"</p>"; }
    post([{me:1,h:"<span class='read'>"+md(plain(text()))+"</span><small>Message "+sends+" · delivered ✓✓</small>"}]); show();
    if(won){ win(rows,notes); return; }
    var lvl=avg>.6?1:0; bad(); me.pose("sweat"); paint();
    var face=C.length?"lost":bads===0?"lean":lvl?"brow":bads>2?"bore":notes[0].n.indexOf("ALMOST")>0?"palm":"roll";
    /* now and then the picture freezes, always on the worst face */
    if(sends===2&&cur%2===0&&!calm){ pose("yawn"); var fz=sc.querySelector(".frz"); setTimeout(function(){ fz.setAttribute("opacity",1); },450); setTimeout(function(){ fz.setAttribute("opacity",0); pose(face); },1900); } else pose(face);
    bubble(notes[0].n,"no");
    var ms=notes.slice(0,3).map(function(n,i){ return {w:i?1100:1300,h:"<b class='mk'>"+n.n+"</b><br><span class='wh'>"+md("**"+plain(r.parts[n.i].k)+":** "+n.w)+"</span>"}; }); ms.push({w:800,c:"bands",h:rows});
    ms.push({w:900,h:TALK[N][lvl]+(notes.length>3?"<br><span class='wh'>(Sort these out first. There "+(notes.length===4?"is one":"are "+(notes.length-3))+" more.)</span>":"")}); if(sends===3) ms.push({w:700,h:"<span class='wh'>Three messages used. Finish this one for practice, then play the round again to make it count.</span>"}); post(ms); }

  /* the cheat: three results for the weakest part. Two shout, one is sober. Only the sober one is any good. */
  function blue(on){ sc.querySelector(".blue").setAttribute("opacity",on?.38:0); }
  function search(){ if(over) return; flush(); looked++; blue(true); me.pose("sweat"); me.pose("type"); net.innerHTML="";
    var i=-1; [0,1].forEach(function(pass){ r.parts.forEach(function(p,j){ if(i<0&&opt(j).q<2&&(pass||!p.after)) i=j; }); });
    var C=clashes(), w=el("div","win"), kill=function(){ net.innerHTML=""; tbl.classList.remove("srch"); blue(false); me.pose("wait"); log.scrollTop=log.scrollHeight; }, ask;
    if(i>=0){ var p=r.parts[i]; ask=P===4?"translate this for me please":P>2?(ES?"respuesta correcta rápido":"bonne réponse vite"):p.after?(ES?"qué poner después de «"+opt(ci).t+"»":"que mettre après « "+opt(ci).t+" »"):p.conn?(ES?"conector para analizar y no contar":"connecteur pour analyser et pas raconter"):i===0?(ES?(P===1?"cómo responder a un examinador rápido":"cómo empezar una frase sin dar pena"):(P===1?"comment répondre à un examinateur vite":"comment commencer une phrase sans faire pitié")):(ES?"frase inteligente ayuda urgente":"phrase intelligente aide urgent"); } else ask=ES?"por qué mi frase suena rara":"pourquoi ma phrase est bizarre";
    var top=el("div","wtop","<span class='q'>🔎 "+ask+"</span>"); top.appendChild(el("button","b","Close, quick!",kill)); w.appendChild(top);
    if(i>=0){ var O=opts(i), good=O.filter(function(o){ return o.q===2; }), wrong=O.filter(function(o){ return o.q===0; }), list;
      if(!good.length){ kill(); return; } good=shuffle(good)[0]; list=shuffle([good].concat(shuffle(wrong).slice(0,2))); var ads=shuffle(SITES), a=0;
      list.forEach(function(o){ var ok=o===good, s=ok?[ES?"una-gramatica-tranquila":"une-grammaire-tranquille",r.parts[i].conn?"This connector asks: "+o.asks:(o.en?"Meaning: "+o.en+". ":"")+(r.parts[i].after?"Ask yourself whether it answers the question that the connector asks.":P>2?"No promises. Check it against the text, word by word.":"It says something precise. Check that it fits the rest of your sentence.")]:ads[a++], x=el("div","res","<small>"+s[0]+" (invented)</small><p class='read'>"+md(o.t.replace(/^[,;.] ?/,""))+"</p><p class='wh'>"+s[1]+"</p>"); x.appendChild(el("button","b","Use this one",function(){ setTo(i,O.indexOf(o)); paint(); kill(); })); w.appendChild(x); });
      w.appendChild(el("p","wh","Three answers. The internet does not tell you which one is right. Who sounds serious?")); }
    else if(C.length) w.appendChild(el("div","res","<small>"+(ES?"una-gramatica-tranquila":"une-grammaire-tranquille")+" (invented)</small><p>Two good parts can spoil each other. "+md(C[0].why)+"</p>")); else w.appendChild(el("p",null,"No results. Your sentence may already be ready to send."));
    net.appendChild(w); tbl.classList.add("srch"); show(); setTimeout(function(){ if(over||!log.isConnected) return; pose("glare"); bubble("…"); post([{w:900,h:CAUGHT[N][Math.min(looked,2)-1]}]); },700); if(tutor) money(1); }

  function win(rows,notes){ over=true; var first=sends<=3&&!looked, full=plain(text()); dl.querySelectorAll("input").forEach(function(x){ x.disabled=true; }); row.innerHTML=""; S.out=S.out||{}; S.out[cur]=full; mark("build",first,{q:plain(r.q),a:full,want:full,why:r.why,tries:sends}); pose(["clap","wow","glad"][cur%3]); me.pose("glad"); bubble(r.win||(P>2?"FULL MARKS":"CONVINCING"),"ok"); paint(); if(src) src.classList.remove("shut");
    var bt=el("button","b p","Next: from memory →",function(){ flush(); keep(full); });
    post([{w:900,h:"<b class='mk ok'>"+(r.win||(P>2?"FULL MARKS":"CONVINCING"))+"</b>"},{w:700,c:"bands",h:rows},{w:1000,h:"<span class='wh'>"+md(r.why)+(notes.length?"<br>One part is still plain, and that is fine. "+md("**"+plain(r.parts[notes[0].i].k)+":** "+notes[0].w):"")+"</span>"}].concat(r.reply?[{w:900,h:"<span class='read'>"+md(r.reply)+"</span>",fr:r.reply}]:[],[{w:800,h:TALK[N][2]+(first?"":"<br><span class='wh'>"+(looked?"You had help from the internet":"It took more than three messages")+": play the round again to make it count.</span>")}]));
    var rw=el("div","row"); rw.appendChild(bt); row.appendChild(bt); }

  /* the message disappears: the rich words come back from memory, in the student's own sentence or in the source text */
  function keep(full){ if(r.keep){ full=plain(r.text); }  var gs=[], cg=ci>=0&&opt(ci).g; if(cg) gs.push(cg); r.parts.forEach(function(p,i){ var o=opt(i); if(i!==ci&&o.g) gs.push(o.g); }); if(r.keep) gs=r.keep; gs=gs.slice(0,3); if(src) src.style.display="none"; var lo=full.toLowerCase(); gs=gs.filter(function(g){ return lo.indexOf(g[0].toLowerCase())>=0; }).sort(function(a,b){ return lo.indexOf(a[0].toLowerCase())-lo.indexOf(b[0].toLowerCase()); });
    row.innerHTML=""; sent.previousElementSibling.style.display=sent.style.display=dl.style.display="none"; log.innerHTML=""; put({h:"<i>This message has disappeared.</i>"}); put({h:"Now you. From memory, and no blue face this time."}); pose("wait"); bubble("FROM MEMORY…");
    low.appendChild(el("p","task",r.keep?"The text is back, with holes. Write the missing "+(ES?"Spanish":"French")+" words.":"Write the missing words from memory.")); var p=el("p","read nsent"), at=0, ins=[]; gs.forEach(function(g){ var j=lo.indexOf(g[0].toLowerCase(),at); p.appendChild(document.createTextNode(full.slice(at,j))); var i=el("input","t gapi"); i.size=Math.max(6,g[0].length); i.autocomplete="off"; i.spellcheck=false; i.setAttribute("aria-label",g[1]); i.placeholder=g[1]; p.appendChild(i); ins.push(i); at=j+g[0].length; }); p.appendChild(document.createTextNode(full.slice(at))); low.appendChild(p);
    var n=0, done=false, f=fbox(), rw=el("div","row"), ck=el("button","b p",L.check,test); rw.appendChild(ck); add(low,rw,f); show(); ins[0].focus({preventScroll:true});
    function test(){ if(done) return; if(ins.every(function(i){ return !norm(i.value); })){ f.say("hint","Write at least one of them. The English is in the gap."); return; } n++; var ok=true; ins.forEach(function(i,k){ var j=judge(i.value,[gs[k][0]]), y=j==="ok"||j==="accent"; ok=ok&&y; i.classList.toggle("ok",y); i.classList.toggle("no",!y); if(y) i.value=gs[k][0]; });
      if(!ok&&n<3){ bad(); f.say("no","The red ones are not there yet. "+(n===2?"They begin: "+gs.filter(function(g,k){ return ins[k].classList.contains("no"); }).map(function(g){ return "**"+g[0].slice(0,Math.min(4,g[0].length-2))+"…**"; }).join(" ; "):"")); return; }
      done=true; var said=ins.map(function(i){ return i.value; }).join(" ; "); ins.forEach(function(i,k){ i.value=gs[k][0]; i.disabled=true; }); ck.remove(); mark("keep",ok,{q:"Rich words from memory: "+gs.map(function(g){ return g[1]; }).join(" ; "),a:said,want:gs.map(function(g){ return g[0]; }).join(" ; "),why:full,tries:n}); f.say(ok?"ok":"hint",ok?"**Yours now.** They work "+(P===0?"in any essay":P===1?"in any conversation":P===2?"in any presentation":"in the exam translation too")+".":"**Here they are.** Play the round again to make them count."); pose(ok?"glad":"brow"); bubble(ok?"THAT'S IT.":"SO CLOSE.",ok?"ok":"");
      if(P<3) speak("Now say it, without reading.",25,full,gs,P===1?r.q:null); if(r.full) whole(); var r2=el("div","row"); if(voice()) r2.appendChild(el("button","b","🔊 "+(ES?"Escuchar":"Écouter"),function(){ say(full); })); again(r2); nextBtn(r2); low.appendChild(r2); }
    ins.forEach(function(i,k){ i.addEventListener("keydown",function(e){ if(e.key==="Enter"){ e.preventDefault(); if(ins[k+1]&&!norm(ins[k+1].value)) ins[k+1].focus(); else test(); } }); i.addEventListener("input",function(){ i.classList.remove("no"); }); }); }
  function whole(){ var t=ROUNDS.map(function(_,i){ return i<4?(S.out||{})[i]:null; }).filter(Boolean); if(t.length<4) return; low.appendChild(el("h2",null,"The whole presentation: two minutes, no more")); low.appendChild(el("p",null,"These are the four parts you built: question, first source, second source, comparison. In the exam you may keep your RP3 form in front of you. Say it all once, then once more with less reading.")); t.forEach(function(x,i){ low.appendChild(el("p","read","<b>"+(i+1)+".</b> "+x)); }); speak("Two minutes. Slowly: this version takes well under that, so there is room for one more detail from each source.",120,t.join(" "),null,null); }

  /* a voice message: recording to listen back to, live captions, and a transcript */
  function speak(task,T,full,gs,cue){ var d=el("div","spk"), bar=el("div","tbar","<i></i>"), rw=el("div","row"), tn=el("div","trn"), au=el("div"), f=fbox(), fin=null, st=el("button","b","I have finished",function(){ if(fin) fin(); }), g=el("button","b p",(canMic()?"🎤 ":"⏱ ")+(T>60?"Voice message: 2 minutes":"Voice message: "+T+" seconds"),start); st.style.display="none"; add(rw,g,st); add(d,el("p","task",task),tn,bar,rw,f,au); low.appendChild(d); var busy=false;
    function state(){ tn.innerHTML=""; var m=TR.mode; if(m==="local") tn.appendChild(el("p","wh","<b>Transcript on.</b> Your voice stays on this device."));
      else if(m==="pack"){ var x=el("div","row"); x.appendChild(el("button","b","Turn on the transcript (one download)",function(){ this.disabled=true; this.textContent="Downloading the language pack…"; SR.install({langs:[TL()],processLocally:true}).then(function(ok){ TR.mode=ok?"local":"none"; TR.chosen=ok?"local":null; state(); },function(){ TR.mode="none"; state(); }); })); tn.appendChild(x); tn.appendChild(el("p","wh","The transcript is written on this device. Your voice does not leave it.")); }
      else if(m) tn.appendChild(el("p","wh","No transcript in this browser: it would have to send your voice elsewhere. You can still record and listen. For a transcript, open this page in Chrome on a computer.")); }
    trCheck(state);
    function start(){ if(busy) return; busy=true; g.style.display="none"; au.innerHTML=""; f.className="fb"; f.innerHTML=""; var go2=function(rec){ if(cue) say(plain(cue),function(){ run(rec); }); else run(rec); }, tr=TR.mode==="local"; if(tr&&/Android|iPhone|iPad/i.test(navigator.userAgent)) go2(null); else mic(go2); }
    function run(rec){ if(!d.isConnected){ if(rec) rec.kill(); return; } var t0=Date.now(), end=false, i=bar.querySelector("i"), iv, tr=TR.mode==="local"; var ear=tr?listen(function(t){ sub.textContent=t.slice(-110); sub.className="subt on"; }):null;
      st.style.display=""; if(rec) rec.go(); pose("lean"); bubble("I'M LISTENING"); f.say("hint",rec||ear?"**Recording. Speak!**":"**Speak!** No microphone here: say it to a friend or to the wall.");
      fin=function(){ if(end) return; end=true; clearInterval(iv); i.style.width="0"; st.style.display="none"; pose("glad"); bubble("GOT IT."); if(rec) rec.stop(function(u){ if(u){ var a=el("audio"); a.controls=true; a.src=u; add(au,el("p","meta","Your recording. It stays on this page and disappears when you leave the round."),a); } });
        var back=function(){ busy=false; g.style.display=""; g.textContent="🎤 Once more, better"; }; if(ear) ear.stop(function(t,err){ sub.className="subt"; back(); script(t,err); }); else { back(); f.say("ok","**Compare:** "+full); } };
      iv=setInterval(function(){ if(!d.isConnected){ clearInterval(iv); if(rec) rec.kill(); if(ear) ear.kill(); return; } var z=T-(Date.now()-t0)/1000; i.style.width=Math.max(0,100*z/T)+"%"; if(z<=0) fin(); },200); }
    /* the transcript against the student's own sentence: what the machine caught, never a mark */
    function script(t,err){ if(!t){ f.say("hint",(err&&err!=="no-speech"&&err!=="aborted"?"The transcript did not work this time ("+err+"). Your recording is not affected.":"The machine heard nothing. Speak closer to the microphone.")+"<br>**Compare:** "+full); return; }
      var key=function(x){ return bare(x).replace(/'/g," ").split(/[\s-]+/).filter(Boolean); }, heard=key(t), pool={}, got=0, all=0; heard.forEach(function(w){ pool[w]=(pool[w]||0)+1; });
      var out=full.split(/(\s+)/).map(function(w){ var k=key(w); if(!k.length) return w; all++; var ok=k.every(function(z){ return pool[z]>0; }); if(ok){ got++; k.forEach(function(z){ pool[z]--; }); } return ok?w:"<mark>"+w+"</mark>"; }).join("");
      var flat=" "+heard.join(" ")+" ", rich=(gs||[]).map(function(x){ return [x[0],flat.indexOf(" "+key(x[0]).join(" ")+" ")>=0]; });
      S.said=S.said||{}; S.said[cur+(T>60?"p":"")]={t:t,full:full}; save(); put({me:1,h:"<small>Voice message · transcript</small><span class='read'>"+t.replace(/</g,"&lt;")+"</span>"}); if(got/all>.75) post([{w:900,h:"Heard you, loud and clear."}]); else post([{w:900,h:"I lost you in places. Slower, and finish your words."}]);
      f.say("ok","**The machine wrote:** "+t.replace(/</g,"&lt;")+"<br>**Your sentence:** <span class='cmp'>"+out+"</span>"+(rich.length?"<br>**Rich words:** "+rich.map(function(x){ return x[0]+(x[1]?" ✓":" (not caught)"); }).join(" ; "):"")+"<br><span class='wh'>Highlighted words were not caught. Machines mishear too: listen to your recording before you worry. If you said it differently and well, even better. This is not counted in your score.</span>"); } }

  row.appendChild(el("button","b p","Send to "+N,send)); row.appendChild(el("button","b","🔎 Search the internet, quickly",search)); paint(); pose("brow"); me.pose("wait"); bubble(tutor?(r.hello||"RIGHT THEN."):P===1?"CAN YOU HEAR ME?":r.listen?"HEADPHONES ON.":"SO…?");
  if(P===1) put({h:"<span class='read'>"+md(r.q)+"</span>",fr:r.q}); post([{w:600,h:cur===0?(tutor?"Meter's on. Move the sliders, then send me what you've got.":P===3?(r.listen?"Listen first. Then build the answer.":"Read first. Then build the answer."):P>3?"One slider for each piece. Translate the meaning, not the words.":"Move the sliders, then send me one good "+(P?"answer":"sentence")+"."):"Next one. Send it when you're ready."}]); }};
/* transcripts travel with the revision sheet */
(function(){ var old=window.BBA_REVISION; window.BBA_REVISION=function(){ var o=old(), z=S.said||{}; Object.keys(z).forEach(function(k){ o.items.push({h:"Speaking", q:"What the machine wrote when you spoke (it can mishear)", a:z[k].t, open:true, model:z[k].full, missing:[], found:[]}); }); return o; }; })();

/* ================================================================ TRANSLATION WITH GAPS
   Typed answers, marked by the rules printed in the Edexcel mark scheme: endings, agreements and grammatical accents count;
   other accents and one small slip inside a long word do not. Two attempts; then the answer and the reason. */
ENG.gaps={items:function(r){ var o=[]; r.lines.forEach(function(l,a){ l.g.forEach(function(_,b){ o.push(a+"_"+b); }); }); return o; }, play:function(r,h){
  var CL=G.clue, NM=G.issue, n=0, over=false, A=[], act=null;
  function pl(s){ return norm(String(s).replace(/\s*'\s*/g,"'")); }
  function st(s){ return pl(s).replace(/ñ/g,"n~").normalize("NFD").replace(/[\u0300-\u036f]/g,""); }
  function strict(w){ return ES?/[áéíó]$/.test(w):/(é|ée|és|ées)$/.test(w)||/^(à|où|dû)$/.test(w); }
  function same(v,a){ v=pl(v); a=pl(a); if(v===a) return "ok"; var x=v.split(/[ ']/), y=a.split(/[ ']/), slip=0, acc=false; if(x.length!==y.length) return "no";
    for(var i=0;i<x.length;i++){ if(x[i]===y[i]) continue; if(st(x[i])===st(y[i])){ if(strict(y[i])||strict(x[i])) acc=true; continue; } if(y[i].length>6&&near(st(x[i]),st(y[i]))&&!slip){ slip=1; continue; } return "no"; } return acc?"acc":"ok"; }
  function near(p,q){ if(p[0]!==q[0]||p.slice(-5)!==q.slice(-5)||Math.abs(p.length-q.length)>1) return false; var i=0; while(p[i]===q[i]&&i<p.length) i++; var j=0; while(j<p.length-i&&j<q.length-i&&p[p.length-1-j]===q[q.length-1-j]) j++; return Math.max(p.length,q.length)-i-j<=1; }
  function rate(x){ var v=pl(x.i.value), z=x.g, c=[v]; x.pre.forEach(function(p){ if(p&&v.indexOf(p)===0) c.push(v.slice(p.length).trim()); });
    for(var k=0;k<c.length;k++){ for(var w in z.n) if(z.n[w]&&pl(w)===c[k]) return {k:"no",m:z.n[w]}; }
    var acc=false; for(k=0;k<c.length;k++) for(var a=0;a<z.a.length;a++){ var s=same(c[k],z.a[a]); if(s==="ok") return {k:"ok",a:z.a[a]}; if(s==="acc") acc=true; }
    return acc?{k:"no",m:"The letters are right, but here an accent changes the word: it counts in the exam."}:{k:"no",m:"Not yet: "+CL[z.i]+"."}; }
  h.appendChild(el("p","task",md(r.note)));
  var box=el("div","gp"); h.appendChild(box); var num=0;
  r.lines.forEach(function(l,a){ var en=el("p","gen",l.en), p=el("p","read gfr"), t=l.t.split("{}"); t.forEach(function(s,b){ p.appendChild(document.createTextNode(md(s))); if(b===t.length-1) return; var z=l.g[b], k=a+"_"+b, w=el("span","gw"), i=el("input","t gapt"); num++;
      i.size=Math.max(5,z.a[0].length+1); i.autocomplete="off"; i.autocapitalize="off"; i.spellcheck=false; i.setAttribute("autocorrect","off"); i.setAttribute("aria-label","Gap "+num+": "+z.h);
      add(w,add(el("span","gk"),el("sup",null,String(num)),i),el("span","gh","("+z.h+")")); p.appendChild(w); var last=s.replace(/\s+$/,"").split(/\s/).pop()||""; var x={i:i,g:z,k:k,n:num,s:l.en,pre:[/'$/.test(last)?pl(last):pl(last)+" "],w:w}; A.push(x);
      var old=S.m[pre()+cur+"."+k]; if(old&&old.ok){ i.value=z.a[0]; i.disabled=true; i.classList.add("ok"); x.done=1; }
      i.addEventListener("focus",function(){ act=x; }); i.addEventListener("input",function(){ i.classList.remove("no"); }); i.addEventListener("keydown",function(e){ if(e.key==="Enter"){ e.preventDefault(); var q=A.filter(function(y){ return !y.done&&y.n>x.n&&!norm(y.i.value); })[0]; if(q) q.i.focus(); else test(); } }); }); add(box,en,p); });
  if(A.every(function(x){ return x.done; })){ A.forEach(function(x){ x.done=0; x.i.value=""; x.i.disabled=false; x.i.classList.remove("ok"); }); }
  var bank=el("details","gb"); bank.appendChild(el("summary",null,"Word bank: the right words and as many wrong ones, mixed")); var bk=el("div","bank"), W=[];
  A.filter(function(x){ return !x.done; }).forEach(function(x){ W.push(x.g.a[0]); var t=Object.keys(x.g.n).filter(function(k){ return x.g.n[k]; })[0]; if(t) W.push(t); });
  shuffle(W.filter(function(w,i){ return W.indexOf(w)===i; })).forEach(function(w){ var b=el("button","b",w,function(){ var x=act&&!act.done?act:A.filter(function(y){ return !y.done&&!norm(y.i.value); })[0]; if(!x||over) return; x.i.value=w; x.i.classList.remove("no"); act=A.filter(function(y){ return !y.done&&y.n>x.n&&!norm(y.i.value); })[0]||null; if(act) act.i.classList.add("nxt"); A.forEach(function(y){ if(y!==act) y.i.classList.remove("nxt"); }); }); b.addEventListener("mousedown",function(e){ e.preventDefault(); }); bk.appendChild(b); }); bank.appendChild(bk); h.appendChild(bank);
  var row=el("div","row"), ck=el("button","b p",L.check,test), f=fbox(), low=el("div"); row.appendChild(ck); add(h,row,f,low);
  function show(x){ return x.g.a[0]; }
  function test(){ if(over) return; var open=A.filter(function(x){ return !x.done; }), em=open.filter(function(x){ return !norm(x.i.value); }); if(em.length===open.length){ f.say("hint","Fill in at least one gap first. The word bank can help."); return; }
    if(em.length&&!test.warned){ test.warned=1; f.say("hint",em.length+(em.length>1?" gaps are":" gap is")+" still empty. Try "+(em.length>1?"them":"it")+", or check again to go on."); em[0].i.focus(); return; } test.warned=0;
    n++; var no=[]; open.forEach(function(x){ var v=x.i.value, z=norm(v)?rate(x):{k:"no",m:"Empty: "+CL[x.g.i]+"."}; x.v=x.v||[]; x.v.push(v); if(z.k==="ok"){ x.done=1; x.i.value=z.a; x.i.disabled=true; x.i.classList.remove("no"); x.i.classList.add("ok"); rec(x,true,v); } else { x.i.classList.add("no"); no.push([x,z.m]); if(n===1){ S.slip=S.slip||{}; S.slip[cur+"."+x.k]=x.g.i; } } }); save();
    if(!no.length) return end([]);
    if(n<2){ bad(); f.say("no","**"+(A.length-no.length)+" of "+A.length+" right.** One more try for the red ones:<ul>"+no.map(function(x){ return "<li><b>"+x[0].n+"</b> · "+x[1]+"</li>"; }).join("")+"</ul>"); no[0][0].i.focus({preventScroll:true}); return; }
    no.forEach(function(x){ rec(x[0],false,x[0].i.value); }); end(no.map(function(x){ return x[0]; })); }
  function rec(x,ok,v){ mark(x.k,ok,{q:x.s+" ("+x.g.h+")",a:v,want:show(x),why:x.g.w,tries:n}); }
  function full(){ return r.lines.map(function(l,a){ var b=0; return l.t.replace(/\{\}/g,function(){ return l.g[b++].a[0]; }).replace(/^[a-zà-ÿ]/,function(c){ return c.toUpperCase(); }); }).join(" "); }
  function end(miss){ over=true; ck.remove(); bank.remove(); miss.forEach(function(x){ x.i.disabled=true; x.i.classList.remove("no"); x.i.classList.add("shown"); x.i.value=show(x); });
    f.say(miss.length?"hint":"ok",miss.length?"**"+(A.length-miss.length)+" of "+A.length+".** The missing answers are now in the text, in yellow. Play the passage again: only those gaps will be empty.":"**All "+A.length+" right.**");
    var t=el("table","gt"), hd="<tr><th></th><th>Answer</th><th>Why</th><th>In Paper 2</th></tr>"; t.innerHTML=hd+A.map(function(x){ return "<tr"+(miss.indexOf(x)>=0?" class='m'":"")+"><td>"+x.n+"</td><td class='read'>"+x.g.a.slice(0,3).join(" ; ")+"</td><td>"+md(x.g.w)+"</td><td>"+x.g.y+"</td></tr>"; }).join(""); low.appendChild(t);
    if(cur===ROUNDS.length-1){ var c={}; for(var k in S.slip||{}) c[S.slip[k]]=(c[S.slip[k]]||0)+1; var ks=Object.keys(c).sort(function(a,b){ return c[b]-c[a]; }).slice(0,3); if(ks.length) low.appendChild(el("p",null,md("**What to revise first**, from your first tries in all the passages: "+ks.map(function(k){ return NM[k]+" ("+c[k]+")"; }).join(" ; ")+"."))); }
    var r2=el("div","row"); if(voice()) r2.appendChild(el("button","b","🔊 "+(ES?"Escuchar":"Écouter"),function(){ say(full()); })); if(miss.length) r2.appendChild(el("button","b ag","Do the missed gaps again",function(){ go(cur); stage.scrollIntoView({block:"start"}); })); else again(r2); nextBtn(r2); low.appendChild(r2); }
}};
/* the browser's own voice, in the right language if the device has one */
function voice(){ try{ var q=G.lang==="es"?"es":"fr", v=speechSynthesis.getVoices().filter(function(x){ return x.lang.toLowerCase().indexOf(q)===0; }); return v.filter(function(x){return /-(fr|es)$/i.test(x.lang);})[0]||v[0]||null; }catch(e){ return null; } }
try{ speechSynthesis.getVoices(); }catch(e){}
function say(t,cb,rate){ var v=voice(), done=false, end=function(){ if(done) return; done=true; if(cb) cb(); }; if(!v){ setTimeout(end,900); return; } try{ speechSynthesis.cancel(); var u=new SpeechSynthesisUtterance(plain(t)); u.voice=v; u.lang=v.lang; u.rate=rate||.95; u.onend=u.onerror=end; speechSynthesis.speak(u); setTimeout(end,1500+plain(t).length*(rate?150:110)); }catch(e){ end(); } }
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
    var r=el("div","row"); add(r,el("button","b p",L.check,function(){ S.defi=t.value.trim(); if(wc(S.defi)<8){ f.say("hint","Write at least one full sentence, then check it."); return; } S.hits=[]; S.miss=[]; G.defi.ideas.forEach(function(i){ (new RegExp(i[1],"i").test(bare(S.defi))?S.hits:S.miss).push(i[0]); }); save(); f.say(S.miss.length?"hint":"ok",(S.hits.length?"**You have:** "+S.hits.join(" ; ")+".<br>":"")+(S.miss.length?"**Still to add:** "+S.miss.join(" ; ")+".":"All the ingredients are there.")+"<br>Not counted in your score. Now compare with the model."); md2.innerHTML="<p class='modele read' style='margin-top:12px'>"+md(G.defi.model)+"</p>"; })); add(d,r,f,md2); if(G.engine==="coach"||G.engine==="gaps"){ var fold=el("details","fold","<summary>"+L.defi+" · optional, for after the last round</summary>"); fold.appendChild(d); m.appendChild(fold); } else m.appendChild(d); }
  if (G.src){ m.appendChild(el("details","src","<summary>"+(G.srcTitle||"Where the facts come from")+"</summary><ul>"+G.src.map(function(s){ return "<li>"+(s[1]?'<a href="'+s[1]+'" target="_blank" rel="noopener">'+s[0]+"</a>":s[0])+"</li>"; }).join("")+"</ul>")); }
  var first = 0; for (var i=0;i<ROUNDS.length;i++){ if (!E.items(ROUNDS[i]).every(function(k){return S.m[pre()+i+"."+k];})){ first=i; break; } } go(first);
  var n=0, iv=setInterval(function(){ if (window.BBAMeter && document.getElementById("bba-kit")){ clearInterval(iv); report(); } else if(++n>50) clearInterval(iv); },100);
}
function pickRounds(){ ROUNDS = G.works ? G.works[S.work].rounds : G.rounds; }
window.BBAGames = {go:function(i){ go(i); }, state:function(){ return S; }, report:report, game:G};
if (document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot); else boot();
})();
