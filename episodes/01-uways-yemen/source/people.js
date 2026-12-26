// Stylized people (not realistic): round heads, big kind eyes, matte fabric clothes. Real scale: adult ≈ 1.7 m.
import * as THREE from 'three';
import { TAU } from '/core/lib.js';
const P = { skin: '#e2b48c', skin2: '#c38e66' };
const toy = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: o.r ?? .8, clearcoat: o.cc ?? 0, clearcoatRoughness: .5, sheen: o.sheen ?? .5, sheenColor: new THREE.Color('#fff4e6'), sheenRoughness: .7 });
const add = (p, m) => { m.castShadow = m.receiveShadow = true; p.add(m); return m; };
function faceTex({ mood = 'smile', kid = false }) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.clearRect(0, 0, 512, 512);
  const ey = 250, ex = 92, er = kid ? 54 : 46;
  for (const s of [-1, 1]) { const x = 256 + s * ex;
    g.fillStyle = '#2a1a14'; g.beginPath(); g.ellipse(x, ey, er * .78, er, 0, 0, TAU); g.fill();
    g.fillStyle = '#5a3424'; g.beginPath(); g.ellipse(x, ey + er * .35, er * .55, er * .45, 0, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + er * .28, ey - er * .38, er * .3, 0, TAU); g.fill(); g.beginPath(); g.arc(x - er * .25, ey + er * .35, er * .13, 0, TAU); g.fill();
    g.strokeStyle = '#4a2a1c'; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.arc(x, ey - er * 1.25, er * .7, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); }
  g.fillStyle = 'rgba(255,120,120,.45)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(256 + s * 150, 330, 44, 28, 0, 0, TAU); g.fill(); }
  g.fillStyle = '#b84a3a'; g.beginPath(); if (mood === 'laugh') { g.moveTo(212, 340); g.quadraticCurveTo(256, 410, 300, 340); g.closePath(); g.fill(); g.fillStyle = '#ff9a8a'; g.beginPath(); g.ellipse(256, 372, 18, 10, 0, 0, TAU); g.fill(); }
  else { g.strokeStyle = '#b84a3a'; g.lineWidth = 12; g.beginPath(); g.arc(256, 318, 34, .25 * Math.PI, .75 * Math.PI); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function person(o = {}) {
  const g = new THREE.Group(), k = o.kid ? .72 : 1, robeC = o.robe ?? P.white;
  const prof = [[0, 0], [.42, 0], [.44, .1], [.38, .5], [.3, .9], [.24, 1.05], [0, 1.08]].map(([x, y]) => new THREE.Vector2(x * k, y * k));
  add(g, new THREE.Mesh(new THREE.LatheGeometry(prof, 40), toy(robeC, { r: .55, cc: .15, sheen: .6 })));
  if (o.sash) { const s = add(g, new THREE.Mesh(new THREE.TorusGeometry(.34 * k, .05 * k, 10, 40), toy(o.sash))); s.rotation.x = Math.PI / 2; s.position.y = .55 * k; }
  const head = new THREE.Group(); head.position.y = 1.5 * k; g.add(head);
  const hr = .5 * k, skin = toy(o.faceless ? (o.wrap ?? '#efe3cc') : (o.skin ?? P.skin), { r: .55, cc: .15, sheen: o.faceless ? .6 : .3 });
  add(head, new THREE.Mesh(new THREE.SphereGeometry(hr, 40, 28), skin));
  if (!o.faceless) { const f = new THREE.Mesh(new THREE.SphereGeometry(hr * 1.004, 40, 28, Math.PI * .2, Math.PI * .6, Math.PI * .18, Math.PI * .62), new THREE.MeshPhysicalMaterial({ map: faceTex(o), transparent: true, roughness: .35, clearcoat: .6 })); head.add(f);
    for (const s of [-1, 1]) { const e = add(head, new THREE.Mesh(new THREE.SphereGeometry(hr * .16, 16, 12), skin)); e.position.set(s * hr * .97, -hr * .05, 0); } }
  if (o.hood) { const hm = toy(o.hood, { r: .55, sheen: .7 });
    add(head, new THREE.Mesh(new THREE.SphereGeometry(hr * 1.12, 40, 28, Math.PI * .78, Math.PI * 1.44, 0, Math.PI * .78), hm)).material.side = THREE.DoubleSide;
    add(head, new THREE.Mesh(new THREE.SphereGeometry(hr * 1.12, 40, 12, 0, TAU, 0, Math.PI * .2), hm));
    const cape = add(g, new THREE.Mesh(new THREE.CylinderGeometry(.42 * k, .5 * k, .55 * k, 32, 1, true), hm)); cape.position.y = 1.0 * k; cape.material.side = THREE.DoubleSide; }
  else if (o.turban) { const tm = toy(o.turban, { r: .55, sheen: .7 });
    for (let i = 0; i < 3; i++) { const t = add(head, new THREE.Mesh(new THREE.TorusGeometry(hr * (.86 - i * .14), hr * .2, 14, 40), tm)); t.rotation.x = Math.PI / 2 + .08; t.position.y = hr * (.32 + i * .2); }
    add(head, new THREE.Mesh(new THREE.SphereGeometry(hr * .62, 24, 16), tm)).position.y = hr * .6; }
  else if (o.cap) { add(head, new THREE.Mesh(new THREE.SphereGeometry(hr * 1.03, 32, 16, 0, TAU, 0, Math.PI * .4), toy(o.cap))).position.y = hr * .05; }
  const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * .36 * k, .95 * k, 0); g.add(a);
    const sl = add(a, new THREE.Mesh(new THREE.CapsuleGeometry(.1 * k, .38 * k, 6, 12), toy(robeC, { r: .55, sheen: .6 }))); sl.position.y = -.24 * k;
    add(a, new THREE.Mesh(new THREE.SphereGeometry(.11 * k, 16, 12), toy(o.faceless ? P.skin2 : (o.skin ?? P.skin)))).position.y = -.5 * k; a.rotation.z = s * .18; return a; });
  for (const s of [-1, 1]) { const f = add(g, new THREE.Mesh(new THREE.SphereGeometry(.14 * k, 16, 10), toy('#8a5a3a'))); f.scale.set(1, .55, 1.5); f.position.set(s * .16 * k, .04, .08); }
  g.userData = { head, arms }; return g;
}
