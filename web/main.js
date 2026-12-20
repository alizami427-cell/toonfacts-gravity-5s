import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => {
  const d = new Uint8Array([92, 92, 92, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
})();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const signM = (c) => new THREE.MeshBasicMaterial({ map: P.clampTex(c), side: THREE.DoubleSide });

const M = {
  asphalt: texM(P.asphalt(1), 12, 1),
  sidewalk: texM(P.sidewalk(2), 20, 2),
  grass: texM(P.grass(6), 36, 36),
  sand: texM(P.sand(7), 16, 10),
  planks: texM(P.planks(8), 2, 6),
  awning: texM(P.awning(), 3, 1),
  bldgA: texM(P.buildingFacade(3, '#d98a5b', '#76bce8'), 1, 2),
  bldgB: texM(P.buildingFacade(4, '#6aa0b8', '#b8e2f8'), 1, 2),
  bldgC: texM(P.buildingFacade(5, '#e2be68', '#6098c8'), 1, 2),
  bldgD: texM(P.buildingFacade(9, '#c86870', '#a6d8f0'), 1, 2),
  earth: toon({ map: P.clampTex(P.earthMap()) }),
  earthAtmo: new THREE.MeshBasicMaterial({ color: '#4ee6ff', transparent: true, opacity: 0.34, side: THREE.DoubleSide }),
  white: toon({ color: '#f6f4ee' }),
  cream: toon({ color: '#ebe2cc' }),
  dark: toon({ color: '#282c36' }),
  steel: toon({ color: '#8d96a4' }),
  rubber: toon({ color: '#222228' }),
  glass: toon({ color: '#9cd8f8' }),
  carRed: toon({ color: '#d8342e' }),
  carBlue: toon({ color: '#3276c4' }),
  carYellow: toon({ color: '#f2c030' }),
  carGreen: toon({ color: '#369664' }),
  wood: toon({ color: '#8a5a34' }),
  rock: toon({ color: '#7c7872' }),
  water: toon({ color: '#2aa8e8' }),
  waterLight: toon({ color: '#78dcff' }),
  coffee: toon({ color: '#422212' }),
  leaf: toon({ color: '#46963c' }),
  trunk: toon({ color: '#7a5234' }),
  gold: toon({ color: '#f4c842' }),
  cyan: new THREE.MeshBasicMaterial({ color: '#58ecff' }),
  speedSign: signM(P.speedSign()),
  beachSign: signM(P.beachSign()),
  kopiLbl: toon({ map: P.clampTex(P.kopiLabel()) }),
  billboards: {
    on: signM(P.billboard('on')),
    off: signM(P.billboard('off')),
    d1: signM(P.billboard('d1')),
    d5: signM(P.billboard('d5')),
    zero: signM(P.billboard('zero')),
    back: signM(P.billboard('back')),
  },
};

// ---------- ink / normal-depth contract ----------
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = opts.recv ?? true;
  if (opts.ndSkip) m.userData.ndSkip = true;
  parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};

// ---------- sky (supports daytime gradient + starry space mode!) ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 }, stars: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize, stars; varying vec3 vP;
    float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = mix(hor, top, clamp(-vP.y,0.,1.)*stars);
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.5, s) + .35*pow(max(s,0.), 22.)*step(.001,sunSize));
      if (stars > 0.1) { vec3 g = floor(vP * 140.); float st = step(0.992, hash(g)); c += vec3(st * stars); }
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// ---------- 4 ZONES ----------
const world = new THREE.Group(); scene.add(world);

// === ZONE A: Sunlit Coastal Downtown Avenue (x = -45 .. +45, z = -35 .. +35) ===
const cityG = new THREE.Group(); world.add(cityG);
const cityGrass = add(new THREE.PlaneGeometry(110, 120), M.grass, 0, -0.02, 0, cityG, { cast: false });
cityGrass.rotation.x = -Math.PI / 2;
const avenue = add(new THREE.PlaneGeometry(100, 9.6), M.asphalt, 0, 0.01, 0, cityG, { cast: false });
avenue.rotation.x = -Math.PI / 2;
// Concrete sidewalks on north & south edges
add(tbox(100, 0.16, 4.4, 2), M.sidewalk, 0, 0.08, -7.0, cityG, { cast: false });
add(tbox(100, 0.16, 4.4, 2), M.sidewalk, 0, 0.08, 7.0, cityG, { cast: false });
// Safe green park patch right in downtown for hero's safe landing (x = 0, z = -6.2)
add(tbox(6.5, 0.18, 3.2, 2), M.grass, 0, 0.09, -7.4, cityG, { cast: false });

// Colorful cel-shaded downtown buildings lining both sides (kept behind z = ±13 for wide camera corridor!)
const bldgSpecs = [
  [-24, -17, 10, 14, 9, M.bldgA], [-12, -18, 10, 18, 10, M.bldgB], [0, -17.5, 11, 15, 9, M.bldgC],
  [12, -18, 10, 20, 10, M.bldgD], [24, -17, 11, 13, 9, M.bldgA],
  [-22, 18, 10, 13, 9, M.bldgB], [-8, 19, 11, 16, 9, M.bldgC], [8, 18, 10, 15, 9, M.bldgD], [22, 18, 11, 14, 9, M.bldgB],
];
for (const [bx, bz, bw, bh, bd, bm] of bldgSpecs) {
  add(tbox(bw, bh, bd, 4), bm, bx, bh / 2, bz, cityG);
  add(tbox(bw + 0.5, 0.5, bd + 0.5, 2), M.cream, bx, bh + 0.25, bz, cityG); // roof parapet
}

// GIANT DOWNTOWN DIGITAL LED BILLBOARD at (0, 6.2, -12.6) facing +Z!
const bbG = new THREE.Group(); bbG.position.set(0, 6.2, -12.6); cityG.add(bbG);
add(tbox(7.8, 4.4, 0.45, 2), M.dark, 0, 0, -0.25, bbG);
const bbScreen = add(new THREE.PlaneGeometry(7.3, 4.0), M.billboards.on, 0, 0, 0.02, bbG, { cast: false });
// Support legs connecting billboard to building
for (const s of [-2.4, 2.4]) add(tbox(0.35, 3.2, 0.35, 1), M.steel, s, -3.6, -0.35, bbG);

// Street lamps along sidewalks (spaced wide so zero occlusion!)
for (const lx of [-18, -8, 8, 18]) {
  for (const lz of [-8.8, 8.8]) {
    add(new THREE.CylinderGeometry(0.08, 0.12, 4.8, 8), M.dark, lx, 2.4, lz, cityG);
    add(new THREE.SphereGeometry(0.28, 10, 8), M.gold, lx, 4.95, lz, cityG);
  }
}
// Cafe umbrella & awning on left sidewalk (x = -5.8, z = -7.6)
add(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 6), M.wood, -5.8, 1.2, -7.6, cityG);
add(new THREE.ConeGeometry(1.7, 0.7, 8), M.awning, -5.8, 2.65, -7.6, cityG);

// Reusable Blocky Inked 3D Modern City Car builder (4 distinct colors!)
const makeCar = (bodyMat) => {
  const g = new THREE.Group();
  add(tbox(3.8, 0.68, 1.75, 2), bodyMat, 0, 0.68, 0, g);
  add(tbox(2.05, 0.64, 1.56, 2), bodyMat, -0.15, 1.32, 0, g);
  add(tbox(2.12, 0.46, 1.6, 2), M.glass, -0.15, 1.32, 0, g, { cast: false });
  // Headlights & taillights
  for (const z of [-0.55, 0.55]) {
    add(box(0.08, 0.22, 0.3), M.gold, 1.92, 0.72, z, g, { cast: false });
    add(box(0.08, 0.22, 0.3), M.carRed, -1.92, 0.72, z, g, { cast: false });
  }
  // 4 chunky wheels
  for (const [wx, wz] of [[1.18, 0.88], [1.18, -0.88], [-1.18, 0.88], [-1.18, -0.88]]) {
    const w = add(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14), M.rubber, wx, 0.36, wz, g);
    w.rotation.x = Math.PI / 2;
    const hub = add(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 10), M.steel, wx, 0.36, wz, g, { cast: false });
    hub.rotation.x = Math.PI / 2;
  }
  cityG.add(g);
  return g;
};
const cars = [
  makeCar(M.carRed),
  makeCar(M.carYellow),
  makeCar(M.carBlue),
  makeCar(M.carGreen),
];

// Floating / falling city props (park bench, trash can, 5 boulders, 12 downtown water blobs!)
const bench = new THREE.Group(); cityG.add(bench);
add(tbox(2.0, 0.12, 0.6, 1), M.wood, 0, 0.52, 0, bench);
add(tbox(2.0, 0.45, 0.1, 1), M.wood, 0, 0.82, -0.26, bench);
for (const s of [-0.8, 0.8]) add(tbox(0.12, 0.52, 0.56, 1), M.dark, s, 0.26, 0, bench);

const trashCan = new THREE.Group(); cityG.add(trashCan);
add(new THREE.CylinderGeometry(0.32, 0.28, 0.85, 10), M.steel, 0, 0.43, 0, trashCan);
add(new THREE.CylinderGeometry(0.35, 0.35, 0.1, 10), M.dark, 0, 0.88, 0, trashCan);

const rocks = [];
for (let i = 0; i < 6; i++) {
  const rk = add(new THREE.DodecahedronGeometry(0.55 + (i % 3) * 0.25, 0), M.rock, 0, 0, 0, cityG);
  rocks.push(rk);
}
const cityWaterOrbs = [];
for (let i = 0; i < 12; i++) {
  const wo = add(new THREE.SphereGeometry(0.65 + (i % 4) * 0.32, 14, 10), i % 2 ? M.water : M.waterLight, 0, -20, 0, cityG);
  cityWaterOrbs.push(wo);
}

// Expanding ominous circular ground shadow for Shot 19 final gag!
const shadowTex = P.clampTex(P.radial('12,8,20', 0.88));
const finalShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
);
finalShadow.rotation.x = -Math.PI / 2;
finalShadow.position.set(0, 0.05, 0);
finalShadow.userData.ndSkip = true;
finalShadow.visible = false;
cityG.add(finalShadow);

// === ZONE B: Deep Space Orbital Cutaway (x = +160, y = 0, z = 0) ===
const spaceG = new THREE.Group(); spaceG.position.set(160, 0, 0); world.add(spaceG);
const earthMesh = add(new THREE.SphereGeometry(3.2, 36, 24), M.earth, 0, 0, 0, spaceG, { cast: false, recv: false });
// Peeling cyan atmosphere shell & glowing velocity arrows shooting tangentially off equator!
const atmoRing = add(new THREE.TorusGeometry(3.58, 0.11, 12, 48), M.earthAtmo, 0, 0, 0, spaceG, { cast: false, recv: false, ndSkip: true });
atmoRing.rotation.x = Math.PI / 2;
const tangArrows = [];
for (let i = 0; i < 6; i++) {
  const ag = new THREE.Group();
  const a = (i / 6) * Math.PI * 2;
  ag.position.set(Math.cos(a) * 3.55, (i % 3 - 1) * 0.55, Math.sin(a) * 3.55);
  ag.rotation.y = -a;
  add(tbox(0.14, 0.14, 1.35, 1), M.cyan, 0, 0, 0.65, ag, { cast: false, recv: false });
  const cone = add(new THREE.ConeGeometry(0.28, 0.6, 8), M.cyan, 0, 0, 1.48, ag, { cast: false, recv: false });
  cone.rotation.x = Math.PI / 2;
  spaceG.add(ag);
  tangArrows.push(ag);
}
// Crisp unmirrored holographic placard "1.670 KM/JAM" floating cleanly below-front of Earth!
const speedPlaque = new THREE.Group(); speedPlaque.position.set(0, -4.35, 2.2); spaceG.add(speedPlaque);
add(new THREE.PlaneGeometry(4.8, 1.95), M.speedSign, 0, 0, 0, speedPlaque, { cast: false, recv: false });

// === ZONE C: Coastal Beach & Boardwalk (x = +80 .. +125, z = -35 .. +25) ===
const beachG = new THREE.Group(); beachG.position.set(100, 0, 0); world.add(beachG);
const beachSand = add(new THREE.PlaneGeometry(70, 32), M.sand, 0, 0.0, 10, beachG, { cast: false });
beachSand.rotation.x = -Math.PI / 2;
const oceanSurf = add(new THREE.PlaneGeometry(90, 90), M.water, 0, -0.05, -45, beachG, { cast: false });
oceanSurf.rotation.x = -Math.PI / 2;
// Wooden boardwalk pier
add(tbox(28, 0.35, 4.6, 2), M.planks, 0, 0.45, 2.5, beachG);
// Crisp "PANTAI KOTA / DETIK 3-5" wooden sign facing +Z!
const bSignG = new THREE.Group(); bSignG.position.set(-2.2, 0.45, 0.6); beachG.add(bSignG);
add(tbox(0.14, 2.2, 0.14, 1), M.wood, -0.8, 1.1, 0, bSignG);
add(tbox(0.14, 2.2, 0.14, 1), M.wood, 0.8, 1.1, 0, bSignG);
add(tbox(2.4, 1.16, 0.12, 1), M.wood, 0, 1.95, 0, bSignG);
add(new THREE.PlaneGeometry(2.32, 1.08), M.beachSign, 0, 1.95, 0.08, bSignG, { cast: false });

// Stylized palm trees along the beach!
const palms = [];
for (const [px, pz] of [[-7, 3.8], [5.8, 4.2], [11, 2.8]]) {
  const pg = new THREE.Group(); pg.position.set(px, 0, pz); beachG.add(pg);
  add(new THREE.CylinderGeometry(0.18, 0.28, 4.8, 8), M.trunk, 0, 2.4, 0, pg);
  for (let k = 0; k < 5; k++) {
    const lf = add(tbox(2.2, 0.14, 0.55, 1), M.leaf, 0, 4.85, 0, pg);
    lf.rotation.y = (k / 5) * Math.PI * 2;
    lf.rotation.z = -0.35;
    lf.position.x = Math.cos(lf.rotation.y) * 0.9;
    lf.position.z = -Math.sin(lf.rotation.y) * 0.9;
  }
  palms.push(pg);
}
// 18 Glossy 3D ocean blobs bubbling upward off the sea surface!
const beachWaterOrbs = [];
{
  const r = P.rng(77);
  for (let i = 0; i < 18; i++) {
    const rad = 0.55 + r() * 1.15;
    const o = add(new THREE.SphereGeometry(rad, 14, 10), i % 2 ? M.water : M.waterLight, (r() - 0.5) * 20, -1, -4 - r() * 18, beachG);
    o.userData.base = { x: o.position.x, z: o.position.z, speed: 0.7 + r() * 1.3, ph: r() * 6.28 };
    beachWaterOrbs.push(o);
  }
}

// === ZONE D: Macro Cafe Table Stage (x = -80, y = 0, z = 0) ===
const cafeG = new THREE.Group(); cafeG.position.set(-80, 0, 0); world.add(cafeG);
add(tbox(4.8, 1.0, 2.8, 1.5), M.planks, 0, 0.5, 0, cafeG);
// White ceramic KOPI mug at center
const mugG = new THREE.Group(); mugG.position.set(0.15, 1.0, 0.2); cafeG.add(mugG);
add(new THREE.CylinderGeometry(0.32, 0.28, 0.62, 18), M.white, 0, 0.31, 0, mugG);
add(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 16), M.coffee, 0, 0.58, 0, mugG, { cast: false });
const mugHandle = add(new THREE.TorusGeometry(0.18, 0.045, 8, 16), M.white, 0.32, 0.32, 0, mugG);
add(new THREE.PlaneGeometry(0.46, 0.44), M.kopiLbl, 0, 0.31, 0.325, mugG, { cast: false });

// Floating 3D glossy dark coffee orbs rising out of the mug!
const coffeeOrbs = [];
for (let i = 0; i < 9; i++) {
  const co = add(new THREE.SphereGeometry(0.08 + (i % 3) * 0.045, 12, 10), M.coffee, 0.15, 1.65, 0.2, cafeG);
  coffeeOrbs.push(co);
}
// Red sneaker & miniature bicycle wheel lifting smoothly beside the mug!
const sneakerG = new THREE.Group(); sneakerG.position.set(-0.92, 1.15, 0.32); cafeG.add(sneakerG);
add(tbox(0.68, 0.12, 0.3, 1), M.white, 0, 0.06, 0, sneakerG);
add(tbox(0.56, 0.24, 0.28, 1), M.carRed, -0.05, 0.22, 0, sneakerG);
add(tbox(0.24, 0.16, 0.26, 1), M.white, 0.22, 0.16, 0, sneakerG);

const bikeWheelG = new THREE.Group(); bikeWheelG.position.set(1.02, 1.48, -0.1); cafeG.add(bikeWheelG);
add(new THREE.TorusGeometry(0.46, 0.06, 8, 20), M.rubber, 0, 0, 0, bikeWheelG);
for (let s = 0; s < 4; s++) {
  const sp = add(box(0.03, 0.88, 0.03), M.steel, 0, 0, 0, bikeWheelG);
  sp.rotation.z = s * Math.PI / 4;
}

// Painted distant clouds (hidden in space shot!)
const clouds = [];
{
  const r = P.rng(90);
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = (i / 14) * Math.PI * 2 + r() * 0.2, d = 580 + r() * 240;
    m.position.set(Math.cos(a) * d, 120 + r() * 130, Math.sin(a) * d); m.scale.setScalar(150 + r() * 120);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  }
}

// ---------- cards (2D bean-head actors & FX) ----------
const CW = 1200, CH = 2000, CM = 2.25;
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.58));
class Card {
  constructor() {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g); fn(p); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- render targets & post (untouched ink + DOF pipeline) ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = {
  col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 2.5 },
  fogCol: { value: new THREE.Color() }, sat: { value: 1.12 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) },
  vig: { value: 0.22 }, flash: { value: 0 },
};
const inkScene = fs(new THREE.ShaderMaterial({
  uniforms: inkU,
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;
      if (card) ds = 1e4;
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9);
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }`,
}));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({
  uniforms: dofU,
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }`,
}));
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();
function applyLight(L) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000');
  skyU.sunSize.value = L.sunSize || 0; skyU.stars.value = L.stars || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
  const showClouds = !(L.stars > 0.2);
  for (const c of clouds) c.visible = showClouds;
}
function placeSun(L, focus) {
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 24, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}

function worldState(W_, f) {
  // Billboard mode
  bbScreen.material = M.billboards[W_.bb || 'on'];

  // Downtown cars
  cars.forEach((car, i) => {
    const st = W_.cars && W_.cars[i];
    if (!st) { car.visible = false; return; }
    car.visible = true;
    car.position.set(st.x, st.y, st.z);
    car.rotation.set(st.rx || 0, st.ry || 0, st.rz || 0);
  });

  // Floating bench & trash can
  if (W_.bench) {
    bench.visible = true; bench.position.set(...W_.bench.pos); bench.rotation.set(...(W_.bench.rot || [0, 0, 0]));
  } else bench.visible = false;
  if (W_.trash) {
    trashCan.visible = true; trashCan.position.set(...W_.trash.pos); trashCan.rotation.set(...(W_.trash.rot || [0, 0, 0]));
  } else trashCan.visible = false;

  // Boulders
  rocks.forEach((rk, i) => {
    const st = W_.rocks && W_.rocks[i];
    if (!st) { rk.visible = false; return; }
    rk.visible = true; rk.position.set(st.x, st.y, st.z); rk.rotation.set(f * 0.03 + i, f * 0.04 + i, 0);
  });

  // Downtown giant water blobs
  cityWaterOrbs.forEach((wo, i) => {
    const st = W_.cityWater && W_.cityWater[i];
    if (!st) { wo.visible = false; return; }
    wo.visible = true; wo.position.set(st.x, st.y, st.z);
    const sc = st.s || 1;
    wo.scale.set(sc * (1 + 0.08 * Math.sin(f * 0.14 + i)), sc * (1 - 0.08 * Math.sin(f * 0.14 + i)), sc);
  });

  // Final expanding ground shadow disc
  if (W_.shadowScale && W_.shadowScale > 0.05) {
    finalShadow.visible = true;
    finalShadow.position.set(W_.shadowX || 0, 0.04, W_.shadowZ || 0);
    finalShadow.scale.set(W_.shadowScale, W_.shadowScale, 1);
  } else finalShadow.visible = false;

  // Space Earth spin + atmosphere peel
  if (W_.earthSpin !== undefined) {
    earthMesh.rotation.y = W_.earthSpin;
    atmoRing.scale.setScalar(1 + (W_.atmoPeel || 0) * 0.32);
    tangArrows.forEach((ag, i) => {
      const a = (i / 6) * Math.PI * 2 + W_.earthSpin * 0.6;
      const rr = 3.55 + (W_.atmoPeel || 0) * 1.1;
      ag.position.set(Math.cos(a) * rr, (i % 3 - 1) * 0.65, Math.sin(a) * rr);
      ag.rotation.y = -a;
    });
  }

  // Beach floating water orbs & wind-bent palms
  if (W_.beachLift !== undefined) {
    const bl = W_.beachLift;
    beachWaterOrbs.forEach((o, i) => {
      const b = o.userData.base;
      o.position.set(b.x + Math.sin(f * 0.06 + b.ph) * 0.8, 0.2 + bl * (3.2 + b.speed * 5.2), b.z + bl * 2.4);
      o.scale.set(1 + 0.1 * Math.sin(f * 0.15 + i), 1 - 0.1 * Math.sin(f * 0.15 + i), 1);
    });
    palms.forEach((pg, i) => { pg.rotation.z = -0.22 - bl * 0.18 + Math.sin(f * 0.25 + i) * 0.05; });
  }

  // Macro cafe coffee orbs + floating sneaker & bike wheel
  if (W_.cafeLift !== undefined) {
    const cl = W_.cafeLift;
    coffeeOrbs.forEach((co, i) => {
      const t = Math.max(0, cl * 1.35 - i * 0.08);
      co.position.set(0.15 + Math.sin(i * 1.8 + f * 0.08) * 0.24 * t, 1.56 + t * (0.45 + i * 0.16), 0.2 + Math.cos(i * 2.1) * 0.18 * t);
    });
    sneakerG.position.set(-0.92, 1.05 + cl * 0.85, 0.32);
    sneakerG.rotation.set(cl * 0.25, 0.35 + cl * 0.4, cl * 0.35);
    bikeWheelG.position.set(1.02, 1.48 + cl * 0.72, -0.1);
    bikeWheelG.rotation.set(cl * 0.3, -0.25, f * 0.08);
  }
}

function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1;
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false) {
      c.blob.visible = true;
      c.blob.position.set(a.x, (a.ground ?? 0.03) + 0.01, a.z);
      const airShrink = Math.max(0.32, 1 - Math.max(0, a.y - (a.ground ?? 0)) * 0.22);
      c.blob.scale.set(0.95 * s * airShrink, 0.6 * s * airShrink, 1);
    }
  });
}

const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip || o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const W_ = worldAt(f); worldState(W_, f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  // pass A: colour
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  // pass B: normal + depth
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); const ds = fs(dm); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  // ink + grade
  const D = dofAt(f);
  inkU.px.value = 2.5; inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  // lens DOF
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
