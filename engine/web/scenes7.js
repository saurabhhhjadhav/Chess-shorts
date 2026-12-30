// =====================================================================================
//  Evening format: the pieces' group chat.  In the episode: "chat": { "name": "Chess Family", "members": "Raja, Rani, ...", "msgs": [{ "p": "k", "name": "Raja", "text": "...", "sys": "..." }] }
//  Scene: { "type": "chat", "n": how many messages are visible by the end of this scene }.  The newest one pops in at the start.
// =====================================================================================
const CHAT_COL = { k: '#ffb84d', q: '#ff7eb6', p: '#7fd08a', r: '#ff6b5e', b: '#9aa8ff', n: '#5fd0d8' };
function wrapText(ctx, s, w) { const out = []; let l = ''; s.split(' ').forEach(x => { const t = l ? l + ' ' + x : x; if (ctx.measureText(t).width > w && l) { out.push(l); l = x; } else l = t; }); out.push(l); return out; }
SCENES.chat = {
  layout(ctx) {
    if (this.L) return this.L; let y = 0; ctx.save(); ctx.font = '600 47px Poppins';
    this.L = EP.chat.msgs.map(m => { if (m.sys) { const r = { m, y, h: 74 }; y += 104; return r; } const lines = wrapText(ctx, m.text, 660), w = Math.max(300, ...lines.map(l => ctx.measureText(l).width)) + 70, h = 92 + lines.length * 60; const r = { m, y, h, lines, w }; y += h + 26; return r; }); ctx.restore(); return this.L;
  },
  draw(ctx, S) {
    const L = this.layout(ctx), n = S.p.n, k = clamp(S.lt / .28), first = n === (S.p.first || 1);
    ctx.fillStyle = '#0e1a22'; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.save(); ctx.globalAlpha = .05; for (let i = 0; i < 28; i++) drawPiece(ctx, 'pnbrqk'[i % 6], 80 + (i % 5) * 230 + (i % 2) * 60, 360 + Math.floor(i / 5) * 215, 110, true, { shadow: false, rot: (i % 3 - 1) * .3 }); ctx.restore();
    const bottom = q => q > 0 ? L[q - 1].y + L[q - 1].h : 0, fit = 890, off = q => Math.max(0, bottom(q) - fit), o = lerp(off(n - 1), off(n), first ? 1 : easeOut(k));
    ctx.save(); ctx.beginPath(); ctx.rect(0, 335, W, 940); ctx.clip(); ctx.translate(0, 365 - o);
    for (let i = 0; i < n; i++) { const { m, y, h, lines, w } = L[i], s = i === n - 1 && !first ? backOut(k) : 1; ctx.save();
      if (m.sys) { ctx.translate(540, y + 37); ctx.scale(s, s); ctx.font = '600 38px Poppins'; const sw = ctx.measureText(m.sys).width + 60; rrect(ctx, -sw / 2, -34, sw, 68, 20); ctx.fillStyle = m.alert ? '#7a1f1f' : '#1d3440'; ctx.fill(); text(ctx, m.sys, 0, 3, 38, m.alert ? '#ffd0c8' : '#a9c4cf', INK, 0, 'Poppins', 600); ctx.restore(); continue; }
      ctx.translate(150, y + h); ctx.scale(s, s); ctx.translate(-150, -y - h); const c = CHAT_COL[m.p] || '#fff';
      circle(ctx, 88, y + 52, 50); ctx.fillStyle = m.enemy ? '#5a1a1a' : '#f3ead6'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = c; ctx.stroke(); drawPiece(ctx, m.p, 88, y + 87, 66, !!m.enemy, { shadow: false });
      rrect(ctx, 160, y, w, h, 30); ctx.fillStyle = m.enemy ? '#4a1f22' : '#1f3541'; ctx.fill(); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.font = '700 40px Poppins'; ctx.fillStyle = c; ctx.fillText(m.name, 195, y + 54); ctx.font = '600 47px Poppins'; ctx.fillStyle = '#fff'; lines.forEach((l, j) => ctx.fillText(l, 195, y + 114 + j * 60)); ctx.restore(); }
    ctx.restore();
    ctx.fillStyle = '#14505a'; ctx.fillRect(-20, -20, W + 40, 355); circle(ctx, 120, 245, 60); ctx.fillStyle = '#f3ead6'; ctx.fill(); drawPiece(ctx, 'k', 120, 288, 80, false, { shadow: false }); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.font = '700 58px Poppins'; ctx.fillStyle = '#fff'; ctx.fillText(EP.chat.name, 210, 240); ctx.font = '500 36px Poppins'; ctx.fillStyle = '#bfe3e6'; ctx.fillText(EP.chat.members, 210, 293);
    ctx.fillStyle = '#0a1319'; ctx.fillRect(-20, 1275, W + 40, 700); rrect(ctx, 50, 1440, 830, 104, 52); ctx.fillStyle = '#1f3541'; ctx.fill(); ctx.font = '500 42px Poppins'; ctx.fillStyle = '#6f8b97'; ctx.fillText('Message', 100, 1507); circle(ctx, 965, 1492, 54); ctx.fillStyle = '#2aa889'; ctx.fill(); path(ctx, [[945, 1466], [992, 1492], [945, 1518]]); ctx.fillStyle = '#fff'; ctx.fill(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (S.p.shake && S.lt < .3) { ctx.fillStyle = `rgba(224,57,47,${.35 * (1 - S.lt / .3)})`; ctx.fillRect(-20, -20, W + 40, H + 40); }
  },
  cues: S => [[S.p.shake ? 'thud' : 'pop', S.t0 + .04, S.p.shake ? .7 : .55]],
};

// one-line reactions of the pieces under the board: "msgs": [{ p, name, text, at (word), enemy }] on board_pos.  Only the newest is shown.
function chatStrip(ctx, S) {
  const live = S.p.msgs.map(m => ({ m, t: S.at(m.at, .5) })).filter(q => S.t >= q.t).pop(); if (!live) return; const { m, t } = live, q = clamp((S.t - t) / .25), k = EP.calm ? .96 + .04 * easeOut(q) : backOut(q), c = CHAT_COL[m.p];
  ctx.save(); if (EP.calm) ctx.globalAlpha = q; ctx.font = '700 54px Poppins'; const w = Math.max(ctx.measureText(m.text).width, 230) + 70, x = 540 - (w + 130) / 2; ctx.translate(540, 1485); const z = k * Math.min(1.12, 960 / (w + 135)); ctx.scale(z, z); ctx.translate(-540, -1485);   // z: long lines shrink to stay inside the screen
  circle(ctx, x + 56, 1485, 60); ctx.fillStyle = m.enemy ? '#5a1a1a' : '#f3ead6'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = c; ctx.stroke(); drawPiece(ctx, m.p, x + 56, 1527, 80, m.white !== false, { shadow: false });
  rrect(ctx, x + 135, 1403, w, 164, 34); ctx.fillStyle = m.enemy ? '#4a1f22' : '#1f3541'; ctx.fill(); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.font = '700 40px Poppins'; ctx.fillStyle = c; ctx.fillText(m.name, x + 170, 1457); ctx.font = '700 54px Poppins'; ctx.fillStyle = '#fff'; ctx.fillText(m.text, x + 170, 1527); ctx.restore();
}
