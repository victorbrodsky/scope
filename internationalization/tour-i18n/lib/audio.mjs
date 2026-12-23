// The audio stage: the English recipe of tour/rebuild-audio.py (trim, pads, one loudness normalization of the whole track,
// AAC and MP3 at 64 kb/s), the per-stop clips the tour plays (64 kb/s MP3 and AAC, cut from the normalized track, as the
// English clips in tour/audio-segments/small were made), and the measurements: durations, integrated loudness and true peak.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { run, sha256, round } from './common.mjs';

// The constants of tour/rebuild-audio.py (keep them equal: the English tour's timing and level come from them).
export const PADL = 0.12, PADR = 0.40, SR = 44100;
export const TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06:detection=rms:window=0.02,' +
  'areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08:detection=rms:window=0.02,areverse';
export const LOUDNORM = 'loudnorm=I=-16:TP=-1.5:LRA=11';
// The encodings of the deployed English files (measured with ffprobe: mono, 44.1 kHz; combined and per-stop files 64 kb/s;
// the "as heard" archive copies 128 kb/s, as rebuild-audio.py --export-clips writes them).
export const ENC = {
  m4a: ['-c:a', 'aac', '-b:a', '64k', '-movflags', '+faststart'],
  mp3: ['-c:a', 'libmp3lame', '-b:a', '64k'],
  mp3archive: ['-c:a', 'libmp3lame', '-b:a', '128k'],
};

const ff = (args) => run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args]);

export function duration(file) {
  const { stdout } = run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
  return parseFloat(stdout.trim());
}

export function probe(file) {
  const { stdout } = run('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,profile,sample_rate,channels,bit_rate:format=duration,bit_rate,format_name', '-of', 'json', file]);
  const j = JSON.parse(stdout);
  const s = (j.streams || [])[0] || {}, f = j.format || {};
  return { codec: s.codec_name, profile: s.profile, sampleRate: +s.sample_rate, channels: +s.channels, bitRate: +(s.bit_rate || f.bit_rate), duration: +f.duration, format: f.format_name };
}

// EBU R128 integrated loudness (LUFS), loudness range (LU) and true peak (dBTP) of a file.
export function loudness(file) {
  const { stderr } = run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { allowFail: false });
  const tail = stderr.slice(stderr.lastIndexOf('Summary:'));
  const num = (re) => { const m = re.exec(tail); return m ? parseFloat(m[1]) : NaN; };
  return { I: num(/I:\s+(-?[\d.]+|-inf)\s+LUFS/), LRA: num(/LRA:\s+(-?[\d.]+)\s+LU/), TP: num(/Peak:\s+(-?[\d.]+|-inf)\s+dBFS/) };
}

export function pyRound(x, d) {
  const f = 10 ** d, y = x * f, fl = Math.floor(y), diff = y - fl;
  if (diff === 0.5) return (fl % 2 === 0 ? fl : fl + 1) / f;
  return Number(x.toFixed(d));
}

export function median(xs) { const a = xs.filter(Number.isFinite).slice().sort((x, y) => x - y); if (!a.length) return NaN; const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }

// Build the tour audio of one language from its original clips (in tour order).
//   clips: [{ n, id, file }]      originals: folder holding clip.file for every clip
//   outDir: where scope-tour.m4a / .mp3 and <clipSub>/{mp3,m4a}/NN-id.* go;  workDir: the archive copies and the report
//   gain: 'auto' (a clip whose loudness differs from the median of the language's clips by more than tolerance LU gets a static
//         gain to the median before the whole track is normalized) | 'off' (the English recipe exactly)
export function buildAudio({ clips, originals, outDir, clipSub, workDir, gain = 'auto', tolerance = 1.5, names = { m4a: 'scope-tour.m4a', mp3: 'scope-tour.mp3' } }) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tour-i18n-audio-'));
  try {
    ff(['-f', 'lavfi', '-i', `anullsrc=r=${SR}:cl=mono`, '-t', String(PADL), '-c:a', 'pcm_s16le', `${tmp}/padl.wav`]);
    ff(['-f', 'lavfi', '-i', `anullsrc=r=${SR}:cl=mono`, '-t', String(PADR), '-c:a', 'pcm_s16le', `${tmp}/padr.wav`]);
    // 1. trim every clip (the English filter), measure it
    const per = clips.map((c, k) => {
      const src = path.join(originals, c.file);
      if (!fs.existsSync(src)) throw new Error('missing clip ' + src);
      const w = `${tmp}/c${String(k).padStart(3, '0')}.wav`;
      ff(['-i', src, '-af', TRIM, '-ar', String(SR), '-ac', '1', '-c:a', 'pcm_s16le', w]);
      const d = duration(w);
      if (!(d > 0.2)) throw new Error(`clip ${c.file}: ${d} s after trimming (silent or broken file)`);
      return { ...c, wav: w, raw: d, generatedSeconds: pyRound(duration(src), 2), trimmedSeconds: pyRound(d, 3), before: loudness(w) };
    });
    // 2. relative level: clips that stand out from the language's own median get a static gain (no change of length)
    const med = median(per.map((p) => p.before.I));
    for (const p of per) {
      p.gainDb = 0;
      if (gain === 'auto' && Number.isFinite(p.before.I) && Math.abs(p.before.I - med) > tolerance) {
        p.gainDb = round(med - p.before.I, 2);
        const g = p.wav.replace('.wav', '-g.wav');
        ff(['-i', p.wav, '-af', `volume=${p.gainDb}dB`, '-c:a', 'pcm_s16le', g]);
        p.wav = g;
      }
    }
    // 3. join with the English pauses; segment times exactly as rebuild-audio.py writes them
    const segs = {}; let t = 0; let list = '';
    for (const p of per) {
      list += `file 'padl.wav'\nfile '${path.basename(p.wav)}'\nfile 'padr.wav'\n`;
      segs[p.id] = [pyRound(t + PADL, 3), pyRound(t + PADL + p.raw, 3)];   // as rebuild-audio.py: unrounded running time
      t += PADL + p.raw + PADR;
    }
    fs.writeFileSync(`${tmp}/list.txt`, list);
    ff(['-f', 'concat', '-safe', '0', '-i', `${tmp}/list.txt`, '-af', LOUDNORM, '-ar', String(SR), '-c:a', 'pcm_s16le', `${tmp}/all.wav`]);
    fs.mkdirSync(outDir, { recursive: true });
    const m4a = path.join(outDir, names.m4a), mp3 = path.join(outDir, names.mp3);
    ff(['-i', `${tmp}/all.wav`, ...ENC.m4a, m4a]);
    ff(['-i', `${tmp}/all.wav`, ...ENC.mp3, mp3]);
    // 4. the per-stop clips the tour plays (cut from the normalized track: what a visitor hears), and the 128 kb/s archive copies
    const small = { mp3: path.join(outDir, clipSub, 'mp3'), m4a: path.join(outDir, clipSub, 'm4a') };
    const heard = path.join(workDir, 'as-heard');
    for (const d of [small.mp3, small.m4a, heard]) fs.mkdirSync(d, { recursive: true });
    const base = (c) => c.file.replace(/\.[^.]+$/, '');
    for (const p of per) {
      const [a, b] = segs[p.id];
      const asHeard = path.join(heard, base(p) + '.mp3');
      ff(['-ss', a.toFixed(3), '-to', b.toFixed(3), '-i', `${tmp}/all.wav`, ...ENC.mp3archive, asHeard]);   // rebuild-audio.py --export-clips
      const re = ['-i', asHeard, '-map_metadata', '-1', '-ac', '1', '-ar', String(SR)];                     // update_tour_stop49.py
      ff([...re, ...ENC.mp3, path.join(small.mp3, base(p) + '.mp3')]);
      ff([...re, ...ENC.m4a, path.join(small.m4a, base(p) + '.m4a')]);
    }
    const total = pyRound(t, 2);
    return { per, segs, total, median: med, files: { m4a, mp3, small } };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// The cache tags the tour appends to its audio addresses (?v=): as rebuild-audio.py (combined files) and
// stamp-clip-versions.py (per-stop clips: sha256 of the m4a bytes followed by the mp3 bytes) compute them.
export function fileTag(p) { return sha256(fs.readFileSync(p)).slice(0, 10); }
export function clipTag(m4a, mp3) { return sha256(Buffer.concat([fs.readFileSync(m4a), fs.readFileSync(mp3)])).slice(0, 10); }

// Loudness and duration of every per-stop clip of a language against the English clips (the reference level).
export function levelReport({ clips, smallDir, englishSmallDir, englishCombined, combined, tolerance = 1.5, tpMax = -1.0 }) {
  const rows = clips.map((c) => {
    const b = c.file.replace(/\.[^.]+$/, '');
    const f = path.join(smallDir, 'mp3', b + '.mp3');
    const L = loudness(f), d = duration(f);
    let en = null;
    if (englishSmallDir) {
      const ef = path.join(englishSmallDir, 'mp3', b + '.mp3');
      if (fs.existsSync(ef)) en = { ...loudness(ef), seconds: round(duration(ef), 3) };
    }
    return { n: c.n, id: c.id, seconds: round(d, 3), I: L.I, TP: L.TP, LRA: L.LRA, en };
  });
  const enMed = median(rows.map((r) => r.en && r.en.I));
  const med = median(rows.map((r) => r.I));
  const enRange = rows.filter((r) => r.en).map((r) => r.en.I);
  const lo = Math.min(...enRange), hi = Math.max(...enRange);
  for (const r of rows) {
    r.flags = [];
    if (Number.isFinite(enMed) && Math.abs(r.I - enMed) > tolerance && (r.I < lo - 0.5 || r.I > hi + 0.5)) r.flags.push(`level ${r.I} LUFS outside the English range ${lo} to ${hi} LUFS`);
    if (r.TP > tpMax) r.flags.push(`true peak ${r.TP} dBTP above ${tpMax} dBTP`);
  }
  const comb = combined ? { lang: { m4a: loudness(combined.m4a), mp3: loudness(combined.mp3) } } : null;
  if (comb && englishCombined) comb.en = { m4a: loudness(englishCombined.m4a), mp3: loudness(englishCombined.mp3) };
  return { tolerance, tpMax, englishMedianI: enMed, englishRangeI: [lo, hi], medianI: med, deltaMedianLU: round(med - enMed, 2), rows, combined: comb };
}
