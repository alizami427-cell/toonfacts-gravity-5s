// Shot plan for "5 Detik Tanpa Gravitasi" — timed to voice.wav (64.53 s, 1936 frames @ 30 fps).
import { clamp, lerp, lerp3, ramp, M, camFromKeys, idle, blinkAt, q } from './motion.js';

export const FPS = 30, TOTAL = 1936;

export const SHOTS = [
  { id: 'hook_fun',         a: 0,    b: 92,   light: 'dayCity'    },
  { id: 'hook_doom',        a: 93,   b: 218,  light: 'doomRed'    },
  { id: 'setup_switch',     a: 219,  b: 322,  light: 'dayCity'    },
  { id: 'sec1_title',       a: 323,  b: 356,  light: 'dayCity'    },
  { id: 'sec1_detach',      a: 357,  b: 435,  light: 'dayCity'    },
  { id: 'sec1_coffee',      a: 436,  b: 490,  light: 'dayCity'    },
  { id: 'sec1_car_lift',    a: 491,  b: 545,  light: 'dayCity'    },
  { id: 'sec1_miracle',     a: 546,  b: 614,  light: 'dayCity'    },
  { id: 'sec2_earth',       a: 615,  b: 786,  light: 'space'      },
  { id: 'sec2_wind',        a: 787,  b: 978,  light: 'gale'       },
  { id: 'sec3_beach',       a: 979,  b: 1095, light: 'hypoxia'    },
  { id: 'sec3_aquarium',    a: 1096, b: 1246, light: 'hypoxia'    },
  { id: 'zero_freeze',      a: 1247, b: 1310, light: 'freezeZero' },
  { id: 'gravity_on',       a: 1311, b: 1394, light: 'doomRed'    },
  { id: 'crazy_part',       a: 1395, b: 1488, light: 'doomRed'    },
  { id: 'not_just_you',     a: 1489, b: 1540, light: 'doomRed'    },
  { id: 'rain_chaos',       a: 1541, b: 1738, light: 'doomRed'    },
  { id: 'punchline_safe',   a: 1739, b: 1844, light: 'dayCity'    },
  { id: 'punchline_shadow', a: 1845, b: 1935, light: 'dayCity'    },
];

export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

// ---------- 6 Vivid Lighting Presets (never monotone!) ----------
export const LIGHTS = {
  dayCity: {
    az: 130, el: 48, sky: '#cbe2ff', ground: '#868b7c', hemi: 1.2,
    sun: '#fff5de', sunI: 2.55, fog: '#cce2f8', fogNear: 75, fogFar: 700,
    skyTop: '#2b7cd6', skyHor: '#bce0fa', sunDisc: '#fffbe6', sunSize: 0.0024,
    stars: 0, sat: 1.15, vig: 0.18, shadowExt: 26,
  },
  doomRed: {
    az: 25, el: 16, sky: '#a87898', ground: '#5c4238', hemi: 1.0,
    sun: '#ff9e64', sunI: 2.95, fog: '#d48a6a', fogNear: 48, fogFar: 460,
    skyTop: '#4a2848', skyHor: '#e87a4a', sunDisc: '#ffd898', sunSize: 0.006,
    stars: 0, sat: 1.18, gain: '#fff0e2', vig: 0.30, shadowExt: 28,
  },
  space: {
    az: 42, el: 22, sky: '#243a68', ground: '#0a1020', hemi: 0.65,
    sun: '#ffffff', sunI: 3.1, fog: '#080e1c', fogNear: 120, fogFar: 900,
    skyTop: '#060a16', skyHor: '#101d38', sunDisc: '#000000', sunSize: 0,
    stars: 1.0, sat: 1.24, vig: 0.28, shadowExt: 16,
  },
  gale: {
    az: 95, el: 26, sky: '#8ab0c4', ground: '#4e5c64', hemi: 1.12,
    sun: '#d8eeff', sunI: 2.25, fog: '#7294a8', fogNear: 36, fogFar: 320,
    skyTop: '#243c52', skyHor: '#7ea2b8', sunDisc: '#000000', sunSize: 0,
    stars: 0, sat: 1.08, gain: '#eaf6ff', vig: 0.28, shadowExt: 28,
  },
  hypoxia: {
    az: 120, el: 32, sky: '#6a82c4', ground: '#2c3a56', hemi: 1.05,
    sun: '#cde4ff', sunI: 2.4, fog: '#2e4678', fogNear: 48, fogFar: 480,
    skyTop: '#121b40', skyHor: '#4a6ea8', sunDisc: '#e2f4ff', sunSize: 0.003,
    stars: 0.45, sat: 1.22, gain: '#e8f0ff', lift: '#060818', vig: 0.34, shadowExt: 28,
  },
  freezeZero: {
    az: 110, el: 36, sky: '#7082a4', ground: '#2a303e', hemi: 0.85,
    sun: '#ffe8d0', sunI: 2.8, fog: '#20283c', fogNear: 45, fogFar: 420,
    skyTop: '#141a2c', skyHor: '#424e68', sunDisc: '#000000', sunSize: 0,
    stars: 0.35, sat: 1.15, vig: 0.38, shadowExt: 24,
  },
};

export const lightFor = (S, f) => {
  const L = { ...LIGHTS[S.light] };
  if (S.id === 'setup_switch') L.shadowExt = 36;
  if (S.id === 'punchline_shadow' && f > 1865) {
    const k = M.smooth(ramp(f, 1865, 1916));
    L.vig = lerp(0.18, 0.36, k);
  }
  return L;
};

// ---------- Impact Kicks & White Flashes ----------
const KICKS = [
  { f: 135, a: 0.06 },  // Hook car slam 1
  { f: 158, a: 0.05 },  // Hook rock slam 2
  { f: 180, a: 0.06 },  // Hook car slam 3
  { f: 285, a: 0.045 }, // Scientist switches GRAVITY OFF
  { f: 1293, a: 0.04 }, // "nol."
  { f: 1314, a: 0.07 }, // GRAVITY BACK ON!
  { f: 1410, a: 0.045 },// Hero hits ground safely
  { f: 1555, a: 0.065 },// Rain chaos car 1 slam
  { f: 1590, a: 0.06 }, // Rain chaos taxi slam
  { f: 1625, a: 0.055 },// Boulders smash
  { f: 1665, a: 0.075 },// Giant ocean splash slam!
  { f: 1916, a: 0.085 },// FINAL PUNCHLINE SLAM!!
];

const FLASHES = [
  { f: 93,   d: 5, a: 0.85 },
  { f: 219,  d: 5, a: 0.75 },
  { f: 436,  d: 5, a: 0.7  },
  { f: 491,  d: 4, a: 0.65 },
  { f: 615,  d: 6, a: 0.85 },
  { f: 787,  d: 6, a: 0.8  },
  { f: 979,  d: 6, a: 0.8  },
  { f: 1096, d: 5, a: 0.75 },
  { f: 1311, d: 5, a: 0.85 },
  { f: 1739, d: 6, a: 0.85 },
  { f: 1916, d: 4, a: 0.7  },
];

// ---------- Cameras (19 dynamic, vertical-safe shots) ----------
export const camAt = (f) => {
  const S = shotAt(f);
  let c;
  switch (S.id) {
    case 'hook_fun':
      c = camFromKeys([
        { f: 0,  pos: [0.3, 2.75, 5.2], look: [0.0, 2.75, 0.0], fov: 40, roll: -2.0 },
        { f: 92, pos: [-0.8, 3.65, 6.2], look: [0.0, 3.45, 0.0], fov: 38, roll: 2.5 },
      ], f, { kicks: KICKS });
      break;

    case 'hook_doom':
      c = camFromKeys([
        { f: 93,  pos: [0.2, 1.85, 6.4], look: [0.0, 1.9, -1.0], fov: 44, roll: -3.0 },
        { f: 160, pos: [1.6, 2.55, 9.6], look: [0.0, 1.7, -1.5], fov: 46, roll: -4.5, ease: 'easeOut' },
        { f: 218, pos: [2.2, 2.95, 11.0], look: [0.0, 1.6, -1.5], fov: 45, roll: -2.5 },
      ], f, { kicks: KICKS });
      break;

    case 'setup_switch':
      c = camFromKeys([
        { f: 219, pos: [12.5, 11.5, 11.5], look: [0.0, 4.2, -7.0], fov: 48, roll: 0 },
        { f: 280, pos: [3.2, 3.6, 8.8],    look: [0.0, 3.2, -7.5], fov: 44, roll: 0, path: [[8.5, 7.6, 10.5]] },
        { f: 322, pos: [1.4, 2.3, 6.2],    look: [-0.2, 2.1, -3.5], fov: 40, roll: 0 },
      ], f, { kicks: KICKS });
      c.shadowAt = [0, 1, -4];
      break;

    case 'sec1_title':
      // Crisp full uncropped look at the giant LED billboard "DETIK 1"
      c = camFromKeys([
        { f: 323, pos: [0.0, 5.4, 9.2], look: [0.0, 6.2, -12.6], fov: 44, roll: 0 },
        { f: 356, pos: [0.0, 5.8, 7.2], look: [0.0, 6.2, -12.6], fov: 40, roll: -1.5, ease: 'easeOut' },
      ], f, { kicks: KICKS });
      break;

    case 'sec1_detach':
      c = camFromKeys([
        { f: 357, pos: [-2.4, 1.4, 6.2], look: [0.2, 1.5, 0.0], fov: 42, roll: 0 },
        { f: 435, pos: [-1.2, 2.35, 6.8], look: [0.2, 2.25, 0.0], fov: 40, roll: 2.0 },
      ], f, { kicks: KICKS });
      break;

    case 'sec1_coffee':
      // Crisp macro glide across sunlit cafe table: full sneaker, KOPI mug, coffee orbs & bike wheel!
      c = camFromKeys([
        { f: 436, pos: [-80.15, 2.05, 4.4], look: [-80.0, 1.55, 0.2], fov: 44, roll: 0 },
        { f: 490, pos: [-79.85, 2.35, 3.85], look: [-80.0, 1.80, 0.2], fov: 40, roll: -2.0 },
      ], f, { kicks: KICKS });
      c.shadowAt = [-80, 1.2, 0];
      break;

    case 'sec1_car_lift':
      c = camFromKeys([
        { f: 491, pos: [-3.2, 1.35, 7.6], look: [0.5, 1.85, 0.0], fov: 44, roll: 0 },
        { f: 545, pos: [-2.6, 1.65, 8.2], look: [0.6, 3.25, 0.0], fov: 45, roll: -2.0 },
      ], f, { kicks: KICKS });
      break;

    case 'sec1_miracle':
      c = camFromKeys([
        { f: 546, pos: [-3.4, 3.4, 6.8], look: [0.0, 3.3, 0.0], fov: 42, roll: 2.0 },
        { f: 614, pos: [3.2, 4.1, 6.6],  look: [0.0, 3.6, 0.0], fov: 40, roll: -2.5, path: [[0.0, 3.8, 7.6]] },
      ], f, { kicks: KICKS });
      break;

    case 'sec2_earth':
      // Sweeping orbital glide around full spinning 3D Earth + full uncropped "1.670 KM/JAM" placard!
      c = camFromKeys([
        { f: 615, pos: [158.4, 0.5, 18.6], look: [160.0, -1.0, 0.0], fov: 44, roll: -1.5 },
        { f: 705, pos: [160.0, -0.2, 17.2], look: [160.0, -1.15, 0.0], fov: 42, roll: 1.0 },
        { f: 786, pos: [161.8, 0.3, 17.6], look: [160.0, -1.05, 0.0], fov: 41, roll: 2.2 },
      ], f, { kicks: KICKS });
      c.shadowAt = [160, 0, 0];
      break;

    case 'sec2_wind': {
      const shake = Math.sin((f - 787) * 0.45) * 1.4;
      c = camFromKeys([
        { f: 787, pos: [-4.5, 2.2, 8.4], look: [1.5, 2.0, -0.5], fov: 46, roll: -4.5 },
        { f: 880, pos: [-1.0, 2.6, 7.6], look: [2.5, 2.2, -0.5], fov: 44, roll: -5.5 },
        { f: 978, pos: [2.8, 3.0, 8.2],  look: [4.0, 2.4, -0.5], fov: 44, roll: -4.0 },
      ], f, { kicks: KICKS });
      c.roll = (c.roll || 0) + shake;
      break;
    }

    case 'sec3_beach':
      // Sweeping seaside crane showing full PANTAI KOTA sign, panicked tourist & 18 rising 3D ocean spheres!
      c = camFromKeys([
        { f: 979,  pos: [99.2, 2.5, 12.2], look: [99.6, 2.3, -2.0], fov: 46, roll: 0 },
        { f: 1040, pos: [99.8, 3.4, 11.4], look: [99.7, 3.4, -4.2], fov: 46, roll: -1.8 },
        { f: 1095, pos: [100.6, 4.4, 10.6], look: [99.8, 4.3, -5.8], fov: 45, roll: -2.8 },
      ], f, { kicks: KICKS });
      c.shadowAt = [100, 1, 0];
      break;

    case 'sec3_aquarium':
      // Surreal upside-down aquarium city: gasping blue-cheek hero surrounded by cars, boulders & water blobs!
      c = camFromKeys([
        { f: 1096, pos: [0.5, 5.2, 7.6],  look: [0.0, 5.0, 0.0], fov: 44, roll: 2.5 },
        { f: 1175, pos: [-1.4, 5.6, 6.6], look: [0.0, 5.2, 0.0], fov: 40, roll: -2.5 },
        { f: 1246, pos: [-0.8, 5.9, 8.4], look: [0.0, 5.6, -2.0], fov: 44, roll: -3.5 },
      ], f, { kicks: KICKS });
      break;

    case 'zero_freeze':
      // DEAD SILENCE apex freeze: hero hanging frozen + giant "0" billboard completely clear behind!
      c = camFromKeys([
        { f: 1247, pos: [0.2, 5.8, 7.8], look: [0.0, 6.0, -6.0], fov: 44, roll: 0 },
        { f: 1292, pos: [0.0, 5.9, 6.6], look: [0.0, 6.1, -6.0], fov: 40, roll: -2.5 },
        { f: 1310, pos: [0.0, 5.9, 6.0], look: [0.0, 6.1, -6.0], fov: 38, roll: -3.8 },
      ], f, { kicks: KICKS });
      break;

    case 'gravity_on':
      // Violent snap into downward plunge!
      c = camFromKeys([
        { f: 1311, pos: [0.6, 6.1, 6.2], look: [0.0, 5.2, 0.0], fov: 44, roll: -4.5 },
        { f: 1394, pos: [1.4, 2.2, 6.8], look: [0.0, 1.9, 0.0], fov: 42, roll: 3.5, ease: 'easeIn' },
      ], f, { kicks: KICKS });
      break;

    case 'crazy_part':
      // Hero lands safely on grass, exhales, then looks straight UP in horror!
      c = camFromKeys([
        { f: 1395, pos: [0.3, 1.75, -1.8], look: [0.0, 1.55, -6.8], fov: 38, roll: 0 },
        { f: 1450, pos: [0.0, 1.55, -2.6], look: [0.0, 1.62, -6.8], fov: 33, roll: -3.0 },
        { f: 1488, pos: [-0.2, 1.48, -3.2], look: [0.0, 1.65, -6.8], fov: 30, roll: -4.5 },
      ], f, { kicks: KICKS });
      c.shadowAt = [0, 1, -6.8];
      break;

    case 'not_just_you':
      // Dramatic low-angle upward POV staring at cars, boulders & water plummeting from the sky!
      c = camFromKeys([
        { f: 1489, pos: [0.0, 1.1, 5.8], look: [0.0, 7.6, -2.0], fov: 50, roll: -2.0 },
        { f: 1540, pos: [0.0, 1.2, 6.6], look: [0.0, 5.2, -1.5], fov: 48, roll: 2.5 },
      ], f, { kicks: KICKS });
      break;

    case 'rain_chaos':
      // Epic wide downtown catastrophe as cars, boulders & ocean wall slam down in waves!
      c = camFromKeys([
        { f: 1541, pos: [0.4, 2.4, 10.2], look: [0.0, 2.2, -1.0], fov: 48, roll: -2.5 },
        { f: 1640, pos: [-2.2, 3.2, 11.4], look: [0.0, 2.0, -1.0], fov: 48, roll: 3.0 },
        { f: 1738, pos: [2.6, 3.8, 12.2],  look: [0.0, 1.9, -1.0], fov: 46, roll: -2.0 },
      ], f, { kicks: KICKS });
      break;

    case 'punchline_safe':
      // Bright ironic sunny MCU on totally unharmed, smugly grinning hero!
      c = camFromKeys([
        { f: 1739, pos: [0.2, 1.68, 5.6], look: [0.0, 1.48, 0.0], fov: 38, roll: 0 },
        { f: 1844, pos: [-0.3, 1.65, 4.8], look: [0.0, 1.48, 0.0], fov: 35, roll: 1.5 },
      ], f, { kicks: KICKS });
      break;

    case 'punchline_shadow':
      // Sneaky pull-back so you see the GIANT shadow expand under his feet -> looks up -> RED CAR + SPLASH SLAM!!
      c = camFromKeys([
        { f: 1845, pos: [-0.2, 1.85, 5.4], look: [0.0, 1.42, 0.0], fov: 38, roll: 1.5 },
        { f: 1908, pos: [0.0, 2.15, 6.8],  look: [0.0, 1.45, 0.0], fov: 42, roll: 3.5 },
        { f: 1935, pos: [0.0, 2.25, 7.6],  look: [0.0, 1.45, 0.0], fov: 44, roll: -3.0 },
      ], f, { kicks: KICKS });
      break;
  }

  // White flash transitions
  c.flash = 0;
  for (const fl of FLASHES) {
    if (f >= fl.f && f < fl.f + fl.d) c.flash = Math.max(c.flash, (1 - (f - fl.f) / fl.d) * fl.a);
  }
  return c;
};

// ---------- Lens DOF ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f);
  switch (S.id) {
    case 'setup_switch':
    case 'sec2_earth':
    case 'sec3_beach':
    case 'rain_chaos':
    case 'not_just_you':
      return { focus: 12, cinf: 0 };
    case 'sec1_coffee':
      return { focus: dist(C.pos, [-80, 1.55, 0.2]), cinf: 11 };
    case 'crazy_part':
      return { focus: dist(C.pos, [0, 1.6, -6.8]), cinf: 12 };
    case 'punchline_safe':
    case 'punchline_shadow':
      return { focus: dist(C.pos, [0, 1.45, 0]), cinf: 9 };
    default:
      return { focus: dist(C.pos, C.look), cinf: 7 };
  }
};

// ---------- World State (3D Cars, Billboard, Earth, Beach Ocean, Coffee, Final Shadow!) ----------
const dropY = (f, fStart, fHit, y0, yFloor = 0) => {
  if (f < fStart) return y0;
  const t = clamp((f - fStart) / (fHit - fStart));
  if (t < 1) return lerp(y0, yFloor, t * t);
  const b = (f - fHit) / 14;
  return b < 1 ? yFloor + Math.sin(b * Math.PI) * 0.45 * (1 - b) : yFloor;
};

export const worldAt = (f) => {
  const S = shotAt(f);
  const W = {
    bb: 'on',
    cars: [
      { x: -6.5, y: 0, z: -1.8, ry: 0.1 },
      { x: 6.2,  y: 0, z: 1.9,  ry: Math.PI - 0.1 },
      { x: -12,  y: 0, z: 2.0,  ry: 0 },
      { x: 11.5, y: 0, z: -2.0, ry: Math.PI },
    ],
    bench: { pos: [-3.4, 0.16, -6.2], rot: [0, 0, 0] },
    trash: { pos: [3.2, 0.16, -6.0], rot: [0, 0, 0] },
    rocks: [],
    cityWater: [],
    shadowScale: 0,
  };

  switch (S.id) {
    case 'hook_fun': {
      const k = ramp(f, 0, 92);
      W.bb = 'off';
      W.cars = [
        { x: -3.2, y: 2.2 + k * 1.4, z: -2.5, rx: 0.25 + k * 0.2, ry: 0.4, rz: 0.22 },
        { x: 3.4,  y: 1.8 + k * 1.6, z: -3.4, rx: -0.2, ry: 2.5, rz: -0.25 - k * 0.2 },
        { x: -7.0, y: 3.5 + k * 1.0, z: -5.0, rx: 0.15, ry: 0.8, rz: 0.3 },
        { x: 7.2,  y: 2.9 + k * 1.2, z: -4.5, rx: -0.25, ry: -0.6, rz: -0.18 },
      ];
      W.bench = { pos: [-2.4, 1.5 + k * 1.2, -3.5], rot: [0.3, 0.4 + k, 0.25] };
      W.trash = { pos: [2.4, 2.1 + k * 1.0, -2.8], rot: [0.6 + k, 0.3, -0.5] };
      break;
    }

    case 'hook_doom': {
      W.bb = 'back';
      W.cars = [
        { x: -2.4, y: dropY(f, 102, 135, 13, 0), z: -1.8, rx: f < 135 ? 0.5 : 0.12, ry: 0.5, rz: f < 135 ? 0.6 : 0.22 },
        { x: 2.8,  y: dropY(f, 142, 180, 15, 0), z: -2.6, rx: f < 180 ? -0.6 : -0.15, ry: 2.6, rz: f < 180 ? -0.5 : -0.25 },
        { x: -6.8, y: dropY(f, 118, 155, 14, 0), z: -3.8, rx: 0.2, ry: 1.0, rz: 0.15 },
        { x: 6.5,  y: dropY(f, 130, 170, 16, 0), z: -4.2, rx: -0.2, ry: -0.5, rz: -0.18 },
      ];
      W.rocks = [
        { x: 0.8,  y: dropY(f, 126, 158, 13, 0.45), z: -2.8 },
        { x: -1.2, y: dropY(f, 148, 182, 14, 0.5),  z: -3.4 },
        { x: 3.4,  y: dropY(f, 110, 146, 12, 0.45), z: -0.6 },
      ];
      break;
    }

    case 'setup_switch':
      W.bb = f < 285 ? 'on' : 'off';
      break;

    case 'sec1_title':
      W.bb = 'd1';
      break;

    case 'sec1_detach': {
      const k = M.smooth(ramp(f, 357, 435));
      W.bb = 'd1';
      W.cars[0] = { x: -4.4, y: k * 1.4, z: -1.8, rx: k * 0.15, ry: 0.15, rz: k * 0.12 };
      W.cars[1] = { x: 4.5,  y: k * 1.1, z: -2.2, rx: -k * 0.12, ry: Math.PI - 0.15, rz: -k * 0.1 };
      W.bench = { pos: [-2.4, 0.16 + k * 2.2, -3.5], rot: [k * 0.4, k * 0.5, k * 0.35] };
      W.trash = { pos: [2.5, 0.16 + k * 2.6, -2.6], rot: [k * 0.8, 0.2, -k * 0.7] };
      break;
    }

    case 'sec1_coffee':
      W.cafeLift = M.smooth(ramp(f, 436, 490));
      break;

    case 'sec1_car_lift': {
      const k = M.smooth(ramp(f, 491, 545));
      W.bb = 'd1';
      W.cars = [
        { x: -0.8, y: 0.4 + k * 3.6, z: -1.4, rx: k * 0.28, ry: 0.35 + k * 0.25, rz: k * 0.22 },
        { x: 3.6,  y: 0.2 + k * 2.9, z: -3.2, rx: -k * 0.2, ry: 2.7, rz: -k * 0.28 },
        { x: -6.2, y: 0.8 + k * 2.4, z: -4.2, rx: 0.15, ry: 0.5, rz: 0.15 },
        { x: 7.5,  y: 0.6 + k * 2.2, z: -4.5, rx: -0.15, ry: 2.9, rz: -0.2 },
      ];
      break;
    }

    case 'sec1_miracle': {
      const k = ramp(f, 546, 614);
      W.bb = 'd1';
      W.cars = [
        { x: -4.8, y: 3.2 + k * 0.9, z: -3.5, rx: 0.3, ry: 0.5 + k * 0.3, rz: 0.25 },
        { x: 4.6,  y: 2.8 + k * 1.1, z: -3.8, rx: -0.25, ry: 2.4 - k * 0.3, rz: -0.22 },
        { x: -8.0, y: 4.2, z: -6.0, rx: 0.2, ry: 0.8, rz: 0.2 },
        { x: 8.2,  y: 4.5, z: -5.5, rx: -0.2, ry: 2.8, rz: -0.2 },
      ];
      W.bench = { pos: [0.0, 4.8 + Math.sin(f * 0.08) * 0.25, -4.5], rot: [0.35, k * 0.8, 0.25] };
      break;
    }

    case 'sec2_earth':
      W.earthSpin = (f - 615) * 0.065;
      W.atmoPeel = M.smooth(ramp(f, 645, 786));
      break;

    case 'sec2_wind': {
      const k = ramp(f, 787, 978);
      W.bb = 'off';
      W.cars = [
        { x: -7 + k * 18, y: 2.2 + Math.sin(f * 0.12) * 0.6, z: -2.6, rx: f * 0.05, ry: 0.3, rz: -0.55 },
        { x: -14 + k * 22, y: 3.8 + Math.cos(f * 0.1) * 0.6, z: -4.8, rx: -f * 0.04, ry: 1.2, rz: -0.7 },
        { x: 1 + k * 15,  y: 1.8, z: -5.8, rx: 0.4, ry: 0.5, rz: -0.45 },
        { x: -3 + k * 14, y: 4.9, z: -6.2, rx: -0.3, ry: 2.2, rz: -0.6 },
      ];
      W.rocks = [
        { x: -6 + k * 19, y: 1.8, z: 1.0 },
        { x: -10 + k * 21, y: 3.5, z: -1.0 },
        { x: -2 + k * 17, y: 2.8, z: 0.5 },
        { x: -12 + k * 24, y: 4.2, z: -2.0 },
      ];
      W.bench = { pos: [-5 + k * 16, 2.4, -1.8], rot: [0.6, f * 0.08, -0.9] };
      W.trash = { pos: [-2 + k * 18, 1.5, 1.4], rot: [f * 0.1, 0.5, -1.1] };
      break;
    }

    case 'sec3_beach':
      W.beachLift = M.smooth(ramp(f, 979, 1095));
      break;

    case 'sec3_aquarium': {
      const k = ramp(f, 1096, 1246);
      W.bb = 'd5';
      W.cars = [
        { x: -3.6, y: 5.5 + Math.sin(f * 0.06) * 0.4, z: -2.6, rx: 0.4 + k * 0.5, ry: 0.7, rz: 0.35 },
        { x: 3.6,  y: 6.4 + Math.cos(f * 0.05) * 0.4, z: -3.2, rx: -0.35, ry: 2.2 + k * 0.4, rz: -0.4 },
        { x: -6.5, y: 7.5, z: -5.5, rx: 0.5, ry: 1.1, rz: 0.5 },
        { x: 6.8,  y: 4.8, z: -5.2, rx: -0.4, ry: 2.6, rz: -0.3 },
      ];
      W.rocks = [
        { x: -2.6, y: 4.2 + k * 0.8, z: -1.4 },
        { x: 2.6,  y: 6.8 + k * 0.5, z: -1.8 },
        { x: -3.2, y: 7.8 + k * 0.6, z: -3.2 },
        { x: 3.4,  y: 3.8, z: -2.2 },
      ];
      // Flank water orbs cleanly on left & right (keep center clear behind hero & billboard!)
      W.cityWater = Array.from({ length: 12 }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        return {
          x: side * (2.35 + (i % 4) * 1.15),
          y: 3.4 + (i % 4) * 1.55 + Math.cos(f * 0.05 + i) * 0.35,
          z: -1.4 - (i % 3) * 2.2,
          s: 0.72 + (i % 3) * 0.28,
        };
      });
      break;
    }

    case 'zero_freeze':
      W.bb = f < 1288 ? 'd5' : 'zero';
      W.cars = [
        { x: -3.8, y: 6.6, z: -2.5, rx: 0.55, ry: 0.8, rz: 0.42 },
        { x: 3.8,  y: 7.2, z: -3.0, rx: -0.4, ry: 2.3, rz: -0.45 },
        { x: -6.5, y: 8.2, z: -5.5, rx: 0.5, ry: 1.0, rz: 0.5 },
        { x: 6.5,  y: 5.8, z: -5.2, rx: -0.4, ry: 2.6, rz: -0.3 },
      ];
      W.cityWater = Array.from({ length: 8 }, (_, i) => ({
        x: (i % 2 ? 1 : -1) * (2.8 + (i % 3) * 1.2), y: 4.5 + (i % 4) * 1.3, z: -2.0 - (i % 3) * 1.8, s: 0.78,
      }));
      break;

    case 'gravity_on': {
      const k = ramp(f, 1314, 1394);
      W.bb = 'back';
      const fall = k * k * 8.5;
      W.cars = [
        { x: -3.6, y: Math.max(0, 6.6 - fall), z: -2.5, rx: 0.55 + k, ry: 0.8, rz: 0.42 },
        { x: 3.6,  y: Math.max(0, 7.6 - fall * 0.95), z: -3.0, rx: -0.4 - k, ry: 2.3, rz: -0.45 },
        { x: -6.5, y: Math.max(0, 8.8 - fall), z: -5.5, rx: 0.5, ry: 1.0, rz: 0.5 },
        { x: 6.5,  y: Math.max(0, 6.8 - fall), z: -5.2, rx: -0.4, ry: 2.6, rz: -0.3 },
      ];
      W.cityWater = Array.from({ length: 8 }, (_, i) => ({
        x: (i % 2 ? 1 : -1) * (2.6 + (i % 3) * 1.1), y: Math.max(0.2, 5.2 + (i % 4) * 1.3 - fall * 0.9), z: -1.8 - (i % 3) * 1.8, s: 0.78,
      }));
      break;
    }

    case 'crazy_part':
      W.bb = 'back';
      W.cars = [null, null, null, null];
      break;

    case 'not_just_you': {
      const k = ramp(f, 1489, 1540);
      W.bb = 'back';
      W.cars = [
        { x: -2.2, y: 12.5 - k * 6.5, z: -2.2, rx: 0.6 + k * 0.5, ry: 0.4, rz: 0.5 },
        { x: 2.4,  y: 14.0 - k * 7.0, z: -2.8, rx: -0.5 - k * 0.4, ry: 2.2, rz: -0.55 },
        { x: -0.2, y: 15.5 - k * 7.2, z: -4.2, rx: 0.7, ry: 1.1, rz: -0.4 },
        { x: 4.5,  y: 13.0 - k * 6.0, z: -4.0, rx: -0.6, ry: 2.7, rz: 0.35 },
      ];
      W.rocks = [
        { x: -1.0, y: 10.5 - k * 5.8, z: -1.0 },
        { x: 1.3,  y: 11.8 - k * 6.4, z: -1.5 },
        { x: 0.0,  y: 13.2 - k * 6.8, z: -0.5 },
      ];
      W.cityWater = Array.from({ length: 10 }, (_, i) => ({
        x: (i - 4.5) * 1.15, y: 11.5 + (i % 3) * 2.2 - k * 6.2, z: -1.6 - (i % 3) * 1.4, s: 1.15,
      }));
      break;
    }

    case 'rain_chaos': {
      W.bb = 'back';
      W.cars = [
        { x: -2.8, y: dropY(f, 1541, 1555, 9.5, 0),  z: -1.2, rx: f < 1555 ? 0.6 : 0.14, ry: 0.45, rz: f < 1555 ? 0.5 : 0.2 },
        { x: 2.8,  y: dropY(f, 1555, 1590, 12.5, 0), z: -1.8, rx: f < 1590 ? -0.6 : -0.18, ry: 2.4, rz: f < 1590 ? -0.5 : -0.22 },
        { x: -6.5, y: dropY(f, 1570, 1610, 13.0, 0), z: -3.6, rx: 0.25, ry: 1.0, rz: 0.2 },
        { x: 6.4,  y: dropY(f, 1585, 1630, 14.0, 0), z: -3.8, rx: -0.2, ry: 2.9, rz: -0.18 },
      ];
      W.rocks = [
        { x: -0.8, y: dropY(f, 1590, 1625, 13, 0.45), z: -2.0 },
        { x: 1.2,  y: dropY(f, 1600, 1635, 14, 0.5),  z: -0.4 },
        { x: 4.0,  y: dropY(f, 1608, 1645, 13, 0.48), z: 0.8 },
        { x: -4.2, y: dropY(f, 1595, 1632, 12, 0.45), z: 1.0 },
      ];
      // Giant water spheres plummeting onto the avenue around f=1650..1685!
      W.cityWater = Array.from({ length: 12 }, (_, i) => {
        const hit = 1658 + (i % 4) * 8;
        const yy = dropY(f, hit - 28, hit, 14 + (i % 3) * 2, -2.5);
        return yy > -1.5 ? { x: (i - 5.5) * 1.4, y: yy, z: -1.0 + (i % 3 - 1) * 1.6, s: 1.25 } : null;
      });
      break;
    }

    case 'punchline_safe':
      W.bb = 'on';
      W.cars = [
        { x: -7.5, y: 0, z: -3.2, rx: 0.15, ry: 0.7, rz: 0.2 },
        { x: 7.2,  y: 0, z: -3.6, rx: -0.15, ry: 2.4, rz: -0.2 },
        null, null,
      ];
      break;

    case 'punchline_shadow': {
      W.bb = 'back';
      // Giant ominous shadow visibly expands under hero's feet from f=1848..1915!
      const shK = M.smooth(ramp(f, 1848, 1915));
      W.shadowScale = 0.7 + shK * 7.8;
      W.shadowX = 0; W.shadowZ = 0;
      // Red sedan + boulder slam straight down right over hero at f=1916!!
      const carY = dropY(f, 1900, 1916, 15.0, 0.05);
      W.cars = [
        { x: 0.0, y: carY, z: 0.1, rx: f < 1916 ? 0.35 : 0.08, ry: 0.25, rz: f < 1916 ? -0.45 : -0.12 },
        { x: 7.2, y: 0, z: -3.6, rx: -0.15, ry: 2.4, rz: -0.2 },
        null, null,
      ];
      W.rocks = [
        { x: -1.8, y: dropY(f, 1902, 1918, 16, 0.45), z: 0.5 },
        { x: 1.9,  y: dropY(f, 1905, 1920, 16, 0.48), z: -0.4 },
      ];
      break;
    }
  }
  return W;
};

// ---------- Actors (2D Bean-Head Cards) ----------
const C = (T, who, o, pos, extra = {}) => ({
  key: who + JSON.stringify(o),
  draw: (p) => T.cityFront(p, who, o),
  x: pos[0], y: pos[1], z: pos[2], ...extra,
});

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [];
  const tint = S.light === 'doomRed' ? '#ffe0cc' : S.light === 'hypoxia' ? '#d8e4ff' : S.light === 'gale' ? '#e2f2ff' : '#ffffff';
  const idl = (sd) => { const d = idle(f, sd); return { bob: q(d.bob, 3), tilt: q(d.tilt, 1), headTilt: q(d.headTilt, 1) }; };

  switch (S.id) {
    case 'hook_fun': {
      const k = ramp(f, 0, 92);
      out.push(C(T, 'hero', {
        expr: 'laugh', floating: true, L: 'wave', R: 'up', wv: q(f * 0.35, 1),
        step: q((f * 0.06) % 1, 2), tilt: q(Math.sin(f * 0.08) * 14, 1), seed: 3,
      }, [0.0, 1.85 + k * 0.85, 0.0], { tint, order: 4 }));
      out.push(C(T, 'skater', {
        expr: 'grin', floating: true, L: 'up', R: 'wave', wv: q(f * 0.3 + 2, 1),
        step: q(((f + 15) * 0.06) % 1, 2), tilt: q(-Math.sin(f * 0.07) * 16, 1), seed: 11,
      }, [-1.6, 2.3 + k * 0.7, -1.6], { tint, order: 3 }));
      break;
    }

    case 'hook_doom': {
      out.push(C(T, 'hero', {
        ...idl(3), expr: 'panicked', L: 'shield', R: 'shield',
        tilt: q(Math.sin(f * 0.5) * 4, 1), seed: 3,
      }, [0.0, 0.0, 0.6], { tint, order: 4 }));
      out.push(C(T, 'commuter', {
        ...idl(7), expr: 'shock', L: 'up', R: 'up', wv: q(f * 0.5, 1), seed: 7,
      }, [1.7, 0.0, -0.4], { tint, order: 3 }));
      break;
    }

    case 'setup_switch': {
      const off = f >= 285;
      out.push(C(T, 'scientist', {
        ...idl(19), expr: off ? 'grin' : 'smug', L: 'hip', R: 'hold', remote: true,
        blink: blinkAt(f, 19), seed: 19, facing: 1,
      }, [-1.3, 0.16, -6.2], { tint, ground: 0.16 }));
      out.push(C(T, 'hero', {
        ...idl(3), expr: off ? 'shock' : 'smile', L: 'hang', R: off ? 'up' : 'hang',
        blink: blinkAt(f, 3), seed: 3,
      }, [0.5, 0.16, -5.8], { tint, ground: 0.16 }));
      out.push(C(T, 'barista', {
        ...idl(15), expr: off ? 'shock' : 'grin', L: 'wave', R: 'hip', wv: q(f * 0.25, 1), seed: 15,
      }, [-4.6, 0.16, -6.4], { tint, ground: 0.16 }));
      break;
    }

    case 'sec1_detach': {
      const k = M.smooth(ramp(f, 357, 435));
      out.push(C(T, 'hero', {
        expr: k > 0.5 ? 'grin' : 'shock', floating: k > 0.15,
        L: 'flail', R: 'flail', wv: q(f * 0.35, 1), step: q((f * 0.08) % 1, 2),
        tilt: q(k * 10 * Math.sin(f * 0.12), 1), seed: 3,
      }, [-0.6, k * 1.45, 0.2], { tint, order: 4 }));
      out.push(C(T, 'commuter', {
        expr: 'shock', floating: k > 0.2,
        L: 'up', R: 'up', wv: q(f * 0.4, 1), step: q((f * 0.09) % 1, 2),
        tilt: q(-k * 12, 1), seed: 7,
      }, [1.1, k * 1.15, -0.8], { tint, order: 3 }));
      break;
    }

    case 'sec1_car_lift': {
      out.push(C(T, 'commuter', {
        ...idl(7), expr: 'lookup', lookUp: true, L: 'point', R: 'cheek', seed: 7,
      }, [-1.4, 0.16, 1.8], { tint, order: 4, ground: 0.16 }));
      break;
    }

    case 'sec1_miracle': {
      const b1 = Math.sin(f * 0.1) * 0.22, b2 = Math.cos(f * 0.09) * 0.24;
      out.push(C(T, 'hero', {
        expr: 'laugh', floating: true, L: 'wave', R: 'up', wv: q(f * 0.35, 1),
        step: q((f * 0.06) % 1, 2), tilt: q(Math.sin(f * 0.08) * 12, 1), seed: 3,
      }, [0.0, 2.5 + b1, 0.2], { tint, order: 4 }));
      out.push(C(T, 'skater', {
        expr: 'grin', floating: true, L: 'up', R: 'wave', wv: q(f * 0.35 + 1, 1),
        step: q(((f + 10) * 0.06) % 1, 2), tilt: q(-14, 1), seed: 11,
      }, [-1.45, 2.9 + b2, -0.9], { tint, order: 3 }));
      out.push(C(T, 'commuter', {
        expr: 'laugh', floating: true, L: 'wave', R: 'wave', wv: q(f * 0.3 + 2, 1),
        step: q(((f + 20) * 0.06) % 1, 2), tilt: q(15, 1), seed: 7,
      }, [1.45, 2.35 - b1, -0.7], { tint, order: 3 }));
      break;
    }

    case 'sec2_wind': {
      const k = ramp(f, 787, 978);
      // Citizens blasted horizontally by roaring 1,670 km/h winds!
      out.push(C(T, 'hero', {
        expr: 'panicked', windblown: true, floating: true,
        L: 'blown', R: 'blown', step: q((f * 0.15) % 1, 2), seed: 3,
      }, [-2.2 + k * 5.8, 1.35 + Math.sin(f * 0.25) * 0.3, 0.4], { tint, order: 4 }));
      out.push(C(T, 'commuter', {
        expr: 'shock', windblown: true, floating: true,
        L: 'blown', R: 'blown', step: q(((f + 12) * 0.16) % 1, 2), seed: 7,
      }, [-0.6 + k * 6.2, 2.25 + Math.cos(f * 0.22) * 0.35, -1.2], { tint, order: 3 }));
      break;
    }

    case 'sec3_beach': {
      const bl = M.smooth(ramp(f, 979, 1095));
      out.push(C(T, 'tourist', {
        expr: 'shock', floating: true, L: 'flail', R: 'flail', wv: q(f * 0.45, 1),
        step: q((f * 0.1) % 1, 2), tilt: q(Math.sin(f * 0.12) * 18, 1), seed: 22,
      }, [100.8, 1.2 + bl * 2.6, 1.2], { tint, order: 4 }));
      break;
    }

    case 'sec3_aquarium': {
      const b = Math.sin(f * 0.08) * 0.2;
      out.push(C(T, 'hero', {
        expr: 'gasp', hypoxia: true, floating: true, L: 'chest', R: 'chest',
        step: q((f * 0.05) % 1, 2), tilt: q(Math.sin(f * 0.07) * 11, 1), seed: 3,
      }, [0.0, 4.1 + b, 0.2], { tint, order: 4 }));
      out.push(C(T, 'skater', {
        expr: 'gasp', hypoxia: true, floating: true, L: 'chest', R: 'flail', wv: q(f * 0.25, 1),
        step: q(((f + 14) * 0.05) % 1, 2), tilt: q(-18, 1), seed: 11,
      }, [-2.2, 5.2 - b, -1.4], { tint, order: 3 }));
      break;
    }

    case 'zero_freeze': {
      // Frozen dead-still at peak altitude staring in dread!
      out.push(C(T, 'hero', {
        expr: 'shock', hypoxia: true, floating: true, L: 'flail', R: 'flail', wv: 0.4,
        step: 0.15, tilt: 6, seed: 3,
      }, [0.0, 4.85, 0.0], { tint, order: 4 }));
      break;
    }

    case 'gravity_on': {
      const k = ramp(f, 1314, 1394);
      const hy = Math.max(0.2, 4.85 - k * k * 5.2);
      out.push(C(T, 'hero', {
        expr: 'panicked', falling: true, L: 'up', R: 'up', wv: q(f * 0.8, 1),
        step: q((f * 0.25) % 1, 2), tilt: q(Math.sin(f * 0.4) * 14, 1), seed: 3,
      }, [0.0, hy, 0.0], { tint, order: 4 }));
      break;
    }

    case 'crazy_part': {
      const lookUpNow = f >= 1442;
      out.push(C(T, 'hero', {
        ...idl(3),
        expr: lookUpNow ? 'lookup' : 'relief',
        lookUp: lookUpNow,
        L: lookUpNow ? 'cheek' : 'hip',
        R: lookUpNow ? 'cheek' : 'hip',
        blink: lookUpNow ? 0 : blinkAt(f, 3), seed: 3,
      }, [0.0, 0.18, -6.8], { tint, ground: 0.18 }));
      break;
    }

    case 'rain_chaos': {
      const runK = ramp(f, 1541, 1738);
      out.push(C(T, 'commuter', {
        expr: 'panicked', L: 'shield', R: 'up', wv: q(f * 0.6, 1),
        step: q((f * 0.16) % 1, 2), tilt: 12, seed: 7,
      }, [-1.2 + runK * 3.8, 0.0, 2.2], { tint, order: 4 }));
      out.push(C(T, 'skater', {
        expr: 'shock', L: 'up', R: 'shield', wv: q(f * 0.6 + 1, 1),
        step: q(((f + 8) * 0.16) % 1, 2), tilt: -12, seed: 11,
      }, [1.4 - runK * 3.5, 0.0, 1.6], { tint, order: 4 }));
      break;
    }

    case 'punchline_safe': {
      out.push(C(T, 'hero', {
        ...idl(3), expr: 'grin', L: 'hip', R: 'wave', wv: q(f * 0.35, 1),
        blink: blinkAt(f, 3), seed: 3,
      }, [0.0, 0.0, 0.0], { tint, order: 4 }));
      break;
    }

    case 'punchline_shadow': {
      const lookNow = f >= 1874;
      const squashed = f >= 1916;
      if (!squashed) {
        out.push(C(T, 'hero', {
          ...idl(3),
          expr: lookNow ? 'lookup' : 'grin',
          lookUp: lookNow,
          L: lookNow ? 'cheek' : 'hip',
          R: lookNow ? 'cheek' : 'wave',
          wv: q(f * 0.3, 1),
          blink: lookNow ? 0 : blinkAt(f, 3), seed: 3,
        }, [0.0, 0.0, 0.0], { tint, order: 4 }));
      }
      break;
    }
  }
  return out;
};

// ---------- 2D FX Cards ----------
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });

export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];

  if (S.id === 'hook_fun' || S.id === 'sec1_miracle' || S.id === 'punchline_safe') {
    const t = q((f / 46) % 1, 2);
    const y0 = S.id === 'punchline_safe' ? 1.15 : 2.35;
    out.push(FX('spk_' + t, (p) => T.fxSparkle(p, t), [0.0, y0, 0.6], 1.35));
  }

  if (S.id === 'hook_doom') {
    if (f >= 135 && f < 165) { const k = q((f - 135) / 30, 2); out.push(FX('hd1_' + k, (p) => T.fxDust(p, k), [-2.4, 0.2, -1.6], 2.4)); }
    if (f >= 158 && f < 188) { const k = q((f - 158) / 30, 2); out.push(FX('hd2_' + k, (p) => T.fxDust(p, k), [0.8, 0.2, -2.5], 2.2)); }
    if (f >= 180 && f < 212) { const k = q((f - 180) / 32, 2); out.push(FX('hd3_' + k, (p) => T.fxDust(p, k), [2.8, 0.2, -2.4], 2.6)); }
  }

  if (S.id === 'sec2_wind') {
    const t = q(((f - 787) / 22) % 1, 2);
    out.push(FX('wnd1_' + t, (p) => T.fxWind(p, t), [0.5, 1.8, 2.2], 2.6));
    out.push(FX('wnd2_' + t, (p) => T.fxWind(p, (t + 0.5) % 1), [2.5, 2.6, 0.5], 2.9));
  }

  if (S.id === 'sec3_aquarium') {
    const t = q(((f - 1096) / 36) % 1, 2);
    out.push(FX('gsp_' + t, (p) => T.fxGasp(p, t), [0.2, 4.9, 0.6], 0.85));
  }

  if (S.id === 'gravity_on' || S.id === 'not_just_you') {
    const t = q((f / 14) % 1, 2);
    out.push(FX('spd_' + t, (p) => T.fxSpeedLines(p, t), [0.0, S.id === 'gravity_on' ? 3.2 : 5.5, 1.8], 3.2));
  }

  if (S.id === 'crazy_part' && f >= 1408 && f < 1432) {
    const k = q((f - 1408) / 24, 2);
    out.push(FX('ld_' + k, (p) => T.fxDust(p, k), [0.0, 0.2, -6.5], 1.1));
  }

  if (S.id === 'rain_chaos') {
    if (f >= 1555 && f < 1585) { const k = q((f - 1555) / 30, 2); out.push(FX('rc1_' + k, (p) => T.fxDust(p, k), [-2.8, 0.2, -1.0], 2.5)); }
    if (f >= 1590 && f < 1622) { const k = q((f - 1590) / 32, 2); out.push(FX('rc2_' + k, (p) => T.fxDust(p, k), [2.8, 0.2, -1.6], 2.6)); }
    if (f >= 1660 && f < 1712) { const t = q((f - 1660) / 52, 2); out.push(FX('spl_' + t, (p) => T.fxSplash2d(p, t), [0.0, 0.05, -0.4], 3.8)); }
  }

  if (S.id === 'punchline_shadow' && f >= 1916) {
    const k = q(clamp((f - 1916) / 19), 2);
    out.push(FX('fdu_' + k, (p) => T.fxDust(p, k), [0.0, 0.1, 0.6], 2.6));
    out.push(FX('fspl_' + k, (p) => T.fxSplash2d(p, k), [0.0, 0.05, 0.8], 2.8));
  }

  return out;
};
