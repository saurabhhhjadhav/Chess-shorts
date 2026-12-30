// =====================================================================================
//  Scene library. Every scene in an episode JSON names one of these types.
//  A scene draws with draw(ctx, S) where S gives:
//    S.lt  time inside the scene (s)        S.t   global time (s)       S.d  scene length (s)
//    S.p   the scene's params from the JSON  S.at(spec, def)  -> global time of a word, a fraction or the default
//    S.pos(n)  board position after n plies of EP.moves
//  cues(S) returns the sound cues [[name, time, gain]] (see pipeline/mix.py for the names).
// =====================================================================================
const HERO = { cols: PAL.green, hat: 'none', belt: false };
const DOST = { cols: PAL.red, hat: 'none', belt: false };
const EXTRA = { cols: PAL.purple, hat: 'none', belt: false };
const CAST = { hero: HERO, dost: DOST, extra: EXTRA };
const C = (base, extra) => Object.assign({}, base, extra);
const handheld = (t, a = 4) => shake(t * .35, a, 1, 2);
function pushIn(ctx, lt, cx, cy, rate) { const z = 1 + (rate < .02 ? Math.min(.06, lt * rate) : lt * rate); ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(-cx, -cy); }
const HEADP = (x, y, s) => [x, y - .765 * s, .19 * s];
const COL = { move: HL_MOVE, green: HL_MOVE, red: HL_DANGER, gold: 'rgba(255,170,40,.6)', blue: 'rgba(70,140,230,.5)' };
// a move's own two squares are always yellow; an episode's extra highlights are drawn on top (its own colour for the landing square is skipped)
function moveHl(a, b, extra, landed) { return [[a, HL_MOVE]].concat(landed ? [[b, HL_MOVE]] : [], extra.filter(([q]) => q !== a && q !== b)); }
const col = c => COL[c] || c;

// ---------- chess positions from UCI moves ----------
const START = {};
'abcdefgh'.split('').forEach((f, i) => { START[f + '2'] = 'P'; START[f + '7'] = 'p'; START[f + '1'] = 'RNBQKBNR'[i]; START[f + '8'] = 'rnbqkbnr'[i]; });
function applyUci(pos, u) {
  const p = Object.assign({}, pos), a = u.slice(0, 2), b = u.slice(2, 4), pc = p[a];
  if (!pc) return p;
  if (pc.toLowerCase() === 'k' && Math.abs(a.charCodeAt(0) - b.charCodeAt(0)) === 2) {           // castling
    const r = a[1], kside = b[0] === 'g'; const ra = (kside ? 'h' : 'a') + r, rb = (kside ? 'f' : 'd') + r; p[rb] = p[ra]; delete p[ra];
  }
  if (pc.toLowerCase() === 'p' && a[0] !== b[0] && !p[b]) delete p[b[0] + a[1]];                  // en passant
  delete p[a]; p[b] = u[4] ? (pc === pc.toUpperCase() ? u[4].toUpperCase() : u[4]) : pc;             // promotion
  return p;
}
const POS_CACHE = [START];
function isCapture(pos, u) { const pc = pos[u.slice(0, 2)] || ''; return !!pos[u.slice(2, 4)] || (pc.toLowerCase() === 'p' && u[0] !== u[2]); }
function posAfter(n) { n = Math.max(0, Math.min(n, ((typeof EP !== 'undefined' && EP.moves) || []).length)); const mv = (typeof EP !== 'undefined' && EP.moves) || []; for (let i = POS_CACHE.length; i <= n; i++) POS_CACHE[i] = applyUci(POS_CACHE[i - 1], mv[i - 1]); return POS_CACHE[Math.max(0, Math.min(n, mv.length))]; }

// ---------- small props ----------
function bush(ctx, x, y, s, seed) { ctx.save(); cloudShape(ctx, x, y, s, seed); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke(); cloudShape(ctx, x, y, s, seed); ctx.fillStyle = '#4fae5c'; ctx.fill(); ctx.restore(); }
function tree(ctx, x, y, s, t) {
  const sway = Math.sin(t * 1.1 + x) * .012;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(sway);
  path(ctx, [[-.07, 0], [-.045, -.62], [.045, -.62], [.07, 0]]); fillStroke(ctx, '#8a5a33', .022);
  line(ctx, 0, -.45, .13, -.62, .035, '#8a5a33');
  const blobs = [[-.2, -.72, .2], [.2, -.72, .2], [0, -.92, .25], [0, -.68, .2]];
  blobs.forEach(([a, b, r]) => { circle(ctx, a, b, r + .012); ctx.fillStyle = INK; ctx.fill(); });
  blobs.forEach(([a, b, r]) => { circle(ctx, a, b, r); ctx.fillStyle = '#4fae5c'; ctx.fill(); });
  [[-.08, -1.0, .1], [-.24, -.78, .08], [.16, -.8, .08]].forEach(([a, b, r]) => { circle(ctx, a, b, r); ctx.fillStyle = 'rgba(150,220,130,.6)'; ctx.fill(); });
  ctx.restore();
}
function bench(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  [-.4, .4].forEach(k => line(ctx, k, -.02, k, -.42, .04, '#4a4f5c'));
  [[-.44, .0], [-.33, .0], [-.2, .0]].forEach(([yy]) => { rrect(ctx, -.5, yy, 1, .075, .02); fillStroke(ctx, '#c98a4b', .018); });
  ctx.restore();
}
function flower(ctx, x, y, c, t) { const a = Math.sin(t * 1.6 + x) * 3; line(ctx, x, y, x + a, y - 34, 5, '#3c8f4a'); for (let i = 0; i < 5; i++) { const g = i / 5 * TAU; circle(ctx, x + a + Math.cos(g) * 9, y - 38 + Math.sin(g) * 9, 7); ctx.fillStyle = c; ctx.fill(); } circle(ctx, x + a, y - 38, 6); ctx.fillStyle = '#ffd23a'; ctx.fill(); }
function birds(ctx, t) { for (let i = 0; i < 3; i++) { const x = (t * 46 + i * 90) % 1300 - 110, y = 640 + i * 34 + Math.sin(t * 2 + i) * 8, f = Math.sin(t * 9 + i) * 10; ctx.beginPath(); ctx.moveTo(x - 20, y - f); ctx.quadraticCurveTo(x - 8, y - 10, x, y); ctx.quadraticCurveTo(x + 8, y - 10, x + 20, y - f); ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.strokeStyle = '#3a4a5c'; ctx.stroke(); } }
function parkBG(ctx, t) {
  drawSky(ctx, '#45aef0', '#d4f0fb', -200, 1100); drawSun(ctx, 880, 230, 70, t, .8);
  drawCloud(ctx, 200 + t * 10, 330, 110, 1); drawCloud(ctx, 760 + t * 7, 520, 80, 2); birds(ctx, t);
  ctx.beginPath(); ctx.moveTo(-300, 1000); ctx.quadraticCurveTo(120, 800, 520, 960); ctx.quadraticCurveTo(860, 820, 1400, 990); ctx.lineTo(1400, 1100); ctx.lineTo(-300, 1100); ctx.closePath(); ctx.fillStyle = '#a9dc8c'; ctx.fill();
  ctx.fillStyle = '#8fd16a'; ctx.fillRect(-300, 980, W + 600, 1400);
  ctx.beginPath(); ctx.moveTo(430, 980); ctx.bezierCurveTo(500, 1150, 180, 1400, 60, 2000); ctx.lineTo(620, 2000); ctx.bezierCurveTo(560, 1450, 640, 1150, 490, 980); ctx.closePath(); ctx.fillStyle = '#ecd9a6'; ctx.fill();
  tree(ctx, 60, 1040, 430, t); tree(ctx, 1010, 1030, 380, t); bench(ctx, 640, 1080, 230);
  bush(ctx, 210, 1010, 80, 3); bush(ctx, 880, 1020, 90, 4);
  const R = rng(12); for (let i = 0; i < 26; i++) { const x = R() * W, y = 1120 + R() * 700; line(ctx, x, y, x - 7, y - 20, 4, '#6fb84f'); line(ctx, x, y, x + 7, y - 22, 4, '#6fb84f'); }
  [[90, 1560, '#ff7ba5'], [960, 1540, '#ffffff'], [800, 1660, '#c58bff'], [250, 1700, '#ffffff'], [1010, 1720, '#ff7ba5']].forEach(([x, y, c]) => flower(ctx, x, y, c, t));
}
// props: window [x,y] · picture [x,y] · plant x · lamp x
function roomBG(ctx, wall = '#f4d9b0', floor = '#c98a4b', props = {}) {
  const t = window.NOW_T || 0;
  ctx.fillStyle = wall; ctx.fillRect(-60, -60, W + 120, H + 120);
  ctx.fillStyle = 'rgba(0,0,0,.04)'; for (let x = 0; x < W; x += 90) ctx.fillRect(x, -60, 45, 1360);
  const sh = ctx.createLinearGradient(0, 0, 0, 420); sh.addColorStop(0, 'rgba(40,20,40,.16)'); sh.addColorStop(1, 'rgba(40,20,40,0)'); ctx.fillStyle = sh; ctx.fillRect(-60, -60, W + 120, 480);
  ctx.fillStyle = floor; ctx.fillRect(-60, 1300, W + 120, H);
  for (let i = 1; i < 6; i++) line(ctx, -60, 1300 + i * i * 22, W + 60, 1300 + i * i * 22, 4, 'rgba(60,30,20,.16)');
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(-60, 1268, W + 120, 32); line(ctx, -60, 1268, W + 60, 1268, 5); line(ctx, -60, 1300, W + 60, 1300, 8);
  if (props.window) { const [x, y] = props.window, w = 250, h = 300;
    ctx.save(); rrect(ctx, x, y, w, h, 10); ctx.clip(); const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#66bdf2'); g.addColorStop(1, '#dff4fc'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); drawCloud(ctx, x + ((t * 14 + 60) % (w + 160)) - 60, y + 100, 46, 2); ctx.fillStyle = '#7cc25a'; ctx.fillRect(x, y + h - 46, w, 50); ctx.restore();
    line(ctx, x + w / 2, y, x + w / 2, y + h, 10, '#fff'); line(ctx, x, y + h / 2, x + w, y + h / 2, 10, '#fff'); rrect(ctx, x, y, w, h, 10); fillStroke(ctx, null, 12); rrect(ctx, x - 20, y + h, w + 40, 24, 6); fillStroke(ctx, '#fff', 6);
    const cw = 58 + Math.sin(t * 1.3) * 4; [[x - 26, 1], [x + w + 26, -1]].forEach(([cx, d]) => { ctx.beginPath(); ctx.moveTo(cx, y - 22); ctx.lineTo(cx + d * cw * 1.3, y - 22); ctx.quadraticCurveTo(cx + d * cw * .7, y + h * .5, cx + d * cw, y + h + 14); ctx.lineTo(cx, y + h + 14); ctx.closePath(); fillStroke(ctx, '#e88a6a', 6); }); line(ctx, x - 40, y - 24, x + w + 40, y - 24, 12, '#7a4a24'); }
  if (props.picture) { const [x, y] = props.picture; rrect(ctx, x, y, 200, 240, 8); fillStroke(ctx, '#8a5531', 8); rrect(ctx, x + 22, y + 22, 156, 196, 4); fillStroke(ctx, '#fff6e2', 5); drawPiece(ctx, 'n', x + 100, y + 190, 135, false, { shadow: false }); }
  if (props.plant != null) { const x = props.plant, sw = Math.sin(t * 1.2) * 5; [[-60, -150], [-26, -200], [22, -205], [62, -145], [0, -170]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.moveTo(x, 1330 - 70); ctx.quadraticCurveTo(x + dx * 1.3, 1330 + dy * .6, x + dx + sw, 1330 + dy); ctx.quadraticCurveTo(x + dx * .3, 1330 + dy * .7, x, 1330 - 70); fillStroke(ctx, '#4fae5c', 5); }); path(ctx, [[x - 52, 1262], [x + 52, 1262], [x + 38, 1350], [x - 38, 1350]]); fillStroke(ctx, '#d9774a', 7); }
  if (props.lamp != null) { const x = props.lamp; line(ctx, x, -60, x, 120, 6); path(ctx, [[x - 34, 120], [x + 34, 120], [x + 74, 190], [x - 74, 190]]); fillStroke(ctx, '#f2b52a', 7); const g = ctx.createRadialGradient(x, 200, 10, x, 200, 330); g.addColorStop(0, 'rgba(255,240,170,.55)'); g.addColorStop(1, 'rgba(255,240,170,0)'); ctx.fillStyle = g; ctx.fillRect(x - 330, 190, 660, 340); }
}
function bun(ctx, x, y, s, flip = 1) { const [hx, hy, hr] = HEADP(x, y, s); circle(ctx, hx - .55 * hr * flip, hy - .78 * hr, .42 * hr); fillStroke(ctx, '#3b2a2a', 6); }
function mithai(ctx, x, y, w) { rrect(ctx, x - w / 2, y - w * .45, w, w * .45, 8); fillStroke(ctx, '#f28c28', 6); ctx.fillStyle = '#e0392f'; ctx.fillRect(x - 6, y - w * .45, 12, w * .45); }
function heart(ctx, x, y, r, c = '#e0392f') { ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.moveTo(0, r * .35); ctx.bezierCurveTo(r * 1.1, -r * .4, r * .5, -r * 1.2, 0, -r * .45); ctx.bezierCurveTo(-r * .5, -r * 1.2, -r * 1.1, -r * .4, 0, r * .35); fillStroke(ctx, c, 6); ctx.restore(); }
function bubble(ctx, x, y, w, h, tailX, tailY) { ctx.beginPath(); ctx.ellipse(x, y, w / 2, h / 2, 0, 0, TAU); fillStroke(ctx, '#fff', 8); [[.35, 26], [.7, 16]].forEach(([f, r]) => { circle(ctx, lerp(x, tailX, f + .15), lerp(y + h / 2, tailY, f), r); fillStroke(ctx, '#fff', 6); }); }
function stamp(ctx, x, y, str, p, c = 'rgba(205,40,40,.95)', size = 120) {
  if (p <= 0 || !str) return; const sc = lerp(2.4, 1, easeIn(clamp(p))); ctx.save(); ctx.translate(x, y); ctx.rotate(-.14); ctx.scale(sc, sc); ctx.globalAlpha = clamp(p * 2);
  ctx.font = `700 ${size}px Poppins`; let w = ctx.measureText(str).width + 80; if (w > 940) { const k = 940 / w; ctx.scale(k, k); }
  rrect(ctx, -w / 2, -size * .7, w, size * 1.4, 22); ctx.lineWidth = 14; ctx.strokeStyle = c; ctx.stroke(); text(ctx, str, 0, 6, size, c, INK, 0, 'Poppins', 700); ctx.restore();
}
function stampDown(S) { return (S.p.fx || []).some(f => f.kind === 'stamp' && !f.y && S.t >= (S.at(f.at, null) ?? 1e9)); }
function titleText(ctx, str, lt, y = 200, size = 80) { if (!str) return; const calm = typeof EP !== 'undefined' && EP.calm, ts = calm ? 1 : backOut(clamp(lt / .35)); ctx.save(); if (calm) ctx.globalAlpha = clamp(lt / .25); ctx.translate(540, y); ctx.scale(ts, ts); ctx.font = `700 ${size}px Poppins`; const w = ctx.measureText(str).width; if (w > 960) ctx.scale(960 / w, 960 / w); text(ctx, str, 0, 0, size, '#f2b52a', INK, 14, 'Poppins', 700); ctx.restore(); }
const BX = 90, BY = 330, BS = 900, SQ = BS / 8;
function boardBG(ctx) { const g = ctx.createRadialGradient(540, 700, 100, 540, 760, 1100); const bg = (typeof EP !== 'undefined' && EP.bg) || ['#46507e', '#1d1f33']; g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }   // "bg": [centre, edge] in an episode changes the colour behind the board
function miniBoard(ctx, S) {
  const m = S.p.mini; if (m == null) return;
  const cfg = typeof m === 'object' ? m : { ply: m }; const size = 270, tr = cfg.corner === 'tr';
  const x = tr ? 760 : 50, y = cfg.y || 250, k = backOut(clamp(S.lt / .3));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(x + size / 2, y + size / 2); ctx.scale(k, k); ctx.translate(-size / 2, -size / 2);
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10; rrect(ctx, -18, -18, size + 36, size + 36, 18); ctx.fillStyle = '#6b3b22'; ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.save(); ctx.scale(size / 900, size / 900); drawBoard(ctx, 0, 0, 900, posAfter(cfg.ply || 0), { hl: (cfg.hl || []).map(([q, c]) => [q, col(c)]) }); ctx.restore();
  if (cfg.label) { ctx.font = '700 34px Poppins'; const w = ctx.measureText(cfg.label).width + 36; rrect(ctx, size / 2 - w / 2, size + 6, w, 52, 14); fillStroke(ctx, '#f2b52a', 6); text(ctx, cfg.label, size / 2, size + 33, 34, INK, INK, 0, 'Poppins', 700); }
  ctx.restore();
}
function tableBoard(ctx, pos) {
  path(ctx, [[150, 1120], [930, 1120], [1060, 1290], [20, 1290]]); fillStroke(ctx, '#c98a4b', 10);
  rrect(ctx, 20, 1290, 1040, 190, 10); fillStroke(ctx, '#9c6233', 10);
  ctx.fillStyle = '#7a4a24'; ctx.fillRect(60, 1485, 60, 400); ctx.fillRect(960, 1485, 60, 400);
  const bl = [300, 1135], br = [780, 1135], fl = [230, 1275], fr = [850, 1275];
  const P = (u, v) => [lerp(lerp(bl[0], br[0], u), lerp(fl[0], fr[0], u), v), lerp(bl[1], fl[1], v)];
  path(ctx, [[bl[0] - 12, bl[1] - 8], [br[0] + 12, br[1] - 8], [fr[0] + 16, fr[1] + 10], [fl[0] - 16, fl[1] + 10]]); fillStroke(ctx, '#6b3b22', 8);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { path(ctx, [P(c / 8, r / 8), P((c + 1) / 8, r / 8), P((c + 1) / 8, (r + 1) / 8), P(c / 8, (r + 1) / 8)]); ctx.fillStyle = (r + c) % 2 ? DARK_SQ : LIGHT_SQ; ctx.fill(); }
  Object.entries(pos).map(([n, p]) => { let c = 'abcdefgh'.indexOf(n[0]), r = 8 - +n[1]; if (BOARD_FLIP) { c = 7 - c; r = 7 - r; } return { c, r, p }; }).sort((a, b) => a.r - b.r)
    .forEach(({ c, r, p }) => { const [x, y] = P((c + .5) / 8, (r + .7) / 8); drawPiece(ctx, p.toLowerCase(), x, y, 52 * lerp(.8, 1.1, r / 7), p === p.toUpperCase(), { shadow: false }); });
}
function auraRings(ctx, t, x, y, a) {
  if (a <= 0) return;
  ctx.save(); for (let i = 0; i < 4; i++) { const r = 240 + ((t * 120 + i * 90) % 360); ctx.globalAlpha = a * (1 - (r - 240) / 360) * .8; ctx.lineWidth = 18; ctx.strokeStyle = '#ffd23a'; circle(ctx, x, y, r); ctx.stroke(); } ctx.restore();
  ctx.save(); ctx.globalAlpha = a * .5; const g = ctx.createRadialGradient(x, y, 50, x, y, 420); g.addColorStop(0, '#fff3a0'); g.addColorStop(1, 'rgba(255,210,60,0)'); ctx.fillStyle = g; ctx.fillRect(x - 450, y - 450, 900, 900); ctx.restore();
}

// =====================================================================================
const SCENES = {};

// ---- board scenes ----
const SLIDE = .42;                                             // seconds a piece takes to glide to its square
const glide = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;   // smooth start, smooth stop
function slidePiece(ctx, piece, A, B, p) {
  const e = glide(p), x = lerp(A[0], B[0], e), y = lerp(A[1], B[1], e) + SQ * PIECE_DY;
  drawPiece(ctx, piece.toLowerCase(), x, y, SQ * PIECE_S, piece === piece.toUpperCase(), { shadow: false });
}
// opening: pieces drop onto the board under a title.   params: title, ply (position, default 0)
SCENES.board_intro = {
  draw(ctx, S) {
    // first shot of the video: frame 1 is the cover, so the board is full and the title sits big in its empty middle
    // (Instagram's grid cuts off the top and bottom), then it leaves and the small title pops in above
    const cover = S.t0 === 0 && S.p.title && !S.p.ply, HOLD = 1.0;
    boardBG(ctx); if (!cover) titleText(ctx, S.p.title, S.lt, 200, 84); else if (S.lt > HOLD) titleText(ctx, S.p.title, S.lt - HOLD, 200, 84);
    const at = drawBoard(ctx, BX, BY, BS, {}, {});
    Object.entries(posAfter(S.p.ply || 0)).forEach(([n, p]) => {
      const r = +n[1], c = 'abcdefgh'.indexOf(n[0]); const d = .05 + ((r <= 2 ? 2 - r : Math.max(0, r - 7)) * 8 + c) * .012;
      const q = clamp((S.lt - d) / .25), [x, y] = at(n);
      if (cover) { drawPiece(ctx, p.toLowerCase(), x, y + SQ * PIECE_DY - Math.sin(q * Math.PI) * 34, SQ * PIECE_S, p === p.toUpperCase(), { shadow: false }); return; }
      if (q <= 0) return;
      drawPiece(ctx, p.toLowerCase(), x, y + SQ * PIECE_DY - (1 - backOut(q)) * 160, SQ * PIECE_S, p === p.toUpperCase(), { shadow: false });
    });
    if (cover && S.lt < HOLD + .2) {
      const o = clamp((S.lt - HOLD) / .2), words = S.p.title.split(' '), cut = Math.ceil(words.length / 2);
      const lines = S.p.title.length > 9 && words.length > 1 ? [words.slice(0, cut).join(' '), words.slice(cut).join(' ')] : [S.p.title];
      ctx.save(); ctx.globalAlpha = 1 - o; ctx.translate(540, BY + BS / 2); ctx.scale(1 + o * .15, 1 + o * .15);
      ctx.font = '700 170px Poppins'; const w = Math.max(...lines.map(l => ctx.measureText(l).width)), z = Math.min(170, 170 * 800 / w), h = z * 1.12;
      lines.forEach((l, k) => text(ctx, l, 0, (k - (lines.length - 1) / 2) * h, z, '#ffc531', INK, 34, 'Poppins', 700)); ctx.restore();
    }
  },
  cues: S => Array.from({ length: 12 }, (_, k) => ['move', S.t0 + .1 + k * .09, .16]),
};
// one move on a full board.  params: ply (moves[ply] is played) | uci + base (a side-line from position `base`)
//   title, land (word | fraction, when the piece lands; default .35), hl [[square, colour]], fx [...]
//   fx kinds: scope {at} · laser {to, at} · line {from, to, at} · mate {king, at} · stamp {text, at, color}
SCENES.board_move = {
  times(S) { const land = Math.max(S.at(S.p.land, .35), S.t0 + .4); return { land, t0: Math.max(S.t0 + .12, land - SLIDE) }; },
  uci(S) { return S.p.uci || EP.moves[S.p.ply]; },
  base(S) { let b = posAfter(S.p.uci ? (S.p.base || 0) : S.p.ply); (S.p.pre || []).forEach(u => { b = applyUci(b, u); }); return b; },
  draw(ctx, S) {
    const { land, t0 } = this.times(S), u = this.uci(S), a = u.slice(0, 2), b = u.slice(2, 4);
    boardBG(ctx); const sk = (S.p.shake && S.t > land && S.t < land + .3) ? shake(S.t * 3, 12, 2, 3) : [0, 0]; ctx.translate(sk[0], sk[1]);
    if (!stampDown(S)) titleText(ctx, S.p.title, S.lt, 200, 72);
    const p = clamp((S.t - t0) / (land - t0)), base = this.base(S), piece = base[a];
    const pos = p >= 1 ? applyUci(base, u) : Object.assign({}, base); if (p < 1) { delete pos[a]; if (p > .8) delete pos[b]; }
    const hl = moveHl(a, b, (S.p.hl || []).filter(h => !h[2] || S.t >= S.at(h[2], 0)).map(([q, c]) => [q, col(c)]), p >= 1);
    const at = drawBoard(ctx, BX, BY, BS, pos, { hl, checkPos: p < 1 ? base : pos });
    if (p < 1 && piece) slidePiece(ctx, piece, at(a), at(b), p);
    S.lastTo = b; this.fxDraw(ctx, S, at, land + .05);
  },
  cues(S) {
    const { land } = this.times(S), u = this.uci(S), out = [[isCapture(this.base(S), u) ? 'capture' : 'move', land - .02, .9]]; if (S.p.shake) out.push(['thud', land, .5]);
    return out.concat(this.fxCues(S, land + .05));
  },
};

// ---- comedy scenes (all take optional `mini`: {ply, label, corner:'tl'|'tr', hl}) ----
// hero at the chess table, aura on, friends watching.  params: ply
SCENES.table_hook = {
  draw(ctx, S) {
    const hh = handheld(S.t, 3); ctx.translate(hh[0], hh[1]); pushIn(ctx, S.lt, 400, 900, .02); parkBG(ctx, S.t);
    auraRings(ctx, S.t, 330, 820, clamp(S.lt / .4));
    drawStick(ctx, C(HERO, { x: 330, y: 1400, s: 800, bob: Math.sin(S.t * 3) * .004, face: { eyes: 'smug', mouth: 'smirk', look: [.4, .3] }, arms: POSE.hips.arms }));
    drawStick(ctx, C(DOST, { x: 800, y: 1330, s: 600, flip: -1, face: { eyes: 'wide', mouth: 'o', look: [-.8, .2] } }));
    drawStick(ctx, C(EXTRA, { x: 980, y: 1360, s: 540, flip: -1, face: { eyes: 'wide', mouth: 'o', look: [-.8, .2] } }));
    tableBoard(ctx, posAfter(S.p.ply || 0)); sparkle(ctx, 140, 520, 40, 1); sparkle(ctx, 540, 470, 30, 1); miniBoard(ctx, S);
  },
  cues: S => [['ding', S.t0 + .1, .3]],
};
// aunties walk in with mithai boxes (rishta)
SCENES.aunties = {
  draw(ctx, S) {
    roomBG(ctx, '#bfe3f7', '#c9a26d', { window: [330, 330], plant: 1035 });
    rrect(ctx, 700, 520, 300, 800, 10); fillStroke(ctx, '#8a5531', 10); rrect(ctx, 730, 560, 240, 740, 6); fillStroke(ctx, '#3a2418', 6);
    drawStick(ctx, C(HERO, { x: 850, y: 1320, s: 600, flip: -1, face: { eyes: 'wide', mouth: 'o', look: [-1, 0] } }));
    const cols = [['#c2185b', '#c2185b'], ['#f2b52a', '#f2b52a'], ['#7a4bc4', '#7a4bc4']];
    for (let i = 0; i < 3; i++) {
      const x = lerp(-250 - i * 220, 520 - i * 190, easeOut(clamp((S.lt - i * .25) / 1.1))), s = 540;
      bun(ctx, x, 1340, s, 1);
      drawStick(ctx, C({ cols: cols[i], hat: 'none', belt: false }, { x, y: 1340, s, bob: Math.sin(S.t * 9 + i) * .01, face: { eyes: 'happy', mouth: 'grin' }, arms: { L: [.9, -1.6], R: [.9, -1.6] } }));
      mithai(ctx, x + 10, 1340 - s * .36, 150);
    }
    for (let i = 0; i < 5; i++) heart(ctx, 180 + i * 140, 900 - ((S.lt * 120 + i * 140) % 600), 26, '#ff5c8a');
    miniBoard(ctx, S);
  },
  cues: S => [['pop', S.t0 + .4, .3], ['pop', S.t0 + .7, .3], ['pop', S.t0 + 1.0, .3]],
};
// crush's mummy with a heart bubble, hero blushing.  params: bubbleAt
SCENES.crush_mummy = {
  draw(ctx, S) {
    roomBG(ctx, '#ffd9e4', '#d98aa6', { window: [740, 330], lamp: 560, plant: 70 }); pushIn(ctx, S.lt, 540, 800, .03);
    bun(ctx, 330, 1350, 720, 1);
    drawStick(ctx, C(EXTRA, { x: 330, y: 1350, s: 720, face: { eyes: 'happy', mouth: 'grin', look: [.6, 0] }, arms: { L: [1.6, -2.4], R: [1.6, -2.4] } }));
    drawStick(ctx, C({ cols: PAL.yellow, hat: 'none', belt: false }, { x: 560, y: 1330, s: 420, face: { eyes: 'half', mouth: 'smile', look: [1, .3] } }));
    drawStick(ctx, C(HERO, { x: 840, y: 1350, s: 640, flip: -1, face: { eyes: 'wide', mouth: 'o', look: [-.8, -.2], browUp: 1 } }));
    const [hx, hy, hr] = HEADP(840, 1350, 640); ctx.fillStyle = 'rgba(255,90,120,.45)'; circle(ctx, hx - hr * .55, hy + hr * .35, hr * .2); ctx.fill(); circle(ctx, hx + hr * .55, hy + hr * .35, hr * .2); ctx.fill();
    const bp = backOut(clamp((S.t - S.at(S.p.bubbleAt, .45)) / .35));
    if (bp > 0) { ctx.save(); ctx.translate(380, 380); ctx.scale(bp, bp); bubble(ctx, 0, 0, 420, 240, -40, 260); heart(ctx, -80, 20, 60); heart(ctx, 70, 0, 46, '#ff5c8a'); ctx.restore(); }
    miniBoard(ctx, S);
  },
  cues: S => [['pop', S.at(S.p.bubbleAt, .45), .45]],
};
// sneaking food at a shaadi buffet.  params: stamp (default 'NO INVITE'), stampAt
SCENES.buffet = {
  draw(ctx, S) {
    roomBG(ctx, '#fbe3a6', '#b0603a');
    for (let g = 0; g < 2; g++) for (let i = 0; i < 18; i++) { circle(ctx, i * 62, 120 + g * 70 + Math.sin(i / 17 * Math.PI) * 90, 22); fillStroke(ctx, g ? '#f2b52a' : '#f28c28', 4); }
    rrect(ctx, 380, 1000, 700, 60, 8); fillStroke(ctx, '#fff', 8); ctx.fillStyle = '#e8e2d6'; ctx.fillRect(390, 1060, 680, 260); line(ctx, 390, 1320, 1070, 1320, 8);
    [[500, 960], [700, 950], [900, 960]].forEach(([x, y]) => { ellipse(ctx, x, y, 90, 60); fillStroke(ctx, '#b8bcc4', 8); ellipse(ctx, x, y - 50, 70, 14); fillStroke(ctx, '#d6d9de', 6); });
    const x = lerp(140, 300, clamp(S.lt / 1.5));
    drawStick(ctx, C(HERO, { x, y: 1380, s: 700, bob: -Math.abs(Math.sin(S.t * 6)) * .02, face: { eyes: 'squint', mouth: 'smirk', look: [-1, 0] }, arms: { L: [.4, -.1], R: [1.4, -.9] } }));
    ellipse(ctx, x + 175, 1030, 90, 26); fillStroke(ctx, '#fff', 6);
    for (let i = 0; i < Math.min(6, Math.floor(S.lt * 4)); i++) { circle(ctx, x + 130 + (i % 3) * 40, 1008 - Math.floor(i / 3) * 30, 20); fillStroke(ctx, ['#f2b52a', '#e0392f', '#3fa35b'][i % 3], 4); }
    stamp(ctx, 760, 560, S.p.stamp ?? 'NO INVITE', clamp((S.t - S.at(S.p.stampAt, .35)) / .15), 'rgba(205,40,40,.95)', 80);
    miniBoard(ctx, S);
  },
  cues: S => [['thud', S.at(S.p.stampAt, .35), .6]],
};
// crosshair on a character's forehead.  params: who (dost|hero), label (default 'WEAK POINT')
SCENES.weak_point = {
  draw(ctx, S) {
    ctx.fillStyle = '#2b2f4a'; ctx.fillRect(0, 0, W, H); pushIn(ctx, S.lt, 540, 700, .05);
    drawStick(ctx, C(CAST[S.p.who || 'dost'], { x: 540, y: 2000, s: 1450, shadow: false, face: { eyes: 'normal', mouth: 'smile', look: [Math.sin(S.t * 2) * .2, 0] } }));
    const [hx, hy] = HEADP(540, 2000, 1450), r = lerp(260, 120, easeOut(clamp(S.lt / .6)));
    ctx.save(); ctx.lineWidth = 10; ctx.strokeStyle = '#ff3b30'; circle(ctx, hx, hy - 60, r); ctx.stroke(); line(ctx, hx - r - 40, hy - 60, hx + r + 40, hy - 60, 8, '#ff3b30'); line(ctx, hx, hy - 60 - r - 40, hx, hy - 60 + r + 40, 8, '#ff3b30'); ctx.restore();
    circle(ctx, hx, hy - 60, 14); ctx.fillStyle = '#ff3b30'; ctx.fill();
    text(ctx, S.p.label || 'WEAK POINT', 540, 260, 80, '#ff3b30', INK, 12, 'Poppins', 700);
  },
  cues: S => [['laser', S.t0 + .1, .2]],
};
// nervous smile in front of papa, "RESULT KAL" calendar.  params: smileAt, calendar ['RESULT','KAL']
SCENES.papa_result = {
  draw(ctx, S) {
    roomBG(ctx, '#e6e0f5', '#a98a66', { picture: [90, 420], lamp: 420, plant: 60 }); pushIn(ctx, S.lt, 380, 800, .025);
    const cal = S.p.calendar || ['RESULT', 'KAL'];
    rrect(ctx, 600, 260, 320, 330, 10); fillStroke(ctx, '#fff', 8); ctx.fillStyle = '#e0392f'; ctx.fillRect(604, 264, 312, 80);
    text(ctx, cal[0], 760, 306, 52, '#fff', INK, 0, 'Poppins', 700); text(ctx, cal[1], 760, 470, 110, INK, INK, 0, 'Poppins', 700);
    ctx.lineWidth = 9; ctx.strokeStyle = '#e0392f'; ctx.beginPath(); ctx.ellipse(760, 470, 120, 75, -.1, 0, TAU); ctx.stroke();
    drawStick(ctx, C({ cols: PAL.navy, hat: 'none', belt: false }, { x: 820, y: 1420, s: 900, flip: -1, face: { eyes: 'squint', mouth: 'flat', look: [-.8, .2], browAng: .3 }, arms: POSE.hips.arms }));
    const [px, py, pr] = HEADP(820, 1420, 900); ctx.save(); ctx.translate(px - pr * .12, py + pr * .28); path(ctx, [[-pr * .45, 0], [0, -pr * .12], [pr * .45, 0], [pr * .3, pr * .14], [0, pr * .04], [-pr * .3, pr * .14]]); fillStroke(ctx, '#3b2a2a', 5); ctx.restore();
    const smile = S.t > S.at(S.p.smileAt, .12);
    drawStick(ctx, C(HERO, { x: 320, y: 1420, s: 640, bob: Math.sin(S.t * 16) * .004, face: { eyes: smile ? 'happy' : 'normal', mouth: smile ? 'teeth' : 'flat', look: [.8, -.1] } }));
    if (smile) { sweat(ctx, 430, 760 + S.lt * 30, 30); sweat(ctx, 200, 790 + S.lt * 40, 24); }
    miniBoard(ctx, S);
  },
  cues: () => [],
};
// a character thinking about a piece.  params: who (dost), piece (q), stamp ('NOOB'), stampAt
SCENES.thought = {
  draw(ctx, S) {
    parkBG(ctx, S.t);
    drawStick(ctx, C(CAST[S.p.who || 'dost'], { x: 330, y: 1450, s: 820, face: { eyes: 'smug', mouth: 'smirk', look: [.6, -.5] }, arms: { L: [.3, -.1], R: [.9, -2.3] } }));
    const bp = backOut(clamp((S.lt - .25) / .35));
    if (bp > 0) { ctx.save(); ctx.translate(700, 520); ctx.scale(bp, bp); bubble(ctx, 0, 0, 520, 380, -260, 300); drawPiece(ctx, S.p.piece || 'q', -70, 110, 190, S.p.white !== false, { shadow: false }); text(ctx, '?', 110, 10, 170, '#e0392f', INK, 10, 'Poppins', 700); ctx.restore(); }
    stamp(ctx, 760, 1090, S.p.stamp ?? 'NOOB', clamp((S.t - S.at(S.p.stampAt, .72)) / .15), 'rgba(205,40,40,.95)', 90);
    miniBoard(ctx, S);
  },
  cues: S => [['pop', S.t0 + .3, .35]].concat(S.p.stamp === '' ? [] : [['thud', S.at(S.p.stampAt, .72), .6]]),
};
// "bro is cooked": a character in a cooking pot over fire
SCENES.cooked = {
  draw(ctx, S) {
    const g = ctx.createRadialGradient(540, 900, 80, 540, 900, 1100); g.addColorStop(0, '#7a1f1f'); g.addColorStop(1, '#1a0808'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    pushIn(ctx, S.lt, 540, 800, .12);
    drawStick(ctx, C(CAST[S.p.who || 'dost'], { x: 540, y: 1500, s: 1000, shadow: false, face: { eyes: 'half', mouth: 'flat', look: [0, .2] } }));
    for (let i = 0; i < 9; i++) { const fx = 300 + i * 60, fh = 120 + Math.sin(S.t * 18 + i * 2) * 40; path(ctx, [[fx - 35, 1420], [fx, 1420 - fh], [fx + 35, 1420]]); fillStroke(ctx, i % 2 ? '#ffb020' : '#ff5a1f', 5); }
    ctx.beginPath(); ctx.ellipse(540, 1180, 360, 70, 0, 0, TAU); fillStroke(ctx, '#5b6170', 10);
    path(ctx, [[180, 1180], [230, 1380], [850, 1380], [900, 1180]]); fillStroke(ctx, '#7c8496', 10);
    for (let i = 0; i < 3; i++) { ctx.save(); ctx.globalAlpha = .5; ctx.lineWidth = 14; ctx.strokeStyle = '#fff'; ctx.beginPath(); const sx = 380 + i * 160, yy = 1100 - ((S.lt * 200 + i * 60) % 300); ctx.moveTo(sx, yy); ctx.quadraticCurveTo(sx + 40, yy - 60, sx, yy - 120); ctx.stroke(); ctx.restore(); }
  },
  cues: S => [['boom', S.t0, .6]],
};
// a character looks down (board) -> at the camera -> up (life).  params: who, ply (board shown), beats [f1, f2]
SCENES.look_life = {
  draw(ctx, S) {
    const f = S.lt / S.d, [b1, b2] = S.p.beats || [.32, .55], ph = f < b1 ? 0 : f < b2 ? 1 : 2;
    ctx.fillStyle = ph === 2 ? '#3d3566' : '#6aa8d8'; ctx.fillRect(0, 0, W, H);
    if (ph === 2) for (let i = 0; i < 40; i++) { const R = rng(i + 3); circle(ctx, R() * W, R() * 900, 3 + R() * 4); ctx.fillStyle = '#fff'; ctx.fill(); }
    pushIn(ctx, S.lt, 540, 800, .03);
    const look = ph === 0 ? [0, 1] : ph === 1 ? [0, 0] : [.3, -1];
    drawStick(ctx, C(CAST[S.p.who || 'dost'], { x: 540, y: 2000, s: 1450, shadow: false, headTilt: ph === 2 ? -.12 : ph === 0 ? .08 : 0, face: { eyes: ph === 2 ? 'half' : 'wide', mouth: ph === 2 ? 'frown' : 'o', look, browUp: ph === 1 ? 1.4 : 0 } }));
    if (ph === 0) drawBoard(ctx, 290, 1350, 500, posAfter(S.p.ply ?? EP.moves.length), {});
    if (ph === 2) { text(ctx, '?', 300, 330 + Math.sin(S.t * 3) * 15, 120, '#fff', INK, 10, 'Poppins', 700); text(ctx, '?', 800, 280 + Math.cos(S.t * 3) * 15, 90, '#fff', INK, 10, 'Poppins', 700); }
  },
  cues: S => { const [b1, b2] = S.p.beats || [.32, .55]; return [['pop', S.t0 + b1 * S.d, .25], ['pop', S.t0 + b2 * S.d, .25]]; },
};
// a big counter that counts to a value, a sad grey character.  params: label ('AURA'), value (-10000), who
SCENES.counter = {
  draw(ctx, S) {
    ctx.fillStyle = '#9aa0a8'; ctx.fillRect(0, 0, W, H);
    const target = S.p.value ?? -10000, from = S.p.start ?? 0, v = Math.round(from + (target - from) * easeOut(clamp((S.lt - .35 * S.d) / (S.d * .5))));
    text(ctx, S.p.label || 'AURA', 540, 330, 110, '#fff', INK, 14, 'Poppins', 700);
    text(ctx, v.toLocaleString('en-US'), 540, 520, 190, target < from ? '#e0392f' : '#3fa35b', INK, 16, 'Poppins', 700);
    drawStick(ctx, C(CAST[S.p.who || 'dost'], { x: 540, y: 1300, s: 560, lean: -.15, face: { eyes: 'x', mouth: 'frown' }, arms: { L: [.1, -.05], R: [.1, -.05] } }));
  },
  cues: S => [['slide_down', S.t0 + .35 * S.d, .25]],
};
// "I was just warming up": hero stretching, friends unimpressed
SCENES.warmup = {
  draw(ctx, S) {
    parkBG(ctx, S.t); pushIn(ctx, S.lt, 360, 900, .02);
    const sw = Math.sin(S.t * 7);
    drawStick(ctx, C(HERO, { x: 360, y: 1380, s: 760, bob: Math.abs(sw) * .02, face: { eyes: 'happy', mouth: 'teeth', look: [.5, 0] }, arms: { L: [1.6 + sw * 1.2, -.2], R: [1.6 - sw * 1.2, -.2] } }));
    sweat(ctx, 520, 700 + (S.lt * 40) % 80, 28);
    drawStick(ctx, C(DOST, { x: 820, y: 1330, s: 540, flip: -1, face: { eyes: 'half', mouth: 'flat', look: [-.8, 0] }, arms: POSE.hips.arms }));
    drawStick(ctx, C(EXTRA, { x: 980, y: 1350, s: 480, flip: -1, face: { eyes: 'half', mouth: 'flat', look: [-.8, 0] } }));
    miniBoard(ctx, S);
  },
  cues: () => [],
};
// a close-up reaction.  params: who, eyes, mouth, burst (bool), bg colour, label
SCENES.react = {
  draw(ctx, S) {
    ctx.fillStyle = S.p.bg || '#2b2f4a'; ctx.fillRect(0, 0, W, H); pushIn(ctx, S.lt, 540, 800, .04);
    if (S.p.burst !== false) { const bs = backOut(clamp(S.lt / .25)); ctx.save(); ctx.translate(540, 650); ctx.scale(bs, bs); ctx.rotate(S.t * .3); burst(ctx, 0, 0, 520, 14, '#ffe14d', 9, .7); ctx.restore(); }
    drawStick(ctx, C(CAST[S.p.who || 'dost'], { x: 540, y: 2080, s: 1500, shadow: false, face: { eyes: S.p.eyes || 'wide', mouth: S.p.mouth || 'o', look: [0, -.2], browUp: 1.4 }, arms: { L: [2.6, .9], R: [2.6, .9] } }));
    sweat(ctx, 790, 760 + S.lt * 60, 46); sweat(ctx, 300, 820 + S.lt * 50, 38);
    if (S.p.label) text(ctx, S.p.label, 540, 260, 90, '#f2b52a', INK, 14, 'Poppins', 700);
  },
  cues: S => [['thud', S.t0, .6]],
};
// a big word slams in.  params: text, sub, bg
SCENES.bigword = {
  draw(ctx, S) {
    ctx.fillStyle = S.p.bg || (typeof EP !== 'undefined' && EP.bg ? EP.bg[1] : '#1d1f33'); ctx.fillRect(0, 0, W, H);
    const s = backOut(clamp(S.lt / .3)); ctx.save(); ctx.translate(540, 760); ctx.scale(s, s); ctx.font = '700 170px Poppins';
    const w = ctx.measureText(S.p.text || '').width; if (w > 960) ctx.scale(960 / w, 960 / w); text(ctx, S.p.text || '', 0, 0, 170, '#f2b52a', INK, 18, 'Poppins', 700); ctx.restore();
    if (S.p.sub) text(ctx, S.p.sub, 540, 960, 70, '#fff', INK, 10, 'Poppins', 700);
  },
  cues: S => [['thud', S.t0 + .05, .7]],
};
// end card: hero points at the viewer, a gold FOLLOW button pops in and gets tapped.  params: button, sub, tapAt
SCENES.follow = {
  draw(ctx, S) {
    const g = ctx.createRadialGradient(540, 760, 80, 540, 760, 1200); g.addColorStop(0, '#4b5a9c'); g.addColorStop(1, '#1d1f33'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(540, 700); ctx.rotate(S.t * .2); for (let i = 0; i < 14; i++) { ctx.rotate(TAU / 14); ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(40, 0); ctx.lineTo(0, -1500); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fill(); } ctx.restore();
    drawStick(ctx, C(HERO, { x: 540, y: 1010, s: 700, face: { eyes: 'smug', mouth: 'grin', look: [0, .3] }, arms: { L: [.3, -.1], R: [1.75, -.3] } }));
    const bp = backOut(clamp((S.lt - .25) / .35)), tap = S.at(S.p.tapAt, .65), pressed = S.t > tap && S.t < tap + .18;
    if (bp > 0) {
      ctx.save(); ctx.translate(540, 1110); ctx.scale(bp * (pressed ? .93 : 1), bp * (pressed ? .93 : 1));
      const label = S.p.button || 'FOLLOW FOR MORE'; ctx.font = '700 72px Poppins'; const w = ctx.measureText(label).width + 200;
      rrect(ctx, -w / 2, -70, w, 140, 70); fillStroke(ctx, '#f2b52a', 10); drawPiece(ctx, 'k', -w / 2 + 74, 40, 72, true, { shadow: false });
      text(ctx, label, 40, 4, 72, INK, INK, 0, 'Poppins', 700); ctx.restore();
      if (S.t > tap) { const q = clamp((S.t - tap) / .5); ctx.save(); ctx.globalAlpha = 1 - q; ctx.lineWidth = 10; ctx.strokeStyle = '#fff'; circle(ctx, 700, 1120, 30 + q * 120); ctx.stroke(); ctx.restore(); }
    }
    if (S.p.sub) text(ctx, S.p.sub, 540, 1475, 54, '#fff', INK, 8, 'Poppins', 700);
  },
  cues: S => [['pop', S.t0 + .3, .4], ['click', S.at(S.p.tapAt, .65), .8], ['ding', S.at(S.p.tapAt, .65) + .05, .3]],
};
