// ---------- chess props, drawn in the same ink-outline cartoon style ----------
const LIGHT_SQ = '#f3ddb0', DARK_SQ = '#b9773f';
const WHITE_PC = '#f6f2ea', BLACK_PC = '#2e2834';

// one piece, base centre at (x,y), height about s
function drawPiece(ctx, type, x, y, s, white = true, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(s, s);
  const fill = white ? WHITE_PC : BLACK_PC, lw = .05, hl = white ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,.16)';
  // contact shadow
  if (o.shadow !== false) { ellipse(ctx, 0, 0, .42, .07); ctx.fillStyle = 'rgba(40,20,30,.25)'; ctx.fill(); }
  // base
  rrect(ctx, -.38, -.14, .76, .14, .05); fillStroke(ctx, fill, lw);
  rrect(ctx, -.3, -.24, .6, .11, .04); fillStroke(ctx, fill, lw);
  const body = (top, wTop) => { path(ctx, [[-.25, -.22], [-wTop, top], [wTop, top], [.25, -.22]]); fillStroke(ctx, fill, lw); };
  if (type === 'p') { body(-.5, .1); circle(ctx, 0, -.62, .17); fillStroke(ctx, fill, lw); }
  else if (type === 'r') {
    body(-.72, .2);
    path(ctx, [[-.27, -.72], [-.27, -.95], [-.16, -.95], [-.16, -.86], [-.05, -.86], [-.05, -.95], [.05, -.95], [.05, -.86], [.16, -.86], [.16, -.95], [.27, -.95], [.27, -.72]]); fillStroke(ctx, fill, lw);
  } else if (type === 'b') {
    body(-.55, .1);
    ellipse(ctx, 0, -.78, .17, .25); fillStroke(ctx, fill, lw);
    line(ctx, .02, -.9, .12, -.74, .04, white ? INK : '#f6f2ea');
    circle(ctx, 0, -1.07, .06); fillStroke(ctx, fill, lw);
  } else if (type === 'n') {
    body(-.5, .18);
    path(ctx, [[-.2, -.48], [-.24, -.8], [-.1, -1.02], [.02, -1.08], [.06, -.98], [.3, -.84], [.34, -.72], [.22, -.66], [.06, -.72], [.2, -.48]]); fillStroke(ctx, fill, lw);
    circle(ctx, 0, -.86, .03); ctx.fillStyle = white ? INK : '#f6f2ea'; ctx.fill();
  } else if (type === 'q') {
    body(-.68, .14);
    path(ctx, [[-.24, -.68], [-.32, -.98], [-.16, -.82], [0, -1.04], [.16, -.82], [.32, -.98], [.24, -.68]]); fillStroke(ctx, fill, lw);
    for (const [bx, by] of [[-.32, -1.0], [0, -1.08], [.32, -1.0]]) { circle(ctx, bx, by, .05); fillStroke(ctx, white ? '#f2b52a' : '#f2b52a', .035); }
  } else if (type === 'k') {
    body(-.7, .16);
    path(ctx, [[-.24, -.7], [-.2, -.9], [.2, -.9], [.24, -.7]]); fillStroke(ctx, fill, lw);
    rrect(ctx, -.04, -1.2, .08, .32, .02); fillStroke(ctx, fill, lw);
    rrect(ctx, -.13, -1.1, .26, .08, .02); fillStroke(ctx, fill, lw);
  }
  // soft highlight stripe
  ctx.fillStyle = hl; rrect(ctx, -.18, -.5, .05, .22, .02); ctx.fill();
  ctx.restore();
}

// flat top-down board; pos = {'e4':'P', 'e8':'k', ...} upper = white
// Black's point of view: set per scene by build.js from the episode's "pov" (or a scene's "flip")
let BOARD_FLIP = false;
function drawBoard(ctx, x0, y0, size, pos = {}, o = {}) {
  const sq = size / 8, flip = o.flip ?? BOARD_FLIP;
  // frame
  rrect(ctx, x0 - 26, y0 - 26, size + 52, size + 52, 22); fillStroke(ctx, '#6b3b22', 10);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    ctx.fillStyle = (r + c) % 2 ? DARK_SQ : LIGHT_SQ; ctx.fillRect(x0 + c * sq, y0 + r * sq, sq + .5, sq + .5);
  }
  const at = n => { const f = 'abcdefgh'.indexOf(n[0]), r = +n[1];
    return flip ? [x0 + (7 - f + .5) * sq, y0 + (r - 1 + .5) * sq] : [x0 + (f + .5) * sq, y0 + (8 - r + .5) * sq]; };
  (o.hl || []).forEach(([n, col]) => { const [cx, cy] = at(n); ctx.fillStyle = col; ctx.fillRect(cx - sq / 2, cy - sq / 2, sq, sq); });
  rrect(ctx, x0, y0, size, size, 2); fillStroke(ctx, null, 8);
  // coordinates
  for (let i = 0; i < 8; i++) {
    text(ctx, (flip ? 'hgfedcba' : 'abcdefgh')[i], x0 + (i + .88) * sq, y0 + size - 14, 22, (i % 2) ? LIGHT_SQ : DARK_SQ, INK, 0, 'Poppins', 700);
    text(ctx, String(flip ? i + 1 : 8 - i), x0 + 12, y0 + (i + .15) * sq, 22, (i % 2) ? LIGHT_SQ : DARK_SQ, INK, 0, 'Poppins', 700);
  }
  for (const n of Object.keys(pos).sort((a, b) => at(a)[1] - at(b)[1])) { const [cx, cy] = at(n); const p = pos[n]; drawPiece(ctx, p.toLowerCase(), cx, cy + sq * .38, sq * .78, p === p.toUpperCase(), { shadow: false }); }
  return at;
}

// fat cartoon arrow between two points
function moveArrow(ctx, a, b, col = '#e0392f', w = 30, prog = 1) {
  const ex = lerp(a[0], b[0], prog), ey = lerp(a[1], b[1], prog);
  const ang = Math.atan2(ey - a[1], ex - a[0]); const L = Math.hypot(ex - a[0], ey - a[1]);
  ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(ang);
  path(ctx, [[0, -w / 2], [L - w * 1.6, -w / 2], [L - w * 1.6, -w * 1.25], [L, 0], [L - w * 1.6, w * 1.25], [L - w * 1.6, w / 2], [0, w / 2]]);
  ctx.globalAlpha = .92; fillStroke(ctx, col, 7); ctx.restore();
}

// table seen from the front with a squashed board on it
function drawTableScene(ctx, cx, topY, w, pos) {
  // board in perspective (squash)
  ctx.save(); ctx.translate(cx, topY + 40); ctx.scale(1, .36); ctx.translate(-cx, -(topY + 40));
  const size = w * .62;
  rrect(ctx, cx - size / 2 - 18, topY + 40 - size / 2 - 18, size + 36, size + 36, 14); fillStroke(ctx, '#6b3b22', 12);
  const sq = size / 8;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { ctx.fillStyle = (r + c) % 2 ? DARK_SQ : LIGHT_SQ; ctx.fillRect(cx - size / 2 + c * sq, topY + 40 - size / 2 + r * sq, sq + .5, sq + .5); }
  ctx.restore();
}
