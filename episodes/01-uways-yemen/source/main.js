// Look test: realistic Qaran lane (Tilt-Shift's photoreal-place rule, Brick Toy's lens and light), stylized people, the GLB Hudhud.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makePost } from '/core/three/post.js';
import { mulberry } from '/core/lib.js';
import { towerHouse, palm, ground, stoneWall, mountains, fields } from './yemen.js';
import { person } from './people.js';

const W = 1920, H = 1080, q = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .8;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, W / H, .1, 2500);
const post = makePost(renderer, scene, camera, W, H, { ssaa: 1, ao: true, aoRadius: .6, aoThickness: .8, aoAmt: .85 });
post.bloom.strength = .12; post.bloom.threshold = 1.1;
const V = post.vig.uniforms; V.amt.value = .3; V.warm.value = .35; V.contrast.value = .22; V.sat.value = 1.18;

// sky + sun
const sky = new Sky(); sky.scale.setScalar(2000); scene.add(sky);
const su = sky.material.uniforms; su.turbidity.value = 3.2; su.rayleigh.value = 1.2; su.mieCoefficient.value = .004; su.mieDirectionalG.value = .82;
const elev = +(q.get('elev') ?? 30), az = +(q.get('az') ?? 62), sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - elev), THREE.MathUtils.degToRad(az));
su.sunPosition.value.copy(sunDir);
{ const pm = new THREE.PMREMGenerator(renderer), sc = new THREE.Scene(), s2 = new Sky(); s2.scale.setScalar(1000); Object.assign(s2.material.uniforms.sunPosition.value, sunDir); for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) s2.material.uniforms[k].value = su[k].value; sc.add(s2);
  scene.environment = pm.fromScene(sc).texture; scene.environmentIntensity = .7; }
scene.fog = new THREE.Fog('#bfcfdc', 150, 1500);
const sun = new THREE.DirectionalLight('#ffe7c4', 5.2); sun.position.copy(sunDir).multiplyScalar(80); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 220 }); sun.shadow.bias = -.0003; sun.shadow.normalBias = .03; scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight('#b9d3ee', '#8a6a48', .55));

// world
scene.add(ground(), mountains());
const R = mulberry(4);
const HOUSES = [ // x, z, rotY, floors, w, d, style
  [-9, -6, .04, 6, 6.5, 6, 'brick'], [-8.5, -16, -.03, 5, 7, 6.5, 'brick'], [-10, -28, .05, 7, 6, 6, 'brick'], [-24, -14, .1, 5, 7, 7, 'mud'],
  [8.5, -9, -.05, 5, 6.5, 6.5, 'brick'], [9.5, -20, .03, 7, 6.5, 6, 'brick'], [8, -33, -.02, 6, 7, 6.5, 'mud'], [23, -16, -.1, 6, 6.5, 6.5, 'brick'],
  [-2, -44, 0, 8, 7, 7, 'brick'], [-16, -40, .2, 5, 6, 6, 'mud'], [18, -42, -.15, 6, 6, 6, 'brick'], [-30, -30, .3, 6, 6.5, 6.5, 'brick'], [32, -30, -.3, 5, 6.5, 6.5, 'mud'],
];
HOUSES.forEach(([x, z, ry, fl, w, d, st], i) => { const hs = towerHouse({ seed: i + 1, floors: fl, w, d, style: st, brick: ['#93603f', '#8a5636', '#9e6a46'][i % 3], mud: '#a57c55', stoneFloors: 2 }); hs.position.set(x, 0, z); hs.rotation.y = ry; scene.add(hs); });
[[-4.6, -2, 9, 1], [4.8, -4, 8, 2], [-5, -12, 10, 3], [5.2, -15, 9, 4], [-17, -8, 9, 5], [16, -4, 10, 6], [3, -27, 11, 7], [-4, -24, 8, 8], [14, -28, 9, 9], [-21, -24, 10, 10], [26, -6, 8, 11], [-28, -6, 9, 12]]
  .forEach(([x, z, h, s]) => { const p = palm({ h, seed: s }); p.position.set(x, 0, z); p.rotation.y = s * 1.7; scene.add(p); });
scene.add(fields(-42, -10, 5, 26, 7, 1), fields(42, -14, 4, 24, 7, 2), fields(0, -60, 6, 60, 6, 3));
for (const [x, z, L, r] of [[-15, -2, 8, .1], [14, 2, 9, -.2], [-3, -36, 6, 0], [-19, -33, 7, .4]]) { const w = stoneWall(L, 1.6, .5); w.position.set(x, .8, z); w.rotation.y = r; scene.add(w); }
const w1 = stoneWall(5.5); w1.position.set(-1.2, .55, 3.2); scene.add(w1);
const w2 = stoneWall(4, 1.0); w2.position.set(5.5, .5, 1.5); w2.rotation.y = -.3; scene.add(w2);

// Hudhud (GLB) perched on the wall
const GL = await new GLTFLoader().loadAsync('assets/hudhud.glb');
const HB = GL.scene; HB.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); HB.getObjectByName('Perch').visible = false;
HB.scale.setScalar(.3); HB.position.set(-.6, 0, 3.2); HB.rotation.y = .7; scene.add(HB); HB.updateMatrixWorld(true);
{ const lb = new THREE.Box3().setFromObject(HB.getObjectByName('Legs')); HB.position.y += 1.18 - lb.min.y; }
const MIX = new THREE.AnimationMixer(HB); MIX.clipAction(GL.animations.find(a => a.name === 'Idle')).play();
{ const c = MIX.clipAction(GL.animations.find(a => a.name === 'CrestRaise')); c.setLoop(THREE.LoopOnce); c.clampWhenFinished = true; c.play(); }

// people (stylized), scaled to real height
const S = .85;
const mother = person({ hood: '#7b5aa6', robe: '#9c7cc4', mood: 'smile', sash: '#e0b040' }); mother.scale.setScalar(S); mother.position.set(-3.4, 0, .6); mother.rotation.y = .45; scene.add(mother);
const kid = person({ kid: true, robe: '#f2c04a', sash: '#2f62c4', cap: '#2f62c4', mood: 'laugh' }); kid.scale.setScalar(S); kid.position.set(-2.4, 0, 1.5); kid.rotation.y = .3; kid.userData.arms[1].rotation.z = 2.4; scene.add(kid);
const uways = person({ faceless: true, wrap: '#e6dcc6', turban: '#efe5d0', robe: '#c9b08a', sash: '#8a5e36' }); uways.scale.setScalar(S); uways.position.set(1.2, 0, -5); uways.rotation.y = Math.PI + .15; scene.add(uways);
const vil = person({ turban: '#f2efe6', robe: '#3c66b0', sash: '#b8402e', mood: 'smile', skin: '#c38e66' }); vil.scale.setScalar(S); vil.position.set(4.2, 0, -1.2); vil.rotation.y = -.5; scene.add(vil);

function render(t) {
  const C = q.get('cam') || 'lane';
  if (C === 'wide') { camera.position.set(-38, 26, 42); camera.lookAt(0, 6, -18); camera.fov = 34; }
  else { camera.position.set(.6 + Math.sin(t * .3) * .2, 1.5, 9.6 - t * .1); camera.lookAt(-.4, 2.8, -6); camera.fov = 38; }
  camera.updateProjectionMatrix();
  MIX.setTime(t);
  post.dof.focus = camera.position.distanceTo(HB.position); post.dof.aper = q.get('cam') === 'wide' ? 0 : 22; post.dof.maxCoc = 10;
  post.composer.render();
}
window.render = render; window.DUR = 4; window.READY = true;
