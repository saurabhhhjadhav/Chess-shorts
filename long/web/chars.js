// ---------- our own three: Gappu, Nani, Ghoda Bhai. Thin ink limbs, big cut-out heads, real clothes. ----------
// o: { mood, talk, look:[x,y], L:[dx,dy], R:[dx,dy] (hand position from the shoulder, in units), lean, flip, legs:'stand|sit|run', t, hold }   height about 100 units
const SKIN = { gappu: '#d89a6a', nani: '#c98a62' };
function limb(c, x1, y1, x2, y2, L, bend, w, col, edge = INK) {       // two-bone limb; returns nothing, hand/foot drawn by the caller
  const dx = x2 - x1, dy = y2 - y1, d = Math.min(Math.hypot(dx, dy), L * 1.999) || .01, a = Math.atan2(dy, dx), h = Math.sqrt(Math.max(0, L * L - d * d / 4));
  const mx = x1 + Math.cos(a) * d / 2 - Math.sin(a) * h * bend, my = y1 + Math.sin(a) * d / 2 + Math.cos(a) * h * bend, ex = x1 + Math.cos(a) * d, ey = y1 + Math.sin(a) * d;
  c.lineCap = c.lineJoin = 'round'; for (const [ww, cc] of [[w + 2.6, edge], [w, col]]) { c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(mx, my, ex, ey); c.lineWidth = ww; c.strokeStyle = cc; c.stroke(); }
  return [ex, ey];
}
function fs(c, f, lw = 1.7, s = INK) { fillStroke(c, f, lw, s); }
function eyesN(c, x, y, r, gap, o, t) {
  const m = o.mood || 'normal', lk = o.look || [0, 0], bl = (t % 3.7) < .12 && m !== 'shock' ? .12 : 1, R = m === 'shock' ? r * 1.35 : r;
  [-1, 1].forEach(s => { const ex = x + s * gap;
    if (m === 'happy') { c.beginPath(); c.arc(ex, y + 1, r * .8, Math.PI * 1.1, Math.PI * 1.9); c.lineWidth = 1.9; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); return; }
    ellipse(c, ex, y, R * .92, R * bl); fs(c, '#fff', 1.4); if (bl > .5) { circle(c, ex + lk[0] * R * .42, y + lk[1] * R * .42, R * (m === 'shock' ? .32 : .48)); c.fillStyle = INK; c.fill(); }
    if (m === 'smug') { c.fillStyle = o.lid || '#caa'; c.beginPath(); c.ellipse(ex, y, R * .95, R * 1.02, 0, Math.PI, TAU); c.fill(); line(c, ex - R, y, ex + R, y, 1.6); } });
  const by = y - r * 1.75, k = { shock: -2.2, sad: 0, angry: 0, think: -1 }[m] || 0, tl = { sad: 1.5, angry: -1.7, think: .9 }[m] || 0;
  [-1, 1].forEach(s => line(c, x + s * (gap - r * .8), by + k - tl, x + s * (gap + r * .9), by + k + tl, 2));
}
function mouthN(c, x, y, w, o) {
  const k = o.talk || 0, m = o.mood || 'normal'; c.lineCap = 'round';
  if (k > .08) { ellipse(c, x, y + k * 1.4, w * (.62 + .2 * (1 - k)), 1 + k * 4.2); fs(c, '#7c2230', 1.5); if (k > .4) { ellipse(c, x, y + k * 4, w * .36, 1.3); c.fillStyle = '#e8788a'; c.fill(); } return; }
  c.beginPath(); c.lineWidth = 1.9; c.strokeStyle = INK;
  if (m === 'shock') { ellipse(c, x, y + 1.5, 2.6, 3.6); fs(c, '#7c2230', 1.5); return; }
  if (m === 'sad') c.arc(x, y + 5, w * .8, Math.PI * 1.25, Math.PI * 1.75); else if (m === 'smug') { c.moveTo(x - w * .5, y + 1); c.quadraticCurveTo(x + w * .4, y + 3, x + w, y - 2); } else c.arc(x, y - w * .6, w * (m === 'happy' ? 1.1 : .9), Math.PI * .2, Math.PI * .8);
  c.stroke();
}
function shoe(c, x, y, col, s = 1) { c.beginPath(); c.moveTo(x - 3 * s, y); c.lineTo(x + 8 * s, y); c.quadraticCurveTo(x + 8.5 * s, y - 4, x + 3 * s, y - 4.6); c.lineTo(x - 3 * s, y - 5); c.closePath(); fs(c, col, 1.6); line(c, x - 3 * s, y, x + 8 * s, y, 2.2, '#fff'); line(c, x - 3.4 * s, y + 1.4, x + 8.4 * s, y + 1.4, 1.4); }
function toon(ctx, who, x, y, h, o = {}) {
  const c = ctx, k = h / 100, t = o.t || 0, br = Math.sin(t * 2.3 + x) * .5; c.save(); c.translate(x, y);
  if (!o.noShadow) { ellipse(c, 0, 1 * k, 21 * k, 3.4 * k); c.fillStyle = 'rgba(20,10,30,.25)'; c.fill(); }
  c.scale(k * (o.flip ? -1 : 1), k); c.rotate((o.lean || 0));
  const talkTilt = (o.talk || 0) * .03 * Math.sin(t * 9), run = o.legs === 'run', r = run ? Math.sin(t * 16) : 0;
  const Lh = o.L || [-9, 21], Rh = o.R || [9, 21];
  const legs = (hipY, col, sh, w = 3.4, gap = 5) => { if (o.legs === 'none') return; [-1, 1].forEach(s => { const fx = s * gap + (run ? s * r * 12 : 0) + (o.legs === 'sit' ? 15 : 0), fy = (run ? -Math.max(0, s * r) * 9 : 0); limb(c, s * gap * .75, hipY, fx, fy - 3, Math.abs(hipY) * .54, o.legs === 'sit' ? -1 : -.25, w, col); shoe(c, fx - 1, fy, sh, .95); }); };
  const arm = (sx, sy, d, col, skin, b, w = 3.6) => { const e = limb(c, sx, sy, sx + d[0], sy + d[1], 12.5, b, w, col); circle(c, e[0], e[1], 3.3); fs(c, skin, 1.5); return [e[0], e[1]]; };
  if (who === 'gappu') {
    legs(-24, '#3e4a63', '#e0463c'); c.translate(0, br * .5);
    const hl = arm(-9, -44, Lh, '#f0a11f', SKIN.gappu, .6);
    c.beginPath(); c.moveTo(-10, -48); c.quadraticCurveTo(0, -52, 10, -48); c.lineTo(12, -22); c.quadraticCurveTo(0, -19, -12, -22); c.closePath(); fs(c, '#f6ac2b', 1.9);          // hoodie
    rrect(c, -7, -33, 14, 8.5, 3); fs(c, '#dd8f12', 1.4); line(c, -3, -47, -3.6, -40, 1.3, '#fff'); line(c, 3, -47, 3.4, -41, 1.3, '#fff');
    c.save(); c.translate(0, -50); c.rotate(talkTilt + (o.tilt || 0)); c.translate(0, -18);
    [-1, 1].forEach(s => { circle(c, s * 18.5, 2, 4.4); fs(c, SKIN.gappu, 1.7); });
    c.beginPath(); c.moveTo(-17, -9); c.quadraticCurveTo(-17, -19, 0, -19); c.quadraticCurveTo(17, -19, 17, -9); c.lineTo(18, 6); c.quadraticCurveTo(16, 18, 0, 18.5); c.quadraticCurveTo(-16, 18, -18, 6); c.closePath(); fs(c, SKIN.gappu, 2);
    c.beginPath(); c.moveTo(-18, -5); c.quadraticCurveTo(-21, -17, -12, -21); c.lineTo(-14, -28); c.lineTo(-4, -23); c.lineTo(-1, -33 - br); c.lineTo(6, -24); c.lineTo(15, -29); c.lineTo(14, -20); c.quadraticCurveTo(21, -15, 18, -5); c.quadraticCurveTo(13, -13, 6, -11); c.quadraticCurveTo(-4, -9, -9, -13); c.quadraticCurveTo(-15, -12, -18, -5); c.closePath(); fs(c, '#2b1c1a', 1.8);   // wild hair
    eyesN(c, 0, .5, 4.6, 7.4, { ...o, lid: '#c98a5a' }, t); [-1, 1].forEach(s => { ellipse(c, s * 12.5, 8, 2.8, 1.7); c.fillStyle = 'rgba(226,90,70,.35)'; c.fill(); });
    c.beginPath(); c.arc(0, 5, 2.2, .1, Math.PI - .1); c.lineWidth = 1.6; c.strokeStyle = '#9c5f38'; c.stroke(); mouthN(c, 0, 11, 5.4, o); c.restore();
    const hr = arm(9, -44, Rh, '#f6ac2b', SKIN.gappu, -.6); if (o.hold) o.hold(c, hr, hl);
  } else if (who === 'nani') {
    c.translate(0, br * .4); const hl = arm(-9, -42, Lh, '#8e2b52', SKIN.nani, .6);
    c.beginPath(); c.moveTo(-9, -46); c.quadraticCurveTo(0, -50, 9, -46); c.lineTo(13, -20); c.lineTo(17, -1); c.quadraticCurveTo(0, 3, -17, -1); c.lineTo(-13, -20); c.closePath(); fs(c, '#a8325f', 1.9);          // saree
    c.beginPath(); c.moveTo(-17, -1); c.quadraticCurveTo(0, 3, 17, -1); c.lineTo(15.6, -7); c.quadraticCurveTo(0, -3, -15.6, -7); c.closePath(); fs(c, '#f2b832', 1.5);
    c.beginPath(); c.moveTo(-9, -46); c.lineTo(-2, -48); c.lineTo(13, -20); c.lineTo(8, -15); c.closePath(); fs(c, '#f2b832', 1.5); for (let i = 0; i < 4; i++) { circle(c, -3 + i * 3.7, -42 + i * 7, .9); c.fillStyle = '#a8325f'; c.fill(); }
    c.save(); c.translate(0, -47); c.rotate(talkTilt + (o.tilt || 0)); c.translate(0, -16);
    circle(c, 9, -19, 8); fs(c, '#d9d6de', 1.9); circle(c, 9, -19, 3.6); c.lineWidth = 1.2; c.strokeStyle = '#a9a4b5'; c.stroke(); circle(c, 14, -23, 1.8); fs(c, '#e0463c', 1.2);
    ellipse(c, 0, 0, 16.5, 16); fs(c, SKIN.nani, 2);
    c.beginPath(); c.moveTo(-16.5, 1); c.quadraticCurveTo(-19, -18, 0, -18.5); c.quadraticCurveTo(19, -18, 16.5, 1); c.quadraticCurveTo(13, -9, 0, -12); c.quadraticCurveTo(-13, -9, -16.5, 1); c.closePath(); fs(c, '#e4e1e9', 1.8); line(c, 0, -18, 0, -12, 1.1, '#a9a4b5');
    circle(c, 0, -6.6, 1.7); c.fillStyle = '#c4183c'; c.fill(); eyesN(c, 0, 1, 3.5, 6.6, { ...o, lid: '#b57a54' }, t);
    [-1, 1].forEach(s => { circle(c, s * 6.6, 1, 6); c.lineWidth = 1.8; c.strokeStyle = '#3a2a52'; c.stroke(); }); line(c, -1, 0, 1, 0, 1.8, '#3a2a52'); [-1, 1].forEach(s => { circle(c, s * 16.5, 5.5, 1.7); fs(c, '#f2b832', 1); });
    mouthN(c, 0, 9.5, 4.6, o); c.restore(); const hr = arm(9, -42, Rh, '#a8325f', SKIN.nani, -.6); if (o.hold) o.hold(c, hr, hl);
  } else {
    const d = o.dark !== false, body = d ? '#7d62a3' : '#efe7da', body2 = d ? '#a48bc4' : '#fffaf0', mane = d ? '#2c1f42' : '#b9865a', jac = o.jacket || (d ? '#d8452f' : '#2f6fd0');
    legs(-27, d ? '#4a5f8a' : '#d9cdb9', '#27c0b2', 3.8, 5.5); c.translate(0, br * .5);
    c.beginPath(); c.moveTo(-10, -28); c.quadraticCurveTo(-24, -26 + Math.sin(t * 4) * 3, -22, -9 + Math.sin(t * 3) * 3); c.quadraticCurveTo(-15, -16, -8, -23); c.closePath(); fs(c, mane, 1.7);                                 // tail
    const hl = arm(-9.5, -47, Lh, jac, body2, .6, 4.2);
    c.beginPath(); c.moveTo(-10.5, -51); c.quadraticCurveTo(0, -55, 10.5, -51); c.lineTo(11, -25); c.quadraticCurveTo(0, -22, -11, -25); c.closePath(); fs(c, '#f4efe4', 1.9);                                                         // tee + open jacket
    [-1, 1].forEach(s => { c.beginPath(); c.moveTo(s * 10.5, -51); c.lineTo(s * 3.2, -53); c.lineTo(s * 4.6, -38); c.lineTo(s * 4, -24); c.lineTo(s * 11.6, -25.5); c.closePath(); fs(c, jac, 1.7); });
    c.beginPath(); c.arc(0, -51, 6.5, .25, Math.PI - .25); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke(); c.lineWidth = 1.5; c.strokeStyle = '#ffce3a'; c.stroke();                                                                 // chain
    c.save(); c.translate(0, -52); c.rotate(talkTilt + (o.tilt || 0)); c.translate(-1, -4);
    c.beginPath(); c.moveTo(-9, 5); c.quadraticCurveTo(-19, -8, -14, -27); c.lineTo(-19, -25); c.lineTo(-13, -33); c.lineTo(-15, -38); c.lineTo(-5, -37); c.lineTo(0, -30); c.lineTo(-4, 4); c.closePath(); fs(c, mane, 1.8);            // mane
    c.beginPath(); c.moveTo(-7, 5); c.quadraticCurveTo(-11, -12, -7, -24); c.quadraticCurveTo(-2, -34, 9, -31); c.quadraticCurveTo(17, -29, 22, -18); c.quadraticCurveTo(29, -14, 28, -7); c.quadraticCurveTo(27, -1, 18, -2); c.quadraticCurveTo(9, -3, 7, 5); c.closePath(); fs(c, body, 2);   // head
    c.beginPath(); c.moveTo(20, -19); c.quadraticCurveTo(29, -14, 28, -7); c.quadraticCurveTo(27, -1, 18, -2); c.quadraticCurveTo(15, -10, 20, -19); c.closePath(); fs(c, body2, 1.5); ellipse(c, 24.5, -12, 1.2, 1.9, .3); c.fillStyle = INK; c.fill();
    c.beginPath(); c.moveTo(-4, -28); c.lineTo(-6, -43); c.lineTo(4, -32); c.closePath(); fs(c, body, 1.8); c.beginPath(); c.moveTo(1, -40); c.quadraticCurveTo(12, -37, 11, -26); c.quadraticCurveTo(4, -29, -2, -30); c.closePath(); fs(c, mane, 1.6);
    const tk = o.talk || 0; if (tk > .08) { c.beginPath(); c.moveTo(17, -5.5); c.quadraticCurveTo(23, -4 + tk * 7, 27, -5); c.closePath(); fs(c, '#7c2230', 1.5); } else { c.beginPath(); c.moveTo(18, -5.4); c.quadraticCurveTo(23, o.mood === 'sad' ? -7.5 : -3, 27, o.mood === 'sad' ? -4 : -6.5); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke(); }
    if (o.mood === 'sad' || o.mood === 'shock') { ellipse(c, 9, -20, 4, 4.6); fs(c, '#fff', 1.5); circle(c, 10.5, -19 + (o.mood === 'sad' ? 1.4 : 0), 1.9); c.fillStyle = INK; c.fill(); line(c, 4, o.mood === 'sad' ? -26 : -28, 14, o.mood === 'sad' ? -29 : -28, 2); c.save(); c.translate(3, -33); c.rotate(-.25); shades(c); c.restore(); }
    else { c.save(); c.translate(3.5, -20); shades(c); c.restore(); }
    c.restore(); const hr = arm(9.5, -47, Rh, jac, body2, -.6, 4.2); if (o.hold) o.hold(c, hr, hl);
  }
  c.restore();
}
function shades(c) { c.beginPath(); c.moveTo(-9, -3); c.lineTo(15, -3.6); c.lineTo(14, 3); c.quadraticCurveTo(10, 5.5, 5, 2.6); c.lineTo(3, -1); c.lineTo(-9, -.4); c.closePath(); fs(c, '#12141c', 1.5); line(c, 7, -1.6, 10, 2, 1.3, 'rgba(255,255,255,.75)'); }
function pEyes(c, x, y, r, lx = 0, ly = 0, sad) { [-1, 1].forEach(s => { circle(c, x + s * r * 1.15, y, r); fillStroke(c, '#fff', r * .18); circle(c, x + s * r * 1.15 + lx * r * .4, y + ly * r * .4, r * .44); c.fillStyle = INK; c.fill(); if (sad) line(c, x + s * r * .4, y - r * 1.5, x + s * r * 2, y - r * 1.15, r * .25); }); }

// a piece with a light rim, so dark pieces stay readable in front of each other
const RIM = {}; function pieceR(c, k, x, y, s, white, rim = '#f4e9d2', w = 7) { const z = k + white + s; let m = RIM[z]; if (!m) { m = document.createElement('canvas'); const S = Math.ceil(s * 1.9); m.width = m.height = S; const g = m.getContext('2d'); drawPiece(g, k, S / 2, S * .84, s, white, { shadow: false }); const f = document.createElement('canvas'); f.width = f.height = S; const h = f.getContext('2d'); for (let i = 0; i < 24; i++) h.drawImage(m, Math.cos(i / 24 * TAU) * w, Math.sin(i / 24 * TAU) * w); h.globalCompositeOperation = 'source-in'; h.fillStyle = rim; h.fillRect(0, 0, S, S); h.globalCompositeOperation = 'source-over'; h.drawImage(m, 0, 0); m = RIM[z] = f; } c.drawImage(m, x - m.width / 2, y - m.height * .84); }
