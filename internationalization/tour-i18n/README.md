# S.C.O.P.E. guided tour in other languages (tour-i18n)

This folder makes the guided tour of the calculator in any of the 27 languages of the site (English and the 26 of #748). For each language it writes:
- the start dialog, the tour's buttons and every tooltip, translated;
- the narration, rewritten for text-to-speech (tone, pauses, pronunciation, punctuation);
- a plain text of that narration, one line per stop, for the owner to read before any audio is made;
- the narration audio (ElevenLabs `eleven_v4`), trimmed, levelled, encoded and timed exactly as the English audio. Through the API it is made only for a narration the owner has approved;
- the files the tour engine reads.

The folder works on copies only, like `../scripts-v2/`, and is not committed. It changes nothing in the repository.

**Contents:**

| Path | What it is |
|---|---|
| `tour-i18n.mjs` | The pipeline. |
| `generate-approved-audio.mjs` | The audio workflow: approve a language's narration, then the voice test, then the full run in the chosen voice. It prices every job before any request. |
| `lib/` | Its stages: `translate.mjs` (model calls and checks, the tag rules included), `tts.mjs` (speech routes), `audio.mjs` (the English audio recipe and the measurements), `outputs.mjs` (sheet, tour files, report, the staleness of existing outputs), `narration.mjs` (the human-readable narration and its approval), `fingerprint.mjs` (the English files' fingerprint), `scripts.mjs` (the language table and termbases of `../scripts-v2/`), `common.mjs`. |
| `config/languages.json` | Per language: the default voice and its alternates, the language code sent to ElevenLabs, length ranges, the stand-in voice, pronunciation rules. Also the credit rate measured for `eleven_v4`. |
| `prompts/` | The two system prompts: on-screen text, and narration. |
| `patch-english-tour/patch-tour-engine.mjs` | The one change the English tour files need (the engine), tested on copies. |
| `tests/` | Checks without a browser (engine helpers, validators, tags, fingerprint, narration text, scripts-v2, the API route and the approved audio against a local stand-in server) and the browser check. |
| `progress-2026-12-18.md` | The log of the changes of 2026-12-18. The previous version of the folder is `../tour-i18n.bak-2026-12-18/`. |

## Requirements

- **Node 20 or later** (Node 24 was used).
- **ffmpeg and ffprobe** on the PATH.
- **The Claude Code CLI** (`claude`) for the translation. It runs headless on the account's plan, with no tools, no MCP servers and no project files, as `../scripts-v2/translate.mjs` does.
- **`../scripts-v2/` next to this folder** (the page-translation scripts; `../scripts-v1/` is used only when `scripts-v2` is absent, and the run's first line says which one it read):
  - `lib/langs.mjs`, the language table of the site build (path, `<html lang>`, variant, script, and the English name `enName`);
  - `termbase/<lang>.json`, the terminology base (Spanish today; Italian, French and Japanese are being written). Its `resources.labels` are labels the builder rewrites on the whole page (Spanish: "95% UI" becomes "II 95%"). The tour follows them: the tooltips get the page's form at the json stage, and the engine looks for the glossary entry under it.
  - One folder serves the whole run. A language whose termbase that folder lacks gets none (a warning), never the other folder's.
- **For the speech, one of the following:**
  - an ElevenLabs API key in `ELEVENLABS_API_KEY` or in the file `~/.config/elevenlabs/api_key`. It is read, never printed, never written;
  - or clips generated elsewhere (the import route below).
- **macOS `say`:** only for the offline stand-in.
- **Playwright:** only for `tests/tour-browser-check.cjs` (`NODE_PATH=<repo>/test-suite/node_modules`).

## Quick start

```bash
cd internationalization/tour-i18n
T=<repo>/tour                          # the English tour files
W=<repo-main>/development-notes/internationalization

# 1. What would one language, or all of them, cost? (no model call, no speech)
node tour-i18n.mjs --input $T --output $W/es/tour --lang es --estimate
node tour-i18n.mjs --input $T --output $W/tour-all --generateAllLanguages --estimate

# 2. Translate, and write the text the owner reads (human-readable-narration.es.txt); no audio yet
node tour-i18n.mjs --input $T --output $W/es/tour --lang es --stages translate,sheet,narration-text \
     --page-tm $W/es/es.tm.json --page-html $W/es/build/pathology-ai-sample-size-calculator.es.html

# 3. After reading the file: approve it, run the voice test, then the full run in the chosen voice (section "Approval before audio")
node generate-approved-audio.mjs --input $T --output $W/es/tour --approve es --by "<name>"
node generate-approved-audio.mjs --input $T --output $W/es/tour --lang es --voice-test
node generate-approved-audio.mjs --input $T --output $W/es/tour --lang es --voice es=<voice_id> --full

# 4. What is stale after the English changed, and why (changes nothing)
node tour-i18n.mjs --input $T --output $W/es/tour --lang es --stages translate --dry-run

# 5. English again (no translation; the English clips, imported)
node tour-i18n.mjs --input $T --output $W/en/tour --lang en --clips-dir <folder with 01-welcome.mp3 … 50-finish.mp3>
```

Several languages share one `--output` (`--lang it,fr,ja`, `{lang}` in a path names each language's own file), but one language per output folder is easier to read, listen to and review.

## The two speech routes (and the stand-in)

The English clips were generated in the Claude desktop app with the ElevenLabs connector, not with an API key. Both ways work for every language.

1. **The API route** (`--backend elevenlabs`, chosen automatically when a key exists).
   - **Only for an approved narration.** The speech stage refuses (exit code 5) when `i18n-work/<lang>/narration-approved.json` is missing, or when the narration changed after it was approved; it names the changed stops and sends no request. A voice test needs the approval too. Use `generate-approved-audio.mjs` (below), which also prices the whole job first.
   - Each clip is one request, `POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=mp3_44100_128`, with the body `{text, model_id: "eleven_v4", language_code}` and no voice settings.
   - Before the first request the script:
     - counts the characters of the clips to generate and refuses a job above `--max-chars` (default 20,000);
     - reads the account's remaining characters (`GET /v1/user/subscription`) and stops if they do not cover the job.
   - A request that gets 429 or a 5xx answer is retried up to three times; any other error stops the language.
   - `tts-manifest.json` records what made each clip (text, voice, model, format, language code, file hash), so an unchanged clip is never generated (or paid for) twice.

2. **The import route** (`--clips-dir <folder>`): for clips generated elsewhere.
   - A run with the sheet, narration-text or json stage writes `i18n-work/<lang>/generation-sheet.<lang>.md` (and `.json`), from the same renderer that the dry run compares with, so the sheets never lag the reviewed narration. It holds, for each clip:
     - the file name (`NN-id.mp3`);
     - the exact text to send, with its audio tags and IPA;
     - the voice id and its link, the model, the language code and the output format;
     - the owner's instruction for the tone.
   - Generate each line with those settings, for example in a Claude app chat with the ElevenLabs connector (the sheet gives a request to paste). Save every clip under its file name in one folder.
   - Then run the pipeline with `--clips-dir <folder>` (and `--clips-origin "how they were made"`, recorded in the narration spec). Every later stage runs on those clips: trimming, level checks and matching, encoding, durations and timestamps.
   - **Without a key and without `--clips-dir`,** the script translates, writes the sheet and stops with exit code 3, saying which two ways continue.

3. **The offline stand-in** (`--backend say`): macOS `say` (Spanish: Paulina), rendered to the same MP3 44.1 kHz 128 kb/s.
   - It exists only to test every stage after the speech without ElevenLabs.
   - Its files are labelled "OFFLINE STAND-IN" in `audio.voice`, in the narration spec and in the report.
   - They must be regenerated before anything is published.

## Checking the speech: speech-to-text through the connector

A narration is checked by a speech-to-text round trip: the clips are transcribed and each risky word (HER2, FDA, CAP, Q, JSON, SCOPE, κ, the assistants' names) is read back as it was meant (the language's `pronunciation` rules in `config/languages.json`).
- **The API key cannot do it.** The machine's ElevenLabs key has no `speech_to_text` permission, so `work-93.40/tour/scripts/stt.mjs` (`POST /v1/speech-to-text`, scribe_v1) answers `401 missing_permissions`. Either grant the key that permission in the ElevenLabs account (then `stt.mjs --lang xx <clips>` works as written), or use the connector.
- **The connector route** (what the 93.40 language runs used, de, uk, zh and the others):
  1. In a Claude session with the ElevenLabs connector, put the clips on a flow: `creative_create_asset_upload` with each file's name, MIME type (`audio/mpeg`) and exact byte size, a PUT of the bytes to the returned `upload_url`, then `creative_finalize_asset_upload` with the `asset_id` and the `flow_id`, which gives a `node_id`. Never paste the audio into the chat.
  2. `creative_transcribe_audio` with `connect_from` set to that node (model scribe; the language code of the tour), then poll `creative_get_flow_run_status` with the returned `flow_id` and session ids until `all_completed` (or `has_failures`). Do not repeat a transcription call to retry: each call is charged again.
  3. To save credits, concatenate the clips of a language into one or a few files first (`ffmpeg -i "concat:a.mp3|b.mp3|…" -c copy all.mp3`, in stop order) and read the transcript stop by stop; 93.40 measured about 450 to 700 credits for a whole narration.
  4. Keep the transcripts beside the language's work (for example `i18n-work/<lang>/stt/`) and note in the language's report which words were checked and how they were heard.
- **Cost.** The connector's `estimate_only` underestimates: for a 163 s file it said 55 credits and the run charged 898, about 5.5 credits per second of audio (measured on 2026-12-23: 898 credits for 163 s, 324 for 59 s, 128 for 23 s, 51 for 9 s). Plan round trips on concatenated files or short excerpts. The 93.40 runs of hi, ko and pt also went through the connector.
- **Cantonese.** Scribe returns `language_code` "zho" for Mandarin and Cantonese alike, so it cannot confirm that a take is Cantonese. The yue checks used a local Whisper large-v3 (faster-whisper on the CPU, a model download of about 3 GB, no credits), whose language identification separates yue from zh (`work-93.40/rr/new5b/yue/research/lid.py`, `lid2.py`).

## Parameters

| Parameter | Meaning |
|---|---|
| `--input DIR` | The English tour files: `scope-tour.json`, `scope-tour-narration.json`, `audio-segments/small/` (the level reference), `scope-tour.m4a` and `.mp3` (the combined reference), `scope-tour-script.md` (the measured full run, optional). The repository's `tour/`. |
| `--output DIR` | Where the language files go, laid out as they deploy into `tour/` (below), plus `i18n-work/<lang>/`. |
| `--lang CODES` | One or more of `en es de ja fr pt it sv no nl da he zh ms id th ru uk ko hi ar pl tr fa bn vi yue`, repeated or comma-separated. |
| `--generateAllLanguages` | All 27, English included. |
| `--backend elevenlabs\|say\|none` | The speech route (`none` reuses the originals already in `i18n-work/<lang>/originals`). |
| `--clips-dir DIR` | The import route; `{lang}` in DIR is replaced by each language code. |
| `--clips-origin TEXT` | How the imported clips were made (recorded). |
| `--voice LANG=ID` | A voice for one language (repeatable); defaults below. |
| `--model ID` | The speech model (default `eleven_v4`). |
| `--output-format F` | Default `mp3_44100_128`, the format of the English originals (MP3, 44.1 kHz, 128 kb/s, mono). |
| `--seed N` | Send seed N + n for clip n (default none, as the English clips; ElevenLabs does not guarantee determinism). |
| `--max-chars N` | Refuse a speech job above N characters in one run (default 20,000). |
| `--tts-concurrency N` | Parallel API requests (default 2). |
| `--say-voice LANG=NAME` | The macOS voice of the stand-in. |
| `--only-stops LIST` | Speech for these stops only (ids or numbers, e.g. `welcome,22,finish`): the voice test. Use a separate `--output` per voice; the later stages are skipped. |
| `--translator-model ID`, `--effort LEVEL` | The translation model (default `claude-opus-5-5`, effort `medium`). |
| `--termbase FILE` | Default `../scripts-v2/termbase/<lang>.json` (`../scripts-v1/` when `scripts-v2` is absent). |
| `--page-tm FILE` | The language's page translation memory. It gives the tooltips the page's own labels (the bold names of controls), and gives the demo preset's search text. |
| `--page-html FILE` | The built language page. It gives the demo preset's exact label (preferred to `--page-tm`). |
| `--force` | Retranslate and regenerate everything. |
| `--stages LIST` | Any of `translate,sheet,narration-text,tts,audio,json,report` (default: all, in this order), and `fingerprint` (run only when named: it records the English files' fingerprint in the state, for a state made before fingerprints existed, once the language is known to be current). |
| `--estimate` | Characters and cost per language, then stop. |
| `--dry-run` | Change nothing: no model call, no speech request, no file or folder written (not even the run record). It prints what each stage would do, what is stale and why (below), and the English files' changes since the recorded run. |
| `--level-gain auto\|off` | `auto` (default): a clip more than `--level-tolerance` LU (default 1.5) from the median of its language gets a static gain to the median before the whole track is normalized. `off`: the English recipe alone. |

**Exit codes:**
- 0: done;
- 1: a language failed;
- 2: wrong arguments, or English files that disagree;
- 3: stopped after the generation sheet (no key and no `--clips-dir`);
- 4: a speech job refused (above `--max-chars`, or above the account's remaining characters);
- 5: the ElevenLabs speech refused: the narration is not approved, or changed after its approval.

## What the pipeline does, stage by stage

1. **Check the English source.**
   - The narration spec and `scope-tour.json` must list the same stops in the same order.
   - Each stop's `narration` must equal its spec text, and its clip names must agree.
   - Otherwise the script stops and names each disagreement.
2. **translate.** Two model calls per language, each checked mechanically with one repair round for the items that fail. The checks were tested on the Spanish result and on 17 injected faults (`tests/test-validators.mjs`).
   - **On-screen text** (`prompts/tour-display.system.md`):
     - the input is the start dialog, the buttons, and every stop's title, text and tip;
     - it also gets the termbase, and the page's own labels for the controls the tooltips name, from `--page-tm`. Spanish: 27 labels, for example **Asistivo**, **Mínimo por clase**, **¡Muéstremelo!**. Only whole units of the page count. A first version also took a label from the start of a longer unit ("95% UI: …" gave "II 95%"), but the Spanish cards still print "95% UI". The screenshot of stop 22 showed the mismatch, and that lookup was removed;
     - checks: the same bold spans, the key caps (`[[Esc]]`), the placeholders `{n}` and `{total}`, the same numbers, the symbols in bold unchanged, no em-dash.
   - **Narration** (`prompts/tour-narration.system.md`), written against the translated tooltips, so that the listener hears the words they read. The prompt carries the owner's instruction verbatim:
     > "The tone of the narration should be natural, engaging, appropriately welcoming, professional and yet excited and have natural pauses, appropriately enunciating punctuation marks."

     It turns that instruction into rules a model can follow and a script can check:
     - **Tone:** carried by audio tags, which stay in English inside the translated text and are never translated. ElevenLabs' own Spanish examples write `[tired] Ha sido un día largo…`. Stop 1 opens with `[warmly]` and the last stop with `[excited]`. Other tags come from a short list (`[curious]`, `[confident]`, `[cheerfully]`, `[softly]`, `[short pause]`, `[pause]`), only where the tone changes (welcome, curiosity, confidence, excitement, a deliberate pause), at most six lines in all besides the first and the last.
     - **Where a tag stands** (owner's decision 5). The prompt asks the model to put each tag immediately before the words whose delivery it sets, following the language's own word order rather than the English position. The validator then rejects, with the reason sent back in the repair round:
       - a tag that is not on the list (a translated tag included);
       - more than one tag in a line (the first and last lines included);
       - a tag that is not at the start of the line or of a sentence or clause. The clause marks are `. , ; : ! ? …`, the CJK `。、，．！？；：`, the Arabic `، ؛ ؟` and the Devanagari `।`. In Thai a space also counts, because Thai separates clauses with spaces;
       - a tag that ends a line, or that comes before a number or a symbol. A Spanish `¡` or `¿` or an IPA spelling may follow a tag: they open the words it sets.
     - A line break inside a line is rejected too (one line per stop).
     - **Pauses and enunciation:** commas and periods for natural pauses, a colon after a section name for a short beat, an ellipsis for a deliberate pause. The language's own punctuation is used in full (Spanish ¡ and ¿).
     - **Sentences continued across two stops** stay paired: the first line ends with "…" and the next continues in lower case.
     - **Symbols:** no digits, %, +, −, dashes, parentheses or quotation marks, which voices skip or misread. Numbers are written in words with the language's agreement.
     - **The product name** is said as the English word "scope", written `/skoʊp/`. `eleven_v4` reads IPA between slashes (ElevenLabs' v4 prompting guide). It is never written S.C.O.P.E., which the voice spells out.
     - **Pronunciation:** each language's rules in `config/languages.json` (Spanish: IA, "her dos" for HER2, JSON, the letter Q as "cu").
     - **Length:** each line about the length of the English clip (±15%), since the whole tour should stay under five minutes.
     - **Flags:** the model lists every IPA spelling and doubtful word in `flags`, for the native listener.
   - **The words the tour looks for on the translated page** (`pageMatch`):
     - the demo preset's search text. Stop 2 types it; in Spanish "Algoritmo de próstata 01", read from the built page's own preset label;
     - the label of the glossary entry stop 34 opens, only if the page translates it (the Spanish page keeps "95% UI").
   - **A dry run of this stage** lists every display field and narration line a run would send, with its reason (new, the English changed, the tooltip's translation changed). For each it shows the previous and the current English. It says how many clips would follow if a rewritten line came back with other words.
   - **Every run** also checks the lines already in the state against the current checks (the tag rules included). It lists any failure, but never re-sends such a line on its own: a reviewer edits the state, or `--force` retranslates. It also reports tooltip bold spans that differ from the page's current label. That is a report only, because an inflected form is legitimate.
3. **sheet.** The generation sheet (above). The narration-text and json stages also refresh both sheets (`.md` and `.json`), and a dry run reports a sheet that is missing or differs from the current narration, titles or generation settings. Refresh the sheets before taking the import route.
3b. **narration-text.** `human-readable-narration.<lang>.txt` in the output folder, beside the tour files. It is written from the state alone, with no model call:
   - one line per stop, in tour order: the stop number, a period, a space, then exactly the text the speech stage sends, tags and IPA included (`1. [warmly] ¡Bienvenido a /skoʊp/! …`);
   - nothing else, UTF-8, a final newline;
   - the run prints every tagged line and the approval status.

   The owner reads this file before any audio is generated. The json stage writes it again, beside the tour files.
4. **tts.** One original clip per stop, `NN-id.mp3`, under `i18n-work/<lang>/originals/`. Through the API, only for an approved narration.
5. **audio.** The English recipe, constant for constant (`tour/rebuild-audio.py`, the per-stop clip recipe of #245, #687 and #729):
   - silence trimmed (`silenceremove`, RMS, -45 dB);
   - 0.12 s of silence before and 0.40 s after each clip, mono 44.1 kHz;
   - one loudness normalization of the whole track (`loudnorm=I=-16:TP=-1.5:LRA=11`);
   - `scope-tour.m4a` (AAC-LC 64 kb/s, faststart) and `scope-tour.mp3` (64 kb/s);
   - the per-stop clips: a 128 kb/s "as heard" cut, then MP3 64 kb/s and AAC 64 kb/s from it.

   Before the track normalization a clip that stands out from its language's median gets a static gain (`--level-gain`).
6. **json.**
   - `scope-tour.<lang>.json`: the English file's structure. It holds the translated texts, `lang`/`htmlLang`/`dir`, `pageMatch`, and the language's own `audio` block:
     - `sources` with `?v=` content tags;
     - `segments`, the start and end of every stop;
     - `clipDir` under `<lang>/`;
     - `clips`, and `clipVersions` (sha256 of m4a + mp3, as `stamp-clip-versions.py`);
     - `totalSeconds`.
   - `scope-tour.<lang>.js`: the same text for a calculator opened as a file.
   - The termbase's page labels (`resources.labels`) are applied to the on-screen text here, every occurrence, as the builder applies them to the page. The state keeps the translator's text; the narration is never changed by them.
   - `scope-tour-narration.<lang>.json`: the narration spec. It records the generation settings, the instruction, the pronunciation rules, the listening checks, and each clip's text, durations and segment.
   - `human-readable-narration.<lang>.txt` (as the narration-text stage writes it).
   - The segment times follow `rebuild-audio.py` exactly: the running time is kept unrounded, with Python's rounding.
7. **The start dialog's length statement.** "It takes just under five minutes" is checked against the language's measured run (its audio plus the English run's 11 s of scrolling). When the two fall in different half-minute bands, one short model call restates only that sentence. This happens once per measured length: the state records it. Spanish (5 min 40 s with the ElevenLabs clips): "Dura unos cinco minutos y medio". This is skipped for stand-in audio, whose length means nothing.
8. **report.** `i18n-work/<lang>/report.<lang>.md` and `.json`:
   - every stop's length against the English (flagged above 1.35 times);
   - every clip's integrated loudness and true peak (EBU R128, ffmpeg `ebur128`) against the English clips' median and range;
   - the combined tracks against the English ones;
   - the formats as ffprobe reads them;
   - the listening checks, and anything that failed a check;
   - **every tagged line** ("Audio tags"), with any tag check it fails.

**What a run leaves in `--output`** (the first block deploys into `tour/`, next to `scope-tour.js`):

```
scope-tour.<lang>.json            the tour text and timing of the language
scope-tour.<lang>.js              the same, for a calculator opened as a file
<lang>/scope-tour.m4a, .mp3       the combined narration (fallback)
<lang>/audio-segments/small/{mp3,m4a}/NN-id.*   the per-stop clips the tour plays
scope-tour-narration.<lang>.json  maintenance: the narration spec (not deployed, like the English one)
human-readable-narration.<lang>.txt  for the owner's review: one line per stop, exactly what is spoken (not deployed)
i18n-work/<lang>/                 maintenance: translation-state.json (with the English files' fingerprint), tts-manifest.json,
                                  narration-approved.json, originals/, as-heard/, generation-sheet.<lang>.md/.json,
                                  report.<lang>.md/.json, usage-tour-<lang>.jsonl
voice-test/<voice>/<lang>/        the voice test: 01-welcome.mp3, 22-totalCohort.mp3, 50-finish.mp3 and voice.json
                                  (its pipeline work folder is voice-test/<voice>/i18n-work/<lang>/)
```

For English the same files take the English names (`scope-tour.json`, `scope-tour.m4a`, `audio-segments/small/`).

## Keeping the languages in step with the English

`i18n-work/<lang>/translation-state.json` holds every translated field with the hash of its English text. Keep it with the language, in the repository once languages ship. A later run does only what changed:
- **An unchanged English text is never sent again.**
- **An edited English text** is sent with its previous English and translation, and the model edits only what changed.
- **A tooltip whose translation changed** has its narration line rewritten. Its neighbours go along, read-only, so that continued sentences stay whole.
- **Only clips whose text, voice or model changed are regenerated;** then the whole track is re-timed.
- **A reviewer's correction** goes in the state file with `"status": "reviewed"`. It is kept until its English changes.
- **Tested:** a one-field change re-sent one field and one narration line ($0.05); a run with nothing changed made no model call.
- **To see what is stale without changing anything:** `--stages translate --dry-run`. Besides the fields and lines (above), it compares the files the language already has with what a run would write:
  - the tour file's text and page words, without its audio block;
  - its clip map against the English;
  - the narration spec's lines;
  - the clips whose text, voice or model differs from the speech manifest. These are the only ones a speech run would regenerate, and the report says why for each;
  - the human-readable file and the approval.

### The English files' fingerprint (owner's decision 8)

The translation state also records, in `englishFingerprint`, every English tour file the pipeline reads:
- **The files:** `scope-tour.json`, `scope-tour-narration.json`, `scope-tour.src.js` and `scope-tour-script.md` when present, the combined tracks `scope-tour.m4a` and `.mp3`, and the 50 reference clips `audio-segments/small/mp3/NN-id.mp3`. That makes 56 files for the 93.39 tour.
- **For each file:** its SHA-256, its size and its modification time.
- **For the whole set:** one hash of the contents (`setHash`) and one of all the times (`timesHash`).

Every run, a dry run and `--estimate` included, compares the current files with that record and reports two things.

1. **Content changes.** These are authoritative: a file whose hash differs, a file added, or a file removed.
   - Each file is named with what depends on it. `scope-tour.json` feeds the on-screen text and the tour file; the narration spec feeds the narration, its clips and their order; `scope-tour-script.md` feeds the start dialog's length statement; the clips and the combined tracks feed the level report; `scope-tour.src.js` is the engine (re-run the engine patch and the browser check).
   - The run updates only what depends on them: the per-text hashes above decide which texts are sent, and the speech manifest decides which clips are made.
2. **Time outliers.** These are a warning only, not proof of a change. A checkout or a copy resets times without changing content, so the content hash decides. Each outlier is marked "content unchanged" or "content CHANGED". A file is an outlier when:
   - its time lies far from the median time of the set: more than 3 scaled MADs (1.4826 × the median absolute deviation) and more than one hour. The hour is a floor: after a checkout the times are equal, the MAD is 0, and the floor alone applies;
   - or it is newer than the recorded run.

**When the record is written.** A run that is not a dry run writes the current set after its translate stage, and after its json or report stage. `--stages fingerprint` writes it on its own: use it for a state made before fingerprints existed, once a dry run has shown that the language is current. English keeps no record (it is the source). A state without a record says so, and the per-text hashes still decide.

## Voices

The voice is a parameter (`--voice <lang>=<voice_id>`). The defaults in `config/languages.json` follow one rule: English keeps the English tour's voice; every other language gets a native female voice.

**Why native voices, and why female:**
- A native voice pronounces the language and its prosody best. The English voice is an American English professional clone (Jessica Anne Bogart, `lxYfHSkYm1EzQzGhdbfc`).
- A female voice stays close to the English one.

**How they were chosen** (on 2026-12-17, from the ElevenLabs voice library):
- filters: the language, female, sorted by use, with informative/educational or narration use;
- labels: set by the uploaders, so listen to a voice before a full run.

**Using the English voice:** the library lists it for 15 of the 26 languages (es, de, fr, pt, it, nl, no, zh, ru, uk, ko, hi, ar, pl, tr), as far as the library filter shows. In those languages it can be chosen for brand consistency: `--voice es=lxYfHSkYm1EzQzGhdbfc`.

| Code | Default voice (link) | Accent | Alternate |
|---|---|---|---|
| en | [Jessica Anne Bogart - Narration](https://elevenlabs.io/voices/lxYfHSkYm1EzQzGhdbfc) | American English | |
| es | [Lúminā - Clara & Natural](https://elevenlabs.io/voices/x5IDPSl4ZUbhosMmVFTk) | neutral Spanish | [Ninoska](https://elevenlabs.io/voices/zl1Ut8dvwcVSuQSB9XkG) (Latin American), [Lydia](https://elevenlabs.io/voices/SDVJaMLoJa7wc3s2sn7d) (Spain), [Isabel](https://elevenlabs.io/voices/rixsIpPlTphvsJd2mI03) (Mexican) |
| de | [Carla Blum](https://elevenlabs.io/voices/rKiu7lQ4c5P3az3745s3) | Standard German | [Lea Brandt](https://elevenlabs.io/voices/pMrwpTuGOma7Nubxs5jo) |
| ja | [Ayana](https://elevenlabs.io/voices/sMn4G4mQjSqzhvSaltjg) | Standard Japanese | [Saori](https://elevenlabs.io/voices/ozfS3gQtjFX3kQyJ12dX) |
| fr | [Claire Estelle](https://elevenlabs.io/voices/6vTyAgAT8PncODBcLjRf) | French (France) | [Anaïs](https://elevenlabs.io/voices/5OnMHwgTFgvPVwE8jP6B) |
| pt | [Amanda](https://elevenlabs.io/voices/WlyexGXUZChMcXINS0SV) | Brazilian | [Luciana Cadar](https://elevenlabs.io/voices/fUAUU80st9SqdYx319Zk), [Carla - Institutional](https://elevenlabs.io/voices/m151rjrbWXbBqyq56tly) |
| it | [Sara](https://elevenlabs.io/voices/uV2Bhcm1HwmAqPqkbjfl) | Italian | [LUNA](https://elevenlabs.io/voices/BZc8d1MPTdZkyGbE9Sin) |
| sv | [Malin](https://elevenlabs.io/voices/zyfJspwEDo0sxPeFmtsn) | Standard Swedish | [Annie Svensk](https://elevenlabs.io/voices/a2RZfOPKpyNO38vDv3DD) |
| no | [Kristine](https://elevenlabs.io/voices/MULNGIATG7qUsJ0Sjuhy) | Oslo | [Mia Starset](https://elevenlabs.io/voices/uNsWM1StCcpydKYOjKyu) |
| nl | [Leonie](https://elevenlabs.io/voices/7kJ33vnB1HkX76L4U5km) | Standard Dutch | [Ruth](https://elevenlabs.io/voices/YUdpWWny7k5yb4QCeweX) |
| da | [Camilla](https://elevenlabs.io/voices/4RklGmuxoAskAbGXplXN) | Danish | [Susan](https://elevenlabs.io/voices/dwnjYQ4toNcqZ7MYsbQA) |
| he | [Shani](https://elevenlabs.io/voices/nuuc5IxOF8nXjwigOQWK) | Standard Hebrew | [Sarah](https://elevenlabs.io/voices/PhPWomYAknMwwIN7FAh0) |
| zh | [Ladaisy](https://elevenlabs.io/voices/8RCmdqih4CKjJ7Bd3ZxT) | Standard Mandarin | [Alina P](https://elevenlabs.io/voices/WfA47nTEqsxcbtplkPLI) (Beijing) |
| ms | [Athira](https://elevenlabs.io/voices/BeIxObt4dYBRJLYoe1hU) | Standard Malay | [Aina](https://elevenlabs.io/voices/vzENlyfJ5X29uOlVQMWY) |
| id | [Livna](https://elevenlabs.io/voices/GdyFAZdMpKMBHw5pc1Bu) | Standard Indonesian | [Zaak](https://elevenlabs.io/voices/HnnPtoATgzx4ubChwm24) |
| th | [Nikita](https://elevenlabs.io/voices/8NwLQzLG93MiNxGxKyvC) | Standard Thai | [Mali](https://elevenlabs.io/voices/7XW5JhaNn90bnFojQ5DA) |
| ru | [Viktoriya Voloshina](https://elevenlabs.io/voices/xcVbjGhhLIoKi3va6mAe) | Standard Russian | [Olga Orlova](https://elevenlabs.io/voices/d60rsXo2p0OwikDR5bS7) |
| uk | [Solomiya Vitlitska](https://elevenlabs.io/voices/yMBZR4SLoc24wOJLWAB2) | Standard Ukrainian | [Yaroslava](https://elevenlabs.io/voices/0ZQZuw8Sn4cU0rN1Tm2K) |
| ko | [Jini](https://elevenlabs.io/voices/0oqpliV6dVSr9XomngOW) | Standard Korean | [Jian](https://elevenlabs.io/voices/KNy9usSxeZXzNA3l10Jy), [Mina](https://elevenlabs.io/voices/aiUUgjHa4mpHf6UenZuf), [Sori](https://elevenlabs.io/voices/DlU3oDWG5pC5PBITbfga) |
| hi | [Tisha K](https://elevenlabs.io/voices/wmIQDUiVl74MwMw9Rpag) | Standard Hindi | [Riya Rao](https://elevenlabs.io/voices/ZI6I4a3UGgs1DXxqWjBV) |
| ar | [Razan](https://elevenlabs.io/voices/EUojVLG1QfxaqqH4ce6s) | Modern Standard Arabic | [Habibah](https://elevenlabs.io/voices/w4LX7bK479eHGM1k15Em), [Zagu](https://elevenlabs.io/voices/XqBsupHsDWDlQoYIcsuE) |
| pl | [Arleta](https://elevenlabs.io/voices/F9eb9uZYeJuHuO7Uvs1R) | Standard Polish | [Iwona Kowalska](https://elevenlabs.io/voices/74Aolxyv6bUq7ZAIooY5) |
| tr | [Burcu](https://elevenlabs.io/voices/ZgndNiUCwSn9oAFrs6rJ) | Istanbul | [Nazlı](https://elevenlabs.io/voices/I8PntRGWO35zIGM4lnWO) |
| fa | [Sara](https://elevenlabs.io/voices/RBEKbcQ62sKk2tsmPsAU) | Tehran | [Mitra](https://elevenlabs.io/voices/01Hje9fLgarTAqnLKNEK) |
| bn | [Israt](https://elevenlabs.io/voices/bAflOx3qWJ0dSskWpOUH) | Standard Bengali | [Snigdha](https://elevenlabs.io/voices/qnyWNS4pVQMSNsNO73mH) (Bangladesh) |
| vi | [Nhu](https://elevenlabs.io/voices/A5w1fw5x0uXded1LDvZp) | Hanoi | [Mai Anh](https://elevenlabs.io/voices/Hq7udsaTAvCBrAg8DSP2) |
| yue | [Ella](https://elevenlabs.io/voices/zKFoYl8cbmNOV24Pd47z) | Hong Kong Cantonese | [Cathy](https://elevenlabs.io/voices/pyCpQJNpFBywhVAwOzn6), [Chloe Chan](https://elevenlabs.io/voices/n4xdXKggn5lFcXFYE4TA) |

**Weak spots:**
- **Bengali:** no female library voice is labelled for educational use; Israt is young and storytelling-oriented.
- **Cantonese:** the API's `language_code` is ISO 639-1, which has no Cantonese code. `yue` is sent, and the API ignores a code it does not support, so the first take must be checked.
- **Cantonese reading of written Chinese (measured 2026-12-23):** the Hong Kong page is standard written Chinese (owner, #790) and the tour is a Cantonese reading of it. eleven_v4 is the only model that speaks Cantonese here, and it reads written Chinese partly colloquially: it substitutes spoken function words (Ella: 它 -> 佢, 在 -> 喺, 和 -> 同, 很 -> 好; Cathy also 告訴您 -> 話你聽, 多少 -> 幾多, 一起 -> 一齊, 看看 -> 睇下). Ella gave the most literal reading of the eleven_v4 Cantonese voices tested and is the default. eleven_multilingual_v2 with the library's Hong Kong voices (Stephanie, Nina) reads Mandarin (二十一 heard as 而是一) and speaks audio tags as words; eleven_v3 refuses `language_code` yue. The test sentence was 二十一位學生在六月一日入學，肉類和日用品都很貴。 plus stops 1 and 22, with the macOS voices Sinji (Cantonese, a literal reading) and Ladaisy (Mandarin) as controls.

**Choosing a voice:** generate three lines (stops 1, 22 and 50) with the default voice and every alternate of `config/languages.json` (for Spanish the alternates include the English voice). A native listener picks one. Run it with `generate-approved-audio.mjs --voice-test` (next section). It copies the state and the approval into each voice's folder and calls `tour-i18n.mjs --only-stops` there. The chosen voice is then passed to the full run (`--voice <lang>=<id>`) or written into `config/languages.json`.

## Approval before audio (`generate-approved-audio.mjs`)

**What the owner approves** is exactly the text of `human-readable-narration.<lang>.txt`.
- The approval is the file `i18n-work/<lang>/narration-approved.json`, holding `{ approved_by, approved_at, narration_sha256 }` plus each stop's own hash, so that a later change can be named.
- `narration_sha256` is the SHA-256 of that text.
- The approval is made with `--approve <lang> --by "<name>"`, from the current text. It refuses:
  - when the file does not exist (write it with `--stages narration-text` and read it first);
  - when the file differs from the current narration (the state changed after the file was written);
  - when a line fails the mechanical checks, unless `--despite-checks` is given, which records the failures in the approval.

**Refusal.** A narration changed after its approval is refused, by this script and by `tour-i18n.mjs` itself (exit code 5).
- The changed, added or removed stops are named, and no request is sent.
- The fix: write the file again, read it again, approve it again.

**Order:**
1. **The voice test.** Stops 1, 22 and 50 in the default voice and in every alternate voice of `config/languages.json`, written to `voice-test/<voice>/<lang>/` (three clips and `voice.json`, which gives the `--voice` argument to choose it).
2. **The full run,** once a voice is chosen: `--voice <lang>=<id> --full`. It makes every clip in that voice, then runs the audio, json and report stages.
   - A voice-test clip of the chosen voice, with the same text and model, is reused, not paid for again.
   - The start dialog's length statement is checked only by a run with the translate stage. Afterwards, run `tour-i18n.mjs --stages translate,json --backend none`: it calls the model only for that one sentence, and only when the measured length needs it.

**Spending.** Before any request, the script:
- prints each job's clips, characters and credits, and the total. The credits are shown twice: at most one per character, the bound the checks use, and the rate measured for `eleven_v4` (0.44 per character, in `config/languages.json`);
- stops if the total exceeds `--max-chars` (default 20,000; it counts all languages and voices of the call). This check comes first, with no request at all;
- reads the account's remaining credits (`GET /v1/user/subscription`, a free read) and stops if the job could exceed them;
- with `--dry-run`, or with no `--voice-test` and no `--full` (the status mode), stops after the plan and the account read.

Each `tour-i18n.mjs` run it starts repeats the character and account checks. The speech manifest makes sure an unchanged clip is never made, or paid for, twice.

**The key** is read only from `ELEVENLABS_API_KEY` or `~/.config/elevenlabs/api_key`. It is never printed, copied or written; the test checks every output and every file written.

**Italian, French and Japanese** (after their translation and narration-text runs; one output folder for the three):

```bash
T=<repo>/tour; O=<repo-main>/development-notes/internationalization/tour-it-fr-ja
node tour-i18n.mjs --input $T --output $O --lang it,fr,ja --stages translate,sheet,narration-text --page-tm "<folder>/{lang}.tm.json"
#    read $O/human-readable-narration.it.txt, .fr.txt, .ja.txt
node generate-approved-audio.mjs --input $T --output $O --approve it,fr,ja --by "<name>"
node generate-approved-audio.mjs --input $T --output $O --lang it,fr,ja                      # status: approvals and cost, no request
node generate-approved-audio.mjs --input $T --output $O --lang it,fr,ja --voice-test         # 2 voices × 3 stops per language
#    listen to $O/voice-test/<voice>/<lang>/*.mp3; each voice.json gives the --voice argument
node generate-approved-audio.mjs --input $T --output $O --lang it,fr,ja --full \
     --voice it=<id> --voice fr=<id> --voice ja=<id> --max-chars 20000
```

**Exit codes:**
- 0: done;
- 1: a run failed;
- 2: wrong arguments (for example `--full` without a chosen voice);
- 4: refused for spending (above `--max-chars` or the account's credits);
- 5: refused: not approved, or changed after approval.

## The cost of a language

**Speech:**
- **English:** 3,617 characters.
- **Spanish:** 4,310 characters, measured on the translated narration. That is about $0.34 at the API price of $0.08 per 1,000 characters (`eleven_v4`; ElevenLabs' API pricing page).
  - On a subscription plan the credits follow the plan's rate per character, which the pricing page does not state for `eleven_v4`.
  - Measured on 2026-12-17 (Creator plan): the 50 Spanish clips were charged 1,896 credits for 4,310 characters (0.44 per character). That is the sum of the responses' `character-cost` headers, and the account's count rose by the same amount.
- **All 26 languages:** about 95,000 characters with the estimates of `config/languages.json` (`--estimate` prints each). That is about $7.60 at the API price.
- **Re-takes** add to this. Budget about 20% for the clips a listener rejects.

**Translation:** measured for Spanish, through `claude -p` at effort medium.
- 2 calls, 15,000 output tokens, about $0.45 at API list price, about 2 minutes. The tour is about 14,000 characters of English.
- An update costs only its changed fields.

## The English tour files: one engine change

The pipeline writes only new files. The English tour keeps working unchanged until the engine is changed.

**What the engine does today:**
- It always reads `scope-tour.json`.
- It finds three things on the page by their English text: the preset name it types, the "Required" label of the Limited-sample card, and the "95% UI" glossary entry.
- It reads the power with an English number pattern.

**What `patch-english-tour/patch-tour-engine.mjs` changes,** in `scope-tour.src.js`, then re-minified with terser 5.51.2:
- **The language file.** The engine reads `scope-tour.<lang>.json` when the page's `<html lang>` names another language. English stays the fallback.
- **file:// copies.** It reads `scope-tour.<lang>.js` in a calculator opened as a file.
- **The translated page.** It finds the three things on the translated page, and reads numbers in any language's format.
- **Not touched:** the tooltip-positioning code and the built-in English copy. The script checks both are byte-identical.

The script's header lists each change. Run it on a copy:

```bash
node patch-english-tour/patch-tour-engine.mjs --tour <repo>/tour --out <new folder>    # or --in-place on a release branch
```

The checks are in `tests/` (below).

**The audio notice (a second engine change, `../tour-audio-toast/`).** When a narrated tour cannot play its narration (the audio files missing or undecodable, playback refused, a clip failing at a stop, a text-only language), the tour goes on silently on its timed path and shows a two-second notice, `ui.audioUnavailable` ("Audio content is not available."). `patch-tour-audio-toast.mjs` adds it to the engine and to the English `scope-tour.json`, in either order with `patch-tour-engine.mjs`. Since it is an ordinary interface string of `scope-tour.json`, this pipeline translates it like the others: the next translate stage of a language sends that one field (`display text: 135 fields, 1 to translate`). Spanish, Italian, French and Japanese have it already, written natively, as reviewed entries of their translation states (`add-notice-to-language-tour.mjs --state`), so the model is not called for them.

**The language menu (a third engine change, `../tour-language-menu/`).** The start dialog lists the languages the calculator reaches (the language selector's `window.ScopeLanguages`) and opens the chosen one on the same dialog. Its name is `modal.language` ("Language"), an ordinary start-dialog string of `scope-tour.json` that this pipeline translates like the others (`display text: 136 fields`). Spanish, Italian, French and Japanese have it already, written natively, as reviewed entries of their translation states (`add-language-label.mjs --state`). The endonyms in the menu come from the calculator's own language table, not from the tour files.

## Tests

```bash
S=<output>/i18n-work/es/translation-state.json
node tests/test-engine-helpers.mjs <repo>/tour <patched tour folder>          # no browser: 8 checks
node tests/test-validators.mjs <repo>/tour $S es                              # no browser: 20 checks
node tests/test-elevenlabs-mock.mjs <repo>/tour $S <scratch>                  # the API route against a local stand-in server
                                                                              # (fake key, no credit spent): 9 checks
node tests/test-scripts-v2.mjs <repo>/tour $S <scratch>                       # scripts-v2, the v1 fallback, the page labels: 19 checks
node tests/test-fingerprint.mjs <repo>/tour $S <scratch>                      # the English files' fingerprint: 21 checks
node tests/test-tags.mjs <repo>/tour $S <scratch>                             # the tag rules, the prompt, the repair round: 28 checks
node tests/test-narration-text.mjs <repo>/tour <Spanish output folder> <scratch>   # the human-readable narration: 15 checks
node tests/test-approved-audio.mjs <repo>/tour $S <scratch>                   # approval, voice test, full run, spending: 27 checks
NODE_PATH=<repo>/test-suite/node_modules node tests/tour-browser-check.cjs --lang <es|it|fr|ja|...> \
  --en-page <repo>/index.html --lang-page <the language's index.html> --tour <repo>/tour --patched <patched tour folder> \
  --lang-out <output folder of the language> --work <scratch folder> --manual <repo>/manual --notes <repo>/scope-release-notes.json \
  [--languages <the site's languages.json>] [--parts A,B,C,D]
# any language since 2026-12-20 (was Spanish only; --es-page still works); --languages makes the language selector, and the tour's
# language stop, show in the small test site
```

**How the tests added on 2026-12-18 stay safe** (`tests/helpers.mjs`):
- **No credit is spent.** Every child run points at a local stand-in ElevenLabs server (`ELEVENLABS_API_BASE`) with a fake key, and its `HOME` is a scratch folder, so the real key file cannot be read.
- **No model is called.** A stand-in `claude`, first on the `PATH`, records every call: the tag test uses it to drive a repair round, and the other tests check that it was never called.
- **The English tour folder and the Spanish output are only read.** The tests work on copies and check that the originals are unchanged.
- **The mock test since the approval gate.** `test-elevenlabs-mock.mjs` first writes and approves the narration, and approves it again after it changes a line in its last step. Its nine checks are unchanged.

**What the browser check covers:**
- English, original against patched engine: the same requests, dialog, stops, positions, page actions and narrated timing.
- A language's tour end to end (`--lang`, default es), with screenshots, the language stop among them.
- The English fallback when a language file is missing.
- A Spanish `file://` copy.

Do not start it while the regression suites run (`ps -eo command | grep -E "parrun(_reg)?\.js"`).

**Results on 2026-12-17** (logs and screenshots in `development-notes/internationalization/es/tour/verify/`):
- **Spanish:** 17 of 17 checks.
- **English, original against patched engine:** everything matched apart from one stop ("Review before you share"). Its tooltip takes one of two heights depending on which run comes first, with either engine; two runs of the original engine differ the same way. Use `--first patched` to swap the order.
- **The repository's 16 tour tests** (EA195 … EA655) pass on a copy whose `tour/` holds the patched engine: 251 checks.

**Results on 2026-12-18** (the changes of that day; no ElevenLabs generation, no model call):
- Every test passed: test-validators 20/20, test-engine-helpers 8/8, test-elevenlabs-mock 9/9, test-scripts-v2 19/19, test-fingerprint 21/21, test-tags 28/28, test-narration-text 15/15, test-approved-audio 27/27.
- **Spanish against the 93.39 English tour.** The run was made in a copy, `development-notes/internationalization/93.39/es-tour/`; its logs are in `staleness-93.39/`.
  - **Nothing is stale from the English.** None of the 134 on-screen fields or 50 narration lines needs retranslating, and no clip would be regenerated. The Spanish was made from the same 93.39 `tour/` files, which have not changed since 2026-12-13.
  - **Stale against a page built with the scripts-v2 termbase** (its `resources.labels`, "95% UI" → "II 95%"):
    - stop 22's tooltip says **95% UI** where that page prints **II 95%**;
    - `pageMatch.glossEntryLabel` must be "II 95%".

    Both are on-screen only. A run of `--backend none --stages translate,audio,json,report` writes them:
    - the translate stage has nothing to send, and only works out the page words;
    - the audio is rebuilt from the clips already made.

    Checked on a scratch copy: no model call, the audio block byte-identical, and only those two fields changed.
  - With the 93.39 page memory, the tooltips' 28 page labels all match, and the demo preset's search text is unchanged.
  - `human-readable-narration.es.txt` was written there. The Spanish narration is not approved yet.

**Regenerating English from its ElevenLabs originals** (`--lang en --clips-dir <the originals of scope-tour-audio-clips.zip>`) proves that the audio stage is the English one:
- `scope-tour.m4a` and `scope-tour.mp3` came out byte-identical to the deployed files;
- every segment time and the total matched;
- the per-stop clips last exactly as long. They are byte-identical where the deployed clip was made with today's ffmpeg (stops 11, 36 and 49); older encoders made the others.

## A language before its audio: the text-only tour file

**When it applies.** The narration waits for a person's approval (`generate-approved-audio.mjs`), so a new language has text but no clips. In that case `--backend none --stages json` writes a text-only `scope-tour.<lang>.json` and `.js`, plus the human-readable narration.

**Why its audio block is empty on purpose.** The engine merges a language file's `audio` over the English one (`mergeContent`). A file without its own block would play the English narration under the language's text. The empty block (`sources: []`, `clips: {}`, `segments: {}`, `textOnly: true`) makes the engine:
- grey the sound;
- run the tour timed and silent;
- fetch no audio;
- show the audio notice (`ui.audioUnavailable`, in the language) for two seconds when a person starts the narrated tour.

**The check:** `tests/text-only-tour-check.cjs <site folder holding scope/> <lang>`, over http. Italian, French and Japanese each pass 6/6.

**Afterwards.** Once the audio is made, the json stage writes the full file over the text-only one.
