// @ts-nocheck
// حكايات هدهود · ep.1 · THE SETS: 7th-century Qaran (Yemen) and Madinah, the desert road, a map of Arabia, and Hudhud.
// Metres. Everything is code-built and seeded; animated only through pose functions of the frame.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const TAU = Math.PI * 2;
export const C = (h) => new THREE.Color(h);
export function rng(seed = 1) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = rng(42);

function canvasTex(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 4; return t;
}
function speckle(g, w, h, n, cols, smin, smax, a = 1) { for (let i = 0; i < n; i++) { g.globalAlpha = a * (0.3 + 0.7 * R()); g.fillStyle = cols[Math.floor(R() * cols.length)]; const s = smin + R() * (smax - smin); g.fillRect(R() * w, R() * h, s, s * (0.5 + R())); } g.globalAlpha = 1; }

export const TEX: any = {}, MAT: any = {};
export function makeMaterials() {
  if (MAT.ready) return MAT;
  TEX.adobe = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#d4904c"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const x = R() * w, y = R() * h, r = 20 + R() * 60, gr = g.createRadialGradient(x, y, 0, x, y, r); const c = R() > 0.5 ? "232,170,100" : "176,104,50"; gr.addColorStop(0, `rgba(${c},.4)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    speckle(g, w, h, 600, ["#ecc488", "#a4642c", "#f5d9a0"], 1, 3, 0.4);
    g.strokeStyle = "rgba(140,80,34,.35)"; g.lineWidth = 1.5; for (let i = 0; i < 6; i++) { g.beginPath(); let x = R() * w, y = R() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (R() - 0.5) * 30; y += 10 + R() * 15; g.lineTo(x, y); } g.stroke(); }
  });
  TEX.stone = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#8f6a4c"; g.fillRect(0, 0, w, h);
    let y = 0; while (y < h) { const rh = 14 + R() * 12; let x = -R() * 30; while (x < w) { const rw = 22 + R() * 34;
      g.fillStyle = ["#7e4a2c", "#6e3e24", "#8e5834", "#64381e", "#9a643c"][Math.floor(R() * 5)];
      g.beginPath(); g.moveTo(x + 2 + R() * 3, y + 2); g.lineTo(x + rw - 2, y + 1 + R() * 3); g.lineTo(x + rw - 1 - R() * 3, y + rh - 2); g.lineTo(x + 2, y + rh - 1 - R() * 3); g.closePath(); g.fill(); x += rw; } y += rh; }
    speckle(g, w, h, 700, ["#3e221a", "#a87652"], 1, 3, 0.45);
  });
  TEX.bark = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = "#5e3a1e"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h + 32; y += 22) for (let x = -((y / 22) % 2) * 16; x < w + 32; x += 32) {
      g.fillStyle = ["#86593a", "#6b4426", "#9a6a44"][Math.floor(R() * 3)];
      g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 16, y); g.lineTo(x, y + 10); g.lineTo(x - 16, y); g.closePath(); g.fill();
      g.strokeStyle = "rgba(36,18,8,.7)"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 16, y); g.lineTo(x, y + 10); g.lineTo(x + 16, y); g.stroke();
    }
  }, [1, 6]);
  TEX.sand = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#e8a85a"; g.fillRect(0, 0, w, h); speckle(g, w, h, 3000, ["#d48f44", "#f2bc74", "#c98438"], 1, 3, 0.55); }, [60, 60]);
  TEX.wood = canvasTex(64, 256, (g, w, h) => { g.fillStyle = "#7a4a22"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(50,25,8,.5)"; for (let x = 0; x < w; x += 6) { g.beginPath(); g.moveTo(x + R() * 3, 0); g.lineTo(x + R() * 3, h); g.stroke(); } });
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...o });
  Object.assign(MAT, {
    adobe: std({ map: TEX.adobe }), stone: std({ map: TEX.stone }), bark: std({ map: TEX.bark }), gypsum: std({ color: 0xfff4e2, roughness: 0.75 }), wood: std({ map: TEX.wood }),
    frond: std({ color: 0x3f9e26, roughness: 0.7, side: THREE.DoubleSide }), frond2: std({ color: 0x5cb52c, roughness: 0.7, side: THREE.DoubleSide }), frondDry: std({ color: 0xb8903e, side: THREE.DoubleSide }),
    dates: std({ color: 0xff8a12, roughness: 0.45 }), datesRed: std({ color: 0xd8401a, roughness: 0.45 }),
    window: std({ color: 0x1e0f06 }), winLit: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb84a).multiplyScalar(1.4), toneMapped: false }),
    qam: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff6a1e).multiplyScalar(1.3), toneMapped: false }), qamB: new THREE.MeshBasicMaterial({ color: new THREE.Color(0x2a8cff).multiplyScalar(1.3), toneMapped: false }),
    door: std({ color: 0x4a2a12 }), cloth: (c) => std({ color: c }), clay: std({ color: 0xb8622e, roughness: 0.6 }), water: std({ color: 0x2a7ad8, roughness: 0.15, metalness: 0.1 }),
    ready: true,
  });
  return MAT;
}

// ───────── date palm (Phoenix dactylifera): curved trunk of leaf-base diamonds, ~26 arching pinnate fronds with V-folded leaflets, orange date bunches ─────────
const frondCache = {};
function frondGeometry(len, droop, seed) {
  const r = rng(seed), parts = [], N = 40, pts = [];
  for (let i = 0; i <= N; i++) { const u = i / N; pts.push(new THREE.Vector3(u * len, Math.sin(u * Math.PI * 0.55) * len * 0.3 - u * u * droop * len, 0)); }
  const curve = new THREE.CatmullRomCurve3(pts);
  parts.push(new THREE.TubeGeometry(curve, 16, 0.022 * len / 3.5, 4, false));
  for (let i = 3; i <= N; i++) {
    const u = i / N, p = curve.getPoint(u), tan = curve.getTangent(u);
    const ll = (0.2 + 0.55 * Math.sin(u * Math.PI)) * len * 0.42 * (0.85 + r() * 0.3);
    for (const side of [-1, 1]) {
      const leaf = new THREE.PlaneGeometry(ll, 0.07 * len / 3, 2, 1); leaf.translate(ll / 2, 0, 0);
      const pa = leaf.attributes.position; for (let k = 0; k < pa.count; k++) { const x = pa.getX(k); pa.setY(k, pa.getY(k) * (1 - 0.8 * (x / ll))); pa.setZ(k, -x * x * 0.08 / ll); }
      const up = new THREE.Vector3(0, 1, 0), sideDir = new THREE.Vector3().crossVectors(tan, up).normalize().multiplyScalar(side);
      const dir = sideDir.clone().multiplyScalar(0.8).add(tan.clone().multiplyScalar(0.4)).add(new THREE.Vector3(0, -0.15 - u * 0.3, 0)).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir), roll = new THREE.Quaternion().setFromAxisAngle(dir, side * 0.6);
      leaf.applyMatrix4(new THREE.Matrix4().compose(p, roll.multiply(q), new THREE.Vector3(1, 1, 1))); parts.push(leaf.toNonIndexed());
    }
  }
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
}
export function palm({ h = 7, lean = 0.15, seed = 1, dates = true, fronds = 26 } = {}) {
  const r = rng(seed), group = new THREE.Group(), k = h / 7;
  const tp = []; for (let i = 0; i <= 10; i++) { const u = i / 10; tp.push(new THREE.Vector3(Math.sin(u * 1.4) * lean * h * 0.5, u * h, Math.sin(u * 2.1 + seed) * lean * h * 0.15)); }
  const tc = new THREE.CatmullRomCurve3(tp), tg = new THREE.TubeGeometry(tc, 30, 0.2 * k, 10, false);
  const pos = tg.attributes.position, tmp = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { tmp.fromBufferAttribute(pos, i); const u = Math.min(1, Math.max(0, tmp.y / h)), c = tc.getPoint(u), s = 1.35 - 0.4 * u + 0.05 * Math.sin(u * 60); pos.setXYZ(i, c.x + (tmp.x - c.x) * s, tmp.y, c.z + (tmp.z - c.z) * s); }
  tg.computeVertexNormals();
  const trunk = new THREE.Mesh(tg, MAT.bark); trunk.castShadow = true; group.add(trunk);
  const crown = new THREE.Group(); crown.position.copy(tc.getPoint(1)); group.add(crown);
  const key = `f${Math.round(h)}`; if (!frondCache[key]) frondCache[key] = [0, 1, 2].map((q) => frondGeometry(h * 0.5, 0.5 + q * 0.22, 100 + q));
  for (let i = 0; i < fronds; i++) {
    const ring = i < 9 ? 0 : i < 18 ? 1 : 2, a = i * 2.39996 + r() * 0.3;
    const f = new THREE.Mesh(frondCache[key][ring], ring === 2 && i % 5 === 0 ? MAT.frondDry : i % 2 ? MAT.frond : MAT.frond2);
    f.rotation.order = "YZX"; f.rotation.y = a; f.rotation.z = [0.9, 0.32, -0.38][ring] + (r() - 0.5) * 0.25; f.castShadow = true; f.userData.noInk = true; crown.add(f);
  }
  const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.36 * k, 0.26 * k, 0.7 * k, 10), MAT.bark); boot.position.y = -0.25 * k; crown.add(boot);
  if (dates) for (let q = 0; q < 3; q++) {
    const b = new THREE.Group(), dm = q % 2 ? MAT.datesRed : MAT.dates;
    const geos = []; for (let j = 0; j < 26; j++) { const d = new THREE.SphereGeometry(0.07 * k, 6, 5); d.scale(1, 1.4, 1); d.translate((0.35 + r() * 0.3) * k, (-0.55 - r() * 0.55) * k, (r() - 0.5) * 0.35 * k); geos.push(d.toNonIndexed()); }
    const m = new THREE.Mesh(mergeGeometries(geos), dm); m.userData.noInk = true; b.add(m); b.rotation.y = q * 2.1 + seed; b.position.y = -0.2 * k; crown.add(b);
  }
  group.userData = { crown, h, seed };
  return group;
}
export function swayPalm(p, t) { const s = p.userData.seed ?? 0; p.userData.crown.rotation.z = Math.sin(t * 0.9 + s) * 0.035; p.userData.crown.rotation.x = Math.sin(t * 0.7 + s * 2) * 0.03; }

// ───────── houses ─────────
const box = (w, h, d, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.castShadow = b.receiveShadow = true; return b; };
function uvWorld(mesh, s) { const g = mesh.geometry, uv = g.attributes.uv, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)) > 0.5, ay = Math.abs(n.getY(i)) > 0.5; uv.setXY(i, (ax ? p.getZ(i) : p.getX(i)) * s, (ay ? p.getZ(i) : p.getY(i)) * s); } uv.needsUpdate = true; return mesh; }
/** Madinah: sun-dried brick, flat roof of palm trunks and mud, parapet, beam ends poking out, small dark windows, a palm-wood door */
export function mudHouse({ w = 4, h = 3, d = 4, seed = 1, door = true, lit = 0 } = {}) {
  const r = rng(seed), g = new THREE.Group();
  const body = uvWorld(box(w, h, d, MAT.adobe), 0.4); body.position.y = h / 2; g.add(body);
  const par = uvWorld(box(w + 0.12, 0.4, d + 0.12, MAT.adobe), 0.4); par.position.y = h + 0.15; g.add(par);
  for (let i = 0; i < Math.floor(w / 0.75); i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 6), MAT.wood); b.rotation.x = Math.PI / 2; b.position.set(-w / 2 + 0.45 + i * 0.75, h - 0.2, d / 2 + 0.15); b.castShadow = true; g.add(b); }
  if (door) { const dr = box(0.95, 1.8, 0.1, MAT.door); dr.position.set((r() - 0.5) * w * 0.4, 0.9, d / 2 + 0.03); g.add(dr); }
  const wins = []; for (let i = 0; i < 2; i++) { const wm = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.5), i < lit ? MAT.winLit : MAT.window); wm.position.set(-w / 2 + 0.75 + i * (w - 1.5), h * 0.66, d / 2 + 0.02); g.add(wm); wins.push(wm); }
  g.userData.wins = wins; return g;
}
/** Qaran: tall tapering stone tower house, gypsum bands and window frames, glowing qamariya fanlights */
export function towerHouse({ w = 3.4, floors = 4, seed = 1, lit = [] } = {}) {
  const r = rng(seed), g = new THREE.Group(), fh = 1.7, h = floors * fh;
  const k0 = 0.71 * Math.SQRT2, k1 = 0.62 * Math.SQRT2, bg = new THREE.BoxGeometry(w * k0, h, w * k0, 1, 1, 1);
  { const pa = bg.attributes.position; for (let i = 0; i < pa.count; i++) if (pa.getY(i) > 0) { pa.setX(i, pa.getX(i) * k1 / k0); pa.setZ(i, pa.getZ(i) * k1 / k0); } bg.computeVertexNormals(); }
  const body = uvWorld(new THREE.Mesh(bg, MAT.stone), 0.42); body.castShadow = body.receiveShadow = true; body.position.y = h / 2; g.add(body);
  const wTop = w * k1, wAt = (y) => THREE.MathUtils.lerp(w * k0, wTop, y / h);
  for (let f = 2; f <= floors; f++) { const ww = wAt(f * fh); const band = box(ww + 0.06, 0.1, ww + 0.06, MAT.gypsum); band.position.y = f * fh - 0.05; g.add(band); }
  const crown = box(wTop + 0.12, 0.3, wTop + 0.12, MAT.gypsum); crown.position.y = h + 0.15; g.add(crown);
  for (let i = 0; i < 4; i++) { const m = box(0.35, 0.5, 0.35, MAT.gypsum); m.position.set((i % 2 ? 1 : -1) * (wTop / 2 - 0.12), h + 0.5, (i < 2 ? 1 : -1) * (wTop / 2 - 0.12)); g.add(m); }
  const wins = [];
  for (let f = 0; f < floors; f++) for (let s = 0; s < 2; s++) {
    const y = f * fh + fh * 0.5, zf = wAt(y) / 2 + 0.02, x = (s ? 0.5 : -0.5) * wAt(y) / 2;
    if (f === 0) { const slit = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.4), MAT.window); slit.position.set(x, y + 0.2, zf); g.add(slit); continue; }
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 1.0), MAT.gypsum); frame.position.set(x, y + 0.06, zf); g.add(frame);
    const isLit = lit.includes(f * 2 + s), pane = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.5), isLit ? MAT.winLit : MAT.window); pane.position.set(x, y - 0.04, zf + 0.01); g.add(pane);
    const arch = new THREE.Mesh(new THREE.CircleGeometry(0.19, 16, 0, Math.PI), isLit ? (r() > 0.5 ? MAT.qam : MAT.qamB) : MAT.window); arch.position.set(x, y + 0.23, zf + 0.01); g.add(arch);
    wins.push({ pane, arch, lit: isLit, col: r() > 0.5 ? MAT.qam : MAT.qamB });
  }
  g.userData = { wins, h };
  return g;
}
/** switch a tower's windows on/off by an index list (for lights that come on through the night) */
export function lightTower(t, on) { t.userData.wins.forEach((w, i) => { const l = on(i); w.pane.material = l ? MAT.winLit : MAT.window; w.arch.material = l ? w.col : MAT.window; }); }

// ───────── ground ─────────
export function terrain({ size = 500, seg = 180, amp = 7, seed = 3, flat = 26, terraces = false, col = "#d79a52" } = {}) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, cols = [], base = C(col), g1 = C("#4f9a24"), g2 = C("#7db436"), wall = C("#9a6038");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), m = Math.min(1, Math.max(0, (d - flat) / 70));
    let y = (Math.sin(x * 0.03 + seed) * Math.cos(z * 0.025) * 0.8 + Math.sin(x * 0.011 - z * 0.017 + seed * 2) * 1.6 + 1.2) * amp * m * m;
    let c = base.clone();
    if (terraces && y > 0.6) { const st = 1.3, yy = Math.floor(y / st) * st, f = (y - yy) / st; y = yy + (f > 0.8 ? ((f - 0.8) / 0.2) * st : 0); c = (Math.floor(y / st) % 2 ? g1.clone() : g2.clone()).lerp(wall, f > 0.8 ? 0.85 : 0); }
    p.setY(i, y); cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, map: TEX.sand })); m.receiveShadow = true; m.userData.noInk = true; return m;
}
export function dunes({ size = 600, seed = 9 } = {}) {
  const geo = new THREE.PlaneGeometry(size, size, 200, 200); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), m = Math.min(1, Math.max(0, (d - 18) / 40));
    const ridge = Math.abs(Math.sin(x * 0.045 + Math.sin(z * 0.02 + seed) * 1.6)); p.setY(i, (Math.pow(ridge, 1.6) * 7 + Math.sin(z * 0.013) * 3) * m); }
  geo.computeVertexNormals(); const me = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.sand, roughness: 0.95 })); me.receiveShadow = true; me.userData.noInk = true; return me;
}
export function stoneWall(len, h = 1.1, seed = 1) { const g = new THREE.Group();
  const b = uvWorld(new THREE.Mesh(new THREE.BoxGeometry(len, h, 0.55), MAT.stone), 0.42); b.position.set(len / 2, h / 2, 0); b.castShadow = b.receiveShadow = true; g.add(b);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.1, 0.1, 0.65), MAT.gypsum); cap.position.set(len / 2, h + 0.05, 0); cap.castShadow = true; g.add(cap); return g; }
export function jar(scale = 1) { const pts = [[0, 0], [0.12, 0.01], [0.17, 0.1], [0.19, 0.22], [0.15, 0.34], [0.08, 0.4], [0.07, 0.47], [0.09, 0.5]].map(([x, y]) => new THREE.Vector2(x * scale, y * scale)); const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), MAT.clay); m.castShadow = true; return m; }

// ───────── camel: long legs with knees, hump, saddle cloth with tassels ─────────
export function camel({ cloth = "#d8401a", seed = 1 } = {}) {
  const g = new THREE.Group(), hide = new THREE.MeshStandardMaterial({ color: 0xc8905a, roughness: 0.9 }), cm = new THREE.MeshStandardMaterial({ color: cloth, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.8, 20, 14), hide); body.scale.set(1.5, 0.8, 0.72); body.position.y = 2.1; body.castShadow = true; g.add(body);
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), hide); hump.position.set(-0.05, 2.62, 0); hump.scale.set(1.1, 0.9, 0.85); g.add(hump);
  const blanket = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.86, 0.9, 20, 1, true), cm); blanket.position.set(-0.05, 2.35, 0); blanket.scale.set(1.15, 1, 0.92); blanket.material.side = THREE.DoubleSide; g.add(blanket);
  const neckP = new THREE.Group(); neckP.position.set(1.0, 2.3, 0); g.add(neckP);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.27, 1.35, 10), hide); neck.position.set(0.35, 0.45, 0); neck.rotation.z = -0.72; neck.castShadow = true; neckP.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), hide); head.scale.set(1.7, 0.9, 0.85); head.position.set(0.98, 0.95, 0); neckP.add(head);
  for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), new THREE.MeshBasicMaterial({ color: 0x120804 })); e.position.set(1.05, 1.06, sd * 0.19); neckP.add(e); const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 5), hide); ear.position.set(0.82, 1.18, sd * 0.12); neckP.add(ear); }
  const legs = [];
  for (const [x, z] of [[0.75, 0.28], [0.75, -0.28], [-0.8, 0.28], [-0.8, -0.28]]) {
    const hip = new THREE.Group(); hip.position.set(x, 1.85, z); g.add(hip);
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.95, 8), hide); up.position.y = -0.47; up.castShadow = true; hip.add(up);
    const knee = new THREE.Group(); knee.position.y = -0.95; hip.add(knee);
    const lo = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.86, 8), hide); lo.position.y = -0.43; lo.castShadow = true; knee.add(lo);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.08, 10), hide); foot.position.y = -0.88; knee.add(foot);
    legs.push({ hip, knee });
  }
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 1.5), new THREE.MeshStandardMaterial({ color: 0x8a5a2a })); pack.position.set(-0.6, 2.4, 0); g.add(pack);
  g.userData = { legs, neckP, seed };
  return g;
}
export function poseCamel(c, t, walk = 1) {
  const { legs, neckP, seed } = c.userData, ph = (t + seed * 0.37) * 1.25 * TAU;
  legs.forEach((l, i) => { const o = i === 0 || i === 2 ? 0 : Math.PI; l.hip.rotation.z = Math.sin(ph + o) * 0.32 * walk; l.knee.rotation.z = Math.max(0, -Math.sin(ph + o)) * 0.55 * walk; });
  neckP.rotation.z = Math.sin(ph * 2) * 0.05 * walk; c.children[0].position.y = 2.1 + Math.abs(Math.sin(ph)) * 0.05 * walk;
}

// ───────── Hudhud: the hoopoe explorer, with the blue/gold scarf ─────────
function stripeTex(dark = "#140a04", light = "#fff4dc", n = 4) { return canvasTex(128, 64, (g, w, h) => { g.fillStyle = dark; g.fillRect(0, 0, w, h); g.fillStyle = light; for (let i = 0; i < n; i++) g.fillRect(18 + (i * (w - 24)) / n, 0, ((w - 24) / n) * 0.38, h); }); }
export function hudhud() {
  const g = new THREE.Group(), std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.5, ...o });
  const orange = std({ color: 0xf47c12 }), belly = std({ color: 0xffb246 }), crestM = std({ color: 0xffa010 }), black = std({ color: 0x140a04 }), white = std({ color: 0xfff4dc });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 28, 18), orange); body.scale.set(1.25, 0.85, 0.8); body.castShadow = true; g.add(body);
  const bel = new THREE.Mesh(new THREE.SphereGeometry(0.42, 22, 14), belly); bel.scale.set(1.1, 0.7, 0.75); bel.position.set(0.1, -0.13, 0); g.add(bel);
  const headG = new THREE.Group(); headG.position.set(0.52, 0.4, 0); g.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 16), orange); head.castShadow = true; headG.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.95, 12), std({ color: 0x2b1608 })); beak.rotation.z = -Math.PI / 2 - 0.25; beak.position.set(0.7, -0.1, 0); headG.add(beak);
  const eyes = [];
  for (const sd of [-1, 1]) {
    const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), std({ color: 0xffffff, roughness: 0.3 })); eyeW.position.set(0.15, 0.08, sd * 0.21); eyeW.scale.set(0.8, 1, 0.6); headG.add(eyeW);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), std({ color: 0x0c0603, roughness: 0.2 })); pupil.position.set(0.21, 0.08, sd * 0.255); headG.add(pupil);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); glint.position.set(0.24, 0.12, sd * 0.29); glint.userData.noInk = true; headG.add(glint);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12, 0, TAU, 0, Math.PI / 2), orange); lid.position.copy(eyeW.position); lid.scale.set(0.82, 1, 0.62); lid.rotation.z = -0.3; headG.add(lid); eyes.push(lid);
  }
  const crest = new THREE.Group(); crest.position.set(-0.02, 0.22, 0); headG.add(crest);
  const feathers = [];
  for (let i = 0; i < 9; i++) {
    const f = new THREE.Group(), len = 0.5 + 0.2 * Math.sin((i / 8) * Math.PI);
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.075, len * 0.62, 0.02), crestM); a.position.y = len * 0.31; f.add(a);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.075, len * 0.12, 0.022), white); b.position.y = len * 0.68; f.add(b);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.048, len * 0.26, 4), black); c.position.y = len * 0.87; f.add(c);
    f.position.x = 0.14 - i * 0.05; crest.add(f); feathers.push({ f, i });
  }
  const wingGeo = new THREE.PlaneGeometry(1.35, 0.55, 6, 1); wingGeo.translate(-0.55, 0, 0); { const pa = wingGeo.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i); pa.setY(i, pa.getY(i) * (1 - 0.35 * Math.max(0, -x - 0.4))); } }
  const wingM = std({ map: stripeTex(), side: THREE.DoubleSide });
  const wings = [-1, 1].map((sd) => { const piv = new THREE.Group(); piv.position.set(0.05, 0.22, sd * 0.3); const w = new THREE.Mesh(wingGeo, wingM); w.rotation.x = Math.PI / 2; w.position.z = sd * 0.02; w.castShadow = true; piv.add(w); g.add(piv); return piv; });
  const tail = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.34), std({ map: stripeTex("#140a04", "#fff4dc", 2), side: THREE.DoubleSide })); tail.position.set(-0.95, 0.02, 0); tail.rotation.x = Math.PI / 2; tail.rotation.y = 0.12; g.add(tail);
  const blue = std({ color: 0x1f5ae0 }), gold = std({ color: 0xffc21f });
  const knot = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.075, 10, 28), blue); knot.position.set(0.42, 0.14, 0); knot.rotation.set(0.5, Math.PI / 2, 0); g.add(knot);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.028, 8, 28), gold); band.position.copy(knot.position); band.position.y -= 0.05; band.rotation.copy(knot.rotation); g.add(band);
  const tails = [blue, gold].map((m, k) => { const tg = new THREE.PlaneGeometry(0.65, 0.13, 8, 1); tg.translate(-0.32, 0, 0); const tm = new THREE.Mesh(tg, m.clone()); tm.material.side = THREE.DoubleSide; tm.position.set(0.28, 0.1 - k * 0.06, k ? -0.13 : 0.13); g.add(tm); tm.userData.base = Float32Array.from(tg.attributes.position.array); tm.userData.noInk = true; return tm; });
  const legs = new THREE.Group(); for (const sd of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 5), std({ color: 0x2b1608 })); l.position.set(0.05, -0.58, sd * 0.1); legs.add(l); } g.add(legs);
  g.userData = { wings, crest, feathers, headG, tails, legs, eyes };
  return g;
}
/** st: { flap 0..1, ph wing phase (cycles), crest 0 folded..1 fanned, perch, t (s), look (head pitch), blink 0..1 } */
export function poseHudhud(h, st) {
  const u = h.userData, f = st.flap ?? 1, ph = (st.ph ?? 0) * TAU;
  const a = f * (Math.sin(ph) * 1.05 + 0.2);
  u.wings[0].rotation.x = -a - (1 - f) * 1.25; u.wings[1].rotation.x = a + (1 - f) * 1.25;
  u.wings.forEach((w) => { w.rotation.y = (1 - f) * 0.4; });
  const cr = st.crest ?? 0.2;
  u.feathers.forEach(({ f: fe, i }) => { fe.rotation.z = THREE.MathUtils.lerp(1.35 + i * 0.02, 0.62 - i * 0.19, cr); });
  u.legs.visible = !!st.perch; u.headG.rotation.z = st.look ?? 0; u.headG.rotation.y = st.turn ?? 0;
  const bl = st.blink ?? 0; u.eyes.forEach((l) => { l.rotation.z = -0.3 - bl * 1.9; });
  const t = st.t ?? 0;
  u.tails.forEach((tm, k) => { const p = tm.geometry.attributes.position, b = tm.userData.base; for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.setZ(i, b[i * 3 + 2] + Math.sin(t * 9 + x * 6 + k) * 0.07 * -x * 2 * (st.perch ? 0.4 : 1)); p.setY(i, b[i * 3 + 1] + x * 0.25); } p.needsUpdate = true; });
}

// ───────── a painted map of Arabia (canvas) on a relief board ─────────
export function mapBoard() {
  const tex = canvasTex(2048, 1536, (g, w, h) => {
    g.fillStyle = "#1f6fd8"; g.fillRect(0, 0, w, h);                 // sea
    for (let i = 0; i < 60; i++) { g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 3; g.beginPath(); const y = R() * h, x = R() * w; g.arc(x, y, 30 + R() * 40, 0.2, 1.2); g.stroke(); }
    // the Arabian peninsula (stylised outline: Red Sea on the left, Gulf on the right, Arabian Sea below)
    const P = [[300, 80], [1700, 60], [1760, 420], [1600, 520], [1660, 700], [1880, 900], [1780, 1180], [1420, 1330], [1000, 1440], [760, 1420], [640, 1280], [520, 980], [400, 660], [330, 380]];
    g.fillStyle = "#f2b45a"; g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
    g.save(); g.clip(); speckle(g, w, h, 4000, ["#e09a44", "#f8c674", "#d48a3a"], 2, 8, 0.6);
    g.fillStyle = "rgba(90,160,50,.55)"; g.beginPath(); g.ellipse(820, 1300, 240, 110, -0.25, 0, TAU); g.fill();   // green Yemen highlands
    g.fillStyle = "rgba(150,90,40,.35)"; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(560 + i * 40, 400 + i * 90, 50, 120, 0.3, 0, TAU); g.fill(); }   // Hijaz mountains
    g.restore();
    g.strokeStyle = "#0b2c78"; g.lineWidth = 10; g.lineJoin = "round"; g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke();
  });
  const geo = new THREE.PlaneGeometry(16, 12, 128, 96); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const mx = (x / 16 + 0.5) * 2048, mz = (z / 12 + 0.5) * 1536; const hill = Math.exp(-((mx - 640) ** 2) / 18000 - ((mz - 700) ** 2) / 300000) * 0.35 + Math.exp(-((mx - 820) ** 2) / 40000 - ((mz - 1300) ** 2) / 12000) * 0.3; p.setY(i, hill); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })); m.receiveShadow = true; m.userData.noInk = true;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.4, 12.6), MAT.wood); frame.position.y = -0.22; m.add(frame);
  return m;
}
/** board coordinates (map pixels → metres on the board) */
export const mapXZ = (mx, mz) => [(mx / 2048 - 0.5) * 16, (mz / 1536 - 0.5) * 12];
