// ---------- wide lesson screen: engine and moves | big board in the middle | lesson ----------
const KS = window.KS || 1, canvas = document.getElementById('c'); canvas.width = W * KS; canvas.height = H * KS; const out = canvas.getContext('2d');
const nz = w => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), N = LINES.length;
const SHOTS = EP.map((e, i) => ({ i, p: e.scene, t0: i ? LINES[i].start - .12 : 0, t1: i < N - 1 ? LINES[i + 1].start - .12 : END, ws: WORDS.filter(w => w.line === i) })); SHOTS.forEach(s => s.d = s.t1 - s.t0);
function at(s, spec, fb = .5) { if (spec === 0) return s.t0 - 9; if (typeof spec === 'number') return s.t0 + spec * s.d; if (spec) { const [w, n] = spec.split('#'), h = s.ws.filter(x => nz(x.w) === w)[(n || 1) - 1]; if (h) return h.s; (window.MISSING ??= new Set()).add(s.i + ':' + spec); } return s.t0 + fb * s.d; }
const BS = 1056, BX = 446, BY = 12, SQ = BS / 8, LX = 24, LW = 352, EX = 394, EW = 38, RX = 1526, RW = 376, SLIDE = .5, BGC = '#1c1a1f', C1 = '#d3cfd9', C2 = '#8b8694';
function fenPos(fen) { const p = {}; fen.split(' ')[0].split('/').forEach((row, r) => { let c = 0; for (const ch of row) { if (/\d/.test(ch)) c += +ch; else p['abcdefgh'[c++] + (8 - r)] = ch; } }); return p; }
// a film cut: a black title card for about a second while the voice goes on, then straight to the board
const CARD = s => { if (s.card !== undefined) return s.card; const q = SHOTS.slice(0, s.i).reverse().find(x => x.p.no); if (!s.p.no || (q && q.p.no === s.p.no)) return s.card = 0; const e = s.ws.filter(w => /[.,]$/.test(w.w))[1]; return s.card = clamp((e ? e.e : s.t0 + 1.3) - s.t0 + .1, 1, 1.3); };
const UNIT = EP[0].scene.unit || { ord: null, word: 'GALTI', side: 'Galti', total: 10, name: 'Chess sudhaar' };   // what the numbered parts are called in this video
const FLIP = !!UNIT.flip;   // the board from black's side
const TWO = UNIT.ord || ['', 'PEHLI', 'DOOSRI', 'TEESRI', 'CHAUTHI', 'PAANCHVI', 'CHHATHI', 'SAATVI', 'AATHVI', 'NAUVI', 'DASVI'];
function titleCard(c, S) {
  const q = S.t - S.t0, k = easeOut(clamp(q / .22)), n = String(S.p.no); c.fillStyle = '#0b0a0e'; c.fillRect(0, 0, W, H); c.save(); c.translate(W / 2, H / 2); const z = lerp(1, 1.035, clamp(q / 1.7)); c.scale(z, z); c.translate(-W / 2, -H / 2);
  c.globalAlpha = k; T(c, n, 470, 560 + (1 - k) * 26, 640, '#ffb52a'); c.fillStyle = '#35323c'; c.fillRect(840, 540 - 190 * k, 5, 380 * k); txt(c, TWO[S.p.no] + ' ' + UNIT.word, 910, 410, 50, '#9c98a8', 800);
  const r = wrap(c, S.p.title, 92, 900), k2 = easeOut(clamp((q - .08) / .25)); c.globalAlpha = k2; r.forEach((s, i) => txt(c, s, 910, 530 + i * 112 + (1 - k2) * 22, 92, '#f1eef5', 900)); c.restore();
}
const steps = s => { const m = s.p.moves || [], L = m.map(([u, a], k) => Math.max(s.t0 + .6, CARD(s) ? s.t0 + CARD(s) + .45 : 0, at(s, a, (k + 1) / (m.length + 1)) + .2)); for (let k = 1; k < L.length; k++) L[k] = Math.max(L[k], L[k - 1] + .75); for (let k = L.length - 1; k >= 0; k--) L[k] = Math.min(L[k], s.t1 - .2 - (L.length - 1 - k) * .6); return m.map(([u], k) => ({ u, land: L[k], t0: Math.max(s.t0 + .05 + CARD(s), L[k] - SLIDE) })); };
const rookOf = (p, u) => (p[u.slice(0, 2)] || '').toLowerCase() === 'k' && u[0] === 'e' && (u[2] === 'g' || u[2] === 'c') && u[1] === u[3] ? (u[2] === 'g' ? 'h' + u[1] + 'f' + u[1] : 'a' + u[1] + 'd' + u[1]) : null;   // castling: the rook moves too
const mv = (p, u) => { const q = { ...p }, k = rookOf(p, u); q[u.slice(2, 4)] = q[u.slice(0, 2)]; delete q[u.slice(0, 2)]; if (k) { q[k.slice(2)] = q[k.slice(0, 2)]; delete q[k.slice(0, 2)]; } return q; };
function wrap(c, s, z, max) { c.font = `700 ${z}px Poppins`; const r = ['']; s.split(' ').forEach(w => { const l = r[r.length - 1]; if (l && c.measureText(l + ' ' + w).width > max) r.push(w); else r[r.length - 1] = (l + ' ' + w).trim(); }); return r; }
const card = (c, x, y, w, h, f = '#24222b') => rect(c, x, y, w, h, f, 0, 18), small = (c, s, x, y, col = '#9c98a8', z = 26, al = 'left') => T(c, s, x, y, z, col, 0, al);


// calm sides: one background, no boxes, no flashing, two greys. The board is the only bright thing.
const txt = (c, s, x, y, z, col = C1, max = 352) => fitT(c, s, x, y, z, max, col, 0, 'left');
// a knight alone on the board: no engine numbers; "count": [value, from, until, label] counts up big instead
function leftDemo(c, S) {
  const q = S.p.count; c.fillStyle = '#26232b'; c.fillRect(EX, BY, EW, BS); txt(c, 'Ghode ki chaal', LX, 44, 25, C2); txt(c, '2 seedha, 1 side', LX, 92, 36); c.fillStyle = '#2e2b33'; c.fillRect(LX, 244, LW, 2); if (!q) return;
  const a = at(S, q[1]), b = at(S, q[2]), word = typeof q[1] === 'string', n = S.t < a ? 0 : word ? [q[1], ...(q[0] > 2 ? ['do'] : []), q[2]].filter(w => S.t >= at(S, w)).length : Math.min(q[0], 1 + Math.floor((S.t - a) / Math.max(.01, b - a) * q[0]));
  if (n > 0) { const k = easeOut(clamp((S.t - a) / .25)); c.save(); c.globalAlpha = k; T(c, String(n), LX + LW / 2, 520, 300, '#ffb52a'); T(c, q[3], LX + LW / 2, 720, 54, C1); c.restore(); }
}
function left(c, S, st) {
  if (S.p.demo) return leftDemo(c, S);
  const p = S.p, t = S.t, done = st.filter(s => t >= s.land).length, e = p.ev[Math.min(done, p.ev.length - 1)], pv = p.ev[Math.max(0, done - 1)], P = [...SHOTS].slice(0, S.i).reverse().find(q => q.p.ev && q.p.ev.length), k = ease(clamp((t - (done ? st[done - 1].land : S.t0)) / .7)), v0 = done ? pv.v : P ? P.p.ev.slice(-1)[0].v : .5, v = p.hide ? .5 : lerp(v0, e.v, k);
  c.fillStyle = '#3a3740'; c.fillRect(EX, BY, EW, BS); c.fillStyle = '#cfcbd4'; c.fillRect(EX, FLIP ? BY : BY + BS * (1 - v), EW, BS * v); if (!p.hide) { const neg = e.s[0] === '-' || e.s === '0-1', s = e.s.replace(/^[+-]/, ''); fitT(c, s, EX + EW / 2, neg !== FLIP ? BY + 20 : BY + BS - 18, 19, EW - 4, neg ? '#d3cfd9' : '#26232b'); }
  txt(c, ENGINE_NAME, LX, 44, 25, C2); txt(c, p.hide ? '?' : e.s, LX, 104, 66); if (p.hide) ['Engine ka jawaab', 'abhi chhupa hai'].forEach((z, i) => txt(c, z, LX, 166 + i * 36, 26, C2)); else wrap(c, e.pv.replace(/(\d+\.+) /g, '$1\u00a0'), 26, LW).slice(0, 2).forEach((r, i) => txt(c, r, LX, 166 + i * 36, 26, C2));
  c.fillStyle = '#2e2b33'; c.fillRect(LX, 244, LW, 2);
  const list = [...(p.h0 || []), ...(p.san || []).slice(0, done)], rows = []; list.forEach(([n, s, m]) => { const r = rows[rows.length - 1]; if (r && r.n === n && s === 'b') r.b = m; else rows.push(s === 'w' ? { n, w: m } : { n, w: '...', b: m }); }); const vis = rows.slice(-12);
  vis.forEach((r, i) => { const y = 288 + i * 54, L = i === vis.length - 1, hb = L && r.b; txt(c, r.n + '.', LX, y, 27, C2); if (L) { c.font = '700 31px Poppins'; rect(c, (hb ? LX + 220 : LX + 60) - 9, y - 23, c.measureText(hb || r.w).width + 18, 44, '#35323c', 0, 7); } txt(c, r.w, LX + 60, y, 31, L && !hb ? '#f1eef5' : C1, 140); if (r.b) txt(c, r.b, LX + 220, y, 31, L ? '#f1eef5' : C1, 150); });
}
function right(c, S) {
  const p = S.p, t = S.t; if (p.note) wrap(c, p.note, 24, RW).forEach((q, i) => txt(c, q, RX, 860 + i * 32, 24, C2, RW)); txt(c, p.no ? UNIT.side + ' ' + p.no + ' / ' + UNIT.total : UNIT.name, RX, 44, 25, C2); const r = wrap(c, p.title, 44, RW); r.forEach((q, i) => txt(c, q, RX, 100 + i * 54, 44, C1, RW)); let y = 100 + r.length * 54 + 4;
  if (p.sub) wrap(c, p.sub, 28, RW).forEach((q, i) => { txt(c, q, RX, y + 10 + i * 38, 28, C2, RW); });
  c.fillStyle = '#2e2b33'; if (!p.sub) c.fillRect(RX, 244 + Math.max(0, r.length - 2) * 54, RW, 2); y = 292 + Math.max(0, r.length - 2) * 54;
  if (p.timer) { const q = t - at(S, p.timer[0], .6) - 1.1, n = p.timer[1], X = RX + 90, Y = 560; if (q > -.4) { circle(c, X, Y, 78); c.lineWidth = 12; c.strokeStyle = '#35323c'; c.stroke(); c.beginPath(); c.arc(X, Y, 78, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(1 - q / n)); c.strokeStyle = C1; c.stroke(); T(c, String(clamp(Math.ceil(n - q), 0, n)), X, Y + 5, 76, C1); } }
  (p.pts || []).forEach(([s, w], i) => { const k = clamp((t - at(S, w, .5)) / .5), q = wrap(c, s, 30, RW - 50); if (k > 0) { c.save(); c.globalAlpha = k; txt(c, (i + 1) + '.', RX, y, 29, C2); q.forEach((z, n) => txt(c, z, RX + 50, y + n * 38, 30, C1, RW - 50)); c.restore(); } y += 58 + (q.length - 1) * 38; });
}
const J0 = {}; SHOTS.forEach((s, i) => { const a = s.p.joke; if (a && !(a in J0)) J0[a] = s.t0; });
const ENV = t => { const f = t * 30, i = Math.floor(f); return lerp(VOICE_ENV[i] || 0, VOICE_ENV[i + 1] || 0, f - i); };
function jokeScene(c, S) { const s = S.p, who = EP[S.i].who, L = LINES[S.i], on = S.t >= L.start && S.t <= L.end ? ENV(S.t) : 0, g = s.joke === 'gate' ? at(S, 'ghoda', .7) - J0.gate : 0; STAGE2.draw(c, s.joke, S.t - J0[s.joke], { step: s.step, lt: S.t - S.t0, d: S.d, jumpAt: g, talkG: who === 'G' ? on : 0, talkH: who === 'H' ? on : 0 }); }
function scene(c, S) {
  if (S.p.joke) return jokeScene(c, S);
  const p = S.p, t = S.t, st = steps(S); let pos = fenPos(p.fen), m = null, last = ((p.from_start || p.pre || []).slice(-1)[0]) || null; for (const s of st) { if (t >= s.land) { pos = mv(pos, s.u); last = s.u; } else { if (t > s.t0) m = s; break; } }
  c.fillStyle = BGC; c.fillRect(0, 0, W, H); left(c, S, st); right(c, S);
  const shown = { ...pos }; let pc = null, q = 0; if (m) { q = clamp((t - m.t0) / (m.land - m.t0)); pc = shown[m.u.slice(0, 2)]; delete shown[m.u.slice(0, 2)]; if (q > .8) delete shown[m.u.slice(2, 4)]; }
  const rk = m && rookOf(pos, m.u), rp = rk && shown[rk.slice(0, 2)]; if (rk) delete shown[rk.slice(0, 2)];
  const hl = []; if (m) hl.push([m.u.slice(0, 2), HL_MOVE]); else if (last) hl.push([last.slice(0, 2), HL_MOVE], [last.slice(2, 4), HL_MOVE]); (p.hl || []).forEach(([s, cc, a, b]) => { if (t >= at(S, a, .3) && (b == null || t < at(S, b, 1))) hl.push([s, cc]); });
  const A = drawBoard(c, BX, BY, BS, shown, { hl, checkPos: pos, flip: FLIP });
  (p.arrows || []).forEach(([a, b, w, u, cc]) => { const t1 = at(S, w, .4); if (t >= t1 && (u == null || t < at(S, u, 1))) moveArrow(c, A(a), A(b), cc, 30, easeOut(clamp((t - t1) / .3))); });
  if (p.glow) { const [x, y] = A(p.glow), r = SQ * (.5 + .03 * Math.sin(t * 4)); circle(c, x, y, r); c.lineWidth = 9; c.strokeStyle = '#ffce3a'; c.stroke(); }
  if (rk) { const e = ease(q), a = A(rk.slice(0, 2)), b = A(rk.slice(2)); drawPiece(c, 'r', lerp(a[0], b[0], e), lerp(a[1], b[1], e) + SQ * PIECE_DY, SQ * PIECE_S, rp === 'R', { shadow: false }); }
  if (pc) { const e = ease(q), a = A(m.u.slice(0, 2)), b = A(m.u.slice(2, 4)), hop = pc.toLowerCase() === 'n' ? Math.sin(e * Math.PI) * SQ * .35 : 0; drawPiece(c, pc.toLowerCase(), lerp(a[0], b[0], e), lerp(a[1], b[1], e) + SQ * PIECE_DY - hop, SQ * PIECE_S, pc === pc.toUpperCase(), { shadow: false }); }
  if (p.badge) { const [sq, s, w] = p.badge, t1 = at(S, w, .8), k = easeOut(clamp((t - t1) / .25)); if (k > 0) { const [x, y] = A(sq), X = x + SQ * .36, Y = y - SQ * .36; c.save(); c.translate(X, Y); c.scale(k, k); circle(c, 0, 0, 31); fillStroke(c, s === '!' ? '#4f9d5d' : '#cf3b30', 5, '#fff'); T(c, s, 0, 3, 36, '#fff'); c.restore(); } }
  if (p.stamp) { const k = clamp((t - at(S, p.stamp, .6)) / .18); if (k > 0) { c.save(); c.translate(BX + BS / 2, BY + BS * (p.sy || .47)); const z = lerp(1.3, 1, easeOut(k)); c.scale(z, z); c.globalAlpha = k; rect(c, -380, -80, 760, 160, '#c4231c', 10, 20); T(c, 'CHECKMATE', 0, 6, 112, '#fff'); c.restore(); } }
}
function cues(s) { if (s.p.joke) { const a = s.p.joke, r = []; if (a === 'gate' && s.p.step === 0) { const g = at(s, 'ghoda', .7); r.push(['boing', g, .5], ['thud', g + .93, .6]); } if (a === 'samosa' && s.p.step === 0) r.push(['ding', s.t0 + .3, .25]); if (a === 'samosa' && s.p.step === 3) for (let i = 0; i < 6; i++) r.push(['crunch', s.t0 + s.d * .42 + .2 + i * .07, .22]); return r; }
  let pos = fenPos(s.p.fen); const r = steps(s).map(x => { const cap = !!pos[x.u.slice(2, 4)]; pos = mv(pos, x.u); return [cap ? 'capture' : 'move', x.land - .02, .9]; }); if (CARD(s)) r.push(['thud', s.t0 + .02, .5]); if (s.p.stamp) r.push(['boom', at(s, s.p.stamp, .6), .28]); if (s.p.timer) for (let i = 0; i < s.p.timer[1]; i++) r.push(['click', at(s, s.p.timer[0], .6) + .5 + i, .5]); const P = s.i ? SHOTS[s.i - 1].p : {};  const sd = { gate: ['boing', .5], chai: ['pour', .25], train: ['train', .25], road: ['horn', .2], fork: ['ding', .3] }[s.p.pic]; if (sd) r.push([sd[0], s.t0 + .3, sd[1]]); (Array.isArray(s.p.lst) ? s.p.lst : []).forEach(([w], i) => r.push(['pop', at(s, w, i / 4), .35])); return r; }

// captions: short phrases in the lower right
const CH = []; { let i = 0; while (i < WORDS.length) { let j = i; while (j + 1 < WORDS.length && WORDS[j + 1].line === WORDS[i].line && !/[.,?!]$/.test(WORDS[j].w)) j++; const ph = WORDS.slice(i, j + 1), len = ph.reduce((a, w) => a + w.w.length + 1, 0), n = Math.max(1, Math.ceil(len / 38)), aim = len / n; let cur = [], acc = 0, k = 1; const push = () => { CH.push({ text: cur.map(w => w.w).join(' '), s: cur[0].s, e: cur[cur.length - 1].e }); cur = []; }; ph.forEach((w, q) => { cur.push(w); acc += w.w.length + 1; if (q < ph.length - 1 && k < n && acc >= aim * k - 2) { push(); k++; } }); push(); i = j + 1; } CH.forEach((c, i) => { const n = CH[i + 1]; c.e = n && n.s - c.e < .6 ? n.s : c.e + .4; }); }
function caption(c, t) { const k = CH.find(k => t >= k.s && t < k.e); if (!k) return; const sh = SHOTS.find(s => t < s.t1) || SHOTS[N - 1]; if (sh.p.joke) { c.save(); c.globalAlpha = clamp((t - k.s) / .12); const s = k.text.replace(/[.,]+$/, ''); c.font = '700 54px Poppins'; const w = c.measureText(s).width; rect(c, W / 2 - w / 2 - 30, 966, w + 60, 84, 'rgba(20,16,26,.78)', 0, 22); T(c, s, W / 2, 1011, 54, '#fff'); c.restore(); return; } c.save(); c.globalAlpha = clamp((t - k.s) / .15); const r = wrap(c, k.text.replace(/[.,]+$/, ''), 42, RW); r.forEach((q, i) => fitT(c, q, RX, 1036 - (r.length - 1 - i) * 56, 42, RW, '#f1eef5', 0, 'left')); c.restore(); }

const old = document.createElement('canvas'); old.width = canvas.width; old.height = canvas.height; const og = old.getContext('2d'); let oldI = -1;
const setup = c => { c.setTransform(KS, 0, 0, KS, 0, 0); c.globalAlpha = 1; };
function renderFrame(f) { const t = Math.min(f / 30, END - .001); let i = SHOTS.findIndex(s => t < s.t1); if (i < 0) i = N - 1; const s = SHOTS[i], c = out; setup(c); if (t - s.t0 < CARD(s)) return titleCard(c, { ...s, t }); scene(c, { ...s, t });
  const D = .25; if (i && !CARD(s) && !(SHOTS[i - 1].p.fen === s.p.fen && !s.p.joke) && !(s.p.joke && SHOTS[i - 1].p.joke) && t - s.t0 < D) { if (oldI !== i) { setup(og); scene(og, { ...SHOTS[i - 1], t: s.t0 - .001 }); oldI = i; } c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1 - ease((t - s.t0) / D); c.drawImage(old, 0, 0); c.restore(); }
  caption(c, t); if (t > END - .6) { c.fillStyle = `rgba(0,0,0,${clamp((t - END + .6) / .5)})`; c.fillRect(0, 0, W, H); } }
SHOTS.forEach((s, i) => { const q = SHOTS.slice(0, i).reverse().find(x => x.p.no); s.p.type = s.p.no && (!q || q.p.no !== s.p.no) ? 'card' : 'board'; });
const CUES = SHOTS.flatMap(cues);
Object.assign(window, { renderFrame, TOTAL_FRAMES: Math.round(END * 30), CUES, SHOTS, grab: (q = .93) => canvas.toDataURL('image/jpeg', q) });
