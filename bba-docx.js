/* =====================================================================
   BBA DOCX — a Word file made in the browser, offline, no library.
   Used by the activity kits and the vocabulary trainers for the
   student "revision sheet" downloads.

     var d = BBADocx.create();
     d.h1("Title"); d.h2("Section"); d.h3("Sub-section");
     d.p("plain text");  d.p([{t:"bold", b:1}, " then ", {t:"red", color:"A5281B"}]);
     d.p("small grey note", {size:9, color:"6E6E6E"});
     d.bullet(["a ", {t:"bold", b:1}]);
     d.table([["French","English"],["la tierra","land"]], {head:true, widths:[50,50]});
     d.save("file name.docx");

   A4, narrow margins, Calibri 11. A run may carry b, i, u, color (hex),
   size (pt), highlight ("yellow"…). Text keeps line breaks (\n).
   ===================================================================== */
(function(){
"use strict";
if (window.BBADocx) return;
var enc = new TextEncoder();
function x(s){ return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,""); }
function run(r){
  if (typeof r === "string" || typeof r === "number") r = {t:String(r)};
  var pr = "";
  if (r.b) pr += "<w:b/>"; if (r.i) pr += "<w:i/>"; if (r.u) pr += '<w:u w:val="single"/>';
  if (r.color) pr += '<w:color w:val="'+r.color+'"/>';
  if (r.size) pr += '<w:sz w:val="'+Math.round(r.size*2)+'"/><w:szCs w:val="'+Math.round(r.size*2)+'"/>';
  if (r.highlight) pr += '<w:highlight w:val="'+r.highlight+'"/>';
  var parts = String(r.t==null?"":r.t).split("\n"), out = "";
  for (var i=0;i<parts.length;i++){
    if (i) out += "<w:r>"+(pr?"<w:rPr>"+pr+"</w:rPr>":"")+"<w:br/></w:r>";
    if (parts[i] !== "") out += "<w:r>"+(pr?"<w:rPr>"+pr+"</w:rPr>":"")+'<w:t xml:space="preserve">'+x(parts[i])+"</w:t></w:r>";
  }
  return out;
}
function runs(c, o){
  o = o || {};
  var a = Array.isArray(c) ? c : [c];
  return a.map(function(r){
    if (o.size || o.color || o.b || o.i){
      if (typeof r === "string" || typeof r === "number") r = {t:String(r)};
      r = Object.assign({}, {size:o.size, color:o.color, b:o.b, i:o.i}, r);
    }
    return run(r);
  }).join("");
}
function para(c, o){
  o = o || {};
  var pp = "";
  if (o.style) pp += '<w:pStyle w:val="'+o.style+'"/>';
  if (o.keepNext) pp += "<w:keepNext/>";
  if (o.indent) pp += '<w:ind w:left="'+o.indent+'" w:hanging="'+(o.hanging||0)+'"/>';
  pp += '<w:spacing w:before="'+(o.before||0)+'" w:after="'+(o.after==null?80:o.after)+'"/>';
  if (o.shade) pp += '<w:shd w:val="clear" w:color="auto" w:fill="'+o.shade+'"/>';
  return "<w:p><w:pPr>"+pp+"</w:pPr>"+runs(c, o)+"</w:p>";
}
function table(rows, o){
  o = o || {};
  var total = o.total || 10466, n = rows.length ? rows[0].length : 1;
  var w = (o.widths || rows[0].map(function(){ return 100/n; })).map(function(p){ return Math.round(total*p/100); });
  var b = '<w:tblBorders>'+["top","left","bottom","right","insideH","insideV"].map(function(s){
    return '<w:'+s+' w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/>'; }).join("")+'</w:tblBorders>';
  var out = '<w:tbl><w:tblPr><w:tblW w:w="'+total+'" w:type="dxa"/>'+b+
    '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="60" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="60" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>'+
    w.map(function(v){ return '<w:gridCol w:w="'+v+'"/>'; }).join("")+'</w:tblGrid>';
  rows.forEach(function(r, ri){
    var head = o.head && ri === 0;
    out += "<w:tr>"+(head?'<w:trPr><w:tblHeader/></w:trPr>':'<w:trPr><w:cantSplit/></w:trPr>');
    r.forEach(function(c, ci){
      out += '<w:tc><w:tcPr><w:tcW w:w="'+w[ci]+'" w:type="dxa"/>'+(head?'<w:shd w:val="clear" w:color="auto" w:fill="E8EEF5"/>':'')+'</w:tcPr>'+
        para(c, {after:0, b: head ? 1 : 0, size: o.size})+'</w:tc>';
    });
    out += "</w:tr>";
  });
  return out + "</w:tbl>" + para("", {after:0, size:2});
}
/* ---- zip (stored, no compression) ---- */
var CRC = (function(){ var t=[]; for(var n=0;n<256;n++){ var c=n; for(var k=0;k<8;k++) c = c&1 ? 0xEDB88320^(c>>>1) : c>>>1; t[n]=c>>>0; } return t; })();
function crc32(u){ var c = 0xFFFFFFFF; for (var i=0;i<u.length;i++) c = CRC[(c^u[i])&255]^(c>>>8); return (c^0xFFFFFFFF)>>>0; }
function zip(files){
  var chunks = [], cen = [], off = 0;
  function u16(v){ return [v&255, (v>>>8)&255]; }
  function u32(v){ return [v&255, (v>>>8)&255, (v>>>16)&255, (v>>>24)&255]; }
  files.forEach(function(f){
    var name = enc.encode(f.name), data = enc.encode(f.data), crc = crc32(data);
    var loc = [].concat([0x50,0x4b,0x03,0x04], u16(20), u16(0x0800), u16(0), u16(0), u16(0x21),
      u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0));
    chunks.push(new Uint8Array(loc), name, data);
    cen.push([[].concat([0x50,0x4b,0x01,0x02], u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21),
      u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off)), name]);
    off += loc.length + name.length + data.length;
  });
  var cstart = off, clen = 0;
  cen.forEach(function(c){ var h = new Uint8Array(c[0]); chunks.push(h, c[1]); clen += h.length + c[1].length; });
  chunks.push(new Uint8Array([].concat([0x50,0x4b,0x05,0x06], u16(0), u16(0), u16(files.length), u16(files.length), u32(clen), u32(cstart), u16(0))));
  return new Blob(chunks, {type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"});
}
var STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'+
 '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri" w:eastAsia="Calibri"/><w:sz w:val="@SZ@"/><w:szCs w:val="@SZ@"/><w:lang w:val="en-GB"/></w:rPr></w:rPrDefault>'+
 '<w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="@LN@" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>'+
 '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>'+
 '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="120" w:after="80"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:color w:val="14283F"/><w:sz w:val="34"/></w:rPr></w:style>'+
 '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:color w:val="1F4E79"/><w:sz w:val="28"/></w:rPr></w:style>'+
 '<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="160" w:after="40"/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:b/><w:color w:val="1F4E79"/><w:sz w:val="23"/></w:rPr></w:style>'+
 '</w:styles>';
function create(opt){
  opt = opt || {};
  var body = [], BASE = Math.round((opt.size||11)*2);
  var d = {
    h1: function(t){ body.push(para(t, {style:"Heading1"})); return d; },
    h2: function(t){ body.push(para(t, {style:"Heading2"})); return d; },
    h3: function(t){ body.push(para(t, {style:"Heading3"})); return d; },
    p:  function(c, o){ body.push(para(c, o)); return d; },
    bullet: function(c, o){ o = Object.assign({indent:360, hanging:240}, o||{});
      body.push(para([{t:"•  "}].concat(Array.isArray(c)?c:[c]), o)); return d; },
    table: function(rows, o){ if (rows && rows.length) body.push(table(rows, o)); return d; },
    blob: function(){
      var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+
        body.join("")+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="'+(opt.margin||720)+'" w:right="'+(opt.margin||720)+'" w:bottom="'+(opt.margin||720)+'" w:left="'+(opt.margin||720)+'" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr></w:body></w:document>';
      return zip([
        {name:"[Content_Types].xml", data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'},
        {name:"_rels/.rels", data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'},
        {name:"word/_rels/document.xml.rels", data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'},
        {name:"word/styles.xml", data:STYLES.replace(/@SZ@/g, String(BASE)).replace(/@LN@/g, String(opt.line||259))},
        {name:"word/document.xml", data:doc}
      ]);
    },
    save: function(name){
      var b = d.blob(), a = document.createElement("a");
      a.href = URL.createObjectURL(b); a.download = String(name||"revision.docx").replace(/[\\\/:*?"<>|]+/g,"-");
      document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      return b;
    }
  };
  return d;
}
window.BBADocx = {create:create};
})();
