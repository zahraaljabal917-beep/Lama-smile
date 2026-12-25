// @ts-nocheck
// حكايات هدهود · الحلقة ١ · أُوَيس القَرَني — 3D version (cartoon-shorts-kit: 2D card characters in a painted 3D world).
// Rules: the Prophet ﷺ is never shown in any form. Companions (Umar) and Uways are faceless (head wrapped in cloth) and mostly seen from behind.
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame, interpolate } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter } from "../../kit/character/build";
import { applySiteLight } from "../../kit/character/paint";
import { inkOutline, INK } from "../../kit/ink";
import { stepWalk, blinkAt, ramp, mix } from "../../kit/character/motion";
import { local } from "../../kit/character/skeleton";
import { stance } from "../../examples/pirate_ship/acting";
import { mountLights, skyUrls, haloTex } from "../../examples/pirate_ship/lights";
import * as S from "./set";
import { CAST } from "./cast";
import LINES from "./lines.json";
import TIMING from "./timing.json";
import DUR from "./dur.json";

export const FPS = 30, WIDTH = 1920, HEIGHT = 1080, FRAMES = Math.round(TIMING.dur * FPS);
const DS = 0.5, D = (m) => m / DS;
const sm = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const seg = (t, a, b) => sm((t - a) / (b - a));
const L3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** keyframes [[t, [x,y,z]], ...] with smooth easing between keys */
const K = (keys, t) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return L3(keys[i - 1][1], keys[i][1], sm((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]))); return keys[keys.length - 1][1]; };
/** linear keyframes (for flight paths that must not stop at every key) */
const KL = (keys, t) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return L3(keys[i - 1][1], keys[i][1], (t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])); return keys[keys.length - 1][1]; };
const face2 = (p, c) => Math.atan2(c[0] - p[0], c[2] - p[2]);
const T = (id) => TIMING.starts[id];

// ───────────────────────── the characters' poses (D, in the chars group at the world origin) ─────────────────────────
const idle = (f, o) => {
  const at = [D(o.at[0]), D(o.at[1])], b = Math.sin(f / 22 + (o.ph ?? 0));
  return stance({ at, turn: o.turn, weight: o.weight ?? 1, open: 0.1, lean: [0.01 * b, -0.02], bend: [0, 0.01 * b],
    head: { turn: o.turn + (o.head ?? 0), tilt: o.tilt ?? 0.03 * b, dy: o.nod ? -0.04 * Math.abs(Math.sin(f / 7)) : 0 },
    handR: o.handR ?? [0.55, 0.38 + 0.02 * b, 0.15], handL: o.handL ?? [-0.52, 0.36, 0.1], handRAt: o.handRAt, handLAt: o.handLAt,
    elbowR: local([0, 0, 0], o.turn, 1, -0.2, -0.3), elbowL: local([0, 0, 0], o.turn, -1, -0.2, -0.3), face: { ...o.face, blink: blinkAt(f, o.blinks ?? [20, 95, 170, 260, 340]) } });
};
const walker = (f, o) => {
  const from = [D(o.from[0]), D(o.from[1])], to = [D(o.to[0]), D(o.to[1])], heading = Math.atan2(to[0] - from[0], to[1] - from[1]);
  const L = Math.hypot(to[0] - from[0], to[1] - from[1]), steps = Math.max(2, Math.round(L / (o.stride ?? 0.62)));
  const w = stepWalk({ f0: o.f0, origin: from, heading, L: (L - 0.07) / (steps - 1), width: 0.17, steps, height: 1.21, drop: 0.12 }, f);
  const sw = 0.3 * w.forwardR, turn = heading;
  const handR = o.carry ? local(w.hips, turn, 0.3, 1.75, 0.15) : local(w.hips, turn, 0.5, 0.3, 0.12 - sw);
  const handL = local(w.hips, turn, -0.5, 0.3, 0.12 + sw);
  return { hips: w.hips, turn, lean: [0, 0.05 * w.env], footR: w.footR, footL: w.footL, handR, handL,
    elbowPoleR: local([0, 0, 0], turn, 1, -0.3, -0.4), elbowPoleL: local([0, 0, 0], turn, -1, -0.3, -0.4), kneePoleR: local([0, 0, 0], turn, 0.2, 0, 1), kneePoleL: local([0, 0, 0], turn, -0.2, 0, 1),
    head: { turn: turn + (o.head ?? 0), tilt: 0.02 }, face: { ...o.face, blink: blinkAt(f, [30, 140, 250]) } };
};
/** seated on a floor cushion, knees up, hands on the knees (the mother) */
const seated = (f, o) => {
  const at = [D(o.at[0]), D(o.at[1])], g = o.turn, hips = [at[0], 0.42, at[1]], b = Math.sin(f / 25);
  const foot = (sd) => ({ p: local([at[0], 0.034, at[1]], g, sd * 0.3, 0, 0.82), heading: g + sd * 0.25 });
  return { hips, turn: g, lean: [0.02 * b, -0.04], footR: foot(1), footL: foot(-1), kneePoleR: local([0, 0, 0], g, 0.3, 1, 1), kneePoleL: local([0, 0, 0], g, -0.3, 1, 1),
    handR: o.handRAt ?? local(hips, g, 0.35, 0.55, 0.62), handL: o.handLAt ?? local(hips, g, -0.35, 0.55, 0.62), elbowPoleR: local([0, 0, 0], g, 1, -0.3, -0.2), elbowPoleL: local([0, 0, 0], g, -1, -0.3, -0.2),
    head: { turn: g + (o.head ?? 0), tilt: 0.06 + 0.03 * b }, face: { ...o.face, blink: blinkAt(f, [40, 130, 220]) } };
};

// ───────────────────────── the bird ─────────────────────────
// state: { p: [x,y,z] m, yaw (rad, 0 = beak towards +x), pitch, bank, s (scale), flap, ph, crest, perch, look, blink }
const flyState = (t, keys, o = {}) => { const p = KL(keys, t), q = KL(keys, t + 0.05), d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
  const yaw = Math.atan2(-d[2], d[0]), sp = Math.hypot(d[0], d[2]) || 1e-6; return { p, yaw, pitch: Math.atan2(d[1], sp) * 0.6, flap: 1, ph: t * 3.2, crest: 0.25, s: o.s ?? 0.45, ...o }; };
const perchState = (t, p, o = {}) => ({ p, yaw: o.yaw ?? 0, pitch: 0, flap: 0, ph: 0, crest: o.crest ?? 0.3, perch: true, s: o.s ?? 0.45, look: o.look ?? 0.08 * Math.sin(t * 2.2), blink: blinkS(t, o.blinks ?? []), ...o });
const blinkS = (t, list) => Math.max(0, ...list.map((b) => 1 - Math.abs(t - b) / 0.08)) ;

// ───────────────────────── THE SHOTS (absolute seconds; the voice timing and the v2 sound mix are kept) ─────────────────────────
const CAM = (pos, target, fov = 38) => ({ pos, target, fov });
const QARAN_WALL: [number, number, number] = [0.6, 1.16, 4.6];    // top of the stone wall in front of Uways's house where Hudhud perches
const SHOTS = [
  { t0: 0, t1: 4.2, set: "qaran", light: ["dawn", "dawn", 0], name: "intro",
    cam: (t) => CAM(K([[0, [2.2, 1.7, 9.6]], [4.2, [1.4, 1.55, 7.6]]], t), K([[0, [0.6, 1.6, 4.6]], [4.2, [0.6, 1.5, 4.6]]], t), 34),
    bird: (t) => t < 0.9 ? flyState(t, [[0, [7, 4.5, 1.5]], [0.6, [2.6, 2.4, 3.6]], [0.9, [0.6, QARAN_WALL[1] + 0.36, 4.6]]], { s: 0.45 })
      : perchState(t, [0.6, QARAN_WALL[1] + 0.36, 4.6], { yaw: -0.9 + 0.25 * seg(t, 2.4, 2.7), crest: 0.2 + 0.8 * seg(t, 0.95, 1.15) - 0.4 * seg(t, 2.0, 2.6), look: -0.25 * seg(t, 2.45, 2.6) + 0.25 * seg(t, 2.7, 2.9), blinks: [1.7, 3.2] }) },
  { t0: 4.2, t1: 11.0, set: "qaran", light: ["night", "night", 0], name: "night",
    cam: (t) => CAM(K([[4.2, [26, 19, 34]], [11, [9, 6.5, 17]]], t), K([[4.2, [0, 3, -8]], [11, [-1, 4.5, -10]]], t), 40) },
  { t0: 11.0, t1: 16.0, set: "qaran", light: ["night", "night", 0], name: "hero",
    cam: (t) => CAM(K([[11, [0.8, 6.4, 13.5]], [16, [0.2, 6.0, 11.8]]], t), K([[11, [1.5, 9.4, 5]], [12.2, [0.4, 9.6, 6.2]], [14.2, [0.3, 9.6, 6.2]], [16, [-1.5, 6.5, 0]]], t), 34),
    bird: (t) => t < 14.2 ? { ...flyState(t, [[11, [5.5, 10.5, 4]], [12.0, [0.6, 9.7, 6.4]], [14.2, [0.2, 9.9, 6.6]]], { s: 0.8 }), yaw: t > 12 ? -Math.PI / 2 + 0.25 : undefined, pitch: 0, crest: 0.25 + 0.75 * seg(t, 11.85, 12.1) }
      : flyState(t, [[14.2, [0.2, 9.9, 6.6]], [15, [-1, 7, 2]], [16, [-4, 3, -6]]], { s: 0.8, crest: 1 }) },
  { t0: 16.0, t1: 22.4, set: "qaran", light: ["night", "dawn", 0.45], name: "flyover", lights: true,
    cam: (t) => { const b = S1path(t); return CAM([b[0] + 3.6, b[1] + 1.5, b[2] + 4.4], [b[0] - 2, b[1] - 1.0, b[2] - 3], 44); },
    bird: (t) => flyState(t, S1KEYS, { s: 0.55 }) },
  { t0: 22.4, t1: 25.1, set: "qaran", light: ["afternoon", "afternoon", 0], name: "uways-walk",
    cam: (t) => CAM(K([[22.4, [0.6, 1.7, 11.8]], [25.1, [0.2, 1.65, 9.6]]], t), K([[22.4, [-1.6, 1.3, 2]], [25.1, [-2.2, 1.4, -2]]], t), 40),
    bird: (t) => t < 23.5 ? flyState(t, [[22.4, [-5, 4.5, 2]], [23.1, [-1.5, 2.4, 4]], [23.5, [0.6, QARAN_WALL[1] + 0.36, 4.6]]], { s: 0.45 }) : perchState(t, [0.6, QARAN_WALL[1] + 0.36, 4.6], { yaw: Math.PI * 0.85, crest: 0.4 }),
    cast: (f) => [{ c: "uways", pose: walker(f, { f0: 22.4 * FPS, from: [-1.3, 8.2], to: [-1.9, 1.6], face: CAST.uways.face, carry: true }), jar: "R" }] },
  { t0: 25.1, t1: 30.3, set: "room", light: ["afternoon", "afternoon", 0], name: "mother",
    cam: (t) => CAM(K([[25.1, [2.7, 1.45, 3.8]], [30.3, [2.1, 1.3, 3.0]]], t), K([[25.1, [-0.4, 0.75, 0]], [30.3, [-0.5, 0.7, 0]]], t), 40),
    bird: (t) => perchState(t, [-2.1, 1.66, -1.3], { yaw: -0.5, crest: 0.3 + 0.6 * seg(t, 25.2, 25.45) - 0.4 * seg(t, 26.5, 27.2), blinks: [27.9, 29.5] }),
    cast: (f) => { const t = f / FPS, pour = seg(t, 26.2, 26.7) * (1 - seg(t, 28.2, 28.7)), tap = Math.sin(Math.PI * seg(t, 28.7, 29.6));
      const cup = [D(-0.45), D(0.42), D(0.35)];
      return [
        { c: "mother", pose: seated(f, { at: [-0.7, -0.1], turn: 0.55, face: t > 26.6 ? CAST.mother.faceHappy : CAST.mother.face, head: -0.2,
          handRAt: [cup[0] + 0.1, cup[1] - 0.05, cup[2]], handLAt: tap > 0.01 ? L3([D(-0.9), D(0.33), D(0.25)], [D(0.05), D(0.85), D(0.42)], tap) : undefined }), cup: cup },
        { c: "uways", pose: idle(f, { at: [0.35, 0.6], turn: -2.05, face: CAST.uways.face, handRAt: L3([D(0.62), D(0.75), D(0.5)], [D(-0.2), D(0.8), D(0.48)], pour), handLAt: L3([D(0.25), D(0.62), D(0.75)], [D(-0.15), D(0.62), D(0.62)], pour) }), jar: "R", pour },
      ]; } },
  { t0: 30.3, t1: 35.1, set: "qaran", light: ["dawn", "dawn", 0], name: "rooftop",
    cam: (t) => CAM(K([[30.3, [-1.6, 9.6, 1.2]], [31.4, [-1.8, 9.9, 0.6]], [35.1, [-1.2, 12.5, -3]]], t), K([[30.3, [-3.0, 8.9, -6]], [31.4, [-3.1, 9.2, -8]], [35.1, [-3, 11, -30]]], t), 42),
    bird: (t) => t < 31.2 ? perchState(t, [-2.2, 8.85 + 0.36, -5.1], { yaw: Math.PI / 2, crest: 0.6 }) : flyState(t, [[31.2, [-2.2, 9.21, -5.1]], [32.2, [-2.6, 10.6, -10]], [35.1, [-3, 14, -34]]], { s: 0.45, crest: 0.8 }),
    cast: (f) => [{ c: "uways", pose: idle(f, { at: [-3.0, -5.6], turn: Math.PI, face: CAST.uways.face }), y: TOWER_TOP }] },
  { t0: 35.1, t1: 41.2, set: "madinah", light: ["dawn", "afternoon", 0.35], name: "madinah-fly",
    cam: (t) => { const b = KL(MKEYS, t); return CAM([b[0] - 3.2, b[1] + 1.3, b[2] + 4.8], [b[0] + 2, b[1] - 1, b[2] - 4], 46); },
    bird: (t) => flyState(t, MKEYS, { s: 0.55 }),
    cast: (f) => [
      { c: "medinaA", pose: walker(f, { f0: 35.1 * FPS, from: [-3, -6], to: [3, -9], face: CAST.medinaA.face }) },
      { c: "medinaB", pose: idle(f, { at: [4.2, -3.0], turn: -0.6, face: CAST.medinaB.face, ph: 1 }) }] },
  { t0: 41.2, t1: 48.1, set: "madinah", light: ["dawn", "afternoon", 0.35], name: "umar",
    cam: (t) => CAM(K([[41.2, [0.9, 1.95, 6.6]], [48.1, [0.4, 1.8, 5.0]]], t), K([[41.2, [-1.0, 1.5, -3]], [48.1, [-0.8, 1.5, -4]]], t), 40),
    bird: (t) => perchState(t, [1.35, 1.6 + 0.36, 0.6], { yaw: Math.PI * 0.6, crest: 0.3 + 0.6 * seg(t, 41.3, 41.6) - 0.3 * seg(t, 42.5, 43), blinks: [44.2, 46.9] }),
    cast: (f) => [
      { c: "umar", pose: idle(f, { at: [-1.5, 1.7], turn: Math.PI + 0.12, face: CAST.umar.face }) },
      { c: "medinaA", pose: walker(f, { f0: 41.2 * FPS, from: [-4.5, -6.5], to: [2.5, -7.5], face: CAST.medinaA.face }) },
      { c: "medinaB", pose: idle(f, { at: [3.6, -5.0], turn: 0.3, face: CAST.medinaB.face, nod: true }) }] },
  { t0: 48.1, t1: 53.8, set: "map", light: ["afternoon", "afternoon", 0], name: "map",
    cam: (t) => CAM(K([[48.1, [0.8, 15.5, 9.5]], [53.8, [0.2, 13.2, 7.2]]], t), [0.2, 0, 0.6], 40),
    bird: (t) => { const k = seg(t, 49.4, 51.6); return flyState(t, [[48.1, ROUTE(0)], [49.4, ROUTE(0)]].concat([...Array(12)].map((_, i) => [49.4 + (i + 1) * (2.2 / 12), ROUTE((i + 1) / 12)])).concat([[53.8, ROUTE(1)]]), { s: 0.42, crest: 0.3 + 0.7 * seg(t, 52.7, 52.95) }); } },
  { t0: 53.8, t1: 62.7, set: "desert", light: ["dawn", "dawn", 0], name: "caravan",
    cam: (t) => CAM(K([[53.8, [2.2, 1.9, 8.2]], [62.7, [1.9, 1.75, 6.6]]], t), K([[53.8, [-0.6, 1.6, -10]], [62.7, [-0.4, 1.5, -7]]], t), 40),
    camels: (t) => [0, 1, 2].map((i) => ({ p: [-1.5 + i * 0.6 - (t - 53.8) * 0.0, 0, -18 + i * 4.2 + (t - 53.8) * 1.1], yaw: -Math.PI / 2 - 0.05, walk: 1, i })),
    cast: (f) => { const t = f / FPS; return [
      ...[0, 1, 2].map((i) => ({ c: ["caravanA", "caravanB", "caravanC"][i], pose: walker(f, { f0: 53.8 * FPS, from: [-0.1 + i * 0.6, -18 + i * 4.2], to: [-0.1 + i * 0.6, -18 + i * 4.2 + 9.4], face: t > 58.8 ? CAST.caravanA.faceSurprised : CAST[["caravanA", "caravanB", "caravanC"][i]].face, head: 0.5 }) })),
      { c: "umar", pose: idle(f, { at: [4.0, 2.9], turn: Math.PI + 0.5, face: CAST.umar.face, handR: t > 58.4 && t < 61.5 ? [0.75, 1.15, 0.6] : undefined }) }]; } },
  { t0: 62.7, t1: 66.9, set: "desert", light: ["dawn", "dawn", 0], name: "meeting", glow: true,
    cam: (t) => CAM(K([[62.7, [3.8, 1.6, 6.2]], [66.9, [3.0, 1.5, 4.8]]], t), [0, 1.3, 0], 38),
    cast: (f) => { const t = f / FPS, give = seg(t, 64.8, 65.5); return [
      { c: "umar", pose: idle(f, { at: [0.9, 0.3], turn: -Math.PI / 2 - 0.35, face: CAST.umar.face, handR: [0.6 + 0.2 * give, 0.6 + 0.6 * give, 0.15 + 0.5 * give] }) },
      { c: "uways", pose: idle(f, { at: [-0.9, -0.1], turn: Math.PI / 2 + 0.2, face: CAST.uways.face, handR: [0.5, 0.4, 0.1 + 0.4 * seg(t, 63.0, 63.8) * (1 - give)], handL: [-0.5, 0.36 + 0.9 * seg(t, 63.0, 63.8) * (1 - give), 0.45] }) }]; } },
  { t0: 66.9, t1: 71.6, set: "qaran", light: ["afternoon", "afternoon", 0], name: "people",
    cam: (t) => CAM(K([[66.9, [1.2, 1.7, 13.4]], [71.6, [0.5, 1.6, 11.4]]], t), K([[66.9, [-1.6, 1.2, 6.5]], [71.6, [-1.8, 1.2, 5.6]]], t), 40),
    cast: (f) => { const t = f / FPS; return [
      { c: "uways", pose: walker(f, { f0: 67.6 * FPS, from: [0.4, 11.2], to: [-1.6, 7.0], face: CAST.uways.face }) },
      { c: "villA", pose: idle(f, { at: [-2.8, 6.2], turn: 0.5, face: t > 69.6 ? CAST.villA.faceLaugh : CAST.villA.face, nod: t > 69.6 }) },
      { c: "villB", pose: idle(f, { at: [-3.9, 7.6], turn: 0.9, face: CAST.villB.face, handR: t > 70 ? [0.7, 1.4, 0.4] : undefined, ph: 2 }) },
      { c: "kidA", pose: idle(f, { at: [-1.2, 5.6], turn: 0.25, face: CAST.kidA.face, ph: 3 }) },
      { c: "villC", pose: idle(f, { at: [0.2, 5.8], turn: -0.2, face: CAST.villC.face, ph: 4 }) },
      { c: "kidB", pose: idle(f, { at: [-4.4, 5.9], turn: 0.6, face: CAST.kidB.face, ph: 5 }) }]; } },
  { t0: 71.6, t1: 81.0, set: "qaran", light: ["afternoon", "afternoon", 0], name: "lesson",
    cam: (t) => CAM(K([[71.6, [-6, 6.5, 14]], [76.4, [1.8, 1.9, 9.0]], [81, [1.5, 1.7, 7.4]]], t), K([[71.6, [-3, 4, -6]], [76.4, [0.6, 1.5, 4.6]], [81, [0.6, 1.45, 4.6]]], t), 38),
    bird: (t) => t < 76.7 ? flyState(t, [[71.6, [-10, 10, -8]], [74.4, [-4, 6, -2]], [76.0, [-0.5, 2.4, 3.6]], [76.7, [0.6, QARAN_WALL[1] + 0.36, 4.6]]], { s: 0.45 })
      : perchState(t, [0.6, QARAN_WALL[1] + 0.36, 4.6], { yaw: -1.1, crest: 0.3 + 0.6 * seg(t, 77.6, 77.9), look: 0.12 * Math.sin(t * 5) * seg(t, 77.6, 78) * (1 - seg(t, 80.4, 80.8)), blinks: [79.3] }),
    cast: (f) => { const t = f / FPS; return [
      { c: "mother", pose: idle(f, { at: [-1.9, 2.0], turn: 0.45, face: CAST.mother.faceHappy }) },
      { c: "kidA", pose: idle(f, { at: [-0.7, 3.7], turn: 0.3, face: CAST.kidA.faceGrin, handR: t > 77.8 ? [0.6, 1.45 + 0.1 * Math.sin(t * 9), 0.35] : undefined }) },
      { c: "kidB", pose: idle(f, { at: [1.5, 3.9], turn: -0.2, face: CAST.kidB.faceGrin, ph: 2 }) }]; } },
  { t0: 81.0, t1: 91.4, set: "qaran", light: ["afternoon", "afternoon", 0], name: "quiz",
    cam: (t) => CAM(K([[81, [-0.2, 1.65, 7.8]], [91.4, [-0.4, 1.6, 7.3]]], t), [-0.6, 1.55, 4.6], 34),
    bird: (t) => t < 88.2 ? perchState(t, [0.6, QARAN_WALL[1] + 0.36, 4.6], { yaw: -1.0, crest: 0.3 + 0.5 * seg(t, 81.6, 81.9), look: -0.2 * seg(t, 84, 84.4), blinks: [83.2, 86.9] })
      : { ...perchState(t, [0.6, QARAN_WALL[1] + 0.36 + 0.35 * Math.abs(Math.sin((t - 88.2) * 5)) * (1 - seg(t, 90, 90.6)), 4.6], { yaw: -1.0, crest: 1 }), flap: t < 90.6 ? 0.8 : 0, ph: t * 3.4 } },
  { t0: 91.4, t1: 98.57, set: "qaran", light: ["dawn", "dawn", 0], name: "title",
    cam: (t) => CAM(K([[91.4, [-0.3, 1.9, 8.8]], [98.6, [-0.5, 1.92, 8.0]]], t), [-0.9, 1.85, 4.6], 36),
    bird: (t) => t < 93.8 ? flyState(t, [[91.4, [-5, 4, 2]], [93.2, [-0.6, 2.2, 4]], [93.8, [0.6, QARAN_WALL[1] + 0.36, 4.6]]], { s: 0.45 })
      : t < 96.6 ? { ...perchState(t, [0.6, QARAN_WALL[1] + 0.36, 4.6], { yaw: -1.0, crest: 0.4 + 0.6 * seg(t, 93.8, 94.0), blinks: [95.2] }), flap: 0.35 * seg(t, 94.3, 94.5) * (1 - seg(t, 95.8, 96.0)), ph: t * 2.2 }
      : flyState(t, [[96.6, [0.6, 1.48, 4.6]], [97.4, [1.6, 2.6, 6.0]], [98.6, [3.5, 4.6, 9.6]]], { s: 0.45, crest: 1 }) },
];
// flight over Qaran (16-22.4): along the terraces, between the towers
const S1KEYS = [[16, [24, 10, 18]], [17.6, [16, 8, 9]], [19.2, [7, 6.6, 2]], [20.8, [-2, 6.2, -3]], [22.4, [-11, 6.6, -9]]];
const S1path = (t) => KL(S1KEYS, t);
const MKEYS = [[35.1, [26, 9, 14]], [37.2, [15, 7, 5]], [39.2, [5, 4.5, 1.5]], [41.2, [1.35, 1.96, 0.6]]];
const TOWER_TOP = 8.85;
// the route on the map board: Yemen (south-west) → Madinah (north-west), with a bend inland
const YEMEN = S.mapXZ(820, 1290), MADINAH = S.mapXZ(560, 560);
const ROUTE = (k) => { const a = YEMEN, b = MADINAH, c = [(a[0] + b[0]) / 2 + 0.9, (a[1] + b[1]) / 2]; const u = 1 - k; const x = u * u * a[0] + 2 * u * k * c[0] + k * k * b[0], z = u * u * a[1] + 2 * u * k * c[1] + k * k * b[1]; return [x, 1.1, z]; };
const shotAt = (t) => SHOTS.find((s) => t >= s.t0 && t < s.t1) ?? SHOTS[SHOTS.length - 1];

// ───────────────────────── the world ─────────────────────────
const mountWorld = (scene, gl) => {
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0;
  const L = mountLights(scene, gl); S.makeMaterials();
  const sets = {};
  // QARAN (Yemen): green terraces, tapering stone tower houses, palm groves, a stone path and walls
  { const g = new THREE.Group(); sets.qaran = g;
    g.add(S.terrain({ terraces: true, amp: 9, flat: 24, col: "#ffe2b8" }));
    const T0 = [[-3, -6.2, 5, 1, [2, 5, 7]], [-10, -9, 4, 2, [3, 6]], [4.5, -10, 4, 3, [2, 4, 7]], [11, -13, 5, 4, [5, 8]], [-15, -3, 3, 5, [3]], [15, -4, 4, 6, [2, 6]], [-7, -20, 5, 7, [4, 7, 9]], [6, -23, 4, 8, [3, 5]], [-1, -30, 6, 9, [6, 9]], [-18, -15, 4, 10, [2]], [19, -18, 5, 11, [4, 7]]];
    g.userData.towers = T0.map(([x, z, fl, sd, lit], i) => { const tw = S.towerHouse({ floors: fl, seed: sd, lit, w: fl > 4 ? 3.6 : 3.3 }); tw.position.set(x, 0, z); tw.rotation.y = (i % 3 - 1) * 0.12; g.add(tw); return tw; });
    for (const [x, z, w, d, sd] of [[7.5, -3.5, 4, 3.5, 1], [-8.5, -1.5, 3.5, 3.5, 2], [-13, -26, 4, 4, 3], [13, -27, 4, 4, 4]]) { const h = S.mudHouse({ w, d, seed: sd, h: 2.8 }); h.position.set(x, 0, z); g.add(h); }
    g.userData.palms = [[-6, 2, 7.5, 1], [5.5, 1.5, 6.8, 2], [-12, -6, 8, 3], [10, -8, 7.2, 4], [1.5, -16, 8.5, 5], [-4, -14, 7, 6], [17, 3, 7.8, 7], [-17, 4, 6.5, 8], [13, -20, 8, 9], [-11, -24, 7.4, 10], [22, -9, 7, 11], [-22, -8, 8.2, 12], [3, -36, 9, 13], [-25, -20, 7, 14], [26, -24, 8, 15]]
      .map(([x, z, h, sd]) => { const p = S.palm({ h, seed: sd, lean: 0.1 + (sd % 3) * 0.04 }); p.position.set(x, 0, z); p.rotation.y = sd; g.add(p); return p; });
    const w1 = S.stoneWall(4.5, 1.06, 3); w1.position.set(-0.4, 0, 4.6); g.add(w1);
    const w2 = S.stoneWall(6.2, 1.1, 4); w2.position.set(-9, 0, 4.4); w2.rotation.y = 0.05; g.add(w2);
    const w3 = S.stoneWall(6, 1.1, 5); w3.position.set(4.8, 0, 3.8); w3.rotation.y = -0.1; g.add(w3);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(3, 40), new THREE.MeshStandardMaterial({ color: 0xc58a50, roughness: 1, map: S.TEX.sand })); path.rotation.x = -Math.PI / 2; path.rotation.z = 0.06; path.position.set(-1.6, 0.02, 0); path.receiveShadow = true; path.userData.noInk = true; g.add(path);
    for (const [x, z, s] of [[2.6, 4.6, 1.2], [3.1, 4.6, 0.9], [-4.6, -2.6, 1.1]]) { const j = S.jar(s); j.position.set(x, x > 1.8 ? 1.1 : 0, z); g.add(j); }
    // the roof of Uways's tower: a terrace where he stands at sunset (TOWER_TOP)
    scene.add(g); }
  // the ROOM of Uways and his mother: plastered stone walls, a small arched window with a sunbeam, floor mats, a clay lamp
  { const g = new THREE.Group(); sets.room = g;
    const wallM = new THREE.MeshStandardMaterial({ color: 0xf0d8b0, roughness: 0.95, map: S.TEX.adobe });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ color: 0xb87a44, map: S.TEX.sand, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.userData.noInk = true; g.add(floor);
    const back = new THREE.Mesh(new THREE.BoxGeometry(8, 3.6, 0.3), wallM); back.position.set(0, 1.8, -1.8); back.receiveShadow = true; g.add(back);
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.6, 8), wallM); left.position.set(-2.6, 1.8, 1); left.receiveShadow = true; g.add(left);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.9), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff0c8).multiplyScalar(1.6), toneMapped: false })); win.position.set(-2.44, 2.0, -1.0); win.rotation.y = Math.PI / 2; g.add(win);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 1.1), S.MAT.gypsum); sill.position.set(-2.25, 1.53, -1.0); g.add(sill);
    const qam = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20, 0, Math.PI), S.MAT.qamB); qam.position.set(-2.44, 2.46, -1.0); qam.rotation.y = Math.PI / 2; g.add(qam);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.0, 4.5, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide })); beam.position.set(-0.9, 1.2, -0.6); beam.rotation.z = 1.0; beam.rotation.y = 0.3; g.add(beam);
    const mat = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 2.0), new THREE.MeshStandardMaterial({ color: 0xc8341c, roughness: 0.9 })); mat.position.set(-0.4, 0.02, 0.1); g.add(mat);
    for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.045, 0.08), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xffc21f : 0x1f5ae0 })); s.position.set(-0.4, 0.025, -0.8 + i * 0.3); g.add(s); }
    const cush = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 10), new THREE.MeshStandardMaterial({ color: 0x1f5ae0, roughness: 0.8 })); cush.scale.set(1.1, 0.35, 1); cush.position.set(-0.7, 0.12, -0.1); g.add(cush);
    const lamp = S.jar(0.5); lamp.position.set(1.5, 0, -1.3); g.add(lamp);
    for (const [x, z] of [[-1.9, -1.4], [-1.5, -1.5], [1.9, -1.4]]) { const j = S.jar(1.3); j.position.set(x, 0, z); g.add(j); }
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.35), S.MAT.wood); shelf.position.set(1.0, 1.9, -1.6); g.add(shelf);
    g.userData.cup = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.1, 12), S.MAT.clay); g.add(g.userData.cup);
    g.userData.stream = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.012, 1, 8), new THREE.MeshStandardMaterial({ color: 0x5ab4ff, roughness: 0.1, transparent: true, opacity: 0.8 })); g.userData.stream.userData.noInk = true; g.add(g.userData.stream);
    g.visible = false; scene.add(g); }
  // MADINAH: sun-dried brick houses along a sandy street, palm groves all around
  { const g = new THREE.Group(); sets.madinah = g;
    g.add(S.terrain({ amp: 3, flat: 30, col: "#fff0d8", seed: 7 }));
    const H = [[-4.5, -2, 4, 3, 4, 1], [5, -1.5, 4.5, 3.2, 4, 2], [-5, -8.5, 4, 3, 4.5, 3], [5.5, -8, 4, 3.4, 4, 4], [-4.5, -15, 4.5, 3, 4, 5], [6, -15, 4, 3, 4, 6], [-12, -6, 5, 3.5, 5, 7], [13, -5, 4, 3, 4, 8], [-12, -14, 4, 3, 4, 9], [12.5, -13, 5, 3.2, 4, 10], [0, -24, 6, 4, 5, 11], [-8, -26, 4, 3, 4, 12], [9, -25, 4, 3, 4, 13]];
    H.forEach(([x, z, w, h, d, sd]) => { const m = S.mudHouse({ w, h, d, seed: sd, lit: sd % 3 === 0 ? 1 : 0 }); m.position.set(x, 0, z); m.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; g.add(m); });
    const wl = S.stoneWall(3.2, 1.5, 9); wl.position.set(-0.6, 0, 0.6); g.add(wl);
    g.userData.palms = [];
    for (let i = 0; i < 46; i++) { const r = S.rng(300 + i), a = r() * Math.PI * 2, d = 16 + r() * 34; const x = Math.cos(a) * d, z = Math.sin(a) * d - 8; if (Math.abs(x) < 9 && z > -30 && z < 6) continue;
      const p = S.palm({ h: 6.5 + r() * 3.5, seed: 40 + i, lean: 0.08 + r() * 0.12, dates: i % 2 === 0 }); p.position.set(x, 0, z); p.rotation.y = r() * 6; g.add(p); g.userData.palms.push(p); }
    for (const [x, z, h, sd] of [[-2.6, 3.5, 7, 91], [3.4, 4.5, 6.4, 92], [8, 1, 7.6, 93]]) { const p = S.palm({ h, seed: sd }); p.position.set(x, 0, z); g.add(p); g.userData.palms.push(p); }
    g.visible = false; scene.add(g); }
  // DESERT road to Madinah: dunes, a few palms and the first houses behind the camera
  { const g = new THREE.Group(); sets.desert = g;
    g.add(S.dunes({}));
    g.userData.palms = [[6, 4, 7, 61], [9, -2, 8, 62], [-6, 6, 7.4, 63], [11, 7, 6.6, 64], [-9, -9, 7.8, 65]].map(([x, z, h, sd]) => { const p = S.palm({ h, seed: sd }); p.position.set(x, 0, z); g.add(p); return p; });
    const hs = S.mudHouse({ w: 4, d: 4, seed: 70 }); hs.position.set(9, 0, 9); g.add(hs);
    g.userData.camels = ["#d8401a", "#1f5ae0", "#e8a51a"].map((c, i) => { const cm = S.camel({ cloth: c, seed: i + 1 }); g.add(cm); return cm; });
    g.visible = false; scene.add(g); }
  // MAP board in a dark-blue void
  { const g = new THREE.Group(); sets.map = g;
    const b = S.mapBoard(); g.add(b);
    const pinM = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 });
    g.userData.pins = [[YEMEN, "#ffc21f"], [MADINAH, "#1f5ae0"]].map(([p, c]) => { const pin = new THREE.Group(); const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 14), pinM(c)); head.position.y = 1.2; const stick = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.1, 10), pinM("#ffffff")); stick.rotation.x = Math.PI; stick.position.y = 0.55; pin.add(head, stick); pin.position.set(p[0], 0.3, p[1]); g.add(pin); return pin; });
    const pts = [...Array(41)].map((_, i) => new THREE.Vector3(...ROUTE(i / 40)).setY(0.42));
    g.userData.route = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.09, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc21f).multiplyScalar(1.2), toneMapped: false })); g.add(g.userData.route);
    g.visible = false; scene.add(g); }
  // ink on all the hard-surface sets (palms and fronds are skipped: noInk)
  for (const k of ["qaran", "room", "madinah", "desert"]) inkOutline(sets[k], { width: 0.03, min: 1.4, max: 4 });
  // Hudhud + moon + golden glow
  const bird = S.hudhud(); inkOutline(bird, { width: 0.02, min: 1.2, max: 3.5 }); scene.add(bird);
  const moon = new THREE.Group();
  const md = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff2c8).multiplyScalar(1.25), toneMapped: false, fog: false })); moon.add(md);
  const mh = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: 0xbcd0ff, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, transparent: true, opacity: 0.55 })); mh.scale.setScalar(7); moon.add(mh);
  scene.add(moon);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: 0xffc860, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true })); glow.scale.setScalar(5); scene.add(glow);
  const chars = new THREE.Group(); chars.scale.setScalar(DS); scene.add(chars);
  const props = new THREE.Group(); scene.add(props);
  const jarR = S.jar(1.1); props.add(jarR);
  return { L, sets, bird, moon, glow, chars, props, jarR, load: () => L.load(skyUrls(staticFile)) };
};

const Inner: React.FC = () => {
  const F = useCurrentFrame(), t = F / FPS;
  const { camera, scene, gl, advance, invalidate } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const W = useMemo(() => mountWorld(scene, gl), [scene, gl]);
  const [handle] = useState(() => delayRender("skies"));
  useEffect(() => { (async () => { try { await W.load(); } catch (e) { console.error(e); } advance(performance.now()); requestAnimationFrame(() => { advance(performance.now()); continueRender(handle); }); })(); }, [W, handle, advance]);

  const sh = shotAt(t);
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === sh.set;
  const c = sh.cam(t);
  cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(new THREE.Vector3(...c.target)); cam.fov = c.fov; cam.near = 0.05; cam.far = 2500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  scene.userData.camera = cam;
  const e = W.L.blend(sh.light[0], sh.light[1], sh.light[2]);
  W.L.light.fit(cam, sh.set === "map" ? 22 : 30, 16);
  INK.color.set(sh.light[0] === "night" ? "#0a0f26" : "#2a140a");
  if (sh.set === "map") { scene.background = new THREE.Color("#0b1f5c"); scene.environmentIntensity = 0.6; }
  // set animation
  const set = W.sets[sh.set];
  (set.userData.palms ?? []).forEach((p) => S.swayPalm(p, t));
  if (sh.set === "qaran") { const tw = set.userData.towers, night = sh.light[0] === "night";
    if (sh.lights) { const on = [16.7, 16.7, 16.7, 16.7, 17.5, 18.4, 20.4, 21.1]; tw.forEach((w, i) => S.lightTower(w, (j) => (j + i) % 3 === 0 && t >= on[(i + j) % on.length])); }
    else tw.forEach((w, i) => S.lightTower(w, (j) => night ? (j + i) % 2 === 0 : (j + i) % 5 === 0)); }
  if (sh.set === "desert") { const cs = sh.camels ? sh.camels(t) : []; set.userData.camels.forEach((cm, i) => { const s = cs[i]; cm.visible = !!s; if (!s) return; cm.position.set(s.p[0], 0, s.p[2]); cm.rotation.y = s.yaw; S.poseCamel(cm, t, s.walk); }); }
  if (sh.set === "map") { const pins = set.userData.pins; [49.1, 49.7].forEach((tp, i) => { const k = seg(t, tp, tp + 0.25); pins[i].position.y = 0.3 + (1 - k) * 4; pins[i].visible = t > tp - 0.05; });
    const r = set.userData.route, k = seg(t, 49.4, 51.6); r.geometry.setDrawRange(0, Math.floor(k * r.geometry.index.count / 3) * 3); }
  // moon (night shots): low over the village, big for the hero shot
  W.moon.visible = sh.light[0] === "night" && sh.light[2] < 0.3;
  if (W.moon.visible) { const mp = sh.name === "hero" ? [-0.8, 19.8, -14] : [-14, 26, -60], ms = sh.name === "hero" ? 3.4 : 4.5; W.moon.position.set(...mp); W.moon.scale.setScalar(ms); W.moon.lookAt(cam.position); }
  W.glow.visible = !!sh.glow; if (sh.glow) { const k = seg(t, 62.6, 63.0); W.glow.position.set(0, 1.45, 0.1); W.glow.scale.setScalar(2.5 + 2.5 * k + 0.2 * Math.sin(t * 4)); W.glow.material.opacity = 0.35 + 0.45 * k; }
  // the bird
  const b = sh.bird ? sh.bird(t) : null; W.bird.visible = !!b;
  if (b) { W.bird.position.set(...b.p); W.bird.rotation.set(0, b.yaw ?? 0, b.pitch ?? 0, "YXZ"); W.bird.rotation.z = b.pitch ?? 0; W.bird.scale.setScalar(b.s ?? 0.45); S.poseHudhud(W.bird, { ...b, t }); }
  // characters (rebuilt every frame from the pose: a pure function of the frame)
  const camD = W.chars.worldToLocal(cam.position.clone()), kd = e.character.key.dir;
  const env = { cam: [camD.x, camD.y, camD.z], light: [kd[0], kd[1], kd[2]], shadow: e.character.shadow, shadowStrength: e.character.shadowStrength, shadowLength: e.character.shadowLength };
  const cast = sh.cast ? sh.cast(F) : [];
  W.jarR.visible = false; const room = W.sets.room; room.userData.cup.visible = false; room.userData.stream.visible = false;
  useLayoutEffect(() => {
    const gs = cast.map((m) => { const st = CAST[m.c]; const g = buildCharacter(m.pose, st.style, m.y ? { ...env, cam: [env.cam[0], env.cam[1] - D(m.y), env.cam[2]] } : env); if (m.y) g.position.y = D(m.y); return g; });
    gs.forEach((g) => W.chars.add(g));
    cast.forEach((m) => {
      if (m.jar) { const h = m.pose.handR, y = (m.y ?? 0); W.jarR.visible = true; W.jarR.position.set(h[0] * DS, h[1] * DS + y - 0.08, h[2] * DS); W.jarR.rotation.set(0, 0, m.pour ? -1.9 * m.pour : 0); W.jarR.scale.setScalar(m.pour !== undefined ? 0.75 : 1.0);
        if (m.pour > 0.6) { const s = room.userData.stream, top = [W.jarR.position.x - 0.28, W.jarR.position.y + 0.12, W.jarR.position.z]; const cupP = [-0.45 * 1 + 0.0, 0.42 * 1, 0.35]; s.visible = true; const len = Math.max(0.05, top[1] - (cupP[1] * 1)); s.position.set((top[0] + cupP[0]) / 2, (top[1] + cupP[1]) / 2, (top[2] + cupP[2]) / 2); s.scale.set(1, len, 1); s.lookAt(new THREE.Vector3(...cupP)); s.rotateX(Math.PI / 2); } }
      if (m.cup) { const cu = room.userData.cup; cu.visible = true; cu.position.set(m.cup[0] * DS, m.cup[1] * DS - 0.02, m.cup[2] * DS); }
    });
    W.L && applySiteLight(W.chars, { color: e.character.color, ambient: e.character.ambient, lamps: [] });
    invalidate();
    return () => gs.forEach((g) => { W.chars.remove(g); disposeCharacter(g); });
  });
  return null;
};

// ───────────────────────── overlays (Arabic, brand fonts) ─────────────────────────
const NAVY = "#06124a", YEL = "#ffc21f", CREAM = "#fff6e0";
const FontLoader: React.FC = () => { const [h] = useState(() => delayRender("fonts"));
  useEffect(() => { const fs = [new FontFace("Lalezar", `url(${staticFile("fonts/Lalezar-Regular.ttf")})`), new FontFace("Marhey", `url(${staticFile("fonts/Marhey.ttf")})`, { weight: "300 700" }), new FontFace("Baloo", `url(${staticFile("fonts/Baloo.ttf")})`, { weight: "400 800" })];
    Promise.all(fs.map((f) => f.load().then((x) => document.fonts.add(x)))).then(() => continueRender(h)).catch(() => continueRender(h)); }, [h]); return null; };
const pop = (t, a) => { const k = Math.min(1, Math.max(0, (t - a) / 0.35)); return k <= 0 ? 0 : 1 + 0.18 * Math.sin(k * Math.PI) * (1 - k) * 3 - 0 * k; };
const Strip: React.FC<{ t: number; a: number; b: number; text: string; x: string; y: number; size?: number; rot?: number }> = ({ t, a, b, text, x, y, size = 64, rot = -2 }) => {
  if (t < a || t > b) return null; const k = Math.min(1, (t - a) / 0.3), out = Math.min(1, Math.max(0, (b - t) / 0.25)), s = (k < 1 ? 0.6 + 0.55 * Math.sin(k * Math.PI / 2) - 0.15 * Math.sin(k * Math.PI) : 1) * out;
  return <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${s})`, background: YEL, color: NAVY, border: `7px solid ${NAVY}`, borderRadius: 26, padding: "4px 38px 14px", fontFamily: "Marhey", fontWeight: 700, fontSize: size, direction: "rtl", whiteSpace: "nowrap", boxShadow: `0 10px 0 ${NAVY}, 0 18px 40px rgba(0,0,0,.35)` }}>{text}</div>;
};
const Logo: React.FC<{ s: number; y?: string }> = ({ s, y = "46%" }) => s <= 0 ? null : (
  <div style={{ position: "absolute", left: "50%", top: y, transform: `translate(-50%,-50%) rotate(-3deg) scale(${s})`, background: YEL, border: `10px solid ${NAVY}`, borderRadius: 44, padding: "6px 64px 30px", boxShadow: `0 16px 0 ${NAVY}, 0 30px 60px rgba(0,0,0,.4)` }}>
    <div style={{ fontFamily: "Lalezar", fontSize: 150, color: NAVY, WebkitTextStroke: `6px ${CREAM}`, paintOrder: "stroke", direction: "rtl", lineHeight: 1.25, whiteSpace: "nowrap" }}>حكايات هدهود</div></div>);
const SUBS = LINES.map((l) => ({ text: l.text, a: TIMING.starts[l.id], b: TIMING.starts[l.id] + DUR[l.id] + 0.15 }));
const Overlays: React.FC = () => {
  const F = useCurrentFrame(), t = F / FPS;
  const sub = SUBS.find((s) => t >= s.a && t < s.b);
  const iris = t > 3.5 && t < 4.2 ? seg(t, 3.5, 4.05) : 0;
  const quiz = t >= 81.2 && t < 91.4, quizIn = seg(t, 81.2, 81.6) * (1 - seg(t, 91.0, 91.4));
  const card = (label, ok, i) => { const a = i ? 83.2 : 82.8, k = seg(t, a, a + 0.3), right = ok && t > 88.2, wrong = !ok && t > 88.2;
    return <div key={label} style={{ width: 430, height: 230, borderRadius: 40, background: right ? YEL : CREAM, border: `9px solid ${NAVY}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${k * (right ? 1.12 + 0.04 * Math.sin(t * 8) : wrong ? 0.92 : 1)}) rotate(${i ? 3 : -3}deg)`, opacity: wrong ? 0.45 : 1, boxShadow: right ? `0 0 0 14px rgba(255,194,31,.5), 0 14px 0 ${NAVY}` : `0 14px 0 ${NAVY}`, fontFamily: "Marhey", fontWeight: 700, fontSize: 92, color: NAVY, direction: "rtl" }}>{label}{right ? " ✓" : ""}</div>; };
  const countN = t >= 85.5 && t < 88.0 ? (t < 86.3 ? "٣" : t < 87.1 ? "٢" : "١") : null, cT = t >= 87.1 ? 87.1 : t >= 86.3 ? 86.3 : 85.5;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 75% at 50% 46%, rgba(0,0,0,0) 60%, rgba(6,18,74,0.32) 100%)" }} />
      {/* intro sting */}
      {t < 4.2 && <Logo s={t < 1.0 ? 0 : (t < 1.35 ? 0.4 + 0.8 * Math.sin(((t - 1.0) / 0.35) * Math.PI / 2) - 0.2 * Math.sin(((t - 1.0) / 0.35) * Math.PI) : 1) * (1 - seg(t, 3.3, 3.6))} y="19%" />}
      <Strip t={t} a={1.8} b={3.4} text="مع هدهود المستكشف" x="50%" y={355} size={52} rot={2} />
      {/* place and hadith strips */}
      <Strip t={t} a={19.5} b={22.2} text="قَرَن · اليَمَن" x="76%" y={150} />
      <Strip t={t} a={41.4} b={47.9} text="لهُ والدةٌ هو بها بَرّ" x="50%" y={150} size={66} />
      <Strip t={t} a={43.7} b={47.9} text="فإنِ استطعتَ أن يستغفرَ لك فافعل" x="50%" y={300} size={58} rot={1.5} />
      <Strip t={t} a={49.1} b={53.6} text="اليَمَن" x="57%" y={830} size={52} rot={0} />
      <Strip t={t} a={49.7} b={53.6} text="المدينة" x="41%" y={250} size={52} rot={0} />
      <Strip t={t} a={51.4} b={53.6} text="أكثر من 1000 كم" x="72%" y={520} size={62} rot={-3} />
      <Strip t={t} a={58.6} b={62.4} text="أفيكم أُوَيسُ بنُ عامر؟" x="50%" y={170} size={62} />
      {/* quiz */}
      {quiz && <AbsoluteFill style={{ background: `rgba(6,18,74,${0.35 * quizIn})` }} />}
      <Strip t={t} a={81.4} b={91.2} text="سؤال المستكشف! من أين كان أُوَيس؟" x="50%" y={150} size={68} rot={-1.5} />
      {quiz && <div style={{ position: "absolute", top: 330, left: 60, right: 640, display: "flex", justifyContent: "center", gap: 80, direction: "rtl", opacity: quizIn }}>{card("اليَمَن", true, 0)}{card("مِصر", false, 1)}</div>}
      {countN && <div style={{ position: "absolute", left: "34%", top: 700, transform: `translate(-50%,-50%) scale(${1.25 - 0.25 * seg(t, cT, cT + 0.25)})`, width: 170, height: 170, borderRadius: 999, background: NAVY, color: YEL, border: `8px solid ${YEL}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Lalezar", fontSize: 120 }}>{countN}</div>}
      {/* title */}
      {t >= 91.6 && <Logo s={(t < 91.95 ? 0.4 + 0.8 * Math.sin(((t - 91.6) / 0.35) * Math.PI / 2) - 0.2 * Math.sin(((t - 91.6) / 0.35) * Math.PI) : 1) * (1 - seg(t, 97.6, 98.2))} y="30%" />}
      <Strip t={t} a={92.2} b={98.2} text="الحلقة ١ · أُوَيس القَرَني" x="50%" y={560} size={62} rot={2} />
      {/* subtitles */}
      {sub && !(t >= 92.0 && t < 94.3) && <div style={{ position: "absolute", left: 80, right: 80, bottom: 46, textAlign: "center", direction: "rtl", fontFamily: "Baloo", fontWeight: 800, fontSize: 52, lineHeight: 1.3, color: "#ffffff", WebkitTextStroke: `9px ${NAVY}`, paintOrder: "stroke" }}>{sub.text}</div>}
      {/* iris to black at the end of the sting, fade at the end */}
      {iris > 0 && <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 50%, rgba(0,0,0,0) ${Math.max(0, 75 - 80 * iris)}%, ${NAVY} ${Math.max(0.1, 76 - 80 * iris)}%)` }} />}
      {t > 4.2 && t < 4.6 && <AbsoluteFill style={{ background: NAVY, opacity: 1 - seg(t, 4.2, 4.6) }} />}
      {t > 97.8 && <AbsoluteFill style={{ background: NAVY, opacity: seg(t, 97.8, 98.5) }} />}
    </AbsoluteFill>);
};

export const Film: React.FC<{ audio?: boolean }> = ({ audio = true }) => (
  <AbsoluteFill style={{ backgroundColor: "#0b1f5c" }}>
    <FontLoader />
    <ThreeCanvas width={WIDTH} height={HEIGHT} shadows gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 40, near: 0.05, far: 2500 }}>
      <Inner />
    </ThreeCanvas>
    <Overlays />
    {audio && <Audio src={staticFile("audio/mix.wav")} />}
  </AbsoluteFill>
);
