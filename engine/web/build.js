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
// "regret": true on a scene -> after its line is spoken, the picture slowly goes grey with a soft vignette
// (the pause before "Khair..."); the next scene should start with a hard cut ("tr": "cut" on this one).
function regretBeat(ctx, t, from) {
  const q = clamp((t - from) / .35); if (q <= 0) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = q * .85; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = q;
  const g = ctx.createRadialGradient(540, 860, 300, 540, 860, 1150); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,10,25,.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
// the side swipe is only for going from the board to the stick figures; board to board stays still, except when a side-line ends and the position jumps back to the game
const PLAIN = t => /^board_/.test(t) || t === 'bigword', swipe = (a, b) => PLAIN(a.type) && (!PLAIN(b.type) || (!!a.uci && !b.uci));
// "notation": [...] in an episode (one entry per move) -> the move just played is written small between the title and the board
function notationChip(ctx, S, type) {
  if (!EP.notation || S.p.uci || stampDown(S) || !/^board_(seq|move)$/.test(type)) return;
  const st = type === 'board_seq' ? SCENES.board_seq.steps(S) : [{ ply: S.p.ply, land: SCENES.board_move.times(S).land }];
  const last = st.filter(q => S.t >= q.land).pop(), n = last ? last.ply : st[0].ply - 1;
  if (EP.notation[n]) text(ctx, EP.notation[n], 540, 288, 46, '#fff', INK, 8, 'Poppins', 700);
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
    SHOTS.push({ start: it.start, end, tr: it.sc.tr || (n + 1 < list.length && swipe(it.sc, list[n + 1].sc) ? 'whip' : 'cut'), type: it.sc.type,
      draw(ctx, lt, t) { S.lt = lt; S.t = t; window.NOW_T = t; BOARD_FLIP = it.sc.flip ?? (EP.pov === 'black'); def.draw(ctx, S); notationChip(ctx, S, it.sc.type); if (it.sc.regret) regretBeat(ctx, t, LINES[it.i].end); } });
    try { (def.cues ? def.cues(S) : []).forEach(c => CUES.push(c)); } catch (e) { BUILD_ERRORS.push(`cues ${it.sc.type}: ${e.message}`); }
    if (n > 0 && SHOTS[n - 1].tr === 'whip') CUES.push(['whoosh', it.start - .2, .22]);
  });
})();
