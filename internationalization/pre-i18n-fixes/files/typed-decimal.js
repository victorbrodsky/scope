/*! scope-fix:typed-decimal (pre-i18n fixes): a decimal comma typed or pasted in a decimal number field reads as the decimal point */
// The browsers read a number field by their own language, not the page's: Chromium and WebKit with an English browser language take a
// typed "0,95" for a grouping comma and read 95 ("1,5" reads 15), Firefox reads nothing, and a phone keypad of a decimal-comma region
// offers only ",". In the decimal fields whose supported range admits the misread value the error passed silently. Here, in a number
// field that accepts fractions and where a grouping comma cannot apply (a fractional step, or a supported range below 1000), a typed or
// pasted comma becomes the decimal point. Whole-number fields (a count, inputmode numeric) are left to the browser, which reads "1,775"
// there as 1775. An entry that two conventions read differently ("1,775" in a field whose range holds both 1775 and 1.775) is never
// guessed: the field check names it with the message of the language pages ("... can be read as 1,775 or as 1.775; type 1775 or
// 1.7750"), and the design waits for a correction (_scopeNumEntry, _scopeNumAmbiguous). The fields stay type="number", with their spin
// buttons, arrow keys and keypads. A field a language page turned into a text field (data-scope-num) is read by that page's own parser
// and is left alone here. Main thread only: nothing installs in the kernel's Worker.
var _scopeTypedDecimal = (function () {
  var api = { on: false, field: function () { return null; }, evaluate: function () {} };
  if (typeof HTMLInputElement === 'undefined' || typeof document === 'undefined' || !document.addEventListener || typeof _scopeNumParse !== 'function'
      || (typeof WorkerGlobalScope !== 'undefined' && typeof self !== 'undefined' && self instanceof WorkerGlobalScope)) return api;
  var AMB = /^([+-]?)([1-9]\d{0,2})\.(\d{3})$/;
  function attr(el, a) { var v = parseFloat(el.getAttribute(a)); return isFinite(v) ? v : NaN; }
  // the field's reading context, as the language pages' parser builds it (data-min/data-max first: the supported range)
  function ctxOf(el) {
    var dom = (el.id && typeof SCOPE_FIELD_DOMAINS !== 'undefined') ? SCOPE_FIELD_DOMAINS[el.id] : null;
    var mn = attr(el, 'data-min'), mx = attr(el, 'data-max');
    if (!isFinite(mn)) mn = attr(el, 'min'); if (!isFinite(mx)) mx = attr(el, 'max');
    var st = String(el.getAttribute('step') || '').trim().toLowerCase(), sv = parseFloat(st);
    return { integer: !!((dom && dom.kind === 'count') || el.getAttribute('inputmode') === 'numeric'), min: mn, max: mx,
      frac: st === 'any' || (isFinite(sv) && sv > 0 && Math.round(sv) !== sv) };
  }
  // a number field whose comma is a decimal comma here, or null
  function field(el) {
    if (!el || el.tagName !== 'INPUT' || el._scopeNum || el.hasAttribute('data-scope-num') || el.readOnly || el.disabled) return null;
    var ty = ''; try { ty = String(el.type || '').toLowerCase(); } catch (_e) { return null; }
    if (ty !== 'number') return null;
    var c = ctxOf(el);
    if (c.integer || !(c.frac || (isFinite(c.max) && c.max < 1000))) return null;
    return c;
  }
  function canInsert() {
    try { return !!(document.queryCommandSupported && document.queryCommandSupported('insertText') && (!document.queryCommandEnabled || document.queryCommandEnabled('insertText'))); }
    catch (_e) { return false; }
  }
  // the text the person typed, at the caret, through the browser's own editing (undo and the input events work as for a key)
  function put(el, text, fromComma) {
    el._scopeTdBusy = true; el._scopeTdComma = !!fromComma;
    try { document.execCommand('insertText', false, text); } catch (_e) { /* nothing inserted: the person types it again */ }
    el._scopeTdBusy = false;
    evaluate(el, false);
  }
  // after each change of the text: is the field's decimal point a typed comma that two conventions read differently? At the end of an
  // entry (commit), a comma that the field's range can only read as a grouping comma gives the whole number, as the language pages do.
  function evaluate(el, commit) {
    var c = field(el); if (!c) { el._scopeTdAmb = null; return; }
    var v = String(el.value), m = el._scopeTdComma ? AMB.exec(v) : null, a = null;
    if (m) {
      var raw = m[1] + m[2] + ',' + m[3], r = _scopeNumParse(raw, { integer: false, min: c.min, max: c.max });
      if (r.status === 'ambiguous') a = { value: v, raw: raw };
      else if (commit && r.status === 'ok' && r.value !== v) {
        el._scopeTdComma = false; el._scopeTdAmb = null; el.value = r.value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
    }
    el._scopeTdAmb = a;
  }
  // a typed or pasted text with a comma, in the field's reading: { text, comma } or null (not a number: the browser reads it as before)
  function convert(d, c) {
    var r = _scopeNumParse(d, { integer: false, min: c.min, max: c.max });
    if (r.status === 'ok') return { text: r.value, comma: false };
    if (r.status === 'ambiguous') return { text: r.readings[1], comma: true };
    return null;
  }
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (e.key === '.') { if (t && t._scopeTdComma) t._scopeTdComma = false; return; }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { if (t && (t._scopeTdComma || t._scopeTdAmb)) { t._scopeTdComma = false; t._scopeTdAmb = null; } return; }
    if (e.key !== ',' || !field(t) || !canInsert()) return;
    e.preventDefault();   // WebKit with an English browser language sends no beforeinput for this key
    put(t, '.', true);
  }, true);
  document.addEventListener('beforeinput', function (e) {
    if (e.defaultPrevented) return;
    var t = e.target, d = e.data;
    if (!t || t._scopeTdBusy || typeof d !== 'string' || !/^insert/.test(e.inputType || '')) return;
    if (d.indexOf(',') < 0) { if (d.indexOf('.') >= 0 && t._scopeTdComma) t._scopeTdComma = false; return; }
    var c = field(t); if (!c || !canInsert()) return;
    if (d === ',') { e.preventDefault(); put(t, '.', true); return; }
    var r = convert(d, c); if (!r) return;   // a phone keypad, a drop or an autocompletion of several characters
    e.preventDefault(); put(t, r.text, r.comma);
  }, true);
  document.addEventListener('paste', function (e) {
    if (e.defaultPrevented) return;
    var t = e.target, c = field(t); if (!c) return;
    var d = ''; try { d = e.clipboardData ? String(e.clipboardData.getData('text/plain') || '') : ''; } catch (_e) { d = ''; }
    if (d.indexOf(',') < 0 || !canInsert()) return;
    var r = convert(d, c); if (!r) return;
    e.preventDefault(); put(t, r.text, r.comma);
  }, true);
  // a value the page's code writes (a preset, Reset, Upload, the steppers) is canonical; a step of the spin buttons accepts the reading
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t || !(t._scopeTdComma || t._scopeTdAmb) || t._scopeTdBusy) return;
    if (!e.isTrusted || !e.inputType) { t._scopeTdComma = false; t._scopeTdAmb = null; return; }
    evaluate(t, false);
  }, true);
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || !(t._scopeTdComma || t._scopeTdAmb)) return;
    if (!e.isTrusted) { t._scopeTdComma = false; t._scopeTdAmb = null; return; }
    evaluate(t, true);
  }, true);
  api.on = true; api.field = field; api.evaluate = evaluate;
  return api;
})();
