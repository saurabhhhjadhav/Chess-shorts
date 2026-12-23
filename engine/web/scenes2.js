// =====================================================================================
//  More scenes: life-story tangents, the regret beat, multi-move boards, lesson boards.
//  Loaded after scenes.js. Same S interface (see scenes.js).
// =====================================================================================
const GIRL = { cols: ['#e86aa6', '#e86aa6'], hat: 'none', belt: false };
const RIDER = { cols: ['#d32f2f', '#d32f2f'], hat: 'none', belt: false };
function cap(ctx, x, y, s, flip = 1, c = '#d32f2f') { const [hx, hy, hr] = HEADP(x, y, s); ctx.beginPath(); ctx.arc(hx, hy - hr * .15, hr * 1.02, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); fillStroke(ctx, c, 6); rrect(ctx, flip > 0 ? hx - hr * .1 : hx - hr * 1.5, hy - hr * .28, hr * 1.6, hr * .22, hr * .1); fillStroke(ctx, c, 6); }
CAST.girl = GIRL;
function girl(ctx, x, y, s, extra = {}) { bun(ctx, x, y, s, extra.flip || 1); drawStick(ctx, C(GIRL, Object.assign({ x, y, s }, extra))); }

// several plies on one board.  params: plies [first, last] (inclusive), at [words or fractions per ply], title, hl, fx (same as board_move)
SCENES.board_seq = {
  steps(S) {
    const [a, b] = S.p.plies, n = b - a + 1, at = S.p.at || [];
    const land = Array.from({ length: n }, (_, k) => S.at(at[k], (k + 1) / (n + 1)));
    // a reply given as a fraction lands midway between the spoken moves around it, so moves never overlap or jump
    for (let k = 1; k < n - 1; k++) if (typeof at[k] === 'number' && typeof at[k + 1] === 'string') land[k] = (land[k - 1] + land[k + 1]) / 2;
    for (let k = 1; k < n; k++) land[k] = Math.max(land[k], land[k - 1] + .2);
    return land.map((l, k) => ({ ply: a + k, land: l, t0: Math.max(S.t0 + .1, l - SLIDE, k ? land[k - 1] + .02 : 0) }));
  },
  draw(ctx, S) {
    boardBG(ctx); if (!stampDown(S)) titleText(ctx, S.p.title, S.lt, 200, 72);
    const steps = this.steps(S); let pos = posAfter(steps[0].ply), moving = null, last = null, from = null;
    for (const st of steps) {
      const u = EP.moves[st.ply];
      if (S.t >= st.land) { pos = applyUci(pos, u); last = u.slice(2, 4); from = u.slice(0, 2); }
      else if (S.t > st.t0) { moving = { st, u }; break; } else break;
    }
    const shown = Object.assign({}, pos); let piece = null;
    if (moving) { piece = shown[moving.u.slice(0, 2)]; delete shown[moving.u.slice(0, 2)]; if ((S.t - moving.st.t0) / (moving.st.land - moving.st.t0) > .8) delete shown[moving.u.slice(2, 4)]; }
    const hl = (S.p.hl || []).filter(h => !h[2] || S.t >= S.at(h[2], 0)).map(([q, c]) => [q, col(c)]);
    if (moving) hl.unshift([moving.u.slice(0, 2), HL_MOVE]); else if (last) hl.splice(0, hl.length, ...moveHl(from, last, hl, true));
    const at = drawBoard(ctx, BX, BY, BS, shown, { hl, checkPos: pos });
    if (moving && piece) slidePiece(ctx, piece, at(moving.u.slice(0, 2)), at(moving.u.slice(2, 4)), clamp((S.t - moving.st.t0) / (moving.st.land - moving.st.t0)));
    SCENES.board_move.fxDraw.call(this, ctx, S, at, S.t0 + .6 * S.d);
  },
  cues(S) { return this.steps(S).map(st => [isCapture(posAfter(st.ply), EP.moves[st.ply]) ? 'capture' : 'move', st.land - .02, .85]).concat(SCENES.board_move.fxCues(S, S.t0 + .6 * S.d)); },
};
// a still position with marks.  params: ply, title, marks [{sq, mark: tick|cross}], hl, fx, arrows [[from,to,colour]]
SCENES.board_static = {
  draw(ctx, S) {
    boardBG(ctx); if (!stampDown(S)) titleText(ctx, S.p.title, S.lt, 200, 72);
    const hl = (S.p.hl || []).filter(h => !h[2] || S.t >= S.at(h[2], 0)).map(([q, c]) => [q, col(c)]);
    const at = drawBoard(ctx, BX, BY, BS, posAfter(S.p.ply ?? 0), { hl });
    (S.p.arrows || []).forEach(([a, b, c], k) => { const q = clamp((S.lt - .3 - k * .25) / .4); if (q > 0) moveArrow(ctx, at(a), at(b), c === 'green' ? '#3fa35b' : '#e0392f', 26, q); });
    (S.p.marks || []).forEach((m, k) => {
      const q = backOut(clamp((S.t - S.at(m.at, .15 + k * .06)) / .25)); if (q <= 0) return; const [x, y] = at(m.sq);
      ctx.save(); ctx.translate(x + SQ * .28, y - SQ * .28); ctx.scale(q, q); circle(ctx, 0, 0, 30); fillStroke(ctx, m.mark === 'tick' ? '#3fa35b' : '#e0392f', 6);
      if (m.mark === 'tick') { line(ctx, -13, 0, -3, 11, 8, '#fff'); line(ctx, -3, 11, 14, -11, 8, '#fff'); } else { line(ctx, -11, -11, 11, 11, 8, '#fff'); line(ctx, 11, -11, -11, 11, 8, '#fff'); }
      ctx.restore();
    });
    SCENES.board_move.fxDraw.call(this, ctx, S, at, S.t0 + .4 * S.d);
  },
  cues(S) { return (S.p.marks || []).map((m, k) => ['pop', S.at(m.at, .15 + k * .06), .3]).concat(SCENES.board_move.fxCues(S, S.t0 + .4 * S.d)); },
};
// the fx painter shared by every board scene (moved out of board_move.draw so seq/static can use it)
SCENES.board_move.fxDraw = function (ctx, S, at, deflt) {
  for (const f of S.p.fx || []) {
    const ft = S.at(f.at, null) ?? deflt, q = clamp((S.t - ft) / .25); if (q <= 0) continue;
    if (f.kind === 'scope') { const c = at(f.sq || S.lastTo); ctx.save(); ctx.globalAlpha = q; ctx.lineWidth = 8; ctx.strokeStyle = '#e0392f'; circle(ctx, c[0], c[1], SQ * .8); ctx.stroke(); line(ctx, c[0] - SQ, c[1], c[0] + SQ, c[1], 6, '#e0392f'); line(ctx, c[0], c[1] - SQ, c[0], c[1] + SQ, 6, '#e0392f'); ctx.restore(); }
    if (f.kind === 'line') moveArrow(ctx, at(f.from || S.lastTo), at(f.to), f.color === 'green' ? '#3fa35b' : ARROW_RED, 24, q);
    if (f.kind === 'laser') { const A = at(f.from || S.lastTo), B = at(f.to); ctx.save(); if (f.kind === 'laser') { ctx.setLineDash([24, 16]); ctx.lineDashOffset = -S.t * 120; } line(ctx, A[0], A[1], lerp(A[0], B[0], q), lerp(A[1], B[1], q), 10, f.color === 'green' ? '#3fa35b' : '#ff3b30'); ctx.restore(); }
    if (f.kind === 'arrow') moveArrow(ctx, at(f.from || S.lastTo), at(f.to), f.color === 'green' ? '#3fa35b' : ARROW_RED, 24, q);
    if (f.kind === 'mate') { const k = at(f.king), s = backOut(clamp((S.t - ft) / .3)); ctx.save(); ctx.translate(k[0] + SQ * .42, k[1] - SQ * .42); ctx.scale(s, s); circle(ctx, 0, 0, 33); fillStroke(ctx, '#e0392f', 5); text(ctx, '#', 0, 3, 46, '#fff', INK, 0, 'Poppins', 700); ctx.restore();
      if (S.t - ft < .12) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(0, 0, W, H); ctx.restore(); } }
    if (f.kind === 'stamp') stamp(ctx, 540, f.y || 215, f.text, clamp((S.t - ft) / .15), f.color === 'gold' ? '#f2b52a' : 'rgba(205,40,40,.95)', 96);
    if (f.kind === 'glow') { const c = at(f.sq); ctx.save(); ctx.globalAlpha = q; ctx.lineWidth = 9; ctx.strokeStyle = ARROW_RED; circle(ctx, c[0], c[1], SQ * .46); ctx.stroke(); ctx.restore(); }   // a plain ring
  }
};
SCENES.board_move.fxCues = function (S, deflt) {
  return (S.p.fx || []).map(f => { const ft = S.at(f.at, null) ?? deflt;
    return f.kind === 'scope' ? ['pop', ft, .35] : f.kind === 'laser' ? ['laser', ft, .2] : f.kind === 'mate' ? ['ding', ft, .3] : f.kind === 'stamp' ? ['thud', ft, .6] : f.kind === 'glow' ? ['pop', ft, .2] : ['click', ft, .3]; });
};

// ---- comedy scenes ----
// a 2-minute noodle pot loses a race to the chess clock.  params: label
SCENES.maggi = {
  draw(ctx, S) {
    roomBG(ctx, '#ffe7b8', '#c98a4b', { lamp: 560, plant: 1010 }); pushIn(ctx, S.lt, 540, 800, .02);
    rrect(ctx, 120, 1010, 840, 40, 10); fillStroke(ctx, '#8a5531', 8);
    rrect(ctx, 120, 860, 60, 26, 12); fillStroke(ctx, '#3b3f4a', 6); rrect(ctx, 460, 860, 60, 26, 12); fillStroke(ctx, '#3b3f4a', 6); rrect(ctx, 160, 820, 320, 190, 40); fillStroke(ctx, '#9aa1ad', 8); ellipse(ctx, 320, 820, 160, 30); fillStroke(ctx, '#6d7480', 8); ellipse(ctx, 320, 822, 140, 22); fillStroke(ctx, '#f2c14e', 5);
    for (let i = 0; i < 6; i++) { ctx.save(); ctx.lineWidth = 6; ctx.strokeStyle = '#d99a2b'; ctx.beginPath(); const x = 230 + i * 34; ctx.moveTo(x, 815); ctx.quadraticCurveTo(x + 20, 800 + Math.sin(S.t * 6 + i) * 8, x + 40, 815); ctx.stroke(); ctx.restore(); }
    for (let i = 0; i < 3; i++) { ctx.save(); ctx.globalAlpha = .55; ctx.lineWidth = 12; ctx.strokeStyle = '#fff'; ctx.beginPath(); const sx = 260 + i * 60, yy = 760 - ((S.lt * 140 + i * 50) % 220); ctx.moveTo(sx, yy); ctx.quadraticCurveTo(sx + 30, yy - 50, sx, yy - 100); ctx.stroke(); ctx.restore(); }
    const left = Math.max(0, 120 - Math.floor(S.lt * 9)); text(ctx, `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, 320, 560, 110, '#fff', INK, 12, 'Poppins', 700);
    rrect(ctx, 600, 780, 330, 220, 24); fillStroke(ctx, '#2b2f4a', 8); rrect(ctx, 630, 820, 120, 90, 12); fillStroke(ctx, '#f6f2ea', 6); rrect(ctx, 780, 820, 120, 90, 12); fillStroke(ctx, '#f6f2ea', 6);
    text(ctx, '0:02', 690, 866, 44, INK, INK, 0, 'Poppins', 700); text(ctx, '#', 840, 866, 52, '#e0392f', INK, 0, 'Poppins', 700);
    stamp(ctx, 765, 600, S.p.label || 'WINNER', clamp((S.t - S.at(S.p.stampAt, .55)) / .15), '#f2b52a', 80);
  },
  cues: S => [['thud', S.at(S.p.stampAt, .55), .5]],
};
// hero hands the friend the white pieces with a smug smile
SCENES.handover = {
  draw(ctx, S) {
    parkBG(ctx, S.t); pushIn(ctx, S.lt, 540, 900, .02);
    const k = easeOut(clamp(S.lt / .8)), bx = lerp(420, 640, k);
    drawStick(ctx, C(HERO, { x: 300, y: 1400, s: 760, face: { eyes: 'smug', mouth: 'smirk', look: [.8, 0] }, arms: { L: [.3, -.1], R: [1.5, -.2] } }));
    drawStick(ctx, C(DOST, { x: 820, y: 1400, s: 760, flip: -1, face: { eyes: 'happy', mouth: 'grin', look: [-.8, 0] }, arms: { L: [.3, -.1], R: [1.5, -.2] } }));
    rrect(ctx, bx - 100, 880, 200, 120, 14); fillStroke(ctx, '#c98a4b', 8);
    ['k', 'q', 'n'].forEach((p, i) => drawPiece(ctx, p, bx - 55 + i * 55, 900, 90, true, { shadow: false }));
    tableBoard(ctx, START);
  },
  cues: S => [['pop', S.t0 + .6, .3]],
};
// a character flexing with sparkles (over-confident).  params: who
SCENES.flex = {
  draw(ctx, S) {
    const g = ctx.createRadialGradient(540, 760, 80, 540, 760, 1100); g.addColorStop(0, '#ffcf6b'); g.addColorStop(1, '#e07a2b'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    pushIn(ctx, S.lt, 540, 800, .03); const b = Math.sin(S.t * 6);
    drawStick(ctx, C(CAST[S.p.who || 'dost'], { x: 540, y: 1420, s: 860, face: { eyes: 'smug', mouth: 'grin' }, arms: { L: [2.3 + b * .15, 1.6], R: [2.3 + b * .15, 1.6] } }));
    sparkle(ctx, 250, 520, 50, 1); sparkle(ctx, 830, 470, 40, 1); sparkle(ctx, 880, 900, 30, 1);
    if (S.p.label) text(ctx, S.p.label, 540, 270, 90, '#fff', INK, 14, 'Poppins', 700);
  },
  cues: S => [['pop', S.t0 + .2, .3]],
};
// a character holding something up like a trophy (e.g. the queen).  params: who, piece, white
SCENES.trophy = {
  draw(ctx, S) {
    const g = ctx.createRadialGradient(540, 700, 50, 540, 760, 1200); g.addColorStop(0, '#fff0a8'); g.addColorStop(1, '#f2a92a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(540, 600); ctx.rotate(S.t * .25); for (let i = 0; i < 16; i++) { ctx.rotate(TAU / 16); ctx.beginPath(); ctx.moveTo(-50, 0); ctx.lineTo(50, 0); ctx.lineTo(0, -1600); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fill(); } ctx.restore();
    const j = Math.abs(Math.sin(S.lt * 6)) * .03;
    drawStick(ctx, C(CAST[S.p.who || 'dost'], { x: 540, y: 1420, s: 820, bob: -j, face: { eyes: 'happy', mouth: 'grin' }, arms: POSE.handsUp.arms }));
    drawPiece(ctx, S.p.piece || 'q', 540, lerp(900, 560, backOut(clamp(S.lt / .45))) - j * 820, 230, S.p.white !== false, { shadow: false });
    if (S.p.label) text(ctx, S.p.label, 540, 230, 84, '#fff', INK, 14, 'Poppins', 700);
  },
  cues: S => [['ding', S.t0 + .3, .25]],
};
// a character googling on a phone.  params: who, query
SCENES.googling = {
  draw(ctx, S) {
    ctx.fillStyle = '#3d3566'; ctx.fillRect(0, 0, W, H); pushIn(ctx, S.lt, 540, 800, .03);
    drawStick(ctx, C(CAST[S.p.who || 'dost'], { x: 400, y: 1900, s: 1300, shadow: false, face: { eyes: 'half', mouth: 'frown', look: [.7, .6] } }));
    ctx.save(); ctx.translate(800, 1040); ctx.rotate(-.12); rrect(ctx, -170, -320, 340, 640, 40); fillStroke(ctx, '#1c1c24', 10); rrect(ctx, -145, -285, 290, 570, 20); ctx.fillStyle = '#fff'; ctx.fill();
    rrect(ctx, -125, -230, 250, 70, 35); fillStroke(ctx, '#f1f3f4', 4); const q = S.p.query || 'chess kaise khelte hain', n = Math.floor(clamp(S.lt / 1.6) * q.length);
    ctx.font = '700 24px Poppins'; ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const shown = q.slice(0, n); const words = shown.split(' '); let lineTxt = '', y = -195, lines = [];
    words.forEach(w => { if (ctx.measureText(lineTxt + w).width > 210) { lines.push(lineTxt); lineTxt = ''; } lineTxt += w + ' '; }); lines.push(lineTxt);
    lines.slice(0, 2).forEach((l, i) => ctx.fillText(l, -105, y + i * 0 + (lines.length > 1 ? (i - .5) * 26 : 0)));
    for (let i = 0; i < 4; i++) { ctx.fillStyle = '#e3e6ea'; ctx.fillRect(-120, -110 + i * 80, 240, 18); ctx.fillRect(-120, -82 + i * 80, 170, 14); }
    ctx.restore();
  },
  cues: S => [['click', S.t0 + .2, .2], ['click', S.t0 + .5, .2], ['click', S.t0 + .8, .2]],
};

// ---- life-story tangents (end on a deadpan look; pair with "regret": true) ----
// hero catches his girlfriend with a delivery guy.  params: turnAt (word when the hero turns to camera)
SCENES.tangent_delivery = {
  draw(ctx, S) {
    roomBG(ctx, '#d6ecf7', '#b9a48a', { window: [110, 330], plant: 1020 });
    rrect(ctx, 600, 430, 330, 870, 10); fillStroke(ctx, '#8a5531', 10); rrect(ctx, 628, 465, 274, 835, 6); fillStroke(ctx, '#f6e7cf', 6);
    const turned = S.t > S.at(S.p.turnAt, .7);
    rrect(ctx, 820, 940, 150, 140, 12); fillStroke(ctx, '#e0392f', 8); line(ctx, 830, 990, 960, 990, 6, '#b52a22');
    drawStick(ctx, C(RIDER, { x: 840, y: 1400, s: 640, flip: -1, face: { eyes: 'happy', mouth: 'grin', look: [-.7, 0] }, arms: { L: [.3, -.1], R: [2.2, -1.2] } })); cap(ctx, 840, 1400, 640, -1);
    girl(ctx, 600, 1400, 600, { face: { eyes: 'wide', mouth: 'o', look: [-1, 0] }, flip: 1 });
    drawStick(ctx, C(HERO, { x: 230, y: 1420, s: 720, face: turned ? { eyes: 'half', mouth: 'flat', look: [0, 0] } : { eyes: 'wide', mouth: 'o', look: [1, 0], browUp: 1.4 }, arms: { L: [.2, -.05], R: [.2, -.05] } }));
    if (!turned) heart(ctx, 720, 640 - (S.lt * 40) % 100, 34, '#ff5c8a');
  },
  cues: S => [['thud', S.at(S.p.turnAt, .7), .4]],
};
// a friend paying EMI on a phone while the girlfriend walks away.  params: turnAt
SCENES.tangent_emi = {
  draw(ctx, S) {
    parkBG(ctx, S.t);
    const gx = lerp(900, 1300, easeIn(clamp((S.lt - .4) / (S.d * .6))));
    girl(ctx, gx, 1380, 560, { flip: -1, face: { eyes: 'half', mouth: 'flat', look: [1, 0] } });
    const turned = S.t > S.at(S.p.turnAt, .7);
    drawStick(ctx, C(DOST, { x: 330, y: 1420, s: 780, face: turned ? { eyes: 'half', mouth: 'frown', look: [0, 0] } : { eyes: 'wide', mouth: 'o', look: [1, .2] }, arms: { L: [.3, -.1], R: [1.7, -1.2] } }));
    ctx.save(); ctx.translate(640, 640); ctx.rotate(.1); rrect(ctx, -110, -200, 220, 400, 28); fillStroke(ctx, '#1c1c24', 8); rrect(ctx, -92, -175, 184, 350, 14); ctx.fillStyle = '#fff'; ctx.fill();
    text(ctx, 'EMI', 0, -110, 50, '#e0392f', INK, 0, 'Poppins', 700); const k = Math.min(24, 3 + Math.floor(S.lt * 5)); text(ctx, `${k}/24`, 0, -30, 60, INK, INK, 0, 'Poppins', 700);
    rrect(ctx, -70, 30, 140, 22, 10); ctx.fillStyle = '#e3e6ea'; ctx.fill(); rrect(ctx, -70, 30, 140 * k / 24, 22, 10); ctx.fillStyle = '#e0392f'; ctx.fill(); ctx.restore();
  },
  cues: () => [],
};
// friend at a wedding buffet, a heart pops with a girl, then a wedding card.  params: cardAt
SCENES.tangent_shaadi = {
  draw(ctx, S) {
    roomBG(ctx, '#fbe3a6', '#b0603a');
    for (let g = 0; g < 2; g++) for (let i = 0; i < 18; i++) { circle(ctx, i * 62, 120 + g * 70 + Math.sin(i / 17 * Math.PI) * 90, 22); fillStroke(ctx, g ? '#f2b52a' : '#f28c28', 4); }
    drawStick(ctx, C(DOST, { x: 330, y: 1420, s: 720, face: { eyes: 'happy', mouth: 'grin', look: [1, 0] }, arms: { L: [.4, -.1], R: [1.4, -.9] } }));
    ellipse(ctx, 330 + 175, 1420 - 720 * .5, 90, 26); fillStroke(ctx, '#fff', 6);
    girl(ctx, 760, 1420, 620, { flip: -1, face: { eyes: 'happy', mouth: 'smile', look: [-1, 0] } });
    const hp = backOut(clamp((S.lt - .5) / .3)); if (hp > 0) { ctx.save(); ctx.translate(545, 560); ctx.scale(hp, hp); heart(ctx, 0, 0, 80); ctx.restore(); }
    const cp = clamp((S.t - S.at(S.p.cardAt, .62)) / .35);
    if (cp > 0) { ctx.save(); ctx.translate(540, lerp(1900, 760, easeOut(cp))); ctx.rotate(-.05); rrect(ctx, -330, -260, 660, 520, 18); fillStroke(ctx, '#c2185b', 10); rrect(ctx, -300, -230, 600, 460, 12); fillStroke(ctx, '#fff3e0', 6);
      text(ctx, 'SHAADI', 0, -120, 96, '#c2185b', INK, 0, 'Lora', 700); heart(ctx, 0, 10, 50); text(ctx, 'YOU ARE INVITED', 0, 130, 44, INK, INK, 0, 'Poppins', 700); ctx.restore(); }
  },
  cues: S => [['pop', S.t0 + .5, .3], ['whoosh', S.at(S.p.cardAt, .62), .2]],
};
// a guy checks in with a different "cousin" every weekend; the receptionist offers a card.  params: punchAt, card [line 1, line 2], label
const RECEPTION = { cols: ['#7a1f3d', '#7a1f3d'], hat: 'none', belt: false };
SCENES.tangent_hotel = {
  cols: ['#e86aa6', '#f2a92a', '#4a9ad6', '#8f5fd0', '#3fa35b'],
  week(S) { const p = S.at(S.p.punchAt, .6); return Math.min(4, Math.floor((S.t - S.t0) / Math.max(.5, (p - S.t0) / 5))); },
  draw(ctx, S) {
    roomBG(ctx, '#f4dcae', '#8e4a2f'); pushIn(ctx, S.lt, 540, 800, .012);
    const wk = this.week(S), punch = S.t - S.at(S.p.punchAt, .6);
    rrect(ctx, 610, 330, 360, 120, 18); fillStroke(ctx, '#7a1f3d', 8); text(ctx, 'HOTEL', 790, 392, 76, '#ffc531', INK, 0, 'Poppins', 700);
    rrect(ctx, 640, 500, 300, 190, 12); fillStroke(ctx, '#a8693a', 8);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { const kx = 680 + c * 73, ky = 545 + r * 85; circle(ctx, kx, ky, 11); fillStroke(ctx, '#ffd23a', 4); line(ctx, kx, ky + 11, kx, ky + 38, 6, '#ffd23a'); }
    rrect(ctx, 90, 340, 420, 110, 20); fillStroke(ctx, '#fff6e2', 8); text(ctx, `WEEKEND ${wk + 1}`, 300, 397, 58, INK, INK, 0, 'Poppins', 700);
    drawStick(ctx, C(RECEPTION, { x: 800, y: 1440, s: 740, flip: -1, face: punch > 0 ? { eyes: 'smug', mouth: 'smirk', look: [-.8, 0] } : { eyes: 'half', mouth: 'flat', look: [-.7, 0] }, arms: { L: [.3, -.1], R: punch > 0 ? [1.9, -.7] : [.4, -.2] } }));
    rrect(ctx, 600, 1120, 420, 330, 10); fillStroke(ctx, '#6d3a22', 10); rrect(ctx, 575, 1085, 470, 52, 12); fillStroke(ctx, '#b9743f', 8);
    ctx.beginPath(); ctx.arc(700, 1083, 34, Math.PI, 0); ctx.closePath(); fillStroke(ctx, '#ffd23a', 6); circle(ctx, 700, 1046, 7); fillStroke(ctx, '#ffd23a', 4);
    const hop = Math.abs(Math.sin(clamp((S.lt % .5) / .3) * Math.PI)) * .012;
    girl(ctx, 455, 1430, 590, { cols: [this.cols[wk], this.cols[wk]], bob: punch > 0 ? 0 : -hop, face: punch > 0 ? { eyes: 'wide', mouth: 'o', look: [-1, 0] } : { eyes: 'happy', mouth: 'smile', look: [1, 0] } });
    drawStick(ctx, C(DOST, { x: 210, y: 1430, s: 720, face: punch > .8 ? { eyes: 'wide', mouth: 'frown', look: [0, 0], browUp: 1.3 } : { eyes: 'smug', mouth: 'grin', look: [1, 0] }, arms: { L: [.3, -.1], R: [.5, -.2] } }));
    const q = backOut(clamp((S.t - S.at(S.p.cardAt, .75)) / .3));
    if (q > 0) { const L = S.p.card || ['FAMILY', 'DISCOUNT']; ctx.save(); ctx.translate(540, 610); ctx.rotate(-.06); ctx.scale(q, q); rrect(ctx, -300, -140, 600, 280, 26); fillStroke(ctx, '#ffc531', 12); rrect(ctx, -272, -112, 544, 224, 16); ctx.lineWidth = 6; ctx.strokeStyle = '#7a1f3d'; ctx.stroke(); text(ctx, L[0], 0, -45, 92, '#7a1f3d', INK, 0, 'Poppins', 700); text(ctx, L[1], 0, 52, 82, '#7a1f3d', INK, 0, 'Poppins', 700); ctx.restore(); }
  },
  cues(S) { const p = S.at(S.p.punchAt, .6), st = Math.max(.5, (p - S.t0) / 5); return [1, 2, 3, 4].map(k => ['pop', S.t0 + k * st, .25]).concat([['ding', p, .3], ['thud', S.at(S.p.cardAt, .75), .45]]); },
};

// ---- the 2 AM message and the watchman.  params: msgAt, arriveAt, punchAt, numAt, msg [2 lines], num
const WATCHMAN = { cols: ['#3f5f86', '#3f5f86'], hat: 'none', belt: false };
function nightStreet(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 1400); g.addColorStop(0, '#141a3a'); g.addColorStop(1, '#3a3f73'); ctx.fillStyle = g; ctx.fillRect(-300, -300, 1700, 2600);
  const r = rng(11); for (let i = 0; i < 40; i++) { ctx.globalAlpha = .35 + .5 * Math.abs(Math.sin(t * 1.3 + i)); circle(ctx, r() * 1080, r() * 700, 2 + r() * 3); ctx.fillStyle = '#fff'; ctx.fill(); } ctx.globalAlpha = 1;
  circle(ctx, 170, 330, 78); ctx.fillStyle = '#f6ecc4'; ctx.fill(); circle(ctx, 202, 312, 70); ctx.fillStyle = '#1d2347'; ctx.fill();
  ctx.fillStyle = '#4b4a5e'; ctx.fillRect(-300, 1400, 1700, 900); ctx.fillStyle = '#5d5c73'; ctx.fillRect(-300, 1400, 1700, 16);
}
SCENES.tangent_watchman = {
  draw(ctx, S) {
    const arr = S.at(S.p.arriveAt, .4), punch = S.t - S.at(S.p.punchAt, .8), here = S.t >= arr;
    pushIn(ctx, S.lt, 540, 800, .012);
    if (!here) {
      ctx.fillStyle = '#20264d'; ctx.fillRect(-300, -300, 1700, 2600); ctx.fillStyle = '#171c3a'; ctx.fillRect(-300, 1400, 1700, 900);
      const glow = ctx.createRadialGradient(540, 900, 40, 540, 900, 620); glow.addColorStop(0, 'rgba(150,190,255,.35)'); glow.addColorStop(1, 'rgba(150,190,255,0)'); ctx.fillStyle = glow; ctx.fillRect(-300, -300, 1700, 2600);
      const on = S.t >= S.at(S.p.msgAt, .25), q = backOut(clamp((S.t - S.at(S.p.msgAt, .25)) / .3));
      drawStick(ctx, C(DOST, { x: 540, y: 1450, s: 800, face: on ? { eyes: 'wide', mouth: 'grin', look: [0, -1], browUp: 1 } : { eyes: 'half', mouth: 'flat', look: [.6, .6] }, arms: { L: [.35, -.1], R: [1.5, -1.9] } }));
      text(ctx, '2:00 AM', 540, 260, 92, '#cfe0ff', INK, 0, 'Poppins', 700);
      if (q > 0) { const L = S.p.msg || ['Ghar pe koi nahi hai', 'aa jao ;)']; ctx.save(); ctx.translate(540, 520); ctx.scale(q, q); rrect(ctx, -410, -130, 820, 260, 44); fillStroke(ctx, '#ffffff', 8); circle(ctx, -330, -62, 34); fillStroke(ctx, '#e86aa6', 6); text(ctx, L[0], 48, -58, 57, INK, INK, 0, 'Poppins', 700); text(ctx, L[1], 0, 52, 72, '#d0397f', INK, 0, 'Poppins', 700); ctx.restore(); }
      return;
    }
    nightStreet(ctx, S.t);
    rrect(ctx, 380, 420, 780, 990, 10); fillStroke(ctx, '#7c5a4a', 10);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { rrect(ctx, 440 + c * 210, 490 + r * 200, 130, 130, 8); fillStroke(ctx, '#2a2f55', 8); }
    rrect(ctx, 640, 960, 250, 450, 10); fillStroke(ctx, '#4a2f25', 10); rrect(ctx, 735, 1170, 60, 56, 10); fillStroke(ctx, '#ffd23a', 6); ctx.beginPath(); ctx.arc(765, 1172, 22, Math.PI, 0); ctx.lineWidth = 9; ctx.strokeStyle = '#d9d9e2'; ctx.stroke();
    const walk = clamp((S.t - arr) / .9), x = lerp(-120, 300, ease(walk)), bobbing = walk < 1 ? Math.abs(Math.sin(S.t * 11)) * 14 : 0;
    drawStick(ctx, C(DOST, { x, y: 1450 - bobbing, s: 740, face: punch > .5 ? { eyes: 'wide', mouth: 'frown', look: [1, 0], browUp: 1.4 } : { eyes: 'happy', mouth: 'grin', look: [1, 0] }, arms: { L: [.3, -.1], R: [1.2, -1.5] } }));
    if (punch < .5) { ctx.save(); ctx.translate(x + 175, 1080 - bobbing); flower(ctx, 0, 30, '#e0392f', S.t); flower(ctx, 34, 40, '#e86aa6', S.t + 1); ctx.restore(); }
    line(ctx, 960, 1010, 960, 1450, 16, '#a8693a');
    drawStick(ctx, C(WATCHMAN, { x: 850, y: 1450, s: 760, flip: -1, face: punch > 0 ? { eyes: 'smug', mouth: 'smirk', look: [-1, 0] } : { eyes: 'half', mouth: 'flat', look: [-1, 0] }, arms: { L: [.75, -.5], R: punch > 0 ? [1.7, -.8] : [.3, -.1] } }));
    cap(ctx, 850, 1450, 760, -1, '#2b4365');
    const q = backOut(clamp((S.t - S.at(S.p.numAt, .92)) / .3));
    if (q > 0) { ctx.save(); ctx.translate(540, 640); ctx.rotate(-.08); ctx.scale(q, q); rrect(ctx, -250, -130, 500, 260, 26); fillStroke(ctx, '#ffc531', 12); text(ctx, S.p.num || 'NO. 4', 0, 6, 130, '#7a1f3d', INK, 0, 'Poppins', 700); ctx.restore(); }
  },
  cues(S) { return [['ding', S.at(S.p.msgAt, .25), .4], ['ding', S.at(S.p.msgAt, .25) + .16, .3], ['thud', S.at(S.p.numAt, .92), .5]]; },
};

// ---- he sneaks out every Saturday; one night the bed is empty and there is a note.  params: outAt, emptyAt, noteAt, note [2 rows of [left, right]]
SCENES.tangent_note = {
  draw(ctx, S) {
    const emp = S.at(S.p.emptyAt, .6), empty = S.t >= emp, note = S.t - S.at(S.p.noteAt, .75);
    ctx.fillStyle = '#2f2c5c'; ctx.fillRect(-300, -300, 1700, 2600); ctx.fillStyle = '#4b3148'; ctx.fillRect(-300, 1400, 1700, 900); pushIn(ctx, S.lt, 540, 800, .012);
    rrect(ctx, 90, 330, 300, 330, 14); fillStroke(ctx, '#141a3a', 12); circle(ctx, 270, 450, 46); ctx.fillStyle = '#f6ecc4'; ctx.fill(); line(ctx, 240, 330, 240, 660, 10); line(ctx, 90, 495, 390, 495, 10);
    rrect(ctx, 560, 360, 400, 110, 20); fillStroke(ctx, '#fff6e2', 8); text(ctx, 'SATURDAY', 760, 417, 62, INK, INK, 0, 'Poppins', 700);
    rrect(ctx, 950, 860, 60, 560, 16); fillStroke(ctx, '#8a4f2c', 10); rrect(ctx, 400, 1150, 600, 200, 24); fillStroke(ctx, '#f3e9ff', 10); rrect(ctx, 400, 1290, 600, 90, 14); fillStroke(ctx, '#8a4f2c', 10); line(ctx, 430, 1380, 430, 1430, 22, '#5d331c'); line(ctx, 970, 1380, 970, 1430, 22, '#5d331c');
    rrect(ctx, 770, 1070, 190, 110, 40); fillStroke(ctx, '#ffffff', 8);
    if (!empty) {
      const br = Math.sin(S.t * 2.2) * 5; circle(ctx, 905, 985 + br, 44); fillStroke(ctx, '#3b2a2a', 6); circle(ctx, 850, 1050 + br, 84); fillStroke(ctx, HEAD, 9);
      ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.lineCap = 'round'; [[815, 1052], [872, 1052]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y + br, 15, .15 * Math.PI, .85 * Math.PI); ctx.stroke(); }); circle(ctx, 843, 1092 + br, 8); ctx.fillStyle = INK; ctx.fill();
      ctx.beginPath(); ctx.moveTo(410, 1300); ctx.quadraticCurveTo(430, 1120 + br, 620, 1130 + br); ctx.quadraticCurveTo(800, 1110 + br, 800, 1180); ctx.lineTo(800, 1300); ctx.closePath(); fillStroke(ctx, '#e86aa6', 9);
      [0, 1, 2].forEach(i => { const p = (S.t * .5 + i / 3) % 1; ctx.save(); ctx.globalAlpha = 1 - p; text(ctx, 'z', 740 - p * 90 - i * 10, 960 - p * 190, 50 + p * 50, '#fff', INK, 0, 'Poppins', 700); ctx.restore(); });
    } else {
      ctx.beginPath(); ctx.moveTo(410, 1300); ctx.quadraticCurveTo(470, 1210, 620, 1250); ctx.lineTo(640, 1300); ctx.closePath(); fillStroke(ctx, '#e86aa6', 9);
      ctx.save(); ctx.translate(865, 1115); ctx.rotate(.12); ctx.fillStyle = '#fff3b0'; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.rect(-42, -30, 84, 60); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    const out = S.t - S.at(S.p.outAt, .3), tip = !empty && out > 0, x = empty ? lerp(-120, 230, ease(clamp((S.t - emp + .25) / .6))) : (tip ? lerp(250, -190, clamp(out / 1.7)) : 250), hop = tip ? Math.abs(Math.sin(out * 8)) * 16 : 0;
    drawStick(ctx, C(DOST, { x, y: 1450 - hop, s: 740, flip: empty ? 1 : -1, face: empty ? { eyes: 'wide', mouth: note > 0 ? 'frown' : 'o', look: [1, 0], browUp: 1.4 } : { eyes: 'smug', mouth: 'smirk', look: [-1, 0] }, arms: empty ? { L: [.3, -.1], R: [.5, -.2] } : { L: [1.2, -1.9], R: [1.2, -1.9] } }));
    const q = backOut(clamp(note / .3));
    if (q > 0) { const N = S.p.note || [['TUM', 'SATURDAY'], ['MAIN', 'BAAKI 6 DIN']], two = S.t >= S.at(S.p.restAt, .9); ctx.save(); ctx.translate(540, 720); ctx.rotate(-.04); ctx.scale(q, q); rrect(ctx, -400, -190, 800, 380, 10); fillStroke(ctx, '#fff3b0', 10); N.forEach((r, i) => { if (i && !two) return; const yy = -80 + i * 160; text(ctx, r[0] + ':', -350, yy, 76, '#7a1f3d', INK, 0, 'Poppins', 700, 'left'); text(ctx, r[1], 350, yy, 76, INK, INK, 0, 'Poppins', 700, 'right'); }); ctx.restore(); }
  },
  cues(S) { return [['pop', S.at(S.p.noteAt, .75), .35], ['thud', S.at(S.p.restAt, .9), .5]]; },
};

// ---- medical store: he whispers, his ex answers from behind.  params: exAt, sizeAt, card [2 lines]
const UNCLE = { cols: ['#f4f4f4', '#f4f4f4'], hat: 'none', belt: false };
SCENES.tangent_medical = {
  draw(ctx, S) {
    roomBG(ctx, '#d9efe6', '#7f9a92'); pushIn(ctx, S.lt, 540, 800, .012);
    const ex = S.t - S.at(S.p.exAt, .6), out = ex > 0;
    rrect(ctx, 520, 300, 470, 120, 18); fillStroke(ctx, '#2f9e64', 8); text(ctx, '+ MEDICAL', 755, 362, 70, '#fff', INK, 0, 'Poppins', 700);
    const r = rng(4), cc = ['#e0584a', '#4a9ad6', '#f2a92a', '#8f5fd0', '#ffffff']; for (let k = 0; k < 2; k++) { for (let i = 0; i < 7; i++) { const h = 56 + r() * 44; rrect(ctx, 560 + i * 58, 590 + k * 150 - h, 42, h, 5); fillStroke(ctx, cc[Math.floor(r() * 5)], 5); } rrect(ctx, 530, 590 + k * 150, 450, 16, 4); fillStroke(ctx, '#a8693a', 5); }
    drawStick(ctx, C(UNCLE, { x: 830, y: 1440, s: 740, flip: -1, face: out ? { eyes: 'wide', mouth: 'smirk', look: [-1, 0], browUp: 1 } : { eyes: 'half', mouth: 'flat', look: [-1, 0] }, arms: { L: [.4, -.2], R: [.4, -.2] } }));
    { const [hx, hy, hr] = HEADP(830, 1440, 740); ctx.lineWidth = 7; ctx.strokeStyle = INK; [-.42, .38].forEach(d => { circle(ctx, hx + d * hr - hr * .1, hy - hr * .02, hr * .33); ctx.stroke(); }); ctx.beginPath(); ctx.moveTo(hx - hr * .55, hy + hr * .42); ctx.quadraticCurveTo(hx - hr * .1, hy + hr * .22, hx + hr * .35, hy + hr * .42); ctx.lineWidth = 16; ctx.stroke(); }
    rrect(ctx, 640, 1120, 440, 330, 10); fillStroke(ctx, '#ffffff', 10); rrect(ctx, 612, 1085, 480, 52, 12); fillStroke(ctx, '#2f9e64', 8); text(ctx, '+', 860, 1290, 170, '#2f9e64', INK, 0, 'Poppins', 700);
    const gx = lerp(-160, 165, ease(clamp((ex + .35) / .45)));
    girl(ctx, gx, 1450, 690, { face: { eyes: 'smug', mouth: ex > 0 ? 'grin' : 'smirk', look: [1, 0] }, arms: { L: [.3, -.1], R: ex > 0 ? [1.5, -.9] : [.3, -.1] } });
    const sh = ex > .1 && ex < 1 ? Math.sin(S.t * 60) * 4 : 0;
    drawStick(ctx, C(DOST, { x: 450 + sh, y: 1450, s: 720, face: out ? { eyes: 'wide', mouth: 'frown', look: [0, 0], browUp: 1.5 } : { eyes: 'half', mouth: 'flat', look: [1, 0] }, arms: { L: [.3, -.1], R: out ? [.3, -.1] : [1.5, -1.7] } }));
    if (ex > .2) sweat(ctx, 575, 800, 46, clamp((ex - .2) / .3));
    const q = backOut(clamp((S.t - S.at(S.p.sizeAt, .75)) / .3));
    if (q > 0) { const L = S.p.card || ['SIZE: XS', '1 PIECE']; ctx.save(); ctx.translate(540, 580); ctx.rotate(-.06); ctx.scale(q, q); rrect(ctx, -310, -140, 620, 280, 26); fillStroke(ctx, '#ffc531', 12); text(ctx, L[0], 0, -44, 116, '#7a1f3d', INK, 0, 'Poppins', 700); text(ctx, L[1], 0, 70, 70, '#7a1f3d', INK, 0, 'Poppins', 700); ctx.restore(); }
  },
  cues(S) { return [['ding', S.at(S.p.exAt, .6), .25], ['thud', S.at(S.p.sizeAt, .75), .5]]; },
};

// ---- the greedy friend at a wedding: three plates, an empty envelope (first shot = the cover) ----
function weddingBG(ctx) { roomBG(ctx, '#fbe3a6', '#b0603a'); for (let g = 0; g < 2; g++) for (let i = 0; i < 18; i++) { circle(ctx, i * 62, 60 + g * 60 + Math.sin(i / 17 * Math.PI) * 80, 22); fillStroke(ctx, g ? '#f2b52a' : '#f28c28', 4); } }
function thali(ctx, x, y, r) { [['#f2b52a', -.45], ['#e0392f', 0], ['#3fa35b', .45], ['#fff6e2', -.22], ['#f28c28', .22]].forEach(([c, dx], i) => { circle(ctx, x + dx * r * 1.25, y - (i > 2 ? r * .5 : r * .2), r * .3); fillStroke(ctx, c, 5); }); ellipse(ctx, x, y, r, r * .27); fillStroke(ctx, '#fff', 7); }
// params: title [line 1, line 2] (big cover words), envAt (word: the envelope opens, nothing inside)
SCENES.teen_plate = {
  draw(ctx, S) {
    weddingBG(ctx); pushIn(ctx, S.lt, 540, 800, .02);
    const bob = Math.sin(S.t * 7) * .006, x = 540, y = 1590, s = 980, [hx, hy, hr] = HEADP(x, y, s);
    drawStick(ctx, C(DOST, { x, y, s, bob, face: { eyes: 'happy', mouth: 'grin', look: [0, .2] }, arms: { L: { ik: [-.33, -.52] }, R: { ik: [.33, -.52] } } }));
    const b = bob * s, w = Math.sin(S.t * 5) * 5;
    thali(ctx, x - .33 * s, y - .55 * s + b, 130); thali(ctx, x + .33 * s, y - .55 * s + b, 130); thali(ctx, hx + w, hy - hr * 1.02 + b, 140);
    const o = clamp((S.t - S.at(S.p.envAt, .3)) / .3), k = backOut(o);
    if (k > 0) { ctx.save(); ctx.translate(540, 1200); ctx.scale(k, k); ctx.rotate(-.06);
      rrect(ctx, -170, -95, 340, 190, 12); fillStroke(ctx, '#fff3e0', 8); path(ctx, [[-170, -90], [0, -190], [170, -90]]); fillStroke(ctx, '#c2185b', 8);
      text(ctx, '\u20b90', 0, 4, 120, '#e0392f', INK, 0, 'Poppins', 700); ctx.restore(); }
    (S.p.title || []).forEach((l, i) => text(ctx, l, 540, 345 + i * 116, 114, '#ffc531', INK, 26, 'Poppins', 700));
  },
  cues: S => [['pop', S.at(S.p.envAt, .3), .5]],
};
// hero and the greedy friend sit down at the board.  params: ply
SCENES.table_hisaab = {
  draw(ctx, S) {
    const hh = handheld(S.t, 3); ctx.translate(hh[0], hh[1]); pushIn(ctx, S.lt, 540, 900, .03); parkBG(ctx, S.t);
    drawStick(ctx, C(HERO, { x: 270, y: 1400, s: 780, face: { eyes: 'smug', mouth: 'smirk', look: [.8, .2] }, arms: POSE.hips.arms }));
    drawStick(ctx, C(DOST, { x: 790, y: 1400, s: 780, flip: -1, bob: Math.sin(S.t * 7) * .006, face: { eyes: 'happy', mouth: 'grin', look: [.4, .6] }, arms: { L: [.3, -.1], R: S.p.plate === false ? [.3, -.1] : { ik: [.3, -.55] } } }));
    tableBoard(ctx, posAfter(S.p.ply || 0)); if (S.p.plate !== false) thali(ctx, 790 - .3 * 780, 1400 - .58 * 780, 105);
  },
  cues: S => [['whoosh', S.t0, .2]],
};

// ---- the friend who reverses without looking ----
function openCar(ctx, cx, t, face, shakeY = 0) {
  const y = shakeY;
  ctx.save(); ctx.beginPath(); ctx.rect(-200, -200, W + 400, 1390); ctx.clip();
  drawStick(ctx, C(DOST, { x: cx - 40, y: 1416 + y, s: 760, shadow: false, face, arms: { L: { ik: [.2, -.5] }, R: { ik: [.24, -.5] } } })); ctx.restore();
  ctx.save(); ctx.translate(cx, y);
  path(ctx, [[-385, 1130], [-330, 1062], [140, 1062], [225, 1110], [385, 1140], [385, 1325], [-385, 1325]]); fillStroke(ctx, '#3b82d6', 11);
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(-350, 1120, 520, 26); line(ctx, -120, 1072, -120, 1315, 6); line(ctx, 130, 1072, 130, 1315, 6); line(ctx, -80, 1150, -30, 1150, 12);
  path(ctx, [[196, 1078], [140, 905], [158, 905], [220, 1090]]); fillStroke(ctx, 'rgba(190,230,250,.75)', 5);
  ctx.save(); ctx.lineWidth = 15; ctx.strokeStyle = INK; ctx.beginPath(); ctx.ellipse(118, 1040, 22, 58, -.25, 0, TAU); ctx.stroke(); ctx.restore();
  ellipse(ctx, 366, 1190, 22, 34); fillStroke(ctx, '#fff3a0', 6); rrect(ctx, -392, 1165, 34, 70, 8); fillStroke(ctx, '#ff3b30', 6); rrect(ctx, -400, 1285, 800, 42, 14); fillStroke(ctx, '#cfd5de', 8);
  [-235, 240].forEach(wx => { circle(ctx, wx, 1335, 92); fillStroke(ctx, '#2c2f3a', 9); ctx.save(); ctx.translate(wx, 1335); ctx.rotate(cx / 92); circle(ctx, 0, 0, 46); fillStroke(ctx, '#d6d9de', 7); line(ctx, -40, 0, 40, 0, 7); line(ctx, 0, -40, 0, 40, 7); ctx.restore(); });
  ctx.restore();
}
function brickWall(ctx, edge, broken) {
  ctx.save(); ctx.beginPath(); ctx.rect(-80, 640, edge + 80, 790); ctx.clip(); ctx.fillStyle = '#b5532f'; ctx.fillRect(-80, 640, edge + 80, 790);
  for (let r = 0; r < 13; r++) { line(ctx, -80, 640 + r * 62, edge, 640 + r * 62, 6, '#e8c9a8'); for (let c = -1; c < 3; c++) line(ctx, c * 110 + (r % 2) * 55, 640 + r * 62, c * 110 + (r % 2) * 55, 702 + r * 62, 6, '#e8c9a8'); } ctx.restore();
  rrect(ctx, -80, 640, edge + 80, 790, 4); fillStroke(ctx, null, 11);
  if (broken) { line(ctx, edge, 1210, edge - 50, 1120, 10); line(ctx, edge - 50, 1120, edge - 24, 1030, 10); line(ctx, edge - 24, 1030, edge - 85, 940, 10); line(ctx, edge, 1230, edge - 65, 1300, 10); }
}
function streetBG(ctx, t) {
  drawSky(ctx, '#45aef0', '#d4f0fb', -200, 1100); drawCloud(ctx, 180 + t * 10, 230, 100, 1); drawCloud(ctx, 860 + t * 7, 560, 80, 2);
  tree(ctx, 930, 1330, 520, t); ctx.fillStyle = '#8fd16a'; ctx.fillRect(-100, 1290, W + 200, 120); ctx.fillStyle = '#6d7280'; ctx.fillRect(-100, 1400, W + 200, 700); line(ctx, -100, 1400, W + 100, 1400, 9);
  for (let i = 0; i < 5; i++) { rrect(ctx, 20 + i * 240, 1640, 130, 22, 6); ctx.fillStyle = '#fff'; ctx.fill(); }
}
// reversing towards the wall, eyes on the road ahead (can be the first shot = cover).  params: title [2 lines]
SCENES.gaadi_reverse = {
  draw(ctx, S) {
    streetBG(ctx, S.t); const cx = lerp(690, 545, clamp(S.lt / Math.max(1, S.d)));
    brickWall(ctx, 110); openCar(ctx, cx, S.t, { eyes: 'happy', mouth: 'grin', look: [1, 0] }, Math.sin(S.t * 24) * 2.5);
    for (let i = 0; i < 3; i++) { const q = (S.lt * 1.2 + i / 3) % 1; line(ctx, cx + 440 + q * 70, 1130 + i * 70, cx + 500 + q * 110, 1130 + i * 70, 10, `rgba(255,255,255,${.9 - q * .8})`); }
    (S.p.title || []).forEach((l, i) => text(ctx, l, 540, 345 + i * 122, 122, '#ffc531', INK, 26, 'Poppins', 700));
  },
  cues: S => Array.from({ length: Math.max(1, Math.floor(S.d / .7)) }, (_, k) => ['ding', S.t0 + .3 + k * .7, .12]),
};
// ...and he hits it.  params: hitAt (default .3), label
SCENES.gaadi_crash = {
  draw(ctx, S) {
    const hit = S.at(S.p.hitAt, .3), q = clamp((S.t - S.t0) / Math.max(.05, hit - S.t0)), after = S.t - hit, cx = after > 0 ? 505 + 22 * easeOut(clamp(after / .2)) : lerp(660, 505, easeIn(q));
    if (after > 0 && after < .35) { const k = shake(S.t * 3, 20 * (1 - after / .35), 2, 3); ctx.translate(k[0], k[1]); }
    streetBG(ctx, S.t); brickWall(ctx, 110, after > 0);
    if (after > 0) { const b = backOut(clamp(after / .2)); ctx.save(); ctx.translate(130, 1190); ctx.scale(b, b); burst(ctx, 0, 0, 230, 12, '#ffe14d', 9, .6); ctx.restore(); }
    openCar(ctx, cx, S.t, after > 0 ? { eyes: 'wide', mouth: 'o', look: [-1, 0], browUp: 1.4 } : { eyes: 'happy', mouth: 'grin', look: [1, 0] });
    if (after > 0) { for (let i = 0; i < 6; i++) { const a = after * 1.6, x = 130 + (60 + i * 34) * a, y = 1080 - (260 + (i % 3) * 110) * a + 520 * a * a; ctx.save(); ctx.translate(x, y); ctx.rotate(a * (3 + i)); rrect(ctx, -30, -17, 60, 34, 5); fillStroke(ctx, '#b5532f', 6); ctx.restore(); }
      titleText(ctx, S.p.label || 'THUK GAYI', after, 400, 150); }
  },
  cues: S => [['thud', S.at(S.p.hitAt, .3), .9], ['boom', S.at(S.p.hitAt, .3), .4]],
};
