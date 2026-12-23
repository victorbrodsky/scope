// The human-readable narration of a language and its approval (#751: the owner reads every line, tags included, before any audio).
//   human-readable-narration.<lang>.txt   one line per stop, in tour order: "<n>. <the text sent to the speech model>", UTF-8, a final
//                                         newline, nothing else. Written by the json stage and by the narration-text stage (state only).
//   i18n-work/<lang>/narration-approved.json   { approved_by, approved_at, narration_sha256, ... }: narration_sha256 is the SHA-256 of
//                                         exactly that text. Audio from the ElevenLabs API runs only while the current text has that hash.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ALLOWED_TAGS } from './translate.mjs';

const sha = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');

export const narrationTextFile = (output, lang) => path.join(output, `human-readable-narration.${lang}.txt`);
export const approvalFile = (work) => path.join(work, 'narration-approved.json');

// stops: [{ n, id, text }] in tour order (the clips the speech stage sends). Returns the file's exact text.
export function narrationText(stops) {
  const bad = stops.filter((s) => typeof s.text !== 'string' || /[\r\n\u2028\u2029]/.test(s.text));
  if (bad.length) throw new Error(`narration line(s) missing or holding a line break: ${bad.map((s) => s.id).join(', ')}`);
  return stops.map((s) => `${s.n}. ${s.text}`).join('\n') + '\n';
}

// The stops of a language from the English spec's order and the state's lines.
export function stopsOf(spec, state) {
  return spec.clips.slice().sort((a, b) => a.n - b.n).map((c) => ({ n: c.n, id: c.id, text: state.narration && state.narration[c.id] ? state.narration[c.id].tr : undefined }));
}

export const lineHash = (s) => sha(`${s.n}. ${s.text}`);

export function writeNarrationText(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text, 'utf8');
}

// Every tagged line: [{ n, id, tags: [...], text }]
export function taggedLines(stops) {
  return stops.filter((s) => /\[[^\]]*\]/.test(s.text || '')).map((s) => ({ n: s.n, id: s.id, tags: (s.text.match(/\[([^\]]*)\]/g) || []).map((t) => t.slice(1, -1)), text: s.text }));
}
export function taggedReport(stops) {
  const t = taggedLines(stops);
  if (!t.length) return ['  audio tags: no tagged line'];
  return [`  audio tags: ${t.length} tagged line(s) (allowed: ${ALLOWED_TAGS.map((x) => `[${x}]`).join(' ')}):`].concat(t.map((x) => `    ${x.n}. ${x.text}`));
}

export function readApproval(work) {
  const f = approvalFile(work);
  if (!fs.existsSync(f)) return null;
  return JSON.parse(fs.readFileSync(f, 'utf8'));
}

export function makeApproval({ lang, stops, by, at = new Date() }) {
  const text = narrationText(stops);
  return {
    approved_by: by,
    approved_at: at.toISOString(),
    narration_sha256: sha(text),
    lang,
    file: `human-readable-narration.${lang}.txt`,
    stops: stops.map((s) => ({ n: s.n, id: s.id, sha256: lineHash(s) })),
    note: 'narration_sha256 is the SHA-256 of exactly the text of the human-readable file. The audio runs only while the current narration has this hash; a change names its stops.',
  };
}

// Does the current narration match the approval? { ok, reason, changed: [{n,id,text}], added, removed }
export function checkApproval(approval, stops) {
  if (!approval) return { ok: false, reason: 'not approved (no narration-approved.json)', changed: [], added: [], removed: [] };
  const text = narrationText(stops);
  if (approval.narration_sha256 === sha(text)) return { ok: true, reason: `approved by ${approval.approved_by} at ${approval.approved_at}`, changed: [], added: [], removed: [] };
  const was = new Map((approval.stops || []).map((s) => [s.id, s]));
  const now = new Map(stops.map((s) => [s.id, s]));
  const changed = stops.filter((s) => was.has(s.id) && was.get(s.id).sha256 !== lineHash(s)).map((s) => ({ n: s.n, id: s.id, text: s.text, ...(was.get(s.id).n !== s.n ? { wasNumber: was.get(s.id).n } : {}) }));
  const added = stops.filter((s) => !was.has(s.id)).map((s) => ({ n: s.n, id: s.id, text: s.text }));
  const removed = (approval.stops || []).filter((s) => !now.has(s.id)).map((s) => ({ n: s.n, id: s.id }));
  return { ok: false, reason: `the narration changed after it was approved by ${approval.approved_by} at ${approval.approved_at}`, changed, added, removed };
}

export function approvalLines(chk) {
  const L = [`  narration approval: ${chk.ok ? 'OK, ' : 'REFUSED, '}${chk.reason}`];
  for (const c of chk.changed) L.push(`    changed stop ${c.n} (${c.id})${c.wasNumber ? ` (was stop ${c.wasNumber})` : ''}: ${c.text}`);
  for (const c of chk.added) L.push(`    new stop ${c.n} (${c.id}): ${c.text}`);
  for (const c of chk.removed) L.push(`    removed stop ${c.n} (${c.id})`);
  if (!chk.ok && (chk.changed.length || chk.added.length || chk.removed.length)) L.push('    Read the human-readable file again (--stages narration-text writes it) and approve it again.');
  return L;
}
