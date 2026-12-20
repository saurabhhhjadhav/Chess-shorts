// Builds SHOTS from the episode (data/episode.js -> EP) and the voice timing (data/timing.js -> WORDS, LINES, END).
// Each line's scenes start at the line (or at `"from": "<word>"`) and run until the next scene starts.
const LS = LINES.map(l => l.start), LD = LINES.map(l => l.end - l.start);
const normW = w => w.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '');
function wordTime(line, word, which = 's') {
  const target = normW(word); if (!target) return null;
  const ws = WORDS.filter(w => w.line === line);
  const hit = ws.find(w => normW(w.w) === target) || ws.find(w => normW(w.w).startsWith(target));
  return hit ? hit[which] : null;
}
const SHOTS = []; window.CUES = []; window.BUILD_ERRORS = [];
(function build() {
  const list = [];
  EP.lines.forEach((ln, i) => (ln.scenes || []).forEach((sc, k) => {
    let start = LS[i];
    if (sc.from != null) { const w = typeof sc.from === 'number' ? LS[i] + sc.from * LD[i] : wordTime(i, sc.from); if (w == null) BUILD_ERRORS.push(`line ${i}: scene "${sc.type}" from "${sc.from}" not found`); else start = w - .12; }
    if (!SCENES[sc.type]) BUILD_ERRORS.push(`line ${i}: unknown scene type "${sc.type}"`);
    list.push({ i, k, sc, start: Math.max(0, start) });
  }));
  list.sort((a, b) => a.start - b.start);
  if (list.length && list[0].start > 0) list[0].start = 0;
  list.forEach((it, n) => {
    const end = n + 1 < list.length ? list[n + 1].start : END;
    const def = SCENES[it.sc.type] || SCENES.bigword;
    const S = { p: it.sc, t0: it.start, d: end - it.start, line: it.i, lt: 0, t: 0, pos: posAfter };
    S.at = (spec, dflt) => {
      if (spec == null) return dflt == null ? null : S.t0 + dflt * S.d;
      if (typeof spec === 'number') return S.t0 + spec * S.d;
      const w = wordTime(it.i, spec); if (w == null) { BUILD_ERRORS.push(`line ${it.i}: word "${spec}" not found`); return S.t0 + (dflt ?? .5) * S.d; } return w;
    };
    SHOTS.push({ start: it.start, end, tr: it.sc.tr || (n + 1 < list.length ? 'whip' : 'cut'), type: it.sc.type,
      draw(ctx, lt, t) { S.lt = lt; S.t = t; def.draw(ctx, S); } });
    try { (def.cues ? def.cues(S) : []).forEach(c => CUES.push(c)); } catch (e) { BUILD_ERRORS.push(`cues ${it.sc.type}: ${e.message}`); }
    if (n > 0) CUES.push(['whoosh', it.start - .2, .22]);
  });
})();
