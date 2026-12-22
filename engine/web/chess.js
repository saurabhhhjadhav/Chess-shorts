// ---------- flat wooden-colour board, like on chess sites (pieces: pieces.js) ----------
const LIGHT_SQ = '#edd6b0', DARK_SQ = '#b2805b';
const HL_MOVE = '#dbc34c';                   // last move: from + to square
const HL_DANGER = 'rgba(232,64,44,.72)';     // king in check, a target
const CHECK_SQ = '#e5533d';                   // a king in check
const ARROW_RED = '#f8553f';
const PIECE_S = .647, PIECE_DY = .378;       // piece size and base offset inside a square (45-unit piece box = 1 square)

// squares of kings that are in check: they turn red by themselves, like on chess sites
function checkedKings(pos) {
  const F = 'abcdefgh', get = (f, r) => (f < 0 || f > 7 || r < 1 || r > 8) ? null : (pos[F[f] + r] || ''), out = [];
  for (const [king, white] of [['K', true], ['k', false]]) {
    const n = Object.keys(pos).find(q => pos[q] === king); if (!n) continue;
    const f = F.indexOf(n[0]), r = +n[1], foe = c => white ? c : c.toUpperCase();        // enemy letter for a lower-case piece code
    let hit = [-1, 1].some(d => get(f + d, r + (white ? 1 : -1)) === foe('p'))
      || [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].some(([a, b]) => get(f + a, r + b) === foe('n'));
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      for (let k = 1; !hit && k < 8; k++) { const c = get(f + a * k, r + b * k); if (c === null) break; if (c) { hit = c === foe('q') || c === foe(a && b ? 'b' : 'r'); break; } }
    }
    if (hit) out.push(n);
  }
  return out;
}

// Black's point of view: set per scene by build.js from the episode's "pov" (or a scene's "flip")
let BOARD_FLIP = false;
function drawBoard(ctx, x0, y0, size, pos = {}, o = {}) {
  const sq = size / 8, flip = o.flip ?? BOARD_FLIP;
  if (size > 600) { const b = 10; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 14; rrect(ctx, x0 - b, y0 - b, size + 2 * b, size + 2 * b, 6); ctx.fillStyle = '#3d2916'; ctx.fill(); ctx.restore(); }   // thin dark border
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { ctx.fillStyle = (r + c) % 2 ? DARK_SQ : LIGHT_SQ; ctx.fillRect(x0 + c * sq, y0 + r * sq, sq + .5, sq + .5); }
  const at = n => { const f = 'abcdefgh'.indexOf(n[0]), r = +n[1];
    return flip ? [x0 + (7 - f + .5) * sq, y0 + (r - 1 + .5) * sq] : [x0 + (f + .5) * sq, y0 + (8 - r + .5) * sq]; };
  (o.hl || []).forEach(([n, col]) => { const [cx, cy] = at(n); ctx.fillStyle = col; ctx.fillRect(cx - sq / 2, cy - sq / 2, sq, sq); });
  checkedKings(o.checkPos || pos).forEach(n => { const [cx, cy] = at(n); ctx.fillStyle = CHECK_SQ; ctx.fillRect(cx - sq / 2, cy - sq / 2, sq, sq); });
  // coordinates in the corners of the edge squares, in the opposite square colour
  const fs = Math.round(sq * .21);
  for (let i = 0; i < 8; i++) {
    const rowDark = i % 2 === 1, colDark = i % 2 === 0;   // left column / bottom row square colours
    text(ctx, String(flip ? i + 1 : 8 - i), x0 + sq * .065, y0 + i * sq + sq * .17, fs, rowDark ? LIGHT_SQ : DARK_SQ, INK, 0, 'Poppins', 700, 'left');
    text(ctx, (flip ? 'hgfedcba' : 'abcdefgh')[i], x0 + (i + 1) * sq - sq * .07, y0 + size - sq * .13, fs, colDark ? LIGHT_SQ : DARK_SQ, INK, 0, 'Poppins', 700, 'right');
  }
  for (const n of Object.keys(pos).sort((a, b) => at(a)[1] - at(b)[1])) { const [cx, cy] = at(n); const p = pos[n]; drawPiece(ctx, p.toLowerCase(), cx, cy + sq * PIECE_DY, sq * PIECE_S, p === p.toUpperCase(), { shadow: false }); }
  return at;
}

// see-through arrow like on chess sites
function moveArrow(ctx, a, b, col = '#e0392f', w = 30, prog = 1) {
  const ex = lerp(a[0], b[0], prog), ey = lerp(a[1], b[1], prog);
  const ang = Math.atan2(ey - a[1], ex - a[0]), L = Math.hypot(ex - a[0], ey - a[1]), h = w * 1.7;
  if (L < h) return;
  ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(ang); ctx.globalAlpha = .72; ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(w * .6, -w / 2); ctx.lineTo(L - h, -w / 2); ctx.lineTo(L - h, -w * 1.15); ctx.lineTo(L, 0); ctx.lineTo(L - h, w * 1.15); ctx.lineTo(L - h, w / 2); ctx.lineTo(w * .6, w / 2); ctx.closePath(); ctx.fill(); ctx.restore();
}
