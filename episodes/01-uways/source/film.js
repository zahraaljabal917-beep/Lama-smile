// حكايات هدهود · الحلقة ١: أويس القرني — Paper-cut Lightbox, drawn in Canvas 2D.
// Every frame is a pure function of t. World units are pixels of a 1920×1080 frame, origin at the centre, y down.
import { clamp, lerp, seg, ss, eio, eo, ei, back, hash, vnoise, track, env, mulberry } from '/core/lib.js';

const W = innerWidth, H = innerHeight, Q = 4, TAU = Math.PI * 2;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const MAIN = cv.getContext('2d');
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const L = mk(W, H), Lx = L.getContext('2d');
const R = mk(W, H), Rx = R.getContext('2d');
const S = mk(W / Q, H / Q), Sx = S.getContext('2d');
const S2 = mk(W / Q, H / Q), S2x = S2.getContext('2d');
const G = mk(W / Q, H / Q), Gx = G.getContext('2d');
const G2 = mk(W / Q, H / Q), G2x = G2.getContext('2d');
const BUF = mk(W, H), BUFx = BUF.getContext('2d');
let OUT = MAIN;

// ───────── palette (high saturation, blue + gold) ─────────
const GOLD = '#ffc21f', GOLD2 = '#ffe27a', CREAM = '#fff0c8', INK = '#24120a';
const NIGHT = { sky0: '#06124a', sky1: '#1f5ae0', far: '#3d86ff', mid: '#1d4cc0', near: '#0d2672', front: '#040b2c' };
const MAD = { sky0: '#04103c', sky1: '#1652c8', far: '#2f74e6', mid: '#163f9c', near: '#0a215e', front: '#030a26' };
const DUSK = { sky0: '#1d48c8', sky1: '#ffc43a', far: '#ffcc4d', mid: '#f08c12', near: '#7a3006', front: '#160903' };
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const rgba = (h, a) => { const [r, g, b] = rgb(h); return `rgba(${r},${g},${b},${a})`; };
const mix = (h1, h2, u) => { const a = rgb(h1), b = rgb(h2); return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], u))).join(',')})`; };

// ───────── textures: fibre grain and pulp mottle (seeded) ─────────
function noiseTex(n, seed, cell, amp) {
  // seeded 2D value noise (cell > 0) or white grain (cell = 0); tiles seamlessly
  const c = mk(n, n), x = c.getContext('2d'), im = x.createImageData(n, n);
  const r = (i, j) => { let h = (i * 374761393 + j * 668265263 + seed * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const g = cell ? n / cell : 0, rnd = mulberry(seed * 7919 + 13);
  const vn = (u, v) => { const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, su = fu * fu * (3 - 2 * fu), sv = fv * fv * (3 - 2 * fv);
    const w = k => ((k % g) + g) % g; const a = r(w(i), w(j)), b = r(w(i + 1), w(j)), cc = r(w(i), w(j + 1)), d = r(w(i + 1), w(j + 1));
    return lerp(lerp(a, b, su), lerp(cc, d, su), sv); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = cell ? .6 * vn(i / cell, j / cell) + .4 * vn(i / cell * 2.3, j / cell * 2.3 + 11) : rnd();
    const k = (i + j * n) * 4, q = Math.round(255 * v);
    im.data[k] = im.data[k + 1] = im.data[k + 2] = q; im.data[k + 3] = Math.round(255 * amp);
  }
  x.putImageData(im, 0, 0); return c;
}
const grainPat = MAIN.createPattern(noiseTex(256, 3, 0, 1), 'repeat');
const pulpPat = MAIN.createPattern(noiseTex(256, 9, 32, 1), 'repeat');

// ───────── camera: one world → screen function per layer depth ─────────
let cam = { x: 0, y: 0, zoom: 1, rot: 0 }, T = 0;
function M(z) {
  const k = 1 - .82 * z, sc = Math.pow(cam.zoom, 1 - .42 * z), r = cam.rot * (1 - .5 * z);
  const a = sc * Math.cos(r), b = sc * Math.sin(r), c = -b, d = a, cx = cam.x * k, cy = cam.y * k;
  return [a, b, c, d, W / 2 - a * cx - c * cy, H / 2 - b * cx - d * cy];
}
const toScreen = (z, x, y) => { const m = M(z); return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; };
let curM = [1, 0, 0, 1, 0, 0];

// ───────── light behind the paper ─────────
let LIGHT = { x: W / 2, y: H * .3, r: 900, amt: 1, col: '#ffcc40' };

// ───────── one paper layer ─────────
function layer(o) {
  const z = o.z ?? 0;
  Lx.setTransform(1, 0, 0, 1, 0, 0); Lx.globalCompositeOperation = 'source-over'; Lx.globalAlpha = 1; Lx.clearRect(0, 0, W, H);
  curM = o.screen ? [1, 0, 0, 1, 0, 0] : M(z);
  Lx.setTransform(...curM); Lx.fillStyle = o.col || '#000'; Lx.strokeStyle = o.col || '#000'; Lx.lineCap = 'round'; Lx.lineJoin = 'round';
  o.paint(Lx);
  Lx.setTransform(1, 0, 0, 1, 0, 0);
  const tr = (o.trans ?? 0) * LIGHT.amt;
  Lx.globalCompositeOperation = 'source-atop';
  if (tr > 0) {
    const g = Lx.createRadialGradient(LIGHT.x, LIGHT.y, 0, LIGHT.x, LIGHT.y, LIGHT.r);
    g.addColorStop(0, rgba(LIGHT.col, .85 * tr)); g.addColorStop(.45, rgba(LIGHT.col, .32 * tr)); g.addColorStop(1, rgba(LIGHT.col, 0));
    Lx.fillStyle = g; Lx.fillRect(0, 0, W, H);
    Lx.globalAlpha = .09 * tr; Lx.globalCompositeOperation = 'overlay'; Lx.fillStyle = pulpPat; Lx.fillRect(0, 0, W, H);
    Lx.globalCompositeOperation = 'source-atop';
  }
  Lx.globalAlpha = .045; Lx.fillStyle = grainPat; Lx.fillRect(0, 0, W, H); Lx.globalAlpha = 1;
  Lx.globalCompositeOperation = 'source-over';
  // soft cast shadow on the layers already drawn behind
  const sh = o.shadow ?? .55;
  if (sh > 0) {
    Sx.globalCompositeOperation = 'source-over'; Sx.clearRect(0, 0, W / Q, H / Q); Sx.drawImage(L, 0, 0, W / Q, H / Q);
    Sx.globalCompositeOperation = 'source-in'; Sx.fillStyle = '#000418'; Sx.fillRect(0, 0, W / Q, H / Q); Sx.globalCompositeOperation = 'source-over';
    S2x.clearRect(0, 0, W / Q, H / Q); S2x.filter = `blur(${o.sb ?? 3}px)`; S2x.drawImage(S, 0, 0); S2x.filter = 'none';
    const sd = (o.sd ?? 1) * Math.pow(cam.zoom, .5);
    OUT.globalAlpha = sh; OUT.drawImage(S2, 6 * sd, 16 * sd, W, H); OUT.globalAlpha = 1;
  }
  if (o.blur) OUT.filter = `blur(${o.blur}px)`;
  OUT.globalAlpha = o.alpha ?? 1; OUT.drawImage(L, 0, 0); OUT.globalAlpha = 1;
  OUT.filter = 'none';
  if (o.rim !== false && !o.blur) {
    // warm rim on every top edge, dark band on every bottom edge
    Rx.globalCompositeOperation = 'source-over'; Rx.clearRect(0, 0, W, H); Rx.drawImage(L, 0, 0);
    Rx.globalCompositeOperation = 'destination-out'; Rx.drawImage(L, 0, 3);
    Rx.globalCompositeOperation = 'source-in'; Rx.fillStyle = rgba('#ffd36b', .55 * (o.rimA ?? 1) * (.4 + .6 * LIGHT.amt)); Rx.fillRect(0, 0, W, H);
    OUT.drawImage(R, 0, 0);
    Rx.globalCompositeOperation = 'source-over'; Rx.clearRect(0, 0, W, H); Rx.drawImage(L, 0, 0);
    Rx.globalCompositeOperation = 'destination-out'; Rx.drawImage(L, 0, -5);
    Rx.globalCompositeOperation = 'source-in'; Rx.fillStyle = 'rgba(0,0,10,.38)'; Rx.fillRect(0, 0, W, H);
    OUT.drawImage(R, 0, 0); Rx.globalCompositeOperation = 'source-over';
  }
  if (o.flush) bloom(o.flushA ?? 1);
}
// glow: draw the same shape into the bloom buffer, in the current layer's transform
function glow(fn, a = 1, col = GOLD) {
  const m = curM; Gx.setTransform(m[0] / Q, m[1] / Q, m[2] / Q, m[3] / Q, m[4] / Q, m[5] / Q);
  Gx.globalAlpha = a; Gx.fillStyle = col; Gx.strokeStyle = col; Gx.lineCap = 'round'; fn(Gx); Gx.globalAlpha = 1; Gx.setTransform(1, 0, 0, 1, 0, 0);
}
function cut(ctx, fn) { ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; fn(ctx); ctx.restore(); }
function bloom(a = 1) {
  G2x.clearRect(0, 0, W / Q, H / Q); G2x.filter = 'blur(7px)'; G2x.drawImage(G, 0, 0); G2x.filter = 'none';
  OUT.globalCompositeOperation = 'lighter';
  OUT.globalAlpha = .95 * a; OUT.drawImage(G2, 0, 0, W, H);
  OUT.globalAlpha = .35 * a; OUT.drawImage(G, 0, 0, W, H);
  OUT.globalAlpha = 1; OUT.globalCompositeOperation = 'source-over';
  Gx.clearRect(0, 0, W / Q, H / Q);
}

// ───────── shape vocabulary ─────────
const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const ell = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
const poly = (c, pts) => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); c.fill(); };
function sky(c, top, bot, y0 = -700, y1 = 500) {
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, top); g.addColorStop(1, bot);
  c.fillStyle = g; c.fillRect(-6000, -3000, 12000, 6000);
}
function stars(c, n, seed, x0, x1, y0, y1, t) {
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, hash(i * 3.1 + seed)), y = lerp(y0, y1, hash(i * 7.7 + seed) ** 1.4), r = 1.6 + 2.6 * hash(i * 1.9 + seed);
    const tw = .55 + .45 * Math.sin(t * (1.3 + hash(i) * 2) + i);
    c.globalAlpha = tw; c.fillStyle = '#fff3c4'; circ(c, x, y, r);
    if (r > 3.2) { c.fillRect(x - r * 2.4, y - .7, r * 4.8, 1.4); c.fillRect(x - .7, y - r * 2.4, 1.4, r * 4.8); }
    c.globalAlpha = 1; glow(g => circ(g, x, y, r * 2.2), .5 * tw, '#fff0b0');
  }
}
function moon(c, x, y, r, a = 1) {
  c.fillStyle = '#fff2b8'; circ(c, x, y, r);
  c.fillStyle = 'rgba(230,190,90,.35)'; circ(c, x - r * .3, y - r * .2, r * .22); circ(c, x + r * .25, y + r * .3, r * .15); circ(c, x + r * .35, y - r * .35, r * .1);
  glow(g => circ(g, x, y, r * 1.25), .9 * a, '#ffe9a0');
  glow(g => circ(g, x, y, r * 2.4), .35 * a, '#ffcf55');
}
function cloud(c, x, y, s) {
  c.beginPath();
  const bumps = [[-1.6, .1, .55], [-1, -.25, .75], [-.2, -.45, .95], [.7, -.3, .8], [1.45, 0, .6]];
  for (const [bx, by, br] of bumps) { c.moveTo(x + (bx + br) * 100 * s, y + by * 100 * s); c.arc(x + bx * 100 * s, y + by * 100 * s, br * 100 * s, 0, TAU); }
  c.fill(); c.fillRect(x - 210 * s, y, 420 * s, 50 * s);
}
// terraced mountains: a stepped ridge between x0 and x1
function terraces(c, x0, x1, base, amp, seed, step = 70, lift = 22) {
  c.beginPath(); c.moveTo(x0, 3000); let px = x0;
  const prof = x => base - amp * (.55 * vnoise(x * .0021 + seed) + .3 * vnoise(x * .0057 + seed * 3) + .15 * vnoise(x * .013 + seed * 5));
  let py = Math.round(prof(x0) / lift) * lift; c.lineTo(x0, py);
  for (let x = x0 + step; x <= x1 + step; x += step * (.7 + .6 * hash(x * .37 + seed))) {
    const y = Math.round(prof(x) / lift) * lift; c.lineTo(x, py); c.lineTo(x + 8, y); py = y; px = x;
  }
  c.lineTo(px, 3000); c.closePath(); c.fill();
}
function ridge(c, x0, x1, base, amp, seed, fq = .002) {
  c.beginPath(); c.moveTo(x0, 3000);
  for (let x = x0; x <= x1; x += 24) c.lineTo(x, base - amp * (.65 * vnoise(x * fq + seed) + .35 * vnoise(x * fq * 3.1 + seed * 2)));
  c.lineTo(x1, 3000); c.closePath(); c.fill();
}
// Yemeni tower house with white trims and qamariya windows; lit(i) → 0..1
function tower(c, x, yb, w, h, seed, lit = () => 0, trim = true) {
  const col = c.fillStyle;
  c.fillRect(x - w / 2, yb - h, w, h + 400);
  const nb = Math.max(3, Math.round(w / 26));
  for (let i = 0; i < nb; i++) { const bx = x - w / 2 + (i + .5) * w / nb; poly(c, [[bx - w / nb * .32, yb - h], [bx, yb - h - 16], [bx + w / nb * .32, yb - h]]); }
  const rows = Math.max(2, Math.floor(h / 78)), cols = Math.max(1, Math.round(w / 64));
  let k = 0;
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++, k++) {
    const ww = w / cols * .42, wh = 30, wx = x - w / 2 + (q + .5) * w / cols, wy = yb - h + 46 + r * (h - 60) / rows;
    const on = lit(k);
    if (trim) { c.fillStyle = 'rgba(225,235,255,.30)'; c.fillRect(wx - ww / 2 - 5, wy - 5, ww + 10, wh + 10); c.beginPath(); c.arc(wx, wy - 4, ww / 2 + 5, Math.PI, 0); c.fill(); }
    c.fillStyle = on > .01 ? mix('#081030', GOLD, on) : '#050a22';
    c.fillRect(wx - ww / 2, wy, ww, wh); c.beginPath(); c.arc(wx, wy - 1, ww / 2, Math.PI, 0); c.fill();
    if (on > .01) {
      c.fillStyle = mix('#081030', '#fff1a8', on); c.beginPath(); c.arc(wx, wy - 1, ww / 2 - 3, Math.PI, 0); c.fill();
      glow(g => { g.fillRect(wx - ww / 2, wy - ww / 2, ww, wh + ww / 2); }, on);
    }
    c.fillStyle = col;
  }
  if (trim) { c.fillStyle = 'rgba(225,235,255,.22)'; for (let r = 1; r < 4; r++) c.fillRect(x - w / 2, yb - h + r * h / 4, w, 4); c.fillStyle = col; }
}
function palm(c, x, yb, h, lean, t, seed = 0) {
  const sway = .04 * Math.sin(t * 1.1 + seed * 3) + .02 * Math.sin(t * 2.7 + seed);
  const tx = x + lean * h + sway * h * .4, ty = yb - h;
  c.beginPath(); c.moveTo(x - 13, yb + 300); c.quadraticCurveTo(x - 10 + lean * h * .3, yb - h * .5, tx - 6, ty); c.lineTo(tx + 6, ty);
  c.quadraticCurveTo(x + 10 + lean * h * .3, yb - h * .5, x + 13, yb + 300); c.closePath(); c.fill();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i - 4.5) * .36 + sway * 3, len = h * (.36 + .12 * hash(i + seed)), droop = .55 + .3 * Math.abs(i - 4.5) / 4.5;
    const ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * .55 + len * droop * .5;
    const mx = tx + Math.cos(a) * len * .5, my = ty + Math.sin(a) * len * .5 - len * .12;
    c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(mx - 10 * Math.sin(a), my - 10, ex, ey); c.quadraticCurveTo(mx + 12 * Math.sin(a), my + 14, tx, ty + 6); c.fill();
  }
}
function flatHouse(c, x, yb, w, h, lit = 0, door = true) {
  const col = c.fillStyle;
  c.fillRect(x - w / 2, yb - h, w, h + 400);
  c.fillRect(x - w / 2 - 6, yb - h - 10, w + 12, 12);
  for (let i = 0; i < 3; i++) c.fillRect(x - w / 2 + 8 + i * (w - 24) / 2, yb - h - 22, 8, 14);
  if (lit > 0) {
    c.fillStyle = mix('#061030', GOLD, lit);
    const wx = x + w * .18; c.fillRect(wx - 14, yb - h * .72, 28, 30);
    glow(g => g.fillRect(wx - 14, yb - h * .72, 28, 30), lit);
    if (door) { c.beginPath(); c.moveTo(x - w * .2 - 20, yb); c.lineTo(x - w * .2 - 20, yb - 52); c.arc(x - w * .2, yb - 52, 20, Math.PI, 0); c.lineTo(x - w * .2 + 20, yb); c.fill(); glow(g => g.fillRect(x - w * .2 - 20, yb - 70, 40, 70), lit * .8); }
    c.fillStyle = col;
  }
}
// silhouette people: no faces, ever. p = {x, y (feet), h, dir, walk, arms:[[shoulder, elbow] back, front], kind, bow, glowA}
function person(c, p) {
  const u = p.h / 10, d = p.dir || 1, ph = p.walk ?? 0, moving = p.walk != null;
  const bob = moving ? Math.abs(Math.sin(ph * Math.PI)) * u * .25 : 0;
  c.save(); c.translate(p.x, p.y - bob); c.scale(d, 1);
  const sway = moving ? Math.sin(ph * Math.PI) * u * .25 : 0;
  // feet stepping under the hem
  if (moving) { const s = Math.sin(ph * Math.PI); ell(c, s * u * .9 + .3 * u, -u * .12, u * .55, u * .2); ell(c, -s * u * .9 + .3 * u, -u * .12, u * .55, u * .2); }
  else { ell(c, .5 * u, -u * .12, u * .55, u * .2); ell(c, -.4 * u, -u * .12, u * .5, u * .2); }
  const sh = -8.1 * u, bowA = (p.bow || 0);
  c.save(); c.rotate(bowA * .5);
  // robe
  c.beginPath(); c.moveTo(-1.05 * u, sh); c.lineTo(1.0 * u, sh); c.lineTo(1.55 * u + sway, -.25 * u); c.lineTo(-1.6 * u + sway, -.25 * u); c.closePath(); c.fill();
  ell(c, 0, sh + .2 * u, 1.1 * u, .55 * u);
  // arms (back first)
  c.lineWidth = .62 * u; c.lineCap = 'round';
  const arms = p.arms || [[.15, .3], [-.1, .25]];
  for (const [i, [a1, a2]] of arms.entries()) {
    const sx = (i ? .45 : -.35) * u, sy = sh + .45 * u, l1 = 1.9 * u, l2 = 1.75 * u;
    const ex = sx + Math.sin(a1) * l1, ey = sy + Math.cos(a1) * l1, hx = ex + Math.sin(a1 + a2) * l2, hy = ey + Math.cos(a1 + a2) * l2;
    c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.lineTo(hx, hy); c.stroke(); circ(c, hx, hy, .34 * u);
    if (i === 1 && p.hold) p.hold(c, hx, hy, u);
  }
  // head with head-cloth falling behind; a woman's veil covers head and shoulders
  c.save(); c.translate(0, sh); c.rotate(bowA);
  circ(c, .15 * u, -1.05 * u, .82 * u);
  if (p.kind === 'woman') { poly(c, [[.95 * u, -1.6 * u], [1.15 * u, -.2 * u], [1.2 * u, 1.4 * u], [-1.4 * u, 1.6 * u], [-1.25 * u, -.6 * u], [-.4 * u, -1.95 * u], [.5 * u, -1.95 * u]]); }
  else { poly(c, [[.75 * u, -1.75 * u], [-.6 * u, -1.85 * u], [-1.25 * u, -.9 * u], [-1.35 * u, .55 * u], [-.6 * u, .45 * u], [-.1 * u, -.6 * u], [.95 * u, -1.25 * u]]); c.fillRect(-.75 * u, -1.95 * u, 1.65 * u, .3 * u); }
  c.restore(); c.restore();
  if (p.staff) { c.lineWidth = .22 * u; c.beginPath(); c.moveTo(2.6 * u, -11 * u); c.lineTo(2.2 * u, 0); c.stroke(); }
  c.restore();
}
// the mother, seated on a cushion, veiled; cupArm 0..1 lifts the cup
function seated(c, x, y, h, dir, cupArm, t) {
  // a veiled mother kneeling on a cushion; her cloak falls from the head to the floor
  const u = h / 10, br = .012 * Math.sin(t * 1.7); c.save(); c.translate(x, y); c.scale(dir, 1);
  ell(c, .2 * u, -.35 * u, 3.6 * u, .7 * u);                                    // cushion
  c.save(); c.rotate(br);
  c.beginPath(); c.moveTo(-3.1 * u, -.5 * u); c.quadraticCurveTo(-3.0 * u, -3.2 * u, -1.6 * u, -5.4 * u);
  c.quadraticCurveTo(-1.2 * u, -8.6 * u, .4 * u, -8.9 * u); c.quadraticCurveTo(1.9 * u, -8.8 * u, 1.9 * u, -7.2 * u);
  c.quadraticCurveTo(1.7 * u, -6.0 * u, 1.3 * u, -5.4 * u); c.quadraticCurveTo(2.6 * u, -3.4 * u, 3.0 * u, -.5 * u); c.closePath(); c.fill();
  c.lineWidth = .62 * u; c.lineCap = 'round';
  const a = lerp(.55, 1.35, cupArm), sx = 1.0 * u, sy = -5.2 * u, ex = sx + Math.sin(a) * 1.9 * u, ey = sy + Math.cos(a) * 1.9 * u, hx = ex + Math.sin(a + .8) * 1.7 * u, hy = ey + Math.cos(a + .8) * 1.7 * u;
  c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.lineTo(hx, hy); c.stroke();
  poly(c, [[hx - .55 * u, hy - .7 * u], [hx + .6 * u, hy - .7 * u], [hx + .42 * u, hy + .3 * u], [hx - .38 * u, hy + .3 * u]]);   // cup
  c.restore(); c.restore();
}
function camel(c, x, y, s, ph, rider = true) {
  c.save(); c.translate(x, y); c.scale(-s, s);   // faces left
  const bob = Math.sin(ph * TAU * 2) * 3;
  c.lineWidth = 9; c.lineCap = 'round';
  const legs = [[-38, 0], [-22, .5], [40, .25], [56, .75]];
  for (const [lx, o] of legs) {
    const a = Math.sin((ph + o) * TAU) * .38, k = Math.max(0, Math.sin((ph + o) * TAU + 1.2)) * .7;
    const kx = lx + Math.sin(a) * 52, ky = -78 + Math.cos(a) * 52, fx = kx + Math.sin(a - k) * 56, fy = ky + Math.cos(a - k) * 56;
    c.beginPath(); c.moveTo(lx, -100 + bob); c.lineTo(kx, ky + bob * .5); c.lineTo(fx, Math.min(-2, fy)); c.stroke();
  }
  c.translate(0, bob);
  ell(c, 8, -118, 74, 30);
  c.beginPath(); c.moveTo(-40, -130); c.quadraticCurveTo(2, -205, 44, -132); c.fill();
  c.beginPath(); c.moveTo(70, -128); c.quadraticCurveTo(102, -150, 104, -186); c.lineTo(118, -196); c.lineTo(140, -186); c.lineTo(140, -174); c.lineTo(116, -172); c.quadraticCurveTo(110, -130, 78, -100); c.closePath(); c.fill();
  c.lineWidth = 5; c.beginPath(); c.moveTo(-64, -120); c.quadraticCurveTo(-82, -100, -76, -78); c.stroke();
  if (rider) {
    c.fillRect(-26, -172, 50, 18);
    c.save(); c.translate(-4, -168); c.rotate(-.05 + Math.sin(ph * TAU * 2) * .03);
    poly(c, [[-18, 0], [20, 0], [14, -58], [-12, -60]]); circ(c, 2, -74, 15);
    poly(c, [[-14, -92], [16, -88], [-6, -60], [-26, -30], [-28, -48]]);
    c.restore();
  }
  c.restore();
}

// ───────── Hudhud, the hoopoe: the one saturated accent ─────────
// st = {x, y, s, dir, ph (flap phase), fa (flap amount), crest 0..1, perch, tilt}
function hudhud(c, st) {
  c.save(); c.translate(st.x, st.y); c.scale((st.dir || 1) * st.s, st.s); c.rotate(st.tilt || 0);
  const a = (st.fa ?? 1) * Math.sin(st.ph * TAU) * 1.05 + (st.fa ?? 1) * .15 - (1 - (st.fa ?? 1)) * .55;
  const wing = (rot, dark) => {
    c.save(); c.translate(-2, -10); c.rotate(-rot);
    c.fillStyle = dark ? '#0b0603' : '#160c05';
    poly(c, [[6, 0], [-20, -8], [-64, -22], [-98, -14], [-94, 2], [-64, 11], [-22, 11]]);
    c.fillStyle = dark ? '#c9c2b0' : '#fff6e2';
    for (const bx of [-34, -52, -70]) poly(c, [[bx, -18 + (bx + 34) * .05], [bx - 7, -19 + (bx + 34) * .05], [bx - 7, 9], [bx, 9]]);
    c.restore();
  };
  wing(a * .85 + .25, true);
  // tail
  c.fillStyle = '#160c05'; poly(c, [[-36, -2], [-96, -14], [-100, 6], [-38, 10]]);
  c.fillStyle = '#fff6e2'; poly(c, [[-70, -9], [-78, -10], [-80, 7], [-72, 6]]);
  // legs when perched
  if (st.perch) { c.strokeStyle = '#2b1608'; c.lineWidth = 4; c.beginPath(); c.moveTo(4, 16); c.lineTo(0, 34); c.lineTo(10, 36); c.moveTo(14, 16); c.lineTo(12, 34); c.lineTo(22, 36); c.stroke(); }
  // body + belly
  c.fillStyle = '#f2831a'; ell(c, 0, 0, 44, 23, -.14);
  c.fillStyle = '#ffb04a'; ell(c, 8, 9, 30, 12, -.1);
  // head, crest, beak, eye
  const cr = st.crest ?? 0;
  for (let i = 0; i < 7; i++) {
    const up = -2.35 + i * .25, fold = -3.0 + i * .035, ang = lerp(fold, up, cr), len = 34 + 9 * Math.sin(i / 6 * Math.PI);
    c.save(); c.translate(30 + i * 1.6, -34); c.rotate(ang);
    c.fillStyle = '#ffa418'; poly(c, [[0, -4.5], [len * .62, -4.2], [len * .62, 4.2], [0, 4.5]]);
    c.fillStyle = '#fff6e2'; poly(c, [[len * .62, -4.2], [len * .72, -3.9], [len * .72, 3.9], [len * .62, 4.2]]);
    c.fillStyle = '#120904'; poly(c, [[len * .72, -3.9], [len, 0], [len * .72, 3.9]]);
    c.restore();
  }
  // explorer scarf (brand blue + gold): two short tails from the knot, fluttering back over the shoulder
  const ft = (st.tt ?? T) * 9, fl = st.perch ? .4 : 1;
  for (const [k, ang] of [[1, .55], [0, .25]]) {
    c.save(); c.translate(24, -12); c.rotate(Math.PI - ang + Math.sin(ft + k * 1.7) * .12 * fl);
    c.fillStyle = '#06124a'; c.beginPath(); c.moveTo(0, -8); for (let i = 1; i <= 8; i++) { const u = i / 8; c.lineTo(44 * u, -8 + 3 * u + Math.sin(ft * 1.3 + u * 5 + k) * 4 * u * fl); } c.lineTo(48, 4 + Math.sin(ft * 1.3 + 5 + k) * 4 * fl); for (let i = 8; i >= 0; i--) { const u = i / 8; c.lineTo(44 * u, 8 - 3 * u + Math.sin(ft * 1.3 + u * 5 + k) * 4 * u * fl); } c.closePath(); c.fill();
    c.fillStyle = k ? '#ffc21f' : '#1f5ae0'; c.beginPath(); c.moveTo(0, -6); for (let i = 1; i <= 8; i++) { const u = i / 8; c.lineTo(42 * u, -6 + 3 * u + Math.sin(ft * 1.3 + u * 5 + k) * 4 * u * fl); } for (let i = 8; i >= 0; i--) { const u = i / 8; c.lineTo(42 * u, 6 - 3 * u + Math.sin(ft * 1.3 + u * 5 + k) * 4 * u * fl); } c.closePath(); c.fill();
    c.restore();
  }
  c.fillStyle = '#f2831a'; circ(c, 36, -24, 17.5);
  c.fillStyle = '#06124a'; c.beginPath(); c.ellipse(31, -10, 17, 9, -.4, 0, TAU); c.fill();
  c.fillStyle = '#1f5ae0'; c.beginPath(); c.ellipse(31, -10, 15, 7, -.4, 0, TAU); c.fill();
  c.fillStyle = '#ffc21f'; c.beginPath(); c.ellipse(31, -7.5, 13, 2.6, -.4, 0, TAU); c.fill();
  c.fillStyle = '#2b1608'; poly(c, [[48, -31], [80, -25], [110, -10], [108, -6], [78, -17], [49, -19]]);
  const blink = st.blink ?? 0;
  c.fillStyle = '#fff7e0'; ell(c, 42, -28, 6.6, 6.6 * (1 - blink * .9));
  if (blink < .6) { c.fillStyle = '#100804'; circ(c, 43.8, -28, 3.9); c.fillStyle = '#ffffff'; circ(c, 45.2, -29.8, 1.4); }
  wing(a, false);
  c.restore();
}

// ───────── paper strips with words ─────────
let TXT = [];
function strip(c, cx, cy, w, h, text, p, px = 58, id = text) {
  if (p <= 0) return;
  const rw = w * eo(p), x1 = cx + w / 2, x0 = x1 - rw;
  c.fillStyle = CREAM; c.fillRect(x0, cy - h / 2, rw, h);
  c.fillStyle = '#e8b54a'; c.fillRect(x0, cy + h / 2 - 7, rw, 7);
  c.save(); c.beginPath(); c.rect(x0, cy - h / 2, rw, h); c.clip();
  c.fillStyle = INK; c.font = `700 ${px * .92}px Play`; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, cx, cy + 2); c.restore();
  if (p >= 1) { const m = curM, [ax, ay] = [m[0] * (cx - w / 2) + m[2] * (cy - h / 2) + m[4], m[1] * (cx - w / 2) + m[3] * (cy - h / 2) + m[5]], [bx, by] = [m[0] * (cx + w / 2) + m[2] * (cy + h / 2) + m[4], m[1] * (cx + w / 2) + m[3] * (cy + h / 2) + m[5]]; TXT.push({ id, text, x0: Math.min(ax, bx), y0: Math.min(ay, by), x1: Math.max(ax, bx), y1: Math.max(ay, by) }); }
}

// ───────── timeline ─────────
const VO1 = { h1: .6, h2: 5.7, y1: 9.9, y2: 14.3, y3: 16.9, y4: 20.9, m1: 25.2, m2: 30.4, m3: 32.7, d1: 38.0, d2: 42.6, d3: 46.4, f1: 50.1, f2: 54.0, e1: 59.4, e2: 65.3 };
const VO = VO1;
const SUB_SKIP = new Set(['m2', 'm3', 'd1', 'd3']);
let DURV = {}, LINES = [], WARP = [[0, 0], [74, 74]], VON = {};
let DUR = 74.0, INTRO = 4.2;
// new time → design time (piecewise linear through the voice anchors)
function pw(keys, x) { if (x <= keys[0][0]) return keys[0][1] + (x - keys[0][0]); for (let i = 0; i < keys.length - 1; i++) { const [a0, b0] = keys[i], [a1, b1] = keys[i + 1]; if (x <= a1) return b0 + (b1 - b0) * (x - a0) / (a1 - a0); } const [a, b] = keys[keys.length - 1]; return b + (x - a); }
const warp = t => pw(WARP, t), unwarp = t => pw(WARP.map(([a, b]) => [b, a]), t);
const hand = t => [1.6 * Math.sin(t * .83) + 1.1 * Math.sin(t * 2.07 + 1), 1.2 * Math.sin(t * .71 + 2) + .8 * Math.sin(t * 1.9)];
const fly = (keys) => { const f = track(keys); return t => f(t); };

// Hudhud paths per shot (screen-independent world positions on the shot's Hudhud layer)
const HB = fly([[5.6, [-1150, -620, 1.2]], [6.05, [-160, -40, 2.3]], [7.2, [-120, -70, 2.35]], [7.55, [-90, -150, 2.3]], [8.4, [140, 120, 1.0]], [9.3, [230, 210, .35]]]);
const HC2 = fly([[14.2, [700, -420, .5]], [15.4, [205, 38, .62]], [21.6, [205, 38, .62]], [22.4, [80, -140, .55]], [24.6, [-900, -520, .3]]]);
const HD1 = fly([[24.6, [900, -300, .6]], [26.0, [380, -120, .75]], [27.6, [-60, -230, .8]], [29.2, [-420, -60, .7]], [30.2, [-700, -160, .6]]]);
const HJ = fly([[61.6, [-1300, -560, .6]], [63.2, [-260, -120, 1.1]], [64.3, [0, 258, 1.45]], [74, [0, 258, 1.45]]]);

// ───────── shots ─────────
const SHOTS = [];
const shot = (t0, t1, f, fadeIn = .6) => SHOTS.push({ t0, t1, f, fadeIn });

// A / J — two windows, one moon
function twoWindows(t, joined) {
  const L0 = joined ? 58.6 : 0;
  if (!joined) { const u = eio(seg(t, 0, 5.8)); cam = { x: lerp(560, -330, u), y: lerp(-30, -10, u), zoom: lerp(1.18, 1.0, u), rot: 0 }; }
  else { const u = eio(seg(t, 58.6, 62.4)), v = eio(seg(t, 63.0, 65.2)); cam = { x: lerp(-260, 0, u), y: lerp(-10, 120, v), zoom: lerp(.97, 1.0, u) * lerp(1, 1.42, v), rot: 0 }; }
  const [hx, hy] = hand(t); cam.x += hx; cam.y += hy;
  const lt = joined ? 1 : ss(seg(t, 0, .5));
  LIGHT = { ...toScreenL(.95, 0, -250), r: 1100, amt: lt, col: '#ffcd45' };
  layer({ z: 1, shadow: 0, rim: false, flush: true, paint: c => { sky(c, NIGHT.sky0, NIGHT.sky1, -650, 420); stars(c, 70, 5, -2200, 2200, -620, 120, t); moon(c, 0, -250, 92, lt); } });
  layer({ z: .8, col: NIGHT.far, trans: .85, sb: 4, paint: c => ridge(c, -3200, 3200, 170, 150, 2.2) });
  // Madinah (left) and Yemen (right), far apart in the same valley
  layer({ z: .5, col: NIGHT.mid, trans: .45, paint: c => {
    terraces(c, 250, 3200, 250, 330, 7.1, 60, 20);
    c.fillStyle = NIGHT.mid; tower(c, 760, 150, 120, 300, 1, k => k === 4 ? lt : 0);
    ridge(c, -3200, -250, 290, 90, 3.3, .003);
    for (let i = 0; i < 7; i++) flatHouse(c, -720 + i * 95 - (i % 2) * 20, 260 - (i % 3) * 14, 80 + 20 * hash(i), 70 + 40 * hash(i + 4), lt * (i % 2 ? 1 : .9));
    palm(c, -920, 250, 220, -.08, t, 1); palm(c, -470, 240, 190, .1, t, 2); palm(c, -300, 270, 150, .05, t, 3);
  } });
  if (!joined) {   // a paper cloud slides down between the two lights on "ولم يره"
    const v = eio(seg(t, 3.5, 4.6));
    layer({ z: .35, col: '#2a5fd6', trans: .55, paint: c => { cloud(c, 40, lerp(-900, -60, v), 1.25); cloud(c, -20, lerp(-1000, 40, v), .8); } });
  } else {         // a thread of gold joins them on "أخبر"
    const p = eio(seg(t, 60.9, 62.6));
    layer({ z: .45, shadow: .3, rim: false, col: GOLD, paint: c => {
      if (p <= 0) return;
      const P = u => [lerp(-640, 760, u), 120 - Math.sin(u * Math.PI) * 420 + 0 * u];
      c.lineWidth = 7; c.strokeStyle = GOLD2; c.beginPath(); for (let i = 0; i <= 60 * p; i++) { const [x, y] = P(i / 60); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
      glow(g => { g.lineWidth = 16; g.beginPath(); for (let i = 0; i <= 60 * p; i++) { const [x, y] = P(i / 60); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }, 1, '#ffd34a');
      const [x, y] = P(p); c.fillStyle = '#fffbe0'; circ(c, x, y, 10); glow(g => circ(g, x, y, 40), 1, '#fff0a0');
    } });
  }
  layer({ z: .2, col: NIGHT.near, trans: .18, paint: c => { ridge(c, -3200, 3200, 360, 90, 9.4, .0016); } });
  layer({ z: 0, col: NIGHT.front, trans: .04, sd: 1.3, paint: c => {
    ridge(c, -3200, 3200, 400, 40, 4.4, .004);
    for (let i = 0; i < 26; i++) { const x = -1700 + i * 135 + 40 * hash(i), hh = 30 + 40 * hash(i * 2); poly(c, [[x - 12, 420], [x - 3, 420 - hh], [x + 3, 420 - hh * .8], [x + 12, 420]]); }
    if (joined) hudhudOn(c, t, HJ, -1);
  } });
  bloom(lt);
}
function toScreenL(z, x, y) { const [sx, sy] = toScreen(z, x, y); return { x: sx, y: sy }; }
// Hudhud on the current layer, following a path; dir is where he faces
function hudhudOn(c, t, path, dir, extra = {}) {
  const [x, y, s] = path(t), [x2] = path(t + .05), moving = Math.abs(x2 - x) > .4;
  const d = moving ? Math.sign(x2 - x) : dir;
  const st = { x, y, s, dir: d, ph: t * 3.1, fa: 1, crest: .15, ...extra };
  hudhud(c, typeof extra === 'function' ? extra(st) : st);
}

// B — Hudhud arrives in front of the moon
function hudArrive(t) {
  const u = eio(seg(t, 7.5, 9.3));
  cam = { x: 0, y: 0, zoom: lerp(1, 1.7, u), rot: 0 }; const [hx, hy] = hand(t); cam.x += hx; cam.y += hy;
  LIGHT = { ...toScreenL(.9, 0, -60), r: 1200, amt: 1, col: '#ffd255' };
  layer({ z: 1, shadow: 0, rim: false, flush: true, paint: c => { sky(c, NIGHT.sky0, NIGHT.sky1, -700, 600); stars(c, 50, 11, -1600, 1600, -700, 500, t); moon(c, 60, -60, 270); } });
  layer({ z: .7, col: '#4d8dff', trans: .75, paint: c => { cloud(c, -760 + t * 16, 260, 1.3); cloud(c, 820 - t * 12, 330, 1.6); cloud(c, -60 + t * 9, 420, 1.1); } });
  layer({ z: .4, col: '#2350c8', trans: .4, paint: c => { cloud(c, -1100 + t * 30, 480, 1.9); cloud(c, 900 - t * 26, 520, 2.1); } });
  layer({ z: .15, shadow: .6, sd: 2.2, paint: c => {
    const [x, y, s] = HB(t), dive = seg(t, 7.45, 7.7);
    const crest = t < 6.05 ? .1 : t < 7.3 ? back(seg(t, 6.08, 6.3), 3) : lerp(1, .05, seg(t, 7.3, 7.55));
    hudhud(c, { x, y, s, dir: t < 7.5 ? 1 : 1, ph: t * (t > 6.05 && t < 7.3 ? 2.6 : 3.4), fa: 1, crest, tilt: lerp(-.25, .55, dive) * (t > 7.45 ? 1 : 0) + (t < 6.05 ? .2 : 0) });
  } });
  const w = eio(seg(t, 8.6, 9.35));   // near-plane cloud wipe
  if (w > 0) layer({ z: 0, col: '#1a44b8', trans: .25, sd: 1.6, paint: c => { cloud(c, lerp(-2300, 0, w), 40, 4.2); cloud(c, lerp(2300, 200, w), -260, 4.6); cloud(c, lerp(2600, 0, w), 420, 4.4); } });
  bloom();
}

// C — Yemen: travelling alongside the terraces, then the window of Uways
const C1x = t => lerp(0, -1700, seg(t, 9.0, 14.6));
function yemenTravel(t) {
  cam = { x: C1x(t), y: -20, zoom: 1.0, rot: 0 }; const [hx, hy] = hand(t); cam.x += hx; cam.y += hy;
  LIGHT = { x: W * .25, y: H * .1, r: 1400, amt: 1, col: '#ffd050' };
  layer({ z: 1, shadow: 0, rim: false, flush: true, paint: c => { sky(c, NIGHT.sky0, NIGHT.sky1, -650, 350); stars(c, 80, 21, -3000, 1200, -600, 0, t); moon(c, -900, -330, 70); } });
  layer({ z: .85, col: NIGHT.far, trans: .85, sb: 4, paint: c => terraces(c, -3600, 1600, 60, 300, 1.7, 90, 26) });
  layer({ z: .55, col: NIGHT.mid, trans: .45, paint: c => {
    terraces(c, -4200, 1800, 210, 330, 4.2, 70, 22);
    for (let i = 0; i < 7; i++) {
      const x = 400 - i * 380 - 90 * hash(i), yb = 140 - 80 * hash(i + 9), w = 90 + 50 * hash(i + 3), h = 190 + 150 * hash(i + 5);
      const on = k => ss(seg(houseScreenX(x, .55, t), 380 + k * 40, 520 + k * 40)) * (hash(k * 3.3 + i) > .25 ? 1 : 0);
      c.fillStyle = NIGHT.mid; tower(c, x, yb, w, h, i, on);
    }
  } });
  layer({ z: .3, col: NIGHT.near, trans: .2, paint: c => {
    terraces(c, -4200, 2000, 330, 160, 8.8, 55, 18);
    for (let i = 0; i < 5; i++) { const x = -200 - i * 560 - 120 * hash(i + 20), w = 130 + 40 * hash(i), h = 300 + 120 * hash(i + 1);
      const on = k => ss(seg(houseScreenX(x, .3, t), 300 + k * 60, 480 + k * 60)) * (hash(k * 1.7 + i + 40) > .3 ? 1 : 0);
      c.fillStyle = NIGHT.near; tower(c, x, 330, w, h, i + 20, on); }
  } });
  layer({ z: .25, shadow: .55, sd: 1.6, screen: true, paint: c => {
    const y = 300 + 40 * Math.sin(t * 1.4), x = W * .42 + 30 * Math.sin(t * .9);
    hudhud(c, { x, y, s: .9, dir: -1, ph: t * 3.2, fa: 1, crest: .2 + .1 * Math.sin(t * 2), tilt: .05 * Math.sin(t * 1.4 + 1) });
  } });
  layer({ z: 0, col: NIGHT.front, trans: .04, sd: 1.3, paint: c => { ridge(c, -5000, 2400, 420, 50, 6.6, .004); for (let i = 0; i < 40; i++) { const x = 1300 - i * 160 + 60 * hash(i + 3), r = 40 + 50 * hash(i); circ(c, x, 425, r); } } });
  layer({ z: .1, screen: true, shadow: .5, sd: 1.2, paint: c => strip(c, W * .76, 150, 520, 104, 'قَرَن · اليَمَن', seg(t, 11.7, 12.3), 60, 'label-qaran') });
  bloom();
}
function houseScreenX(x, z, t) { return toScreen(z, x, 0)[0]; }

function uwaysWindow(t) {
  const zin = eio(seg(t, 14.2, 18.4)), zout = eio(seg(t, 21.4, 24.6));
  cam = { x: lerp(-120, 20, zin), y: lerp(-80, -30, zin), zoom: lerp(1.0, 2.55, zin) * lerp(1, .36, zout) + .05 * seg(t, 18.4, 21.4), rot: 0 };
  const [hx, hy] = hand(t); cam.x += hx * .6; cam.y += hy * .6;
  const fl = 1 + .06 * Math.sin(7.3 * t) * Math.sin(3.1 * t);
  LIGHT = { ...toScreenL(.62, 0, -40), r: 700 * Math.pow(cam.zoom, .6), amt: fl, col: '#ffbf3a' };
  layer({ z: 1, shadow: 0, rim: false, flush: true, paint: c => { sky(c, NIGHT.sky0, NIGHT.sky1, -700, 300); stars(c, 90, 33, -2600, 2600, -900, 0, t); moon(c, 820, -420, 64); } });
  layer({ z: .85, col: NIGHT.far, trans: .85, paint: c => terraces(c, -3400, 3400, 80, 260, 2.9, 90, 26) });
  // the room behind the window: warm wall lit by an oil lamp
  layer({ z: .62, shadow: 0, rim: false, flush: true, paint: c => {
    const g = c.createRadialGradient(-50, -30, 10, -50, -30, 260); g.addColorStop(0, '#fff0a6'); g.addColorStop(.5, '#ffbe2e'); g.addColorStop(1, '#d97608');
    c.fillStyle = g; c.fillRect(-260, -260, 520, 460);
    c.fillStyle = '#b85c06'; c.fillRect(-260, 95, 520, 120);
    glow(g2 => g2.fillRect(-150, -180, 300, 300), .55 * fl, '#ffcc44');
  } });
  // Uways and his mother: silhouettes in the lit room (no faces)
  layer({ z: .6, col: '#2a1104', shadow: .45, sb: 2, sd: .5, paint: c => {
    const pour = env(t, 17.4, 19.6, .5, .5), cup = env(t, 17.2, 20.2, .5, .6);
    seated(c, -95, 98, 165, 1, cup, t);
    person(c, { x: 92, y: 98, h: 230, dir: -1, arms: [[.25, .3], [lerp(.2, 1.15, pour), lerp(.4, 1.05, pour)]], bow: .12 * pour + .02 * Math.sin(t * 1.3),
      hold: (c2, hx, hy, u) => { c2.save(); c2.translate(hx, hy); c2.rotate(lerp(0, -1.0, pour)); poly(c2, [[-.6 * u, -.4 * u], [.7 * u, -.4 * u], [.95 * u, 1.3 * u], [-.85 * u, 1.3 * u]]); c2.fillRect(-.35 * u, -.9 * u, .7 * u, .55 * u); c2.restore(); } });
    if (pour > .5) {   // a thin gold stream of water
      const a = seg(pour, .5, 1); c.strokeStyle = '#ffe58a'; c.lineWidth = 3; c.beginPath(); c.moveTo(18, 20); c.quadraticCurveTo(0, 30, -8, lerp(20, 58, a)); c.stroke();
      glow(g => { g.lineWidth = 6; g.beginPath(); g.moveTo(18, 20); g.quadraticCurveTo(0, 30, -8, lerp(20, 58, a)); g.stroke(); }, .8, '#ffe58a');
    }
    // the oil lamp in its niche
    c.fillStyle = '#2a1104'; poly(c, [[-210, 10], [-170, 10], [-178, 24], [-202, 24]]);
    c.fillStyle = '#fff6c0'; ell(c, -190, -2 - 2 * fl, 5, 11 * fl); glow(g => circ(g, -190, -4, 30), fl, '#ffd24a');
  } });
  // the tower, its big qamariya window cut open
  layer({ z: .45, col: NIGHT.mid, trans: .35, paint: c => {
    terraces(c, -3400, 3400, 330, 120, 6.2, 70, 20);
    c.fillStyle = NIGHT.mid; c.fillRect(-330, -720, 660, 1400);
    for (let i = 0; i < 11; i++) poly(c, [[-330 + i * 60, -720], [-300 + i * 60, -748], [-270 + i * 60, -720]]);
    c.fillStyle = 'rgba(225,235,255,.33)'; c.fillRect(-212, -232, 424, 352); c.beginPath(); c.arc(0, -232, 212, Math.PI, 0); c.fill();
    c.fillRect(-330, -470, 660, 6); c.fillRect(-330, 230, 660, 6);
    cut(c, k => { k.fillRect(-190, -210, 380, 312); k.beginPath(); k.arc(0, -210, 190, Math.PI, 0); k.fill(); });
    c.fillStyle = NIGHT.mid;   // qamariya tracery over the arch
    c.save(); c.beginPath(); c.arc(0, -210, 190, Math.PI, 0); c.closePath(); c.clip();
    c.lineWidth = 10; c.strokeStyle = NIGHT.mid; c.beginPath(); c.moveTo(-190, -210); c.lineTo(190, -210); c.stroke();
    for (let i = 1; i < 6; i++) { const a = Math.PI + i * Math.PI / 6; c.beginPath(); c.moveTo(0, -210); c.lineTo(Math.cos(a) * 200, -210 + Math.sin(a) * 200); c.stroke(); }
    c.beginPath(); c.arc(0, -210, 70, Math.PI, 0); c.stroke(); c.restore();
    c.fillStyle = '#ffd45a';
    for (let i = 0; i < 6; i++) { const a0 = Math.PI + i * Math.PI / 6 + .05, a1 = a0 + Math.PI / 6 - .1; c.save(); c.globalAlpha = .55; c.beginPath(); c.moveTo(Math.cos(a0) * 76, -210 + Math.sin(a0) * 76); c.arc(0, -210, 184, a0, a1); c.arc(0, -210, 76, a1, a0, true); c.fill(); c.restore(); }
    glow(g => { g.beginPath(); g.arc(0, -210, 190, Math.PI, 0); g.fill(); }, .7, '#ffbe2e');
    c.fillStyle = NIGHT.mid; c.fillRect(-230, 102, 460, 26);   // the sill
    // other windows on the tower
    for (const [wx, wy, on] of [[-250, -560, 1], [250, -560, 0], [-250, 330, .8], [250, 330, 1]]) {
      c.fillStyle = on ? GOLD : '#050a22'; c.fillRect(wx - 34, wy, 68, 70); c.beginPath(); c.arc(wx, wy, 34, Math.PI, 0); c.fill();
      if (on) glow(g => g.fillRect(wx - 34, wy - 34, 68, 104), .9 * on);
    }
  } });
  layer({ z: .43, shadow: .5, sd: 1.4, paint: c => {
    const [x, y, s] = HC2(t), perched = t > 15.4 && t < 21.6;
    hudhudOn(c, t, HC2, -1, st => ({ ...st, ph: perched ? .3 : t * 3.3, fa: perched ? 0 : 1, perch: perched, y: perched ? y - 2 * Math.abs(Math.sin(t * 2)) : y,
      crest: perched ? (t > 17.0 && t < 19.8 ? back(seg(t, 17.0, 17.25), 2.5) * (1 - seg(t, 19.5, 19.8)) : .2) : .15, tilt: perched ? .08 * Math.sin(t * 1.6) + (t > 16.5 && t < 20 ? -.12 : 0) : 0 }));
  } });
  layer({ z: .2, col: NIGHT.near, trans: .15, paint: c => { terraces(c, -3400, 3400, 520, 140, 3.4, 60, 18); for (const [x, h] of [[-900, 520], [1000, 460], [-1600, 600], [1700, 560]]) { c.fillStyle = NIGHT.near; tower(c, x, 560, 160, h, x, k => (k % 3 === 0 ? 1 : 0)); } } });
  layer({ z: 0, col: NIGHT.front, trans: .03, sd: 1.2, paint: c => { ridge(c, -5000, 5000, 600, 40, 1.4, .004); } });
  bloom();
}

// D — Madinah: palms, flat houses, a lit doorway; the words arrive as paper
function madinah(t) {
  const u = eio(seg(t, 24.4, 26.8)), v = seg(t, 26.8, 37.4);
  cam = { x: lerp(120, -260, eio(seg(t, 26.8, 31))) + lerp(0, 120, eio(seg(t, 31, 37.4))), y: lerp(-560, 0, u), zoom: lerp(1.0, 1.16, eio(seg(t, 30, 37.4))), rot: 0 };
  const [hx, hy] = hand(t); cam.x += hx; cam.y += hy;
  const door = 1 + .05 * Math.sin(t * 5.1) * Math.sin(t * 2.3);
  LIGHT = { ...toScreenL(.5, -560, 120), r: 1300, amt: 1, col: '#ffc63a' };
  layer({ z: 1, shadow: 0, rim: false, flush: true, paint: c => { sky(c, MAD.sky0, MAD.sky1, -1300, 300); stars(c, 110, 41, -2400, 2400, -1400, -60, t); moon(c, 520, -900, 86); } });
  layer({ z: .8, col: MAD.far, trans: .8, paint: c => { ridge(c, -3600, 3600, 160, 120, 5.5, .0015); for (let i = 0; i < 16; i++) palm(c, -2400 + i * 330 + 90 * hash(i), 170, 200 + 80 * hash(i + 2), (hash(i + 5) - .5) * .25, t, i); } });
  layer({ z: .5, col: MAD.mid, trans: .4, paint: c => {
    c.fillRect(-3600, 250, 7200, 900);
    for (let i = 0; i < 14; i++) { const x = -2200 + i * 260 + 60 * hash(i + 7), on = hash(i + 50) > .3 ? 1 : 0; flatHouse(c, x, 255, 160 + 60 * hash(i), 110 + 70 * hash(i + 1), on); }
    // the lit doorway: light pours out of it; no one is drawn inside
    c.fillStyle = MAD.mid; c.fillRect(-760, 20, 400, 240); c.fillRect(-776, 6, 432, 18);
    c.fillStyle = mix('#ffc21f', '#fff4c0', .3 * (door - .95)); c.beginPath(); c.moveTo(-620, 258); c.lineTo(-620, 120); c.arc(-560, 120, 60, Math.PI, 0); c.lineTo(-500, 258); c.fill();
    glow(g => { g.beginPath(); g.moveTo(-620, 258); g.lineTo(-620, 120); g.arc(-560, 120, 60, Math.PI, 0); g.lineTo(-500, 258); g.fill(); }, door);
    glow(g => { g.beginPath(); g.moveTo(-620, 258); g.lineTo(-500, 258); g.lineTo(-300, 420); g.lineTo(-860, 420); g.fill(); }, .45 * door, '#ffb02a');
  } });
  layer({ z: .35, shadow: .55, sd: 1.5, paint: c => {
    if (t < 30.2) { hudhudOn(c, t, HD1, -1, st => ({ ...st, crest: .2 })); return; }
    const perch = [90, -12, .62];
    const cr = t > 30.5 ? back(seg(t, 30.5, 30.8), 2.5) : .2;
    hudhud(c, { x: perch[0], y: perch[1] - 2 * Math.abs(Math.sin(t * 2.2)), s: perch[2], dir: -1, ph: .3, fa: 0, perch: true, crest: cr, tilt: .06 * Math.sin(t * 1.5) });
  } });
  layer({ z: .3, col: MAD.near, trans: .15, paint: c => {
    c.fillRect(-3600, 250, 7200, 900);
    flatHouse(c, 120, 255, 220, 220, 0);
    // Umar, a silhouette on the right, turned towards the light
    const stand = seg(t, 29.6, 30.4);
    if (t > 29.0) person(c, { x: 560, y: 255, h: 300, dir: -1, arms: [[.1, .25], [.18, .3]], bow: .05 + .04 * stand + .015 * Math.sin(t * 1.2) });
    palm(c, 1050, 255, 520, -.12, t, 7); palm(c, -1250, 255, 560, .1, t, 8); palm(c, 1500, 255, 470, -.05, t, 9);
  } });
  layer({ z: 0, col: MAD.front, trans: .03, sd: 1.3, paint: c => { c.fillRect(-4000, 400, 8000, 600); for (let i = 0; i < 30; i++) { const x = -2400 + i * 170; c.fillRect(x, 372 - 14 * hash(i), 120, 40); } } });
  // the words, paper strips that write themselves out of the light
  layer({ z: .12, screen: true, shadow: .55, sd: 1.4, paint: c => {
    c.save(); c.translate(W * .56, 0); c.rotate(-.012);
    strip(c, 0, 200, 700, 118, 'لهُ والدةٌ هو بها بَرّ', seg(t, 30.45, 31.4), 64, 'hadith-1');
    c.restore(); c.save(); c.translate(W * .52, 0); c.rotate(.01);
    strip(c, 0, 345, 1000, 118, 'فإنِ استطعتَ أن يستغفرَ لك فافعل', seg(t, 32.75, 33.9), 60, 'hadith-2');
    c.restore();
  } });
  bloom();
}

// E — a paper map, coastlines only, no borders
const PROJ = (lon, lat) => [(lon - 45) * 64, -(lat - 20) * 68];
const ARABIA = [[35, 29.5], [35.6, 28], [36.6, 26], [37.6, 24.2], [38.9, 22], [39.2, 21.4], [40.5, 19.5], [41.8, 17.5], [42.5, 16], [42.8, 14.5], [43.3, 12.7], [44.5, 12.8], [45.5, 13.2], [47.5, 13.8], [49, 14.5], [51, 15.2], [52.2, 15.8], [54, 16.9], [55.4, 17.8], [56.5, 18.5], [57.7, 19], [58.6, 20.5], [59.8, 22.4], [58.6, 23.6], [57, 24], [56.4, 24.9], [56.4, 26.3], [55.5, 25.4], [54.5, 24.2], [52, 24], [51.6, 25.2], [51.5, 26], [50.8, 24.8], [50.2, 26], [50, 27], [48.5, 28.4], [48, 29.5], [47.6, 30.5], [48.5, 30.2], [50.5, 29.5], [51.5, 27.9], [54.5, 26.6], [56.3, 27.1], [57.3, 25.8], [61, 25.3], [61, 34], [34, 34], [34.2, 31.5], [34.9, 29.5]];
const AFRICA = [[32.5, 29.9], [33.5, 27.5], [35, 24], [37.3, 21], [38.5, 18], [39.7, 15.5], [41.5, 13.8], [43.2, 11.5], [44.5, 10.4], [47, 11.1], [51.2, 11.8], [51, 6], [28, 6], [28, 31], [32.2, 31.2]];
const SINAI = [[32.5, 29.9], [32.6, 31.1], [34.2, 31.5], [34.9, 29.5], [34.2, 28], [33.6, 28.3]];
const ROUTE = [[45.0, 15.0], [44.4, 16.8], [43.6, 18.6], [42.2, 20.2], [40.9, 22.0], [39.9, 23.6], [39.6, 24.5]];
function mapShot(t) {
  const u = eio(seg(t, 37.0, 42.4));
  const [mx, my] = PROJ(42.3, 19.6);
  cam = { x: mx + lerp(-60, 30, u), y: my + lerp(40, -10, u), zoom: lerp(1.05, 1.3, u), rot: lerp(-.06, 0, u) };
  LIGHT = { ...toScreenL(.6, ...PROJ(42, 20)), r: 1300, amt: 1, col: '#ffd35a' };
  const P = pts => pts.map(([a, b]) => PROJ(a, b));
  layer({ z: .9, shadow: 0, rim: false, paint: c => { c.fillStyle = '#0f42c4'; c.fillRect(-4000, -4000, 8000, 8000);
    c.strokeStyle = 'rgba(120,180,255,.35)'; c.lineWidth = 3; for (let i = 0; i < 40; i++) { const y = -1200 + i * 60; c.beginPath(); for (let x = -2000; x < 2000; x += 40) c.lineTo(x, y + 8 * Math.sin(x * .01 + i + t * .8)); c.stroke(); } } });
  layer({ z: .55, col: '#ffc838', trans: .6, sd: 1.4, paint: c => { poly(c, P(ARABIA)); poly(c, P(AFRICA)); poly(c, P(SINAI)); } });
  layer({ z: .3, shadow: .45, sd: 1, rim: false, paint: c => {
    const p = eio(seg(t, 38.3, 40.6)), pts = P(ROUTE), f = track(pts.map((q, i) => [i / (pts.length - 1), q]));
    c.lineWidth = 10; c.setLineDash([22, 16]); c.strokeStyle = '#0a1a52';
    c.beginPath(); for (let i = 0; i <= 80 * p; i++) { const [x, y] = f(i / 80); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.setLineDash([]);
    glow(g => { g.lineWidth = 16; g.beginPath(); for (let i = 0; i <= 80 * p; i++) { const [x, y] = f(i / 80); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }, .55, '#fff0a0');
    for (const [q, on] of [[pts[0], seg(t, 38.1, 38.4)], [pts[pts.length - 1], seg(t, 38.5, 38.8)]]) {
      if (on <= 0) continue; const r = 18 * back(on, 2.2); c.fillStyle = '#0a1a52'; circ(c, q[0], q[1], r + 6); c.fillStyle = '#fff4c8'; circ(c, q[0], q[1], r); glow(g => circ(g, q[0], q[1], r * 2.5), on, '#fff0a0');
    }
    if (p > 0 && p < 1) { const [x, y] = f(p), [x2, y2] = f(Math.min(1, p + .02)); hudhud(c, { x, y: y - 20, s: .55, dir: x2 < x ? -1 : 1, ph: t * 4, fa: 1, crest: .4, tilt: Math.atan2(y2 - y, Math.abs(x2 - x) + 1e-3) * .6 }); }
    if (p >= 1) { const [x, y] = f(1); hudhud(c, { x: x + 30, y: y - 40, s: .55, dir: -1, ph: .3, fa: 0, perch: true, crest: back(seg(t, 40.6, 40.9), 2.5) }); }
  } });
  layer({ z: .2, shadow: .5, sd: 1.1, paint: c => {
    const [ya, yb] = PROJ(46.6, 14.2), [ma, mb] = PROJ(36.2, 25.4);
    strip(c, ya, yb, 230, 86, 'اليَمَن', seg(t, 38.15, 38.6), 52, 'map-yemen');
    strip(c, ma, mb, 270, 86, 'المدينة', seg(t, 38.5, 38.95), 52, 'map-madinah');
    const [na, nb] = PROJ(44.2, 21.0);
    strip(c, na + 170, nb, 470, 110, 'أكثر من 1000 كم', seg(t, 39.65, 40.25), 62, 'map-km');
  } });
  bloom();
}

// F — the caravan at dusk, travelling alongside
const camelPh = t => t * .62;
function caravan(t) {
  cam = { x: lerp(0, -760, seg(t, 41.6, 46.4)), y: 0, zoom: 1.02, rot: 0 }; const [hx, hy] = hand(t); cam.x += hx; cam.y += hy;
  LIGHT = { ...toScreenL(.95, -300, 160), r: 1700, amt: 1, col: '#fff1a0' };
  layer({ z: 1, shadow: 0, rim: false, flush: true, paint: c => { sky(c, DUSK.sky0, DUSK.sky1, -560, 160); c.fillStyle = '#fff6cf'; circ(c, -300, 150, 120); glow(g => circ(g, -300, 150, 180), .8, '#fff0a0'); glow(g => circ(g, -300, 150, 330), .25, '#ffc23a'); } });
  layer({ z: .8, col: DUSK.far, trans: .85, paint: c => ridge(c, -3600, 3600, 200, 110, 2.8, .0012) });
  layer({ z: .55, col: DUSK.mid, trans: .5, paint: c => ridge(c, -3600, 3600, 270, 130, 6.1, .0016) });
  layer({ z: .38, col: '#2a1003', shadow: .55, sd: 1.2, paint: c => {
    for (let i = 0; i < 5; i++) { const x = 320 + i * 300 - (t - 42) * 150; camel(c, x, 300, .95, camelPh(t) + i * .23, i !== 2); }
    person(c, { x: 60 - (t - 42) * 150, y: 300, h: 190, dir: -1, walk: t * 1.24, arms: [[.2 + .2 * Math.sin(t * 3.9), .2], [-.3, .3]], staff: true });
  } });
  layer({ z: .3, shadow: .5, sd: 1.5, screen: true, paint: c => hudhud(c, { x: W * .3 + 20 * Math.sin(t * 1.1), y: 300 + 30 * Math.sin(t * 1.7), s: .85, dir: -1, ph: t * 3.1, fa: 1, crest: .2 }) });
  layer({ z: .2, col: DUSK.near, trans: .2, paint: c => ridge(c, -3600, 3600, 420, 70, 9.9, .002) });
  layer({ z: 0, col: DUSK.front, trans: .03, sd: 1.3, paint: c => { ridge(c, -3600, 3600, 470, 40, 3.1, .003); for (let i = 0; i < 18; i++) { const x = -2000 + i * 260 + 90 * hash(i); poly(c, [[x - 30, 470], [x - 8, 400 - 40 * hash(i)], [x + 4, 440], [x + 22, 395], [x + 34, 470]]); } } });
  bloom();
}

// G — the gate of Madinah: Umar asks every caravan
function gate(t) {
  const u = eio(seg(t, 45.6, 49.6)), dim = 1 - .85 * ss(seg(t, 49.0, 49.6));
  cam = { x: lerp(-120, 130, u), y: lerp(0, -20, u), zoom: lerp(1.0, 1.14, u), rot: 0 }; const [hx, hy] = hand(t); cam.x += hx; cam.y += hy;
  LIGHT = { ...toScreenL(.6, -60, 40), r: 1200, amt: dim, col: '#ffc63a' };
  layer({ z: 1, shadow: 0, rim: false, flush: true, paint: c => { sky(c, '#0a2a8a', mix('#2f6df0', '#ffb43a', .55), -600, 300); stars(c, 40, 61, -2000, 2000, -700, -200, t); } });
  layer({ z: .8, col: '#4d8bff', trans: .8, paint: c => { for (let i = 0; i < 12; i++) palm(c, -2200 + i * 380, 200, 220, 0, t, i + 30); c.fillRect(-3000, 200, 6000, 900); } });
  layer({ z: .55, col: MAD.mid, trans: .4, paint: c => {
    c.fillRect(-2400, -40, 4800, 1200);
    for (let i = 0; i < 26; i++) poly(c, [[-2400 + i * 190, -40], [-2340 + i * 190, -78], [-2280 + i * 190, -40]]);
    cut(c, k => { k.beginPath(); k.moveTo(-170, 300); k.lineTo(-170, 20); k.arc(-60, 20, 110, Math.PI, 0); k.lineTo(50, 300); k.fill(); });
    c.fillStyle = mix('#061030', GOLD, dim); c.beginPath(); c.moveTo(-170, 300); c.lineTo(-170, 20); c.arc(-60, 20, 110, Math.PI, 0); c.lineTo(50, 300); c.fill();
    glow(g => { g.beginPath(); g.moveTo(-170, 300); g.lineTo(-170, 20); g.arc(-60, 20, 110, Math.PI, 0); g.lineTo(50, 300); g.fill(); }, dim);
  } });
  layer({ z: .35, col: '#06102e', shadow: .55, sd: 1.4, paint: c => {
    for (let i = 0; i < 3; i++) { const x = -900 - i * 330 + (t - 46) * 70; camel(c, x, 300, .78, t * .5 + i * .3, true); }
    person(c, { x: 520, y: 300, h: 320, dir: -1, arms: [[.1, .25], [lerp(.2, .95, env(t, 46.3, 48.6, .3, .5)), lerp(.25, .5, env(t, 46.3, 48.6, .3, .5))]], bow: .03 + .01 * Math.sin(t * 1.3) });
  } });
  layer({ z: .2, screen: true, shadow: .5, sd: 1.2, paint: c => strip(c, W * .52, 200, 640, 112, 'أفيكم أُوَيسُ بنُ عامر؟', seg(t, 46.35, 47.1), 62, 'gate-q') });
  layer({ z: 0, col: '#030a24', trans: .03, sd: 1.3, paint: c => { c.fillRect(-4000, 420, 8000, 600); } });
  bloom(dim);
}

// H — they meet: light bursts between two silhouettes (signature shot)
function meeting(t) {
  const u = eio(seg(t, 49.6, 53.8));
  cam = { x: 0, y: lerp(10, -30, u), zoom: lerp(1.0, 1.28, u), rot: 0 }; const [hx, hy] = hand(t); cam.x += hx * .7; cam.y += hy * .7;
  const b = seg(t, 50.38, 50.9), on = ss(seg(t, 50.38, 51.2)), lt = .15 + .85 * on;
  LIGHT = { ...toScreenL(.4, 0, -40), r: 400 + 1000 * on, amt: lt, col: '#ffcd45' };
  layer({ z: 1, shadow: 0, rim: false, flush: true, paint: c => { sky(c, NIGHT.sky0, NIGHT.sky1, -600, 400); stars(c, 60, 71, -1800, 1800, -700, -100, t); } });
  layer({ z: .7, col: MAD.far, trans: .45, blur: 1.5 * u, paint: c => { for (let i = 0; i < 9; i++) flatHouse(c, -1500 + i * 360, 220, 220, 140 + 60 * hash(i + 3), on * (hash(i + 80) > .3 ? 1 : 0)); palm(c, -380, 220, 300, .05, t, 44); palm(c, 420, 220, 280, -.05, t, 45); } });
  layer({ z: .45, shadow: 0, rim: false, paint: c => {   // the burst
    if (b <= 0) return; const r = 60 + 900 * eo(b), a = 1 - .55 * ss(seg(t, 51.0, 53.8));
    for (let i = 0; i < 16; i++) { const ang = i * TAU / 16 + t * .05; glow(g => { g.beginPath(); g.moveTo(0, -60); g.lineTo(Math.cos(ang - .05) * r, -60 + Math.sin(ang - .05) * r); g.lineTo(Math.cos(ang + .05) * r, -60 + Math.sin(ang + .05) * r); g.fill(); }, .26 * a, '#ffd04a'); }
    glow(g => circ(g, 0, -60, 70 + 40 * eo(b)), a, '#fff6c8');
    c.fillStyle = rgba('#fff3c0', a); circ(c, 0, -60, 26 * back(b, 2));
  } });
  layer({ z: .4, col: '#040b2c', shadow: .6, sd: 1.3, paint: c => {
    const raise = ss(seg(t, 52.3, 52.9));
    person(c, { x: -240, y: 300, h: 330, dir: 1, arms: [[lerp(.2, 1.6, raise), lerp(.3, -1.2, raise)], [lerp(.1, 1.7, raise), lerp(.25, -1.3, raise)]], bow: .02 + .03 * raise + .01 * Math.sin(t * 1.4) });
    person(c, { x: 250, y: 300, h: 350, dir: -1, arms: [[.1, .25], [.15, .3]], bow: .08 + .02 * Math.sin(t * 1.1) });
    c.fillRect(-2400, 300, 4800, 400);
  } });
  layer({ z: .28, shadow: .5, sd: 1.3, paint: c => {
    const cr = t > 50.4 ? back(seg(t, 50.4, 50.65), 2.8) : 0;
    c.fillStyle = MAD.near; c.fillRect(560, -80, 300, 600); c.fillRect(548, -94, 324, 16);
    hudhud(c, { x: 640, y: -138 - 2 * Math.abs(Math.sin(t * 2.4)), s: .7, dir: -1, ph: .3, fa: 0, perch: true, crest: cr, tilt: .05 * Math.sin(t * 1.7) });
  } });
  layer({ z: 0, col: '#020820', trans: .02, sd: 1.2, paint: c => { c.fillRect(-4000, 430, 8000, 600); } });
  bloom(.4 + .6 * lt);
}

// I — Uways goes back among ordinary people
function crowd(t) {
  const u = eio(seg(t, 53.6, 58.8));
  cam = { x: lerp(0, -380, u), y: lerp(-30, 0, u), zoom: lerp(1.28, .96, u), rot: 0 }; const [hx, hy] = hand(t); cam.x += hx; cam.y += hy;
  LIGHT = { ...toScreenL(.6, -300, -100), r: 1400, amt: 1, col: '#ffcd45' };
  layer({ z: 1, shadow: 0, rim: false, flush: true, paint: c => { sky(c, NIGHT.sky0, NIGHT.sky1, -600, 400); stars(c, 60, 81, -2000, 2000, -700, -100, t); moon(c, -700, -420, 60); } });
  layer({ z: .7, col: MAD.far, trans: .8, paint: c => { for (let i = 0; i < 12; i++) flatHouse(c, -2200 + i * 330, 220, 230, 140 + 70 * hash(i + 13), hash(i + 90) > .25 ? 1 : 0); for (let i = 0; i < 5; i++) palm(c, -1800 + i * 800, 220, 280, 0, t, i + 60); } });
  layer({ z: .4, col: '#040b2c', shadow: .6, sd: 1.3, paint: c => {
    c.fillRect(-3000, 300, 6000, 400);
    for (let i = 0; i < 11; i++) { const x = -1500 + i * 210 + 50 * hash(i + 4), sp = (hash(i + 8) - .5) * 70, k = hash(i + 2) > .5 ? 'woman' : 'man';
      person(c, { x: x + sp * (t - 54), y: 300, h: 260 + 70 * hash(i + 6), dir: sp > 0 ? 1 : -1, walk: Math.abs(sp) > 15 ? t * 1.1 + i : null, kind: k, arms: [[.15, .3], [-.1, .25]] }); }
    const wx = lerp(-240, -980, eio(seg(t, 54.6, 58.6)));
    person(c, { x: wx, y: 300, h: 330, dir: -1, walk: t > 54.6 && t < 58.6 ? t * 1.25 : null, arms: [[.15 + .2 * Math.sin(t * 3.9), .3], [-.15 - .2 * Math.sin(t * 3.9), .25]] });
    person(c, { x: 260, y: 300, h: 350, dir: -1, arms: [[.1, .25], [.15, .3]], bow: .06 });
  } });
  layer({ z: .3, shadow: .5, sd: 1.3, paint: c => { const v = seg(t, 57.4, 58.8); if (v <= 0 || v >= 1) return; const p = eio(v); hudhud(c, { x: lerp(500, -600, p), y: lerp(-80, -700, p), s: .7, dir: -1, ph: t * 3.6, fa: 1, crest: .2 }); } });
  layer({ z: 0, col: '#020820', trans: .02, sd: 1.2, paint: c => { c.fillRect(-4000, 430, 8000, 600); } });
  bloom();
}

// K — the title
function title(tq) {
  const t = tq - TOFF, u = seg(t, 68.2, 74);
  cam = { x: lerp(0, -60, u), y: lerp(0, -20, u), zoom: lerp(1.0, 1.06, u), rot: 0 }; const [hx, hy] = hand(t); cam.x += hx; cam.y += hy;
  const off = 1 - ss(seg(t, 74.6, 75.4));
  LIGHT = { ...toScreenL(.9, 0, -120), r: 1200, amt: off, col: '#ffcd45' };
  layer({ z: 1, shadow: 0, rim: false, flush: true, paint: c => { sky(c, NIGHT.sky0, NIGHT.sky1, -650, 450); stars(c, 90, 91, -2000, 2000, -700, 200, t); moon(c, 0, -120, 300, off); } });
  layer({ z: .6, col: NIGHT.far, trans: .8, paint: c => { cloud(c, -700 + u * 80, 330, 1.6); cloud(c, 760 - u * 70, 360, 1.8); } });
  layer({ z: .15, screen: true, shadow: .55, sd: 1.5, paint: c => {
    c.save(); c.translate(W / 2, 0); c.rotate(-.01);
    const lp = seg(t, 68.4, 68.85); if (lp > 0) logoBadge(c, 0, 430, back(lp, 2.6) * .95, .02 * Math.sin(t * 2));
    if (lp >= 1) TXT.push({ id: 'title', text: 'حكايات هدهود', x0: W / 2 - 430, y0: 345, x1: W / 2 + 430, y1: 515 });
    c.restore(); c.save(); c.translate(W / 2 + 40, 0); c.rotate(.008);
    strip(c, 0, 615, 760, 108, 'الحلقة ١ · أُوَيس القَرَني', seg(t, 69.0, 69.7), 62, 'subtitle');
    c.restore();
    const p = seg(t, 69.6, 70.6);
    hudhud(c, { x: lerp(W * .1, W * .78, eio(p)) , y: lerp(860, 290, eio(p)) + 8 * Math.sin(t * 2), s: .8, dir: 1, ph: t * 3.2, fa: p < 1 ? 1 : 0, perch: p >= 1, crest: p >= 1 ? back(seg(t, 70.6, 70.9), 2.5) : .3 });
  } });
  layer({ z: 0, col: NIGHT.front, trans: .03, paint: c => { ridge(c, -3000, 3000, 470, 50, 7.7, .003); } });
  bloom(off);
}

// Q — explorer's quiz: two paper cards, a 3-2-1, the answer lights up
const TOFF = 10.4;
function card(c, cx, cy, w, h, text, pop, glowA, dim) {
  c.save(); c.translate(cx, cy); const k = .2 + .8 * back(clamp(pop, 0, 1), 2.2); c.scale(k, k); c.globalAlpha = clamp(pop * 3, 0, 1);
  c.fillStyle = mix(CREAM, '#6d7fb8', dim); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 26); c.fill();
  c.fillStyle = mix('#ffc21f', '#4a5c94', dim); c.beginPath(); c.roundRect(-w / 2, h / 2 - 16, w, 16, [0, 0, 26, 26]); c.fill();
  if (glowA > 0) { c.lineWidth = 10; c.strokeStyle = rgba('#ffd84a', glowA); c.beginPath(); c.roundRect(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16, 32); c.stroke(); }
  c.fillStyle = mix(INK, '#2a3466', dim); c.font = '700 92px Play'; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 0, 4);
  c.restore();
}
function quiz(t) {
  cam = { x: 0, y: 0, zoom: lerp(1, 1.06, seg(t, 68.2, 79.2)), rot: 0 }; const [hx, hy] = hand(t); cam.x += hx; cam.y += hy;
  LIGHT = { ...toScreenL(.9, 0, -150), r: 1300, amt: 1, col: '#ffcd45' };
  layer({ z: 1, shadow: 0, rim: false, flush: true, paint: c => { sky(c, NIGHT.sky0, NIGHT.sky1, -650, 450); stars(c, 90, 51, -2000, 2000, -700, 300, t); moon(c, 520, -330, 120); } });
  layer({ z: .6, col: NIGHT.far, trans: .8, paint: c => { cloud(c, -760 + t * 10, 380, 1.6); cloud(c, 760 - t * 9, 400, 1.8); } });
  const ans = seg(t, 75.4, 75.75);
  layer({ z: .15, screen: true, shadow: .55, sd: 1.5, paint: c => {
    c.save(); c.translate(W / 2, 0); c.rotate(-.012);
    strip(c, 0, 165, 1080, 128, 'من أين كان أُوَيس؟', seg(t, 68.6, 69.3), 76, 'quizq'); c.restore();
    const bob = k => 6 * Math.sin(t * 2.2 + k);
    card(c, W / 2 + 400, 560 + bob(0) - 26 * ans, 470, 250, 'اليَمَن', seg(t, 70.0, 70.5), ans * (.7 + .3 * Math.sin(t * 9)), 0);
    card(c, W / 2 - 400, 560 + bob(2), 470, 250, 'مِصر', seg(t, 70.4, 70.9), 0, ans * .75);
    // 3-2-1 badges
    [['٣', 72.7], ['٢', 73.5], ['١', 74.3]].forEach(([n, t0], i) => {
      const p = seg(t, t0, t0 + .3), out = seg(t, 75.2, 75.5); if (p <= 0 || out >= 1) return;
      c.save(); c.translate(W / 2 - (i - 1) * 120, 860); const k = back(p, 3) * (1 - out); c.scale(k, k);
      c.fillStyle = GOLD; circ(c, 0, 0, 46); c.fillStyle = '#06124a'; c.font = '700 62px Play'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 0, 2); c.restore();
    });
    // Hudhud between the cards: thinks (head tilt), then cheers
    const think = seg(t, 72.4, 75.3), cheer = seg(t, 75.4, 78.4);
    const jump = cheer > 0 ? Math.abs(Math.sin(cheer * Math.PI * 3)) * 60 * (1 - cheer) : 0;
    const arrive = eio(seg(t, 68.2, 69.4));
    hudhud(c, { x: lerp(-200, W / 2 - 10, arrive), y: lerp(200, 650, arrive) - jump, s: 1.25, dir: 1, ph: t * 3.2, fa: arrive < 1 ? 1 : (cheer > 0 ? .6 : 0), perch: arrive >= 1 && cheer <= 0,
      crest: cheer > 0 ? back(seg(t, 75.4, 75.7), 3) : lerp(.2, .5, think), tilt: arrive < 1 ? .15 : -.12 * Math.sin(think * Math.PI * 4) * (think > 0 && think < 1 ? 1 : 0), blink: blinkAt(t, [70.9, 73.9, 76.8]) });
  } });
  if (ans > 0) { const [sx, sy] = [W / 2 + 400, 534]; glow(c => { c.save(); c.translate(sx, sy); for (let i = 0; i < 14; i++) { c.rotate(TAU / 14); c.fillRect(0, -9, 360 * eo(seg(t, 75.4, 76.2)), 18); } c.restore(); }, .5 * (1 - seg(t, 76.2, 77.4)), '#ffd84a'); }
  layer({ z: 0, col: NIGHT.front, trans: .03, paint: c => { ridge(c, -3000, 3000, 470, 50, 7.7, .003); } });
  bloom();
}
// ───────── INTRO: the show's 4-second sting (same every episode) ─────────
function logoBadge(c, x, y, k, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(k, k);
  c.fillStyle = '#06124a'; c.beginPath(); c.roundRect(-470, -105, 940, 210, 60); c.fill();
  c.fillStyle = '#ffc21f'; c.beginPath(); c.roundRect(-455, -92, 910, 184, 50); c.fill();
  c.font = '150px Logo'; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = 16; c.strokeStyle = '#fff6e2'; c.strokeText('حكايات هدهود', 0, 12);
  c.fillStyle = '#0d2672'; c.fillText('حكايات هدهود', 0, 12);
  c.restore();
}
const IH = () => [W / 2, H * .43];
function intro(t) {
  T = t; cam = { x: 0, y: 0, zoom: 1, rot: 0 }; LIGHT = { x: W / 2, y: H * .42, r: 1100, amt: 1, col: '#ffd24a' };
  const rays = eo(seg(t, 0, .8));
  layer({ z: 1, screen: true, shadow: 0, rim: false, paint: c => {
    const g = c.createRadialGradient(W / 2, H * .45, 0, W / 2, H * .45, W * .7); g.addColorStop(0, '#2f74e6'); g.addColorStop(.55, '#1648c0'); g.addColorStop(1, '#06124a');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, H * .45); c.rotate(t * .35); c.fillStyle = 'rgba(255,214,74,.16)';
    for (let i = 0; i < 16; i++) { c.rotate(TAU / 16); c.beginPath(); c.moveTo(0, 0); c.lineTo(1500 * rays, -95 * rays); c.lineTo(1500 * rays, 95 * rays); c.closePath(); c.fill(); }
    c.restore();
    stars(c, 60, 21, 0, W, 0, H * .9, t);
  } });
  // paper clouds slide in from both sides
  const cl = eio(seg(t, .05, .75));
  layer({ z: .5, screen: true, col: '#3d86ff', trans: .6, shadow: .5, paint: c => { cloud(c, lerp(-500, 230, cl), H * .86, 1.7); cloud(c, lerp(W + 500, W - 250, cl), H * .9, 1.9); } });
  const [cx, cy] = IH(), fin = eio(seg(t, 0, .95)), land = t >= .95;
  layer({ z: .1, screen: true, shadow: .55, sd: 1.8, paint: c => {
    // logo badge
    const lp = seg(t, 1.2, 1.6), k = back(lp, 2.6);
    if (lp > 0) {
      logoBadge(c, W / 2, H * .74, k, -.025 + .02 * Math.sin(t * 2));
      if (lp >= 1) TXT.push({ id: 'logo', text: 'حكايات هدهود', x0: W / 2 - 455, y0: H * .74 - 92, x1: W / 2 + 455, y1: H * .74 + 92 });
    }
    c.save(); c.translate(W / 2, 0); c.rotate(.015);
    strip(c, 0, H * .74 + 150, 520, 74, 'مع هدهود المستكشف', seg(t, 1.75, 2.15), 44, 'tag'); c.restore();
    // Hudhud swoops in on an arc and lands; crest pops; blinks
    const x = lerp(-250, cx, fin), y = lerp(H + 150, cy, fin) - Math.sin(fin * Math.PI) * 260, bounce = land ? Math.sin(seg(t, .95, 1.25) * Math.PI) * 18 : 0;
    hudhud(c, { x, y: y + bounce, s: lerp(1.2, 2.6, fin), dir: 1, ph: t * 4.2, fa: land ? 0 : 1, perch: land, tt: t,
      crest: land ? back(seg(t, 1.0, 1.25), 3.2) - .25 * Math.sin(seg(t, 3.0, 3.25) * Math.PI) : .2, tilt: land ? -.08 * Math.sin(seg(t, 2.2, 2.9) * TAU) : -.3 * (1 - fin), blink: blinkAt(t, [2.55]) });
  } });
  // sparkle ring when the crest pops
  const sp = seg(t, 1.0, 1.7);
  if (sp > 0 && sp < 1) { curM = [1, 0, 0, 1, 0, 0]; glow(c => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .2, r = 160 + 260 * eo(sp); c.beginPath(); c.arc(cx + 60 + Math.cos(a) * r, cy - 90 + Math.sin(a) * r * .8, 12 * (1 - sp), 0, TAU); c.fill(); } }, 1, '#fff0a0'); }
  bloom();
  // iris closes on Hudhud's head
  const ir = eio(seg(t, 3.45, INTRO - .05));
  if (ir > 0) { const r = lerp(Math.hypot(W, H), 0, ir); OUT.save(); OUT.fillStyle = '#000'; OUT.beginPath(); OUT.rect(0, 0, W, H); OUT.arc(cx + 70, cy - 60, Math.max(r, .1), 0, TAU, true); OUT.fill('evenodd'); OUT.restore(); }
}
const INTRO_EV = [{ t: 0, type: 'riser' }, { t: .62, type: 'whoosh', v: .7 }, { t: .95, type: 'land' }, { t: 1.0, type: 'jingle' }, { t: 1.02, type: 'crest', v: 1 },
  { t: 1.22, type: 'pop' }, { t: 1.75, type: 'strip', v: .7 }, { t: 2.5, type: 'chirp' }, { t: 3.45, type: 'iris' }];
for (let t = 0, prev = 0; t < .95; t += 1 / 240) { const f = (t * 4.2) % 1; if (prev < .25 && f >= .25) INTRO_EV.push({ t: +t.toFixed(3), type: 'flap', v: 1 }); prev = f; }
const blinkAt = (t, ts) => ts.reduce((b, t0) => Math.max(b, 1 - Math.abs(t - t0) / .09), 0);

// shot schedule (t0, t1, draw, fade-in)
shot(0, 5.9, t => twoWindows(t, false), 0);
shot(5.6, 9.45, hudArrive, .3);
shot(9.05, 14.5, yemenTravel, .4);
shot(14.2, 24.9, uwaysWindow, .5);
shot(24.4, 37.7, madinah, .6);
shot(37.2, 42.4, mapShot, .5);
shot(42.0, 46.2, caravan, .5);
shot(45.8, 49.8, gate, .5);
shot(49.6, 54.0, meeting, .25);
shot(53.6, 58.9, crowd, .5);
shot(58.6, 68.6, t => twoWindows(t, true), .6);
shot(68.2, 79.2, quiz, .5);
shot(78.6, 85.8, title, .5);

// ───────── subtitles ─────────
function cues() {
  const ids = Object.keys(VON), out = [];
  ids.forEach((id, i) => {
    if (SUB_SKIP.has(id) || !DURV[id]) return;
    const t0 = VON[id] - .12, next = i + 1 < ids.length ? VON[ids[i + 1]] - .15 : DUR;
    const t1 = Math.min(next, Math.max(VON[id] + DURV[id] + .6, t0 + 1.8));
    out.push({ id, t0, t1, text: LINES.find(l => l.id === id).text });
  });
  return out;
}
let CUES = [];
function subtitles(t) {
  for (const q of CUES) {
    if (t < q.t0 - .15 || t > q.t1 + .15) continue;
    const a = Math.min(ss(seg(t, q.t0 - .15, q.t0 + .05)), 1 - ss(seg(t, q.t1 - .05, q.t1 + .15)));
    const c = OUT; c.save(); c.globalAlpha = a; c.font = '800 52px Round'; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    const w = c.measureText(q.text).width;
    const g = c.createLinearGradient(0, H - 150, 0, H); g.addColorStop(0, 'rgba(2,6,24,0)'); g.addColorStop(.5, 'rgba(2,6,24,.55)'); g.addColorStop(1, 'rgba(2,6,24,.55)');
    c.fillStyle = g; c.fillRect(W / 2 - w / 2 - 60, H - 150, w + 120, 150);
    c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = 10; c.shadowOffsetY = 2;
    c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = '#06124a'; c.strokeText(q.text, W / 2, H - 58); c.shadowColor = 'transparent'; c.fillStyle = '#ffffff'; c.fillText(q.text, W / 2, H - 58); c.restore();
  }
}

// ───────── frame ─────────
function vignette() {
  const g = OUT.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * 1.0);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,2,14,.55)'); OUT.fillStyle = g; OUT.fillRect(0, 0, W, H);
}
function drawShot(s, t) { Gx.clearRect(0, 0, W / Q, H / Q); s.f(t); }
window.DUR = DUR;
window.render = tn => {
  TXT = [];
  if (tn < INTRO) { OUT = MAIN; MAIN.setTransform(1, 0, 0, 1, 0, 0); MAIN.fillStyle = '#000'; MAIN.fillRect(0, 0, W, H); Gx.clearRect(0, 0, W / Q, H / Q); intro(tn); OUT = MAIN; vignette(); return; }
  const t = warp(tn - INTRO); T = t;
  const act = SHOTS.filter(s => t >= s.t0 && t < s.t1);
  OUT = MAIN; MAIN.setTransform(1, 0, 0, 1, 0, 0); MAIN.globalAlpha = 1; MAIN.fillStyle = '#000'; MAIN.fillRect(0, 0, W, H);
  act.forEach((s, i) => {
    const a = i === 0 ? 1 : ss(seg(t, s.t0, s.t0 + s.fadeIn));
    if (a >= 1 || i === 0) { OUT = MAIN; if (i > 0) TXT = []; drawShot(s, t); }
    else { OUT = BUFx; BUFx.clearRect(0, 0, W, H); const keep = TXT; drawShot(s, t); TXT = a > .5 ? TXT.slice(keep.length) : keep; OUT = MAIN; MAIN.globalAlpha = a; MAIN.drawImage(BUF, 0, 0); MAIN.globalAlpha = 1; }
  });
  OUT = MAIN; vignette(); subtitles(tn);
};
window.TEXTS = t => { window.render(t); return TXT; };

// ───────── sound events (for the mixer) ─────────
function hudEvents() {
  const ev = [];
  const tracks = [   // [t0, t1, phase(t), flapAmount(t)]
    [5.6, 7.3, t => t * (t > 6.05 ? 2.6 : 3.4), () => 1], [7.3, 9.2, t => t * 3.4, () => 1],
    [9.05, 14.4, t => t * 3.2, () => 1], [14.2, 15.4, t => t * 3.3, () => 1], [21.6, 24.6, t => t * 3.3, () => 1],
    [24.6, 30.2, t => t * 3.1, () => 1], [42.0, 46.1, t => t * 3.1, () => 1], [57.4, 58.8, t => t * 3.6, () => 1],
    [61.6, 64.3, t => t * 3.1, () => 1], [80.0, 81.0, t => t * 3.2, () => 1], [68.2, 69.4, t => t * 3.2, () => 1], [75.4, 78.4, t => t * 3.2, () => 1], [38.3, 40.6, t => t * 4, () => 1]];
  for (const [a, b, ph] of tracks) { let prev = null; for (let t = a; t < b; t += 1 / 240) { const f = ph(t) % 1; if (prev !== null && prev < .25 && f >= .25) ev.push({ t: +t.toFixed(3), type: 'flap', v: .8 }); prev = f; } }
  return ev;
}
function lightEvents() {   // windows switching on while we travel over Yemen
  const ev = [];
  const sample = (fn, a, b, type) => { let prev = 0; for (let t = a; t < b; t += 1 / 60) { const v = fn(t); if (prev < .5 && v >= .5) ev.push({ t: +t.toFixed(3), type }); prev = v; } };
  for (let i = 0; i < 7; i++) { const x = 400 - i * 380 - 90 * hash(i); sample(t => { cam = { x: C1x(t), y: -20, zoom: 1, rot: 0 }; return seg(houseScreenX(x, .55, t), 380, 520); }, 9.05, 14.5, 'lighton'); }
  for (let i = 0; i < 5; i++) { const x = -200 - i * 560 - 120 * hash(i + 20); sample(t => { cam = { x: C1x(t), y: -20, zoom: 1, rot: 0 }; return seg(houseScreenX(x, .3, t), 300, 480); }, 9.05, 14.5, 'lighton'); }
  return ev;
}
const FIXED = [
  { t: .05, type: 'lampon' }, { t: 3.5, type: 'slide', v: .9 }, { t: 6.12, type: 'crest' }, { t: 7.5, type: 'dive' }, { t: 8.6, type: 'wipe' },
  { t: 11.7, type: 'strip' }, { t: 14.3, type: 'whoosh', v: .5 }, { t: 15.35, type: 'land' }, { t: 17.0, type: 'crest', v: .6 }, { t: 17.9, type: 'pour', d: 1.6 }, { t: 19.7, type: 'tap' },
  { t: 21.6, type: 'takeoff' }, { t: 21.5, type: 'whoosh', v: .7 }, { t: 30.2, type: 'land' }, { t: 30.45, type: 'strip' }, { t: 30.5, type: 'crest', v: .6 }, { t: 32.75, type: 'strip' },
  { t: 37.3, type: 'slide', v: .8 }, { t: 38.15, type: 'pin' }, { t: 38.3, type: 'route', d: 2.3 }, { t: 38.5, type: 'pin' }, { t: 39.65, type: 'strip' }, { t: 40.6, type: 'crest', v: .6 },
  { t: 46.35, type: 'strip' }, { t: 49.0, type: 'lampoff' }, { t: 50.38, type: 'burst' }, { t: 50.4, type: 'crest', v: .7 }, { t: 52.3, type: 'cloth' },
  { t: 60.9, type: 'thread', d: 1.7 }, { t: 64.3, type: 'land' }, { t: 68.3, type: 'whoosh', v: .6 }, { t: 68.6, type: 'strip', v: 1 }, { t: 69.4, type: 'land' }, { t: 70.0, type: 'pop' }, { t: 70.4, type: 'pop' },
  { t: 72.7, type: 'tick' }, { t: 73.5, type: 'tick' }, { t: 74.3, type: 'tick' }, { t: 75.4, type: 'correct' }, { t: 75.42, type: 'crest', v: 1 },
  { t: 78.6, type: 'whoosh', v: .5 }, { t: 78.8, type: 'pop' }, { t: 79.4, type: 'strip' }, { t: 81.0, type: 'land' }, { t: 81.02, type: 'crest', v: .7 }, { t: 85.0, type: 'lampoff' }];
const BEDS = [   // ambience: [type, t0, t1]
  ['wind', 0, 9.4], ['crickets', 8.6, 24.9], ['wind', 9.0, 24.9], ['palms', 24.0, 37.7], ['murmur', 24.6, 37.7], ['paper', 37.2, 42.3],
  ['desert', 41.6, 49.4], ['murmur', 45.8, 49.2], ['night', 50.4, 54.0], ['murmur', 53.6, 58.9], ['wind', 58.6, 64.6], ['wind', 65.3, 68.6], ['crickets', 68.2, 85.8]];
function stepEvents() {
  const ev = [];
  for (let t = 42.0; t < 49.4; t += 1 / 0.62 / 4) ev.push({ t: +t.toFixed(3), type: 'camel' });
  for (let t = 42.0; t < 46.2; t += 1 / 1.24) ev.push({ t: +t.toFixed(3), type: 'step', v: .6 });
  for (let t = 54.6; t < 58.6; t += 1 / 1.25) ev.push({ t: +t.toFixed(3), type: 'step', v: lerp(.8, .3, seg(t, 54.6, 58.6)) });
  return ev;
}

// ───────── load ─────────
(async () => {
  DURV = await (await fetch('voice/dur.json')).json();
  LINES = await (await fetch('voice/lines.json')).json();
  const TM = await (await fetch('voice/timing.json')).json();
  WARP = TM.warp; VON = TM.starts; DUR = TM.dur; INTRO = TM.intro ?? 0; window.DUR = DUR;
  CUES = cues();
  await Promise.all([document.fonts.load('60px Logo', 'هدهود'), document.fonts.load('700 60px Play', 'هدهود'), document.fonts.load('800 52px Round', 'أويس')]);
  await document.fonts.ready;
  const keepCam = cam;
  window.EV = [...FIXED, ...hudEvents(), ...lightEvents(), ...stepEvents(),
    ...BEDS.map(([type, t0, t1]) => ({ t: t0, type: 'bed', bed: type, t1 })),
  ].map(e => ({ ...e, t: +(unwarp(e.t) + INTRO).toFixed(3), ...(e.t1 != null ? { t1: +(unwarp(e.t1) + INTRO).toFixed(3) } : {}) }))
   .concat(INTRO_EV)
   .concat(Object.entries(VON).map(([id, t]) => ({ t, type: 'voice', id }))).sort((a, b) => a.t - b.t);
  window.CUES = CUES;
  cam = keepCam;
  window.READY = true;
})();

// ───────── character sheet: window.sheet() draws Hudhud's model sheet on the main canvas ─────────
window.sheet = () => {
  const c = MAIN; c.setTransform(1, 0, 0, 1, 0, 0); T = 1.3;
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1f5ae0'); g.addColorStop(1, '#06124a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,214,74,.08)'; c.save(); c.translate(W * .3, H * .55); for (let i = 0; i < 16; i++) { c.rotate(TAU / 16); c.beginPath(); c.moveTo(0, 0); c.lineTo(1600, -90); c.lineTo(1600, 90); c.fill(); } c.restore();
  c.globalAlpha = .05; c.fillStyle = grainPat; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
  logoBadge(c, W - 470, 120, .62, -.02);
  c.font = '700 64px Play'; c.direction = 'rtl'; c.textAlign = 'right'; c.fillStyle = '#fff0c8'; c.fillText('هدهود المستكشف', W - 90, 300);
  c.font = '600 32px Round'; c.fillStyle = '#ffd84a';
  ['طائر الهدهد · دليل الأطفال في كل حكاية', 'تاجه يتفتّح حين يكتشف شيئًا جديدًا', 'وشاحه الأزرق والذهبي: ألوان القناة', 'عبارته: «هيّا نطير!»'].forEach((l, i) => c.fillText('• ' + l, W - 90, 370 + i * 54));
  const shadow = (x, y, w) => { c.fillStyle = 'rgba(0,0,20,.35)'; c.beginPath(); c.ellipse(x, y, w, w * .16, 0, 0, TAU); c.fill(); };
  const pose = (x, y, s, st, label) => { hudhud(c, { x, y, s, dir: 1, ph: .3, fa: 0, crest: .2, perch: true, tt: 1.3, ...st }); c.font = '700 34px Play'; c.textAlign = 'center'; c.fillStyle = '#fff0c8'; c.fillText(label, x + 10, y + 110); };
  shadow(470, 640, 210); pose(450, 540, 3.4, { crest: 1 }, '');
  c.font = '700 40px Play'; c.textAlign = 'center'; c.fillStyle = '#fff0c8'; c.fillText('التاج مفتوح', 470, 735);
  shadow(330, 935, 90); pose(310, 890, 1.5, { crest: .05 }, 'هادئ');
  pose(680, 860, 1.5, { fa: 1, ph: .05, perch: false, tilt: -.15, crest: .5 }, 'يطير');
  shadow(1030, 935, 90); pose(1010, 880, 1.5, { blink: 1, crest: 1, tilt: -.2 }, 'يغمز');
  // palette
  [['#f2831a', 'ريش'], ['#ffa418', 'تاج'], ['#1f5ae0', 'وشاح'], ['#ffc21f', 'ذهبي'], ['#0d2672', 'ليل'], ['#fff0c8', 'ورق']].forEach(([col, n], i) => {
    const x = W - 130 - i * 112, y = 760; c.fillStyle = '#06124a'; c.beginPath(); c.arc(x, y, 46, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, y, 40, 0, TAU); c.fill();
    c.font = '600 26px Round'; c.textAlign = 'center'; c.fillStyle = '#fff0c8'; c.fillText(n, x, y + 88);
  });
  c.font = '700 30px Play'; c.textAlign = 'right'; c.fillStyle = 'rgba(255,240,200,.7)'; c.fillText('ألوان حكايات هدهود', W - 90, 680);
};
