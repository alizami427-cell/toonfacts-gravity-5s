// Canvas2D painted textures for "5 Detik Tanpa Gravitasi". All deterministic.
import * as THREE from './lib/three.module.js';

export const rng = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const tex = (c, rx = 1, ry = 1) => {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
export const clampTex = (c) => {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

/** City asphalt road with crisp double yellow centerline + white edge stripes (Ref-3 inspired!) */
export function asphalt(seed = 1) {
  const [c, g] = cv(512, 512), r = rng(seed);
  g.fillStyle = '#3c404a'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 650; i++) {
    g.fillStyle = hsl(220, 8, 22 + r() * 14, 0.45);
    g.fillRect(r() * 512, r() * 512, 2 + r() * 6, 2 + r() * 4);
  }
  // White road edges
  g.fillStyle = '#edf0f4';
  g.fillRect(0, 22, 512, 12); g.fillRect(0, 478, 512, 12);
  // Crisp double yellow centerlines along X
  g.fillStyle = '#f4c638';
  g.fillRect(0, 240, 512, 12); g.fillRect(0, 260, 512, 12);
  return c;
}

export function sidewalk(seed = 2) {
  const [c, g] = cv(256, 256), r = rng(seed);
  g.fillStyle = '#b9bcc2'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) {
    g.fillStyle = hsl(210, 6, 66 + r() * 14, 0.45);
    g.fillRect(r() * 256, r() * 256, 3 + r() * 8, 3 + r() * 8);
  }
  g.strokeStyle = '#6c7078'; g.lineWidth = 4;
  for (let x = 0; x <= 256; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  for (let y = 0; y <= 256; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  return c;
}

export function buildingFacade(seed = 3, wallCol = '#d98a5b', winCol = '#72b6e6') {
  const [c, g] = cv(512, 512), r = rng(seed);
  g.fillStyle = wallCol; g.fillRect(0, 0, 512, 512);
  // Subtle horizontal concrete bands
  g.fillStyle = 'rgba(255,255,255,0.16)';
  for (let y = 0; y < 512; y += 128) g.fillRect(0, y, 512, 14);
  // Rows of crisp inked city windows
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const x = 24 + col * 124, y = 26 + row * 124;
      g.fillStyle = '#241726'; g.fillRect(x - 4, y - 4, 84, 88);
      g.fillStyle = r() < 0.2 ? '#ffe596' : winCol; g.fillRect(x, y, 76, 80);
      // Window diagonal reflection glint
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.beginPath(); g.moveTo(x + 8, y + 6); g.lineTo(x + 34, y + 6); g.lineTo(x + 8, y + 54); g.closePath(); g.fill();
      g.fillStyle = '#e8e0d0'; g.fillRect(x - 6, y + 78, 88, 10);
    }
  }
  return c;
}

export function grass(seed = 6) {
  const [c, g] = cv(512, 512), r = rng(seed);
  g.fillStyle = '#5da446'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 80; i++) {
    g.fillStyle = hsl(95 + r() * 20, 44, 38 + r() * 14, 0.5);
    g.beginPath(); g.ellipse(r() * 512, r() * 512, 22 + r() * 48, 14 + r() * 28, r() * 3, 0, 7); g.fill();
  }
  for (let i = 0; i < 1100; i++) {
    const x = r() * 512, y = r() * 512;
    g.strokeStyle = hsl(90 + r() * 25, 48, 28 + r() * 22, 0.85);
    g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 4 - 2, y - 5 - r() * 7); g.stroke();
  }
  return c;
}

export function sand(seed = 7) {
  const [c, g] = cv(512, 512), r = rng(seed);
  g.fillStyle = '#edd28e'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 360; i++) {
    g.fillStyle = hsl(42 + r() * 10, 55, 62 + r() * 16, 0.45);
    g.beginPath(); g.ellipse(r() * 512, r() * 512, 6 + r() * 22, 3 + r() * 9, 0, 0, 7); g.fill();
  }
  return c;
}

export function planks(seed = 8) {
  const [c, g] = cv(512, 512), r = rng(seed), n = 8, w = 512 / n;
  for (let i = 0; i < n; i++) {
    const L = 52 + r() * 10, H = 28 + r() * 6;
    g.fillStyle = hsl(H, 42, L); g.fillRect(i * w, 0, w, 512);
    g.fillStyle = 'rgba(30,18,10,.9)'; g.fillRect(i * w, 0, 3, 512);
  }
  return c;
}

export function awning() {
  const [c, g] = cv(256, 256);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#e03e36'; g.fillRect(i * 32, 0, 32, 256); }
  return c;
}

/** Painted Planet Earth equirectangular map for Space Zone B! */
export function earthMap() {
  const [c, g] = cv(1024, 512), r = rng(42);
  // Vibrant cel-shaded ocean blue
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#eef7ff'); gr.addColorStop(0.11, '#2672c8');
  gr.addColorStop(0.5, '#1e88dc'); gr.addColorStop(0.89, '#2672c8'); gr.addColorStop(1, '#eef7ff');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  // Stylized bold inked continents
  const drawCont = (pts, col = '#4ca64a') => {
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = '#241726'; g.stroke();
  };
  // Americas
  drawCont([[160, 110], [270, 100], [300, 185], [240, 240], [260, 275], [325, 310], [310, 415], [250, 445], [230, 350], [185, 255], [140, 180]], '#52ae4e');
  // Eurasia + Africa
  drawCont([[470, 95], [690, 90], [835, 130], [860, 225], [760, 265], [685, 230], [635, 260], [655, 375], [575, 425], [515, 330], [490, 240], [450, 180]], '#5cb550');
  // Indonesia archipelago + Australia!
  drawCont([[760, 282], [805, 286], [835, 294], [815, 306], [765, 298]], '#52ae4e');
  drawCont([[795, 345], [885, 340], [900, 410], [810, 415]], '#c4964c');
  // Crisp red dashed Equator line across the globe!
  g.strokeStyle = '#ff4444'; g.lineWidth = 7; g.setLineDash([22, 14]);
  g.beginPath(); g.moveTo(0, 256); g.lineTo(1024, 256); g.stroke(); g.setLineDash([]);
  // Whimsical white cloud wisps
  g.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 28; i++) {
    g.beginPath(); g.ellipse(r() * 1024, 70 + r() * 370, 24 + r() * 44, 8 + r() * 12, 0, 0, 7); g.fill();
  }
  return c;
}

/** Dynamic Downtown Jumbotron Billboard CanvasTexture (6 crisp states!) */
export function billboard(mode = 'on') {
  const [c, g] = cv(768, 420);
  g.fillStyle = '#121824'; g.fillRect(0, 0, 768, 420);
  const border = mode === 'on' ? '#38d898' : mode === 'zero' || mode === 'off' ? '#ff3b3b' : '#ffb830';
  g.strokeStyle = border; g.lineWidth = 18; g.strokeRect(12, 12, 744, 396);
  g.textAlign = 'center'; g.textBaseline = 'middle';

  if (mode === 'on') {
    g.fillStyle = '#204238'; g.fillRect(28, 28, 712, 92);
    g.fillStyle = '#56f2b4'; g.font = '900 54px DejaVu Sans, Arial'; g.fillText('GRAVITASI BUMI', 384, 76);
    g.fillStyle = '#ffffff'; g.font = '900 128px DejaVu Sans, Arial'; g.fillText('9.8 m/s²', 384, 240);
    g.fillStyle = '#56f2b4'; g.font = 'bold 42px DejaVu Sans, Arial'; g.fillText('● STATUS: AKTIF', 384, 355);
  } else if (mode === 'off') {
    g.fillStyle = '#b81d24'; g.fillRect(28, 28, 712, 108);
    g.fillStyle = '#ffffff'; g.font = '900 62px DejaVu Sans, Arial'; g.fillText('⚠ GRAVITASI MATI ⚠', 384, 84);
    g.fillStyle = '#ff5252'; g.font = '900 144px DejaVu Sans, Arial'; g.fillText('0.00 G', 384, 250);
    g.fillStyle = '#ffd954'; g.font = 'bold 42px DejaVu Sans, Arial'; g.fillText('HITUNG MUNDUR: 5 DETIK', 384, 360);
  } else if (mode === 'd1') {
    g.fillStyle = '#244a7c'; g.fillRect(28, 28, 712, 92);
    g.fillStyle = '#a8dcff'; g.font = '900 52px DejaVu Sans, Arial'; g.fillText('GRAVITASI: 0.00 G', 384, 76);
    g.fillStyle = '#ffe44d'; g.font = '900 132px DejaVu Sans, Arial'; g.fillText('DETIK 1', 384, 240);
    g.fillStyle = '#ffffff'; g.font = 'bold 42px DejaVu Sans, Arial'; g.fillText('SEMUA MULAI MELAYANG', 384, 356);
  } else if (mode === 'd5') {
    g.fillStyle = '#4c2068'; g.fillRect(28, 28, 712, 92);
    g.fillStyle = '#e8b4ff'; g.font = '900 48px DejaVu Sans, Arial'; g.fillText('TEKANAN UDARA ANJLOK!', 384, 76);
    g.fillStyle = '#ff944d'; g.font = '900 132px DejaVu Sans, Arial'; g.fillText('DETIK 5', 384, 240);
    g.fillStyle = '#ffffff'; g.font = 'bold 40px DejaVu Sans, Arial'; g.fillText('0.00 G — DARURAT', 384, 356);
  } else if (mode === 'zero') {
    g.fillStyle = '#b81d24'; g.fillRect(28, 28, 712, 92);
    g.fillStyle = '#ffffff'; g.font = '900 54px DejaVu Sans, Arial'; g.fillText('WAKTU HABIS', 384, 76);
    g.fillStyle = '#ff3838'; g.font = '900 185px DejaVu Sans, Arial'; g.fillText('0', 384, 246);
    g.fillStyle = '#ffe44d'; g.font = '900 44px DejaVu Sans, Arial'; g.fillText('GRAVITASI KEMBALI!', 384, 366);
  } else {
    g.fillStyle = '#d42c24'; g.fillRect(28, 28, 712, 96);
    g.fillStyle = '#ffffff'; g.font = '900 58px DejaVu Sans, Arial'; g.fillText('⚡ AKTIF KEMBALI ⚡', 384, 78);
    g.fillStyle = '#ffe44d'; g.font = '900 132px DejaVu Sans, Arial'; g.fillText('9.8 m/s²', 384, 246);
    g.fillStyle = '#ff8888'; g.font = '900 42px DejaVu Sans, Arial'; g.fillText('AWAS KE ATAS!', 384, 358);
  }
  return c;
}

/** Space velocity placard for Earth's equatorial speed */
export function speedSign() {
  const [c, g] = cv(640, 260);
  g.fillStyle = '#0e1a32'; g.fillRect(0, 0, 640, 260);
  g.strokeStyle = '#48e0ff'; g.lineWidth = 14; g.strokeRect(10, 10, 620, 240);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#8ceeff'; g.font = 'bold 38px DejaVu Sans, Arial'; g.fillText('ROTASI KHATULISTIWA', 320, 64);
  g.fillStyle = '#ffe44d'; g.font = '900 84px DejaVu Sans, Arial'; g.fillText('1.670 KM/JAM', 320, 154);
  g.fillStyle = '#ffffff'; g.font = 'bold 30px DejaVu Sans, Arial'; g.fillText('DETIK 2  •  ATMOSFER TERLEMPAR ►', 320, 220);
  return c;
}

/** Coastal Beach Sign */
export function beachSign() {
  const [c, g] = cv(512, 240);
  g.fillStyle = '#f5e8cc'; g.fillRect(0, 0, 512, 240);
  g.strokeStyle = '#3c688a'; g.lineWidth = 16; g.strokeRect(8, 8, 496, 224);
  g.fillStyle = '#1f70b8'; g.fillRect(20, 20, 472, 74);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffffff'; g.font = '900 48px DejaVu Sans, Arial'; g.fillText('PANTAI KOTA', 256, 58);
  g.fillStyle = '#d43828'; g.font = '900 56px DejaVu Sans, Arial'; g.fillText('DETIK 3 – 5', 256, 152);
  g.fillStyle = '#241726'; g.font = 'bold 28px DejaVu Sans, Arial'; g.fillText('AIR LAUT TERANGKAT!', 256, 204);
  return c;
}

/** Coffee Mug Label */
export function kopiLabel() {
  const [c, g] = cv(256, 256);
  g.fillStyle = '#f8f2e6'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#5a321e'; g.fillRect(0, 76, 256, 104);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff4d8'; g.font = '900 68px DejaVu Sans, Arial'; g.fillText('KOPI', 128, 128);
  return c;
}

export function radial(col = '0,0,0', a = 0.55) {
  const [c, g] = cv(128, 128), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(0.55, `rgba(${col},${a * 0.6})`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return c;
}
