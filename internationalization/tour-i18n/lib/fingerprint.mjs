// The English tour files' fingerprint (#751, owner's decision 8). The translation state of a language records, for every English
// file the pipeline reads, its SHA-256, size and modification time, plus one hash of the whole set (contents only) and one of all the
// times. Every run compares the current files with the recorded ones:
//   - a content change (a hash, a file added or removed) is authoritative: the files are named with what depends on them;
//   - a time outlier is a warning only: a file whose time lies far from the set's median (more than 3 scaled MADs AND more than one
//     hour), or one newer than the recorded run. A checkout or a copy resets times without changing content: the hash decides.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const HOUR = 3600e3;
export const OUTLIER_MADS = 3, OUTLIER_MIN_MS = HOUR, MAD_SCALE = 1.4826;

// What each English file feeds (the report names it beside a content change).
export function affects(rel) {
  if (rel === 'scope-tour.json') return 'the on-screen text (translate: retranslates the fields whose English changed) and the tour file (json)';
  if (rel === 'scope-tour-narration.json') return 'the narration (translate: rewrites the lines whose English changed; their clips are regenerated), the clip names and order (audio, json)';
  if (rel === 'scope-tour-script.md') return 'the English run length, which the start dialog\'s length statement is checked against (translate, json)';
  if (rel === 'scope-tour.src.js') return 'not read by a stage: the engine; re-run patch-english-tour/patch-tour-engine.mjs and the browser check (the words the tour looks for on the page)';
  if (rel === 'scope-tour.m4a' || rel === 'scope-tour.mp3') return 'the combined-track level the report compares with (report)';
  if (rel.startsWith('audio-segments/small/')) return 'the per-stop level the report compares with (report)';
  return 'unknown';
}

// The files of the set, relative to the tour folder. Optional files are listed when present; a clip the spec names is listed always
// (a missing one is recorded as missing).
export function englishFileList(input, spec) {
  const files = ['scope-tour.json', 'scope-tour-narration.json'];
  for (const f of ['scope-tour.src.js', 'scope-tour-script.md']) if (fs.existsSync(path.join(input, f))) files.push(f);
  files.push('scope-tour.m4a', 'scope-tour.mp3');
  for (const c of (spec.clips || []).slice().sort((a, b) => a.n - b.n)) files.push(`audio-segments/small/mp3/${c.file}`);
  return files;
}

const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

export function fingerprint(input, spec, { now = new Date() } = {}) {
  const files = {};
  for (const rel of englishFileList(input, spec)) {
    const p = path.join(input, rel);
    if (!fs.existsSync(p)) { files[rel] = { missing: true }; continue; }
    const st = fs.statSync(p);
    files[rel] = { sha256: sha(fs.readFileSync(p)), size: st.size, mtime: new Date(st.mtimeMs).toISOString() };
  }
  const rels = Object.keys(files).sort();
  const setHash = sha(rels.map((r) => `${r}\t${files[r].missing ? 'missing' : files[r].sha256 + '\t' + files[r].size}`).join('\n'));
  const timesHash = sha(rels.map((r) => `${r}\t${files[r].mtime || 'missing'}`).join('\n'));
  return { recordedAt: now.toISOString(), count: rels.length, setHash, timesHash, files };
}

const median = (xs) => { const a = xs.slice().sort((x, y) => x - y); if (!a.length) return NaN; const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };

// Time outliers of the current set (and files newer than the recorded run). Returns [{ file, mtime, reasons: [...] }].
export function timeOutliers(current, recorded) {
  const rows = Object.entries(current.files).filter(([, f]) => !f.missing).map(([file, f]) => ({ file, t: Date.parse(f.mtime), mtime: f.mtime }));
  const med = median(rows.map((r) => r.t));
  const smad = MAD_SCALE * median(rows.map((r) => Math.abs(r.t - med)));
  const limit = Math.max(OUTLIER_MADS * smad, OUTLIER_MIN_MS);
  const ran = recorded && recorded.recordedAt ? Date.parse(recorded.recordedAt) : NaN;
  const out = [];
  for (const r of rows) {
    const reasons = [];
    const d = r.t - med;
    if (Math.abs(d) > limit) reasons.push(`${fmtSpan(Math.abs(d))} ${d > 0 ? 'newer' : 'older'} than the median time of the set (${new Date(med).toISOString()}; limit ${fmtSpan(limit)}: ${OUTLIER_MADS} scaled MADs, at least one hour)`);
    if (Number.isFinite(ran) && r.t > ran) reasons.push(`newer than the recorded run (${recorded.recordedAt})`);
    if (reasons.length) out.push({ file: r.file, mtime: r.mtime, reasons });
  }
  return { median: Number.isFinite(med) ? new Date(med).toISOString() : null, scaledMadMs: smad, limitMs: limit, outliers: out };
}

export function fmtSpan(ms) {
  const s = Math.round(ms / 1000);
  if (s < 120) return `${s} s`;
  if (s < 7200) return `${Math.round(s / 60)} min`;
  if (s < 172800) return `${(s / 3600).toFixed(1)} h`;
  return `${(s / 86400).toFixed(1)} days`;
}

// Compare the current set with the recorded one. recorded may be null (a state made before fingerprints existed).
export function compareFingerprint(recorded, current) {
  const res = { recorded: !!recorded, recordedAt: recorded ? recorded.recordedAt : null, recordedSetHash: recorded ? recorded.setHash : null, sameSet: false, sameTimes: false, changed: [], added: [], removed: [], timeOnly: [] };
  if (recorded) {
    res.sameSet = recorded.setHash === current.setHash;
    res.sameTimes = recorded.timesHash === current.timesHash;
    const was = recorded.files || {}, now = current.files;
    for (const rel of Object.keys(now)) {
      const a = was[rel], b = now[rel];
      if (!a || a.missing) { if (!b.missing) res.added.push({ file: rel, affects: affects(rel), ...(a && a.missing ? { note: 'was missing' } : {}) }); continue; }
      if (b.missing) { res.removed.push({ file: rel, affects: affects(rel) }); continue; }
      if (a.sha256 !== b.sha256) res.changed.push({ file: rel, affects: affects(rel), size: [a.size, b.size], mtime: [a.mtime, b.mtime] });
      else if (a.mtime !== b.mtime) res.timeOnly.push({ file: rel, mtime: [a.mtime, b.mtime] });
    }
    for (const rel of Object.keys(was)) if (!(rel in now) && !was[rel].missing) res.removed.push({ file: rel, affects: affects(rel), note: 'no longer in the set' });
  }
  res.time = timeOutliers(current, recorded);
  res.contentChanged = res.changed.length + res.added.length + res.removed.length > 0;
  return res;
}

// The report, as lines for the console.
export function reportLines(cmp, current) {
  const L = [];
  const missing = Object.entries(current.files).filter(([, f]) => f.missing).map(([r]) => r);
  if (!cmp.recorded) {
    L.push(`English files: ${current.count} fingerprinted (set ${current.setHash.slice(0, 12)}); no fingerprint recorded in this language's state yet, so content changes cannot be compared. The per-text hashes below decide what is stale; a run of the translate, json or report stage (or --stages fingerprint) records it.`);
  } else if (!cmp.contentChanged) {
    L.push(`English files: content unchanged since the recorded run of ${cmp.recordedAt} (${current.count} files, set ${current.setHash.slice(0, 12)})${cmp.sameTimes ? '' : `; ${cmp.timeOnly.length} file(s) have a new modification time with the same content (a checkout or a copy)`}.`);
  } else {
    L.push(`English files: CONTENT CHANGED since the recorded run of ${cmp.recordedAt} (set ${current.setHash.slice(0, 12)}, was ${String(cmp.recordedSetHash).slice(0, 12)}). Authoritative:`);
    for (const c of cmp.changed) L.push(`    changed  ${c.file} (${c.size[0]} -> ${c.size[1]} bytes): ${c.affects}`);
    for (const c of cmp.added) L.push(`    added    ${c.file}${c.note ? ' (' + c.note + ')' : ''}: ${c.affects}`);
    for (const c of cmp.removed) L.push(`    removed  ${c.file}${c.note ? ' (' + c.note + ')' : ''}: ${c.affects}`);
  }
  if (missing.length) L.push(`    missing in the input folder: ${missing.join(', ')}`);
  if (cmp.time.outliers.length) {
    L.push(`English files: ${cmp.time.outliers.length} time outlier(s). A WARNING only, not proof of a change: a checkout or a copy resets times; the content hash decides${cmp.recorded ? ` (${cmp.time.outliers.filter((o) => !cmp.changed.some((c) => c.file === o.file)).length} of them with unchanged content)` : ''}:`);
    for (const o of cmp.time.outliers) {
      const content = !cmp.recorded ? 'content not comparable (no record)' : cmp.changed.some((c) => c.file === o.file) ? 'content CHANGED' : (cmp.added.some((c) => c.file === o.file) ? 'new file' : 'content unchanged');
      L.push(`    ${o.file}  ${o.mtime}: ${o.reasons.join('; ')} [${content}]`);
    }
  }
  return L;
}
