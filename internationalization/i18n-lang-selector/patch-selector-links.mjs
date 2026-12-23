// #761 (review of Astra's patch-selector-links.mjs v6, 2026-12-18): the language links of the calculator carry the current plan, or
// have no address at all. Stage 1 is Astra's v6, unchanged (its text is copied below; the original stays in
// development-notes/astra-i18n-review-2026-12-18/). Stage 2 changes six things, each measured on the built pages (the review comment):
//   1. Hovering or focusing a link no longer reads the whole plan: v6 ran SCOPE_API.valueSet() (50 to 100 ms) on every mouseenter and
//      focus, an 80 to 170 ms frame on each hover. Now hover and focus only start a preparation when none is ready or running; the plan
//      is read and compared at the moments a link can be followed (pointerdown, the context menu, a modified click); a modified click
//      reuses the reading of its own pointerdown (made at most 400 ms before).
//   2. A plain click (or Enter) on a link still being prepared switches the language: it waits in the same queue and carries the plan
//      read when its turn comes (v6 only started the preparation, so the first click was lost and a second one was needed).
//   3. The switch's 2.5 s limit counts from the start of its own share transaction, not while it waits behind a preparation (at most
//      10 s in all), so a queued switch is not refused as "could not be preserved" while the plan is still being prepared.
//   4. "Preparing ..." shows only when a preparation lasts more than 300 ms (no flash on every opening), and the empty status is hidden
//      (a failure shows it again, as an alert: role="alert" also when the line was a status before, which v6 left as "status").
//   5. After a failure, hovering does not start a new share transaction; a change of the plan or an action on a link does.
//   6. On a phone the sticky results bar covers the panel's last line, where the failure alert is written: the page scrolls just
//      enough to show it above the bar (only for an alert, and only when it is covered).
// Usage, safety and idempotence as v6: node patch-selector-links.mjs <lang-selector-client.mjs> <NEW output>. The input may be the
// client before #761 (both stages) or Astra's v6 output (stage 2 only); a second run on this script's own output changes nothing.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const [input,output]=process.argv.slice(2);
if(!input||!output||fs.existsSync(output)||path.resolve(input)===path.resolve(output))throw Error('Pass INPUT and an explicit NEW output distinct from the input; existing files are never overwritten');
let s=fs.readFileSync(input,'utf8');
// ---- stage 1: Astra's v6 (copied unchanged) ----
const mark='/* #754 guarded plan-bearing language links */';
function replace(a,b){if(s.split(a).length!==2)throw Error('Anchor count !=1: '+a.slice(0,100));s=s.replace(a,()=>b);}
if(!s.includes(mark)){
const start=s.indexOf('  var prepTimer = null;'),end=s.indexOf('  function setOpen(open)',start);
if(start<0||end<0)throw Error('prepareHrefs block missing');
s=s.slice(0,start)+`  ${mark}
  var shareTail = Promise.resolve();
  function serializedShare(base, wanted) {
    var job = shareTail.then(function () {
      if (wanted && !wanted()) return null;
      return W.SCOPE_API.shareLink(base);
    });
    shareTail = job.catch(function () {});
    return job;
  }
  var readySignature = null, pendingSignature = null, prepSerial = 0, prepDeadline = 0;
  function planValue(value) {
    if (Array.isArray(value)) return value.map(planValue);
    if (!value || typeof value !== 'object') return value;
    var field = Object.prototype.hasOwnProperty.call(value, 'value') && (Object.prototype.hasOwnProperty.call(value, 'type') || Object.prototype.hasOwnProperty.call(value, 'title'));
    var out = {};
    Object.keys(value).sort().forEach(function (key) {
      if (field && (key === 'title' || key === 'options')) return;
      out[key] = planValue(value[key]);
    });
    return out;
  }
  function refreshHashes() {
    if (!ul) return;
    ul.querySelectorAll('a[data-code][href]').forEach(function (a) { var u = new URL(a.href); u.hash = location.hash; a.href = u.href; });
  }
  function planSignature() {
    try {
      if (!W.SCOPE_API || typeof W.SCOPE_API.valueSet !== 'function') return null;
      var v = W.SCOPE_API.valueSet();
      if (!v || !v.inputs) return null;
      return JSON.stringify(planValue({ inputs: v.inputs, toggles: v.toggles, provenance: v.provenance, methodMetadata: v.methodMetadata }));
    } catch (e) { return null; }
  }
  function linkStatus(message, busy) {
    if (!panel) return;
    var el = document.getElementById('langSwitchStatus');
    if (!el) { el = document.createElement('p'); el.id = 'langSwitchStatus'; panel.appendChild(el); }
    el.setAttribute('role', busy ? 'status' : 'alert'); el.textContent = message;
  }
  function lockLinks() {
    readySignature = null;
    if (!ul) return;
    ul.setAttribute('aria-busy', 'true');
    ul.querySelectorAll('a[data-code]').forEach(function (a) {
      a.removeAttribute('href'); a.setAttribute('role', 'link'); a.setAttribute('tabindex', '0'); a.setAttribute('aria-disabled', 'true');
    });
  }
  function failLinks() {
    pendingSignature = null; lockLinks(); if (ul) ul.setAttribute('aria-busy', 'false');
    linkStatus('Language not changed because this plan could not be preserved. Download the plan, then try again.', false);
  }
  function prepareHrefs() {
    if (!ul) return;
    var sig = planSignature();
    if (sig !== null && sig === readySignature) { refreshHashes(); return; }
    lockLinks();
    if (pendingSignature !== null) return; // one reset/restore share transaction at a time
    if (sig === null || !W.SCOPE_API || typeof W.SCOPE_API.shareLink !== 'function') { failLinks(); return; }
    pendingSignature = sig; var serial = ++prepSerial;
    linkStatus('Preparing language links that preserve your plan…', true);
    prepDeadline = setTimeout(function () { if (serial === prepSerial && pendingSignature !== null) { linkStatus('Still preparing your plan. Wait for the language links to become ready. If this does not finish, save your plan before reloading.', true); } }, 2500);
    var job; try { job = serializedShare(hrefOf('en')); } catch (e) { clearTimeout(prepDeadline); failLinks(); return; }
    Promise.resolve(job).then(function (r) {
      if (serial !== prepSerial) return;
      clearTimeout(prepDeadline); pendingSignature = null;
      if (planSignature() !== sig) { lockLinks(); prepareHrefs(); return; }
      if (!r || !r.url || r.tooLong) { failLinks(); return; }
      var q; try { var returned = new URL(r.url); if (!returned.searchParams.has('input')) { failLinks(); return; } q = returned.search; } catch (e) { failLinks(); return; }
      ul.querySelectorAll('a[data-code]').forEach(function (a) {
        var u = new URL(hrefOf(a.getAttribute('data-code'))); u.search = q; u.hash = location.hash;
        a.setAttribute('href', u.href); a.removeAttribute('aria-disabled'); a.removeAttribute('role'); a.removeAttribute('tabindex');
      });
      readySignature = sig; ul.setAttribute('aria-busy', 'false'); linkStatus('', true);
    }, function () { if (serial !== prepSerial) return; clearTimeout(prepDeadline); failLinks(); });
  }
  function guardModifiedClick(e) {
    if (!(e.type === 'auxclick' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button)) return;
    var a = e.currentTarget;
    var sig = planSignature();
    if (sig !== null && sig === readySignature && a.hasAttribute('href')) { refreshHashes(); return; }
    e.preventDefault(); lockLinks(); prepareHrefs();
  }
  document.addEventListener('input', function (e) { if (e.isTrusted && (!panel || !panel.contains(e.target))) lockLinks(); }, true);
  document.addEventListener('change', function (e) { if (e.isTrusted && (!panel || !panel.contains(e.target))) lockLinks(); }, true);
`+s.slice(end);
replace("        a.href = hrefOf(l.code); a.textContent = l.name; a.setAttribute('lang', l.lang || l.code); a.setAttribute('hreflang', l.hreflang || l.code); a.setAttribute('dir', 'auto'); a.setAttribute('data-code', l.code);\n        if (l.code === cur.code) a.setAttribute('aria-current', 'page');\n        a.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return; e.preventDefault(); api.go(l); });\n        ['pointerdown', 'focus', 'mouseenter', 'contextmenu'].forEach(function (ev) { a.addEventListener(ev, prepareHrefs); });",
"        a.textContent = l.name; a.setAttribute('lang', l.lang || l.code); a.setAttribute('hreflang', l.hreflang || l.code); a.setAttribute('dir', 'auto'); a.setAttribute('data-code', l.code);\n        if (l.code === cur.code) a.setAttribute('aria-current', 'page');\n        a.setAttribute('role', 'link'); a.setAttribute('tabindex', '0'); a.setAttribute('aria-disabled', 'true');\n        a.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) { guardModifiedClick(e); return; } e.preventDefault(); var sig = planSignature(); if (l.code !== cur.code && (sig === null || sig !== readySignature || !a.hasAttribute('href'))) { lockLinks(); prepareHrefs(); return; } api.go(l); });\n        a.addEventListener('auxclick', guardModifiedClick);\n        a.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !a.hasAttribute('href')) { e.preventDefault(); prepareHrefs(); } });\n        ['pointerdown', 'focus', 'mouseenter', 'contextmenu'].forEach(function (ev) { a.addEventListener(ev, prepareHrefs); });");
replace("W.SCOPE_API.shareLink(target).then(function (r) {", "serializedShare(target, function () { return !done; }).then(function (r) {");
}
// ---- stage 2: the review's changes ----
const mark2='/* #761 review: guarded links, rev 2 */';
if(!s.includes(mark2)){
const R=(a,b)=>replace(a,b);
// 1. one plan reading per moment of use; hover and focus only warm up
R("  function planSignature() {\n    try {\n      if (!W.SCOPE_API || typeof W.SCOPE_API.valueSet !== 'function') return null;",
  "  "+mark2+"\n  var sigMemo = null, sigAt = 0, failed = false;\n  function planSignature(fresh) {   // fresh: read the plan now; otherwise (a modified click) the reading of its pointerdown serves\n    if (!fresh && sigAt && Date.now() - sigAt < 400) return sigMemo;\n    sigMemo = readSignature(); sigAt = Date.now(); return sigMemo;\n  }\n  function readSignature() {\n    try {\n      if (!W.SCOPE_API || typeof W.SCOPE_API.valueSet !== 'function') return null;");
R("  function lockLinks() {\n    readySignature = null;", "  function lockLinks() {\n    readySignature = null; sigAt = 0;");
R("    pendingSignature = null; lockLinks(); if (ul) ul.setAttribute('aria-busy', 'false');", "    pendingSignature = null; lockLinks(); failed = true; if (ul) ul.setAttribute('aria-busy', 'false');");
R("    if (!ul) return;\n    var sig = planSignature();\n    if (sig !== null && sig === readySignature) { refreshHashes(); return; }",
  "    if (!ul) return;\n    var sig = planSignature(true); failed = false;\n    if (sig !== null && sig === readySignature) { refreshHashes(); return; }");
R("      if (planSignature() !== sig) { lockLinks(); prepareHrefs(); return; }", "      if (planSignature(true) !== sig) { lockLinks(); prepareHrefs(); return; }");
R("  function guardModifiedClick(e) {", "  function warm() { if (!failed && readySignature === null && pendingSignature === null) prepareHrefs(); }   // hover, focus: no plan reading\n  function revealStatus(el) {   // a phone: the sticky results bar covers the panel's last line; bring an alert above it\n    try {\n      var lim = W.innerHeight, bar = document.getElementById('stickyResultsBar'), r = el.getBoundingClientRect();\n      if (bar) { var b = bar.getBoundingClientRect(); if (b.height > 0 && b.top < lim) lim = b.top; }\n      if (r.height > 0 && r.bottom > lim - 8) W.scrollBy(0, r.bottom - lim + 16);\n    } catch (e) { /* the line stays where it is */ }\n  }\n  function guardModifiedClick(e) {");
R("  document.addEventListener('input', function (e) { if (e.isTrusted && (!panel || !panel.contains(e.target))) lockLinks(); }, true);\n  document.addEventListener('change', function (e) { if (e.isTrusted && (!panel || !panel.contains(e.target))) lockLinks(); }, true);",
  "  document.addEventListener('input', function (e) { if (e.isTrusted && (!panel || !panel.contains(e.target))) { failed = false; lockLinks(); } }, true);\n  document.addEventListener('change', function (e) { if (e.isTrusted && (!panel || !panel.contains(e.target))) { failed = false; lockLinks(); } }, true);");
R("        ['pointerdown', 'focus', 'mouseenter', 'contextmenu'].forEach(function (ev) { a.addEventListener(ev, prepareHrefs); });",
  "        ['pointerdown', 'contextmenu'].forEach(function (ev) { a.addEventListener(ev, prepareHrefs); });\n        ['focus', 'mouseenter'].forEach(function (ev) { a.addEventListener(ev, warm); });");
// 2. a plain click or Enter switches at once, in the queue
R("e.preventDefault(); var sig = planSignature(); if (l.code !== cur.code && (sig === null || sig !== readySignature || !a.hasAttribute('href'))) { lockLinks(); prepareHrefs(); return; } api.go(l); });",
  "e.preventDefault(); choose(l); });");
R("        a.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !a.hasAttribute('href')) { e.preventDefault(); prepareHrefs(); } });",
  "        a.addEventListener('keydown', function (e) { if (e.key !== 'Enter' || a.hasAttribute('href')) return; e.preventDefault(); if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) prepareHrefs(); else choose(l); });");
R("  api.go = function (l) { carry(l, null, false); };",
  "  api.go = function (l) { carry(l, null, false); };\n  var choosing = null;   // a switch chosen in the menu is under way: further clicks wait for its answer\n  function choose(l) {\n    if (l.code === cur.code || choosing) return;\n    choosing = carry(l, null, false);\n    if (choosing && typeof choosing.then === 'function') choosing.then(function (x) { if (!x || !x.ok) choosing = null; }); else choosing = null;\n  }");
// 6. a failure is shown (and, on a phone, above the sticky results bar)
R("        if (silent) status.textContent = '';\n      }\n      if (!silent && panel) { panel.hidden = false; if (btn) btn.setAttribute('aria-expanded', 'true'); }",
  "        if (silent) status.textContent = '';\n        status.setAttribute('role', 'alert'); status.hidden = !status.textContent;\n      }\n      if (!silent && panel) { panel.hidden = false; if (btn) btn.setAttribute('aria-expanded', 'true'); if (status) revealStatus(status); }");
// 3. the switch's limit from the start of its own transaction
R("    var t = setTimeout(function () { fallback('plan-timeout'); }, 2500);",
  "    var t = setTimeout(function () { fallback('plan-timeout'); }, 10000);   // waiting behind a preparation: at most 10 s in all");
R("serializedShare(target, function () { return !done; }).then(function (r) {",
  "serializedShare(target, function () { if (done) return false; clearTimeout(t); t = setTimeout(function () { fallback('plan-timeout'); }, 2500); return true; }).then(function (r) {");
// 4. no flash: the preparing status after 300 ms; an empty status takes no room
R("    linkStatus('Preparing language links that preserve your plan…', true);\n",
  "    setTimeout(function () { if (serial === prepSerial && pendingSignature !== null) { linkStatus('Preparing language links that preserve your plan…', true); } }, 300);\n");
R("    el.setAttribute('role', busy ? 'status' : 'alert'); el.textContent = message;",
  "    el.setAttribute('role', busy ? 'status' : 'alert'); el.textContent = message; el.hidden = !message; if (message && !busy) revealStatus(el);");
}
if(/\.html?$/i.test(input)) {
  let count=0;for(const m of s.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if(/\bsrc\s*=/.test(m[1]))continue;
    const type=(/\btype\s*=\s*["']([^"']*)/.exec(m[1])||[])[1];
    if(type&&!/^(?:text|application)\/(?:java|ecma)script$/.test(type))continue;
    new vm.Script(m[2]);count++;
  }
  if(!count)throw Error('No executable scripts validated');
} else new vm.Script(s.replace(/^export /gm,''));
fs.writeFileSync(output,s,{flag:'wx'});console.log(output);
