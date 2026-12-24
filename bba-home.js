/* bba-home.js — home-page layout for the two A-Level hubs (Dec 2026).
   Loaded by index.html, after the page's own script. It changes how the page looks, never what it records:
   - "How this site works" stays closed (one line, open it when you want it)
   - a "Start here / Continue" card comes first, with the newest activities
   - each theme is folded to its heading; tap to open; search opens everything
   - progress counts up ("3 done"); no "0 / 109", no 0 % and no row of zeros
   - tiles show one button, Open; the tick appears only once a tile is opened;
     the three faces are hidden                                              */
(function () {
"use strict";
if (typeof DATA === "undefined" || typeof CFG === "undefined") return;

var ES = /pasaporte|-es-/.test(CFG.ls || "");
var L = ES ? {start:"Empieza aquí", cont:"Continúa", news:"Nuevo", open:"Abrir", done:"hechas", one:"hecha"}
           : {start:"Commencez ici", cont:"Reprenez", news:"Nouveau", open:"Ouvrir", done:"faites", one:"faite"};

var css = document.createElement("style");
css.textContent =
  ".ring{display:none!important}" +
  "#hdrTxt:empty{display:none}" +
  /* tiles: one button */
  ".tile .conf{display:none!important}" +
  ".tile .seen:empty ~ .row .mark{display:none!important}" +
  /* folded themes */
  ".theme .theme-head{cursor:pointer;user-select:none}" +
  ".theme .theme-head .fold{font-family:var(--mono);font-size:.72rem;color:var(--muted);white-space:nowrap;margin-left:auto}" +
  ".theme.closed > .unit,.theme.closed > .theme-blurb,.theme.closed > .theme-gloss{display:none}" +
  "body.searching .theme.closed > .unit{display:block}" +
  ".theme{margin-top:14px!important}" +
  ".theme-prog.zero{display:none}" +
  ".theme-prog .bar{display:none}" +
  /* start card */
  ".pilot-start{border:1.5px solid var(--ink,#1A2440);border-radius:12px;padding:16px 18px;margin:16px 0 18px;background:#fff}" +
  ".pilot-start h2{font-family:var(--serif);font-size:1.15rem;margin:0 0 4px}" +
  ".pilot-start .sub{font-size:.85rem;color:var(--muted,#667);margin:0 0 10px}" +
  ".pilot-start .go{display:inline-flex;align-items:center;gap:8px;background:#2B4C9B;color:#fff;text-decoration:none;" +
  "font-weight:700;padding:11px 16px;border-radius:8px;margin:4px 0 6px}" +
  ".pilot-start ul{list-style:none;margin:6px 0 0;padding:0}" +
  ".pilot-start li{border-top:1px solid var(--line,#e5e2d8);padding:9px 0}" +
  ".pilot-start li a{color:var(--ink,#1A2440);font-weight:600;text-decoration:none}" +
  ".pilot-start li span{display:block;font-size:.82rem;color:var(--muted,#667)}" +
  ".pilot-start .lab{font-family:var(--mono);font-size:.7rem;letter-spacing:.08em;text-transform:uppercase;color:#B8202E;margin:12px 0 0}" +
  "html[data-theme=dark] .pilot-start{background:transparent}" +
  /* progress panel */
  ".kpi.pilot-hide{display:none!important}" +
  ".stats .mini{display:none}" +
  ".pilot-empty{font-size:.9rem;color:var(--ink-soft,#444);margin:12px 0}";
document.head.appendChild(css);

/* ---------------------------------------------------------- lookups */
var LIVE = [], BYID = {}, BYFILE = {};
DATA.forEach(function (T) { T.units.forEach(function (u) { u.items.forEach(function (it) {
  if (it.retired) return; LIVE.push(it); BYID[it.id] = it;
  BYFILE[decodeURIComponent(it.file)] = it;
}); }); });
/* the game of each section, after everything else, as on the page itself */
DATA.forEach(function (T) { (T.games || []).forEach(function (it) {
  if (it.retired) return; LIVE.push(it); BYID[it.id] = it; BYFILE[decodeURIComponent(it.file)] = it;
}); });
function urlOf(it) { return it.file; }
function store() { try { return JSON.parse(localStorage.getItem(CFG.ls) || "{}") || {}; } catch (e) { return {}; } }
function scores() { try { return JSON.parse(localStorage.getItem("bba-scores") || "{}") || {}; } catch (e) { return {}; } }

/* the activity touched most recently, from either record */
function lastActivity() {
  var best = null, t = 0, a = (store().a || {}), s = scores(), k, r, it;
  for (k in a) { r = a[k] || {}; it = BYID[k];
    var when = Math.max(r.opened || 0, r.at || 0, r.doneAt || 0);
    if (it && when > t) { t = when; best = it; } }
  for (k in s) { it = BYFILE[k]; if (it && (s[k].t || 0) > t) { t = s[k].t; best = it; } }
  return best;
}

/* ---------------------------------------------------- 1. how-to closed */
var how = document.getElementById("bba-howto"); if (how) how.open = false;

/* ---------------------------------------------------- 2. start card */
function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function startCard() {
  var old = document.querySelector(".pilot-start"); if (old) old.remove();
  var week = document.getElementById("week");
  var card = el("section", "pilot-start");
  var last = lastActivity();
  if (week && !week.hidden) return;              /* a teacher's task comes first: it is shown instead */
  if (last) {
    card.appendChild(el("h2", null, L.cont + " · Continue"));
    card.appendChild(el("p", "sub", last.title));
    var g = el("a", "go", L.open + " →"); g.href = urlOf(last); g.target = "_blank"; g.rel = "noopener"; card.appendChild(g);
  } else {
    card.appendChild(el("h2", null, L.start + " · Start here"));
    card.appendChild(el("p", "sub", "Three good first activities. Each one marks itself as you go."));
    var ul = el("ul");
    (CFG.startHere || []).forEach(function (id) { var it = BYID[id]; if (!it) return;
      var li = el("li"), a = el("a", null, it.title); a.href = urlOf(it); a.target = "_blank"; a.rel = "noopener";
      li.appendChild(a); li.appendChild(el("span", null, it.desc)); ul.appendChild(li); });
    card.appendChild(ul);
  }
  var shown = {}; (CFG.startHere || []).forEach(function (id) { shown[id] = 1; }); if (last) shown[last.id] = 1;
  var fresh = LIVE.filter(function (it) { return /NEW|NOUVEAU|NUEVO/.test(it.badge || "") && !shown[it.id]; }).slice(-4).reverse();
  if (fresh.length) {
    card.appendChild(el("p", "lab", L.news + " · New"));
    var ul2 = el("ul");
    fresh.forEach(function (it) { var li = el("li"), a = el("a", null, it.title); a.href = urlOf(it); a.target = "_blank"; a.rel = "noopener";
      li.appendChild(a); ul2.appendChild(li); });
    card.appendChild(ul2);
  }
  var anchor = document.querySelector(".finder");
  anchor.parentNode.insertBefore(card, anchor);
}

/* ---------------------------------------------------- 3. folded themes */
function fold() {
  var open = (location.hash || "").slice(1);
  Array.prototype.forEach.call(document.querySelectorAll("section.theme"), function (s) {
    if (s.__pilot) return; s.__pilot = true;
    var n = s.querySelectorAll(".tile").length;
    var head = s.querySelector(".theme-head");
    var f = el("span", "fold"); head.appendChild(f);
    function paint() { f.textContent = (s.classList.contains("closed") ? "▸ " : "▾ ") + n + " activities"; }
    if (s.id !== open) s.classList.add("closed");
    paint();
    head.addEventListener("click", function () { s.classList.toggle("closed"); paint(); });
    s.__paint = paint;
  });
}
function openTheme(id) {
  var s = document.getElementById(id);
  if (s && s.classList.contains("theme") && s.classList.contains("closed")) { s.classList.remove("closed"); s.__paint && s.__paint(); }
}
window.addEventListener("hashchange", function () { openTheme(location.hash.slice(1)); });
document.addEventListener("click", function (e) {
  var a = e.target.closest && e.target.closest("#jump a[href^='#']"); if (a) openTheme(a.getAttribute("href").slice(1));
}, true);
var q = document.getElementById("q");
function searching() { document.body.classList.toggle("searching", !!(q && q.value.trim()) || !!document.querySelector(".chips .on:not(:first-child)")); }
if (q) q.addEventListener("input", searching);
document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("#chips")) setTimeout(searching, 0); });

/* ---------------------------------------------------- 4. counts go up */
function upCounts() {
  var h = document.getElementById("hdrTxt");
  if (h) { var m = /^(\d+)\s*\/\s*\d+$/.exec(h.textContent.trim());
    if (m) h.textContent = +m[1] ? m[1] + " " + (+m[1] === 1 ? L.one : L.done) : ""; }
  Array.prototype.forEach.call(document.querySelectorAll(".theme-prog .n"), function (n) {
    var m = /^(\d+)\s*\/\s*\d+$/.exec(n.textContent.trim()); if (!m) return;
    n.textContent = +m[1] ? m[1] + " " + (+m[1] === 1 ? L.one : L.done) : "";
    n.parentNode.classList.toggle("zero", !+m[1]);
  });
  Array.prototype.forEach.call(document.querySelectorAll("#tblProg td.num"), function (td) {
    var m = /^(\d+)\s*\/\s*\d+$/.exec(td.textContent.trim()); if (m) td.textContent = +m[1] ? m[1] : "–";
  });
  var any = false;
  [["kOpen"], ["kDone"], ["kScored"], ["kAvg"], ["kPct", true], ["kHard", true]].forEach(function (p) {
    var n = document.getElementById(p[0]); if (!n) return; var k = n.parentNode;
    var zero = p[1] || /^(0|0 %|—)$/.test(n.textContent.trim());
    k.classList.toggle("pilot-hide", zero); if (!zero) any = true;
  });
  var row = document.querySelector(".kpi-row"), note = document.getElementById("pilotEmpty");
  if (row && !note) { note = el("p", "pilot-empty", "Your activities and scores appear here as you finish them."); note.id = "pilotEmpty"; row.parentNode.insertBefore(note, row); }
  if (note) note.style.display = any ? "none" : "";
}
var busy = false;
function all() { if (busy) return; busy = true; try { upCounts(); } finally { busy = false; } }

function go() {
  var bl = document.querySelector("#suivi .theme-blurb");
  if (bl) bl.textContent = "Your score in each activity is recorded here automatically when you finish it: you do not have to do anything. Everything is stored on this device only; the code below is what lets your teacher see how far you have got.";
  fold(); startCard(); all(); searching();
  var mo = new MutationObserver(function () { all(); });
  ["hdrTxt", "tblProg", "sections"].forEach(function (id) { var n = document.getElementById(id);
    if (n) mo.observe(n, {childList: true, characterData: true, subtree: true}); });
  var wk = document.getElementById("week"); if (wk) new MutationObserver(startCard).observe(wk, {attributes: true, attributeFilter: ["hidden"]});
  window.addEventListener("pageshow", startCard);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) startCard(); });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
