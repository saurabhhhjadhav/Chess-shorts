// Classic chess-diagram piece shapes by Colin M.L. Burnett (Wikimedia Commons, user Cburnett; GFDL / BSD / GPL / CC BY-SA 3.0),
// shaded here in ivory and charcoal. 45 x 45 units per square. f: filled + outlined paths, l: detail lines, d: solid dots.
const PIECE_PATHS = {
  // pawn: own shape (bell body, collar, round head)
  p: { f: ['M10.6 39.4C10.6 32.6 19 31.4 18.9 23.4H26.1C26 31.4 34.4 32.6 34.4 39.4Z', 'M14.3 23.7C14.3 21.2 15.8 19.7 18.6 19.7H26.4C29.2 19.7 30.7 21.2 30.7 23.7Z', 'M29.1 13.6a6.6 6.6 0 1 1-13.2 0 6.6 6.6 0 1 1 13.2 0z'], l: [] },
  r: { f: ['M9 39h27v-3H9v3z', 'M12 36v-4h21v4H12z', 'M11 14V9h4v2h5V9h5v2h5V9h4v5H11z', 'M34 14l-3 3H14l-3-3z', 'M31 17v12.5H14V17z', 'M31 29.5l1.5 2.5h-20l1.5-2.5z'], l: ['M11 14h23'] },
  b: { f: ['M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z', 'M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z', 'M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z'], l: ['M17.5 26h10M15 30h15', 'M22.5 15.5v5M20 18h5'] },
  n: { f: ['M22 10C32.5 11 38.5 18 38 39L15 39C15 30 25 32.5 23 18', 'M24 18C24.38 20.91 18.45 25.37 16 27C13 29 13.18 31.34 11 31C9.958 30.06 12.41 27.96 11 28C10 28 11.19 29.23 10 30C9 30 5.997 31 6 26C6 24 12 14 12 14C12 14 13.89 12.1 14 10.5C13.27 9.506 13.5 8.5 13.5 7.5C14.5 6.5 16.5 10 16.5 10L18.5 10C18.5 10 19.28 8.008 21 7C22 7 22 10 22 10'], l: [], eye: 1 },
  q: { f: ['M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14l2 12z', 'M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z', 'M8 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0z', 'M24.5 7.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0z', 'M41 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0z', 'M16 8.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0z', 'M33 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0z'], l: ['M9 24.6Q11.5 23 14 25Q16.8 22.6 19.5 24.5Q22.5 22.2 25.5 24.5Q28.2 22.6 31 25Q33.5 23 36 24.6', 'M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0'] },
  k: { f: ['M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5', 'M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z'], l: ['M22.5 11.63V6M20 8h5', 'M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0'] },
};
const PIECE_PX = 10, SPRITES = {};
// Black: every part (ball, collar, body, base) is modelled on its own: lit from the upper left, dark towards the
// right and the edges, with a stone texture and a thin light edge under each cut line.
function partBox(d) {
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), el = document.createElementNS(ns, 'path');
  svg.style.cssText = 'position:absolute;visibility:hidden'; el.setAttribute('d', d); svg.appendChild(el); document.body.appendChild(svg); const b = el.getBBox(); svg.remove(); return b;
}
function blackSprite(c, type, P, fills) {
  const R = rng(type.charCodeAt(0) + 5), INKB = '#08080a';
  c.lineCap = 'round'; c.lineJoin = 'round';
  P.f.forEach((d, i) => {
    const path = fills[i], b = partBox(d), x = b.x, y = b.y, w = b.width, h = b.height, m = Math.max(w, h);
    c.save(); c.clip(path); c.fillStyle = '#5c5f64'; c.fillRect(x, y, w, h);
    let g = c.createLinearGradient(x, y, x + w, y + h * .35);                    // light from the left, falling off to the right
    g.addColorStop(0, 'rgba(190,197,206,.30)'); g.addColorStop(.38, 'rgba(150,156,165,.16)'); g.addColorStop(.62, 'rgba(0,0,0,.12)'); g.addColorStop(1, 'rgba(0,0,0,.6)'); c.fillStyle = g; c.fillRect(x, y, w, h);
    g = c.createRadialGradient(x + w * .34, y + h * .32, 0, x + w * .36, y + h * .36, m * .42);   // the soft shine
    g.addColorStop(0, 'rgba(226,232,240,.46)'); g.addColorStop(.45, 'rgba(200,207,217,.14)'); g.addColorStop(1, 'rgba(200,207,217,0)'); c.fillStyle = g; c.fillRect(x, y, w, h);
    for (let k = 0; k < 10 + m * 1.6; k++) {                                       // stone: soft cloudy patches, then fine grain
      const px = x + R() * w, py = y + R() * h, r = .7 + R() * 2.2, v = R() < .55; g = c.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, v ? 'rgba(214,220,228,.13)' : 'rgba(0,0,0,.17)'); g.addColorStop(1, v ? 'rgba(214,220,228,0)' : 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(px - r, py - r, 2 * r, 2 * r);
    }
    for (let k = 0; k < w * h * 1.6; k++) { c.fillStyle = R() < .5 ? 'rgba(235,240,246,.13)' : 'rgba(0,0,0,.2)'; const r = .08 + R() * .16; c.fillRect(x + R() * w, y + R() * h, r, r); }
    c.filter = `blur(${PIECE_PX * .5}px)`; c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = type === 'q' ? 1.1 : 1.5; c.stroke(path); c.filter = 'none';   // rounded edges
    c.restore();
    c.strokeStyle = INKB; c.lineWidth = .95; c.stroke(path);
  });
  const all = new Path2D(); fills.forEach(p => all.addPath(p));
  P.l.forEach((d, i) => {
    const cross = (type === 'k' && i === 0) || (type === 'b' && i === 1), l = new Path2D(d);
    if (!cross) { c.save(); c.clip(all); c.translate(0, .75); c.strokeStyle = 'rgba(214,221,230,.34)'; c.lineWidth = .5; c.stroke(l); c.restore(); }
    c.strokeStyle = INKB; c.lineWidth = cross ? 1.35 : .9; c.stroke(l);
  });
  if (P.eye) {
    c.fillStyle = INKB; c.beginPath(); c.arc(9, 25.5, .65, 0, TAU); c.fill(); c.beginPath(); c.ellipse(14.6, 15.6, .8, 1.6, Math.PI / 6, 0, TAU); c.fill();
    c.fillStyle = 'rgba(240,244,250,.9)'; c.beginPath(); c.arc(14.3, 15.1, .32, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(214,221,230,.26)'; c.lineWidth = .5; c.stroke(new Path2D('M25.6 12.6C32 14.6 35.4 21 35.3 34.5'));   // the mane
  }
}
function pieceSprite(type, white) {
  const key = type + (white ? 'w' : 'b'); if (SPRITES[key]) return SPRITES[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 45 * PIECE_PX; const c = cv.getContext('2d'); c.scale(PIECE_PX, PIECE_PX);
  const P = PIECE_PATHS[type], fills = P.f.map(d => new Path2D(d));
  if (!white) { blackSprite(c, type, P, fills); return SPRITES[key] = cv; }
  c.fillStyle = white ? '#f6f3ec' : '#3f4043'; fills.forEach(p => c.fill(p));
  c.globalCompositeOperation = 'source-atop';                       // shade and grain only on the piece
  const g = c.createLinearGradient(9, 8, 36, 38); if (white) { g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(.55, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(120,108,96,.55)'); } else { g.addColorStop(0, 'rgba(150,154,160,.42)'); g.addColorStop(.5, 'rgba(70,71,74,0)'); g.addColorStop(1, 'rgba(0,0,0,.78)'); }
  c.fillStyle = g; c.fillRect(0, 0, 45, 45);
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
