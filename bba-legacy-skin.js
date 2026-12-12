/* =====================================================================
   BBA legacy skin — v1.0 (12 Dec 2026)
   Brings older activity pages (purple/pink gradient template, emoji
   headings, their own accent pad) into the hub's look without rewriting
   them. Loaded by the page with:
       <script src="bba-legacy-skin.js" defer></script>
   Optional, BEFORE it:
       window.BBA_SKIN = { hide: ["#accentKb", "#kbToggle"], dark: false };
     hide  page elements to hide (the page's own accent pad and its button);
           the kit strip's accent keys take over
     dark  true leaves a page's dark card colours alone
   ===================================================================== */
(function () {
  "use strict";
  if (window.__bbaSkin) return; window.__bbaSkin = true;
  var OPT = window.BBA_SKIN || {};
  var C = { paper: "#FBFAF6", card: "#FFFFFF", ink: "#1A2440", soft: "#4A5570",
            bleu: "#2B4C9B", pale: "#EDF1FA", vert: "#2E7D52", line: "#E5E2D8" };

  /* 1. base: beige paper, Calibri, navy ink */
  var css = ""
    + (OPT.dark ? "body{font-family:Calibri,'Segoe UI',Arial,sans-serif!important}"
       : "html,body{background:" + C.paper + "!important;background-image:none!important;color:" + C.ink + ";"
       + "font-family:Calibri,'Segoe UI',Arial,sans-serif!important}")
    + "h1,h2,h3,h4{font-family:Calibri,'Segoe UI',Arial,sans-serif!important;letter-spacing:0!important;text-shadow:none!important}"
    + "button{font-family:inherit}"
    + (OPT.hide && OPT.hide.length ? OPT.hide.join(",") + "{display:none!important}" : "");
  var st = document.createElement("style"); st.id = "bba-skin-css"; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  function rgb(s) { var m = String(s).match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/);
    return m ? { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] } : null; }
  function hsl(c) { var r = c.r / 255, g = c.g / 255, b = c.b / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b),
      l = (mx + mn) / 2, d = mx - mn, h = 0, s = 0;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; }
    return { h: h, s: s, l: l }; }
  function loud(c) { if (!c || c.a < .3) return false; var x = hsl(c);
    return x.s > .35 && x.l > .2 && x.l < .85 && (x.h >= 226 && x.h <= 345); }   /* blue-violets, purples and pinks */
  function dark(c) { return c && c.a > .5 && hsl(c).l < .22; }
  var EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]\s*/gu;

  function skip(el) { return el.closest && el.closest("#bba-kit,#bba-howto,.bba-meter,#bba-resume,#bba-theme-btn,[data-bba-keep]"); }

  function fix(root) {
    var all = (root || document.body).querySelectorAll("*");
    for (var i = 0; i < all.length; i++) {
      var el = all[i]; if (skip(el)) continue;
      if (!el.offsetWidth && !el.offsetHeight && el.tagName !== 'BODY') continue;   /* hidden for now: fixed once shown */
      var cs = getComputedStyle(el), big = el.offsetWidth > 480 && el.offsetHeight > 140;
      var isBtn = /^(BUTTON|A)$/.test(el.tagName) || el.getAttribute("role") === "button";
      var isFill = /prog|fill|bar/i.test(el.id + " " + el.className) && el.offsetHeight < 20;
      /* gradients → one flat colour */
      if (/gradient/.test(cs.backgroundImage)) {
        el.style.setProperty("background-image", "none", "important");
        if (isFill) el.style.setProperty("background-color", C.vert, "important");
        else if (big && !OPT.dark) { el.style.setProperty("background-color", C.card, "important");
          el.style.setProperty("color", C.ink, "important"); el.style.setProperty("border", "1px solid " + C.line, "important"); }
        else { el.style.setProperty("background-color", C.bleu, "important"); el.style.setProperty("color", "#fff", "important"); }
      }
      /* flat purple / pink fills and text → hub blue */
      var bg = rgb(cs.backgroundColor);
      if (loud(bg)) { el.style.setProperty("background-color", isFill ? C.vert : C.bleu, "important");
        el.style.setProperty("color", "#fff", "important"); }
      else if (dark(bg) && !OPT.dark && !isBtn) { el.style.setProperty("background-color", C.card, "important");
        el.style.setProperty("color", C.ink, "important"); }
      var fg = rgb(getComputedStyle(el).color); if (loud(fg) && !loud(bg)) el.style.setProperty("color", C.bleu, "important");
      var bc = rgb(cs.borderTopColor); if (loud(bc)) el.style.setProperty("border-color", C.bleu, "important");
      if (cs.textShadow && cs.textShadow !== "none") el.style.setProperty("text-shadow", "none", "important");
    }
    /* light text left on what is now a light background → navy ink */
    if (!OPT.dark) for (var k = 0; k < all.length; k++) {
      var e2 = all[k]; if (/^(BUTTON|A|SELECT|OPTION)$/.test(e2.tagName) || e2.classList.contains('tab') || skip(e2) || !e2.childNodes.length || (!e2.offsetWidth && !e2.offsetHeight)) continue;
      var c2 = rgb(getComputedStyle(e2).color); if (!c2 || hsl(c2).l < .8) continue;
      var p = e2, under = null;
      while (p && p.nodeType === 1) { var b2 = rgb(getComputedStyle(p).backgroundColor);
        if (b2 && b2.a > .5) { under = b2; break; } p = p.parentElement; }
      if (!under || hsl(under).l > .78) e2.style.setProperty("color", C.ink, "important");
    }
    /* emoji off headings, tabs, buttons and section titles */
    var heads = (root || document.body).querySelectorAll("h1,h2,h3,h4,h5,button,.tab,[class*=title],[class*=header] > *,summary,legend");
    for (var j = 0; j < heads.length; j++) { if (skip(heads[j])) continue;
      var w = document.createTreeWalker(heads[j], NodeFilter.SHOW_TEXT), n;
      while ((n = w.nextNode())) { if (EMOJI.test(n.nodeValue)) { EMOJI.lastIndex = 0; n.nodeValue = n.nodeValue.replace(EMOJI, ""); } EMOJI.lastIndex = 0; }
    }
  }

  var HID = (OPT.hide || []).join(",");
  var t = null, mo = new MutationObserver(function (recs) {
    if (HID && recs.every(function (r) { var n = r.target.nodeType === 1 ? r.target : r.target.parentElement;
      return n && n.closest && n.closest(HID); })) return;          /* a hidden clock ticking is not a reason to repaint */
    clearTimeout(t); t = setTimeout(run, 60); });
  function watch() { mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class", "hidden"] }); }
  function run() { mo.disconnect(); try { fix(); } catch (e) {} mo.takeRecords(); watch(); }   /* our own changes do not re-trigger */
  function start() { run(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
