// Realistic Yemeni highland village kit: Sana'a-type tower houses (stone base, fired brick, white gypsum), date palms,
// terraced mountains, dusty ground, real sky. Everything procedural (canvas textures + normal maps), real units (metres).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry, TAU } from '/core/lib.js';

export const PPM = 96;                                   // facade texture pixels per metre
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(4, Math.round(w)); c.height = Math.max(4, Math.round(h)); return c; };
const lerp = (a, b, t) => a + (b - a) * t;
const hex = (c, k = 1, j = 0) => { const n = parseInt(c.slice(1), 16); const f = v => Math.max(0, Math.min(255, Math.round(v * k + j))); return `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`; };
const gray = v => `rgb(${v | 0},${v | 0},${v | 0})`;

export function normalFromHeight(hc, strength = 3) {
  const w = hc.width, h = hc.height, s = hc.getContext('2d').getImageData(0, 0, w, h).data, o = new ImageData(w, h), d = o.data;
  const H = (x, y) => s[((((y + h) % h) * w + ((x + w) % w)) << 2)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = -(H(x + 1, y) - H(x - 1, y)) / 255 * strength, ny = (H(x, y + 1) - H(x, y - 1)) / 255 * strength, l = Math.hypot(nx, ny, 1), i = (y * w + x) << 2;
    d[i] = (nx / l * .5 + .5) * 255; d[i + 1] = (ny / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255;
  }
  const c = cv(w, h); c.getContext('2d').putImageData(o, 0, 0); return c;
}
function grain(c, amt = 14, seed = 1) {      // fine per-pixel grain + a little low-frequency mottling
  const x = c.getContext('2d'), im = x.getImageData(0, 0, c.width, c.height), d = im.data, R = mulberry(seed);
  for (let i = 0; i < d.length; i += 4) { const g = (R() - .5) * amt; d[i] += g; d[i + 1] += g; d[i + 2] += g * .9; }
  x.putImageData(im, 0, 0);
}
function blotches(x, w, h, n, R, dark = .1, light = .06) {
  for (let i = 0; i < n; i++) { const px = R() * w, py = R() * h, r = (.4 + R() * 1.8) * PPM, g = x.createRadialGradient(px, py, 0, px, py, r), dk = R() < .6;
    g.addColorStop(0, dk ? `rgba(50,32,18,${dark * R()})` : `rgba(255,240,215,${light * R()})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
}
export function tex(c, srgb = true, rep = [1, 1]) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; }

// —— masonry painters (colour ctx a, height ctx b, rect in px) ——
function stones(a, b, x0, y0, x1, y1, R, pal = ['#4f453d', '#5e5247', '#6f604f', '#3f3832', '#7d6b56', '#665a4c', '#8a7660']) {
  // rough coursed rubble: irregular polygons, uneven courses, deep dark joints, chips and lichen-free dust
  a.fillStyle = '#6b5d4e'; a.fillRect(x0, y0, x1 - x0, y1 - y0); b.fillStyle = gray(20); b.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let y = y1; y > y0 - PPM;) { const ch = (.18 + R() * .26) * PPM; let x = x0 - R() * .6 * PPM;
    while (x < x1) { const bw = (.22 + R() * .55) * PPM, c = pal[(R() * pal.length) | 0], k = .8 + R() * .45, j = () => (R() - .5) * 7, m = 3 + R() * 3;
      const pts = [[x + m + j(), y - m + j()], [x + bw * .5 + j(), y - m * .6 + j()], [x + bw - m + j(), y - m + j()], [x + bw - m * .6 + j(), y - ch * .5 + j()], [x + bw - m + j(), y - ch + m + j()], [x + bw * .45 + j(), y - ch + m * .6 + j()], [x + m + j(), y - ch + m + j()], [x + m * .6 + j(), y - ch * .5 + j()]];
      const path = c2 => { c2.beginPath(); pts.forEach(([px, py], i) => i ? c2.lineTo(px, py) : c2.moveTo(px, py)); c2.closePath(); };
      a.fillStyle = hex(c, k); path(a); a.fill();
      const g = a.createLinearGradient(x, y - ch, x + bw * .3, y); g.addColorStop(0, 'rgba(255,235,205,.16)'); g.addColorStop(1, 'rgba(15,8,2,.28)'); a.fillStyle = g; a.fill();
      const hb = b.createRadialGradient(x + bw / 2, y - ch / 2, 0, x + bw / 2, y - ch / 2, Math.max(bw, ch) * .6); hb.addColorStop(0, gray(200 + R() * 55)); hb.addColorStop(1, gray(110)); b.fillStyle = hb; path(b); b.fill();
      for (let k2 = 0; k2 < 14; k2++) { a.fillStyle = `rgba(${R() < .5 ? '20,12,6' : '235,225,205'},${.18 * R()})`; a.beginPath(); a.arc(x + R() * bw, y - R() * ch, .5 + R() * 2.5, 0, TAU); a.fill(); }
      if (R() < .25) { b.fillStyle = gray(60); b.beginPath(); b.arc(x + R() * bw, y - R() * ch, 3 + R() * 6, 0, TAU); b.fill(); }
      x += bw; }
    y -= ch; }
}
function bricks(a, b, x0, y0, x1, y1, R, base = '#93603f') {
  a.fillStyle = '#c2a582'; a.fillRect(x0, y0, x1 - x0, y1 - y0); b.fillStyle = gray(80); b.fillRect(x0, y0, x1 - x0, y1 - y0);
  const bh = .075 * PPM, bw = .24 * PPM; let row = 0;
  for (let y = y1; y > y0; y -= bh, row++) for (let x = x0 - (row % 2) * bw / 2; x < x1; x += bw) {
    const k = .78 + R() * .36; a.fillStyle = hex(base, k, (R() - .5) * 10); a.fillRect(x + 1, y - bh + 1, bw - 2, bh - 2);
    b.fillStyle = gray(170 + R() * 50); b.fillRect(x + 1, y - bh + 1, bw - 2, bh - 2);
  }
}
function mud(a, b, x0, y0, x1, y1, R, base = '#a9805a') {
  a.fillStyle = base; a.fillRect(x0, y0, x1 - x0, y1 - y0); b.fillStyle = gray(150); b.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let i = 0; i < (x1 - x0) * (y1 - y0) / 900; i++) { const px = lerp(x0, x1, R()), py = lerp(y0, y1, R()), r = 6 + R() * 26;
    a.fillStyle = `rgba(${R() < .5 ? '70,45,25' : '220,190,150'},${.07 * R()})`; a.beginPath(); a.ellipse(px, py, r * 1.6, r, 0, 0, TAU); a.fill();
    b.fillStyle = gray(120 + R() * 70); b.globalAlpha = .25; b.beginPath(); b.ellipse(px, py, r * 1.6, r, 0, 0, TAU); b.fill(); b.globalAlpha = 1; }
}
const GYP = '#efe9dc';
function gypsumBand(a, b, x0, x1, y, h, brickCol, R) {   // white frieze with a row of brick-coloured diamonds / triangles
  a.fillStyle = GYP; a.fillRect(x0, y - h, x1 - x0, h); b.fillStyle = gray(235); b.fillRect(x0, y - h, x1 - x0, h);
  const s = h * .55, kind = R() < .5;
  for (let x = x0 + s; x < x1 - s; x += s * 1.25) { a.fillStyle = hex(brickCol, .8); b.fillStyle = gray(120); a.beginPath(); b.beginPath();
    for (const c of [a, b]) { if (kind) { c.moveTo(x, y - h / 2 - s / 2); c.lineTo(x + s / 2, y - h / 2); c.lineTo(x, y - h / 2 + s / 2); c.lineTo(x - s / 2, y - h / 2); } else { c.moveTo(x - s / 2, y - h * .2); c.lineTo(x + s / 2, y - h * .2); c.lineTo(x, y - h * .8); } c.closePath(); c.fill(); } }
  a.fillStyle = 'rgba(0,0,0,.18)'; a.fillRect(x0, y - 2, x1 - x0, 2);
}
function windowAt(a, b, cx, yBot, w, h, R, opts = {}) {   // white-framed window, wooden shutters, qamariya fan-light
  const f = .13 * PPM, r = w / 2, top = yBot - h;
  // outer gypsum frame with zig-zag edge
  a.fillStyle = GYP; b.fillStyle = gray(240);
  for (const c of [a, b]) { c.beginPath(); c.moveTo(cx - r - f, yBot + f); c.lineTo(cx - r - f, top); c.arc(cx, top, r + f, Math.PI, 0); c.lineTo(cx + r + f, yBot + f); c.closePath(); c.fill(); }
  a.fillStyle = 'rgba(150,120,90,.55)'; for (let i = 0; i < (h + r) / 9; i++) { a.beginPath(); a.arc(cx - r - f * .5, yBot - i * 9, 1.6, 0, TAU); a.fill(); a.beginPath(); a.arc(cx + r + f * .5, yBot - i * 9, 1.6, 0, TAU); a.fill(); }
  // shutters
  a.fillStyle = hex(opts.wood ?? '#4a2f1d', .9 + R() * .2); a.fillRect(cx - r, top, w, h); b.fillStyle = gray(40); b.fillRect(cx - r, top, w, h);
  a.strokeStyle = 'rgba(20,10,4,.6)'; a.lineWidth = 2; a.strokeRect(cx - r + 3, top + 3, w / 2 - 5, h - 6); a.strokeRect(cx + 2, top + 3, w / 2 - 5, h - 6);
  b.strokeStyle = gray(70); b.lineWidth = 3; b.strokeRect(cx - r + 5, top + 5, w / 2 - 9, h - 10); b.strokeRect(cx + 4, top + 5, w / 2 - 9, h - 10);
  if (opts.open) { a.fillStyle = '#120a05'; a.fillRect(cx - r * .9, top + 4, w * .9, h - 8); }
  // qamariya: alabaster/coloured glass in a gypsum lattice
  const glass = ['#d8c8a2', '#c7524a', '#3f72b8', '#d8a838', '#5c9a5a', '#e9e0c8'];
  a.save(); a.beginPath(); a.arc(cx, top - 2, r - 2, Math.PI, 0); a.closePath(); a.clip();
  const n = 7; for (let i = 0; i < n; i++) { a.fillStyle = glass[(i * 3 + (R() * 2 | 0)) % glass.length]; a.beginPath(); a.moveTo(cx, top); a.arc(cx, top, r, Math.PI + i * Math.PI / n, Math.PI + (i + 1) * Math.PI / n); a.closePath(); a.fill(); }
  a.strokeStyle = GYP; a.lineWidth = 3; for (let i = 1; i < n; i++) { const an = Math.PI + i * Math.PI / n; a.beginPath(); a.moveTo(cx, top); a.lineTo(cx + Math.cos(an) * r, top + Math.sin(an) * r); a.stroke(); }
  a.beginPath(); a.arc(cx, top, r * .45, Math.PI, 0); a.stroke(); a.restore();
  b.fillStyle = gray(90); b.beginPath(); b.arc(cx, top - 2, r - 2, Math.PI, 0); b.closePath(); b.fill();
  // sill + dirt streak
  a.fillStyle = GYP; a.fillRect(cx - r - f * 1.4, yBot + f * .6, w + f * 2.8, f * .7);
  const g = a.createLinearGradient(0, yBot + f, 0, yBot + 1.8 * PPM); g.addColorStop(0, 'rgba(45,28,14,.32)'); g.addColorStop(1, 'rgba(45,28,14,0)'); a.fillStyle = g; a.fillRect(cx - r * .8, yBot + f, w * .8, 1.8 * PPM);
}
function doorAt(a, b, cx, yBot, w, h, R) {
  const r = w / 2, top = yBot - h + r;
  a.fillStyle = '#d9cdb5'; b.fillStyle = gray(230);
  for (const c of [a, b]) { c.beginPath(); c.moveTo(cx - r - 14, yBot); c.lineTo(cx - r - 14, top); c.arc(cx, top, r + 14, Math.PI, 0); c.lineTo(cx + r + 14, yBot); c.fill(); }
  a.fillStyle = '#5a3a22'; b.fillStyle = gray(30);
  for (const c of [a, b]) { c.beginPath(); c.moveTo(cx - r, yBot); c.lineTo(cx - r, top); c.arc(cx, top, r, Math.PI, 0); c.lineTo(cx + r, yBot); c.fill(); }
  a.fillStyle = 'rgba(20,10,4,.5)'; for (let x = cx - r + 10; x < cx + r; x += 14) a.fillRect(x, top - r * .7, 2, yBot - top + r * .7);
  a.fillStyle = '#c9a24a'; for (let y = top; y < yBot - 10; y += 22) for (const x of [cx - r * .55, cx + r * .55]) { a.beginPath(); a.arc(x, y, 3, 0, TAU); a.fill(); }
}

// —— a facade texture set: { map, normal } for a wall wM × hM metres ——
export function facade(wM, hM, spec, seed) {
  const R = mulberry(seed), W = wM * PPM, H = hM * PPM, c = cv(W, H), hc = cv(W, H), a = c.getContext('2d'), b = hc.getContext('2d');
  const fh = spec.fh * PPM, sf = spec.stoneFloors, brickCol = spec.brick ?? '#93603f', stoneTop = H - sf * fh;
  stones(a, b, 0, stoneTop, W, H, R, spec.stonePal);
  if (spec.style === 'mud') mud(a, b, 0, 0, W, stoneTop, R, spec.mud); else bricks(a, b, 0, 0, W, stoneTop, R, brickCol);
  blotches(a, W, H, 60, R, .22, .1);
  for (let i = 0; i < W / 30; i++) { const x = R() * W, l = (1 + R() * 5) * PPM, g = a.createLinearGradient(0, 0, 0, l); g.addColorStop(0, 'rgba(40,26,14,.25)'); g.addColorStop(1, 'rgba(40,26,14,0)'); a.fillStyle = g; a.fillRect(x, .5 * PPM, 3 + R() * 10, l); }
  // top whitewash with drips
  const ww = .55 * PPM; a.fillStyle = GYP; a.fillRect(0, 0, W, ww); b.fillStyle = gray(230); b.fillRect(0, 0, W, ww);
  for (let x = 0; x < W; x += 6 + R() * 14) { const l = R() * .5 * PPM; a.fillStyle = `rgba(236,230,216,${.5 + R() * .4})`; a.fillRect(x, ww, 2 + R() * 4, l); }
  for (let f = 1; f <= spec.floors; f++) { const y = H - f * fh; if (f >= sf && f < spec.floors) gypsumBand(a, b, 0, W, y + .12 * PPM, .26 * PPM, brickCol, R); }
  const nW0 = Math.max(1, Math.floor(wM / 2.1));
  for (let f = 0; f < spec.floors; f++) { const yb = H - f * fh - .75 * PPM - (R() - .5) * .2 * PPM, nW = f === spec.floors - 1 ? nW0 : Math.max(1, nW0 - (R() < .35 ? 1 : 0)), skip = nW > 1 && R() < .25 ? (R() * nW | 0) : -1;
    for (let i = 0; i < nW; i++) { if (i === skip && f > 0) continue; const cx = (i + .5) / nW * W + (R() - .5) * .35 * PPM;
      if (f === 0) { if (spec.door && i === Math.floor(nW / 2)) doorAt(a, b, cx, H - 2, 1.15 * PPM, 2.3 * PPM, R);
        else { a.fillStyle = '#2a1c12'; a.fillRect(cx - 9, H - 1.9 * PPM, 18, 26); a.strokeStyle = GYP; a.lineWidth = 3; a.strokeRect(cx - 11, H - 1.9 * PPM - 2, 22, 30); } continue; }
      if (f < sf) { a.fillStyle = '#1e140c'; a.fillRect(cx - 14, yb - .9 * PPM, 28, 34); a.strokeStyle = GYP; a.lineWidth = 4; a.strokeRect(cx - 16, yb - .9 * PPM - 2, 32, 38); continue; }
      const top = f === spec.floors - 1;
      windowAt(a, b, cx, yb, (top ? .85 : .66) * PPM, (top ? 1.15 : .95) * PPM, R, { open: R() < .15 });
      if (!top && R() < .5) { windowAt(a, b, cx, yb - 1.35 * PPM, .26 * PPM, .0 * PPM, R); }
    }
  }
  // ground grime
  const g = a.createLinearGradient(0, H - .9 * PPM, 0, H); g.addColorStop(0, 'rgba(60,40,22,0)'); g.addColorStop(1, 'rgba(60,40,22,.45)'); a.fillStyle = g; a.fillRect(0, H - .9 * PPM, W, .9 * PPM);
  grain(c, 16, seed);
  return { map: tex(c), normal: tex(normalFromHeight(hc, 4), false) };
}

// —— Tower house: box with per-face facades, gypsum bands in relief, crenellated white parapet ——
const MATCACHE = new Map();
export function towerHouse(o = {}) {
  const seed = o.seed ?? 1, R = mulberry(seed * 13 + 1), floors = o.floors ?? 5, fh = 2.75, w = o.w ?? 6.5, d = o.d ?? 6, h = floors * fh + .55;
  const spec = { floors, fh, stoneFloors: o.stoneFloors ?? 2, style: o.style ?? 'brick', brick: o.brick, mud: o.mud, door: true };
  const key = JSON.stringify([w, d, floors, spec, seed]);
  let mats = MATCACHE.get(key);
  if (!mats) { const F = facade(w, h, spec, seed), S = facade(d, h, { ...spec, door: false }, seed + 50);
    const mk = t => new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(1.2, 1.2), roughness: .9 });
    const top = new THREE.MeshStandardMaterial({ color: '#d9d0bd', roughness: .95 });
    mats = [mk(S), mk(S), top, top, mk(F), mk(F)]; MATCACHE.set(key, mats); }
  const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats); body.position.y = h / 2; body.castShadow = body.receiveShadow = true; g.add(body);
  const white = new THREE.MeshStandardMaterial({ color: GYP, roughness: .85 });
  for (let f = spec.stoneFloors; f < floors; f++) { const bnd = new THREE.Mesh(new THREE.BoxGeometry(w + .08, .1, d + .08), white); bnd.position.y = f * fh - .02; bnd.castShadow = bnd.receiveShadow = true; g.add(bnd); }
  // parapet: low wall + crenellations + corner horns
  const par = [], pw = .14, ph = .45;
  for (const [sx, sz, L, rot] of [[0, d / 2, w, 0], [0, -d / 2, w, 0], [w / 2, 0, d, 1], [-w / 2, 0, d, 1]]) {
    const wall = new THREE.BoxGeometry(rot ? pw : L, ph, rot ? L : pw); wall.translate(sx - (rot ? Math.sign(sx) * pw / 2 : 0), h + ph / 2, sz - (rot ? 0 : Math.sign(sz) * pw / 2)); par.push(wall);
    const n = Math.floor(L / .62);
    for (let i = 0; i <= n; i++) { const u = -L / 2 + i * L / n, m = new THREE.ConeGeometry(.16, .42 + (i % n === 0 ? .35 : 0), 4); m.rotateY(Math.PI / 4); m.translate(rot ? sx - Math.sign(sx) * pw / 2 : u, h + ph + .2, rot ? u : sz - Math.sign(sz) * pw / 2); par.push(m); }
  }
  const pm = new THREE.Mesh(mergeGeometries(par.map(x => x.toNonIndexed())), white); pm.castShadow = pm.receiveShadow = true; g.add(pm);
  g.userData = { w, d, h };
  return g;
}

// —— date palm ——
let palmTrunkTex;
function trunkTex() {
  if (palmTrunkTex) return palmTrunkTex;
  const W = 256, H = 256, c = cv(W, H), hc = cv(W, H), a = c.getContext('2d'), b = hc.getContext('2d'), R = mulberry(5);
  a.fillStyle = '#5e4a36'; a.fillRect(0, 0, W, H); b.fillStyle = gray(60); b.fillRect(0, 0, W, H);
  const sx = 32, sy = 40;
  for (let row = -1; row < H / sy * 2 + 2; row++) for (let i = -1; i < W / sx + 1; i++) { const x = i * sx + (row % 2) * sx / 2, y = row * sy / 2;
    a.fillStyle = hex('#8c7254', .8 + R() * .35); b.fillStyle = gray(150 + R() * 80);
    for (const c2 of [a, b]) { c2.beginPath(); c2.moveTo(x, y - sy * .42); c2.lineTo(x + sx * .46, y); c2.lineTo(x, y + sy * .42); c2.lineTo(x - sx * .46, y); c2.closePath(); c2.fill(); }
    a.strokeStyle = 'rgba(30,18,8,.5)'; a.lineWidth = 2; a.beginPath(); a.moveTo(x - sx * .46, y); a.lineTo(x, y + sy * .42); a.lineTo(x + sx * .46, y); a.stroke(); }
  grain(c, 18, 3);
  return (palmTrunkTex = { map: tex(c, true), normal: tex(normalFromHeight(hc, 5), false) });
}
function frondGeo(L, R, dead = false) {
  const pos = [], col = [], idx = [], N = 34, c0 = new THREE.Color(dead ? '#8a6a3e' : '#4f6b2c'), c1 = new THREE.Color(dead ? '#b08c58' : '#8a9a48');
  const P = s => new THREE.Vector3(s * L, s * L * .38 - s * s * L * .62, 0);
  const quad = (a, b, c, d, ca, cb) => { const i = pos.length / 3; for (const [v, cc] of [[a, ca], [b, ca], [c, cb], [d, cb]]) { pos.push(v.x, v.y, v.z); col.push(cc.r, cc.g, cc.b); } idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  for (let i = 0; i < N; i++) { const s0 = i / N, s1 = (i + 1) / N, p0 = P(s0), p1 = P(s1), wd = .03 * (1 - s0) + .008;
    quad(p0.clone().setZ(-wd), p0.clone().setZ(wd), p1.clone().setZ(wd * .9), p1.clone().setZ(-wd * .9), c0, c0); }
  for (let i = 3; i < N; i++) { const s = i / N, p = P(s), tang = P(s + .01).sub(p).normalize(), len = L * .26 * (Math.sin(Math.PI * Math.min(1, s * 1.15)) * .85 + .15) * (.85 + R() * .3);
    for (const side of [-1, 1]) { const dir = new THREE.Vector3(tang.x * .5, .42 + (R() - .5) * .3, side * .8).normalize(), tip = p.clone().addScaledVector(dir, len), wv = new THREE.Vector3(tang.x, tang.y, 0).multiplyScalar(.022);
      const cc = c0.clone().lerp(c1, R() * .6 + s * .3); quad(p.clone().sub(wv), p.clone().add(wv), tip.clone().add(wv.clone().multiplyScalar(.2)), tip.clone().sub(wv.clone().multiplyScalar(.2)), cc, c1.clone().lerp(cc, .5));
      if (dead) tip.y -= .1; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const PALMS = new Map();
export function palm(o = {}) {
  const seed = o.seed ?? 1, h = o.h ?? 8, key = seed % 4 + '|' + Math.round(h);
  if (!PALMS.has(key)) {
    const R = mulberry(seed * 7 + 3), bend = (R() - .5) * 1.4;
    const tg = new THREE.CylinderGeometry(.19, .27, h, 18, 30, true); tg.translate(0, h / 2, 0);
    const p = tg.attributes.position, uv = tg.attributes.uv; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h; p.setX(i, p.getX(i) + bend * y * y); uv.setY(i, uv.getY(i) * h / 1.0); uv.setX(i, uv.getX(i) * 3); }
    tg.computeVertexNormals();
    const T = trunkTex(), trunkMat = new THREE.MeshStandardMaterial({ map: T.map, normalMap: T.normal, normalScale: new THREE.Vector2(1.4, 1.4), roughness: .95 });
    const top = new THREE.Vector3(bend, h, 0), fr = [];
    const n = 28; for (let i = 0; i < n; i++) { const g = frondGeo(2.6 + R() * 1.2, R), yaw = i * 2.39996 + R() * .3, pitch = .75 - (i / n) * 1.25 + (R() - .5) * .25;
      g.rotateZ(pitch); g.rotateY(yaw); g.translate(top.x, top.y, top.z); fr.push(g); }
    for (let i = 0; i < 9; i++) { const g = frondGeo(2.2 + R() * .6, R, true); g.rotateZ(-1.35 - R() * .3); g.rotateY(i * TAU / 9 + R()); g.translate(top.x, top.y - .35, top.z); fr.push(g); }
    const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .75 });
    const dates = []; for (let k = 0; k < 4; k++) { const an = k * TAU / 4 + R(); for (let j = 0; j < 26; j++) { const s = new THREE.SphereGeometry(.035, 6, 5); s.scale(1, 1.4, 1); s.translate(top.x + Math.cos(an) * (.35 + R() * .2), top.y - .25 - R() * .6, top.z + Math.sin(an) * (.35 + R() * .2)); dates.push(s); } }
    PALMS.set(key, { tg, trunkMat, crown: mergeGeometries(fr), leafMat, dates: mergeGeometries(dates), dateMat: new THREE.MeshStandardMaterial({ color: '#c8731e', roughness: .45 }) });
  }
  const P = PALMS.get(key), g = new THREE.Group();
  for (const [geo, m] of [[P.tg, P.trunkMat], [P.crown, P.leafMat], [P.dates, P.dateMat]]) { const me = new THREE.Mesh(geo, m); me.castShadow = me.receiveShadow = true; g.add(me); }
  g.userData.crown = g.children[1];
  return g;
}

// —— ground, low stone walls, terraced mountains ——
export function ground(size = 400) {
  const W = 1024, c = cv(W, W), hc = cv(W, W), a = c.getContext('2d'), b = hc.getContext('2d'), R = mulberry(11);
  a.fillStyle = '#b59670'; a.fillRect(0, 0, W, W); b.fillStyle = gray(128); b.fillRect(0, 0, W, W);
  for (let i = 0; i < 2600; i++) { const x = R() * W, y = R() * W, r = 2 + R() * (R() < .1 ? 40 : 10); a.fillStyle = `rgba(${R() < .5 ? '110,85,55' : '215,190,150'},${.18 * R()})`; a.beginPath(); a.ellipse(x, y, r, r * .8, R() * 3, 0, TAU); a.fill();
    if (r < 6) { b.fillStyle = gray(170 + R() * 80); b.beginPath(); b.arc(x, y, r * .6, 0, TAU); b.fill(); a.fillStyle = `rgba(${R() < .5 ? '90,75,60' : '170,150,120'},.8)`; a.beginPath(); a.arc(x, y, r * .5, 0, TAU); a.fill(); } }
  grain(c, 20, 9);
  const m = new THREE.MeshStandardMaterial({ map: tex(c, true, [size / 6, size / 6]), normalMap: tex(normalFromHeight(hc, 3), false, [size / 6, size / 6]), roughness: 1 });
  const g = new THREE.PlaneGeometry(size, size, 1, 1); g.rotateX(-Math.PI / 2); const me = new THREE.Mesh(g, m); me.receiveShadow = true; return me;
}
let wallMat;
export function stoneWall(L, h = 1.1, t = .5) {
  if (!wallMat) { const W = 512, H = 256, c = cv(W, H), hc = cv(W, H), R = mulberry(21); stones(c.getContext('2d'), hc.getContext('2d'), 0, 0, W, H, R); grain(c, 14, 4);
    wallMat = new THREE.MeshStandardMaterial({ map: tex(c), normalMap: tex(normalFromHeight(hc, 4), false), roughness: .95 }); }
  const g = new THREE.BoxGeometry(L, h, t), uv = g.attributes.uv, p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)) > .5; uv.setXY(i, ((ax ? p.getZ(i) : p.getX(i)) + 50) / (512 / PPM), (p.getY(i) + h / 2) / (256 / PPM) + (Math.abs(n.getY(i)) > .5 ? p.getZ(i) : 0)); }
  const m = new THREE.Mesh(g, wallMat); m.position.y = h / 2; m.castShadow = m.receiveShadow = true;
  const capG = new THREE.BoxGeometry(L + .06, .08, t + .06), cap = new THREE.Mesh(capG, new THREE.MeshStandardMaterial({ color: '#d8cdb6', roughness: .9 })); cap.position.y = h / 2 + .04; cap.castShadow = true; m.add(cap);
  return m;
}
export function mountains() {
  // rocky highland ranges far off (brown-grey rock, softened by haze), terraced slopes nearer
  const S = 2400, N = 400, g = new THREE.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = [], rock = new THREE.Color('#6e5d4d'), rock2 = new THREE.Color('#857160'), terr = new THREE.Color('#7d7a4a'), dust = new THREE.Color('#b59670');
  const f = (x, z) => { let v = 0, a = 1, fr = .004; for (let o = 0; o < 5; o++) { v += a * (Math.sin(x * fr + o * 1.7) * Math.cos(z * fr * 1.13 - o * .9)); a *= .5; fr *= 2.1; } return v; };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), m = Math.min(1, Math.max(0, (d - 230) / 500));
    const ridge = 1 - Math.abs(f(x, z)); let y = Math.pow(m, 1.6) * (90 + 230 * ridge * ridge) + Math.max(0, (d - 120) / 110) * 6;
    const step = 2.6, tY = Math.floor(y / step) * step, fr = (y - tY) / step, terraced = y < 40 && d > 120;
    if (terraced) y = tY + step * Math.pow(fr, 8);
    p.setY(i, y); const c = y < 1.5 ? dust : terraced ? (fr > .8 ? rock2 : terr) : (Math.sin(x * .05 + z * .03) > 0 ? rock : rock2); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const me = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); me.receiveShadow = true; me.position.y = -.05; return me;
}
// terrace fields: stepped green plots held by dry-stone risers
export function fields(cx, cz, rows = 4, w = 30, depth = 6, seed = 1) {
  const g = new THREE.Group(), R = mulberry(seed), crop = ['#6f8a36', '#879a40', '#a39a52', '#5f7e30'];
  for (let r = 0; r < rows; r++) { const y = r * .9, wall = stoneWall(w, .9 + .01, .4); wall.position.set(cx, y + .45, cz - r * depth); g.add(wall);
    const plot = new THREE.Mesh(new THREE.BoxGeometry(w, .2, depth - .4), new THREE.MeshStandardMaterial({ color: crop[(R() * 4) | 0], roughness: 1 })); plot.position.set(cx, y + .9 - .1, cz - r * depth - depth / 2); plot.receiveShadow = true; g.add(plot);
    const rowsG = []; for (let k = 0; k < (depth - 1) / .5; k++) { const b = new THREE.BoxGeometry(w - .6, .18 + R() * .1, .14); b.translate(cx, y + .9 + .05, cz - r * depth - .5 - k * .5); rowsG.push(b); }
    const rm = new THREE.Mesh(mergeGeometries(rowsG), new THREE.MeshStandardMaterial({ color: crop[(R() * 4) | 0], roughness: .9 })); rm.castShadow = rm.receiveShadow = true; g.add(rm); }
  return g;
}
