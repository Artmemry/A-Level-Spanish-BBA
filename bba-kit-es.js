/* dark mode: the shared switch (bba-theme.js, beside this file); activity pages use its filter */
(function(){ try{ if (window.__bbaTheme) return; window.__bbaThemeMode = "filter";
  var cs = document.currentScript, s = document.createElement("script");
  s.src = (cs && cs.src) ? cs.src.replace(/[^\/?#]*([?#].*)?$/, "bba-theme.js") : "bba-theme.js";
  (document.head || document.documentElement).appendChild(s); }catch(e){} })();
/* =====================================================================
   BBA activity kit — Spanish — v2.1 + feedback (12 Nov 2026):
   answer keys may carry an explanation; open answers get key-idea
   feedback and a model answer; radios and tick boxes are marked
   Drop-in replacement for bba-kit-es.js. Same <script src> tag, no page
   edits required.

   v1 gave you:  accent pad · tolerant marking · CSV download with a name.
   v2.1 adds:
     · autosave + resume        nothing is lost when the tab closes
     · Enter to submit          one field at a time, hands stay on keys
     · two attempts             a clue first, the answer only after that
     · spoken feedback          aria-live, so marking is announced
     · score hand-off           real scores stored for the hub to read
     · no duplicate pads        the kit's pad hides if the page has its own
   v3.1 (12 Dec 2026): one accent pad and one name box per page — see the end of the file.
   v3.0 (11 Dec 2026): the download is a one-side Word revision sheet
     (bba-docx.js): what to revise first with the reasons, the answers not
     yet found, key language, the texts in one line, a model answer. Pages
     with their own .txt/.csv download get it too. PDF only as fallback.
     · phone fixes              loads bba-mobile.css and bba-mobile.js

   It also speaks Spanish. The previous version's interface was in
   English on a Spanish site; the wording here follows the vocabulary
   the activities already use — Comprobar, Pista, Descargar, Reiniciar.

   The marking engine is shared with the French kit, and LANG below
   switches it onto the Spanish rules: a written stress mark that carries
   the tense (hablo / habló) must be exact, ñ is a letter and not an
   accent, and the pairs si/sí, tu/tú, el/él, mas/más are never
   interchangeable.

   Self-contained. No dependencies. Safe to paste into any page.
   v3.4 (21 Dec 2026): core + extension, and one mastery rule on every page:
     all questions answered, 80 % right. See "core + extension" near the end.
   ===================================================================== */
(function () {
"use strict";
if (window.__bbaKit) return;            // never install twice
window.__bbaKit = true;

/* ---- optional switches -------------------------------------------------
   Put this BEFORE the kit if a page needs different behaviour:
       window.BBA_KIT = {pad:false, save:false};   (script tag above this one)
   Keys and defaults:
     pad       true   floating accent pad (auto-off if the page has its own)
     name      true   name box
     check     true   "Comprobar" button
     download  true   "Descargar" button
     save      true   autosave and resume
     enter     true   Enter submits the focused field
     meter     true   progress counter and bar (BBAMeter)
     tries     2      wrong attempts allowed before the answer is shown
                      (set to 1 for the old behaviour, 0 for never reveal)
   ---------------------------------------------------------------------- */
var OPT   = window.BBA_KIT || {};
var ON    = function(k){ return OPT[k] !== false; };
var TRIES = (typeof OPT.tries === "number") ? OPT.tries : 2;

/* v3.2 — content mode is the default: accents, articles and small slips
   never stop a student who knows the answer. Grammar, accuracy and
   translation pages opt out with window.BBA_KIT = {strict:true}. */
var LENIENT = !(OPT.strict === true || OPT.lenient === false);
var LANG  = "es";                 // switches the shared engine onto the Spanish accent rules
var PAD   = ["á", "é", "í", "ó", "ú", "ü", "ñ", "¿", "¡", "«", "»"];
var PADUP = ["Á", "É", "Í", "Ó", "Ú", "Ü", "Ñ", "¿", "¡", "«", "»"];

var T = {
  "name": "Your name", "nameTitle": "Your name goes on the revision sheet you download", "caps": "Capitals",
  "check": "Check my answers", "download": "Download my revision sheet (Word)",
  "hide": "Make this bar smaller",
  "ready": "<b>1</b> Type your answers. <b>2</b> Press <b>Check my answers</b> to see what is right. <b>3</b> <b>Download my revision sheet</b> saves a Word file to keep: your corrections with the reasons, the key language, the texts and the model answers — with your name on it to hand in. Your work is saved on this device as you go.",
  "right": "Correct.",
  "accOk": "Right. Spelling: « {w} ».",
  "accGram": "This accent changes the word or the tense: it has to be written exactly.",
  "typo": "Right. Spelling: « {w} ».",
  "close": "Right. Spelling: « {w} ».",
  "wrong": "Not yet.", "blank": "No answer yet.",
  "exact": "exact", "accSlip": "accent slips", "typoSlip": "typing slips", "wrongN": "wrong", "blankN": "blank",
  "nameFirst": "Downloaded without a name. Type your name in the name box and download again before you hand it in.",
  "downloaded": "Downloaded: your revision sheet (Word). Keep it for revision — and hand it in if your teacher asks.",
  "noName": "(no name)",
  "noKeyTitle": "This page has no answer key.",
  "noKey": "Your answers are saved as you wrote them. Download my revision sheet gives you a Word file with the texts, the key language and your answers.",
  "noKeyCsv": "This page has no answer key: to be marked by the teacher.",
  "hStudent": "Student", "hActivity": "Activity", "hLink": "Link", "hDate": "Date",
  "hScore": "Score", "hBreak": "Breakdown", "hReview": "To review",
  "cItem": "Question", "cAnswer": "Your answer", "cExpected": "Expected",
  "cVerdict": "Result", "cNote": "Comment", "cTries": "Tries",
  "codes": {"ok":"Correct","accent":"Accepted (accent slip)","typo":"Accepted (typing slip)","no":"Wrong","empty":"Blank"},
  "again": "Nearly. Try again.",
  "tryAgain": "Not yet. Try again.",
  "seeAnswer": "Show the answer",
  "answerIs": "Answer:",
  "resumeQ": "You have already started this activity.",
  "resumeYes": "Carry on", "resumeNo": "Start again",
  "restored": "Your answers are back.",
  "cleared": "Activity cleared.",
  "saved": "saved",
  "reset": "Start again",
  "resetQ": "Delete your answers on this activity?",
  "clueWords": function(n){ return n === 1 ? "1 word" : n + " words"; },
  "clueLetters": function(n){ return n + " letters"; },
  "clueGenderM": "masculine (el / un)",
  "clueGenderF": "feminine (la / una)",
  "cluePlural": "plural (los / las)",
  "clueEnding": "The word is right; the ending is not.",
  "clueClose": "Nearly there. Look closely at the spelling.",
  "fbIdeas": function(a,b){ return "Key ideas found in your answer: " + a + " of " + b + "."; },
  "fbModel": "Show a model answer", "fbModelIs": "Model answer:", "fbCompare": "Now compare your answer with a model.",
  "fbOpenDone": "Written answers are not marked right or wrong: read the note under each one and compare with the model.",
  "fbTick": "This one should be ticked.", "fbNoTick": "This one should not be ticked.", "fbWhy": "Why:",
  "fbOpenCsv": "Written answers (self-checked against a model)",
  "clueStart": "Starts with:",
  "rTitle": "Work handed in", "rMarked": "Marked answers", "rWritten": "Written answers", "rOf": "out of",
  "rCorrect": "correct", "rDone": "completed", "rBlank": "Not answered", "rNoAns": "(no answer)",
  "rAnswer": "Answer:", "rExpected": "Expected:", "rIdeas": "Key ideas found:", "rMissing": "not found:",
  "rTicked": "ticked", "rNotTicked": "not ticked", "rTries": function(n){ return " (on try " + n + ")"; },
  "rUnmarked": "Not marked by the page: for the teacher to read.",
  "rV": {"ok":"Correct","accent":"Correct, with an accent slip","typo":"Accepted, with a typing slip","no":"Not correct","empty":"Not answered"}
};

/* ---------------------------------------------------------------- utils */
function deacc(s){ return s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").normalize("NFC"); }
function norm(s){
  return deacc(String(s||"")
      .toLowerCase()
      .replace(/[’‘`´]/g,"'")
      .replace(/[«»“”"]/g,"")
      .replace(/[.,;:!?¿¡()\[\]]/g,"")
      .replace(/\s+/g," ")
      .trim());
}
function keep(s){                        // lowercase + tidy, accents KEPT
  return String(s||"").toLowerCase()
      .replace(/[’‘`´]/g,"'").replace(/[«»“”"]/g,"")
      .replace(/[.,;:!?¿¡()\[\]]/g,"").replace(/\s+/g," ").trim();
}
/* v3.2 — Damerau–Levenshtein (optimal string alignment): swapping two
   neighbouring letters ("marhce") is ONE slip, not two. */
function lev(a,b){
  if(a===b) return 0;
  var m=a.length,n=b.length,i,j,d=[];
  if(!m) return n; if(!n) return m;
  for(i=0;i<=m;i++){ d[i]=[i]; }
  for(j=0;j<=n;j++){ d[0][j]=j; }
  for(i=1;i<=m;i++){
    for(j=1;j<=n;j++){
      var c=(a.charAt(i-1)===b.charAt(j-1))?0:1;
      d[i][j]=Math.min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1]+c);
      if(i>1&&j>1&&a.charAt(i-1)===b.charAt(j-2)&&a.charAt(i-2)===b.charAt(j-1)) d[i][j]=Math.min(d[i][j], d[i-2][j-2]+1);
    }
  }
  return d[m][n];
}
/* How many slips a word of this length may carry: none under 4 letters,
   one up to 7, two from 8 letters on. */
/* Fill the accepted spelling into a feedback line. */
function W(t,w){ return String(t).replace("{w}", w); }
function slipAllowance(len){ return len<4 ? 0 : (len<8 ? 1 : 2); }
/* Leading articles and determiners, on normalised text. */
var ARTS = /^(le |la |les |l'|un |une |des |du |de la |de l'|de |d'|au |aux |sa |son |ses |leur |leurs |ce |cet |cette |ces |el |los |las |lo |unos |unas |del |al |su |sus )/;
function stripArt(s){ var t=s, k=0; while(ARTS.test(t) && k<2){ t=t.replace(ARTS,""); k++; } return t.trim(); }
/* An accent that carries grammar or changes the word must be exact.
   One that is merely decorative costs no mark in the Edexcel scheme. */
function accentIsGrammatical(given, want){
  var g=keep(given), w=keep(want);
  if (LANG==="fr"){
    if (/é(e?s?)$/.test(w) !== /é(e?s?)$/.test(g)) return true;
    if (/^(a|à|ou|où|la|là|sur|sûr|du|dû|mur|mûr)$/.test(w) && w!==g) return true;
  } else {
    if (/[áéíóú]$/.test(w) !== /[áéíóú]$/.test(g)) return true;
    if (/í(a|as|an|amos|ais)$/.test(w) !== /í(a|as|an|amos|ais)$/.test(g)) return true;
    if (/^(si|sí|el|él|tu|tú|mi|mí|te|té|mas|más|se|sé|de|dé|solo|sólo|aun|aún|que|qué|como|cómo|cuando|cuándo|donde|dónde|porque|porqué)$/.test(w) && w!==g) return true;
    if (w.indexOf("ñ")>=0 !== (g.indexOf("ñ")>=0)) return true;
  }
  return false;
}
/* Strict mode (grammar drills): slips inside a word are tolerated, scaled
   to its length, but the ending — where the grammar lives — must be exact. */
function typoOnly(g,w){
  var A=g.split(" "), B=w.split(" "), i, a, b;
  if(A.length!==B.length) return false;
  var slips=0;
  for(i=0;i<A.length;i++){
    a=A[i]; b=B[i];
    if(a===b) continue;
    if(b.length<4) return false;
    if(a.slice(-2)!==b.slice(-2)) return false;
    if(lev(a,b)>slipAllowance(b.length)) return false;
    slips++;
  }
  return slips>0 && slips<=Math.max(1, Math.floor(B.length/2));
}
/* Content mode (window.BBA_KIT.lenient): comprehension, not spelling, is
   being tested. Articles are ignored, and a slip anywhere in a word —
   ending included (plural, gender) — is accepted within the allowance. */
function typoLoose(g,w){
  var A=g.split(" "), B=w.split(" "), i, a, b, slips=0;
  if(A.length!==B.length) return false;
  for(i=0;i<A.length;i++){
    a=A[i]; b=B[i];
    if(a===b) continue;
    if(lev(a,b)>slipAllowance(Math.max(b.length,4))) return false;
    slips++;
  }
  return slips>0;
}
/* ------------------------------------------------------------- marking */
/* Variants are written "a | b" or "a // b". Some older pages use "a,b" —
   accepted too, but only when no comma is followed by a space, so a prose
   answer like "En France, le système scolaire" is never split. */
function variants(expected){
  var s = String(expected);
  if (/\||\/\//.test(s)) return s.split(/\s*(?:\||\/\/)\s*/).filter(Boolean);
  if (/,(?!\s)/.test(s) && !/,\s/.test(s)) return s.split(/\s*,\s*/).filter(Boolean);
  return [s];
}
function judge(given, expected){
  var wants = variants(expected).filter(Boolean);
  var best = {code:"no", note:T.wrong, want:wants[0]};
  for (var i=0;i<wants.length;i++){
    var w = wants[i];
    if (!keep(given)) return {code:"empty", note:T.blank, want:wants[0]};
    if (keep(given)===keep(w))  return {code:"ok",   note:T.right, want:w};
    if (norm(given)===norm(w)){
      if (!LENIENT && accentIsGrammatical(given,w)) { best = {code:"no", note:T.accGram, want:w}; continue; }
      return {code:"accent", note:W(T.accOk,w), want:w};
    }
    if (typoOnly(norm(given), norm(w))) { if(best.code!=="accent" && best.code!=="typo") best={code:"typo", note:W(T.typo,w), want:w}; continue; }
    if (LENIENT){
      var g2=stripArt(norm(given)), w2=stripArt(norm(w));
      if (g2 && g2===w2) return (stripArt(keep(given))===stripArt(keep(w))) ? {code:"ok", note:T.right, want:w} : {code:"accent", note:W(T.accOk,w), want:w};
      if (g2 && typoLoose(g2,w2) && best.code!=="accent" && best.code!=="typo") best={code:"typo", note:W(T.close,w), want:w};
    }
  }
  return best;
}

/* ==========================================================  v2: CLUES  */
/* A clue narrows the search without handing the answer over. It is graded:
   shape of the answer first, then the specific slip if we can name it.    */
/* Two words count as the same word with a different ending when they share
   most of their opening letters — "alle" / "allee", "venue" / "venues". */
function sharedStem(a, b){
  var n = Math.min(a.length, b.length), i = 0;
  while(i < n && a.charAt(i) === b.charAt(i)) i++;
  return i >= Math.max(3, Math.ceil(Math.min(a.length,b.length) * 0.6));
}
function clueFor(given, want){
  var w = variants(want)[0].trim();
  var bits = [];

  var g = norm(given), nw = norm(w);

  // Name the slip when we can — this is worth more than any shape hint.
  var gw = g.split(" "), ww = nw.split(" ");
  if (g && gw.length === ww.length){
    var sameStems = true, endingWrong = false, i;
    for (i=0;i<ww.length;i++){
      if (gw[i] === ww[i]) continue;
      if (ww[i].length > 3 && sharedStem(gw[i], ww[i])) { endingWrong = true; }
      else { sameStems = false; break; }
    }
    if (sameStems && endingWrong) bits.push(T.clueEnding);
  }
  if (!bits.length && g && lev(g, nw) <= Math.max(2, Math.round(nw.length*0.2))) bits.push(T.clueClose);

  // Shape of the answer.
  var words = w.split(/\s+/).filter(Boolean);
  var shape = T.clueWords(words.length) + " · " + T.clueLetters(w.replace(/[^A-Za-zÀ-ÿ]/g,"").length);
  bits.push(shape);

  // Gender and number, when the answer carries an article. Spanish marks
  // both on the article, so this is a real hint and not a giveaway.
  var art = words[0] ? words[0].toLowerCase().replace(/[^a-zá-ú\u00f1']/g, "") : "";
  if (/^(el|un|del|al|este|ese|aquel)$/.test(art))        bits.push(T.clueGenderM);
  else if (/^(la|una|esta|esa|aquella)$/.test(art))       bits.push(T.clueGenderF);
  else if (/^(los|las|unos|unas|estos|estas)$/.test(art)) bits.push(T.cluePlural);

  // Initials.
  var initials = words.map(function(x){
    var m = x.match(/[A-Za-zÀ-ÿ]/);
    return m ? m[0] + "…" : "";
  }).filter(Boolean).join(" ");
  if (initials) bits.push(T.clueStart + " " + initials);

  return bits.join(" · ");
}

/* -------------------------------------------------- finding the answers */
var ANSWER_ATTRS = ["data-answer","data-ans","data-correct","data-solution","data-respuesta","data-reponse"];
function externalKey(){
  var k = {};
  try {
    var tag = document.getElementById("bba-answers");
    if (tag) k = JSON.parse(tag.textContent);
  } catch(e){}
  if (window.BBA_ANSWERS) { for (var p in window.BBA_ANSWERS) k[p]=window.BBA_ANSWERS[p]; }
  return k;
}
/* The label that reaches the teacher's CSV should be the question, not the
   word next to the box. We read the item the field sits in, minus the hint
   panel and the box's own label, and fall back to the label if that is empty. */
function cleanText(node, skip){
  var out = "";
  Array.prototype.forEach.call(node.childNodes, function(n){
    if(n.nodeType === 3){ out += n.nodeValue; return; }
    if(n.nodeType !== 1) return;
    if(n === skip) return;
    var tag = n.tagName;
    if(tag === "DETAILS" || tag === "SCRIPT" || tag === "STYLE" ||
       tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" ||
       tag === "BUTTON" || n.classList.contains("bba-tip")) return;
    out += cleanText(n, skip);
  });
  return out;
}
function labelFor(el){
  var lab = "";
  var labNode = null;
  if (el.id){ labNode = document.querySelector('label[for="'+el.id+'"]'); }
  if (!labNode) labNode = el.closest("label");
  if (labNode) lab = labNode.textContent.replace(el.value, "");
  if (!lab) lab = el.getAttribute("aria-label") || el.getAttribute("placeholder") || "";
  lab = (lab || "").replace(/\s+/g," ").trim();

  var q = "";
  var row = el.closest(".item,li,tr,fieldset,p,div");
  if (row) q = cleanText(row, labNode).replace(/\s+/g," ").trim();

  /* Prefer the question. "Ta réponse" is never worth carrying to a teacher. */
  var t = (q && q.length >= 6) ? q : (lab || q);
  t = (t || el.name || el.id || "").replace(/\s+/g," ").trim();
  return t.length > 90 ? t.slice(0,90) + "…" : t;
}
/* v2.4 — a key entry is either a plain answer ("a | b") or an object:
     {a:"answer | variant", why:"shown once the answer is settled"}   closed
     {model:"…", ideas:["label::stem|stem", …], why:"…"}              open
   Open answers are never marked right or wrong: the student is told which
   key ideas were found and can open a model answer to compare. Entries are
   looked up by id, name, or the kit's own field key ("~12" by position). */
function entryOf(el, key){
  var e=null, i;
  if (el.getAttribute("data-model")){
    e={model:el.getAttribute("data-model"), ideas:(el.getAttribute("data-ideas")||"").split(";").filter(Boolean), why:el.getAttribute("data-why")||""};
    return e;
  }
  for(i=0;i<ANSWER_ATTRS.length;i++){
    var v=el.getAttribute(ANSWER_ATTRS[i]);
    if(v!=null && v!==""){ return {a:v, why:el.getAttribute("data-why")||""}; }
  }
  if(el.id && key[el.id]!=null) e=key[el.id];
  else if(el.name && key[el.name]!=null) e=key[el.name];
  else { var fk=fieldKey(el); if(key[fk]!=null) e=key[fk]; }
  if(e==null) return null;
  if(typeof e!=="object") return {a:String(e), why:""};
  return e;
}
function isChoice(el){ var ty=(el.type||"").toLowerCase(); return ty==="radio"||ty==="checkbox"; }
function valueOf(el){
  var ty=(el.type||"").toLowerCase();
  if(ty==="checkbox") return el.checked ? "1" : "0";
  if(el.tagName==="SELECT") return el.options[el.selectedIndex] ? el.options[el.selectedIndex].text : "";
  return el.value;
}
function answerOf(el, key){
  var e0=entryOf(el, key);
  if(e0) return (e0.a!=null && e0.a!=="") ? String(e0.a) : null;
  var want=null, i;
  for(i=0;i<ANSWER_ATTRS.length;i++){
    var v=el.getAttribute(ANSWER_ATTRS[i]);
    if(v!=null && v!==""){ want=v; break; }
  }
  if(want==null && el.id   && key[el.id]!=null)   want=key[el.id];
  if(want==null && el.name && key[el.name]!=null) want=key[el.name];
  return want;
}
function marked(el){
  var ty=(el.type||"").toLowerCase();
  if (ty==="hidden"||ty==="button"||ty==="submit"||ty==="reset"||ty==="file") return false;
  if (el.closest("#bba-kit")) return false;
  return true;
}
function allFields(){
  return Array.prototype.filter.call(
    document.querySelectorAll("input,textarea,select"), marked);
}
function fields(){
  var key = externalKey(), out = [], seen = 0, radios = {};
  allFields().forEach(function(el){
    var ty=(el.type||"").toLowerCase();
    var want = answerOf(el, key), ent = entryOf(el, key);
    var open = (ent && want==null && ent.model) ? ent : null;
    if(want!=null || open) seen++;
    var val;
    if (ty==="checkbox" && want!=null) { if(want==="0" && !el.checked) return;   /* a box rightly left empty is not a question */
      val = el.checked ? "1" : "0"; }
    else if (ty==="radio" && want!=null) {
      radios[el.name] = radios[el.name] || {first:el, want:want, hit:false};
      if(!el.checked) return; radios[el.name].hit = true; val = el.value||"on"; }
    else if (ty==="radio"||ty==="checkbox") { if(!el.checked) return; val = el.value||"on"; }
    else if (el.tagName==="SELECT")    { val = el.options[el.selectedIndex] ? el.options[el.selectedIndex].text : ""; }
    else                                { val = el.value; }
    out.push({el:el, label:labelFor(el), value:val, want:want, key:fieldKey(el), open:open, why:ent?ent.why:""});
  });
  /* a keyed radio question nobody answered still counts, as a blank */
  for (var rn in radios){ if(!radios[rn].hit){ var r0=radios[rn];
    out.push({el:r0.first, label:labelFor(r0.first), value:"", want:r0.want, key:fieldKey(r0.first), blank:true, why:""}); } }
  out.__withAnswers = seen;
  return out;
}

/* =====================================================  v2: PERSISTENCE */
/* A key that survives a reload. ids and names first; otherwise position,
   which is stable because these pages are static.                        */
var KEYCACHE = null;
function fieldKey(el){
  if (el.id)   return "#"+el.id;
  if (el.name && (el.type==="radio"||el.type==="checkbox")) return "@"+el.name+"="+el.value;
  if (el.name) return "@"+el.name;
  if (!KEYCACHE){
    KEYCACHE = new Map();
    allFields().forEach(function(e,i){ KEYCACHE.set(e, "~"+i); });
  }
  return KEYCACHE.get(el) || "~?";
}
function storeKey(){
  var f = decodeURIComponent(location.pathname.split("/").pop() || "index");
  return "bba2:" + f;
}
var S = {v:2, name:"", ans:{}, tries:{}, done:{}, shown:{}, t:0};
var SAVE_OK = ON("save");
function loadState(){
  if(!SAVE_OK) return;
  try{
    var raw = localStorage.getItem(storeKey());
    if(raw){ var s = JSON.parse(raw); if(s && s.v===2){ S = s; S.ans=S.ans||{}; S.tries=S.tries||{}; S.done=S.done||{}; S.shown=S.shown||{}; } }
  }catch(e){}
}
var saveTimer = null;
function saveState(now){
  if(!SAVE_OK) return;
  clearTimeout(saveTimer);
  var write = function(){
    S.t = Date.now();
    try{ localStorage.setItem(storeKey(), JSON.stringify(S)); }
    catch(e){ /* quota or private mode: fail quietly, never break the page */ }
  };
  if(now) write(); else saveTimer = setTimeout(write, 400);
}
function captureAll(){
  if(!SAVE_OK) return;
  allFields().forEach(function(el){
    var k = fieldKey(el), ty=(el.type||"").toLowerCase();
    if(ty==="radio"||ty==="checkbox") S.ans[k] = el.checked ? 1 : 0;
    else if(el.tagName==="SELECT")    S.ans[k] = el.selectedIndex;
    else                              S.ans[k] = el.value;
  });
  saveState();
}
function hasSavedWork(){
  if(!SAVE_OK) return false;
  var k;
  for(k in S.ans){
    var v = S.ans[k];
    if(typeof v === "string" && v.trim()) return true;
    if(v === 1) return true;
    if(typeof v === "number" && v > 0) return true;
  }
  return !!(S.name && S.name.trim());
}
/* How many fields would actually change if we restored right now? Zero means
   the page has already restored its own state, and the prompt would be noise. */
function pendingRestore(){
  var n = 0;
  allFields().forEach(function(el){
    var v = S.ans[fieldKey(el)], ty=(el.type||"").toLowerCase();
    if(v===undefined || v===null) return;
    if(ty==="radio"||ty==="checkbox"){ if(!el.checked && v===1) n++; }
    else if(el.tagName==="SELECT"){ if(el.selectedIndex<=0 && v>0) n++; }
    else if(!el.value && typeof v==="string" && v.trim()) n++;
  });
  return n;
}
/* Restore only into fields the page has left empty, so a page with its own
   restore logic always wins and nothing is overwritten. */
function restoreAll(){
  var n = 0;
  allFields().forEach(function(el){
    var k = fieldKey(el), v = S.ans[k], ty=(el.type||"").toLowerCase();
    if(v===undefined || v===null) return;
    var changed = false;
    if(ty==="radio"||ty==="checkbox"){ if(!el.checked && v===1){ el.checked = true; changed = true; } }
    else if(el.tagName==="SELECT"){ if(el.selectedIndex<=0 && v>0){ el.selectedIndex = v; changed = true; } }
    else if(!el.value && v){ el.value = v; changed = true; }
    if(changed){
      n++;
      el.dispatchEvent(new Event("input",{bubbles:true}));
      el.dispatchEvent(new Event("change",{bubbles:true}));
    }
  });
  return n;
}
function clearState(){
  S = {v:2, name:S.name, ans:{}, tries:{}, done:{}, shown:{}, cnt:{}, t:0};
  try{ localStorage.removeItem(storeKey()); }catch(e){}
}
/* Real scores, in one shared place the hub can read later. */
function publishScore(scored, total, answered){
  try{
    var all = JSON.parse(localStorage.getItem("bba-scores") || "{}");
    var f = decodeURIComponent(location.pathname.split("/").pop() || "index");
    var prev = all[f] || {};
    all[f] = {
      title: (document.title||"").slice(0,120),
      score: scored, total: total,
      best: Math.max(scored, prev.best||0),
      attempts: (prev.attempts||0) + (LIVE.started ? 0 : 1),
      t: Date.now()
    };
    /* questions answered in this check: running total + per-day tally */
    var n = Math.max(0, +answered || 0), rec = all[f];
    rec.ans = (prev.ans||0) + n;
    rec.lg = {}; for (var k in (prev.lg||{})) rec.lg[k] = prev.lg[k];
    var day = String(Math.floor(Date.now()/86400000)); if (n) rec.lg[day] = (rec.lg[day]||0) + n;
    var ks = Object.keys(rec.lg).sort(function(a,b){return a-b;}); while (ks.length > 120) delete rec.lg[ks.shift()];
    localStorage.setItem("bba-scores", JSON.stringify(all));
  }catch(e){}
}

/* --------------------------------------------------------------- styles */
var CSS = ""
+ "#bba-kit{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;"
+ "font:14px/1.4 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;"
+ "background:#14283f;color:#fff;box-shadow:0 -2px 14px rgba(0,0,0,.22)}"
+ "#bba-kit *{box-sizing:border-box}"
+ "#bba-kit .bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 12px;max-width:1180px;margin:0 auto;height:auto!important;min-height:0!important;overflow:visible!important;background:transparent!important;border-radius:0!important;margin-top:0!important}"
+ "#bba-kit .act,#bba-kit .msg,#bba-kit .pad{height:auto;overflow:visible}"   /* pages with their own .bar / .act / .msg classes must not squash the strip */
+ "#bba-kit .pad{display:flex;gap:4px;flex-wrap:wrap}"
+ "#bba-kit .pad button{min-width:32px!important;width:auto!important;height:32px!important;border:1px solid rgba(255,255,255,.32);background:rgba(255,255,255,.08);"
+ "color:#fff;border-radius:6px;font-size:16px;cursor:pointer;padding:0 6px}"
+ "#bba-kit .pad button:hover{background:rgba(255,255,255,.22)}"
+ "#bba-kit .pad button.shift{font-size:12px;letter-spacing:.04em}"
+ "#bba-kit .pad button.shift.on{background:#fff;color:#14283f;font-weight:700}"
+ "#bba-kit input,#bba-kit button{font-family:inherit!important;margin:0!important;box-shadow:none!important;text-transform:none!important;letter-spacing:normal!important;line-height:normal!important;float:none!important;position:static!important;display:inline-flex!important;align-items:center;justify-content:center;min-height:0!important}"
+ "#bba-kit input.nm{height:32px!important;border-radius:6px;border:1px solid rgba(255,255,255,.32);"
+ "background:rgba(255,255,255,.08);color:#fff;padding:0 9px!important;flex:0 0 190px;width:190px!important;max-width:190px!important;font-size:14px!important;text-align:left}"
+ "#bba-kit input.nm::placeholder{color:rgba(255,255,255,.6)}"
+ "#bba-kit .act{margin-left:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap}"
+ "#bba-kit .act button{height:32px!important;width:auto!important;border-radius:6px;border:0;padding:0 14px!important;font-size:13px!important;font-weight:600;cursor:pointer}"
+ "#bba-kit .act .chk{background:#e8eefc;color:#14283f}"
+ "#bba-kit .act .dl{background:#2e7d52;color:#fff}"
+ "#bba-kit .act .rs{background:transparent;color:rgba(255,255,255,.8);border:1px solid rgba(255,255,255,.3)!important;font-weight:500}"
+ "#bba-kit .act .min{background:transparent;color:rgba(255,255,255,.75);border:1px solid rgba(255,255,255,.3)!important;padding:0 10px!important}"
+ "#bba-kit .msg{padding:0 12px 9px;max-width:1180px;margin:0 auto;font-size:12.5px;color:#cfe0f5}"
+ "#bba-kit .msg b{color:#fff}"
+ "#bba-kit .sv{font-size:11px;color:rgba(255,255,255,.5);white-space:nowrap}"
+ "#bba-kit.small .bar .pad,#bba-kit.small .bar .nm,#bba-kit.small .msg,#bba-kit.small .sv,#bba-kit.small .act .dl,#bba-kit.small .act .rs{display:none!important}"
+ "#bba-kit.small .bar{flex-wrap:nowrap;padding:6px 10px}#bba-kit.small .act{flex-wrap:nowrap;gap:6px}"
+ "#bba-kit.small .bba-meter{padding-top:6px}"
+ "@media (max-width:640px){#bba-kit.small .lg{display:none}#bba-kit.small .act button,#bba-kit.small .act .bba-send{padding:0 10px!important}}"
+ "#bba-kit .home{color:#cfe0f5;text-decoration:none;font-size:13px;font-weight:600;white-space:nowrap;display:inline-flex;align-items:center;height:32px;padding:0 8px;border:1px solid rgba(255,255,255,.3);border-radius:6px}"
+ "#bba-kit .home:hover{background:rgba(255,255,255,.14);color:#fff}"
+ "#bba-kit .act .bba-send{display:inline-flex;align-items:center;height:32px;padding-top:0!important;padding-bottom:0!important}"
/* resume prompt */
+ "#bba-resume{position:fixed;left:50%;transform:translateX(-50%);bottom:84px;z-index:2147483001;"
+ "max-width:min(560px,94vw);background:#fff;color:#14283f;border:1px solid #cfd8e6;border-left:5px solid #b8860b;"
+ "border-radius:8px;box-shadow:0 8px 30px rgba(0,0,0,.24);padding:14px 16px;"
+ "font:14px/1.45 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif}"
+ "#bba-resume p{margin:0 0 10px}"
+ "#bba-resume .r{display:flex;gap:8px;flex-wrap:wrap}"
+ "#bba-resume button{font:inherit;font-weight:600;border-radius:6px;padding:7px 14px;cursor:pointer;border:1px solid #cfd8e6;background:#fff;color:#14283f}"
+ "#bba-resume button.go{background:#2e7d52;border-color:#2e7d52;color:#fff}"
/* per-field marking */
+ ".bba-ok{outline:2px solid #2e7d52!important;outline-offset:1px}"
+ ".bba-warn{outline:2px solid #b8860b!important;outline-offset:1px}"
+ ".bba-bad{outline:2px solid #c0392b!important;outline-offset:1px}"
+ ".bba-tip{display:block;font:12.5px/1.4 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;"
+ "margin-top:4px;color:#7a5c00}"
+ ".bba-tip.bad{color:#a5281b}.bba-tip.good{color:#1d5a3a}"
+ ".bba-tip{flex-basis:100%}"
+ ".bba-tip .bba-ctx{display:block;margin-top:3px;color:#3d4a5c;font-style:normal}.bba-tip .bba-ctx i{font-style:normal;font-weight:600}"
+ ".bba-tip .bba-ctx b{background:#fff1c2;color:#14283f;padding:0 2px;border-radius:2px}"
+ ".bba-tip .bba-claim{display:inline-block;margin:4px 0 0 0;font-weight:600}"
/* vocabulary tables on a phone: the word column must stay visible beside the answer box */
+ "@media (max-width:640px){table.vocab{display:table!important;table-layout:fixed!important;width:100%!important}"
+ "table.vocab td{display:table-cell!important}table.vocab td.es{width:40%!important;overflow-wrap:anywhere}"
+ "table.vocab input[type=text],table.vocab input:not([type]){min-width:0!important;width:100%!important;box-sizing:border-box}}"
+ ".bba-tip.open{color:#2b3a55;background:#eef2f8;border-left:3px solid #5a6f8f;padding:6px 10px;margin-top:6px;border-radius:4px}"
+ ".bba-tip .bba-ideas{display:block;margin:3px 0}.bba-tip .bba-ideas span{display:inline-block;margin-right:12px}"
+ ".bba-tip .bba-ideas .hit{color:#1d5a3a}.bba-tip .bba-ideas .miss{color:#6b5b3e}"
+ ".bba-tip .bba-model{display:block;margin-top:4px;color:#2b2418}"
+ ".bba-tip .rv{font:inherit;background:none;border:0;border-bottom:1px dotted currentColor;color:inherit;"
+ "cursor:pointer;padding:0;margin-left:8px}"
+ ".bba-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}"
/* v2.2 progress meter: how many answered, how many right, filling green */
+ ".bba-meter{display:flex;align-items:center;gap:12px;padding:8px 12px 0;max-width:1180px;margin:0 auto;"
+ "font:13px/1.3 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#cfe0f5}"
+ ".bba-meter .t{white-space:nowrap}"
+ ".bba-meter b{color:#fff;font-size:15px;font-weight:700}"
+ ".bba-meter .trk{flex:1 1 160px;min-width:110px;height:9px;border-radius:99px;background:rgba(255,255,255,.16);position:relative;overflow:hidden}"
+ ".bba-meter .trk i{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:99px;transition:width .45s ease}"
+ ".bba-meter .trk .a{background:rgba(120,200,150,.42)}"
+ ".bba-meter .trk .c{background:#3fbf74}"
+ ".bba-meter.full .t{color:#bff0d2}"
+ ".bba-meter.solo{position:fixed;left:0;right:0;bottom:0;max-width:none;background:#14283f;padding:9px 14px;z-index:2147483000;box-shadow:0 -2px 14px rgba(0,0,0,.22)}"
+ ".bba-sec{display:inline-block;margin-left:10px;padding:4px 9px;border-radius:99px;background:#ecebe6;color:#5a6470;"
+ "font:600 12px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;vertical-align:middle;letter-spacing:0;text-transform:none}"
+ ".bba-sec.part{background:#dcefe3;color:#1d5a3a}"
+ ".bba-sec.full{background:#2e7d52;color:#fff}";

/* ------------------------------------------------------------------ UI */
var last = null;                          // last focused text field
function isTypable(el){
  return el && (el.tagName==="TEXTAREA" ||
    (el.tagName==="INPUT" && /^(text|search|email|url|tel|)$/i.test(el.type)));
}
document.addEventListener("focusin", function(e){
  var el=e.target;
  if(el && !el.closest("#bba-kit") && isTypable(el)) last = el;
});

var UI = null;                            // {msg, live, name()}

function build(){
  if(!ON("pad") && !ON("name") && !ON("check") && !ON("download")) return;
  var st=document.createElement("style"); st.textContent=CSS; document.head.appendChild(st);

  var kit=document.createElement("div"); kit.id="bba-kit";
  var bar=document.createElement("div"); bar.className="bar";

  var nm=document.createElement("input");
  nm.className="nm"; nm.type="text"; nm.placeholder=T.name; nm.setAttribute("aria-label",T.name); nm.title=T.nameTitle;
  /* the name typed last, anywhere on the site, before the one this page remembers */
  try{ nm.value = S.name = localStorage.getItem("bba-name") || S.name || ""; }catch(e){ nm.value = S.name || ""; }
  nm.addEventListener("input",function(){
    S.name = nm.value.trim();
    try{ localStorage.setItem("bba-name", S.name); }catch(e){}
    saveState();
  });
  var here=(location.pathname.split("/").pop()||"index.html").toLowerCase();
  if(!/^(index|teacher)[^/]*\.html$/.test(here) && here!==""){
    var home=document.createElement("a"); home.className="home"; home.href="index.html"; home.title="All activities";
    home.setAttribute("aria-label","All activities"); home.innerHTML='\u2190<span class="lg">\u00a0All activities</span>';
    bar.appendChild(home);
  }
  if(ON("name")) bar.appendChild(nm);

  /* The kit's pad steps aside when the page already has one of its own. */
  var ownPad = !!document.querySelector(
    "#accentPad,#padToggle,#padtoggle,#pad,#teclado,#clavier,#keyboard,#accentKeyboard,#virtualKeyboard,.accent-pad,.accent-row,#accent-row-primary,.accent-key,.accent-btn,.btn-accent,.accent-keyboard,.accent-buttons,.keyboard,.keyboard-btn,.keyboard-keys,.floating-keyboard,[data-accent-pad]");
  var wantPad = (OPT.pad === true) || ON("pad");   /* v3.1: the bar's pad always shows; a page's own pad is hidden below */

  var pad=document.createElement("div"); pad.className="pad";
  var up=false, keys=[];
  var shift=document.createElement("button");
  shift.type="button"; shift.className="shift"; shift.textContent="ABC";
  shift.title=T.caps;
  shift.addEventListener("click",function(){
    up=!up; shift.classList.toggle("on",up);
    keys.forEach(function(o){ o.b.textContent = up ? o.U : o.l; });
  });
  pad.appendChild(shift);
  PAD.forEach(function(ch,i){
    var b=document.createElement("button"); b.type="button"; b.textContent=ch;
    b.setAttribute("aria-label",ch);
    b.addEventListener("mousedown",function(ev){ ev.preventDefault(); });
    b.addEventListener("click",function(){ insert(up?PADUP[i]:ch); });
    keys.push({b:b,l:ch,U:PADUP[i]});
    pad.appendChild(b);
  });
  if(wantPad) bar.appendChild(pad);

  var sv=document.createElement("span"); sv.className="sv";

  var act=document.createElement("div"); act.className="act";
  var chk=document.createElement("button"); chk.type="button"; chk.className="chk"; (function(){ var w=String(T.check).split(" "); chk.textContent=w.shift(); if(w.length){ var lg=document.createElement("span"); lg.className="lg"; lg.textContent="\u00a0"+w.join(" "); chk.appendChild(lg); } })();
  var dl =document.createElement("button"); dl.type="button";  dl.className="dl";  dl.textContent=T.download;
  var rs =document.createElement("button"); rs.type="button";  rs.className="rs";  rs.textContent=T.reset;
  var min=document.createElement("button"); min.type="button"; min.className="min"; min.textContent="–";
  min.title=T.hide;
  min.addEventListener("click",function(){
    kit.classList.toggle("small");
    min.textContent = kit.classList.contains("small") ? "+" : "–";
    pack();
  });
  act.appendChild(sv);
  if(ON("check")) act.appendChild(chk);
  if(ON("download")) act.appendChild(dl);
  if(SAVE_OK) act.appendChild(rs);
  act.appendChild(min);
  bar.appendChild(act);

  var msg=document.createElement("div"); msg.className="msg";
  msg.setAttribute("aria-live","polite");
  msg.setAttribute("role","status");
  msg.innerHTML = (ON("check")||ON("download")) ? T.ready : "";

  var live=document.createElement("div");
  live.className="bba-sr"; live.setAttribute("aria-live","polite"); live.setAttribute("role","status");

  kit.appendChild(bar); kit.appendChild(msg); kit.appendChild(live);
  document.body.appendChild(kit);

  chk.addEventListener("click", function(){ check(msg); });
  dl .addEventListener("click", function(){ download(nm.value.trim(), msg); });
  rs .addEventListener("click", function(){
    if(!confirm(T.resetQ)) return;
    clearState(); clearTips();
    allFields().forEach(function(el){
      var ty=(el.type||"").toLowerCase();
      if(ty==="radio"||ty==="checkbox") el.checked=false;
      else if(el.tagName==="SELECT") el.selectedIndex=0;
      else el.value="";
    });
    msg.textContent = T.cleared;
  });

  /* Some activities pin their own controls to the bottom of the screen — an
     accent keypad, its show/hide button. The bar sits above everything, so
     those would vanish under it: each one is lifted to sit just above the
     bar, by the bar's own height, whenever the bar changes size. */
  function liftOthers(){
    var h = kit.offsetHeight, all = document.body.getElementsByTagName("*");
    for (var i = 0; i < all.length; i++){
      var el = all[i];
      if (el === kit || kit.contains(el) || el.id === "bba-resume") continue;
      if (el.dataset.bbaBottom == null){
        var cs = getComputedStyle(el);
        if (cs.position !== "fixed") continue;
        var b = parseFloat(cs.bottom);
        if (isNaN(b) || b > 240 || cs.top !== "auto" && parseFloat(cs.top) <= 0) continue;  /* pinned low, not a full-screen layer */
        el.dataset.bbaBottom = b;
      }
      /* once the page moves it itself (a dragged keypad), it is left alone */
      if (el.dataset.bbaSet && el.style.bottom !== el.dataset.bbaSet){ el.dataset.bbaBottom = "off"; }
      if (el.dataset.bbaBottom === "off") continue;
      el.style.bottom = el.dataset.bbaSet = (parseFloat(el.dataset.bbaBottom) + h) + "px";
    }
  }
  function pack(){ document.body.style.paddingBottom = (kit.offsetHeight+12)+"px"; try{ liftOthers(); }catch(e){} }
  pack(); window.addEventListener("resize", pack);
  /* controls a page builds a moment after loading are caught too */
  setTimeout(pack, 600); setTimeout(pack, 2000);
  if (window.ResizeObserver) try{ new ResizeObserver(function(){ pack(); }).observe(kit); }catch(e){}

  /* On a narrow screen the bar must not swallow the page. */
  if (window.matchMedia && window.matchMedia("(max-width:640px)").matches){
    kit.classList.add("small"); min.textContent="+"; pack();
  }

  UI = {msg:msg, live:live, sv:sv, kit:kit, pack:pack, name:function(){return nm.value.trim();}};
  return UI;
}
function say(text){ if(UI && UI.live) UI.live.textContent = text; }
function flashSaved(){
  if(!UI || !UI.sv) return;
  UI.sv.textContent = T.saved;
  clearTimeout(flashSaved._t);
  flashSaved._t = setTimeout(function(){ if(UI&&UI.sv) UI.sv.textContent=""; }, 1400);
}
function insert(ch){
  var el=last;
  if(!el){ var c=document.querySelector("textarea,input[type=text]"); if(c){ c.focus(); el=last=c; } }
  if(!el) return;
  el.focus();
  var s=el.selectionStart, e=el.selectionEnd;
  if(typeof s==="number"){
    el.value = el.value.slice(0,s) + ch + el.value.slice(e);
    el.selectionStart = el.selectionEnd = s + ch.length;
  } else { el.value += ch; }
  el.dispatchEvent(new Event("input",{bubbles:true}));
  el.dispatchEvent(new Event("change",{bubbles:true}));
}

/* ===============================================  v2: RESUME / AUTOSAVE */
function wireAutosave(){
  if(!SAVE_OK) return;
  document.addEventListener("input", function(e){
    if(!e.target || e.target.closest("#bba-kit") || !marked(e.target)) return;
    var el = e.target, k = fieldKey(el);
    S.ans[k] = (el.tagName==="SELECT") ? el.selectedIndex : el.value;
    saveState(); flashSaved();
  }, true);
  document.addEventListener("change", function(e){
    if(!e.target || e.target.closest("#bba-kit") || !marked(e.target)) return;
    var el = e.target, ty=(el.type||"").toLowerCase(), k = fieldKey(el);
    if(ty==="radio"||ty==="checkbox") S.ans[k] = el.checked ? 1 : 0;
    else if(el.tagName==="SELECT")    S.ans[k] = el.selectedIndex;
    else                              S.ans[k] = el.value;
    saveState(); flashSaved();
  }, true);
  window.addEventListener("beforeunload", function(){ saveState(true); });
  window.addEventListener("pagehide",     function(){ saveState(true); });
  document.addEventListener("visibilitychange", function(){
    if(document.visibilityState === "hidden") saveState(true);
  });
}
function offerResume(){
  if(!SAVE_OK || !hasSavedWork()) return;
  if(!pendingRestore()) return;      // the page restored itself; say nothing
  var box = document.createElement("div");
  box.id = "bba-resume";
  box.setAttribute("role","dialog");
  box.setAttribute("aria-label", T.resumeQ);
  var p = document.createElement("p"); p.textContent = T.resumeQ;
  var row = document.createElement("div"); row.className = "r";
  var go = document.createElement("button"); go.type="button"; go.className="go"; go.textContent = T.resumeYes;
  var no = document.createElement("button"); no.type="button"; no.textContent = T.resumeNo;
  row.appendChild(go); row.appendChild(no);
  box.appendChild(p); box.appendChild(row);
  document.body.appendChild(box);
  go.addEventListener("click", function(){
    var n = restoreAll();
    box.remove();
    if(UI) UI.msg.textContent = T.restored;
    say(T.restored);
  });
  no.addEventListener("click", function(){ clearState(); box.remove(); });
  go.focus();
}

/* =========================================  v2: ENTER + FOCUS MOVEMENT */
function nextField(from){
  var list = allFields().filter(isTypable);
  var i = list.indexOf(from);
  for(var j=i+1;j<list.length;j++){ if(!list[j].value.trim()) return list[j]; }
  return list[i+1] || null;
}
function focusBelowBar(el){
  if(!el) return;
  el.focus();
  try{
    var kit = document.getElementById("bba-kit");
    var pad = kit ? kit.offsetHeight + 24 : 24;
    var r = el.getBoundingClientRect();
    if(r.bottom > window.innerHeight - pad) window.scrollBy(0, r.bottom - (window.innerHeight - pad));
  }catch(e){}
}
/* Bubble phase, and we stand down if the page already handled the key.
   A page with its own Enter behaviour keeps it; the kit only fills the gap. */
function wireEnter(){
  if(OPT.enter === false) return;
  document.addEventListener("keydown", function(e){
    var el = e.target;
    if(e.defaultPrevented) return;
    if(!el || el.closest("#bba-kit") || !marked(el) || !isTypable(el)) return;
    if(e.key !== "Enter") return;
    // In a textarea Enter is a newline; Ctrl/Cmd+Enter submits instead.
    if(el.tagName === "TEXTAREA" && !(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    var key = externalKey(), want = answerOf(el, key), ent = entryOf(el, key);
    if(want == null && ent && ent.model){ checkOpen(el, ent); return; }
    if(want == null){ focusBelowBar(nextField(el)); return; }
    var v = checkOne(el, want);
    if(v && (v.code === "ok" || v.code === "accent" || v.code === "typo")) focusBelowBar(nextField(el));
  }, false);
}

/* ==============================================  v2: PER-FIELD MARKING */
/* v2.4 — a tip for a radio or a tick box goes under the whole option (or
   the whole set of options), never inside the label next to the button. */
function tipAnchor(el){
  var ty=(el.type||"").toLowerCase();
  if(ty==="radio" && el.name){
    var all=document.querySelectorAll('input[type="radio"][name="'+el.name.replace(/"/g,'\\"')+'"]');
    var last=all[all.length-1]||el; return last.closest("label")||last;
  }
  if(ty==="checkbox") return el.closest("label")||el;
  return el;
}
function optionText(el, value){
  try{
    var o=document.querySelector('input[type="radio"][name="'+el.name.replace(/"/g,'\\"')+'"][value="'+String(value).replace(/"/g,'\\"')+'"]');
    if(!o) return value;
    var l=o.closest("label")||o.parentNode; return (l.textContent||"").replace(/\s+/g," ").trim()||value;
  }catch(e){ return value; }
}
function tipFor(el){
  el = tipAnchor(el);
  var n = el.nextSibling;
  while(n){ if(n.nodeType===1 && n.classList && n.classList.contains("bba-tip")) return n; n = n.nextSibling; }
  return null;
}
function setTip(el, text, cls, revealFn){
  var tip = tipFor(el);
  el = tipAnchor(el);
  if(!tip){
    tip = document.createElement("small");
    tip.className = "bba-tip";
    if(el.parentNode) el.parentNode.insertBefore(tip, el.nextSibling);
  }
  tip.className = "bba-tip" + (cls ? " " + cls : "");
  tip.textContent = text;
  if(revealFn){
    var b = document.createElement("button");
    b.type = "button"; b.className = "rv"; b.textContent = T.seeAnswer;
    b.addEventListener("click", revealFn);
    tip.appendChild(b);
  }
  return tip;
}
function paint(el, cls){
  el.classList.remove("bba-ok","bba-warn","bba-bad");
  if(cls) el.classList.add(cls);
}
/* ------------------------------------------------- vocabulary in context
   For a word asked on its own (a vocabulary row, a short prompt), a wrong
   answer also shows the sentence on this page where the word is used, with
   the word in bold, so the meaning comes from its context. When the answer
   is expected in English, the student can count an answer that means the
   same: English has too many good translations to list them all. Each such
   claim is kept in the student's record. */
function vFold(s){ return String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[’‘]/g,"'"); }
function vPrompt(el){
  var tr = el.closest("tr");
  if (tr){
    var cells = Array.prototype.filter.call(tr.children, function(c){ return !c.querySelector("input,select,textarea"); });
    if (cells.length){ var t = cells[0].textContent.replace(/\s+/g," ").trim(); if (t && t.split(" ").length <= 6) return t; }
  }
  var q = el.getAttribute("data-q") || "";
  var m = /—\s*([^—]+)$/.exec(q);
  if (m){ var t2 = m[1].trim(); if (t2 && !/^\d+$/.test(t2) && t2.split(" ").length <= 6) return t2; }
  return "";
}
var V_ART = /^(?:(?:le|la|les|un|une|des|du|de la|se|el|los|las|lo|unos|unas|al|del)\s+|(?:l|s|de l)['’]\s*)/i;
function vTerm(prompt){ return String(prompt||"").replace(/\(.*?\)/g,"").replace(V_ART,"").replace(/^(to|être|estar|ser)\s+/i,"").trim(); }
function vIntoEnglish(want, prompt){
  if (!prompt || !/[A-Za-zÀ-ÿ]{3,}/.test(prompt)) return false;          /* "1a", "7b": a numbered gap, not a word */
  var pt = vFold(vTerm(prompt));
  /* "hermoso" → "hermosa", "inglés" → "ingleses": a changed form of the same word, not a translation */
  var same = String(want||"").split(/\s*[|;]\s*/).some(function(a){ var fa = vFold(a); return fa.length >= 3 && pt.length >= 3 && fa.slice(0,4) === pt.slice(0,4) && Math.abs(fa.length - pt.length) <= 4; });
  if (same) return false;
  var alts = String(want||"").split(/\s*[|;]\s*/).filter(Boolean);
  if (!alts.length) return false;
  return alts.every(function(a){ return /^[A-Za-z][A-Za-z '’\-(),\/.]*$/.test(a) && !/^(le|la|les|l'|un|une|des|du|el|los|las|unos|unas)\b/i.test(a); })
         && vFold(alts[0]) !== vFold(prompt);
}
var V_SENT = null;
function vSentences(){
  if (V_SENT) return V_SENT;
  V_SENT = [];
  var nodes = document.querySelectorAll("p,li,td,blockquote,.ev,.frase,.s,.texte,.texto,.lectura,.reading,.text");
  Array.prototype.forEach.call(nodes, function(n){
    if (n.closest("#bba-kit,#bba-parts,.bba-tip,table.vocab,header,nav,footer,script,style")) return;
    if (n.querySelector("input,select,textarea")) return;
    if (n.querySelector("p,li,td")) return;                 /* leaves only, so each sentence counts once */
    var t = (n.textContent||"").replace(/\s+/g," ").trim();
    if (t.length < 25) return;
    t.split(/(?<=[.!?…»])\s+(?=[A-ZÀ-ÖØ-Þ«¿¡])/).forEach(function(s){ if (s.length >= 20) V_SENT.push(s); });
  });
  return V_SENT;
}
function vContext(el, prompt){
  var term = vTerm(prompt); if (!term || term.length < 3) return null;
  var ft = vFold(term), words = ft.split(/\s+/);
  var esc = function(x){ return x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"); };
  var tries = [new RegExp("(^|[^a-z0-9])(" + esc(ft) + ")(?=[^a-z0-9]|$)")];
  /* an inflected form: the same stem with a different ending */
  if (words.length === 1 && ft.length >= 5) tries.push(new RegExp("(^|[^a-z0-9])(" + esc(ft.slice(0, ft.length - 2)) + "[a-z]{0,4})(?=[^a-z0-9]|$)"));
  /* a phrase not found as such: its longest word, then that word's stem */
  if (words.length > 1){
    var lw = words.slice().sort(function(a,b){ return b.length - a.length; })[0];
    if (lw.length >= 5){
      tries.push(new RegExp("(^|[^a-z0-9])(" + esc(lw) + ")(?=[^a-z0-9]|$)"));
      tries.push(new RegExp("(^|[^a-z0-9])(" + esc(lw.slice(0, lw.length - 2)) + "[a-z]{0,4})(?=[^a-z0-9]|$)"));
    }
  }
  var own = el.closest("tr,li,.item") || el;
  var S0 = vSentences();
  for (var r = 0; r < tries.length; r++){
    for (var i = 0; i < S0.length; i++){
      var s = S0[i], fs = vFold(s), m = tries[r].exec(fs);
      if (!m) continue;
      if (own.textContent && own.textContent.indexOf(s) >= 0) continue;
      var at = m.index + m[1].length, len = m[2].length;
      /* folding keeps the length for these scripts, so positions carry over */
      var a = Math.max(0, at - 70), b = Math.min(s.length, at + len + 70);
      while (a > 0 && s[a-1] !== " ") a--; while (b < s.length && s[b] !== " ") b++;
      return {pre:(a > 0 ? "…" : "") + s.slice(a, at), hit:s.slice(at, at + len), post:s.slice(at + len, b) + (b < s.length ? "…" : "")};
    }
  }
  return null;
}
function vAddContext(el, tip){
  if (!tip || tip.querySelector(".bba-ctx")) return;
  var prompt = vPrompt(el); if (!prompt) return;
  var c = vContext(el, prompt); if (!c) return;
  var box = document.createElement("span"); box.className = "bba-ctx";
  var lab = document.createElement("i"); lab.textContent = "On this page: ";
  var q = document.createElement("span");
  q.appendChild(document.createTextNode("« " + c.pre)); var b = document.createElement("b"); b.textContent = c.hit; q.appendChild(b);
  q.appendChild(document.createTextNode(c.post + " »"));
  box.appendChild(lab); box.appendChild(q); tip.appendChild(box);
}
function vAddClaim(el, tip, val, want, k){
  if (!tip || !String(val||"").trim()) return;
  var prompt = vPrompt(el); if (!vIntoEnglish(want, prompt)) return;
  var b = document.createElement("button");
  b.type = "button"; b.className = "rv bba-claim"; b.textContent = "Same meaning? Count it";
  b.title = "If your English means the same as the answer shown, count it as right.";
  b.addEventListener("click", function(){
    S.done[k] = 1; S.claim = S.claim || {}; S.claim[k] = String(val).slice(0, 80); saveState();
    paint(el, "bba-ok");
    var t = setTip(el, "Counted as right: " + String(val).trim() + " (" + want.split(/\s*[|;]\s*/)[0] + ").", "good");
    try{ livePublish(0); }catch(e){}
    try{ meterKit(); }catch(e){}
    /* kept apart from the score record, which other parts of the kit rewrite */
    try{
      var cl = JSON.parse(localStorage.getItem("bba-claims") || "{}"), f = decodeURIComponent(location.pathname.split("/").pop() || "index");
      cl[f] = Object.keys(S.claim).length; localStorage.setItem("bba-claims", JSON.stringify(cl));
    }catch(e){}
    say("Counted as right.");
  });
  tip.appendChild(b);
}

/* Marks a single field, honouring the two-attempt rule.
   Returns the verdict, or null when the field has no answer key. */
function checkOne(el, want, blank){
  if(want == null) return null;
  var k = fieldKey(el), ty = (el.type||"").toLowerCase();
  if(ty==="radio"){ var fr0=document.querySelector('input[type="radio"][name="'+el.name.replace(/"/g,'\\"')+'"]'); if(fr0) k = fieldKey(fr0); }
  var val = blank ? "" : valueOf(el);
  var v = judge(val, want);
  var ent = entryOf(el, externalKey()), why = (ent && ent.why) ? ent.why : "";
  var shown = v.want;
  if(ty==="radio") shown = optionText(el, v.want);
  if(ty==="checkbox") shown = (v.want==="1") ? T.fbTick : T.fbNoTick;

  if(v.code === "empty"){ paint(el, null); setTip(el, T.blank, ""); say(T.blank); return v; }

  if(v.code === "ok" || v.code === "accent" || v.code === "typo"){
    S.done[k] = 1; saveState();
    paint(el, "bba-ok");
    if(v.code === "ok"){ var t = tipFor(el); if(t) t.remove(); if(why) setTip(el, why, "good"); }
    else setTip(el, v.note + (why ? "  " + why : ""), "good");
    say(v.code === "ok" ? T.right : v.note);
    return v;
  }

  // Wrong.
  var n = (S.tries[k] || 0) + 1;
  S.tries[k] = n; saveState();
  var reveal = function(){
    S.shown[k] = 1; saveState();
    paint(el, "bba-bad");
    var tipR = setTip(el, (ty==="checkbox" ? shown : T.answerIs + " " + shown) + (v.note && v.note !== T.wrong ? "  —  " + v.note : "") + (why ? "  " + T.fbWhy + " " + why : ""), "bad");
    say(T.answerIs + " " + shown);
    if (ty !== "checkbox" && ty !== "radio" && el.tagName !== "SELECT"){ try{ vAddContext(el, tipR); vAddClaim(el, tipR, val, v.want, k); }catch(e){} }
  };
  if(TRIES > 0 && n < TRIES && !S.shown[k]){
    paint(el, "bba-warn");
    var msg = (v.note && v.note !== T.wrong ? v.note + "  " : T.tryAgain + "  ") + ((isChoice(el)||el.tagName==="SELECT") ? "" : clueFor(val, v.want));
    var tipW = setTip(el, msg, "", reveal);
    say(msg);
    try{ if (el.tagName !== "SELECT" && !isChoice(el)) vAddContext(el, tipW); }catch(e){}
  } else {
    reveal();
  }
  return v;
}

/* v2.4 — feedback on an open answer: which key ideas were found, and a
   model to compare with. Nothing is marked wrong. */
function checkOpen(el, o){
  var val = String(el.value||"").trim();
  if(!val){ setTip(el, T.blank, ""); return false; }
  var scan = ideaScan(o, val), found = 0, ideas = scan;
  var tip = setTip(el, "", "open");
  tip.textContent = "";
  if(ideas.length){
    var head = document.createElement("b"), ul = document.createElement("span");
    ul.className = "bba-ideas";
    scan.forEach(function(it){
      if(it.hit) found++;
      var li = document.createElement("span"); li.className = it.hit ? "hit" : "miss";
      li.textContent = (it.hit ? "✓ " : "○ ") + it.label;
      ul.appendChild(li);
    });
    head.textContent = T.fbIdeas(found, ideas.length);
    tip.appendChild(head); tip.appendChild(ul);
  } else {
    tip.appendChild(document.createTextNode(T.fbCompare + " "));
  }
  var b = document.createElement("button");
  b.type = "button"; b.className = "rv"; b.textContent = T.fbModel;
  b.addEventListener("click", function(){
    var m = document.createElement("span"); m.className = "bba-model";
    var mb = document.createElement("b"); mb.textContent = T.fbModelIs + " ";
    m.appendChild(mb); m.appendChild(document.createTextNode(o.model + (o.why ? "  " + T.fbWhy + " " + o.why : "")));
    b.replaceWith(m);
  });
  tip.appendChild(b);
  return true;
}
/* --------------------------------------------------------------- check */
var LAST_RESULT = null;
function clearTips(){
  Array.prototype.forEach.call(document.querySelectorAll(".bba-tip"),function(n){n.remove();});
  Array.prototype.forEach.call(document.querySelectorAll(".bba-ok,.bba-warn,.bba-bad"),function(n){
    n.classList.remove("bba-ok","bba-warn","bba-bad");});
}
function check(msg){
  clearTips();
  var F = fields();
  if(!F.__withAnswers){
    LAST_RESULT = null;
    /* an open task (no answer key) is not marked, but what the student wrote
       still counts as questions answered — kept apart from the marks */
    try{
      S.cnt = S.cnt || {}; var nOpen = 0;
      F.forEach(function(f){ var v = String(f.value||"").trim(); if(v && S.cnt[f.key] !== f.value){ nOpen++; S.cnt[f.key] = f.value; } });
      saveState(true);
      if(nOpen){
        var A = JSON.parse(localStorage.getItem("bba-answers") || "{}");
        var fn = decodeURIComponent(location.pathname.split("/").pop() || "index"), r0 = A[fn] || {};
        var r1 = {title:(document.title||"").slice(0,120), ans:(r0.ans||0)+nOpen, t:Date.now(), lg:{}};
        for (var k0 in (r0.lg||{})) r1.lg[k0] = r0.lg[k0];
        var dd = String(Math.floor(Date.now()/86400000)); r1.lg[dd] = (r1.lg[dd]||0) + nOpen;
        A[fn] = r1; localStorage.setItem("bba-answers", JSON.stringify(A));
      }
    }catch(e){}
    msg.innerHTML = "<b>"+T.noKeyTitle+"</b> "+T.noKey;
    say(T.noKeyTitle);
    return null;
  }
  var ok=0,acc=0,typo=0,bad=0,blank=0,rows=[],answered=0,nOpenDone=0;
  S.cnt = S.cnt || {};
  F.forEach(function(f){
    if(f.open){ if(checkOpen(f.el, f.open)){ nOpenDone++; if(S.cnt[f.key] !== f.value){ answered++; S.cnt[f.key] = f.value; } } return; }
    if(f.want==null) return;
    var before = S.tries[f.key] || 0;
    var v = checkOne(f.el, f.want, f.blank);
    rows.push({key:f.key, label:f.label, given:f.value, want:v.want, code:v.code, note:v.note,
               tries:(v.code==="ok"||v.code==="accent"||v.code==="typo") ? before+1 : (S.tries[f.key]||before)||""});
    /* a question counts as answered once per answer given: checking the same
       answer again does not count twice, changing it does */
    if(v.code!=="empty" && S.cnt[f.key] !== f.value){ answered++; S.cnt[f.key] = f.value; }
    if(v.code==="ok")ok++; else if(v.code==="accent")acc++; else if(v.code==="typo")typo++;
    else if(v.code==="empty")blank++; else bad++;
  });
  var scored = ok+acc+typo, total = rows.length-blank;
  if(!rows.length){
    /* open answers only: nothing to score, but the work still counts as answered */
    LAST_RESULT = null;
    try{
      if(answered){
        var A2 = JSON.parse(localStorage.getItem("bba-answers") || "{}");
        var fn2 = decodeURIComponent(location.pathname.split("/").pop() || "index"), q0 = A2[fn2] || {};
        var q1 = {title:(document.title||"").slice(0,120), ans:(q0.ans||0)+answered, t:Date.now(), lg:{}};
        for (var k2 in (q0.lg||{})) q1.lg[k2] = q0.lg[k2];
        var d2 = String(Math.floor(Date.now()/86400000)); q1.lg[d2] = (q1.lg[d2]||0) + answered;
        A2[fn2] = q1; localStorage.setItem("bba-answers", JSON.stringify(A2));
      }
    }catch(e){}
    msg.innerHTML = T.fbOpenDone; say(T.fbOpenDone); saveState(true);
    return null;
  }
  LAST_RESULT = {rows:rows, ok:ok, acc:acc, typo:typo, bad:bad, blank:blank, scored:scored, total:total};
  publishScore(scored, rows.length, answered);
  var line = "<b>"+scored+" / "+(rows.length)+"</b> · "
    + T.exact+": "+ok+" · "+T.accSlip+": "+acc+" · "+T.typoSlip+": "+typo
    + " · "+T.wrongN+": "+bad + (blank?" · "+T.blankN+": "+blank:"") + (nOpenDone ? "<br>"+T.fbOpenDone : "");
  msg.innerHTML = line;
  say(scored + " / " + rows.length);
  saveState(true);
  return LAST_RESULT;
}

/* =========================================================  v2.5: REPORT */
/* The download is a PDF a teacher can read: who, what, the marks in one
   line, then every question with the student's answer and what became of
   it. The old CSV is kept only as the fallback when bba-pdf.js is missing. */
var KITSRC = (function(){ try{ var ss=document.getElementsByTagName("script"); for(var i=ss.length-1;i>=0;i--){ if(/bba-kit-[a-z]+\.js/.test(ss[i].src||"")) return ss[i].src; } }catch(e){} return ""; })();
function loadPdf(cb){
  if(window.jspdf && window.jspdf.jsPDF) return cb(true);
  var s=document.createElement("script");
  s.src = KITSRC ? KITSRC.replace(/[^\/?#]*([?#].*)?$/, "bba-pdf.js") : "bba-pdf.js";
  s.onload=function(){ cb(!!(window.jspdf && window.jspdf.jsPDF)); };
  s.onerror=function(){ cb(false); };
  (document.head||document.documentElement).appendChild(s);
}
/* the question a field belongs to: the text around it, without the options,
   boxes, hints and tips */
function questionOf(el){
  var node = el, ty=(el.type||"").toLowerCase(), choice = (ty==="radio"||ty==="checkbox"), need = 1;
  if((ty==="radio") && el.name){ try{ need = document.querySelectorAll('input[type="radio"][name="'+el.name.replace(/"/g,'\\"')+'"]').length; }catch(e){} }
  if(ty==="checkbox") need = 2;
  if(!choice){   /* a label or a line of text placed just before the box is the question */
    var lab0 = el.id ? document.querySelector('label[for="'+el.id.replace(/"/g,'\\"')+'"]') : null, pv = el.previousElementSibling, hops = 0;
    while(!lab0 && pv && hops < 3){
      if(!/^(SELECT|INPUT|TEXTAREA|BUTTON|BR|SCRIPT|STYLE|DETAILS)$/.test(pv.tagName) && !pv.querySelector("input,select,textarea") && !pv.classList.contains("bba-tip")){
        var pt = (pv.textContent||"").replace(/\s+/g," ").trim();
        if(pt.length >= 6 && pt.length <= 220){ lab0 = pv; break; }
      }
      pv = pv.previousElementSibling; hops++;
    }
    if(lab0){ var lt = (lab0.textContent||"").replace(/\s+/g," ").trim(); if(lt.length >= 6) return lt.length > 300 ? lt.slice(0,300)+"…" : lt; }
  }
  for(var up=0; up<6 && node.parentNode && node.parentNode!==document.body; up++){
    node = node.parentNode;
    if(choice && node.querySelectorAll('input[type="'+ty+'"]').length < need) continue;
    var c = node.cloneNode(true);
    /* each option goes, with whatever wraps it */
    Array.prototype.slice.call(c.querySelectorAll('input[type="radio"],input[type="checkbox"]')).forEach(function(i){
      var w = i.parentNode; if(w && w !== c && w.querySelectorAll("input").length === 1) w.remove(); else i.remove(); });
    Array.prototype.slice.call(c.querySelectorAll("label,details,script,style,button,select,textarea,input,.bba-tip,.hint,.pista,.indice")).forEach(function(n){
      if(n.tagName==="LABEL" && !n.querySelector("input,select,textarea")) return;   /* a label that is the question stays */
      n.remove(); });
    var t = (c.textContent||"").replace(/\s+/g," ").trim();
    if(t.length >= 8) return t.length > 300 ? t.slice(0,300)+"…" : t;
  }
  return labelFor(el);
}
function headingOf(el, hs){
  for (var i = hs.length - 1; i >= 0; i--){ if (hs[i].compareDocumentPosition(el) & 4){ var c=hs[i].cloneNode(true);
      Array.prototype.slice.call(c.querySelectorAll("button,.bba-meter,.bba-badge,small")).forEach(function(n){ n.remove(); });
      return (c.textContent||"").replace(/\s+/g," ").trim().slice(0,110); } }
  return "";
}
function ideaScan(o, val){
  var g = norm(val), raw = String(val).toLowerCase(), out = [];
  (o.ideas||[]).forEach(function(it){
    var p = String(it).split("::"), label = p.length>1 ? p[0] : "", stems = (p.length>1 ? p[1] : p[0]).split("|");
    /* a stem that is only punctuation (« " ? .) is looked for in the text as typed */
    var hit = stems.some(function(st){ var n = norm(st); return n ? g.indexOf(n) >= 0 : (st && raw.indexOf(st) >= 0); });
    out.push({label: label || stems[0], hit: hit});
  });
  return out;
}
function shownValue(el, v){
  var ty=(el.type||"").toLowerCase();
  if(ty==="radio") return optionText(el, v);
  if(ty==="checkbox") return (String(v)==="1"||v==="on"||v===true) ? T.rTicked : T.rNotTicked;
  return v;
}
function pdfReport(name, msg, F, R){
  var J = window.jspdf.jsPDF, doc = new J(), W = 180, X = 15, y = 18;
  var safe = function(s){ return String(s==null?"":s).replace(/[✓✔]/g,"+").replace(/[○◯]/g,"-").replace(/[→➔]/g,"->").replace(/[^\x09\x0A\x20-\x7E -ÿŒœ–—‘’“”…€]/g,""); };
  var line = function(txt, size, style, col, indent){
    doc.setFont("helvetica", style||"normal"); doc.setFontSize(size);
    if(col) doc.setTextColor(col[0],col[1],col[2]); else doc.setTextColor(30,30,30);
    var rows = doc.splitTextToSize(safe(txt), W-(indent||0)), lh = size*0.45;
    for(var i=0;i<rows.length;i++){ if(y > 282){ doc.addPage(); y = 18; } doc.text(rows[i], X+(indent||0), y); y += lh; }
  };
  var title = (document.title||"Activity").trim();
  var d = new Date(), p2=function(n){return (n<10?"0":"")+n;};
  var stamp = d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate());
  var byKey = {}; if(R) R.rows.forEach(function(r){ if(r.key) byKey[r.key] = r; });
  var nMarked=0,nRight=0,nOpen=0,nOpenDone=0,nBlank=0,items=[];
  var hs = Array.prototype.filter.call(document.querySelectorAll("h2,h3"), function(h){ return !h.closest("#bba-kit"); });
  var seenRadio = {};
  F = F.slice().sort(function(a,b){ if(a.el===b.el) return 0; return (a.el.compareDocumentPosition(b.el) & 4) ? -1 : 1; });
  var sameText = function(a,b){ a=norm(a).slice(0,40); b=norm(b).slice(0,40); return a && b && (a.indexOf(b)===0 || b.indexOf(a)===0); };
  F.forEach(function(f){
    var el=f.el, ty=(el.type||"").toLowerCase();
    if(/name|nom\b|nombre|student|eleve/i.test((el.id||"")+" "+(el.name||"")) && ty!=="radio" && ty!=="checkbox" && f.want==null && !f.open) return;
    if(ty==="radio"){ if(seenRadio[el.name]) return; seenRadio[el.name]=1; }
    if(ty==="checkbox" && f.want==null && !el.checked) return;
    var it = {h:headingOf(el,hs), q:questionOf(el), a:String(f.value||"").trim(), kind:"plain"};
    if(ty==="checkbox"){ var lab=(el.closest("label")||el.parentNode); it.q += " [" + (lab.textContent||"").replace(/\s+/g," ").trim().slice(0,80) + "]"; }
    if(f.want!=null){
      var r = byKey[f.key] || {code: it.a ? "no" : "empty", want: variants(f.want)[0]};
      it.kind="marked"; it.code=r.code; it.tries=r.tries; it.want=shownValue(el, r.want||variants(f.want)[0]);
      it.a = f.blank ? "" : String(shownValue(el, f.value)||"").trim();
      nMarked++; if(r.code==="ok"||r.code==="accent"||r.code==="typo") nRight++; if(r.code==="empty") nBlank++;
    } else if(f.open){
      it.kind="open"; nOpen++; if(it.a){ nOpenDone++; it.ideas=ideaScan(f.open, it.a); } else nBlank++;
    } else {
      it.a = String(shownValue(el, f.value)||"").trim(); if(!it.a) nBlank++;
    }
    items.push(it);
  });
  line(title, 15, "bold"); y += 1;
  line((name||T.noName) + "   ·   " + stamp + " " + p2(d.getHours()) + ":" + p2(d.getMinutes()), 11, "normal"); 
  line(location.href.split("?")[0], 8, "normal", [110,110,110]); y += 2;
  var sum = [];
  if(nMarked) sum.push(T.rMarked + ": " + nRight + " " + T.rCorrect + " " + T.rOf + " " + nMarked);
  if(nOpen)   sum.push(T.rWritten + ": " + nOpenDone + " " + T.rDone + " " + T.rOf + " " + nOpen);
  if(!nMarked && !nOpen) sum.push(T.rUnmarked);
  if(nBlank)  sum.push(T.rBlank + ": " + nBlank);
  line(sum.join("     "), 11, "bold", [20,40,63]); y += 3;
  var lastH = null, n = 0, GREEN=[29,90,58], RED=[165,40,27], GREY=[110,110,110];
  items.forEach(function(it){
    if(it.h && it.h !== lastH && !sameText(it.h, it.q)){ y += 2; line(it.h, 11, "bold", [20,40,63]); y += 1; }
    lastH = it.h;
    n++;
    if(y > 268){ doc.addPage(); y = 18; }
    line((/^\s*\d+\s*[.)·:\-]/.test(it.q) ? "" : n + ".  ") + it.q, 9.5, "bold");
    line(T.rAnswer + " " + (it.a || T.rNoAns), 10, "normal", it.a ? null : GREY, 6);
    if(it.kind==="marked"){
      var good = (it.code==="ok"||it.code==="accent"||it.code==="typo");
      var v = T.rV[it.code] + ((good && it.tries>1) ? T.rTries(it.tries) : "") + (good ? "" : ".  " + T.rExpected + " " + it.want);
      line(v, 9, "bold", good ? GREEN : (it.code==="empty" ? GREY : RED), 6);
    } else if(it.kind==="open" && it.ideas && it.ideas.length){
      var hit = it.ideas.filter(function(i){return i.hit;}), miss = it.ideas.filter(function(i){return !i.hit;});
      line(T.rIdeas + " " + hit.length + " " + T.rOf + " " + it.ideas.length + (miss.length ? "  (" + T.rMissing + " " + miss.map(function(i){return i.label;}).join("; ") + ")" : ""), 9, "normal", hit.length===it.ideas.length ? GREEN : GREY, 6);
    }
    y += 2;
  });
  doc.save((name?name+" - ":"")+title.replace(/[\\\/:*?"<>|]/g,"-")+" - "+stamp+".pdf");
  msg.innerHTML = name ? T.downloaded : "<b>"+T.nameFirst+"</b>"; say(name ? T.downloaded : T.nameFirst);
}
/* =========================================================  v3.0: REVISION SHEET */
/* The download is a Word revision sheet the student keeps: what to revise
   first (their answer, the right one and why), the key language of the page,
   the full texts, the model answers, then everything they answered. The
   teacher's check is one line at the top: name, date, score. PDF stays as
   the fallback when bba-docx.js cannot load. */
function loadDocx(cb){
  if(window.BBADocx) return cb(true);
  var s=document.createElement("script");
  s.src = KITSRC ? KITSRC.replace(/[^\/?#]*([?#].*)?$/, "bba-docx.js") : "bba-docx.js";
  s.onload=function(){ cb(!!window.BBADocx); };
  s.onerror=function(){ cb(false); };
  (document.head||document.documentElement).appendChild(s);
}
function cleanText(node){
  var c = node.cloneNode(true);
  Array.prototype.slice.call(c.querySelectorAll("button,script,style,audio,video,input,select,textarea,.no-print,.bba-tip,template,svg")).forEach(function(n){ n.remove(); });
  Array.prototype.slice.call(c.querySelectorAll("br")).forEach(function(n){ n.replaceWith("\n"); });
  Array.prototype.slice.call(c.querySelectorAll("p,li,div,h1,h2,h3,h4,h5,tr,blockquote")).forEach(function(n){ n.insertAdjacentText("afterend","\n"); });
  return (c.textContent||"").replace(/[ \t ]+/g," ").replace(/ *\n */g,"\n").replace(/\n{3,}/g,"\n\n").trim();
}
function pageTexts(){
  var sel = ".texte,.text,.lu,.reading,.passage,.extrait,.article,.document,.lecture,.source-text,.doc-text,.rule,.quote,.citation,blockquote,article";
  var nodes = Array.prototype.filter.call(document.querySelectorAll(sel), function(n){
    if(n.closest("#bba-kit")) return false;
    if(n.querySelector("input,select,textarea")) return false;
    var p = n.parentElement; while(p){ if(p.matches && p.matches(sel)) return false; p = p.parentElement; }
    return (n.textContent||"").replace(/\s+/g," ").trim().length >= 80;
  });
  if(!nodes.length){
    nodes = Array.prototype.filter.call(document.querySelectorAll("p"), function(n){
      return !n.closest("#bba-kit") && !n.querySelector("input,select,textarea") && !/consigne|note|meta|q\b|hint|tip/.test(n.className||"")
        && (n.textContent||"").replace(/\s+/g," ").trim().length >= 180; });
  }
  var hs = Array.prototype.filter.call(document.querySelectorAll("h2,h3,.lu-head"), function(h){ return !h.closest("#bba-kit"); });
  return nodes.map(function(n){
    var head = n.querySelector(".lu-head,h3,h4"); var h = head ? cleanText(head) : headingOf(n, hs);
    var t = cleanText(n); if(head){ var ht = cleanText(head); if(t.indexOf(ht)===0) t = t.slice(ht.length).trim(); }
    return {h:h, t:t};
  });
}
function pageGlossary(){
  var out = [], seen = {};
  Array.prototype.forEach.call(document.querySelectorAll(".gloss,.glose,.gl,.glossed,abbr[title],[data-gloss],[data-tip],[data-def]"), function(n){
    if(n.closest("#bba-kit")) return;
    var term = (n.getAttribute("data-term") || n.childNodes[0] && n.childNodes[0].nodeType===3 && n.childNodes[0].nodeValue || n.textContent || "").replace(/\s+/g," ").trim();
    var tip = n.querySelector(".tip,.def,.gloss-text,.bulle");
    var def = (n.getAttribute("data-gloss") || n.getAttribute("data-def") || n.getAttribute("data-tip") || n.getAttribute("title") || (tip && tip.textContent) || "").replace(/\s+/g," ").trim();
    if(tip && term.indexOf(tip.textContent.trim())>0) term = term.replace(tip.textContent.trim(),"").trim();
    if(!term || !def || term.length > 80) return;
    var k = norm(term); if(seen[k]) return; seen[k] = 1; out.push([term, def]);
  });
  return out;
}
function pageModels(){
  return Array.prototype.map.call(document.querySelectorAll("template.modele,template.model,.modele-box,.model-answer,.modele"), function(n){
    if(n.closest("#bba-kit")) return null;
    var src = n.tagName==="TEMPLATE" ? (function(){ var d=document.createElement("div"); d.appendChild(n.content.cloneNode(true)); return d; })() : n;
    var t = cleanText(src); if(t.length < 40) return null;
    var hs = Array.prototype.filter.call(document.querySelectorAll("h2,h3"), function(h){ return !h.closest("#bba-kit"); });
    return {h: headingOf(n, hs), t: t};
  }).filter(Boolean);
}
/* a gap in a sentence with several gaps: the sentence, this gap shown as [ … ] */
function gapQuestion(el){
  var ty=(el.type||"").toLowerCase(); if(ty==="radio"||ty==="checkbox") return "";
  var box = el.parentElement, hop = 0;
  while(box && hop < 4 && box.querySelectorAll("input,select,textarea").length < 2){ box = box.parentElement; hop++; }
  if(!box || box === document.body || box.querySelectorAll("input,select,textarea").length > 40) return "";
  el.setAttribute("data-bba-here","1");
  var c = box.cloneNode(true); el.removeAttribute("data-bba-here");
  Array.prototype.slice.call(c.querySelectorAll("input,select,textarea")).forEach(function(i){
    i.replaceWith(i.getAttribute("data-bba-here") ? " [ … ] " : " ___ "); });
  var t = cleanText(c).replace(/\s+/g," ").trim();
  if(t.length > 260){   /* a gapped paragraph: keep the sentence with this gap */
    var ss = t.split(/(?<=[.!?…»])\s+(?=[A-ZÀ-ÖØ-Þ«])/), k;
    for(k=0;k<ss.length;k++) if(ss[k].indexOf("[ … ]")>=0){ t = ss[k]; break; }
  }
  return (t.length >= 10 && t.length <= 400 && t.indexOf("[ … ]") >= 0) ? t : "";
}
function cleanHead(h){ return String(h||"").replace(/\s*\d+\s*\/\s*\d+\s*$/,"").replace(/\s*\(\d+\s*points?\)\s*$/i,"").trim(); }
function docxReport(name, msg, F, R){
  var D = null;
  var title = (document.title||"Activity").trim();
  var d = new Date(), p2=function(n){return (n<10?"0":"")+n;};
  var stamp = d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate());
  var byKey = {}; if(R) R.rows.forEach(function(r){ if(r.key) byKey[r.key] = r; });
  var hs = Array.prototype.filter.call(document.querySelectorAll("h2,h3"), function(h){ return !h.closest("#bba-kit"); });
  var seenRadio = {}, items = [], nMarked=0, nRight=0, nOpen=0, nOpenDone=0;
  F = F.slice().sort(function(a,b){ if(a.el===b.el) return 0; return (a.el.compareDocumentPosition(b.el) & 4) ? -1 : 1; });
  F.forEach(function(f){
    var el=f.el, ty=(el.type||"").toLowerCase();
    if(/name|nom\b|nombre|student|eleve/i.test((el.id||"")+" "+(el.name||"")) && ty!=="radio" && ty!=="checkbox" && f.want==null && !f.open) return;
    if(ty==="radio"){ if(seenRadio[el.name]) return; seenRadio[el.name]=1; }
    if(ty==="checkbox" && f.want==null && !el.checked) return;
    var it = {h:headingOf(el,hs), q:(gapQuestion(el)||questionOf(el)), a:String(f.value||"").trim(), kind:"plain", why:f.why||""};
    if(ty==="checkbox"){ var lab=(el.closest("label")||el.parentNode); it.q += " [" + (lab.textContent||"").replace(/\s+/g," ").trim().slice(0,80) + "]"; }
    if(f.want!=null){
      var r = byKey[f.key] || {code: it.a ? "no" : "empty", want: variants(f.want)[0]};
      it.kind="marked"; it.code=r.code; it.tries=r.tries; it.want=shownValue(el, r.want||variants(f.want)[0]);
      it.a = (f.blank || r.code==="empty") ? "" : String(shownValue(el, f.value)||"").trim();
      if(el.tagName==="SELECT" && (!el.value || (el.selectedIndex===0 && /^[—–\-\s]*(choisi|elige|escoge|choose|select|\?)/i.test(it.a)))) it.a = "";
      nMarked++; if(r.code==="ok"||r.code==="accent"||r.code==="typo") nRight++;
    } else if(f.open){
      it.kind="open"; it.model=f.open.model||""; it.why=f.open.why||it.why; nOpen++;
      if(it.a){ nOpenDone++; it.ideas=ideaScan(f.open, it.a); }
    } else { it.a = String(shownValue(el, f.value)||"").trim(); }
    items.push(it);
  });
  var HOOK = null; try{ if(typeof window.BBA_REVISION==="function") HOOK = window.BBA_REVISION(); }catch(e){ HOOK = null; }
  if(HOOK && HOOK.items){
    items = []; nMarked = 0; nRight = 0; nOpen = 0; nOpenDone = 0;
    HOOK.items.forEach(function(x){
      var it = {h:x.h||"", q:String(x.q||"").replace(/\*\*/g,""), a:String(x.a||"").trim(), why:x.why||""};
      if(x.open){ it.kind="open"; it.model=x.model||""; nOpen++; if(it.a){ nOpenDone++; it.ideas=(x.missing||[]).map(function(m){return {label:m,hit:false};}).concat((x.found||[]).map(function(m){return {label:m,hit:true};})); } }
      else { it.kind="marked"; it.want=x.want||""; it.code = x.code || (!it.a ? "empty" : x.ok ? "ok" : "no"); it.tries=x.tries||1; nMarked++; if(it.code==="ok"||it.code==="accent"||it.code==="typo") nRight++; }
      items.push(it);
    });
  }
  var GREEN="1D5A3A", RED="A5281B", GREY="6E6E6E", NAVY="14283F";
  /* ONE side of A4: a line budget, dense tables, everything cut to fit */
  var W = 10772, BUD = 86, used = 0;
  var cut = function(t, n){ t = String(t||"").replace(/\s+/g," ").trim(); return t.length > n ? t.slice(0, n-1).replace(/\s+\S*$/,"")+"…" : t; };
  var lines = function(t, chars){ return Math.max(1, Math.ceil(String(t||"").length / chars)); };
  var head = function(t){ D.p([{t:t, b:1, color:NAVY, size:9.5}], {before:70, after:10, keepNext:true}); used += 1.4; };
  D = window.BBADocx.create({size:8.5, margin:567, line:228});
  var score = [];
  if(nMarked) score.push(nRight+" / "+nMarked+" correct");
  if(nOpen) score.push(nOpenDone+" / "+nOpen+" written");
  D.p([{t:cut(title,95), b:1, size:12, color:NAVY}, {t:"   "+(name||"Name: ……………")+"  ·  "+stamp+(score.length?"  ·  "+score.join("  ·  "):""), size:8.5, color:GREY}], {after:20}); used += 2;
  items.forEach(function(it){ it.h = cleanHead(it.h); });
  var blank = items.filter(function(it){ return !it.a && (it.kind==="marked" || it.kind==="open"); });
  var weak = items.filter(function(it){ return blank.indexOf(it) < 0 && ((it.kind==="marked" && it.code!=="ok") || (it.kind==="marked" && it.tries>1) || (it.kind==="open" && it.ideas && it.ideas.some(function(i){return !i.hit;}))); });
  var good = items.filter(function(it){ return blank.indexOf(it) < 0 && weak.indexOf(it) < 0 && it.a; });
  /* a page with its own engine: its own report (caught at download) gives the marking */
  var PR = String(window.__bbaPageReport||""); window.__bbaPageReport = "";
  if(!nMarked && !nOpen && PR){
    if(/^\s*[{\[]/.test(PR)) PR = "";
    var NEG = /✘|✗|❌|✖|×|à revoir|a revisar|incorrect|wrong|faux|fausse|erreur|error|mal\b|expected|attendu|correct answer|bonne réponse|respuesta correcta|solution|corrigé|corrección|→/i;
    var blocks = PR.replace(/\r/g,"").split(/\n\s*\n+/).map(function(b){ return b.split("\n").map(function(l){ return l.replace(/^[=\-_#*\s]+$/,"").trim(); }).filter(Boolean).join("  ·  "); }).filter(function(b){ return b.length > 3; });
    var bad = blocks.filter(function(b){ return NEG.test(b); });
    var headB = blocks.slice(0, 1);
    head("1 · Revise these first — your marking from this page" + (bad.length ? " ("+bad.length+")" : ""));
    var room1 = Math.floor(BUD*0.5) - used, out1 = 0;
    (bad.length ? bad : blocks.slice(1)).forEach(function(b){ if(room1 <= 0) return; var t = cut(b, 300); D.p(t, {after:6, size:8.5}); var l = lines(t, 135); room1 -= l; used += l; out1++; });
    var rest = (bad.length ? bad : blocks.slice(1)).length - out1;
    if(rest > 0){ D.p("+ "+rest+" more on the page.", {size:8, color:GREY, after:10}); used += 1; }
    if(headB.length){ D.p(cut(headB[0], 200), {size:8, color:GREY, after:10}); used += 1; }
  }
  /* 1 · revise first: question | you wrote | answer — why */
  var marked = weak.filter(function(it){ return it.kind==="marked"; }), opens = weak.filter(function(it){ return it.kind==="open"; });
  if(nMarked || nOpen) head("1 · Revise these first" + (weak.length ? " ("+weak.length+")" : " — nothing: all right first time"));
  else if(!PR){
    var typed = items.filter(function(it){ return it.a; });
    if(typed.length){ head("1 · Your answers — check them against the page");
      var tr = []; typed.slice(0, 14).forEach(function(it, i){ if(i) tr.push({t:"  ·  ", color:GREY}); tr.push({t:cut(it.q, 70)+" → "}, {t:cut(it.a, 60), b:1}); });
      D.p(tr, {after:10}); used += Math.min(14, typed.length) * 0.7; }
  }
  if(marked.length){
    var rows = [["Question","You wrote","Answer — why"]], shown = 0; used += 1;
    for(var k=0;k<marked.length;k++){
      var it = marked[k], q = cut(it.q, 120), a = it.code==="ok" ? "right on 2nd try" : cut(it.a||"—", 45), w = it.want + (it.why ? " — " + cut(it.why, 110) : "");
      var h = Math.max(lines(q, 52), lines(a, 22), lines(w, 46));
      if(used + h > BUD*0.55 && shown) break;
      rows.push([q, [{t:a, color: it.code==="ok" ? GREEN : RED}], [{t:it.want, b:1, color:GREEN}].concat(it.why ? [{t:" — "+cut(it.why,110), color:GREY}] : [])]);
      used += h; shown++;
    }
    D.table(rows, {head:true, widths:[46,18,36], size:8.5, total:W});
    if(shown < marked.length) { D.p("+ "+(marked.length-shown)+" more: use Check my answers on the page to see them.", {size:8, color:GREY, after:10}); used += 1; }
  }
  opens.slice(0,1).forEach(function(it){
    var miss = it.ideas.filter(function(i){return !i.hit;}).map(function(i){return i.label;});
    D.p([{t:cut(it.q,110)+"  ", b:1}, {t:"Still missing: ", color:GREY}, {t:miss.join(" ; "), color:RED}], {after:10}); used += 2;
  });
  /* 2 · not answered: the answers, inline */
  if(blank.length){
    var bl = blank.filter(function(it){ return it.kind==="marked"; }).map(function(it){ return [{t:cut(it.q.replace(/^\s*\d+\s*[.)·]\s*/,""), 60)+" → "}, {t:cut(it.want,110), b:1}]; });
    if(bl.length){
      head("2 · Not answered yet — cover the answers, try from memory");
      var runs = [], len = 0, room = Math.max(3, Math.min(10, BUD*0.68 - used)) * 135, n2 = 0;
      for(var b2=0;b2<bl.length;b2++){ var t2 = bl[b2][0].t + bl[b2][1].t; if(len + t2.length > room && n2) break; if(n2) runs.push({t:"  ·  ", color:GREY}); runs.push(bl[b2][0], bl[b2][1]); len += t2.length + 5; n2++; }
      if(n2 < bl.length) runs.push({t:"  (+ "+(bl.length-n2)+" more)", color:GREY});
      D.p(runs, {after:10}); used += Math.ceil(len/135);
    }
  }
  /* 3 · key language: term = meaning, inline */
  var gl = pageGlossary();
  if(gl.length){
    head("3 · Key language");
    var gr = [], gl2 = 0, groom = Math.max(3, Math.min(9, BUD*0.82 - used)) * 135, gn = 0;
    for(var g=0; g<gl.length; g++){ var gt = gl[g][0]+" = "+cut(gl[g][1],60); if(gl2 + gt.length > groom && gn) break; if(gn) gr.push({t:"  ·  ", color:GREY}); gr.push({t:gl[g][0], b:1}, " = "+cut(gl[g][1],60)); gl2 += gt.length+5; gn++; }
    D.p(gr, {after:10}); used += Math.ceil(gl2/135);
  }
  /* 4 · the texts in one line each */
  var tx = pageTexts();
  if(tx.length && used < BUD - 6){
    head("4 · The texts in one line each — reread them on the page");
    tx.slice(0, Math.min(tx.length, Math.floor((BUD - used - 3)/1.6))).forEach(function(t){
      var first = (t.t.split(/(?<=[.!?…])\s+/)[0]||"");
      D.p([{t:cut(t.h,70)+": ", b:1}, cut(first, 200)], {after:10}); used += lines(t.h + first, 135);
    });
  }
  /* 5 · one model answer */
  var md = opens.concat(items.filter(function(it){ return it.kind==="open" && it.model && opens.indexOf(it)<0; }))[0];
  if(md && md.model && used < BUD - 4){
    head("5 · Model answer");
    var room5 = Math.max(200, (BUD - used - 2) * 130);
    D.p([{t:cut(md.model, room5), color:GREEN}], {after:10}); used += lines(md.model, 135);
  }
  if(good.length && used < BUD - 1) D.p("Right first time: "+good.length+" answer"+(good.length>1?"s":"")+".  "+location.href.split("?")[0].split("/").pop(), {size:7.5, color:GREY, before:40, after:0});
  D.save((name?name+" - ":"")+title.replace(/[\\\/:*?"<>|]/g,"-")+" - revision - "+stamp+".docx");
  msg.innerHTML = name ? T.downloaded : "<b>"+T.nameFirst+"</b>"; say(name ? T.downloaded : T.nameFirst);
}
window.BBAKitDownload = function(){
  var nm = document.querySelector("#bba-kit .nm"), m = document.querySelector("#bba-kit .msg") || document.createElement("div");
  var v = nm && nm.value.trim(); if(!v){ try{ v = localStorage.getItem("bba-name")||""; }catch(e){} }
  download(v||"", m);
};
/* Pages with their own "download my answers" button (.txt / .csv) now give
   the revision sheet instead: their old file is caught at the moment it is
   clicked, so those pages need no edit. Teacher exports are left alone. */
(function(){ try{
  var orig = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function(){
    try{
      if(!this.__bbaOK && this.download && /^blob:/.test(this.href||"") && /\.(txt|csv)$/i.test(this.download)
         && !/cohort|roster|teacher|profe|class|groupe|grupo/i.test(this.download) && window.BBAKitDownload){
        var self = this;   /* keep what the page wrote: its own marking goes on the sheet */
        fetch(self.href).then(function(r){ return r.text(); }).catch(function(){ return ""; }).then(function(txt){
          window.__bbaPageReport = txt || ""; try{ URL.revokeObjectURL(self.href); }catch(e){}
          window.BBAKitDownload(); });
        return;
      }
    }catch(e){}
    return orig.apply(this, arguments);
  };
}catch(e){} })();
function download(name, msg){
  if(!name){   /* the page's own name box counts too */
    try{ var own = Array.prototype.filter.call(document.querySelectorAll("input[type=text],input:not([type])"), function(e){
      return !e.closest("#bba-kit") && /name|nom\b|nombre|student|eleve/i.test((e.id||"")+" "+(e.name||"")) && e.value.trim() && e.value !== e.defaultValue; })[0];
      if(own) name = own.value.trim(); }catch(e){}
  }
  var F = fields();
  var R = LAST_RESULT;
  if(!R && F.__withAnswers) R = check(msg);
  loadDocx(function(okD){
    if(okD){ try{ docxReport(name, msg, F, R); return; }catch(e){ if(window.console) console.error(e); } }
    loadPdf(function(ok){
      if(!ok){ downloadCsv(name, msg); return; }
      try{ pdfReport(name, msg, F, R); }catch(e){ downloadCsv(name, msg); }
    });
  });
}
/* ------------------------------------------------------------ download */
function csvCell(v){ return '"'+String(v==null?"":v).replace(/"/g,'""').replace(/\r?\n/g," ")+'"'; }
function downloadCsv(name, msg){
  var F = fields();
  var R = LAST_RESULT;
  if(!R && F.__withAnswers) R = check(msg);
  var title = (document.title||"activity").replace(/[\\\/:*?"<>|]/g,"-").trim();
  var d = new Date(), pad2=function(n){return (n<10?"0":"")+n;};
  var stamp = d.getFullYear()+"-"+pad2(d.getMonth()+1)+"-"+pad2(d.getDate());
  var L = [];
  L.push([T.hStudent, name||T.noName].map(csvCell).join(","));
  L.push([T.hActivity, title].map(csvCell).join(","));
  L.push([T.hLink, location.href].map(csvCell).join(","));
  L.push([T.hDate, stamp+" "+pad2(d.getHours())+":"+pad2(d.getMinutes())].map(csvCell).join(","));
  if(R){
    L.push([T.hScore, R.scored+" / "+R.rows.length].map(csvCell).join(","));
    L.push([T.hBreak, T.exact+" "+R.ok+"; "+T.accSlip+" "+R.acc+"; "+T.typoSlip+" "+R.typo
                      +"; "+T.wrongN+" "+R.bad+"; "+T.blankN+" "+R.blank].map(csvCell).join(","));
  }
  L.push("");
  if(R){
    L.push([T.cItem,T.cAnswer,T.cExpected,T.cVerdict,T.cTries,T.cNote].map(csvCell).join(","));
    R.rows.forEach(function(r){
      L.push([r.label, r.given, r.want, T.codes[r.code], r.tries||"", r.note].map(csvCell).join(","));
    });
    var opens = F.filter(function(f){ return f.open && String(f.value||"").trim(); });
    if(opens.length){
      L.push(""); L.push([T.fbOpenCsv].map(csvCell).join(","));
      opens.forEach(function(f){ L.push([f.label, f.value].map(csvCell).join(",")); });
    }
    var review = R.rows.filter(function(r){return r.code==="no"||r.code==="accent"||r.code==="typo";});
    if(review.length){
      L.push(""); L.push([T.hReview].map(csvCell).join(","));
      review.forEach(function(r){ L.push(["", r.want, r.note].map(csvCell).join(",")); });
    }
  } else {
    L.push([T.cItem,T.cAnswer].map(csvCell).join(","));
    F.forEach(function(f){ if(String(f.value||"").trim()) L.push([f.label,f.value].map(csvCell).join(",")); });
    L.push(""); L.push([T.noKeyCsv].map(csvCell).join(","));
  }
  var blob = new Blob(["﻿"+L.join("\r\n")], {type:"text/csv;charset=utf-8;"});
  var a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download=(name?name+" - ":"")+title+" - "+stamp+".csv";
  a.__bbaOK = true; document.body.appendChild(a); a.click();
  setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },0);
  if(!name){ msg.innerHTML="<b>"+T.nameFirst+"</b>"; say(T.nameFirst); }
}
/* ------------------------------------------------------------- mobile */
/* The phone fixes live in two files so any page can use them, with or
   without this kit. Loading them here means the 91 pages that already
   carry the kit needed no edit at all. */
function mobileAssets(){
  try {
    var here = (document.currentScript && document.currentScript.src) || "";
    var base = here ? here.replace(/[^\/]*$/, "") : "";
    if (!document.querySelector('link[href$="bba-mobile.css"]')){
      var l = document.createElement("link");
      l.rel = "stylesheet"; l.href = base + "bba-mobile.css";
      document.head.appendChild(l);
    }
    if (!window.__bbaMobile && !document.querySelector('script[src$="bba-mobile.js"]')){
      var s = document.createElement("script");
      s.src = base + "bba-mobile.js"; s.defer = true;
      document.head.appendChild(s);
    }
  } catch(e){ /* a missing phone stylesheet must never break the page */ }
}
mobileAssets();

/* ---------------------------------------------------------------- boot */
/* ===================================================  v2.2: PROGRESS METER
   One counter for every activity, at the top of the kit's bar: how many
   questions are finished, how many are right, and a bar that fills as the
   student answers and turns greener as more answers are right. Where the
   page is split into exercises under h2 headings, each heading carries its
   own "3/6", green once that exercise is finished.

   The kit drives it for the pages it marks. A page that marks itself calls
       BBAMeter.set(answered, correct, total)
   and, if it wants per-exercise counters,
       BBAMeter.section(headingElement, answered, total)
   ---------------------------------------------------------------------- */
var MT = (LANG === "fr") ? {ans:"réponses", ok:"justes", done:"terminé", q:"questions"}
                         : {ans:"respuestas", ok:"correctas", done:"terminado", q:"preguntas"};
var METER = {el:null, ext:false};
function meterBuild(){
  if (METER.el && document.body.contains(METER.el)) return METER.el;
  var row = document.createElement("div");
  row.className = "bba-meter"; row.setAttribute("aria-live","polite");
  row.innerHTML = '<span class="t"></span><span class="trk" aria-hidden="true"><i class="a"></i><i class="c"></i></span>';
  var host = document.getElementById("bba-kit");
  if (host) host.insertBefore(row, host.firstChild);
  else { row.classList.add("solo"); document.body.appendChild(row);
         document.body.style.paddingBottom = (row.offsetHeight + 12) + "px"; }
  METER.el = row;
  return row;
}
/* How far into each activity the student has got: the most questions
   answered at any one time, out of the questions on the page. Kept apart
   from the score store (bba-done) so nothing that reads bba-scores changes.
   The hub sends it in the code; the dashboard counts an activity as
   completed when every question has an answer. */
function meterProgress(done, total){
  if (!total) return;
  try{
    var f = decodeURIComponent(location.pathname.split("/").pop() || "index");
    var all = JSON.parse(localStorage.getItem("bba-done") || "{}"), p = all[f] || {};
    var d = Math.min(total, Math.max(p.n === total ? (p.d || 0) : 0, done));
    if (p.n === total && p.d === d) return;
    all[f] = {d: d, n: total, t: Date.now()};
    /* the day every question had an answer for the first time */
    var fin = p.f || (d >= total ? Math.floor(Date.now()/86400000) : 0); if (fin) all[f].f = fin;
    localStorage.setItem("bba-done", JSON.stringify(all));
  }catch(e){}
}
function meterShow(done, correct, total){
  total = Math.max(0, +total || 0);
  done = Math.max(0, Math.min(+done || 0, total));
  var open = (correct === null || correct === undefined);          /* no right answers: count only */
  correct = open ? 0 : Math.max(0, Math.min(+correct || 0, done));
  if (!total){ if (METER.el) METER.el.style.display = "none"; return; }
  meterProgress(done, total);
  var row = meterBuild(); row.style.display = "";
  row.querySelector(".a").style.width = (100 * done / total).toFixed(1) + "%";
  row.querySelector(".c").style.width = (open ? 100 * done / total : 100 * correct / total).toFixed(1) + "%";
  row.querySelector(".t").innerHTML = !done ? "<b>" + total + "</b> " + MT.q :
    "<b>" + done + "</b> / " + total + " " + MT.ans
    + (open ? "" : " · <b>" + correct + "</b> " + MT.ok) + (done >= total ? " · " + MT.done + " ✓" : "");
  row.classList.toggle("full", done >= total);
}
/* A page that marks itself and reports through BBAMeter.set() is also
   recorded in the shared score store, exactly as kit pages are, so the hub
   tile and the teacher's code see it. Answers are counted once each. */
var MREC = {last:0, started:false};
function meterRecord(done, correct, total){
  if (!total) return;
  var n = Math.max(0, done - MREC.last); MREC.last = Math.max(MREC.last, done);
  if (!n && MREC.started && correct === MREC.c) return;
  MREC.c = correct;
  try{
    var all = JSON.parse(localStorage.getItem("bba-scores") || "{}");
    var f = decodeURIComponent(location.pathname.split("/").pop() || "index");
    var prev = all[f] || {}, open = (correct === null || correct === undefined);
    /* Answers not marked yet are answered, not right: they never count towards
       the best result. mk = the best result comes from marked answers. A best
       kept before this rule, on a page that reports unmarked answers, may be
       too high: only its last mark is trusted. */
    var old = (prev.best > 1 && prev.total) ? prev.best / prev.total : (prev.best || 0);
    var sure = prev.mk || !MREC.nul ? old : (prev.total && !prev.open ? Math.min(old, (prev.score || 0) / prev.total) : null);
    if (prev.open && !prev.mk) sure = null;
    var rec = {title:(document.title||"").slice(0,120), score: open ? done : correct, total: total,
      best: Math.max(open ? 0 : correct / total, sure || 0),
      attempts: (prev.attempts || 0) + (MREC.started ? 0 : 1), t: Date.now()};
    if (open) rec.open = true;
    if (!open || (sure !== null && prev.total)) rec.mk = 1;
    rec.ans = (prev.ans || 0) + n; rec.lg = {};
    for (var k in (prev.lg || {})) rec.lg[k] = prev.lg[k];
    var day = String(Math.floor(Date.now()/86400000)); if (n) rec.lg[day] = (rec.lg[day] || 0) + n;
    var ks = Object.keys(rec.lg).sort(function(a,b){return a-b;}); while (ks.length > 120) delete rec.lg[ks.shift()];
    all[f] = rec; localStorage.setItem("bba-scores", JSON.stringify(all));
    MREC.started = true;
  }catch(e){}
}
function meterBadge(h, done, total){
  if (!h || !total) return;
  var b = h.querySelector(".bba-sec");
  if (!b){ b = document.createElement("span"); b.className = "bba-sec"; h.appendChild(b); }
  b.textContent = done + "/" + total;
  b.classList.toggle("part", done > 0 && done < total);
  b.classList.toggle("full", done >= total);
}
function meterItems(){
  var key = externalKey();
  var seenR = {};
  return allFields().filter(function(el){
    if(answerOf(el, key) == null) return false;
    if((el.type||"").toLowerCase()==="radio"){ if(seenR[el.name]) return false; seenR[el.name]=1; }
    return true;
  });
}
function meterKit(){
  if (METER.ext || !ON("check") || !ON("meter")) return;
  var items = meterItems();
  if (!items.length) return;
  var done = 0, ok = 0, fin = function(el){ var k = fieldKey(el); return S.done[k] ? 2 : (S.shown[k] ? 1 : 0); };
  items.forEach(function(el){ var f = fin(el); if (f){ done++; if (f === 2) ok++; } });
  meterShow(done, ok, items.length);
  /* per exercise: the h2 each question sits under */
  var hs = Array.prototype.filter.call(document.querySelectorAll("h2"), function(h){ return !h.closest("#bba-kit"); });
  if (hs.length < 2) return;
  var groups = [];
  items.forEach(function(el){
    for (var i = hs.length - 1; i >= 0; i--){
      if (hs[i].compareDocumentPosition(el) & 4){
        var g = groups.filter(function(x){ return x.h === hs[i]; })[0];
        if (!g){ g = {h:hs[i], n:0, d:0}; groups.push(g); }
        g.n++; if (fin(el)) g.d++;
        return;
      }
    }
  });
  if (groups.length < 2) return;
  groups.forEach(function(g){ meterBadge(g.h, g.d, g.n); });
}
/* the kit's own marking refreshes the meter after every verdict */
/* Every verdict is saved straight away, so the tile on the hub turns green
   and shows "best X / Y" without waiting for the Vérifier button. One
   attempt per visit; each new answer counts once as a question answered. */
var LIVE = {started:false, inCheck:false};
function livePublish(nNew){
  if (!ON("check") || !ON("meter")) return;
  var items = meterItems(); if (!items.length) return;
  var ok = 0; items.forEach(function(el){ if (S.done[fieldKey(el)]) ok++; });
  try{
    var all = JSON.parse(localStorage.getItem("bba-scores") || "{}");
    var f = decodeURIComponent(location.pathname.split("/").pop() || "index");
    var prev = all[f] || {}, total = items.length;
    var rec = {title:(document.title||"").slice(0,120), score:ok, total:total,
      best: Math.max(ok / total, (prev.best > 1 && prev.total) ? prev.best / prev.total : (prev.best || 0)),
      attempts: (prev.attempts || 0) + (LIVE.started ? 0 : 1), t: Date.now()};
    rec.ans = (prev.ans || 0) + nNew; rec.lg = {};
    for (var k in (prev.lg || {})) rec.lg[k] = prev.lg[k];
    var day = String(Math.floor(Date.now()/86400000)); if (nNew) rec.lg[day] = (rec.lg[day] || 0) + nNew;
    var ks = Object.keys(rec.lg).sort(function(a,b){return a-b;}); while (ks.length > 120) delete rec.lg[ks.shift()];
    all[f] = rec; localStorage.setItem("bba-scores", JSON.stringify(all));
    LIVE.started = true;
  }catch(e){}
}
var checkOne0 = checkOne;
checkOne = function(el, want, blank){
  var v = checkOne0(el, want, blank);
  if (!LIVE.inCheck && v && v.code !== "empty"){
    var k = fieldKey(el), val = (el.tagName === "SELECT")
      ? (el.options[el.selectedIndex] ? el.options[el.selectedIndex].text : "") : el.value, n = 0;
    S.cnt = S.cnt || {};
    if (S.cnt[k] !== val){ S.cnt[k] = val; n = 1; saveState(); }
    livePublish(n);
  }
  meterKit();
  return v;
};
var check0 = check;
check = function(msg){ LIVE.inCheck = true; try { return check0(msg); } finally { LIVE.inCheck = false; LIVE.started = true; meterKit(); } };
var clearState0 = clearState; clearState = function(){ clearState0(); meterKit(); };

/* ------------------------------------------------------------ parts
   A long activity is shown as a few parts, each with its own question
   count: a short list at the top ("Partie 2 · Le rationnement · 8
   questions") and, in the bottom bar, the part the student is in. Nothing
   on the page is moved or hidden; the parts are found from where the
   questions sit. Pages can switch it off with BBA_KIT = {parts:false}. */
var PT = (LANG === "fr") ? {part:"Partie", q:"questions", one:"question", ans:"réponses", done:"fait"}
                         : {part:"Parte", q:"preguntas", one:"pregunta", ans:"respuestas", done:"hecho"};
var PARTS = null;
function partFields(){
  var items = [];
  try { items = meterItems(); } catch(e){}
  if (items.length >= 8) return items;
  var seenR = {};
  return allFields().filter(function(el){
    var ty = (el.type||"").toLowerCase();
    if (ty === "checkbox") return false;
    if (/nom|name|nombre|candidat/i.test((el.placeholder||"") + " " + (el.id||"") + " " + (el.name||"")) && ty !== "radio") return false;
    if (ty === "radio"){ if (seenR[el.name]) return false; seenR[el.name] = 1; }
    return true;
  });
}
function partAnswered(el){
  var ty = (el.type||"").toLowerCase();
  if (ty === "radio") return !!document.querySelector('input[type=radio][name="' + (el.name||"").replace(/"/g,'\\"') + '"]:checked');
  if (el.tagName === "SELECT") return el.selectedIndex > 0;
  return String(el.value||"").trim() !== "";
}
function headText(h){
  var c = h.cloneNode(true);
  Array.prototype.forEach.call(c.querySelectorAll(".bba-sec,.badge,.pill,.score,small"), function(x){ x.remove(); });
  return (c.textContent || "").replace(/\s+/g," ").trim();
}
function visibleHeads(sel){
  return Array.prototype.filter.call(document.querySelectorAll(sel), function(h){
    return !h.closest("#bba-kit,#bba-parts,header,nav,footer") && h.getClientRects().length && headText(h);
  });
}
function mergeSmall(gs, MIN){
  for (var i = 0; i < gs.length; i++){
    if (gs[i].f.length < MIN && gs.length > 1){
      var j = (i === 0) ? 1 : i - 1;
      if (j > i){ gs[j].f = gs[i].f.concat(gs[j].f); gs[j].at = gs[i].at; gs[j].label = gs[i].label || gs[j].label; }
      else      { gs[j].f = gs[j].f.concat(gs[i].f); }
      gs.splice(i, 1); i = -1;
    }
  }
  while (gs.length > 10){
    var k = 0, best = Infinity;
    for (var m = 0; m < gs.length - 1; m++){ var s = gs[m].f.length + gs[m+1].f.length; if (s < best){ best = s; k = m; } }
    gs[k].f = gs[k].f.concat(gs[k+1].f); gs.splice(k+1, 1);
  }
  return gs;
}
function byHeadings(fs){
  var levels = ["h2", "h3", "h2,h3", "h4"];
  for (var L = 0; L < levels.length; L++){
    var hs = visibleHeads(levels[L]); if (hs.length < 2) continue;
    var gs = [], cur = null;
    hs.forEach(function(h){ gs.push({at:h, label:headText(h), f:[]}); });
    fs.forEach(function(el){
      var g = null;
      for (var i = gs.length - 1; i >= 0; i--){ if (gs[i].at === el || (gs[i].at.compareDocumentPosition(el) & 4)){ g = gs[i]; break; } }
      (g || gs[0]).f.push(el);
    });
    gs = gs.filter(function(g){ return g.f.length; });
    if (gs.length < 2) continue;
    gs = mergeSmall(gs, 3);
    var big = Math.max.apply(null, gs.map(function(g){ return g.f.length; }));
    if (gs.length >= 2 && big <= 0.7 * fs.length) return gs;
  }
  return null;
}
function byBlocks(fs){
  var node = document.body, guard = 0;
  function groupsOf(nd){
    var g = [];
    Array.prototype.forEach.call(nd.children, function(c){
      if (c.id === "bba-kit" || c.id === "bba-parts") return;
      var f = fs.filter(function(x){ return c.contains(x); });
      if (f.length) g.push({at:c, f:f, label:""});
    });
    return g;
  }
  var gs = groupsOf(node);
  while (gs.length && guard++ < 25){
    var top = gs.reduce(function(a,b){ return a.f.length >= b.f.length ? a : b; });
    if (top.f.length >= 0.85 * fs.length && top.at.children.length){ node = top.at; gs = groupsOf(node); }
    else break;
  }
  gs = mergeSmall(gs, 4);
  if (gs.length < 2) return null;
  var hs = visibleHeads("h1,h2,h3,h4,legend");
  gs.forEach(function(g){
    var inside = g.at.querySelector("h1,h2,h3,h4,legend");
    if (inside && headText(inside)) { g.label = headText(inside); return; }
    for (var i = hs.length - 1; i >= 0; i--) if (hs[i].compareDocumentPosition(g.at) & 4){ g.label = headText(hs[i]); return; }
  });
  /* the same label twice says nothing */
  var seen = {}; gs.forEach(function(g){ if (seen[g.label]) g.label = ""; seen[g.label] = 1; });
  return gs;
}
function findParts(){
  var fs = partFields(); if (fs.length < 25) return null;
  var gs = byHeadings(fs) || byBlocks(fs);
  if (!gs || gs.length < 2 || gs.length > 10) return null;
  gs.forEach(function(g, n){ g.n = n + 1; if (g.label && g.label.length > 60) g.label = g.label.slice(0, 57) + "…"; });
  /* parts without names help nobody: then the page is left as it is */
  var named = gs.filter(function(g){ return g.label && !/^(advice|conseils?|consejos?)$/i.test(g.label); }).length;
  if (named * 2 < gs.length) return null;
  return gs;
}
function partsCss(){
  var st = document.createElement("style");
  st.textContent =
    "#bba-parts{margin:14px 0 18px;padding:12px 14px;border:1.5px solid #c9d2df;border-radius:10px;background:rgba(255,255,255,.7);" +
    "font:14px/1.4 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#14283f}" +
    "#bba-parts .h{font-weight:700;margin:0 0 2px}#bba-parts .s{font-size:12.5px;color:#5a6470;margin:0 0 8px}" +
    "#bba-parts ol{list-style:none;margin:0;padding:0;display:grid;gap:6px}" +
    "#bba-parts button{all:unset;box-sizing:border-box;display:flex;gap:10px;align-items:baseline;width:100%;cursor:pointer;" +
    "padding:8px 10px;border-radius:7px;background:#eef2f8;color:#14283f;font:inherit}" +
    "#bba-parts button:hover,#bba-parts button:focus-visible{background:#dde6f3}" +
    "#bba-parts .n{font-weight:700;white-space:nowrap}#bba-parts .n:empty{display:none}#bba-parts .l{flex:1 1 auto;min-width:0;white-space:normal}" +
    "#bba-parts .c{font-size:12.5px;color:#5a6470;white-space:nowrap}#bba-parts li.full .c{color:#1d5a3a;font-weight:600}" +
    ".bba-meter .t{flex:0 0 auto}.bba-meter .pt{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:right;color:#fff;font-weight:600}" +
    "@media (max-width:640px){.bba-meter.has-pt .trk{display:none}}" +
    "html[data-theme=dark] #bba-parts{background:transparent}";
  document.head.appendChild(st);
}
function partsPaint(){
  if (!PARTS) return;
  PARTS.forEach(function(g){
    var d = g.f.filter(partAnswered).length, n = g.f.length, li = g.li;
    li.querySelector(".c").textContent = d ? (d + " / " + n + " " + PT.ans + (d >= n ? " ✓" : "")) : (n + " " + (n === 1 ? PT.one : PT.q));
    li.classList.toggle("full", d >= n);
  });
}
function partsNow(){
  if (!PARTS) return;
  var y = window.innerHeight * 0.35, cur = PARTS[0];
  PARTS.forEach(function(g){ if (g.at.getBoundingClientRect().top <= y) cur = g; });
  var row = document.querySelector(".bba-meter"); if (!row) return;
  var pt = row.querySelector(".pt");
  if (!pt){ pt = document.createElement("span"); pt.className = "pt"; row.appendChild(pt); row.classList.add("has-pt"); }
  var nm = cur.label ? (cur.label.length > 26 ? cur.label.slice(0, 25) + "…" : cur.label) : PT.part + " " + cur.n;
  pt.textContent = nm + " · " + cur.f.length + " " + (cur.f.length === 1 ? PT.one : PT.q);
}
function buildParts(){
  if (OPT.parts === false || PARTS || document.getElementById("bba-parts")) return;
  var gs = findParts(); if (!gs) return;
  PARTS = gs; partsCss();
  var box = document.createElement("nav"); box.id = "bba-parts"; box.setAttribute("aria-label", "Parts");
  box.innerHTML = '<p class="h"></p><p class="s"></p><ol></ol>';
  box.querySelector(".h").textContent = gs.length + " " + (LANG === "fr" ? "parties" : "partes");
  box.querySelector(".s").textContent = "Take it one part at a time. Tap a part to go straight to it.";
  var ol = box.querySelector("ol");
  gs.forEach(function(g){
    var li = document.createElement("li"), b = document.createElement("button"); b.type = "button";
    b.innerHTML = '<span class="n"></span><span class="l"></span><span class="c"></span>';
    b.querySelector(".n").textContent = g.label ? "" : PT.part + " " + g.n;
    b.querySelector(".l").textContent = g.label || "";
    b.addEventListener("click", function(){ g.at.scrollIntoView({behavior:"smooth", block:"start"}); });
    li.appendChild(b); ol.appendChild(li); g.li = li;
  });
  var first = gs[0].at; first.parentNode.insertBefore(box, first);
  partsPaint(); partsNow();
  document.addEventListener("input", partsPaint, true);
  document.addEventListener("change", function(){ partsPaint(); }, true);
  window.addEventListener("scroll", function(){ partsNow(); }, {passive:true});
  setInterval(function(){ partsPaint(); partsNow(); }, 3000);
}

function boot(){
  loadState();
  build();
  wireAutosave();
  wireEnter();
  // Let a page's own restore logic run first; the kit only fills the gaps.
  setTimeout(offerResume, 350);
  setTimeout(meterKit, 450);
  setTimeout(function(){ try{ buildParts(); }catch(e){} }, 900);
}
/* ------------------------------------------------- core + extension
   v3.3 (21 Dec 2026). A long activity is split in two on the same page:
     · the CORE: a few short steps, about 15 minutes, every question marked.
       A page marks each core step with  data-core  (on its <section>).
     · the EXTENSION: everything optional, wrapped in one element with
       data-extra. It stays closed until the student opens it. Never locked.
   On such a page the counter, the score, "completed" and "mastered" are
   about the core only: mastered = every core question answered and 80 %
   right. Extension work is recorded beside it, never needed for mastery.
   A step (one text or exercise finished with 80 % right) is the unit of
   credit.
   v3.4: several data-extra blocks are allowed, anywhere on the page, so a
   page can keep its order and numbering. A kit-marked page with no
   data-core is its own core, whole: it gets the same target and the same
   verdict at the end. A page that marks itself and reports through
   BBAMeter.set() gets the verdict too.
   ---------------------------------------------------------------------- */
var CORE = null, CORE_PASS = 0.8;
/* the name of the optional part, as the department calls it (21 Dec 2026) */
var XL = (LANG === "fr") ? "approfondissement" : "profundización";
function inCore(el){ return !!(CORE && CORE.auto) || !!(el && el.closest && el.closest("[data-core]")); }
function inExtra(el){ return !!(CORE && CORE.extras.length && el && el.closest && el.closest("[data-extra]")); }
function coreHost(el){ return CORE.auto ? (el.closest("[data-step],section,fieldset") || null) : el.closest("[data-core]"); }
var meterItems0 = meterItems;
meterItems = function(){ var a = meterItems0(); return CORE ? a.filter(inCore) : a; };
var fields0 = fields;
fields = function(){
  var F = fields0();
  if (!CORE || CORE.open || !CORE.extras.length) return F;
  var G = F.filter(function(f){ return !inExtra(f.el); });
  G.__withAnswers = F.__withAnswers;
  return G;
};
function coreFile(){ return decodeURIComponent(location.pathname.split("/").pop() || "index"); }
function coreState(el){ var k = fieldKey(el); return S.done[k] ? 2 : (S.shown[k] ? 1 : 0); }
function coreStats(){
  var c = {n:0,d:0,ok:0}, x = {n:0,d:0,ok:0}, st = [], xs = [];
  if (!CORE.auto) CORE.steps.forEach(function(s){ st.push({at:s, n:0, d:0, ok:0}); });
  meterItems0().forEach(function(el){
    var f = coreState(el), g = null, i;
    if (inCore(el)){
      var host = coreHost(el);
      for (i = 0; i < st.length; i++) if (st[i].at === host){ g = st[i]; break; }
      if (!g && CORE.auto){ g = {at:host, n:0, d:0, ok:0}; st.push(g); }
      c.n++; if (f){ c.d++; if (f === 2) c.ok++; }
    } else {
      var xb = CORE.extras.length ? el.closest("[data-extra]") : null, sc = el.closest("[data-step],section,fieldset");
      var sec = (xb && sc && xb.contains(sc)) ? sc : (xb || sc);
      if (sec){
        for (i = 0; i < xs.length; i++) if (xs[i].at === sec){ g = xs[i]; break; }
        if (!g){ g = {at:sec, n:0, d:0, ok:0}; xs.push(g); }
      }
      x.n++; if (f){ x.d++; if (f === 2) x.ok++; }
    }
    if (g){ g.n++; if (f){ g.d++; if (f === 2) g.ok++; } }
  });
  st = st.filter(function(g){ return g.n; });
  var won = function(g){ return g.d >= g.n && g.ok / g.n >= CORE_PASS; };
  return {c:c, x:x, st:st, xs:xs, u:st.filter(won).length, xu:xs.filter(won).length,
          need: Math.ceil(c.n * CORE_PASS - 1e-9),
          mastered: c.n > 0 && c.d >= c.n && c.ok / c.n >= CORE_PASS};
}
function coreRecord(z){
  try{
    var all = JSON.parse(localStorage.getItem("bba-scores") || "{}"), f = coreFile(), rec = all[f];
    if (!rec) return;
    var m = CORE.m || rec.m || 0;
    if (z.mastered && !m) m = Date.now();
    CORE.m = m;
    var co = [z.c.ok, z.c.d, z.c.n], xx = [z.x.ok, z.x.d, z.x.n], u = [z.u, z.st.length, z.xu, z.xs.length];
    if (JSON.stringify([rec.co, rec.x, rec.u, rec.m||0]) === JSON.stringify([co, xx, u, m])) return;
    rec.co = co; rec.x = xx; rec.u = u; if (m) rec.m = m;
    all[f] = rec; localStorage.setItem("bba-scores", JSON.stringify(all));
  }catch(e){}
}
function coreHead(node){
  if (!node) return "";
  var own = node.getAttribute("data-core") || node.getAttribute("data-step") || "";
  if (own) return own;
  var h = node.querySelector("h2,h3,legend"); if (!h) return "";
  var c = h.cloneNode(true);
  Array.prototype.forEach.call(c.querySelectorAll(".bba-sec,small"), function(n){ n.remove(); });
  var t = (c.textContent || "").replace(/\s+/g, " ").trim().replace(/^(\d+|[IVX]+)\s*[.·—–-]\s*/, "").replace(/^(Exercice|Ejercicio|Partie|Parte|Carte|Tarjeta)\s*\d+\s*[·—–:-]\s*/i, "").replace(/\s*\(\d+\s*points?\)\s*$/i, "");
  return t.length > 60 ? t.slice(0, 57) + "…" : t;
}
function coreMinutes(){
  var given = +(OPT.coreMin || (document.querySelector("[data-core-min]") || {getAttribute:function(){return 0;}}).getAttribute("data-core-min")) || 0;
  if (given) return given;
  var words = 0;
  if (CORE.auto) words = (((CORE.lca || document.body).innerText || "").match(/\S+/g) || []).length;
  else CORE.steps.forEach(function(s){ words += ((s.textContent || "").match(/\S+/g) || []).length; });
  return Math.max(5, Math.round((words / 100 + meterItems().length * 0.4) / 5) * 5);
}
function coreCss(){
  var st = document.createElement("style");
  st.textContent =
    "#bba-core,#bba-core-end{margin:14px 0 20px;padding:13px 15px;border:2px solid #2B4C9B;border-radius:10px;background:#F4F7FD;" +
    "font:15px/1.45 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#14283f}" +
    "#bba-core .h,#bba-core-end .h{font-weight:700;margin:0 0 3px;font-size:1.02em}#bba-core .s,#bba-core-end .s{font-size:13.5px;color:#46505e;margin:0 0 9px}" +
    "#bba-core ol{list-style:none;margin:0;padding:0;display:grid;gap:6px}" +
    "#bba-core button.stp{all:unset;box-sizing:border-box;display:flex;gap:10px;align-items:baseline;width:100%;cursor:pointer;padding:8px 10px;border-radius:7px;background:#fff;border:1px solid #d5dcea;color:#14283f;font:inherit}" +
    "#bba-core button.stp:hover,#bba-core button.stp:focus-visible{background:#e6edf9}" +
    "#bba-core .n{font-weight:700;white-space:nowrap}#bba-core .l{flex:1 1 auto;min-width:0}#bba-core .c{font-size:13px;color:#46505e;white-space:nowrap}" +
    "#bba-core li.won button.stp{border-color:#1d7a4a;background:#eef8f1}#bba-core li.won .c{color:#1d5a3a;font-weight:700}" +
    "#bba-core-end.won{border-color:#1d7a4a;background:#eef8f1}#bba-core-end .st{margin:0 0 4px}" +
    "#bba-core-end button.go{font:inherit;font-weight:700;margin:8px 0 0;padding:9px 14px;border-radius:8px;border:2px solid #2B4C9B;background:#fff;color:#2B4C9B;cursor:pointer}" +
    "#bba-core-end button.go:hover,#bba-core-end button.go:focus-visible{background:#2B4C9B;color:#fff}" +
    "#bba-core-end .x{font-size:13.5px;color:#46505e;margin:6px 0 0}" +
    "[data-extra][hidden]{display:none!important}" +
    "[data-extra] h2:not(.bba-noext)::after{content:'Extension · " + XL + "';margin-left:9px;font:600 11px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;letter-spacing:.03em;padding:3px 8px;border-radius:99px;background:#FFF3D6;color:#7a5600;vertical-align:middle;white-space:nowrap}" +
    "html[data-theme=dark] #bba-core,html[data-theme=dark] #bba-core-end{background:#F4F7FD}";
  document.head.appendChild(st);
}
function coreToggle(open, scroll){
  if (!CORE.extras.length) return;
  CORE.open = !!open; S.xopen = CORE.open ? 1 : 0; saveState();
  CORE.extras.forEach(function(x){ if (CORE.open) x.removeAttribute("hidden"); else x.setAttribute("hidden", ""); });
  coreUI();
  /* one block after the core: go to it; blocks spread over the page: stay put, they open in place */
  if (CORE.open && scroll && CORE.extras.length === 1) try{ CORE.extras[0].scrollIntoView({behavior:"smooth", block:"start"}); }catch(e){}
}
/* the child of `top` that holds `el` */
function coreChild(top, el){ var n = el; while (n && n.parentElement !== top) n = n.parentElement; return n; }
function coreAutoPlaces(){
  var items = meterItems0(), a = items[0], b = items[items.length - 1], lca = a.parentElement;
  while (lca && !lca.contains(b)) lca = lca.parentElement;
  /* one block holds everything: go up until there is something beside it */
  lca = lca || document.body;
  CORE.lca = lca;
  var first = coreChild(lca, a) || a, last = coreChild(lca, b) || b, at = first, p = first.previousElementSibling;
  /* the target goes under the title and the introduction, above the texts */
  while (p && !(p.matches("header,h1,.lede,.intro,.sub,nav,.meta,#bba-parts") || p.querySelector("h1"))){ at = p; p = p.previousElementSibling; }
  return {before:at, after:last};
}
function coreBuild(){
  coreCss();
  var first, last, listed = CORE.steps;
  if (CORE.auto){
    var pl = coreAutoPlaces(); first = pl.before; last = pl.after;
    listed = []; meterItems0().forEach(function(el){ var h = coreHost(el); if (h && listed.indexOf(h) < 0) listed.push(h); });
    if (listed.length < 2 || listed.length > 10 || listed.some(function(h){ return !coreHead(h); })) listed = [];
  } else { first = CORE.steps[0]; last = CORE.steps[CORE.steps.length - 1]; }
  var nav = document.createElement("nav"); nav.id = "bba-core"; nav.setAttribute("aria-label", "Core steps");
  nav.innerHTML = '<p class="h"></p><p class="s"></p><ol></ol>';
  first.parentNode.insertBefore(nav, first);
  CORE.nav = nav; CORE.li = [];
  var ol = nav.querySelector("ol"), k = 0;
  listed.forEach(function(s){
    if (!meterItems0().some(function(el){ return s.contains(el); })) return;
    k++;
    var li = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.className = "stp";
    b.innerHTML = '<span class="n"></span><span class="l"></span><span class="c"></span>';
    b.querySelector(".n").textContent = "Step " + k;
    b.querySelector(".l").textContent = coreHead(s);
    b.addEventListener("click", function(){
      /* a step that is a tab: open the tab first */
      if (s.id && s.hidden){ var tb = document.querySelector('[aria-controls="' + s.id + '"]'); if (tb) tb.click(); }
      s.scrollIntoView({behavior:"smooth", block:"start"});
    });
    li.appendChild(b); ol.appendChild(li); CORE.li.push({at:s, li:li});
  });
  var end = document.createElement("div"); end.id = "bba-core-end"; end.setAttribute("aria-live", "polite");
  end.innerHTML = '<p class="h"></p><p class="st"></p><p class="x"></p><button type="button" class="go"></button>';
  last.parentNode.insertBefore(end, last.nextSibling);
  CORE.end = end;
  var go = end.querySelector(".go");
  if (!CORE.extras.length) go.style.display = "none";
  go.addEventListener("click", function(){ coreToggle(!CORE.open, true); });
  /* open already if the student has been in the extension, or arrives on a link into it */
  var want = S.xopen === 1;
  if (CORE.extras.length){
    if (!want) want = meterItems0().some(function(el){ return inExtra(el) && coreState(el); });
    if (!want && location.hash){ try{ var t = document.querySelector(location.hash); if (t && inExtra(t)) want = true; }catch(e){} }
    CORE.open = want;
    if (!want) CORE.extras.forEach(function(x){ x.setAttribute("hidden", ""); });
    document.addEventListener("click", function(e){
      var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null; if (!a || CORE.open) return;
      try{ var t2 = document.querySelector(a.getAttribute("href")); if (t2 && inExtra(t2)){ coreToggle(true, false); } }catch(err){}
    }, true);
  }
  coreUI();
}
function coreUI(){
  if (!CORE || !CORE.end) return;
  var z = coreStats(), c = z.c, mins = CORE.mins || (CORE.mins = coreMinutes());
  var W = CORE.auto ? "" : "core ";
  CORE.nav.querySelector(".h").textContent = (CORE.auto ? "" : "Core · ") + (CORE.li.length ? CORE.li.length + (CORE.li.length === 1 ? " step · " : " steps · ") : "")
    + c.n + " questions · about " + mins + " min";
  CORE.nav.querySelector(".s").textContent = (CORE.li.length ? "Do these steps in order. " : "") + "When every " + W + "question has an answer and "
    + z.need + " of " + c.n + " are right, this activity counts as mastered."
    + (CORE.extras.length ? " Everything marked « Extension · " + XL + " » is optional." : (CORE.auto && document.querySelector("textarea") ? " Written answers are not counted: they are compared with a model." : ""));
  CORE.li.forEach(function(o){
    var g = z.st.filter(function(q){ return q.at === o.at; })[0]; if (!g) return;
    var won = g.d >= g.n && g.ok / g.n >= CORE_PASS;
    o.li.querySelector(".c").textContent = g.d ? (g.ok + " / " + g.n + " right" + (won ? " ✓" : "")) : (g.n + (g.n === 1 ? " question" : " questions"));
    o.li.classList.toggle("won", won);
  });
  var end = CORE.end, h = end.querySelector(".h"), st = end.querySelector(".st"), xl = end.querySelector(".x"), go = end.querySelector(".go");
  end.classList.toggle("won", z.mastered);
  if (z.mastered){
    h.textContent = (CORE.auto ? "✓ Mastered — " : "✓ Core mastered — ") + c.ok + " / " + c.n + " right";
    st.textContent = "This is what counts for this activity. It is saved here and goes to your teacher in your progress code."
      + (z.st.length > 1 ? " Credit: " + z.u + (z.u === 1 ? " step." : " steps.") : "");
  } else if (c.d >= c.n){
    h.textContent = "Nearly there — " + c.ok + " / " + c.n + " right, " + z.need + " needed";
    st.textContent = "Go back to the boxes marked in red, type the answer shown and press Return. Each one you correct counts.";
  } else if (c.d){
    h.textContent = (CORE.auto ? "" : "Core: ") + c.d + " / " + c.n + " answered · " + c.ok + " right";
    st.textContent = "Target: every " + W + "question answered, " + z.need + " right.";
  } else {
    h.textContent = CORE.auto ? "Your target" : "End of the core";
    st.textContent = "Every " + W + "question answered, " + z.need + " of " + c.n + " right. Then this activity counts as mastered.";
  }
  if (CORE.extras.length){
    var xn = z.xs.length, what = xn + (xn === 1 ? " more part" : " more parts") + " · " + z.x.n + " questions";
    go.textContent = CORE.open ? "Close the extension · " + XL : (z.mastered ? "Go further · " + XL + " (optional): " + what : "Open the extension · " + XL + " (optional): " + what);
    xl.textContent = z.x.d ? ("Extension · " + XL + ": " + z.x.ok + " / " + z.x.n + " right · extra credit: " + z.xu + (z.xu === 1 ? " part" : " parts") + " finished.")
      : "The extension · " + XL + " is extra credit. It is never needed for mastery.";
    z.xs.forEach(function(g){ var hh = g.at.querySelector("h2,h3,legend"); if (hh) meterBadge(hh, g.d, g.n); });
    if (!z.xs.length) go.textContent = go.textContent.replace(/0 more parts · /, "").replace(/: 0 questions$/, "");
  } else { xl.textContent = ""; }
  var row = document.querySelector(".bba-meter .t");
  if (row && !/^(Core|Mastered)/.test(row.textContent)) row.insertAdjacentHTML("afterbegin", z.mastered ? (CORE.auto ? "<b>Mastered ✓</b> · " : "<b>Core mastered ✓</b> · ") : (CORE.auto ? "" : "Core · "));
  if (z.mastered && !CORE.said){ CORE.said = true; if (CORE.live) say(CORE.auto ? "Mastered" : "Core mastered"); }
  CORE.live = true;
  coreRecord(z);
}
var meterKit1 = meterKit;
meterKit = function(){ meterKit1(); if (CORE) try{ coreUI(); }catch(e){} };
var publishScore1 = publishScore;
publishScore = function(scored, total, answered){ if (CORE) return livePublish(+answered || 0); return publishScore1(scored, total, answered); };
var clearState1 = clearState;
clearState = function(){ clearState1(); if (OPT.rev) S.rev = OPT.rev; if (CORE){ CORE.said = false; S.xopen = CORE.open ? 1 : 0; try{ coreUI(); }catch(e){} } };
/* a page that marks itself (BBAMeter.set): the same rule, one verdict box at the end */
var EXTV = null;
function extVerdict(done, correct, total, opts){
  if (CORE || correct === null || correct === undefined || total < 4) return;
  done = Math.min(done, total); correct = Math.min(correct, done);
  var need = Math.ceil(total * CORE_PASS - 1e-9), won = done >= total && correct / total >= CORE_PASS;
  if (!EXTV){
    coreCss();
    EXTV = document.createElement("div"); EXTV.id = "bba-core-end"; EXTV.setAttribute("aria-live", "polite");
    EXTV.innerHTML = '<p class="h"></p><p class="st"></p>';
    var host = document.querySelector("main") || document.querySelector(".wrap,.container,.page") || document.body, kit = document.getElementById("bba-kit");
    if (kit && kit.parentNode === host) host.insertBefore(EXTV, kit); else host.appendChild(EXTV);
  }
  EXTV.classList.toggle("won", won);
  var h = EXTV.querySelector(".h"), st = EXTV.querySelector(".st");
  if (won){ h.textContent = "✓ Mastered — " + correct + " / " + total + " right";
            st.textContent = "This is what counts for this activity. It is saved here and goes to your teacher in your progress code."; }
  else if (done >= total){ h.textContent = "Nearly there — " + correct + " / " + total + " right, " + need + " needed";
            st.textContent = "Correct the answers marked wrong and check again. Each one you correct counts."; }
  else if (done){ h.textContent = done + " / " + total + " answered · " + correct + " right";
            st.textContent = "Target: every question answered, " + need + " right."; }
  else { h.textContent = "Your target · " + total + " questions";
         st.textContent = "Every question answered, " + need + " of " + total + " right. Then this activity counts as mastered."; }
  if (won && !(opts && opts.record === false)) setTimeout(function(){ coreKeepM(Date.now()); }, 0);
}
/* "mastered" is a date kept on the score record; the page's own score routine rewrites the record, so it is carried over */
function coreKeepM(m){
  try{ var all = JSON.parse(localStorage.getItem("bba-scores") || "{}"), f = coreFile(), rec = all[f];
       if (rec && !rec.m && m){ rec.m = m; all[f] = rec; localStorage.setItem("bba-scores", JSON.stringify(all)); } }catch(e){}
}
function coreMOf(){ try{ return (JSON.parse(localStorage.getItem("bba-scores") || "{}")[coreFile()] || {}).m || 0; }catch(e){ return 0; } }
var meterRecord1 = meterRecord;
meterRecord = function(d, c, t){ var m = coreMOf(); meterRecord1(d, c, t); if (m) coreKeepM(m); };
var meterRecordPts1 = meterRecordPts;
meterRecordPts = function(a, p, sc, mx){ var m = coreMOf(); meterRecordPts1(a, p, sc, mx); if (m) coreKeepM(m); };
var livePublish1 = livePublish;
livePublish = function(n){ var m = coreMOf(); livePublish1(n); if (m) coreKeepM(m); };
/* pages that mark themselves report through BBAMeter.set, which draws the counter */
var meterShow1 = meterShow;
meterShow = function(done, correct, total){ meterShow1(done, correct, total); if (METER.ext) try{ extVerdict(+done || 0, correct, +total || 0); }catch(e){} };
var boot1 = boot;
boot = function(){
  boot1();
  /* a page rebuilt with a different set of questions starts clean: old saved
     answers would land in the wrong boxes. BBA_KIT = {rev:2} says so. */
  if (OPT.rev && S.rev !== OPT.rev){ S = {v:2, name:S.name, ans:{}, tries:{}, done:{}, shown:{}, cnt:{}, t:0, rev:OPT.rev}; }
  try{
    var steps = Array.prototype.slice.call(document.querySelectorAll("[data-core]"));
    var auto = !steps.length && OPT.core !== false && !window.BBA_HOOKED && meterItems0().length >= 4;
    if ((steps.length || auto) && ON("check") && ON("meter")){
      CORE = {steps:steps, extras:auto ? [] : Array.prototype.slice.call(document.querySelectorAll("[data-extra]")), open:false, auto:auto};
      OPT.parts = false;
      try{ var r0 = JSON.parse(localStorage.getItem("bba-scores") || "{}")[coreFile()]; if (r0 && r0.m) CORE.m = r0.m; }catch(e){}
      coreBuild();
      /* dropdowns are marked as soon as a choice is made, where the kit does not already do it */
      if (typeof wireSelect !== "function"){
        document.addEventListener("change", function(e){
          var el = e.target;
          if (!el || el.tagName !== "SELECT" || el.closest("#bba-kit") || !marked(el) || !e.isTrusted) return;
          var want = answerOf(el, externalKey());
          if (want != null) checkOne(el, want);
        }, false);
      }
    }
  }catch(e){ CORE = null; }
};

if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot);
else boot();

/* A small public surface, for pages that want to drive the kit themselves. */
window.BBA = {
  check: function(){ return UI ? check(UI.msg) : null; },
  checkField: checkOne,
  save: function(){ captureAll(); saveState(true); },
  reset: clearState,
  scores: function(){ try{ return JSON.parse(localStorage.getItem("bba-scores")||"{}"); }catch(e){ return {}; } },
  version: 2.2
};
window.BBAMeter = {
  /* correct may be null for open tasks with no fixed answers; record:false
     shows the counter without writing to the score store */
  set: function(answered, correct, total, opts){ METER.ext = true; if (correct === null || correct === undefined) MREC.nul = true; meterShow(answered, correct, total);
         if (!(opts && opts.record === false) && (+answered || 0) > 0) meterRecord(Math.min(+answered||0, +total||0), correct, +total||0); },
  section: function(h, answered, total){ meterBadge(h, +answered || 0, +total || 0); },
  hide: function(){ METER.ext = true; if (METER.el) METER.el.style.display = "none"; },
  /* For pages that mark in points rather than one mark per question:
     answered / questions, plus the mark once there is one (score / max). */
  points: function(answered, questions, score, max, opts){
    METER.ext = true; questions = +questions || 0; answered = Math.min(+answered || 0, questions);
    if (score === null || score === undefined || !max){ meterShow(answered, null, questions);
      if (METER.el){ METER.el.querySelector(".c").style.width = "0%"; } return; }
    score = Math.max(0, Math.min(+score || 0, +max)); max = +max;
    if (max === questions){ this.set(answered, Math.round(score), questions, opts); return; }
    var only = !questions; if (only){ questions = max; answered = 0; }
    meterShow(answered || 1, null, questions);
    var row = METER.el;
    row.querySelector(".a").style.width = (only ? 0 : 100 * answered / questions).toFixed(1) + "%";
    row.querySelector(".c").style.width = (100 * score / max).toFixed(1) + "%";
    row.classList.remove("full");
    row.querySelector(".t").innerHTML = (answered ? "<b>" + answered + "</b> / " + questions + " " + MT.ans + " · " : "")
      + "<b>" + (Math.round(score * 10) / 10) + "</b> / " + max + " points";
    if (!(opts && opts.record === false)){
      var keep = MREC.last; MREC.last = 0;                 /* answers counted by questions, mark by points */
      meterRecordPts(answered, keep, score, max);
    }
  }
};
function meterRecordPts(answered, prevAnswered, score, max){
  var n = Math.max(0, answered - prevAnswered); MREC.last = Math.max(prevAnswered, answered);
  try{
    var all = JSON.parse(localStorage.getItem("bba-scores") || "{}");
    var f = decodeURIComponent(location.pathname.split("/").pop() || "index"), prev = all[f] || {};
    var rec = {title:(document.title||"").slice(0,120), score: Math.round(score * 10) / 10, total: max,
      best: Math.max(score / max, (prev.best > 1 && prev.total) ? prev.best / prev.total : (prev.best || 0)),
      attempts: (prev.attempts || 0) + (MREC.started ? 0 : 1), t: Date.now()};
    rec.ans = (prev.ans || 0) + n; rec.lg = {};
    for (var k in (prev.lg || {})) rec.lg[k] = prev.lg[k];
    var day = String(Math.floor(Date.now()/86400000)); if (n) rec.lg[day] = (rec.lg[day] || 0) + n;
    var ks = Object.keys(rec.lg).sort(function(a,b){return a-b;}); while (ks.length > 120) delete rec.lg[ks.shift()];
    all[f] = rec; localStorage.setItem("bba-scores", JSON.stringify(all)); MREC.started = true;
  }catch(e){}
}
})();

/* =====================================================================
   v3.1 (12 Dec 2026) — one of each.
   · one accent pad: the bar's keys stay; a page's own pad (floating or
     inline) and its show/hide button are hidden
   · one name box: the bar's name box stays; a page's own name box is
     hidden and filled from the bar, so pages that read it still work
   Pages that switch the bar's pad or name box off (pad:false / name:false)
   keep their own.
   ===================================================================== */
(function () {
  "use strict";
  var OPT = window.BBA_KIT || {};
  var ACC = /^[éèêëàâîïôûùçœáíóúñü¿¡ÉÈÊËÀÂÎÏÔÛÙÇŒÁÍÓÚÑÜ«»]$/;
  var TOGGLE = /^\W*(accents?|clavier( des accents)?|clavier fran[cç]ais|teclado|acentos( espa[ñn]oles)?|keyboard|french accents|spanish accents)\W*$/i;
  var NAMEISH = /(^|[-_\s])(name|nom|nombre|prenom|prénom|apellido)([-_\s]|$)|^nom$|^sname$|student-?name|name-?input|input-name|candidate-?name|house-?name/i;
  function out(el) { return !el.closest("#bba-kit,#bba-howto,#bba-resume,[data-bba-keep]"); }
  function vis(el) { return el.offsetWidth > 0 || el.offsetHeight > 0; }
  function hide(el, why) { if (el && !el.dataset.bbaOne) { el.dataset.bbaOne = why; el.style.setProperty("display", "none", "important"); } }

  function onePad() {
    if (OPT.pad === false || !document.querySelector("#bba-kit .pad")) return;
    var keys = Array.prototype.filter.call(document.querySelectorAll("button,span,a,div,td,kbd"), function (b) {
      return out(b) && b.children.length === 0 && ACC.test((b.textContent || "").trim()) && vis(b);
    });
    var done = [];
    keys.forEach(function (k) {
      if (done.some(function (d) { return d.contains(k); })) return;
      var c = k.parentElement, n = 0;
      while (c && c !== document.body) {
        n = Array.prototype.filter.call(keys, function (x) { return c.contains(x); }).length;
        if (n >= 4) break;
        c = c.parentElement;
      }
      if (!c || c === document.body || n < 4) return;
      if (c.querySelector("input,textarea,select") && !/pad|kb|key|clav|tecl|accent/i.test(c.id + " " + c.className)) return;   /* not a pad: a question block */
      var t = c, up = 0;                                    /* a floating pad: hide its whole panel */
      for (var p = c; p && p !== document.body && up < 4; p = p.parentElement, up++) {
        if (getComputedStyle(p).position === "fixed") {
          var other = Array.prototype.some.call(p.querySelectorAll("button,a,input,select,textarea"), function (x) {
            return !c.contains(x) && !TOGGLE.test((x.textContent || "").replace(/[⌨️🔤⌨]/g, "").trim()) && !/^[-–×✕▾▴+]$|^$/.test((x.textContent || "").trim()); });
          t = other ? c : p;                                /* a bar with other controls: hide only the keys */
          break;
        }
      }
      hide(t, "pad"); done.push(t);
    });
    Array.prototype.forEach.call(document.querySelectorAll("button,a,div[onclick],span[onclick]"), function (b) {
      if (!out(b)) return;
      var tx = (b.textContent || "").trim(), lab = (b.getAttribute("aria-label") || b.title || "").trim();
      if ((tx.length < 30 && TOGGLE.test(tx.replace(/[⌨️🔤⌨]/g, "").trim())) || (tx.length <= 2 && TOGGLE.test(lab))) hide(b, "pad toggle");
    });
  }

  function oneName() {
    if (OPT.name === false) return;
    var kn = document.querySelector("#bba-kit input.nm"); if (!kn) return;
    Array.prototype.forEach.call(document.querySelectorAll("input[type=text],input:not([type])"), function (el) {
      if (!out(el) || el.dataset.bbaOne) return;
      if (el.hasAttribute("data-answer") || el.hasAttribute("data-a") || el.hasAttribute("data-ans") || el.hasAttribute("data-correct") || el.hasAttribute("data-model")) return;   /* an answer box, not a name box */
      var key = (el.id || "") + " " + (el.name || "");
      var ph = el.placeholder || "";
      if (!(NAMEISH.test(key) || /votre nom|your name|tu nombre|nom et pr|nombre y apellido|prénom|first name|full name/i.test(ph))) return;
      if (el.closest("form") && el.closest("form").querySelectorAll("input,textarea,select").length > 1) return;
      var w = el;                                           /* hide the row that holds only this box and its label */
      while (w.parentElement && w.parentElement !== document.body &&
             w.parentElement.querySelectorAll("input,textarea,select").length === 1 &&
             (w.parentElement.textContent || "").trim().length < 220 &&
             !w.parentElement.querySelector("h1,h2,h3")) w = w.parentElement;
      el.dataset.bbaOne = "name";
      w.style.setProperty("display", "none", "important");
      var sync = function () { el.value = kn.value.trim(); el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); };
      if (!el.value) sync(); else if (!kn.value) { kn.value = el.value; kn.dispatchEvent(new Event("input", { bubbles: true })); }
      kn.addEventListener("input", sync);
    });
  }

  function readyText() {      /* pages whose answers are checked by the page itself: the bar does not promise a check button */
    var m = document.querySelector("#bba-kit .msg");
    if (OPT.check === false && m && /Check my answers/.test(m.textContent) && !document.querySelector("#bba-kit .chk:not([style*=none])"))
      m.innerHTML = "<b>1</b> Do the activity on the page. <b>2</b> <b>Download my revision sheet</b> saves a Word file with your answers, the key language and the model answers — with your name on it to hand in. Your work is saved on this device as you go.";
  }
  function run() { try { onePad(); } catch (e) {} try { oneName(); } catch (e) {} try { readyText(); } catch (e) {} }
  function start() {
    var n = 0, t = setInterval(function () { if (document.getElementById("bba-kit") || ++n > 40) { clearInterval(t); run(); setTimeout(run, 800); setTimeout(run, 2500); } }, 100);
    var timer = null;
    new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(run, 300); })
      .observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
