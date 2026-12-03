// A minimal leveled logger on stderr (stdout belongs to the stdio transport). It never receives tool arguments: a planning input
// can describe a person's study, so call sites log only tool names, timings, sizes and error codes.
const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };

export function createLogger(level = 'info') {
  const max = LEVELS[level] ?? LEVELS.info;
  const out = (lv, msg, fields) => {
    if (LEVELS[lv] > max) return;
    const rec = { t: new Date().toISOString(), level: lv, msg };
    if (fields) for (const [k, v] of Object.entries(fields)) rec[k] = v;
    process.stderr.write(JSON.stringify(rec) + '\n');
  };
  return {
    error: (m, f) => out('error', m, f), warn: (m, f) => out('warn', m, f),
    info: (m, f) => out('info', m, f), debug: (m, f) => out('debug', m, f),
  };
}
