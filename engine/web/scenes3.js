// =====================================================================================
//  Scenes for episodes 9-13: five hooks about a friend (can be the first shot = cover) and five life-story jokes.
// =====================================================================================
const P = c => ({ cols: [c, c], hat: 'none', belt: false });
function coverTitle(ctx, S, y = 345, size = 118) { (S.p.title || []).forEach((l, i) => text(ctx, l, 540, y + i * (size + 4), size, '#ffc531', INK, 26, 'Poppins', 700)); }
function moustache(ctx, x, y, s, k = 1) { const [hx, hy, hr] = HEADP(x, y, s), w = hr * .62 * k, my = hy + hr * .3; ctx.beginPath(); ctx.moveTo(hx, my - 5); ctx.bezierCurveTo(hx + w * .4, my - hr * .16, hx + w * .8, my + hr * .1, hx + w * 1.15, my - hr * .16); ctx.bezierCurveTo(hx + w * .9, my + hr * .3, hx + w * .3, my + hr * .22, hx, my + 6); ctx.bezierCurveTo(hx - w * .3, my + hr * .22, hx - w * .9, my + hr * .3, hx - w * 1.15, my - hr * .16); ctx.bezierCurveTo(hx - w * .8, my + hr * .1, hx - w * .4, my - hr * .16, hx, my - 5); fillStroke(ctx, '#2b2320', 4); }
function dim(ctx, a) { if (a > 0) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(20,14,46,${a})`; ctx.fillRect(0, 0, W, H); ctx.restore(); } }
function tag(ctx, x, y, str, p, size = 60, c = '#ffd23a') { if (p <= 0) return; const k = backOut(clamp(p / .25)); ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(-.04); ctx.font = `700 ${size}px Poppins`; const w = ctx.measureText(str).width + 60; rrect(ctx, -w / 2, -size * .8, w, size * 1.6, 18); fillStroke(ctx, c, 8); text(ctx, str, 0, 3, size, INK, INK, 0, 'Poppins', 700); ctx.restore(); }
function phone(ctx, x, y, k, rot, inner) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k); rrect(ctx, -170, -300, 340, 600, 40); fillStroke(ctx, '#1c1c24', 10); rrect(ctx, -148, -270, 296, 540, 20); ctx.fillStyle = '#fff'; ctx.fill(); inner(); ctx.restore(); }
function burger(ctx, x, y, r) { ctx.save(); ctx.translate(x, y); const lw = r < 60 ? 4 : 7; rrect(ctx, -r, r * .3, r * 2, r * .42, r * .18); fillStroke(ctx, '#e0a04a', lw); rrect(ctx, -r * 1.06, r * .06, r * 2.12, r * .28, r * .12); fillStroke(ctx, '#7a3f22', lw); path(ctx, [[-r * 1.05, -r * .04], [r * 1.05, -r * .04], [r * .5, r * .22], [r * .2, 0], [-r * .3, r * .2], [-r * .6, 0]]); fillStroke(ctx, '#ffd23a', lw - 2); rrect(ctx, -r * 1.1, -r * .2, r * 2.2, r * .2, r * .1); fillStroke(ctx, '#5fb84a', lw - 1); ctx.beginPath(); ctx.arc(0, -r * .16, r, Math.PI, 0); ctx.closePath(); fillStroke(ctx, '#e8a94f', lw); [[-.45, -.62], [0, -.85], [.42, -.6], [-.1, -.5], [.68, -.36]].forEach(([a, b]) => { ellipse(ctx, a * r, b * r, r * .07, r * .045); ctx.fillStyle = '#fff3d0'; ctx.fill(); }); ctx.restore(); }

// ---------- hooks ----------
// the friend walks into any house with his suitcase.  params: title
SCENES.hook_mehmaan = {
  draw(ctx, S) {
    drawSky(ctx, '#45aef0', '#d4f0fb', -200, 1100); drawCloud(ctx, 860 + S.t * 8, 620, 90, 2); ctx.fillStyle = '#8fd16a'; ctx.fillRect(-100, 1380, W + 200, 700); line(ctx, -100, 1380, W + 100, 1380, 9);
    rrect(ctx, -60, 640, 640, 745, 6); fillStroke(ctx, '#f4c98a', 10); path(ctx, [[-120, 650], [260, 520], [640, 650]]); fillStroke(ctx, '#c0472f', 10);
    rrect(ctx, 130, 800, 300, 585, 8); fillStroke(ctx, '#5a3a28', 10); path(ctx, [[130, 800], [40, 850], [40, 1430], [130, 1385]]); fillStroke(ctx, '#a8693a', 9); circle(ctx, 62, 1120, 12); fillStroke(ctx, '#ffd23a', 4);
    rrect(ctx, 100, 1385, 360, 34, 8); fillStroke(ctx, '#d9a066', 7);
    const x = lerp(760, 590, easeOut(clamp(S.lt / Math.max(1, S.d)))), st = Math.sin(S.t * 9);
    const sx = x + 215, sy = 1420; rrect(ctx, sx - 40, sy - 300, 80, 70, 14); fillStroke(ctx, null, 13); rrect(ctx, sx - 95, sy - 250, 190, 240, 20); fillStroke(ctx, '#8f5fd0', 9); line(ctx, sx - 95, sy - 135, sx + 95, sy - 135, 7);
    drawStick(ctx, C(DOST, { x, y: 1420, s: 720, bob: Math.abs(st) * .012, face: { eyes: 'happy', mouth: 'grin', look: [-.9, 0] }, arms: { L: [2.2 + st * .2, -.7], R: { ik: [.24, -.4] } } }));
    coverTitle(ctx, S);
  },
  cues: S => [['pop', S.t0 + .4, .3]],
};
// huge burger in the photo, tiny burger in real life.  params: title
SCENES.hook_order = {
  draw(ctx, S) {
    roomBG(ctx, '#ffe1b0', '#c98a4b'); pushIn(ctx, S.lt, 540, 850, .015);
    drawStick(ctx, C(DOST, { x: 540, y: 1590, s: 900, face: { eyes: 'wide', mouth: 'o', look: [.9, .5] }, arms: { L: { ik: [-.27, -.5] }, R: { ik: [.29, -.5] } } }));
    phone(ctx, 225, 1010, .92, -.08, () => { ctx.fillStyle = '#ff7043'; ctx.fillRect(-148, -270, 296, 90); text(ctx, 'ORDER', 0, -222, 46, '#fff', INK, 0, 'Poppins', 700); burger(ctx, 0, 10, 112); for (let i = 0; i < 5; i++) star5(ctx, -96 + i * 48, 170, 21); });
    burger(ctx, 825, 1040, 34); rrect(ctx, 690, 1070, 270, 130, 14); fillStroke(ctx, '#d9a066', 9); path(ctx, [[690, 1070], [625, 1015], [660, 990], [720, 1070]]); fillStroke(ctx, '#e8b97e', 8); path(ctx, [[960, 1070], [1025, 1015], [990, 990], [930, 1070]]); fillStroke(ctx, '#e8b97e', 8);
    const q = Math.sin(S.t * 5) * 6; line(ctx, 825, 870 + q, 825, 945 + q, 15, '#e0392f'); path(ctx, [[797, 935 + q], [853, 935 + q], [825, 980 + q]]); fillStroke(ctx, '#e0392f', 5);
    coverTitle(ctx, S);
  },
  cues: S => [['pop', S.t0 + .5, .3]],
};
// the friend shows up with everyone he is related to.  params: title
SCENES.hook_family = {
  draw(ctx, S) {
    parkBG(ctx, S.t); const b = i => Math.sin(S.t * 6 + i * 1.7) * .007, f = { eyes: 'happy', mouth: 'grin' };
    [[130, '#8f5fd0', 700], [400, '#3b82d6', 730], [690, '#f28c28', 730], [960, '#3fa35b', 700]].forEach(([x, c, s], i) => { drawStick(ctx, C(P(c), { x, y: 1330, s, bob: b(i), face: f, arms: POSE.hips.arms })); if (i === 1) moustache(ctx, x, 1330 + b(i) * s, s); });
    girl(ctx, 265, 1420, 600, { face: { eyes: 'happy', mouth: 'smile' } }); bun(ctx, 830, 1420, 600, 1); drawStick(ctx, C(P('#7a1f3d'), { x: 830, y: 1420, s: 600, face: f }));
    drawStick(ctx, C(DOST, { x: 550, y: 1450, s: 700, bob: b(7), face: f, arms: { L: [1.5, .5], R: [1.5, .5] } }));
    drawStick(ctx, C(P('#ffd23a'), { x: 400, y: 1480, s: 370, bob: b(8), face: f })); drawStick(ctx, C(P('#4ac0c8'), { x: 700, y: 1480, s: 370, bob: b(9), face: f }));
    coverTitle(ctx, S, 300);
  },
  cues: S => [['pop', S.t0 + .3, .3]],
};
// "on my way!" from the bed.  params: title, msg
SCENES.hook_5min = {
  draw(ctx, S) {
    roomBG(ctx, '#cfe3f5', '#b98a5a'); pushIn(ctx, S.lt, 540, 850, .012);
    circle(ctx, 905, 780, 90); fillStroke(ctx, '#fff', 11); const a = S.t * 2.4; line(ctx, 905, 780, 905 + Math.sin(a) * 62, 780 - Math.cos(a) * 62, 9); line(ctx, 905, 780, 905 + Math.sin(a / 8) * 40, 780 - Math.cos(a / 8) * 40, 12);
    rrect(ctx, 50, 800, 60, 620, 20); fillStroke(ctx, '#8a5531', 9); rrect(ctx, 90, 1180, 930, 190, 24); fillStroke(ctx, '#a8693a', 10); rrect(ctx, 90, 1090, 920, 130, 40); fillStroke(ctx, '#fff', 9); rrect(ctx, 125, 985, 270, 150, 55); fillStroke(ctx, '#ffe9a8', 9);
    const br = Math.sin(S.t * 2.5) * 6; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 1180); ctx.clip(); drawStick(ctx, C(DOST, { x: 290, y: 1505 + br, s: 740, shadow: false, face: { eyes: 'half', mouth: 'grin', look: [.8, 0] }, arms: { L: [.3, -.1], R: { ik: [.32, -.66] } } })); ctx.restore();
    ctx.beginPath(); ctx.moveTo(150, 1205); ctx.bezierCurveTo(200, 1085 + br, 400, 1070 + br, 560, 1040 + br); ctx.bezierCurveTo(800, 1020, 1010, 1040, 1015, 1205); ctx.closePath(); fillStroke(ctx, '#3b82d6', 10); for (let i = 0; i < 5; i++) line(ctx, 420 + i * 120, 1080, 410 + i * 120, 1195, 14, '#fff6e2');
    phone(ctx, 555, 965, .3, .12, () => { ctx.fillStyle = '#25a35a'; ctx.fillRect(-148, -270, 296, 80); });
    const k = backOut(clamp((S.lt + .4) / .3)); ctx.save(); ctx.translate(560, 640); ctx.scale(k, k); path(ctx, [[-30, 40], [50, 40], [-10, 125]]); fillStroke(ctx, '#d9f7c8', 8); rrect(ctx, -265, -62, 530, 124, 30); fillStroke(ctx, '#d9f7c8', 8); path(ctx, [[-24, 48], [42, 48], [10, 75]]); ctx.fillStyle = '#d9f7c8'; ctx.fill(); text(ctx, S.p.msg || 'Bas nikal gaya!', 0, 2, 58, INK, INK, 0, 'Poppins', 700); ctx.restore();
    coverTitle(ctx, S, 330);
  },
  cues: S => [['ding', S.t0 + .3, .2]],
};
// he taps a suspicious link.  params: title, tapAt
SCENES.hook_link = {
  draw(ctx, S) {
    ctx.fillStyle = '#4a3f86'; ctx.fillRect(0, 0, W, H); ctx.save(); ctx.translate(730, 950); ctx.rotate(S.t * .2); for (let i = 0; i < 14; i++) { ctx.rotate(TAU / 14); path(ctx, [[-70, 0], [70, 0], [0, -1700]]); ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fill(); } ctx.restore();
    const tp = S.t - S.at(S.p.tapAt, .5), pr = tp > 0 && tp < .18 ? .9 : 1 + Math.sin(S.t * 8) * .03;
    phone(ctx, 760, 955, 1.12, .05, () => { ctx.fillStyle = '#ffe14d'; ctx.fillRect(-148, -270, 296, 540); text(ctx, 'BADHAI HO!', 0, -205, 46, '#e0392f', INK, 0, 'Poppins', 700); text(ctx, '\u20b925 LAKH', 0, -110, 58, INK, INK, 0, 'Poppins', 700); text(ctx, 'JEET GAYE', 0, -40, 42, INK, INK, 0, 'Poppins', 700);
      ctx.save(); ctx.translate(0, 90); ctx.scale(pr, pr); rrect(ctx, -128, -50, 256, 100, 26); fillStroke(ctx, '#e0392f', 8); text(ctx, 'CLICK', 0, 4, 58, '#fff', INK, 0, 'Poppins', 700); ctx.restore(); if (tp > 0 && tp < .5) { ctx.save(); ctx.globalAlpha = 1 - tp * 2; ctx.lineWidth = 9; ctx.strokeStyle = '#fff'; circle(ctx, 0, 90, 60 + tp * 260); ctx.stroke(); ctx.restore(); } });
    drawStick(ctx, C(DOST, { x: 290, y: 1600, s: 900, bob: Math.sin(S.t * 7) * .005, face: { eyes: 'wide', mouth: 'grin', look: [1, .1] }, arms: { L: [.3, -.1], R: { ik: [.36, -.6] } } }));
    coverTitle(ctx, S);
  },
  cues: S => [['click', S.at(S.p.tapAt, .5), .5]],
};

// ---------- jokes (pair with "regret": true) ----------
// hiding in a wardrobe that is already taken.  params: papaAt, hideAt, manAt, dayAt, bedAt
SCENES.tangent_almaari = {
  draw(ctx, S) {
    roomBG(ctx, '#f2d3e4', '#b98a5a'); const papa = S.at(S.p.papaAt, .15), hide = S.at(S.p.hideAt, .3), man = S.at(S.p.manAt, .45), day = S.at(S.p.dayAt, .7), bed = S.at(S.p.bedAt, .8), h = clamp((S.t - hide + .35) / .5);
    rrect(ctx, 500, 480, 520, 850, 14); fillStroke(ctx, '#8a5531', 12); rrect(ctx, 535, 515, 450, 780, 6); fillStroke(ctx, '#5a3a28', 7); line(ctx, 535, 575, 985, 575, 12, '#cfd5de'); [580, 940].forEach((x, i) => { path(ctx, [[x, 575], [x - 38, 640], [x - 30, 760], [x + 30, 760], [x + 38, 640]]); fillStroke(ctx, ['#e86aa6', '#4a9ad6'][i], 6); });
    if (S.t > man - .1) drawStick(ctx, C(P('#8f5fd0'), { x: 860, y: 1290, s: 610, flip: -1, shadow: false, face: { eyes: 'half', mouth: 'flat', look: [.9, 0] }, arms: { L: [.2, -.1], R: [.9, -1.6] } }));
    rrect(ctx, -60, 1030, 500, 200, 24); fillStroke(ctx, '#a8693a', 10); rrect(ctx, -60, 940, 490, 140, 40); fillStroke(ctx, '#ff9cc2', 9); ctx.fillStyle = '#2a1c14'; ctx.fillRect(-60, 1195, 475, 90); line(ctx, 420, 1190, 420, 1300, 20);
    const x = lerp(290, 655, ease(h));
    girl(ctx, 110, 1180, 560, { shadow: false, face: h < 1 ? { eyes: 'wide', mouth: 'o', look: [-1, 0] } : { eyes: 'smug', mouth: 'smirk', look: [.6, 0] } });
    rrect(ctx, -60, 1030, 500, 165, 24); fillStroke(ctx, '#ff9cc2', 9); ctx.fillStyle = '#2a1c14'; ctx.fillRect(-60, 1199, 470, 88);
    if (S.t > bed) { const k = backOut(clamp((S.t - bed) / .25)); [[230, 1243], [305, 1243]].forEach(([ex, ey]) => { ellipse(ctx, ex, ey, 29, 29 * k); ctx.fillStyle = '#fff'; ctx.fill(); circle(ctx, ex + 9, ey, 12 * k); ctx.fillStyle = INK; ctx.fill(); }); }
    drawStick(ctx, C(DOST, { x, y: lerp(1400, 1290, h), s: 620, shadow: h < 1, bob: h > 0 && h < 1 ? Math.abs(Math.sin(S.t * 18)) * .03 : 0, face: S.t > man ? { eyes: 'wide', mouth: 'o', look: [1, 0] } : { eyes: 'wide', mouth: 'teeth', look: [-1, 0] }, arms: { L: [.3, -.1], R: [.3, -.1] } }));
    if (S.t < hide + .2) tag(ctx, 270, 570, 'PAPA!', S.t - papa, 90); tag(ctx, 850, 440, 'TUESDAY', S.t - day, 62); tag(ctx, 235, 1110, 'THURSDAY', S.t - bed, 54);
  },
  cues: S => [['thud', S.at(S.p.papaAt, .15), .6], ['whoosh', S.at(S.p.hideAt, .3) - .2, .3], ['pop', S.at(S.p.dayAt, .7), .4], ['pop', S.at(S.p.bedAt, .8), .5]],
};
// a "special massage" by Pappu the wrestler.  params: dimAt, enterAt
SCENES.tangent_parlour = {
  draw(ctx, S) {
    roomBG(ctx, '#e8d5f2', '#9a6f8f'); const d = clamp((S.t - S.at(S.p.dimAt, .4)) / .5), en = S.at(S.p.enterAt, .65), e = clamp((S.t - en) / .35);
    rrect(ctx, 80, 440, 430, 110, 20); fillStroke(ctx, '#ff7aa8', 8); text(ctx, 'PARLOUR', 295, 497, 70, '#fff', INK, 0, 'Poppins', 700);
    rrect(ctx, 610, 520, 390, 880, 10); fillStroke(ctx, '#6d4025', 10); rrect(ctx, 640, 552, 330, 848, 6); fillStroke(ctx, e > 0 ? '#ffe9a8' : '#a8693a', 7); if (!e) { circle(ctx, 680, 990, 15); fillStroke(ctx, '#ffd23a', 5); }
    [[70, 960], [540, 960]].forEach(([x, y]) => { rrect(ctx, x - 20, y, 40, 90, 6); fillStroke(ctx, '#fff6e2', 6); });
    dim(ctx, d * .42 * (1 - e * .4));
    [[70, 960], [540, 960]].forEach(([x, y]) => { ellipse(ctx, x, y - 22, 13, 25 + Math.sin(S.t * 14 + x) * 4); fillStroke(ctx, '#ffb02e', 4); });
    if (e > 0) { const s = 900, x = 800, y = 1430, z = lerp(.8, 1, backOut(e)); ctx.save(); ctx.translate(x, y); ctx.scale(z, z); ctx.translate(-x, -y);
      drawStick(ctx, C(P('#f28c28'), { x, y, s, face: { eyes: 'half', mouth: 'flat', look: [-.8, .1] }, arms: { L: [1.5, 1.4], R: [1.5, 1.4] } })); ellipse(ctx, x, y - .43 * s, 165, 190); fillStroke(ctx, '#f28c28', 11); text(ctx, 'PAPPU', x, y - .45 * s, 78, '#fff', INK, 12, 'Poppins', 700); moustache(ctx, x, y, s, 1.15); ctx.restore(); }
    drawStick(ctx, C(DOST, { x: 300, y: 1410, s: 700, face: e > 0 ? { eyes: 'wide', mouth: 'o', look: [1, -.4], browUp: 1.4 } : { eyes: 'smug', mouth: 'smirk', look: [.7, 0] }, arms: e > 0 ? { L: [2.2, 1.2], R: [2.2, 1.2] } : { L: [.3, -.1], R: [1.2, -1.5] } }));
    rrect(ctx, 30, 1190, 560, 60, 22); fillStroke(ctx, '#fff', 9); line(ctx, 80, 1250, 80, 1420, 18); line(ctx, 540, 1250, 540, 1420, 18);
  },
  cues: S => [['whoosh', S.at(S.p.dimAt, .4), .2], ['boom', S.at(S.p.enterAt, .65), .5], ['thud', S.at(S.p.enterAt, .65) + .1, .7]],
};
// honeymoon room, then the whole family.  params: openAt, mummyAt
SCENES.tangent_honeymoon = {
  draw(ctx, S) {
    roomBG(ctx, '#ffd6df', '#a8693a'); const op = S.at(S.p.openAt, .5), e = clamp((S.t - op) / .4), mt = S.t - S.at(S.p.mummyAt, .8), mm = mt > 0;
    rrect(ctx, 560, 560, 470, 850, 10); fillStroke(ctx, '#6d4025', 10); rrect(ctx, 590, 592, 410, 818, 6); fillStroke(ctx, e > 0 ? '#ffe9a8' : '#a8693a', 7); if (!e) { circle(ctx, 632, 1010, 15); fillStroke(ctx, '#ffd23a', 5); }
    heart(ctx, 170, 540, 46); heart(ctx, 330, 490, 34, '#ff7aa8'); heart(ctx, 460, 565, 28);
    if (e > 0) { const u = (1 - backOut(e)) * 260, f = { eyes: 'happy', mouth: 'grin', look: [-.4, 0] }; [[940, 1330, 640, '#3b82d6'], [710, 1330, 660, '#f28c28'], [1010, 1400, 560, '#3fa35b']].forEach(([x, y, s, c], i) => { const b = Math.sin(S.t * 8 + i) * .008; drawStick(ctx, C(P(c), { x: x + u, y, s, bob: b, face: f, arms: { L: [2.5, .3], R: [2.5, .3] } })); if (i === 1) moustache(ctx, x + u, y + b * s, s); });
      const mx = (mm ? lerp(820, 640, easeOut(clamp(mt / .5))) : 820) + u; bun(ctx, mx, 1420, 620, 1); drawStick(ctx, C(P('#7a1f3d'), { x: mx, y: 1420, s: 620, face: { eyes: 'happy', mouth: 'smile', look: [-.7, 0] }, arms: mm ? { L: [1.3, .2], R: [.3, -.1] } : POSE.hips.arms })); }
    girl(ctx, 110, 1370, 600, { face: e > 0 ? { eyes: 'wide', mouth: 'flat', look: [1, 0] } : { eyes: 'happy', mouth: 'smile', look: [1, 0] } });
    drawStick(ctx, C(DOST, { x: 350, y: 1370, s: 680, face: e > 0 ? { eyes: 'half', mouth: 'flat', look: [0, 0] } : { eyes: 'happy', mouth: 'grin', look: [-.7, 0] }, arms: { L: [.3, -.1], R: e > 0 ? [.3, -.1] : [1.5, -.6] } }));
    rrect(ctx, -40, 1190, 590, 110, 40); fillStroke(ctx, '#ff9cc2', 9); rrect(ctx, -40, 1270, 600, 130, 18); fillStroke(ctx, '#8a5531', 10); for (let i = 0; i < 9; i++) heart(ctx, 20 + i * 62, 1222 + (i % 2) * 20, 13);
    if (e > 0) tag(ctx, 540, 380, 'SURPRISE!', S.t - op, 110);
  },
  cues: S => [['boom', S.at(S.p.openAt, .5), .5], ['ding', S.at(S.p.openAt, .5) + .15, .4]],
};
// thrown out at night; the neighbour is out too.  params: outAt, manAt, endAt
SCENES.tangent_padosi = {
  draw(ctx, S) {
    ctx.fillStyle = '#26305e'; ctx.fillRect(-100, -100, W + 200, H + 200); circle(ctx, 880, 330, 80); fillStroke(ctx, '#fff3c0', 7); [[120, 260], [340, 380], [560, 250], [700, 430], [980, 520], [60, 480]].forEach(([x, y], i) => sparkle(ctx, x, y, 14 + i % 3 * 6, .8));
    const out = S.at(S.p.outAt, .35), man = S.at(S.p.manAt, .5), end = S.at(S.p.endAt, .9), o = clamp((S.t - out) / .45);
    [[-60, '#f4c98a', '#c0472f'], [660, '#a9d3e8', '#4a5fa8']].forEach(([x, c, r]) => { rrect(ctx, x, 690, 480, 700, 6); fillStroke(ctx, c, 10); path(ctx, [[x - 45, 700], [x + 240, 540], [x + 525, 700]]); fillStroke(ctx, r, 10); rrect(ctx, x + 145, 950, 200, 440, 8); fillStroke(ctx, '#8a5531', 9); circle(ctx, x + 315, 1180, 11); fillStroke(ctx, '#ffd23a', 4); [45, 335].forEach(w => { rrect(ctx, x + w, 780, 100, 100, 6); fillStroke(ctx, '#ffe48a', 8); }); });
    ctx.fillStyle = '#3f6b4c'; ctx.fillRect(-100, 1385, W + 200, 700); line(ctx, -100, 1385, W + 100, 1385, 9);
    const pillow = (x, y, c) => { rrect(ctx, x - 85, y - 335, 170, 105, 38); fillStroke(ctx, c, 8); };
    if (S.t > man - .15) { drawStick(ctx, C(P('#4a9ad6'), { x: 770, y: 1470, s: 700, flip: -1, face: S.t > end ? { eyes: 'half', mouth: 'flat', look: [.9, 0] } : { eyes: 'half', mouth: 'frown', look: [.7, 0] }, arms: { L: { ik: [-.1, -.4] }, R: { ik: [.1, -.4] } } })); pillow(770, 1470, '#fff'); }
    if (o > 0) { const y = 1470 - Math.sin(o * Math.PI) * 150, x = lerp(160, 330, o), sh = S.t > end; ctx.save(); ctx.translate(x, y - 300); ctx.rotate((1 - o) * -1); ctx.translate(-x, -y + 300);
      drawStick(ctx, C(DOST, { x, y, s: 720, shadow: o >= 1, face: sh ? { eyes: 'wide', mouth: 'o', look: [1, 0], browUp: 1.5 } : { eyes: 'wide', mouth: 'frown', look: S.t > man ? [1, 0] : [-1, 0] }, arms: { L: { ik: [-.1, -.4] }, R: { ik: [.1, -.4] } } })); pillow(x, y, '#ffe9a8'); ctx.restore(); }
    else for (let i = 0; i < 3; i++) { const z = (S.lt * .7 + i / 3) % 1; ctx.save(); ctx.globalAlpha = 1 - z; text(ctx, 'Z', 130 + z * 90, 760 - z * 260, 60 + z * 60, '#fff', INK, 10, 'Poppins', 700); ctx.restore(); }
  },
  cues: S => [['whoosh', S.at(S.p.outAt, .35), .4], ['thud', S.at(S.p.outAt, .35) + .42, .7]],
};
// "help me stretch"... the husband is on the mat.  params: inAt, endAt
SCENES.tangent_yoga = {
  draw(ctx, S) {
    roomBG(ctx, '#cfeee2', '#c98a4b'); const i = S.at(S.p.inAt, .5), inn = S.t > i, end = S.t > S.at(S.p.endAt, .75);
    if (!inn) { rrect(ctx, 560, 520, 400, 880, 10); fillStroke(ctx, '#6d4025', 10); rrect(ctx, 590, 552, 340, 848, 6); fillStroke(ctx, '#f6e7cf', 7);
      girl(ctx, 760, 1410, 690, { flip: -1, face: { eyes: 'happy', mouth: 'smile', look: [.8, 0] } });
      drawStick(ctx, C(DOST, { x: 270, y: 1420, s: 730, bob: Math.sin(S.t * 8) * .008, face: { eyes: 'smug', mouth: 'grin', look: [.9, 0] }, arms: { L: [.3, -.1], R: [.3, -.1] } })); heart(ctx, 500, 700 - (S.lt * 40) % 60, 44, '#ff5c8a'); }
    else { path(ctx, [[60, 1270], [1000, 1270], [1080, 1440], [-20, 1440]]); fillStroke(ctx, '#8f5fd0', 9);
      drawStick(ctx, C(DOST, { x: 250, y: 1280, s: 690, face: end ? { eyes: 'half', mouth: 'flat', look: [0, 0] } : { eyes: 'wide', mouth: 'o', look: [.5, .8] }, arms: { L: [.3, -.1], R: [.3, -.1] } }));
      girl(ctx, 800, 1280, 660, { flip: -1, face: { eyes: 'happy', mouth: 'grin', look: [.7, .2] }, arms: { L: [.3, -.1], R: [1, -.2] } });
      ctx.save(); ctx.translate(150, 1340); ctx.rotate(Math.PI / 2); drawStick(ctx, C(P('#4a9ad6'), { x: 0, y: 0, s: 800, shadow: false, face: { eyes: 'half', mouth: 'frown' }, arms: { L: [.25, -.05], R: [.25, -.05] } })); moustache(ctx, 0, 0, 800); ctx.restore();
      tag(ctx, 540, 520, 'PATI', S.t - i - .15, 100); }
  },
  cues: S => [['whoosh', S.at(S.p.inAt, .5), .3], ['thud', S.at(S.p.inAt, .5) + .15, .6]],
};
