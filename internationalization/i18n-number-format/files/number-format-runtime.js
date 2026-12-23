// Number format of a language page and the reading of what a person types in its number fields (French and Italian first).
// A language build sets SCOPE_NUM_FORMAT (scripts-v2/build.mjs, from the termbase's resources.numberFormat). On the English page it stays
// { mode: 'en' }: nothing below installs anything, and every helper returns its input unchanged, so the English page is unchanged.
//   mode 'point-space'  decimal point, groups of three digits separated by a narrow no-break space (U+202F): 0.95, 1 775 (ISO 80000-1,
//                       BIPM SI Brochure, 9th edition, 5.4.4). Numbers that code formats with toLocaleString(SCOPE_NUM_LOCALE) get the space; the
//                       builder converts the grouped numbers of the translated texts.
//   mode 'native'       the language's own format, as Intl.NumberFormat(locale) prints it (CLDR): fr-FR 0,95 and 1 775; it-IT 0,95, 1775
//                       and 10.000. The page's code keeps working in the English format; a text layer shows every number of the page's
//                       text nodes in the native format and gives the code back the text it wrote (getters), so no reader changes.
//   input 'parser'      (default with a mode) the number fields read what a person types: either decimal separator, groups of three
//                       separated by spaces (or by the other separator), an entry that two conventions read differently (1,775 or 1.775:
//                       one thousand seven hundred seventy-five, or one point seven seven five) is not guessed: the field's own range or
//                       its whole-number rule decides, else the field is flagged. The values the code, the Download, the share link and
//                       SCOPE_API read stay canonical (decimal point, no grouping). 'browser': the fields stay as the browser makes them.
// Pure parts (format, parse, ambiguity) run in the kernel's worker too; the DOM parts install only where HTMLInputElement exists.
var SCOPE_NUM_FORMAT = { mode: 'en' };
var _SCOPE_NF = (function () {
  var C = (typeof SCOPE_NUM_FORMAT === 'object' && SCOPE_NUM_FORMAT) ? SCOPE_NUM_FORMAT : {};
  var mode = (C.mode === 'point-space' || C.mode === 'native') ? C.mode : 'en';
  var NNBSP = '\u202F';
  var o = { mode: mode, locale: String(C.locale || 'en-US'), dec: '.', grp: ',', minGrp: 1, nnbsp: NNBSP, input: 'none', fmt: null,
    worker: (typeof WorkerGlobalScope !== 'undefined' && typeof self !== 'undefined' && self instanceof WorkerGlobalScope) };
  if (mode === 'point-space') { o.grp = NNBSP; }
  if (mode === 'native') {
    try {
      var f = new Intl.NumberFormat(o.locale), parts = f.formatToParts(12345.6);
      for (var i = 0; i < parts.length; i++) { if (parts[i].type === 'decimal') o.dec = parts[i].value; if (parts[i].type === 'group') o.grp = parts[i].value; }
      o.minGrp = (f.format(1000).length === 4) ? 2 : 1;
      o.fmt = f;
    } catch (_e) { mode = o.mode = 'en'; }
  }
  if (mode !== 'en') o.input = (C.input === 'browser') ? 'browser' : 'parser';
  return o;
})();
// --- formatting -------------------------------------------------------------------------------------------------------------------
// en-US text of one number -> the page's format (point-space: the grouping commas become U+202F; native: Intl of the page's locale,
// regrouped only where the English was grouped, so a number the English page prints without grouping stays without it)
function _scopeNumOut(s) {
  s = String(s);
  if (_SCOPE_NF.mode === 'point-space') return s.replace(/(\d),(?=\d{3}(?!\d))/g, '$1' + _SCOPE_NF.nnbsp);
  if (_SCOPE_NF.mode === 'native') return _scopeNumLocalizeText(s, true);
  return s;
}
// native: one en-format token (sign, integer digits with or without grouping commas, optional fraction) -> the native format
function _scopeNumNativeToken(sign, intPart, frac) {
  var nf = _SCOPE_NF, grouped = intPart.indexOf(',') >= 0, digits = intPart.replace(/,/g, ''), out = digits;
  if (grouped && nf.fmt && digits.length <= 15) out = nf.fmt.format(Number(digits));
  return sign + out + (frac ? nf.dec + frac : '');
}
// native: every en-format number of a display text (1,775 / 0.95 / 1,775.5 / -0.95) -> the native format. Left as they are: integers
// without grouping; a number that is part of a word, a code, a version (93.39 after v, version, release, S.C.O.P.E.), a dotted section
// (§ 5.3.4, 6.3 after Section or §), a path or a DOI (10.1056/...), a date (2026.12.18) or a list written without spaces (1,2,3).
var _SCOPE_NUM_TOKEN = /(^|[^\w.,\/\\@#&§\u2011-])([-\u2212]?)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?(?!(?![eE][-+]?\d)[\w\/@]|[.,]\d|\.[A-Za-z])/g;
var _SCOPE_NUM_SKIP_R = /\bR\s*$/;   // the R language ("R 4.4"), upper case only: "Δr 0.05" is a number
var _SCOPE_NUM_SKIP_BEFORE = /(?:\bv|\bversion|\bversi[oó]n|\bversione|\brelease|\bS\.C\.O\.P\.E\.|\bSCOPE|\bsection|\bsecci[oó]n|\bsezione|\bchapitre|\bcapitolo|\bTable|\bTableau|\bTabella|\bFig(?:ure|\.)?|\bFigura|\beq\.?|\b[ÉEé]q\.?|\bequation|\b[ée]quation|\bequazione|\bISO|\bIEC|\bCLSI|\bPython|\bStata|\bSAS|\bpackage|\bpaquet|\bpacchetto|§)\s*$/i;
function _scopeNumLocalizeText(s, one) {
  if (_SCOPE_NF.mode !== 'native' || typeof s !== 'string' || !/\d[.,]\d/.test(s)) return s;
  return s.replace(_SCOPE_NUM_TOKEN, function (m, pre, sign, intPart, frac, off, all) {
    if (!frac && intPart.indexOf(',') < 0) return m;                       // a plain integer: nothing to change
    if (!one) { var before = all.slice(Math.max(0, off - 24), off) + pre; if (_SCOPE_NUM_SKIP_BEFORE.test(before) || _SCOPE_NUM_SKIP_R.test(before)) return m; }
    return pre + _scopeNumNativeToken(sign, intPart, frac);
  }).replace(/(\d)-(\d+)\.(\d+)(?!(?![eE][-+]?\d)[\w\/@]|[.,]\d|\.[A-Za-z])/g, function (m, a, i, f) { return a + '-' + i + _SCOPE_NF.dec + f; });   // a range with a hyphen, 0,05-0.50
}
// page text -> en-US text: what a reader of the page's printed numbers needs. point-space: the narrow or no-break space between groups
// becomes a comma. native: the identity, because the text layer already gives the page's code the English text it wrote (a native text
// read back as English would turn 1,674 into 1.674). The identity on the English page.
function _scopeNumCanon(s) {
  s = String(s == null ? '' : s);
  if (_SCOPE_NF.mode === 'point-space') return s.replace(/(\d)[\u202F\u00A0](?=\d{3}(?!\d))/g, '$1,');
  return s;
}
// Number.prototype.toLocaleString for the page's own locale constant (point-space only; native leaves the code's text in English and
// converts it in the page's text nodes). Any other call, a Date, a BigInt and every call on the English page are untouched.
(function () {
  if (_SCOPE_NF.mode !== 'point-space' || typeof Number === 'undefined' || Number.prototype._scopeNumWrapped) return;
  var orig = Number.prototype.toLocaleString;
  var wrapped = function (locales, options) {
    var s = orig.call(this, locales, options);
    return (typeof SCOPE_NUM_LOCALE !== 'undefined' && locales === SCOPE_NUM_LOCALE) ? _scopeNumOut(s) : s;
  };
  try { Object.defineProperty(Number.prototype, 'toLocaleString', { value: wrapped, writable: true, configurable: true, enumerable: false });
        Object.defineProperty(Number.prototype, '_scopeNumWrapped', { value: true }); } catch (_e) {}
})();
// --- reading what a person types ------------------------------------------------------------------------------------------------
// Pure. raw: the field's text; ctx: { integer: a whole-number field, min, max: its supported range (inclusive) }. Returns { status:
// 'empty' | 'ok' | 'ambiguous' | 'invalid', value: the canonical text (decimal point, no grouping) when ok, readings: [whole, decimal]
// when ambiguous }. Accepted: an optional sign (+, -, U+2212), digits, one decimal separator (point or comma), groups of three separated
// by spaces (U+0020, U+00A0, U+202F, U+2009, U+2007) or by the separator that is not the decimal one, and an exponent (1e-4).
function _scopeNumParse(raw, ctx) {
  ctx = ctx || {};
  var s = String(raw == null ? '' : raw).replace(/^[\s\u00A0\u202F\u2009\u2007]+|[\s\u00A0\u202F\u2009\u2007]+$/g, '').replace(/\u2212/g, '-');
  if (s === '') return { status: 'empty', value: '' };
  var m = /^([+-]?)([\d., \u00A0\u202F\u2009\u2007]*)((?:[eE][+-]?\d+)?)$/.exec(s);
  if (!m || !/\d/.test(m[2])) return { status: 'invalid', value: '' };
  var sign = m[1] === '-' ? '-' : '', man = m[2], exp = m[3];
  if (/^[\s\u00A0\u202F\u2009\u2007]|[\s\u00A0\u202F\u2009\u2007]$|[\s\u00A0\u202F\u2009\u2007]{2}|[\s\u00A0\u202F\u2009\u2007][.,]|[.,][\s\u00A0\u202F\u2009\u2007]/.test(man)) return { status: 'invalid', value: '' };
  var SP = /[ \u00A0\u202F\u2009\u2007]/;
  var nP = (man.match(/\./g) || []).length, nC = (man.match(/,/g) || []).length;
  var decCh = null, grpCh = null, amb = false;
  if (nP && nC) { decCh = man.lastIndexOf('.') > man.lastIndexOf(',') ? '.' : ','; grpCh = decCh === '.' ? ',' : '.'; if ((decCh === '.' ? nP : nC) !== 1) return { status: 'invalid', value: '' }; }
  else if (nP + nC >= 2) { grpCh = nP ? '.' : ','; }
  else if (nP + nC === 1) {
    var x = nP ? '.' : ',', at = man.indexOf(x), I = man.slice(0, at), F = man.slice(at + 1);
    if (SP.test(I) || SP.test(F) || exp || F.length !== 3 || !/^[1-9]\d{0,2}$/.test(I)) decCh = x;
    else { decCh = x; amb = true; }
  }
  var intS = man, fracS = '';
  if (decCh) { var k = man.lastIndexOf(decCh); intS = man.slice(0, k); fracS = man.slice(k + 1); if (fracS === '' ) return { status: 'invalid', value: '' }; }
  // the integer part: digits, or groups (the first of one to three digits, the others of three) separated by one kind of separator
  var gs = intS.split(grpCh ? new RegExp('[' + (grpCh === '.' ? '\\.' : ',') + '\\u0020\\u00A0\\u202F\\u2009\\u2007]') : /[ \u00A0\u202F\u2009\u2007]/);
  if (grpCh && /[ \u00A0\u202F\u2009\u2007]/.test(intS)) return { status: 'invalid', value: '' };   // two kinds of grouping
  if (gs.length > 1) { if (!/^\d{1,3}$/.test(gs[0])) return { status: 'invalid', value: '' }; for (var j = 1; j < gs.length; j++) if (!/^\d{3}$/.test(gs[j])) return { status: 'invalid', value: '' }; }
  else if (!/^\d*$/.test(gs[0])) return { status: 'invalid', value: '' };
  var intD = gs.join('');
  // the fraction: digits, or groups of three from the separator (SI), the last of one to three
  var fs = fracS ? fracS.split(/[ \u00A0\u202F\u2009\u2007]/) : [];
  if (fs.length > 1) { for (var q = 0; q < fs.length - 1; q++) if (!/^\d{3}$/.test(fs[q])) return { status: 'invalid', value: '' }; if (!/^\d{1,3}$/.test(fs[fs.length - 1])) return { status: 'invalid', value: '' }; }
  else if (fs.length === 1 && !/^\d+$/.test(fs[0])) return { status: 'invalid', value: '' };
  var fracD = fs.join('');
  if (intD === '' && fracD === '') return { status: 'invalid', value: '' };
  var canonical = sign + intD + (fracD ? '.' + fracD : '') + exp;
  if (amb) {
    var whole = sign + intD + fracD, dec = canonical;
    var inR = function (t) { var v = Number(t); return isFinite(v) && !(isFinite(ctx.min) && v < ctx.min) && !(isFinite(ctx.max) && v > ctx.max); };
    if (ctx.integer) return { status: 'ok', value: whole };
    var a = inR(whole), b = inR(dec);
    if (a && !b) return { status: 'ok', value: whole };
    if (b && !a) return { status: 'ok', value: dec };
    return { status: 'ambiguous', value: '', readings: [whole, dec] };
  }
  return { status: 'ok', value: canonical };
}
// the page's display of a canonical value in a number field (native: the native decimal separator; no grouping, as number fields show it)
function _scopeNumShow(v) {
  var s = String(v == null ? '' : v);
  return (_SCOPE_NF.mode === 'native' && _SCOPE_NF.dec !== '.') ? s.replace(/^([+-]?\d*)\.(\d)/, '$1' + _SCOPE_NF.dec + '$2') : s;
}
// a canonical number for a person, in the page's format with its grouping ("1775" -> "1 775", "1.775" -> "1,775")
function _scopeNumHuman(t) {
  var m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(String(t)); if (!m) return String(t);
  var en = m[1] + Number(m[2]).toLocaleString('en-US') + (m[3] ? '.' + m[3] : '');
  return (_SCOPE_NF.mode === 'native') ? _scopeNumNativeToken(m[1], Number(m[2]).toLocaleString('en-US'), m[3] || '') : ((_SCOPE_NF.mode === 'point-space') ? _scopeNumOut(en) : en);
}
// the field-entry check's message parts for an entry the parser could not decide (null on the English page and for any other entry):
// [the whole-number reading, the decimal reading, the whole number to type, the decimal to type], each in the page's format
function _scopeNumAmbiguous(id, text, min, max) {
  if (_SCOPE_NF.mode === 'en' || _SCOPE_NF.input !== 'parser') return null;
  var dom = (typeof SCOPE_FIELD_DOMAINS !== 'undefined' && SCOPE_FIELD_DOMAINS[id]) || null;
  var r = _scopeNumParse(text, { integer: !!(dom && dom.kind === 'count'), min: min, max: max });
  if (r.status !== 'ambiguous') return null;
  var w = r.readings[0], d = r.readings[1];
  return [_scopeNumHuman(w), _scopeNumHuman(d), w, _scopeNumShow(d + '0')];
}
// the message of the field check for such an entry (one text, translated by the language builds)
function _scopeNumAmbiguityMessage(label, text, amb) {
  return label + ': "' + text + '" can be read as ' + amb[0] + ' or as ' + amb[1] + '; type ' + amb[2] + ' or ' + amb[3] + '.';
}
// the text a field check reads: a converted field's own text when the page cannot read it (the check then names the problem), else
// the field's value (the identity on the English page and for every other field)
function _scopeNumEntry(el) {
  if (!el) return '';
  var v = el.value;
  return (el._scopeNum && el._scopeNumState !== 'ok' && el._scopeNumState !== 'empty' && typeof el._scopeNumRawLast === 'string') ? el._scopeNumRawLast : v;
}
// --- the number fields (main thread; only with input 'parser') ----------------------------------------------------------------------
// A number field becomes a text field with inputmode decimal (numeric for whole-number fields) and data-scope-num, so the page can read
// the person's own text; its value, type, valueAsNumber, stepUp and stepDown keep a number field's behaviour for the page's code.
// Fields present at load are converted at once, fields the page adds later before they take focus or input, and after every render.
var _scopeNumField = (function () {
  var api = { upgrade: function () {}, upgradeAll: function () {}, raw: function (el) { return el ? el.value : ''; } };
  if (_SCOPE_NF.input !== 'parser' || _SCOPE_NF.worker || typeof HTMLInputElement === 'undefined' || typeof document === 'undefined' || !document.addEventListener) return api;
  var VD = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  var TD = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'type');
  if (!VD || !VD.get || !VD.set || !TD) return api;
  function ctxOf(el) {
    var id = el.id, dom = (id && typeof SCOPE_FIELD_DOMAINS !== 'undefined') ? SCOPE_FIELD_DOMAINS[id] : null;
    var mn = parseFloat(el.getAttribute('data-min')), mx = parseFloat(el.getAttribute('data-max'));
    if (!isFinite(mn)) mn = parseFloat(el.getAttribute('min')); if (!isFinite(mx)) mx = parseFloat(el.getAttribute('max'));
    return { integer: !!((dom && dom.kind === 'count') || el.getAttribute('inputmode') === 'numeric'), min: mn, max: mx };
  }
  function setShown(el, canonical) { var t = _scopeNumShow(canonical); el._scopeNumShown = t; el._scopeNumValue = canonical; VD.set.call(el, t); }
  function read(el) {
    var raw = VD.get.call(el);
    if (raw === el._scopeNumShown) { el._scopeNumState = (raw === '') ? 'empty' : 'ok'; return el._scopeNumValue; }   // what the page wrote
    var r = _scopeNumParse(raw, ctxOf(el));
    el._scopeNumState = r.status; el._scopeNumRawLast = raw;
    // a text the page cannot read gives '' (as a browser's number field does), so no code reads a part of it; the field check reads
    // the text itself (_scopeNumEntry) and names the problem, and the field is marked (see markBad)
    return (r.status === 'ok' || r.status === 'empty') ? r.value : '';
  }
  // a field whose text the page could not read at the end of an entry: outlined, with the reason as its tooltip (fields the page's own
  // check covers also get its message under the field)
  function markBad(el, raw, r) {
    if (r.status === 'ok' || r.status === 'empty') {
      if (el.hasAttribute('data-scope-num-bad')) { el.removeAttribute('data-scope-num-bad'); if (el._scopeNumTip != null) el.setAttribute('data-tip', el._scopeNumTip); else el.removeAttribute('data-tip'); el._scopeNumTip = null; }
      return;
    }
    if (!el.hasAttribute('data-scope-num-bad')) el._scopeNumTip = el.getAttribute('data-tip');
    el.setAttribute('data-scope-num-bad', r.status);
    // the field's label, as the field check names it; a table cell without one (a composition share) by its accessible name
    var grp = (el.closest && el.closest('.input-group')) || el.parentElement, hasLabel = !!(grp && grp.querySelector && grp.querySelector('label'));
    var label = (!hasLabel && el.getAttribute('aria-label')) || ((typeof _v9276_fieldLabel === 'function') ? _v9276_fieldLabel(el) : '');
    var c = ctxOf(el), amb = (r.status === 'ambiguous') ? _scopeNumAmbiguous(el.id, raw, c.min, c.max) : null;
    var amb2 = amb || ((r.status === 'ambiguous') ? [_scopeNumHuman(r.readings[0]), _scopeNumHuman(r.readings[1]), r.readings[0], _scopeNumShow(r.readings[1] + '0')] : null);
    el.setAttribute('data-tip', amb2 ? _scopeNumAmbiguityMessage(label, raw.trim(), amb2) : (label + ': "' + raw.trim() + '" is not a number.'));
  }
  function upgrade(el) {
    if (!el || el._scopeNum || el.tagName !== 'INPUT' || TD.get.call(el) !== 'number') return;
    var v = VD.get.call(el);
    el._scopeNum = true;
    el.setAttribute('data-scope-num', '');
    if (!el.hasAttribute('inputmode')) el.setAttribute('inputmode', 'decimal');
    if (!el.hasAttribute('autocomplete')) el.setAttribute('autocomplete', 'off');
    TD.set.call(el, 'text');
    Object.defineProperty(el, 'value', { configurable: true, enumerable: true, get: function () { return read(this); },
      set: function (x) { var s = String(x == null ? '' : x).trim();   // the page's code writes canonical numbers: trusted as they are
        if (s === '' || /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(s)) setShown(this, s); else { this._scopeNumShown = null; VD.set.call(this, String(x == null ? '' : x)); } } });
    Object.defineProperty(el, 'type', { configurable: true, enumerable: true, get: function () { return 'number'; }, set: function () {} });
    Object.defineProperty(el, 'valueAsNumber', { configurable: true, enumerable: true, get: function () { var t = read(this); return (t === '' || !/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(t)) ? NaN : Number(t); },
      set: function (n) { this.value = (typeof n === 'number' && isFinite(n)) ? String(n) : ''; } });
    var step = function (dir) { return function (n) {
      var px = document.createElement('input'); px.type = 'number';
      ['step', 'min', 'max', 'value'].forEach(function (a) { var x = el.getAttribute(a); if (x != null) px.setAttribute(a, x); });
      VD.set.call(px, read(el)); if (dir > 0) px.stepUp(n == null ? 1 : n); else px.stepDown(n == null ? 1 : n); el.value = VD.get.call(px); }; };
    Object.defineProperty(el, 'stepUp', { configurable: true, value: step(1) });
    Object.defineProperty(el, 'stepDown', { configurable: true, value: step(-1) });
    if (v !== '') setShown(el, v); else { el._scopeNumShown = ''; el._scopeNumValue = ''; }
  }
  function upgradeAll(root) { try { var l = (root || document).querySelectorAll('input[type="number"]'); for (var i = 0; i < l.length; i++) upgrade(l[i]); } catch (_e) {} }
  // before a field the page added later takes a pointer, the focus or a key
  var early = function (e) { var t = e.target; if (t && t.tagName === 'INPUT' && !t._scopeNum && TD.get.call(t) === 'number') upgrade(t); };
  document.addEventListener('pointerdown', early, true);
  document.addEventListener('mousedown', early, true);
  document.addEventListener('focusin', early, true);
  document.addEventListener('keydown', function (e) {
    var t = e.target; early(e);
    if (!t || !t._scopeNum || e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    if (t.readOnly || t.disabled) return;
    e.preventDefault();   // a number field steps on the arrow keys
    if (e.key === 'ArrowUp') t.stepUp(); else t.stepDown();
    t.dispatchEvent(new Event('input', { bubbles: true })); t.dispatchEvent(new Event('change', { bubbles: true }));
  }, true);
  // at the end of an entry the field shows the number as the page read it (1,5 -> 1.5 on a point-space page; 0.95 -> 0,95 in native)
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t._scopeNum) return;
    var raw = VD.get.call(t); if (raw === t._scopeNumShown) { markBad(t, raw, { status: 'ok' }); return; }
    var r = _scopeNumParse(raw, ctxOf(t)); if (r.status === 'ok') setShown(t, r.value); markBad(t, raw, r);
  }, true);
  upgradeAll(document);
  // fields the page renders later: after every render and calculation (the tab-title tick runs then); no MutationObserver
  var hook = function () { var f = window._v9338_titleSoon; if (typeof f === 'function' && !f._scopeNum) { var g = function () { upgradeAll(document); return f.apply(this, arguments); }; g._scopeNum = true; window._v9338_titleSoon = g; return true; } return false; };
  if (!hook()) { var tries = 0, iv = setInterval(function () { if (hook() || ++tries > 200) clearInterval(iv); }, 50); }
  api.upgrade = upgrade; api.upgradeAll = upgradeAll; api.raw = function (el) { return el && el._scopeNum ? VD.get.call(el) : (el ? el.value : ''); };
  return api;
})();
