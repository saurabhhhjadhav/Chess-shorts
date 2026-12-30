// =====================================================================================
//  Episodes 14-19: board_pos (any position), covers and jokes.
// =====================================================================================
function fenPos(fen) { const p = {}; fen.split(' ')[0].split('/').forEach((row, r) => { let c = 0; for (const ch of row) { if (/\d/.test(ch)) c += +ch; else p['abcdefgh'[c++] + (8 - r)] = ch; } }); return p; }
// a position that is not from the episode's game.  params: fen, moves [uci...] (may be empty), at [word|fraction per move], title, fx, hl
SCENES.board_pos = {
  steps(S) { const m = S.p.moves || [], land = m.map((_, k) => S.at((S.p.at || [])[k], (k + 1) / (m.length + 1))); for (let k = 1; k < land.length; k++) land[k] = Math.max(land[k], land[k - 1] + .3); return m.map((u, k) => ({ u, land: land[k], t0: Math.max(S.t0 + .1, land[k] - SLIDE, k ? land[k - 1] + .02 : 0) })); },
  draw(ctx, S) {
    boardBG(ctx); if (!stampDown(S)) titleText(ctx, S.p.title, S.t0 < .01 ? 9 : S.lt, 200, 72);
    let pos = fenPos(S.p.fen), mv = null, last = null;
    for (const st of this.steps(S)) { if (S.t >= st.land) { pos = applyUci(pos, st.u); last = st.u; } else { if (S.t > st.t0) mv = st; break; } }
    const shown = Object.assign({}, pos); let piece = null, q = 0;
    if (mv) { q = clamp((S.t - mv.t0) / (mv.land - mv.t0)); piece = shown[mv.u.slice(0, 2)]; delete shown[mv.u.slice(0, 2)]; if (q > .8) delete shown[mv.u.slice(2, 4)]; }
    const ex = (S.p.hl || []).filter(h => (!h[2] || S.t >= S.at(h[2], 0)) && (!h[3] || S.t < S.at(h[3], 1)))   // [square, colour, from word, until word]
     .map(([s, c]) => [s, col(c)]), hl = mv ? [[mv.u.slice(0, 2), HL_MOVE]].concat(ex) : last ? moveHl(last.slice(0, 2), last.slice(2, 4), ex, true) : ex;
    const at = drawBoard(ctx, BX, BY, BS, shown, { hl, checkPos: pos }); if (piece) slidePiece(ctx, piece, at(mv.u.slice(0, 2)), at(mv.u.slice(2, 4)), q);
    SCENES.board_move.fxDraw.call(this, ctx, S, at, S.t0 + .4 * S.d);
    if (S.p.msgs) chatStrip(ctx, S);
    if (S.p.timer) { const n = S.p.timer.secs || 5, q = S.t - S.at(S.p.timer.at, .5), left = clamp(1 - q / n), x = 540, y = 1530; if (q > 0) { const k = backOut(clamp(q / .25)) * (left > 0 ? 1 + .05 * Math.max(0, 1 - (q % 1) * 5) : 1); ctx.save(); ctx.translate(x, y); ctx.scale(k, k); circle(ctx, 0, 0, 125); fillStroke(ctx, '#1c1c24', 10); ctx.lineWidth = 24; ctx.lineCap = 'butt'; ctx.strokeStyle = left > .4 ? '#ffc531' : '#e0392f'; ctx.beginPath(); ctx.arc(0, 0, 100, -Math.PI / 2, -Math.PI / 2 + TAU * left); ctx.stroke(); text(ctx, String(Math.max(0, Math.ceil(n - q))), 0, 6, 120, '#fff', INK, 0, 'Poppins', 700); ctx.restore(); } }
  },
  cues(S) { let pos = fenPos(S.p.fen); return this.steps(S).map(st => { const c = isCapture(pos, st.u); pos = applyUci(pos, st.u); return [c ? 'capture' : 'move', st.land - .02, .85]; }).concat(SCENES.board_move.fxCues(S, S.t0 + .4 * S.d), (S.p.msgs || []).map(m => ['pop', S.at(m.at, .5), .5]), S.p.timer ? Array.from({ length: S.p.timer.secs || 5 }, (_, k) => ['click', S.at(S.p.timer.at, .5) + k, .5]) : []); },
};

// ---------- covers ----------
// the friend lies and his nose grows.  params: title
SCENES.hook_jhooth = {
  draw(ctx, S) {
    parkBG(ctx, S.t); pushIn(ctx, S.lt, 540, 900, .012); const x = 380, y = 1590, s = 980, [hx, hy, hr] = HEADP(x, y, s), n = lerp(190, 420, ease(clamp(S.lt / Math.max(1, S.d * .8))));
    drawStick(ctx, C(DOST, { x, y, s, bob: 0, face: { eyes: 'smug', mouth: 'grin', look: [.8, 0] }, arms: { L: [.3, -.1], R: { ik: [.28, -.5] } } }));
    path(ctx, [[hx + 6, hy + 2], [hx + 6 + n, hy - 26], [hx + 12 + n, hy + 14], [hx + 6, hy + 62]]); fillStroke(ctx, '#ffb9a0', 9); circle(ctx, hx + 10 + n, hy - 6, 25); fillStroke(ctx, '#ff8f70', 8);
    coverTitle(ctx, S, 330);
  },
  cues: S => [['pop', S.t0 + .4, .3]],
};
// check after check, like messages to the ex.  params: title, exAt
SCENES.hook_checks = {
  draw(ctx, S) {
    roomBG(ctx, '#d9d3f2', '#8a6f9f'); pushIn(ctx, S.lt, 540, 900, .012); const ex = S.t > S.at(S.p.exAt, .7);
    drawStick(ctx, C(DOST, { x: 280, y: 1590, s: 880, face: { eyes: ex ? 'wide' : 'happy', mouth: ex ? 'teeth' : 'grin', look: [1, .1] }, arms: { L: [.3, -.1], R: { ik: [.34, -.5] } } }));
    phone(ctx, 745, 960, 1.15, .04, () => { ctx.fillStyle = '#25a35a'; ctx.fillRect(-148, -270, 296, 74); text(ctx, ex ? 'EX' : 'RAJA', 0, -231, 44, '#fff', INK, 0, 'Poppins', 700);
      const n = Math.min(5, 3 + Math.floor(S.lt * 1.5)); for (let i = 0; i < n; i++) { rrect(ctx, -60, -178 + i * 86, 196, 66, 18); fillStroke(ctx, '#d9f7c8', 5); text(ctx, ex ? ['Hi', 'Hello?', 'Hii', 'Miss u', 'Hi??'][i] : 'CHECK', 38, -144 + i * 86, 40, INK, INK, 0, 'Poppins', 700); } });
    coverTitle(ctx, S);
  },
  cues: S => [['pop', S.t0 + .67, .3], ['pop', S.t0 + 1.33, .3]],
};
// WANTED poster of the knight, flipping colour.  params: title
SCENES.hook_wanted = {
  draw(ctx, S) {
    ctx.fillStyle = '#7a4a2a'; ctx.fillRect(-50, -50, W + 100, H + 100); for (let i = 0; i < 8; i++) line(ctx, -50, i * 250, W + 50, i * 250, 7, '#5c351c'); pushIn(ctx, S.lt, 540, 960, .015);
    ctx.save(); ctx.translate(540, 940); ctx.rotate(-.03); rrect(ctx, -330, -330, 660, 760, 8); fillStroke(ctx, '#f0dcae', 10); [[-290, -290], [290, -290]].forEach(([x, y]) => { circle(ctx, x, y, 13); fillStroke(ctx, '#e0392f', 5); });
    text(ctx, 'WANTED', 0, -240, 116, INK, INK, 0, 'Poppins', 700); const w = Math.floor(S.lt / .7) % 2 === 1; rrect(ctx, -190, -165, 380, 360, 6); fillStroke(ctx, w ? DARK_SQ : LIGHT_SQ, 9); drawPiece(ctx, 'n', 0, 175, 330, w, { shadow: false }); text(ctx, 'INAAM: 1 RANI', 0, 262, 62, '#b3261e', INK, 0, 'Poppins', 700); ctx.restore();
    coverTitle(ctx, S, 300);
  },
  cues: S => Array.from({ length: Math.max(0, Math.floor(S.d / .7)) }, (_, k) => ['click', S.t0 + (k + 1) * .7, .25]),
};
// he takes the whole bench and shoos everyone off.  params: title
SCENES.hook_hat = {
  draw(ctx, S) {
    parkBG(ctx, S.t); const p = easeOut(clamp(S.lt / Math.max(1, S.d)));
    bench(ctx, 390, 1420, 560); const b = Math.sin(S.t * 14) * .25;
    drawStick(ctx, C(EXTRA, { x: lerp(925, 1010, p), y: 1430, s: 540, bob: Math.abs(Math.sin(S.t * 9)) * .014, face: { eyes: 'sad', mouth: 'frown', look: [-.6, 0] } }));
    drawStick(ctx, C(HERO, { x: lerp(730, 800, p), y: 1450, s: 620, bob: Math.abs(Math.sin(S.t * 9 + 1)) * .014, face: { eyes: 'wide', mouth: 'o', look: [-.9, 0] } }));
    drawStick(ctx, C(DOST, { x: 350, y: 1470, s: 850, face: { eyes: 'half', mouth: 'grin', look: [.9, 0] }, arms: { L: POSE.hips.arms.L, R: [1.45, b] } }));
    coverTitle(ctx, S);
  },
  cues: S => [['whoosh', S.t0 + .4, .25]],
};
// replies after reading half the message.  params: title, replyAt
SCENES.hook_message = {
  draw(ctx, S) {
    ctx.fillStyle = '#1f6f5c'; ctx.fillRect(-50, -50, W + 100, H + 100); pushIn(ctx, S.lt, 540, 960, .012); const r = S.t - S.at(S.p.replyAt, .5);
    drawStick(ctx, C(DOST, { x: 270, y: 1590, s: 880, bob: Math.sin(S.t * 7) * .005, face: { eyes: 'happy', mouth: 'grin', look: [1, 0] }, arms: { L: [.3, -.1], R: { ik: [.33, -.52] } } }));
    phone(ctx, 740, 960, 1.2, .04, () => { ctx.fillStyle = '#25a35a'; ctx.fillRect(-148, -270, 296, 70); text(ctx, 'BOSS', 0, -233, 42, '#fff', INK, 0, 'Poppins', 700);
      rrect(ctx, -136, -178, 250, 210, 18); fillStroke(ctx, '#eee', 5); text(ctx, 'Kal chhutti', -11, -140, 38, INK, INK, 0, 'Poppins', 700); ctx.save(); ctx.globalAlpha = .35; text(ctx, 'sirf unki jo', -11, -90, 34, INK, INK, 0, 'Poppins', 700); text(ctx, 'kaam karte', -11, -46, 34, INK, INK, 0, 'Poppins', 700); text(ctx, 'hain.', -11, -4, 34, INK, INK, 0, 'Poppins', 700); ctx.restore();
      const k = r > 0 ? backOut(clamp(r / .25)) : 0; if (k > 0) { ctx.save(); ctx.translate(20, 110); ctx.scale(k, k); rrect(ctx, -112, -44, 228, 88, 18); fillStroke(ctx, '#d9f7c8', 5); text(ctx, 'THANK YOU!', 2, 2, 34, INK, INK, 0, 'Poppins', 700); ctx.restore(); } });
    coverTitle(ctx, S);
  },
  cues: S => [['pop', S.at(S.p.replyAt, .5), .4]],
};
// copying in the exam.  params: title
SCENES.hook_copy = {
  draw(ctx, S) {
    roomBG(ctx, '#d6ead2', '#b98a5a'); rrect(ctx, 270, 620, 540, 150, 8); fillStroke(ctx, '#2f5d4a', 12); text(ctx, 'EXAM', 540, 700, 90, '#fff', INK, 0, 'Poppins', 700); const pk = easeOut(clamp((S.lt + .5) / .8)), w = Math.sin(S.t * 16) * 6;
    drawStick(ctx, C(HERO, { x: 280, y: 1500, s: 760, face: { eyes: 'normal', mouth: 'flat', look: [-.1, .9] }, arms: { L: { ik: [-.12, -.33] }, R: { ik: [.1 + w / 900, -.32] } } }));
    ctx.save(); ctx.translate(800, 1400); ctx.rotate(-.17 * pk); ctx.translate(-800, -1400); drawStick(ctx, C(DOST, { x: 800, y: 1500, s: 760, face: { eyes: 'wide', mouth: 'smirk', look: [-1, .35] }, arms: { L: { ik: [-.1, -.32] }, R: { ik: [.12, -.33] } } })); ctx.restore();
    [60, 580].forEach((x, i) => { rrect(ctx, x, 1255, 440, 56, 8); fillStroke(ctx, '#c98a4b', 9); line(ctx, x + 40, 1311, x + 40, 1520, 18); line(ctx, x + 400, 1311, x + 400, 1520, 18); path(ctx, [[x + 140, 1250], [x + 300, 1250], [x + 280, 1200], [x + 160, 1200]]); fillStroke(ctx, '#fff', 6); [0, 1].forEach(k => line(ctx, x + 172, 1216 + k * 17, x + 262, 1216 + k * 17, 4, '#4a72c9')); });
    coverTitle(ctx, S);
  },
  cues: S => [['pop', S.t0 + .4, .25]],
};

// ---------- jokes ----------
function halfDressed(ctx, base, o) { const { x, y, s } = o; drawStick(ctx, C({ cols: ['#fff', '#fff'], hat: 'none', belt: false }, o)); const bob = (o.bob || 0) * s; rrect(ctx, x - .105 * s, y - .36 * s + bob, .21 * s, .085 * s, 12); fillStroke(ctx, base, 7); }
// out of the window half dressed; papa lands next door the same way.  params: jumpAt, papaAt, endAt
SCENES.tangent_khidki = {
  draw(ctx, S) {
    ctx.fillStyle = '#26305e'; ctx.fillRect(-100, -100, W + 200, H + 200); circle(ctx, 540, 330, 75); fillStroke(ctx, '#fff3c0', 7); [[430, 520], [650, 560], [500, 700]].forEach(([x, y]) => sparkle(ctx, x, y, 16, .8));
    const j = S.at(S.p.jumpAt, .4), pa = S.at(S.p.papaAt, .6), en = S.t > S.at(S.p.endAt, .85), a = clamp((S.t - j + .3) / .55), b = clamp((S.t - pa + .1) / .5);
    [[-60, '#f4c98a'], [680, '#a9d3e8']].forEach(([x, c], i) => { rrect(ctx, x, 380, 460, 1010, 6); fillStroke(ctx, c, 10); rrect(ctx, x + 110, 520, 240, 250, 8); fillStroke(ctx, '#ffe48a', 11); line(ctx, x + 90, 780, x + 370, 780, 22, '#8a5531'); });
    if (S.t < pa) { ctx.save(); ctx.beginPath(); ctx.rect(55, 525, 230, 245); ctx.clip(); girl(ctx, 170, 1010, 480, { shadow: false, face: { eyes: 'wide', mouth: a > 0 ? 'smile' : 'o', look: [.5, .5] } }); ctx.restore(); }
    if (b > 0) { ctx.save(); ctx.beginPath(); ctx.rect(795, 525, 230, 245); ctx.clip(); girl(ctx, 910, 1010, 480, { shadow: false, cols: ['#8f5fd0', '#8f5fd0'], face: { eyes: 'wide', mouth: 'o', look: [-.5, .6] } }); ctx.restore(); }
    ctx.fillStyle = '#3f6b4c'; ctx.fillRect(-100, 1385, W + 200, 700); line(ctx, -100, 1385, W + 100, 1385, 9);
    const fall = q => lerp(1050, 1460, easeIn(q));
    if (a > 0) halfDressed(ctx, '#e0392f', { x: lerp(190, 350, a), y: fall(a), s: 680, shadow: a >= 1, face: b >= 1 ? { eyes: en ? 'half' : 'wide', mouth: en ? 'flat' : 'o', look: [1, 0] } : { eyes: 'wide', mouth: 'teeth', look: [0, 0] }, arms: a < 1 ? { L: [2.4, .3], R: [2.4, .3] } : { L: [.3, -.1], R: [.3, -.1] } });
    if (b > 0) { const x = lerp(890, 745, b), y = fall(b); halfDressed(ctx, '#3b82d6', { x, y, s: 740, shadow: b >= 1, face: { eyes: en ? 'half' : 'wide', mouth: en ? 'flat' : 'o', look: [-1, 0] }, arms: b < 1 ? { L: [2.4, .3], R: [2.4, .3] } : { L: [.3, -.1], R: [.3, -.1] } }); moustache(ctx, x, y, 740); tag(ctx, 745, 1085, 'PAPA', S.t - pa - .4, 50); }
  },
  cues: S => [['whoosh', S.at(S.p.jumpAt, .4) - .2, .4], ['thud', S.at(S.p.jumpAt, .4) + .22, .7], ['thud', S.at(S.p.papaAt, .6) + .38, .8]],
};
// "the bed is empty"... it was for sale.  params: runAt, doorAt, finalAt
SCENES.tangent_olx = {
  draw(ctx, S) {
    const run = S.at(S.p.runAt, .35), door = S.at(S.p.doorAt, .55), fin = S.at(S.p.finalAt, .85), o = S.t > door;
    if (S.t < run) { roomBG(ctx, '#4a4f86', '#6b5575'); drawStick(ctx, C(DOST, { x: 280, y: 1590, s: 880, face: { eyes: 'wide', mouth: 'grin', look: [1, 0] }, arms: { L: [.3, -.1], R: { ik: [.33, -.52] } } }));
      phone(ctx, 740, 900, 1.25, .04, () => { ctx.fillStyle = '#ff5c8a'; ctx.fillRect(-148, -270, 296, 70); text(ctx, '2:00 AM', 0, -233, 42, '#fff', INK, 0, 'Poppins', 700); [['Bed khaali', 0], ['hai', 0], ['Mazboot', .35], ['bhi hai', .35], ['Aaoge?', .6]].forEach(([m, d], i) => { if (S.lt > d * (run - S.t0)) text(ctx, m, 0, -130 + i * 72, 48, INK, INK, 0, 'Poppins', 700); }); }); return; }
    roomBG(ctx, '#f4d9b0', '#c98a4b'); rrect(ctx, 480, 520, 540, 880, 10); fillStroke(ctx, '#6d4025', 10); rrect(ctx, 510, 552, 480, 848, 6); fillStroke(ctx, o ? '#cfe3f5' : '#a8693a', 7); if (!o) { circle(ctx, 560, 990, 15); fillStroke(ctx, '#ffd23a', 5); }
    if (o) { rrect(ctx, 530, 1010, 35, 330, 8); fillStroke(ctx, '#8a5531', 7); rrect(ctx, 540, 1180, 440, 130, 14); fillStroke(ctx, '#a8693a', 8); rrect(ctx, 545, 1110, 430, 90, 28); fillStroke(ctx, '#fff', 7);
      drawStick(ctx, C(P('#4a9ad6'), { x: 790, y: 1420, s: 760, face: { eyes: 'happy', mouth: 'grin', look: [-.9, 0] }, arms: { L: S.t > fin ? { ik: [-.27, -.52] } : [.3, -.1], R: [.3, -.1] } })); moustache(ctx, 790, 1420, 760); }
    const r = clamp((S.t - run) / .6); drawStick(ctx, C(DOST, { x: lerp(-60, 260, easeOut(r)), y: 1420, s: 740, bob: r < 1 ? Math.abs(Math.sin(S.t * 16)) * .03 : 0, face: o ? (S.t > fin ? { eyes: 'half', mouth: 'flat', look: [0, 0] } : { eyes: 'wide', mouth: 'o', look: [1, 0] }) : { eyes: 'smug', mouth: 'grin', look: [1, 0] }, arms: { L: [.3, -.1], R: o ? [.3, -.1] : [1.3, -1.7] } }));
    if (!o) heart(ctx, 420, 700 - ((S.t - run) * 60) % 80, 44, '#ff5c8a'); if (o) tag(ctx, 540, 420, S.t > fin ? '\u20b97,000 FINAL' : 'PATI', S.t > fin ? S.t - fin : S.t - door - .15, 92);
  },
  cues: S => [['ding', S.t0 + .15, .4], ['thud', S.at(S.p.doorAt, .55), .6], ['pop', S.at(S.p.finalAt, .85), .5]],
};
// copied love lines; she heard them live.  params: sendAt, replyAt, liveAt
SCENES.tangent_copy = {
  draw(ctx, S) {
    roomBG(ctx, '#ffd9e4', '#a8693a'); const se = S.t - S.at(S.p.sendAt, .4), re = S.t - S.at(S.p.replyAt, .6), li = S.t - S.at(S.p.liveAt, .92);
    if (re < 0) { drawStick(ctx, C(EXTRA, { x: 230, y: 1450, s: 700, face: { eyes: 'smug', mouth: 'smirk', look: [.8, 0] }, arms: { L: [.3, -.1], R: { ik: [.24, -.55] } } }));
      drawStick(ctx, C(DOST, { x: 820, y: 1450, s: 720, face: { eyes: 'happy', mouth: 'grin', look: [-.8, .1] }, arms: { L: { ik: [-.24, -.55] }, R: [.3, -.1] } }));
      rrect(ctx, 385, 940, 105, 170, 8); fillStroke(ctx, '#fff', 7); heart(ctx, 437, 1010, 26); rrect(ctx, 575, 940, 105, 170, 8); fillStroke(ctx, '#fff', 7); heart(ctx, 627, 1010, 26); tag(ctx, 540, 560, 'COPY', S.lt - .3, 90); if (se > 0) tag(ctx, 540, 740, 'PASTE', se, 90, '#d9f7c8'); return; }
    drawStick(ctx, C(DOST, { x: 280, y: 1590, s: 880, face: li > 0 ? { eyes: 'wide', mouth: 'o', look: [1, 0], browUp: 1.4 } : { eyes: 'happy', mouth: 'grin', look: [1, 0] }, arms: { L: [.3, -.1], R: { ik: [.33, -.52] } } }));
    phone(ctx, 740, 930, 1.25, .04, () => { ctx.fillStyle = '#ff5c8a'; ctx.fillRect(-148, -270, 296, 70); text(ctx, 'JAAN', 0, -233, 42, '#fff', INK, 0, 'Poppins', 700); rrect(ctx, -70, -180, 206, 100, 18); fillStroke(ctx, '#d9f7c8', 5); heart(ctx, 0, -132, 26); heart(ctx, 66, -132, 26);
      const k = backOut(clamp(re / .25)); ctx.save(); ctx.translate(-10, 10); ctx.scale(k, k); rrect(ctx, -126, -66, 244, 132, 18); fillStroke(ctx, '#eee', 5); text(ctx, 'Kal raat sun', -4, -26, 37, INK, INK, 0, 'Poppins', 700); text(ctx, 'chuki hoon', -4, 24, 37, INK, INK, 0, 'Poppins', 700); ctx.restore();
      if (li > 0) { const q = backOut(clamp(li / .2)); ctx.save(); ctx.translate(0, 155); ctx.scale(q, q); rrect(ctx, -100, -46, 200, 92, 16); fillStroke(ctx, '#e0392f', 7); circle(ctx, -62, 0, 13); ctx.fillStyle = '#fff'; ctx.fill(); text(ctx, 'LIVE', 22, 3, 60, '#fff', INK, 0, 'Poppins', 700); ctx.restore(); } });
  },
  cues: S => [['pop', S.t0 + .3, .3], ['pop', S.at(S.p.sendAt, .4), .4], ['ding', S.at(S.p.replyAt, .6), .4], ['thud', S.at(S.p.liveAt, .92), .7]],
};
