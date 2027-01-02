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

// ---------- poster covers: no stick figures (channel owner, Dec 30) ----------
function woodWall(ctx) { ctx.fillStyle = '#7a4a2a'; ctx.fillRect(-50, -50, W + 100, H + 100); for (let i = 0; i < 9; i++) line(ctx, -50, i * 250, W + 50, i * 250, 7, '#5c351c'); }
function paper(ctx, x, y, w, h, rot, c = '#f0dcae') { ctx.translate(x, y); ctx.rotate(rot); rrect(ctx, -w / 2 + 12, -h / 2 + 16, w, h, 8); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill(); rrect(ctx, -w / 2, -h / 2, w, h, 8); fillStroke(ctx, c, 10); [[-1, -1], [1, -1]].forEach(([a, b]) => { circle(ctx, a * (w / 2 - 38), b * (h / 2 - 38), 13); fillStroke(ctx, '#e0392f', 5); }); }
const T = (ctx, s, x, y, z, c = INK) => text(ctx, s, x, y, z, c, INK, 0, 'Poppins', 700);
// MISSING poster of the king; the knight looks in from the side.  params: title [lines]
SCENES.poster_laapata = {
  draw(ctx, S) {
    woodWall(ctx); pushIn(ctx, S.lt, 540, 960, .015);
    ctx.save(); paper(ctx, 540, 960, 680, 800, .025); T(ctx, 'LAAPATA', 0, -285, 122, '#b3261e'); rrect(ctx, -185, -205, 370, 350, 6); fillStroke(ctx, '#cfe3f5', 9); drawPiece(ctx, 'k', 0, 130, 285, true, { shadow: false }); pieceEyes(ctx, 0, 5, 21, Math.sin(S.t * 5), .1);
    T(ctx, 'Aakhri baar dekha gaya:', 0, 205, 44); T(ctx, 'GHODE KE PAAS', 0, 268, 62, '#b3261e'); ctx.restore();
    const p = easeOut(clamp((S.lt - .9) / .5)), b = Math.sin(S.t * 3) * 8; if (p > 0) { leggyPiece(ctx, 'n', lerp(1330, 930, p), 1640, 350, false, S.t, p < 1 ? 1 : 0); text(ctx, '?', lerp(1250, 1000, p), 1090 + b, 120, '#fff', INK, 22, 'Poppins', 700); }
    coverTitle(ctx, S, 300);
  },
  cues: S => [['whoosh', S.t0 + .9, .3], ['pop', S.t0 + 1.3, .3]],
};
// breaking-news screen: the pawn is on the run, the king behind it.  params: title [lines]
SCENES.poster_news = {
  draw(ctx, S) {
    ctx.fillStyle = '#141b3a'; ctx.fillRect(0, 0, W, H); pushIn(ctx, S.lt, 540, 900, .012);
    rrect(ctx, 50, 570, 980, 720, 18); fillStroke(ctx, '#2b3a78', 12); ctx.save(); rrect(ctx, 56, 576, 968, 708, 14); ctx.clip();
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const x = ((i * 160 - S.t * 260) % 1440 + 1440) % 1440 - 160; ctx.fillStyle = (i + j) % 2 ? '#34468c' : '#2b3a78'; ctx.fillRect(x, 576 + j * 110, 161, 111); }
    ctx.fillStyle = '#1a2450'; ctx.fillRect(50, 1130, 980, 170); const b = Math.abs(Math.sin(S.t * 11)) * 16, b2 = Math.abs(Math.sin(S.t * 13 + 1)) * 20;
    drawPiece(ctx, 'k', 330, 1160 - b, 330, false, { rot: .1, shadow: false }); drawPiece(ctx, 'p', 775 + Math.sin(S.t * 3) * 14, 1160 - b2, 310, true, { rot: .13, shadow: false });
    for (let i = 0; i < 3; i++) { const q = (S.lt * 2 + i / 3) % 1; line(ctx, 610 - q * 40, 930 + i * 70, 550 - q * 90, 930 + i * 70, 10, `rgba(255,255,255,${.9 - q * .8})`); }
    ctx.restore(); rrect(ctx, 80, 600, 190, 66, 10); fillStroke(ctx, '#e0392f', 6); if (S.t % 1 < .65) { circle(ctx, 112, 633, 12); ctx.fillStyle = '#fff'; ctx.fill(); } T(ctx, 'LIVE', 188, 636, 46, '#fff');
    rrect(ctx, 50, 1180, 980, 110, 8); fillStroke(ctx, '#ffc531', 9); T(ctx, 'PYAADA FARAAR, RAJA PEECHE', 540, 1238, 56);
    coverTitle(ctx, S, 330);
  },
  cues: S => [['ding', S.t0 + .1, .35], ['whoosh', S.t0 + .9, .2]],
};
// end card in the poster style.  params: sub, tapAt, piece
SCENES.follow_poster = {
  draw(ctx, S) {
    if (S.p.wall) gradBG(ctx, S.p.wall[0], S.p.wall[1]); else woodWall(ctx); pushIn(ctx, S.lt, 540, 960, .015); const s = backOut(clamp(S.lt / .3)), tp = S.t - S.at(S.p.tapAt, .6), k = tp > 0 && tp < .16 ? .93 : 1;
    ctx.save(); ctx.translate(540, 735); ctx.scale(lerp(1.14, 1.28, s), lerp(1.14, 1.28, s)); ctx.translate(-540, -820); paper(ctx, 540, 820, 660, 780, -.03); T(ctx, S.p.head || 'ROZ EK RAAZ', 0, -275, S.p.headSize || 92); rrect(ctx, -180, -200, 360, 340, 6); const w = Math.floor(S.lt / .7) % 2 === 1; fillStroke(ctx, w ? DARK_SQ : LIGHT_SQ, 9); drawPiece(ctx, S.p.piece || 'n', 0, 122, 310, w, { shadow: false });
    ctx.save(); ctx.translate(0, 255); ctx.scale(k, k); rrect(ctx, -250, -62, 500, 124, 24); fillStroke(ctx, tp > 0 ? '#3fa35b' : '#e0392f', 9); T(ctx, tp > 0 ? 'FOLLOWED' : 'FOLLOW', 0, 5, 74, '#fff'); ctx.restore(); ctx.restore();
    if (S.p.sub) { ctx.font = `700 78px Poppins`; const z = Math.min(78, 78 * 900 / ctx.measureText(S.p.sub).width), b = backOut(clamp((S.lt - .25) / .3)); ctx.save(); ctx.translate(540, 1490); ctx.scale(b, b); text(ctx, S.p.sub, 0, 0, z, '#ffc531', INK, 16, 'Poppins', 700); ctx.restore(); }
  },
  cues: S => [['whoosh', S.t0, .2], ['click', S.at(S.p.tapAt, .6), .6]],
};

// the free guide: its cover on a phone-sized page, "PDF" typed into a comment box, then the follow button
SCENES.pdf_poster = {
  draw(ctx, S) {
    gradBG(ctx, S.p.wall[0], S.p.wall[1]); pushIn(ctx, S.lt, 540, 960, .015); const s = backOut(clamp(S.lt / .3));
    ctx.save(); ctx.translate(540, 645); ctx.scale(lerp(1.06, 1.18, s), lerp(1.06, 1.18, s)); ctx.rotate(-.025);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16; rrect(ctx, -250, -370, 500, 700, 26); const g = ctx.createLinearGradient(0, -370, 0, 330); g.addColorStop(0, '#39426e'); g.addColorStop(1, '#1d2030'); ctx.fillStyle = g; ctx.fill(); ctx.restore();
    rrect(ctx, -250, -370, 500, 700, 26); ctx.lineWidth = 8; ctx.strokeStyle = '#ffc531'; ctx.stroke();
    text(ctx, 'CHESS GUIDE', 0, -288, 44, '#fff'); text(ctx, '0 se 1500', 0, -190, 92, '#ffc531'); text(ctx, '35 pages, free', 0, -105, 40, '#dfe3f2');
    const q = 88; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { ctx.fillStyle = (r + c) % 2 ? DARK_SQ : LIGHT_SQ; ctx.fillRect(-2 * q + c * q, -50 + r * q, q + .5, q + .5); }
    [['k', 1, 0, true], ['q', 2, 1, false], ['n', 0, 2, true], ['r', 3, 3, false]].forEach(([k, c, r, w]) => drawPiece(ctx, k, -2 * q + c * q + q / 2, -50 + r * q + q * .93, q * 1.05, w, { shadow: false })); ctx.restore();
    // the comment box: P, D, F appear as the word is said
    const tp = S.t - S.at('pdf', 1.4), n = tp < 0 ? 0 : Math.min(3, 1 + Math.floor(tp / .12)), y = 1140;
    rrect(ctx, 90, y - 74, 900, 148, 74); fillStroke(ctx, '#fff', 8); drawPiece(ctx, 'n', 178, y + 46, 100, false, { shadow: false });
    if (n) text(ctx, 'PDF'.slice(0, n), 262, y + 4, 92, '#14121a', INK, 0, 'Poppins', 700, 'left'); else text(ctx, 'Comment karo...', 262, y + 4, 56, '#8b8894', INK, 0, 'Poppins', 600, 'left');
    circle(ctx, 912, y, 50); ctx.fillStyle = n === 3 ? '#2f8df0' : '#c9c6d2'; ctx.fill(); ctx.save(); ctx.translate(912, y); ctx.strokeStyle = '#fff'; ctx.lineWidth = 10; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(0, 20); ctx.lineTo(0, -20); ctx.moveTo(-16, -4); ctx.lineTo(0, -20); ctx.lineTo(16, -4); ctx.stroke(); ctx.restore();
    const ft = S.t - S.at('follow', 3), k = ft > 0 && ft < .16 ? .93 : 1;
    ctx.save(); ctx.translate(540, 1490); ctx.scale(k, k); rrect(ctx, -330, -72, 660, 144, 28); fillStroke(ctx, ft > 0 ? '#3fa35b' : '#e0392f', 8); text(ctx, ft > 0 ? 'FOLLOWED' : 'FOLLOW', 0, 5, 84, '#fff'); ctx.restore();
  },
  cues: S => [['whoosh', S.t0, .2], ['click', S.at('pdf', 1.4), .5], ['click', S.at('follow', 3), .6]],
};
