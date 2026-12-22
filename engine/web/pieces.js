// Classic chess-diagram piece shapes by Colin M.L. Burnett (Wikimedia Commons, user Cburnett; GFDL / BSD / GPL / CC BY-SA 3.0),
// shaded here in ivory and charcoal. 45 x 45 units per square. f: filled + outlined paths, l: detail lines, d: solid dots.
const PIECE_PATHS = {
  // pawn: own shape (bell body, collar, round head)
  p: { f: ['M10.6 39.4C10.6 32.6 19 31.4 18.9 23.4H26.1C26 31.4 34.4 32.6 34.4 39.4Z', 'M14.3 23.7C14.3 21.2 15.8 19.7 18.6 19.7H26.4C29.2 19.7 30.7 21.2 30.7 23.7Z', 'M29.1 13.6a6.6 6.6 0 1 1-13.2 0 6.6 6.6 0 1 1 13.2 0z'], l: [] },
  r: { f: ['M9 39h27v-3H9v3z', 'M12 36v-4h21v4H12z', 'M11 14V9h4v2h5V9h5v2h5V9h4v5H11z', 'M34 14l-3 3H14l-3-3z', 'M31 17v12.5H14V17z', 'M31 29.5l1.5 2.5h-20l1.5-2.5z'], l: ['M11 14h23'] },
  b: { f: ['M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z', 'M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z', 'M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z'], l: ['M17.5 26h10M15 30h15', 'M22.5 15.5v5M20 18h5'] },
  n: { f: ['M22 10C32.5 11 38.5 18 38 39L15 39C15 30 25 32.5 23 18', 'M24 18C24.38 20.91 18.45 25.37 16 27C13 29 13.18 31.34 11 31C9.958 30.06 12.41 27.96 11 28C10 28 11.19 29.23 10 30C9 30 5.997 31 6 26C6 24 12 14 12 14C12 14 13.89 12.1 14 10.5C13.27 9.506 13.5 8.5 13.5 7.5C14.5 6.5 16.5 10 16.5 10L18.5 10C18.5 10 19.28 8.008 21 7C22 7 22 10 22 10'], l: [], eye: 1 },
  q: { f: ['M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14l2 12z', 'M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z', 'M8 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0z', 'M24.5 7.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0z', 'M41 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0z', 'M16 8.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0z', 'M33 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0z'], l: ['M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0'] },
  k: { f: ['M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5', 'M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z'], l: ['M22.5 11.63V6M20 8h5', 'M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0'] },
};
const PIECE_PX = 10, SPRITES = {};
function pieceSprite(type, white) {
  const key = type + (white ? 'w' : 'b'); if (SPRITES[key]) return SPRITES[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 45 * PIECE_PX; const c = cv.getContext('2d'); c.scale(PIECE_PX, PIECE_PX);
  const P = PIECE_PATHS[type], fills = P.f.map(d => new Path2D(d));
  c.fillStyle = white ? '#f6f3ec' : '#3f4043'; fills.forEach(p => c.fill(p));
  c.globalCompositeOperation = 'source-atop';                       // shade and grain only on the piece
  const g = c.createLinearGradient(9, 8, 36, 38); if (white) { g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(.55, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(120,108,96,.55)'); } else { g.addColorStop(0, 'rgba(150,154,160,.42)'); g.addColorStop(.5, 'rgba(70,71,74,0)'); g.addColorStop(1, 'rgba(0,0,0,.78)'); }
  c.fillStyle = g; c.fillRect(0, 0, 45, 45);
  if (!white) {                                                     // soft shine: a glow on the upper left and a light inner rim
    const h = c.createRadialGradient(17, 15, 1, 19, 19, 19); h.addColorStop(0, 'rgba(214,219,228,.5)'); h.addColorStop(.4, 'rgba(180,186,198,.15)'); h.addColorStop(1, 'rgba(190,198,212,0)'); c.fillStyle = h; c.fillRect(0, 0, 45, 45);
    const b = c.createRadialGradient(20, 33, 0, 20, 33, 11); b.addColorStop(0, 'rgba(205,211,222,.2)'); b.addColorStop(1, 'rgba(215,222,234,0)'); c.fillStyle = b; c.fillRect(0, 0, 45, 45);
    c.strokeStyle = 'rgba(215,221,232,.2)'; c.lineWidth = 2.5; c.lineJoin = 'round'; fills.forEach(p => c.stroke(p));
  }
  const R = rng(type.charCodeAt(0)); for (let i = 0; i < 2600; i++) { c.fillStyle = R() < .5 ? `rgba(255,255,255,${white ? .16 : .07})` : `rgba(0,0,0,${white ? .035 : .1})`; const r = .1 + R() * .22; c.fillRect(R() * 45, R() * 45, r, r); }
  c.globalCompositeOperation = 'source-over'; c.strokeStyle = '#0c0b0d'; c.lineWidth = 1.05; c.lineCap = 'round'; c.lineJoin = 'round';
  fills.forEach(p => c.stroke(p)); c.lineWidth = type === 'k' || type === 'b' ? 1.3 : 1.05; P.l.forEach(d => c.stroke(new Path2D(d)));
  if (P.eye) { c.fillStyle = '#0c0b0d'; c.beginPath(); c.arc(9, 25.5, .7, 0, TAU); c.fill(); c.beginPath(); c.ellipse(14.6, 15.6, .75, 1.6, Math.PI / 6, 0, TAU); c.fill(); }
  return SPRITES[key] = cv;
}
// base centre at (x,y); total height about 1.15 s
function drawPiece(ctx, type, x, y, s, white = true, o = {}) {
  const k = s * 1.15 / 33.5; ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0);
  if (o.shadow !== false) { ellipse(ctx, 0, 0, s * .45, s * .08); ctx.fillStyle = 'rgba(40,20,30,.28)'; ctx.fill(); }
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(pieceSprite(type, white), -22.5 * k, -39.5 * k, 45 * k, 45 * k); ctx.restore();
}
