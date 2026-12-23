// Item 2 of 2026-12-18 (owner's decision 8): the English files' fingerprint in the translation state, the report of content changes
// (authoritative) and of time outliers (a warning), and a dry run that shows both and changes nothing. Runs on copies of the English
// folder (cp -p keeps the times); the tour folder given is only read. No model call (a stand-in claude records any), no network.
//   node tests/test-fingerprint.mjs <English tour folder> <translation-state.json of es> <scratch folder>
import fs from 'node:fs';
import path from 'node:path';
import { checker, run, treeHashes, sameTree, copyEnglish, fakeClaude, testEnv } from './helpers.mjs';
import { fingerprint, compareFingerprint, timeOutliers, englishFileList, reportLines } from '../lib/fingerprint.mjs';

const [tourDir, statePath, work] = process.argv.slice(2);
if (!tourDir || !statePath || !work) { console.error('usage: node tests/test-fingerprint.mjs <English tour folder> <translation-state.json of es> <scratch folder>'); process.exit(2); }
const C = checker();
fs.rmSync(work, { recursive: true, force: true }); fs.mkdirSync(path.join(work, 'home'), { recursive: true });
const tourBefore = treeHashes(tourDir);
const E = copyEnglish(tourDir, path.join(work, 'english'));
const spec = JSON.parse(fs.readFileSync(path.join(E, 'scope-tour-narration.json'), 'utf8'));
const out = path.join(work, 'out'), stDir = path.join(out, 'i18n-work', 'es');
fs.mkdirSync(stDir, { recursive: true });
fs.copyFileSync(statePath, path.join(stDir, 'translation-state.json'));
const claude = fakeClaude(path.join(work, 'fake-claude'));
const env = testEnv({ home: path.join(work, 'home'), claudeBin: claude.bin });
const stateNow = () => JSON.parse(fs.readFileSync(path.join(stDir, 'translation-state.json'), 'utf8'));

// 1. the set and its record
const list = englishFileList(E, spec);
C.rec('the set: scope-tour.json, the narration spec, scope-tour.src.js, scope-tour-script.md, the two combined tracks and the 50 reference clips', list.length === 56 && ['scope-tour.json', 'scope-tour-narration.json', 'scope-tour.src.js', 'scope-tour-script.md', 'scope-tour.m4a', 'scope-tour.mp3'].every((f) => list.includes(f)) && list.filter((f) => f.startsWith('audio-segments/small/mp3/')).length === 50, `${list.length} files`);
let r = await run('tour-i18n.mjs', ['--input', E, '--output', out, '--lang', 'es', '--stages', 'translate', '--dry-run'], env);
C.rec('a state made before fingerprints: the dry run says nothing is recorded and that the per-text hashes decide', r.code === 0 && /no fingerprint recorded in this language's state yet/.test(r.out) && !stateNow().englishFingerprint, r.out.split('\n').find((l) => /English files/.test(l)));
r = await run('tour-i18n.mjs', ['--input', E, '--output', out, '--lang', 'es', '--stages', 'translate'], env);
const fp0 = stateNow().englishFingerprint, lib0 = fingerprint(E, spec);
C.rec('a translate run with nothing stale records the fingerprint and calls no model', r.code === 0 && fp0 && fp0.count === 56 && fp0.setHash === lib0.setHash && claude.calls().length === 0, `${fp0 && fp0.count} files, set ${fp0 && fp0.setHash.slice(0, 12)}, ${claude.calls().length} model call(s)`);
const f0 = fp0.files['scope-tour.json'], raw = fs.readFileSync(path.join(E, 'scope-tour.json'));
C.rec('each file: SHA-256, size and modification time', /^[0-9a-f]{64}$/.test(f0.sha256) && f0.size === raw.length && f0.mtime === new Date(fs.statSync(path.join(E, 'scope-tour.json')).mtimeMs).toISOString(), JSON.stringify(f0));
C.rec('one hash of the whole set (contents) and one of all the times', /^[0-9a-f]{64}$/.test(fp0.setHash) && /^[0-9a-f]{64}$/.test(fp0.timesHash));

// 2. unchanged: nothing reported
r = await run('tour-i18n.mjs', ['--input', E, '--output', out, '--lang', 'es', '--stages', 'translate', '--dry-run'], env);
C.rec('unchanged files: "content unchanged", no time outlier', /content unchanged since the recorded run/.test(r.out) && !/time outlier/.test(r.out), r.out.split('\n').find((l) => /English files/.test(l)));

// 3. one file's time touched (content unchanged): a time outlier, a warning only
const clip = path.join(E, 'audio-segments/small/mp3/17-table.mp3');
const t0 = fs.statSync(clip).mtime;
const later = new Date(Date.now() + 3 * 86400e3);
fs.utimesSync(clip, later, later);
const before = treeHashes(out);
r = await run('tour-i18n.mjs', ['--input', E, '--output', out, '--lang', 'es', '--stages', 'translate', '--dry-run'], env);
C.rec('a touched time: reported as a time outlier, marked a warning, content unchanged', /1 time outlier/.test(r.out) && /A WARNING only/.test(r.out) && /the content hash decides/.test(r.out) && /17-table\.mp3.*newer than the median time of the set.*\[content unchanged\]/.test(r.out) && /content unchanged since the recorded run/.test(r.out), r.out.split('\n').filter((l) => /outlier|17-table/.test(l)).join(' / '));
C.rec('…and newer than the recorded run, both reasons named', /17-table\.mp3.*newer than the recorded run/.test(r.out));
C.rec('the dry run changed nothing in the output folder (no state, no run file, no folder)', sameTree(before, treeHashes(out)));
const half = new Date(t0.getTime() + 30 * 60e3);
fs.utimesSync(clip, half, half);
r = await run('tour-i18n.mjs', ['--input', E, '--output', out, '--lang', 'es', '--stages', 'translate', '--dry-run'], env);
C.rec('a time 30 minutes off the others (and older than the recorded run) is not an outlier (the one-hour floor)', !/time outlier/.test(r.out) && /1 file\(s\) have a new modification time with the same content/.test(r.out), r.out.split('\n').find((l) => /English files/.test(l)));
fs.utimesSync(clip, t0, t0);

// 4. one file's content changed with its time put back: the content change is reported although the time is not an outlier
const md = path.join(E, 'scope-tour-script.md'), mdT = fs.statSync(md).mtime;
fs.appendFileSync(md, '\nAn edit for the test.\n');
fs.utimesSync(md, mdT, mdT);
const before2 = treeHashes(out);
r = await run('tour-i18n.mjs', ['--input', E, '--output', out, '--lang', 'es', '--stages', 'translate', '--dry-run'], env);
C.rec('a content change with an unchanged time: CONTENT CHANGED, the file named with what depends on it', /CONTENT CHANGED since the recorded run/.test(r.out) && /changed\s+scope-tour-script\.md .*start dialog's length statement/.test(r.out) && !/time outlier/.test(r.out), r.out.split('\n').filter((l) => /CHANGED|changed  /.test(l)).join(' / '));
// 5. both at once in one dry run: a changed clip (bytes) plus a touched time elsewhere
const clip2 = path.join(E, 'audio-segments/small/mp3/22-totalCohort.mp3'), c2T = fs.statSync(clip2).mtime;
const buf = fs.readFileSync(clip2); buf[buf.length - 1] ^= 0xff; fs.writeFileSync(clip2, buf); fs.utimesSync(clip2, c2T, c2T);
fs.utimesSync(path.join(E, 'scope-tour.src.js'), later, later);
r = await run('tour-i18n.mjs', ['--input', E, '--output', out, '--lang', 'es', '--stages', 'translate', '--dry-run'], env);
C.rec('--stages translate --dry-run shows both: two content changes and the time outlier of an unchanged file', /changed\s+scope-tour-script\.md/.test(r.out) && /changed\s+audio-segments\/small\/mp3\/22-totalCohort\.mp3 .*per-stop level/.test(r.out) && /scope-tour\.src\.js .*\[content unchanged\]/.test(r.out), r.out.split('\n').filter((l) => /changed  |outlier|src\.js/.test(l)).join(' / '));
C.rec('…and changed nothing (the state still holds the first record)', sameTree(before2, treeHashes(out)) && stateNow().englishFingerprint.setHash === fp0.setHash);
C.rec('the dry run calls no model', claude.calls().length === 0);
// 6. a non-dry run records the new set; the next run reports nothing
r = await run('tour-i18n.mjs', ['--input', E, '--output', out, '--lang', 'es', '--stages', 'fingerprint'], env);
const fp1 = stateNow().englishFingerprint;
C.rec('--stages fingerprint records the current set (after the owner has checked the language)', r.code === 0 && fp1.setHash === fingerprint(E, spec).setHash && fp1.setHash !== fp0.setHash && fp1.recordedBy === 'fingerprint');
r = await run('tour-i18n.mjs', ['--input', E, '--output', out, '--lang', 'es', '--stages', 'translate', '--dry-run'], env);
C.rec('after recording, the next dry run reports no content change; the touched time stays a warning (newer than the median)', /content unchanged since the recorded run/.test(r.out) && /scope-tour\.src\.js .*newer than the median/.test(r.out));

// 7. the robust rule on synthetic sets (library)
const mk = (times) => ({ files: Object.fromEntries(times.map((t, i) => [`f${i}`, { sha256: 'x', size: 1, mtime: new Date(t).toISOString() }])) });
const day = 86400e3, base = Date.parse('2026-12-01T00:00:00Z');
const spread = Array.from({ length: 20 }, (_, i) => base + i * 3 * 3600e3);   // a set written over 2.5 days (a series of edits)
let o = timeOutliers(mk([...spread, base + 30 * 3600e3]), null);
C.rec('a set whose times are spread over days: a file inside 3 scaled MADs is not an outlier', o.outliers.length === 0, `limit ${Math.round(o.limitMs / 3600e3)} h`);
o = timeOutliers(mk([...spread, base + 40 * day]), null);
C.rec('…a file 40 days later is', o.outliers.length === 1 && o.outliers[0].file === 'f20');
o = timeOutliers(mk(Array(10).fill(base).concat([base + 2 * 3600e3])), { recordedAt: new Date(base + 10 * day).toISOString() });
C.rec('a checkout (all times equal): a file two hours off is an outlier (MAD 0, the one-hour floor)', o.outliers.length === 1 && o.outliers[0].file === 'f10');
const cmp = compareFingerprint(null, fingerprint(E, spec));
C.rec('the report of a state without a record says so, and never claims a change', !cmp.contentChanged && reportLines(cmp, fingerprint(E, spec))[0].includes('no fingerprint recorded'));
C.rec('the English tour folder itself was only read', sameTree(tourBefore, treeHashes(tourDir)));
C.done();
