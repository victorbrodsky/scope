// Register sets: groups of units that a language writes in another register than the rest of the page. The first one is the methods
// paragraph (§05, "Sample-size justification and methods"), which researchers paste into protocols and papers: Japanese writes it in the
// plain written style (である調) while the interface keeps です/ます; Korean, German and others have the same question.
//
// A set is found in the English page by its builder functions, not by words: the named functions reachable from the set's root (a static
// call graph over every inline script) that no other code calls (a fixpoint: every referrer is itself in the set, is dead code, or the
// function is written inside one that is). A unit belongs to the set where it is written inside such a function. Per key:
//   keys      every occurrence is in the set: the set's register applies to the TM's shared entry "<key>";
//   variants  the key also occurs outside the set, in another context: the set's occurrence gets a context variant "<key>@<ctxhash>"
//             (build.mjs prefers it), and the other occurrences keep the shared entry;
//   conflicts the same context also occurs outside the set (one string that both places print): a context variant cannot separate them,
//             so the shared entry stays in the interface register (listed for a person);
//   shared    units of the program-level functions that the set's functions call although other code calls them too (a monitoring
//             sentence that both a callout and the paragraph print): a register variant "<key>@register:<set>" holds the set's wording,
//             and build.mjs applies it to the finished paragraph at run time (one line of code serves both places, so no context can).
// The call graph names functions by their declaration, variable, property or assignment, and an edge is any identifier or member name
// equal to a function's name; a name shared by unrelated functions only makes the set smaller (the shared function leaves it), never
// larger. Texts the set's functions take from other code at run time (a status reason, a §06 readout phrase, a label read from the
// page) are not in the set; a key-tagged build (build.mjs --pseudo --tag-keys) shows them, and tools can list them as conflicts.
import { parse } from 'parse5';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';
import { extractUnits, ctxKeyOf } from './units.mjs';

// include: functions whose texts only the set prints, although other code calls them (the end-to-end claim of a Hybrid workflow is
// written by the kernel into the result, and only the paragraph reads its text)
// ctx: a set chosen by the units' context instead of builder functions, for texts written in a data object that no builder function
// encloses (the glossary entries' "body" texts, ctx "js prop body"), less the keys of the sets named in exclude (computed first). Korean
// writes the glossary in 한다체 (owner, #790; ko NEEDS N6); a language applies a set only where its termbase has registers.<set>.
export const SET_CONFIG = {
  methods: { roots: ['_v9231_buildMethodsParagraph'], include: ['_v9320_e2eClaim'], about: 'the §05 methods paragraph (#methodsParagraphText)' },
  glossary: { ctx: 'js prop body', exclude: ['methods'], about: 'the glossary entries (section 07 and the "?" popups): definitions and explanations of statistical, clinical and pathology terms' },
};

function scriptsOf(src) {
  const doc = parse(src, { sourceCodeLocationInfo: true });
  const out = [];
  (function visit(el) {
    if (el.nodeName === 'script') {
      const type = (((el.attrs || []).find((a) => a.name === 'type') || {}).value || 'text/javascript').toLowerCase();
      const tn = (el.childNodes || [])[0];
      if (tn && tn.sourceCodeLocation && /javascript|module|^$/.test(type)) {
        const base = tn.sourceCodeLocation.startOffset, code = src.slice(base, tn.sourceCodeLocation.endOffset);
        try { out.push({ base, code, ast: acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true }) }); } catch (e) { /* the extractor refuses invalid scripts */ }
      }
    }
    for (const c of el.childNodes || []) visit(c);
  })(doc);
  return out;
}

// nodes: named functions, program-level variables, and window.X = <table>; edges: name references from the innermost node
export function callGraph(src) {
  const scripts = scriptsOf(src);
  const nodes = [], byName = new Map();
  const add = (name, start, end) => { const id = nodes.length; nodes.push({ id, name, start, end, refs: new Set() }); if (!byName.has(name)) byName.set(name, []); byName.get(name).push(id); return nodes[id]; };
  const extraRefs = [], tableWrites = [], exportRefs = new Set();
  for (const s of scripts) {
    const B = s.base;
    walk.fullAncestor(s.ast, (n, st, anc) => {
      if (/Function/.test(n.type)) {
        let name = n.id && n.id.name; const q = anc[anc.length - 2];
        if (!name && q) {
          if (q.type === 'VariableDeclarator' && q.id && q.id.name) name = q.id.name;
          else if (q.type === 'AssignmentExpression' && q.left) name = q.left.type === 'Identifier' ? q.left.name : ((q.left.property && (q.left.property.name || q.left.property.value)) || '');
          else if (q.type === 'Property' && q.key) name = q.key.name || q.key.value;
          else if (q.type === 'MethodDefinition' && q.key) name = q.key.name;
        }
        // a program-level function: declared outside every function but an immediately invoked one (a version's wrapper)
        const top = n.type === 'FunctionDeclaration' && !anc.slice(0, -1).some((a, i, arr) => /Function/.test(a.type) && !(arr[i - 1] && arr[i - 1].type === 'CallExpression' && arr[i - 1].callee === a));
        if (name) { const nd = add(String(name), B + n.start, B + n.end); nd.top = top;
          // its parameters: a call of a parameter (fallback()) is no call of a program function of that name (93.40 re-release)
          nd.params = new Set(); for (const p of n.params || []) { let q = p; if (q.type === 'AssignmentPattern') q = q.left; if (q.type === 'Identifier') nd.params.add(q.name); } }
      }
      if (n.type === 'VariableDeclarator' && n.id && n.id.name && n.init && !/Function/.test(n.init.type)) {
        // outside every function but an immediately invoked one (a version's wrapper)
        const inFn = anc.slice(0, -1).some((a, i, arr) => /Function/.test(a.type) && !(arr[i - 1] && arr[i - 1].type === 'CallExpression' && arr[i - 1].callee === a));
        if (!inFn) add(n.id.name, B + n.start, B + n.end);
      }
      if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression') {
        const l = n.left;
        if (!l.computed && l.object.type === 'Identifier' && /^(window|self|globalThis)$/.test(l.object.name) && l.property && /ObjectExpression|ArrayExpression|Literal|TemplateLiteral|BinaryExpression/.test(n.right.type)) add(l.property.name, B + n.start, B + n.end);
        let r = l; while (r.type === 'MemberExpression') r = r.object;
        if (r.type === 'Identifier' && !/^(window|document|self|globalThis)$/.test(r.name)) { extraRefs.push([r.name, B + n.right.start, B + n.right.end]); tableWrites.push([B + l.start, B + n.right.end]); }
        // window.X = X (an export) is no use of X: a call reaches it through the member name anyway
        if (r.type === 'Identifier' && /^(window|self|globalThis)$/.test(r.name) && n.right.type === 'Identifier') { exportRefs.add(B + n.right.start); if (l.property) exportRefs.add(B + l.property.start); }
      }
    });
  }
  const sorted = [...nodes].sort((a, b) => a.start - b.start || b.end - a.end);
  for (const s of scripts) {
    const refs = [];
    walk.full(s.ast, (n) => {
      if (n.type === 'Identifier') refs.push([s.base + n.start, n.name]);
      else if (n.type === 'MemberExpression' && !n.computed && n.property && n.property.name) refs.push([s.base + n.property.start, n.property.name]);
      else if (n.type === 'Literal' && typeof n.value === 'string' && /^_v9\d\d\w+$/.test(n.value)) refs.push([s.base + n.start, n.value]);   // window['_v9xxx']
    });
    refs.sort((a, b) => a[0] - b[0]);
    const ns = sorted.filter((n) => n.start >= s.base && n.end <= s.base + s.code.length);
    const top = add('<top>', s.base, s.base);   // references outside every named node: the script's top-level code
    const stack = []; let k = 0;
    for (const [pos, name] of refs) {
      while (k < ns.length && ns[k].start <= pos) { while (stack.length && stack[stack.length - 1].end <= ns[k].start) stack.pop(); stack.push(ns[k]); k++; }
      while (stack.length && stack[stack.length - 1].end <= pos) stack.pop();
      if (exportRefs.has(pos) || !byName.has(name)) continue;
      if (stack.some((x) => x.params && x.params.has(name))) continue;   // a parameter of an enclosing function, not a program function
      let owner = stack[stack.length - 1];
      if (!owner) { if (tableWrites.some(([a, b]) => pos >= a && pos < b)) continue; owner = top; }
      owner.refs.add(name);
    }
    for (const [owner, a, b] of extraRefs) {
      if (a < s.base || b > s.base + s.code.length) continue;
      for (const [pos, name] of refs) if (pos >= a && pos < b && byName.has(name)) for (const id of byName.get(owner) || []) nodes[id].refs.add(name);
    }
  }
  return { nodes, byName };
}

// the functions of a set: reachable from its roots, and called only from the set (dead referrers do not count)
export function setFunctions(g, roots, include = []) {
  const seen = new Set(), q = [];
  for (const r of roots) for (const id of g.byName.get(r) || []) { seen.add(id); q.push(id); }
  while (q.length) { const n = g.nodes[q.shift()]; for (const name of n.refs) for (const j of g.byName.get(name) || []) if (!seen.has(j)) { seen.add(j); q.push(j); } }
  const referrers = new Map();
  for (const n of g.nodes) for (const r of n.refs) { if (!referrers.has(r)) referrers.set(r, new Set()); referrers.get(r).add(n.name); }
  const dead = (x) => x !== '<top>' && ![...(referrers.get(x) || [])].some((y) => y !== x);
  const M = new Set(roots.concat(include));
  for (let changed = true; changed;) {
    changed = false;
    for (const id of seen) {
      const n = g.nodes[id]; if (M.has(n.name)) continue;
      const refs = referrers.get(n.name) || new Set();
      if (refs.size && [...refs].every((x) => M.has(x) || x === n.name || dead(x))) { M.add(n.name); changed = true; }
    }
  }
  return M;
}

// the register sets of an English page: { <set>: { roots, functions, keys, variants: [{key, ctx, tmKey}], conflicts: [{key, ctx}] } }
export function registerSets(src, config = SET_CONFIG) {
  const g = callGraph(src);
  const named = g.nodes.filter((n) => n.name !== '<top>' && n.end > n.start).sort((a, b) => a.start - b.start);
  const { units } = extractUnits(src);
  const out = {};
  for (const [name, cfg] of Object.entries(config)) {
    if (cfg.ctx) {
      const ex = new Set(); for (const e of cfg.exclude || []) for (const k of (out[e] || registerSets(src, { [e]: SET_CONFIG[e] })[e]).keys) ex.add(k);
      const keys = [...new Set(units.filter((u) => u.ctx === cfg.ctx && !ex.has(u.key)).map((u) => u.key))];
      out[name] = { about: cfg.about, ctx: cfg.ctx, roots: [], include: [], functions: [], frontier: [], keys, variants: [], conflicts: [], shared: [] };
      continue;
    }
    const M = setFunctions(g, cfg.roots, cfg.include || []);
    // the frontier: program-level functions outside the set that a set function references
    const F = new Set();
    for (const n of g.nodes) if (M.has(n.name)) for (const r of n.refs) if (!M.has(r) && (g.byName.get(r) || []).some((id) => g.nodes[id].top)) F.add(r);
    const sharedAt = (pos) => { let best = null; for (const n of named) { if (n.start > pos) break; if (pos < n.end && (!best || n.end - n.start < best.end - best.start)) best = n; } for (const n of named) { if (n.start > pos) break; if (pos < n.end && n.top && F.has(n.name)) return n.name; } return null; };
    // a unit is in the set when a set function encloses it (a function written inside one runs only from it)
    const inSet = (pos) => { for (const n of named) { if (n.start > pos) break; if (pos < n.end && M.has(n.name)) return true; } return false; };
    const per = new Map(), sharedKeys = new Map();
    for (const u of units) {
      if (!per.has(u.key)) per.set(u.key, { inside: new Map(), outside: new Set() });
      const p = per.get(u.key);
      if (inSet(u.start)) p.inside.set(u.ctx, ctxKeyOf(u)); else { p.outside.add(u.ctx); const f = sharedAt(u.start); if (f && !sharedKeys.has(u.key)) sharedKeys.set(u.key, { key: u.key, fn: f, tmKey: u.key + '@register:' + name }); }
    }
    const keys = [], variants = [], conflicts = [];
    for (const [key, p] of per) {
      if (!p.inside.size) continue;
      if (!p.outside.size) { keys.push(key); continue; }
      for (const [ctx, tmKey] of p.inside) (p.outside.has(ctx) ? conflicts : variants).push({ key, ctx, tmKey });
    }
    const shared = [...sharedKeys.values()].filter((x) => !(per.get(x.key).inside.size && !per.get(x.key).outside.size));
    out[name] = { about: cfg.about, roots: cfg.roots, include: cfg.include || [], functions: [...M].sort(), frontier: [...F].sort(), keys, variants, conflicts, shared };
  }
  return out;
}

// the units of a catalog that a translation or review run handles under a set: the shared entry of each set key, and one extra unit per
// context variant (tmKey "<key>@<ctxhash>", the set's context); units outside every set are returned unchanged
export function annotateCatalog(catUnits, sets, setNames) {
  const setOf = new Map(), extra = [];
  const byKey = new Map(catUnits.map((u) => [u.key, u]));
  for (const name of setNames) {
    const s = sets[name]; if (!s) continue;
    for (const k of s.keys) setOf.set(k, name);
    for (const v of s.variants) { const u = byKey.get(v.key); if (u) extra.push(Object.assign({}, u, { ctx: v.ctx, tmKey: v.tmKey, set: name })); }
    for (const v of s.shared || []) { const u = byKey.get(v.key); if (u) extra.push(Object.assign({}, u, { tmKey: v.tmKey, set: name, shared: v.fn })); }
  }
  const out = catUnits.map((u) => (setOf.has(u.key) ? Object.assign({}, u, { set: setOf.get(u.key) }) : u));
  // a variant travels right after its shared unit, so the pieces of one sentence stay together in source order
  for (const v of extra) { const i = out.findIndex((u) => u.key === v.key && !u.tmKey); out.splice(i + 1, 0, v); }
  return out;
}
export const tmKeyOf = (u) => u.tmKey || u.key;
