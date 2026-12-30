// =====================================================================================
//  Episodes 22-27: six different looks (CCTV, puzzle with timer, jail, boxing, newspaper, mugshot). Chess pieces only.
// =====================================================================================
function gradBG(ctx, a, b) { const g = ctx.createRadialGradient(540, 860, 80, 540, 900, 1250); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(-60, -60, W + 120, H + 120); }
// night camera: a masked pawn sneaks past
SCENES.cover_cctv = {
  draw(ctx, S) {
    gradBG(ctx, '#1d4a35', '#07150e'); ctx.save(); rrect(ctx, 50, 610, 980, 760, 14); ctx.clip(); gradBG(ctx, '#3f8f68', '#123524');
    for (let i = 0; i < 7; i++) line(ctx, 540 + (i - 3) * 90, 1080, 540 + (i - 3) * 330, 1380, 5, 'rgba(10,40,25,.7)'); [1080, 1140, 1230, 1360].forEach(y => line(ctx, 40, y, 1040, y, 5, 'rgba(10,40,25,.7)')); rrect(ctx, 760, 760, 180, 320, 6); fillStroke(ctx, '#1a4a32', 8);
    const x = lerp(260, 640, clamp(S.lt / Math.max(1, S.d))); ellipse(ctx, x, 1300, 130, 20); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill(); leggyPiece(ctx, 'p', x, 1300, 400, true, S.t * .7);
    const b = Math.abs(Math.sin(S.t * .7 * 11)) * 16, ey = 1200 - b - 400 * .98; rrect(ctx, x - 78, ey - 24, 156, 48, 22); ctx.fillStyle = '#111'; ctx.fill(); [-1, 1].forEach(s => { ellipse(ctx, x + s * 32, ey, 20, 14); ctx.fillStyle = '#fff'; ctx.fill(); circle(ctx, x + s * 32 + Math.sin(S.t * 4) * 8, ey, 7); ctx.fillStyle = INK; ctx.fill(); });
    ctx.fillStyle = 'rgba(0,0,0,.14)'; for (let y = 610; y < 1370; y += 12) ctx.fillRect(50, y, 980, 4); const sy = 610 + (S.t * 260) % 760; ctx.fillStyle = 'rgba(190,255,220,.13)'; ctx.fillRect(50, sy, 980, 46); ctx.restore();
    rrect(ctx, 50, 610, 980, 760, 14); fillStroke(ctx, null, 12); if (S.t % 1 < .6) { circle(ctx, 100, 662, 15); ctx.fillStyle = '#ff3b30'; ctx.fill(); } T(ctx, 'REC', 165, 666, 46, '#fff'); T(ctx, 'CAM 05   02:47:' + String(10 + Math.floor(S.t % 40)).padStart(2, '0'), 800, 666, 40, '#fff');
    coverTitle(ctx, S, 330);
  }, cues: S => [['click', S.t0 + .15, .4]],
};
// a rook in the spotlight, question marks around it
SCENES.cover_puzzle = {
  draw(ctx, S) {
    gradBG(ctx, '#5b3fa0', '#170f33'); ctx.save(); path(ctx, [[430, 560], [650, 560], [930, 1370], [150, 1370]]); ctx.fillStyle = 'rgba(255,240,170,.2)'; ctx.fill(); ctx.restore(); ellipse(ctx, 540, 1370, 390, 62); ctx.fillStyle = 'rgba(255,240,170,.35)'; ctx.fill();
    const k = 1 + Math.sin(S.t * 5) * .015; ctx.save(); ctx.translate(540, 1370); ctx.scale(k, k); drawPiece(ctx, 'r', 0, 0, 560, true); ctx.restore();
    [[150, 760, 170], [930, 800, 190], [210, 1080, 120], [890, 1100, 130]].forEach(([x, y, s], i) => { const q = Math.sin(S.t * 3 + i * 1.7); text(ctx, '?', x, y + q * 16, s, '#fff', INK, 24, 'Poppins', 700); }); coverTitle(ctx, S, 330);
  }, cues: S => [['pop', S.t0 + .4, .3]],
};
// the king in jail, three of his own pawns as guards
SCENES.cover_jail = {
  draw(ctx, S) {
    ctx.fillStyle = '#6b7280'; ctx.fillRect(-60, -60, W + 120, H + 120); for (let r = 0; r < 26; r++) { line(ctx, -60, r * 78, W + 60, r * 78, 6, '#565d6b'); for (let c = 0; c < 8; c++) line(ctx, c * 160 + (r % 2) * 80, r * 78, c * 160 + (r % 2) * 80, r * 78 + 78, 6, '#565d6b'); }
    rrect(ctx, 200, 590, 680, 720, 10); fillStroke(ctx, '#22252e', 16); const sh = Math.sin(S.t * 22) * 4; drawPiece(ctx, 'k', 540 + sh, 1240, 470, true, { shadow: false }); pieceEyes(ctx, 540 + sh, 1035, 30, 0, .7);
    for (let i = 0; i < 7; i++) { rrect(ctx, 232 + i * 98, 598, 28, 704, 6); fillStroke(ctx, '#aeb6c4', 8); } rrect(ctx, 200, 590, 680, 720, 10); fillStroke(ctx, null, 16);
    ctx.fillStyle = '#3c414d'; ctx.fillRect(-60, 1450, W + 120, 600); line(ctx, -60, 1450, W + 60, 1450, 10); [215, 540, 865].forEach((x, i) => { const b = Math.sin(S.t * 3 + i) * 5; drawPiece(ctx, 'p', x, 1560 + b, 330, true); }); coverTitle(ctx, S, 330);
  }, cues: S => [['thud', S.t0 + .12, .5]],
};
// boxing night: bishop against knight.  params: title, bell (word)
SCENES.cover_boxing = {
  draw(ctx, S) {
    ctx.fillStyle = '#b3261e'; ctx.fillRect(-60, -60, W + 120, H + 120); path(ctx, [[600, -60], [W + 80, -60], [W + 80, H + 60], [480, H + 60]]); ctx.fillStyle = '#1f4fa8'; ctx.fill(); for (let i = 0; i < 26; i++) { const a = (i * 97) % W, y = 560 + (i * 53) % 260; circle(ctx, a, y, 8 + i % 5); ctx.fillStyle = `rgba(255,255,255,${.12 + .12 * Math.sin(S.t * 6 + i)})`; ctx.fill(); }
    ctx.fillStyle = '#e9e2d0'; ctx.fillRect(-60, 1400, W + 120, 700); line(ctx, -60, 1400, W + 60, 1400, 10); [1010, 1140, 1270].forEach((y, i) => line(ctx, -60, y, W + 60, y, 15, ['#fff', '#ffc531', '#fff'][i]));
    const p = Math.max(0, Math.sin(S.t * 5)) * 34, q = Math.max(0, Math.sin(S.t * 5 + Math.PI)) * 34; drawPiece(ctx, 'b', 265 + p, 1440, 470, true, { rot: .05 + p * .002 }); drawPiece(ctx, 'n', 815 - q, 1440, 470, false, { rot: -.05 - q * .002 });
    const k = 1 + Math.sin(S.t * 7) * .04; ctx.save(); ctx.translate(540, 1080); ctx.scale(k, k); burst(ctx, 0, 0, 125, 12, '#ffe14d', 9, .7); T(ctx, 'VS', 0, 6, 92); ctx.restore(); coverTitle(ctx, S, 330);
  }, cues: S => [['ding', S.t0 + .1, .6], ['ding', S.t0 + .35, .5]],
};
// old newspaper about the 1989 game.  params: title
SCENES.cover_record = {
  draw(ctx, S) {
    gradBG(ctx, '#4b4238', '#1c1712'); pushIn(ctx, S.lt, 540, 960, .015); ctx.save(); paper(ctx, 540, 990, 860, 840, -.02, '#efe6cf'); T(ctx, 'CHESS SAMACHAR', 0, -335, 84); line(ctx, -390, -278, 390, -278, 6); T(ctx, 'BELGRADE, 1989', 0, -236, 40); line(ctx, -390, -200, 390, -200, 6);
    T(ctx, '269 CHAAL', 0, -115, 128, '#b3261e'); T(ctx, '20 GHANTE SE ZYADA!', 0, -20, 56); drawPiece(ctx, 'k', -225, 330, 265, true, { shadow: false }); drawPiece(ctx, 'k', 225, 330, 265, false, { shadow: false }); circle(ctx, 0, 190, 92); fillStroke(ctx, '#fff', 9); const a = S.t * 5; line(ctx, 0, 190, Math.sin(a) * 64, 190 - Math.cos(a) * 64, 8); line(ctx, 0, 190, Math.sin(a / 12) * 42, 190 - Math.cos(a / 12) * 42, 11); ctx.restore(); coverTitle(ctx, S, 300);
  }, cues: S => [['pop', S.t0 + .3, .3]],
};
// police mugshot of the bishop.  params: title
SCENES.cover_mugshot = {
  draw(ctx, S) {
    ctx.fillStyle = '#c9ced6'; ctx.fillRect(-60, -60, W + 120, H + 120); for (let i = 0; i < 9; i++) { line(ctx, -60, 600 + i * 100, W + 60, 600 + i * 100, i % 2 ? 3 : 6, '#9aa2ae'); if (i % 2 === 0) T(ctx, String(7 - i / 2) + ' ft', 90, 575 + i * 100, 40, '#7b8492'); }
    drawPiece(ctx, 'b', 540, 1390, 620, false, { shadow: false }); pieceEyes(ctx, 540, 945, 33, Math.sin(S.t * 3), .2); rrect(ctx, 250, 1050, 580, 220, 12); fillStroke(ctx, '#1c1c24', 10); T(ctx, 'JURM:', 540, 1104, 54, '#ffc531'); T(ctx, 'GALAT RANG', 540, 1200, 88, '#fff');
    const f = S.lt > .25 && S.lt < .4 ? 1 - (S.lt - .25) / .15 : S.lt > 1.6 && S.lt < 1.75 ? 1 - (S.lt - 1.6) / .15 : 0; coverTitle(ctx, S, 330); if (f > 0) { ctx.fillStyle = `rgba(255,255,255,${f * .85})`; ctx.fillRect(-60, -60, W + 120, H + 120); }
  }, cues: S => [['click', S.t0 + .25, .6], ['click', S.t0 + 1.6, .6]],
};
// the endless game: move counter, day and night, both kings nodding off.  params: n0, to, sleep (word)
SCENES.story_counter = {
  draw(ctx, S) {
    const p = clamp(S.lt / Math.max(1, S.d * .85)), n = Math.round(lerp(S.p.n0 || 1, S.p.to || 269, p)), day = (Math.sin(p * Math.PI * 6) + 1) / 2; ctx.fillStyle = '#141b3a'; ctx.fillRect(-60, -60, W + 120, H + 120); ctx.globalAlpha = day; ctx.fillStyle = '#7cc8f2'; ctx.fillRect(-60, -60, W + 120, H + 120); ctx.globalAlpha = 1;
    circle(ctx, 870, lerp(900, 560, day), 80); ctx.fillStyle = '#ffd23a'; ctx.fill(); circle(ctx, 200, lerp(560, 900, day), 62); ctx.fillStyle = '#e8ecff'; ctx.fill(); ctx.fillStyle = '#7a4a2a'; ctx.fillRect(-60, 1240, W + 120, 900); line(ctx, -60, 1240, W + 60, 1240, 10);
    const s = S.t > S.at(S.p.sleep, .5), r = s ? .16 + Math.sin(S.t * 2) * .03 : 0; drawPiece(ctx, 'k', 230, 1290, 380, true, { rot: -r }); drawPiece(ctx, 'k', 850, 1290, 380, false, { rot: r });
    if (s) [[330, 830], [740, 830]].forEach(([x, y], i) => { const z = (S.t * .7 + i * .4) % 1; ctx.save(); ctx.globalAlpha = 1 - z; text(ctx, 'Z', x + z * 60, y - z * 170, 70 + z * 50, '#fff', INK, 14, 'Poppins', 700); ctx.restore(); });
    rrect(ctx, 330, 270, 420, 250, 26); fillStroke(ctx, '#1c1c24', 12); T(ctx, 'CHAAL', 540, 322, 48, '#ffc531'); T(ctx, String(n), 540, 430, 150, '#fff');
  }, cues: S => Array.from({ length: Math.floor(S.d / .25) }, (_, k) => ['click', S.t0 + k * .25, .14]),
};
