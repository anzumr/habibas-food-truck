/**
 * The choreography. Everything here is a pure function of time: no canvas, no
 * state. That is what makes any frame reproducible, scrubbable and testable.
 *
 * World units: ground is y = 0, up is negative, x runs along the pavement.
 * "near" is the limb closer to the viewer (his right), "far" is his left.
 */
import { TAU, bell, clamp, easeOut, inv, lerp, mix, rot, spline, ss, track } from './util.js';

export const V = 640;            // running speed, units/s
export const CYCLE = 0.66;       // one full stride (two steps)
export const STANCE = 0.36;      // share of the cycle a foot is planted
export const STOP = 3200;        // where he pulls up
export const TRUCK_X = STOP + 78; // tail of the truck
export const X0 = 192;
export const BALL_R = 27;

export const BEAT = {
  chip: 2.589, takeoff: 2.78, land: 3.52,
  brake: 4.35, brakeEnd: 5.4,
  trap: 5.12, dragEnd: 5.5,
  serve: 5.0, squirt: 5.62, squirtEnd: 6.5,
  reach: 6.45, grab: 6.95, chest: 7.35, pose: 8.0,
  write: 8.15, lettersEnd: 10.2, swoosh: 10.25, writeEnd: 10.95,
  settled: 11.6,
};
export const DURATION = BEAT.settled;
/** After the story, everything repeats exactly every `len` seconds, so the tail can loop as video. */
export const LOOP = { from: 12.8, len: 14 };
/** rate * t, except that past LOOP.from the rate is nudged so a whole number of `unit`s fits in one loop. */
export const lin = (t, rate, unit = TAU) => (t <= LOOP.from ? rate * t : rate * LOOP.from + ((Math.max(1, Math.round((rate * LOOP.len) / unit)) * unit) / LOOP.len) * (t - LOOP.from));
export const HYDRANT_X = X0 + V * 3.15;
export const PIGEON_X = 1430;
export const COUNTER = { x: TRUCK_X + 118, y: -236 };

const ANKLE = 18; // ankle height above the sole

export function playerX(t) {
  if (t <= BEAT.brake) return X0 + V * t;
  const D = BEAT.brakeEnd - BEAT.brake, u = inv(BEAT.brake, BEAT.brakeEnd, t);
  // Cubic roll-off: starts at V, ends at rest, lands exactly on STOP.
  const xb = X0 + V * BEAT.brake, dist = STOP - xb;
  const natural = (V * D) / 3;
  return xb + natural * (1 - Math.pow(1 - u, 3)) + (dist - natural) * ss(0, 1, u);
}

const HALF = (V * CYCLE * STANCE) / 2;
const SWING = [
  { u: 0, x: -HALF, y: 0, r: 0.5 },
  { u: 0.2, x: -128, y: -58, r: 1.25 },
  { u: 0.45, x: -58, y: -104, r: 1.0 },
  { u: 0.7, x: 62, y: -66, r: 0.12 },
  { u: 0.88, x: 112, y: -20, r: -0.3 },
  { u: 1, x: HALF, y: 0, r: -0.12 },
];
const frac = (v) => v - Math.floor(v);

/** Foot path of the run. During stance it moves back at exactly V, so it never slides. */
export function runFoot(phase) {
  const p = frac(phase);
  if (p < STANCE) {
    const u = p / STANCE;
    return { x: lerp(HALF, -HALF, u), y: 0, r: u > 0.6 ? lerp(0, 0.5, (u - 0.6) / 0.4) : lerp(-0.12, 0, u / 0.6) };
  }
  return spline(SWING, (p - STANCE) / (1 - STANCE));
}
export const phaseNear = (t) => t / CYCLE;
export const TOUCH = STANCE + (1 - STANCE) * 0.88;

const ARM = [
  { u: 0, x: 66, y: 22, r: 0 },
  { u: 0.5, x: -62, y: 66, r: 0 },
  { u: 1, x: 66, y: 22, r: 0 },
];
function runArm(phase) {
  const c = 0.5 + 0.5 * Math.cos(frac(phase) * TAU);
  const a = ARM[1], b = ARM[0];
  return { x: lerp(a.x, b.x, c), y: lerp(a.y, b.y, c) - 14 * Math.sin(c * Math.PI), k: lerp(-1, -1, c) };
}

/** Torso frame: neck and shoulder positions for a hip, lean and body yaw (1 = side on, 0 = facing us). */
export function torso(hip, lean, yaw) {
  const at = (x, y) => { const p = rot(x, y, lean); return { x: hip.x + p.x, y: hip.y + p.y }; };
  return {
    neck: at(lerp(0, 5, yaw), -122),
    near: at(lerp(-36, -6, yaw), -101),
    far: at(lerp(36, 10, yaw), -102),
  };
}

function runPose(t) {
  const pn = phaseNear(t), pf = pn + 0.5;
  const near = runFoot(pn), far = runFoot(pf);
  // Two bounces per stride: lowest mid-stance, highest in flight.
  const bob = Math.cos((frac(pn) - STANCE / 2) * 2 * TAU);
  const hip = { x: -2, y: -168 + 9 * bob };
  const lean = 0.2 + 0.03 * bob;
  const T = torso(hip, lean, 1);
  const an = runArm(pn + 0.5 - 0.06), af = runArm(pn - 0.06);
  return {
    hip, lean, yaw: 0.86 + 0.14 * Math.sin(frac(pn) * TAU),
    near: { x: near.x, y: near.y - ANKLE, r: near.r }, far: { x: far.x, y: far.y - ANKLE, r: far.r },
    nearHand: { x: T.near.x + an.x, y: T.near.y + an.y, k: -1 },
    farHand: { x: T.far.x + af.x, y: T.far.y + af.y, k: -1 },
    head: { yaw: 1, tilt: -0.1 + 0.03 * bob },
  };
}

function leapPose(t) {
  const u = inv(BEAT.takeoff, BEAT.land, t);
  const y = -158 * 4 * u * (1 - u);
  const hip = { x: 0, y: -172 + y };
  const lean = lerp(0.12, 0.26, u);
  const T = torso(hip, lean, 0.8);
  const open = Math.sin(Math.PI * clamp(u * 1.05));
  return {
    hip, lean, yaw: 0.8,
    near: { x: lerp(70, 132, open), y: hip.y + lerp(150, 62, open), r: lerp(-0.1, -0.35, open) },
    far: { x: lerp(-70, -128, open), y: hip.y + lerp(150, 84, open), r: lerp(0.5, 1.35, open) },
    nearHand: { x: T.near.x - 84 * open - 20, y: T.near.y - 26 * open + 20, k: 1 },
    farHand: { x: T.far.x + 92 * open + 14, y: T.far.y - 48 * open + 10, k: -1 },
    head: { yaw: 0.85, tilt: -0.12 },
  };
}

function brakePose(t) {
  const j = Math.sin(t * 46) * 1.4 * (1 - ss(4.9, 5.2, t));
  const hip = { x: -34, y: -140 + j };
  const lean = -0.3;
  const T = torso(hip, lean, 0.8);
  return {
    hip, lean, yaw: 0.8,
    far: { x: 78, y: -ANKLE, r: -0.42 },
    near: { x: -62, y: -ANKLE - 6, r: 0.35 },
    nearHand: { x: T.near.x - 84, y: T.near.y - 6, k: 1 },
    farHand: { x: T.far.x + 82, y: T.far.y - 28, k: -1 },
    head: { yaw: 1, tilt: 0.16 },
  };
}

const breath = (t) => Math.sin(lin(t, 2.6));

/** Standing with the sole on the ball, watching the window. */
function waitPose(t) {
  const eager = bell(5.6, 5.9, 6.3, 6.6, t) * Math.abs(Math.sin((t - 5.6) * 8.4)) * 7;
  const hip = { x: -14, y: -176 + breath(t) * 1.6 - eager };
  const lean = 0.06;
  const T = torso(hip, lean, 0.7);
  const b = ballAt(t);
  const rub = bell(5.7, 5.95, 6.25, 6.5, t);
  const w = Math.sin(t * 17) * 5 * rub;
  return {
    hip, lean, yaw: 0.7,
    near: { x: -34, y: -ANKLE, r: 0 },
    far: { x: b.x - playerX(t) - 4, y: -2 * BALL_R - ANKLE + 3, r: -0.1 },
    nearHand: { x: lerp(T.near.x - 22, T.near.x + 52, rub), y: lerp(T.near.y + 88, T.near.y + 50 + w, rub), k: -1 },
    farHand: { x: lerp(T.far.x + 28, T.far.x + 46, rub), y: lerp(T.far.y + 86, T.far.y + 52 - w, rub), k: -1 },
    head: { yaw: 1, tilt: -0.08 - 0.05 * rub },
  };
}

function reachPose(t) {
  const p = waitPose(t);
  const hip = { x: 4, y: -172 }, lean = 0.3, T = torso(hip, lean, 0.62);
  return {
    ...p, hip, lean, yaw: 0.62,
    nearHand: { x: T.near.x - 34, y: T.near.y + 74, k: -1 },
    farHand: { x: COUNTER.x - STOP - 52, y: COUNTER.y + 2, k: -1 },
    head: { yaw: 1, tilt: 0.02 },
  };
}

function chestPose(t) {
  const p = waitPose(t);
  const hip = { x: -14, y: -172 }, lean = 0.02, T = torso(hip, lean, 0.3);
  return {
    ...p, hip, lean, yaw: 0.3,
    nearHand: { x: T.near.x + 14, y: T.near.y + 56, k: -1 },
    farHand: { x: T.far.x + 2, y: T.far.y + 58, k: 1 },
    head: { yaw: 0.45, tilt: 0.1 },
  };
}

/** The arms-wide celebration from the posters on the truck, plus dinner. */
function heroPose(t) {
  const p = waitPose(t);
  const b = breath(t), sway = Math.sin(lin(t, 1.3));
  const hip = { x: -14 + sway * 1.5, y: -177 + b * 2 };
  const lean = -0.035 + sway * 0.012;
  const T = torso(hip, lean, 0.04);
  return {
    ...p, hip, lean, yaw: 0.04,
    nearHand: { x: T.near.x - 103, y: T.near.y - 30 + b * 3.5, k: 1 },
    farHand: { x: T.far.x + 100, y: T.far.y - 20 - b * 4, k: -1 },
    head: { yaw: 0.12, tilt: -0.05 + sway * 0.03 },
  };
}

export function pose(t) {
  let p = runPose(t);
  p = mix(p, leapPose(t), bell(BEAT.takeoff - 0.1, BEAT.takeoff + 0.1, BEAT.land - 0.13, BEAT.land + 0.06, t));
  if (t > BEAT.brake) p = mix(p, brakePose(t), ss(BEAT.brake, BEAT.brake + 0.22, t));
  if (t > 4.9) p = mix(p, waitPose(t), ss(4.92, BEAT.trap + 0.22, t));
  // Lift the far foot over the ball instead of through it.
  if (t > 4.9 && t < 5.4) p = { ...p, far: { ...p.far, y: p.far.y - 34 * bell(4.92, 5.05, 5.06, 5.22, t) } };
  if (t > BEAT.reach) p = mix(p, reachPose(t), ss(BEAT.reach, BEAT.grab - 0.06, t));
  if (t > BEAT.grab) p = mix(p, chestPose(t), ss(BEAT.grab + 0.04, BEAT.chest + 0.06, t));
  if (t > BEAT.chest) p = mix(p, heroPose(t), easeOut(inv(BEAT.chest + 0.08, BEAT.pose, t), 2.4));
  // A little overshoot as he hits the pose.
  const hit = bell(7.72, 7.9, 7.92, 8.3, t);
  if (hit > 0) p = { ...p, hip: { ...p.hip, y: p.hip.y - 10 * hit } };
  return p;
}

export function face(t) {
  const run = 1 - ss(3.7, 4.1, t);
  const smell = bell(3.75, 4.0, 4.9, 5.3, t);
  const win = ss(7.45, 7.85, t);
  const blinkAt = [1.35, 3.62, 5.3, 6.85, 9.1];
  let open = 1;
  for (const b of blinkAt) open *= 1 - bell(b, b + 0.05, b + 0.06, b + 0.14, t);
  if (t > LOOP.from) { const m = (t - LOOP.from) % 3.5; open *= 1 - bell(2, 2.05, 2.06, 2.14, m); }
  const nearBall = 0.5 + 0.5 * Math.sin(t * 5);
  return {
    open: open * (1 + 0.22 * smell),
    look: {
      x: track([[3.6, 0.55], [4, 0.9], [7, 0.8], [7.5, -0.3], [8, 0], [8.7, -0.6], [10.4, -0.1], [11, 0]], t),
      y: track([[2.4, 0.5], [2.75, -0.7], [3.3, -0.3], [3.7, 0.3], [4, 0], [5, -0.1], [5.6, 0.45], [7.4, 0.6], [7.9, 0], [8.6, -0.7], [10.4, -0.5], [11, 0]], t) + run * 0.12 * nearBall,
    },
    brow: 0.25 * run + 0.9 * smell + 0.35 * win + 0.5 * bell(5.5, 5.8, 6.4, 6.8, t),
    mouth: 0.35 + 0.45 * smell + 0.65 * win + 0.3 * bell(5.6, 5.9, 6.4, 6.7, t) + 0.35 * bell(2.7, 2.9, 3.4, 3.7, t),
  };
}

/** Ball centre (x, y) and roll angle. */
export function ballAt(t) {
  const px = playerX(t), G = -BALL_R;
  const touchT = (n) => CYCLE * (n + TOUCH);
  const lead = 112 + 40;
  let x, y = G;
  if (t < BEAT.chip) {
    // Ordinary dribble: nudged on every stride, then he runs back onto it.
    const n = Math.floor(t / CYCLE - TOUCH), p = (t - touchT(n)) / CYCLE;
    x = px + lead + 96 * 4 * p * (1 - p);
    y = G - 12 * Math.abs(Math.sin(p * Math.PI * 2)) * (1 - p);
  } else if (t < touchT(5)) {
    // Chip it over the hydrant.
    const p = (t - BEAT.chip) / (touchT(5) - BEAT.chip);
    x = px + lead + 130 * 4 * p * (1 - p);
    const air = 0.86, a = (t - BEAT.chip) / air;
    if (a < 1) y = G - 330 * 4 * a * (1 - a);
    else { const b = clamp((t - BEAT.chip - air) / 0.36); y = G - 58 * 4 * b * (1 - b); }
  } else {
    const t0 = touchT(5), xs = playerX(t0) + lead, rest = STOP + 146;
    x = lerp(xs, rest, easeOut(inv(t0, BEAT.trap - 0.06, t), 2));
    x = lerp(x, STOP + 84, ss(BEAT.trap + 0.02, BEAT.dragEnd, t)); // sole drag-back
    if (t > BEAT.pose) x += Math.sin(lin(t, 1.3) - BEAT.pose * 1.3) * 3 * ss(BEAT.pose, BEAT.pose + 1, t);
  }
  return { x, y, a: x / BALL_R };
}

/** Who has the platter, where it is, how much sauce is on it. */
export function platterAt(t) {
  const c = COUNTER;
  const slide = easeOut(inv(BEAT.serve, BEAT.serve + 0.5, t), 3);
  const counter = { x: lerp(c.x + 150, c.x, slide), y: lerp(c.y - 34, c.y, ss(0, 0.6, slide)), tilt: 0, face: 0.3 };
  const px = playerX(t);
  const sauce = inv(BEAT.squirt + 0.08, BEAT.squirtEnd, t);
  if (t < BEAT.grab - 0.06) return { ...counter, sauce, show: slide > 0 ? 1 : 0, held: false };
  const p = pose(t);
  const inFar = { x: px + p.farHand.x + 54, y: p.farHand.y - 3, tilt: -0.04, face: 0.32 };
  const both = { x: px + (p.nearHand.x + p.farHand.x) / 2, y: (p.nearHand.y + p.farHand.y) / 2 - 6, tilt: 0, face: 0.4 };
  const inNear = { x: px + p.nearHand.x - 16, y: p.nearHand.y - 8, tilt: 0.05, face: 0.52 };
  let q = mix(counter, inFar, ss(BEAT.grab - 0.06, BEAT.grab + 0.06, t));
  q = mix(q, both, ss(BEAT.grab + 0.08, BEAT.chest, t));
  q = mix(q, inNear, ss(BEAT.chest, BEAT.chest + 0.28, t));
  return { ...q, sauce, show: 1, held: true };
}

export function vendorAt(t) {
  const idle = Math.sin(lin(t, 2.1));
  const p = platterAt(t);
  const serve = bell(4.6, 4.95, 5.45, 5.6, t);
  const squirt = bell(5.5, 5.66, 6.5, 6.75, t);
  const wave = ss(7.2, 7.6, t);
  const zig = t < BEAT.pose ? Math.sin((t - BEAT.squirt) * 21) : 0;
  const bx = TRUCK_X + 236;
  return {
    x: bx - 10 * squirt, y: -238 + idle * 1.2, lean: -0.1 * squirt - 0.05 * serve,
    look: t < 7 ? -0.8 : -0.4, smile: 0.4 + 0.6 * wave,
    left: mix(mix({ x: bx - 78, y: -246 }, { x: p.x + 48, y: p.y - 8 }, serve), { x: bx - 92, y: -388 + Math.sin(t * 9) * 7 * bell(7.4, 7.7, 9.2, 9.8, t) }, wave),
    right: mix({ x: bx + 62, y: -252 }, { x: COUNTER.x + 34 + zig * 22, y: -346 + Math.abs(zig) * 5 }, squirt),
    bottle: squirt, squirting: t > BEAT.squirt && t < BEAT.squirtEnd ? 1 : 0, nozzle: { x: COUNTER.x + zig * 36, y: -300 },
  };
}

/** Run-up to the smell of the truck, and steam in general. */
export const aroma = (t) => bell(3.5, 4.0, 5.2, 5.9, t);

/** Camera: world x at screen centre, plus a box that must stay visible. */
export function camera(t, portrait) {
  const px = playerX(t);
  const lead = track([[0, 720], [1.35, 150], [2.6, 150], [3.2, 190], [4.3, 200]], t);
  const run = portrait
    ? { x: px + lead * 0.72, w: 720, h: 620, g: 0.72 }
    : { x: px + lead, w: 760, h: track([[0, 660], [2.4, 640], [3.1, 760], [3.8, 660]], t), g: 0.82 };
  const wait = portrait ? { x: STOP + 118, w: 640, h: 560, g: 0.7 } : { x: STOP + 130, w: 760, h: 600, g: 0.84 };
  const end = portrait ? { x: STOP + 116, w: 770, h: 900, g: 0.815 } : { x: STOP + 92, w: 1130, h: 1040, g: 0.875 };
  let c = mix(run, wait, ss(4.2, 5.35, t));
  c = mix(c, end, ss(BEAT.chest, BEAT.write + 0.35, t));
  return c;
}
