// --- native: the text layer (main thread) ------------------------------------------------------------------------------------------
// Every text the page writes into its text nodes (static at load, then through textContent, innerHTML, nodeValue, data, createTextNode,
// append and its siblings, innerText, the tab title and a field's placeholder) is shown with its numbers in the native format, outside
// the references, code views, text areas and [translate="no"]. Reading the text back (the same properties) returns what the code wrote,
// so every comparison and record of the page's code sees the English format, as on the English page; a person, a screen reader, a
// selection copied by the person, innerText (the text as rendered) and the methods' Copy button see the native format.
var _scopeNumText = (function () {
  var api = { on: false };
  if (_SCOPE_NF.mode !== 'native' || _SCOPE_NF.worker || typeof document === 'undefined' || typeof document.createTreeWalker !== 'function'
      || typeof Node !== 'function' || typeof CharacterData !== 'function' || typeof WeakMap !== 'function') return api;
  var D = function (o, n) { for (var p = o; p; p = Object.getPrototypeOf(p)) { var d = Object.getOwnPropertyDescriptor(p, n); if (d) return d; } return null; };
  var NV = D(Node.prototype, 'nodeValue'), TC = D(Node.prototype, 'textContent'), CDD = D(CharacterData.prototype, 'data');
  var IH = D(Element.prototype, 'innerHTML'), IT = (typeof HTMLElement === 'function') ? D(HTMLElement.prototype, 'innerText') : null;
  var TT = D(Document.prototype, 'title'), PH = (typeof HTMLInputElement === 'function') ? D(HTMLInputElement.prototype, 'placeholder') : null;
  if (!NV || !NV.get || !TC || !TC.get || !IH || !IH.get || !CDD) return api;
  var CN = Node.prototype.cloneNode;
  var ORIG = new WeakMap(), SHOWN = new WeakMap(), EXCL = 'script,style,textarea,pre,code,#section-09,.gloss-ref,[translate="no"],[data-scope-num-raw]';
  var MAYBE = /\d/;   // a text that may hold a converted number (it-IT shows 1,775 as 1775: no separator is left to look for)
  function excluded(n) { var el = n && (n.nodeType === 1 ? n : n.parentNode); while (el && el.nodeType !== 1) el = el.parentNode; return !!(el && el.closest && el.closest(EXCL)); }
  function conv(tn) {   // a text node holding what the code wrote -> shown in the native format
    var s = NV.get.call(tn); if (s == null) return;
    if (ORIG.has(tn) && SHOWN.get(tn) === s) return;
    var c = _scopeNumLocalizeText(s);
    if (c !== s && !excluded(tn)) { NV.set.call(tn, c); ORIG.set(tn, s); SHOWN.set(tn, c); } else ORIG.delete(tn);
  }
  function convTree(root) {
    if (!root) return; if (root.nodeType === 3) { conv(root); return; }
    var w = document.createTreeWalker(root, 4 /* SHOW_TEXT */), n;
    while ((n = w.nextNode())) { var v = NV.get.call(n); if (v && /\d[.,]\d/.test(v)) conv(n); }
  }
  function orig(tn) { var s = NV.get.call(tn); return (ORIG.has(tn) && SHOWN.get(tn) === s) ? ORIG.get(tn) : s; }
  function textOf(node) {
    var t = TC.get.call(node); if (t == null || !MAYBE.test(t)) return t;
    if (node.nodeType === 3) return orig(node);
    if (node.nodeType !== 1 && node.nodeType !== 11 && node.nodeType !== 9) return t;
    var w = document.createTreeWalker(node, 4), n, out = '';
    while ((n = w.nextNode())) out += orig(n);
    return out;
  }
  function htmlOf(el) {
    var h = IH.get.call(el); if (!MAYBE.test(h)) return h;
    var a = document.createTreeWalker(el, 4), x, any = false;
    while ((x = a.nextNode())) if (orig(x) !== NV.get.call(x)) { any = true; break; }
    if (!any) return h;   // no converted text below: the markup as it is
    var c = CN.call(el, true), y, b = document.createTreeWalker(c, 4); a = document.createTreeWalker(el, 4);
    while ((x = a.nextNode()) && (y = b.nextNode())) { var o = orig(x); if (o !== NV.get.call(x)) NV.set.call(y, o); }
    return IH.get.call(c);
  }
  var def = function (proto, name, d, get, set) { if (!d) return; try { Object.defineProperty(proto, name, { configurable: true, enumerable: d.enumerable, get: get || d.get, set: set || d.set }); } catch (_e) {} };
  def(Node.prototype, 'textContent', TC, function () { return textOf(this); }, function (v) { TC.set.call(this, v); if (this.nodeType === 3) conv(this); else if (this.firstChild && this.firstChild.nodeType === 3) conv(this.firstChild); });
  def(Node.prototype, 'nodeValue', NV, function () { return this.nodeType === 3 ? orig(this) : NV.get.call(this); }, function (v) { NV.set.call(this, v); if (this.nodeType === 3) conv(this); });
  def(CharacterData.prototype, 'data', CDD, function () { return this.nodeType === 3 ? orig(this) : CDD.get.call(this); }, function (v) { CDD.set.call(this, v); if (this.nodeType === 3) conv(this); });
  def(Element.prototype, 'innerHTML', IH, function () { return htmlOf(this); }, function (v) { IH.set.call(this, v); convTree(this.content || this); });   // a template's text is in its content
  if (IT) def(HTMLElement.prototype, 'innerText', IT, IT.get, function (v) { IT.set.call(this, v); convTree(this); });   // innerText reads the text as rendered: shown
  if (TT) { var tOrig = null, tShown = null;
    def(Document.prototype, 'title', TT, function () { var s = TT.get.call(this); return (tShown !== null && s === tShown) ? tOrig : s; },
      function (v) { var s = String(v), c = _scopeNumLocalizeText(s); TT.set.call(this, c); tOrig = s; tShown = TT.get.call(this); }); }
  if (PH) { var PO = new WeakMap();
    def(HTMLInputElement.prototype, 'placeholder', PH, function () { var s = PH.get.call(this), r = PO.get(this); return (r && r[1] === s) ? r[0] : s; },
      function (v) { var s = String(v), c = _scopeNumLocalizeText(s); PH.set.call(this, c); if (c !== s) PO.set(this, [s, PH.get.call(this)]); else PO.delete(this); }); }
  // a copy of converted text (the Download reads a card's value from a copy without its help icons) keeps what the code wrote
  Node.prototype.cloneNode = function (deep) {
    var c = CN.call(this, deep);
    try {
      if (this.nodeType === 3) { if (ORIG.has(this) && SHOWN.get(this) === NV.get.call(this)) { ORIG.set(c, ORIG.get(this)); SHOWN.set(c, NV.get.call(c)); } }
      else if (deep && (this.nodeType === 1 || this.nodeType === 11) && MAYBE.test(TC.get.call(this) || '')) {
        var a = document.createTreeWalker(this, 4), b = document.createTreeWalker(c, 4), x, y;
        while ((x = a.nextNode()) && (y = b.nextNode())) if (ORIG.has(x) && SHOWN.get(x) === NV.get.call(x)) { ORIG.set(y, ORIG.get(x)); SHOWN.set(y, NV.get.call(y)); }
      }
    } catch (_e) {}
    return c;
  };
  // nodes the page inserts from elsewhere (a template's content: the citation linker; a parsed fragment): converted once in place
  [['appendChild', 0], ['insertBefore', 0], ['replaceChild', 0]].forEach(function (p) {
    var f = Node.prototype[p[0]]; if (typeof f !== 'function') return;
    Node.prototype[p[0]] = function (node) {
      var kids = (node && node.nodeType === 11) ? Array.prototype.slice.call(node.childNodes) : null;
      var r = f.apply(this, arguments);
      try { if (kids) { for (var i = 0; i < kids.length; i++) convTree(kids[i]); } else if (node && (node.nodeType === 1 || node.nodeType === 3)) convTree(node); } catch (_e) {}
      return r;
    };
  });
  var CTN = Document.prototype.createTextNode;
  Document.prototype.createTextNode = function (s) { var n = CTN.call(this, s); conv(n); return n; };
  var wrapStr = function (proto, name) { var f = proto && proto[name]; if (typeof f !== 'function') return;
    proto[name] = function () {
      var a = Array.prototype.slice.call(arguments).map(function (x) { return (typeof x === 'string') ? document.createTextNode(x) : x; });
      var moved = []; a.forEach(function (x) { if (x && x.nodeType === 11) moved.push.apply(moved, Array.prototype.slice.call(x.childNodes)); else if (x && x.nodeType) moved.push(x); });
      var r = f.apply(this, a);
      try { for (var i = 0; i < moved.length; i++) convTree(moved[i]); } catch (_e) {}
      return r;
    }; };
  [['append', Element.prototype], ['prepend', Element.prototype], ['replaceChildren', Element.prototype], ['before', Element.prototype], ['after', Element.prototype],
   ['replaceWith', Element.prototype], ['append', DocumentFragment.prototype], ['prepend', DocumentFragment.prototype], ['before', CharacterData.prototype], ['after', CharacterData.prototype]].forEach(function (p) { wrapStr(p[1], p[0]); });
  convTree(document.body || document.documentElement);
  try { if (TT) document.title = TT.get.call(document); } catch (_e) {}
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { convTree(document.body); });
  api.on = true; api.convTree = convTree; api.textOf = textOf; api.shown = function (n) { return NV.get.call(n); };   // the text as shown (tests)
  api.shownHtml = function (el) { return IH.get.call(el); };   // the markup as shown (the methods' Copy button)
  return api;
})();
