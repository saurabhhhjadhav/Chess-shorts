// =====================================================================================
//  "Raaz" format (from ep 20): one secret, 30-35 s, chess pieces as characters on the cover, jokes only about the chess itself.
// =====================================================================================
// a chess piece with legs.  run: 0 = standing
function leggyPiece(ctx, k, x, y, size, white, t, run = 1) {
  const b = run ? Math.abs(Math.sin(t * 11)) * 16 : 0;
  [0, Math.PI].forEach((ph, i) => { const a = run ? Math.sin(t * 11 + ph) * .9 : (i ? .12 : -.12), hx = x + (i ? 1 : -1) * size * .13, hy = y - 118 - b, kx = hx + Math.sin(a) * 62, ky = hy + Math.cos(a) * 62, fx = kx + Math.sin(a - (run ? .7 : 0)) * 60, fy = ky + Math.cos(a - (run ? .7 : 0)) * 60; ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 19; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.lineTo(fx + 30, fy); ctx.stroke(); ctx.restore(); });
  drawPiece(ctx, k, x, y - 100 - b, size, white, { shadow: false });
}
function pieceEyes(ctx, x, y, r, lx = 0, ly = 0) { [-1, 1].forEach(s => { circle(ctx, x + s * r * 1.15, y, r); fillStroke(ctx, '#fff', 6); circle(ctx, x + s * r * 1.15 + lx * r * .45, y + ly * r * .45, r * .42); ctx.fillStyle = INK; ctx.fill(); }); }
// the king hides in a bush, the knight looks the wrong way.  params: title [lines]
SCENES.hook_chhupo = {
  draw(ctx, S) {
    parkBG(ctx, S.t); pushIn(ctx, S.lt, 540, 960, .012); const sh = Math.sin(S.t * 26) * 4, look = Math.sin(S.t * 2.2);
    drawPiece(ctx, 'k', 270 + sh, 1290, 430, true, { shadow: false }); pieceEyes(ctx, 270 + sh, 1090, 30, 1, .1);
    [[130, 1330, 130], [280, 1290, 150], [430, 1335, 125]].forEach(([x, y, r]) => { circle(ctx, x, y, r); fillStroke(ctx, '#3fa35b', 10); }); ctx.fillStyle = '#3fa35b'; ctx.fillRect(70, 1310, 420, 120); [[190, 1330], [330, 1300], [400, 1370], [120, 1370]].forEach(([x, y]) => { circle(ctx, x, y, 15); ctx.fillStyle = '#6cc97f'; ctx.fill(); });
    ctx.save(); ctx.translate(775, 0); ctx.scale(-1, 1); leggyPiece(ctx, 'n', 0, 1450, 400, false, S.t, 0); ctx.restore();
    const q = .5 + look * .5; text(ctx, '?', 660 + q * 20, 880 - q * 16, 130, '#fff', INK, 22, 'Poppins', 700); text(ctx, '?', 960 - q * 16, 850 + q * 14, 100, '#fff', INK, 20, 'Poppins', 700);
    coverTitle(ctx, S);
  },
  cues: S => [['pop', S.t0 + .4, .3]],
};
// a pawn runs, the king runs after it.  params: title [lines]
SCENES.hook_race = {
  draw(ctx, S) {
    drawSky(ctx, '#ff9d5c', '#ffe3b0', -200, 1200); circle(ctx, 820, 700, 110); ctx.fillStyle = '#fff3c0'; ctx.fill(); ctx.fillStyle = '#b98a5a'; ctx.fillRect(-100, 1400, W + 200, 700); line(ctx, -100, 1400, W + 100, 1400, 10); ctx.fillStyle = '#ffd23a'; ctx.fillRect(-100, 1470, W + 200, 26);
    for (let i = 0; i < 6; i++) { const x = ((i * 260 - S.t * 520) % 1560 + 1560) % 1560 - 200; rrect(ctx, x, 1580, 150, 26, 8); ctx.fillStyle = '#9a6f44'; ctx.fill(); rrect(ctx, x + 60, 960, 26, 440, 4); fillStroke(ctx, '#7a5a8a', 7); }
    leggyPiece(ctx, 'k', 270, 1460, 430, false, S.t); leggyPiece(ctx, 'p', 790 + Math.sin(S.t * 3) * 16, 1460, 380, true, S.t * 1.25 + 1);
    for (let i = 0; i < 3; i++) { const q = (S.lt * 2 + i / 3) % 1; line(ctx, 590 - q * 50, 1130 + i * 80, 530 - q * 110, 1130 + i * 80, 10, `rgba(255,255,255,${.9 - q * .8})`); }
    [[455, 960], [500, 1040]].forEach(([x, y], i) => { const q = (S.t * 1.6 + i * .5) % 1; ellipse(ctx, x - q * 40, y - q * 30, 11, 17); fillStroke(ctx, '#7fd0ff', 5); });
    coverTitle(ctx, S);
  },
  cues: S => [['whoosh', S.t0 + .2, .25]],
};
