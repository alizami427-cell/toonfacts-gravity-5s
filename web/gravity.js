
// ---------------- "5 Detik Tanpa Gravitasi" Modern City Bean-Head Cast & FX ----------------
FACE.gasp = { eye: ["shock", "shock"], brow: [-6, 5], mouth: "O" };
FACE.lookup = { eye: ["shock", "shock"], brow: [-8, -8], mouth: "O" };
FACE.smug = { eye: ["lid", "lid"], brow: [1, -3], mouth: "smirk" };
FACE.panicked = { eye: ["shock", "shock"], brow: [-7, 6], mouth: "teeth" };

export const OUTFITS = {
  hero:      { top: "#2c9898", accent: "#f4f2ec", pants: "#2b3856", shoe: "#d83834", skin: "#fff0de", hair: "#4d301e", hoodie: true },
  commuter:  { top: "#5c6678", accent: "#f0c846", pants: "#2a2f3a", shoe: "#26201e", skin: "#f7d4b2", hair: "#2b2018", tie: "#d63b32", glasses: true },
  skater:    { top: "#eb7830", accent: "#ffffff", pants: "#385478", shoe: "#241726", skin: "#ffe4c8", cap: "#d83636", hoodie: true },
  barista:   { top: "#f5f0e6", apron: "#2d7848", pants: "#2d323c", shoe: "#362820", skin: "#ecc29c", cap: "#2d7848" },
  tourist:   { top: "#3ec4c4", hawaii: true, pants: "#e4c272", shoe: "#8a5a32", skin: "#f2c498", sunhat: "#f0d47c", shades: true },
  scientist: { top: "#f6f8fc", labcoat: true, accent: "#3884c8", pants: "#343b48", shoe: "#241e1c", skin: "#fce4cc", hair: "#d8dce2", glasses: true },
};

/** Front-facing modern city bean-head character (600x1000 canvas, soles at y=975) */
export const cityFront = (p, key, opts = {}) => {
  const O = typeof key === "string" ? OUTFITS[key] : key;
  const {
    expr = "neutral", blink = 0, look = 0, facing = 0, seed = 3,
    L = "hang", R = "hang", tilt = 0, headTilt = 0, bob = 0,
    light = rad(-120), step = 0, wv = 0,
    floating = false, windblown = false, falling = false, hypoxia = false,
    remote = false, lookUp = false,
  } = opts;

  const lid = lidOf(blink);
  const skin = hypoxia ? "#b8d6f4" : (O.skin ?? SKIN);
  const H = headBlob(seed, 118, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const torsoL = 1.06, legsL = 1.38, sole = 975;
  const torsoBot = sole - legsL * HH - bob * HH;
  const chin = torsoBot - torsoL * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u, cx = 300;
  const legCol = INK, armCol = INK;

  // Apply gentle floating / windblown whole-body tilt centered inside card
  const bodyRoll = windblown ? 32 : floating ? tilt : falling ? (tilt * 1.4) : 0;
  p.rot = bodyRoll ? [rad(bodyRoll), cx, hipY] : null;

  // ---- legs ----
  if (floating || falling) {
    // Dangling / flailing legs in zero-G or freefall!
    for (const side of [-1, 1]) {
      const ph = (falling ? step * 2.2 : step) * Math.PI * 2 + (side > 0 ? Math.PI : 0);
      const hx = cx + side * 16 * u;
      const kx = hx + side * (16 + Math.sin(ph) * 16) * u;
      const ky = hipY + 0.65 * HH + Math.cos(ph) * 14 * u;
      const fx = kx + side * 12 * u + Math.sin(ph) * 20 * u;
      const fy = ky + 0.45 * HH - (falling ? 16 * u : 0) + Math.cos(ph) * 18 * u;
      p.stroke(curve([hx, hipY], [kx, ky], [fx, fy]), 5.8 * u, legCol);
      p.stroke([[fx - side * 4 * u, fy], [fx + side * 14 * u, fy + 2 * u]], 7.8 * u + 3, INK);
      p.stroke([[fx - side * 4 * u, fy], [fx + side * 14 * u, fy + 2 * u]], 7.8 * u, O.shoe || "#3c322c");
    }
  } else {
    for (const side of [-1, 1]) {
      const ph = Math.PI * 2 * (step + (side > 0 ? 0.5 : 0));
      const up = step ? Math.max(0, Math.sin(ph)) * 52 : 0;
      const swing = step ? Math.cos(ph) * 16 * u : 0;
      const hx = cx + side * 16 * u, fx = cx + side * 20 * u + swing, fy = sole - 4 * u - up;
      p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * 3 * u, (hipY + fy) / 2 - up * 0.25], [fx, fy]), 5.8 * u, legCol);
      p.stroke([[fx - side * 3 * u, fy], [fx + side * 14 * u, fy + 0.5 * u]], 7.8 * u + 3, INK);
      p.stroke([[fx - side * 3 * u, fy], [fx + side * 14 * u, fy + 0.5 * u]], 7.8 * u, O.shoe || "#3c322c");
    }
  }

  // ---- upper body ----
  const T = { a: (0.4 * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.24 * HH)), nTop: 2.2, nBot: 2.6, egg: 0.11, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const S = (side) => [tcx + side * 0.85 * T.a, chin + 0.14 * HH];
  const arm = (side, pose) => {
    const s = S(side), X = (k) => tcx + side * (T.a * 1.1 + k * u);
    switch (pose) {
      case "point": return { pts: [s, [X(28), s[1] - 0.12 * HH], [X(58), s[1] - 0.34 * HH]], front: false, finger: true };
      case "up": return { pts: [s, [X(18), s[1] - 0.34 * HH], [X(28 + 10 * Math.sin(wv)), s[1] - 0.84 * HH]], front: false };
      case "wave": return { pts: [s, [X(22), s[1] - 0.2 * HH], [X(38 + 15 * Math.sin(wv)), s[1] - 0.66 * HH]], front: false };
      case "hip": return { pts: [s, [X(24), s[1] + 0.3 * HH], [tcx + side * T.a * 0.95, torsoBot - 0.28 * HH]], front: false };
      case "chest": return { pts: [s, [X(6), s[1] + 0.32 * HH], [tcx - side * 0.18 * T.a, chin + 0.36 * HH]], front: true };
      case "cheek": return { pts: [s, [X(18), s[1] + 0.04 * HH], [cx + side * (H.a + 2 * u), hc + 0.22 * H.b]], front: false };
      case "shield": return { pts: [s, [X(24), s[1] - 0.22 * HH], [cx + side * 12 * u, hc - H.b * 0.92]], front: true };
      case "hold": return { pts: [s, [X(26), s[1] + 0.12 * HH], [X(48), s[1] - 0.22 * HH]], front: true };
      case "flail": return { pts: [s, [X(28), s[1] - 0.18 * HH + 14 * Math.sin(wv) * u], [X(52), s[1] - 0.52 * HH - 16 * Math.cos(wv) * u]], front: false };
      case "blown": return { pts: [s, [X(26 * side), s[1] - 0.12 * HH], [tcx + 76 * u, s[1] - 0.25 * HH]], front: false };
      default: return { pts: [s, [X(4), s[1] + 0.46 * HH], [X(3), chin + 1.02 * HH]], front: false };
    }
  };
  const arms = [arm(-1, L), arm(1, R)];
  const drawArm = (a) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol);
    const [hx, hy] = a.pts[2]; p.dot(hx, hy, 5.5 * u);
    if (a.finger) { const dx = a.pts[2][0] - a.pts[1][0], dy = a.pts[2][1] - a.pts[1][1], l = Math.hypot(dx, dy); p.stroke([[hx, hy], [hx + dx / l * 14 * u, hy + dy / l * 14 * u]], 2.6 * u); }
  };
  for (const a of arms) if (!a.front) drawArm(a);

  // Pants skirt / hips
  const sk = [[tcx - 0.88 * T.a, torsoBot - 0.16 * HH], [tcx + 0.88 * T.a, torsoBot - 0.16 * HH], [tcx + 0.92 * T.a, torsoBot + 0.24 * HH], [tcx - 0.92 * T.a, torsoBot + 0.24 * HH]];
  p.gradFill(sk, O.pants, mul(O.pants, SH_CLOTH), light); p.poly(sk, null, ow * 0.8);

  // Torso
  p.gradFill(tp, O.top, mul(O.top, SH_CLOTH), light);
  p.clip(tp, () => {
    if (O.hoodie) {
      p.stroke([[tcx - 10 * u, chin + 0.06 * HH], [tcx - 10 * u, chin + 0.34 * HH]], 2.2 * u, O.accent || "#ffffff");
      p.stroke([[tcx + 10 * u, chin + 0.06 * HH], [tcx + 10 * u, chin + 0.34 * HH]], 2.2 * u, O.accent || "#ffffff");
      p.poly(rrect(tcx - 24 * u, torsoBot - 0.34 * HH, tcx + 24 * u, torsoBot - 0.12 * HH, 5 * u), mul(O.top, [0.82, 0.82, 0.86]), 1.6 * u);
    }
    if (O.tie) {
      p.poly([[tcx - 14 * u, chin - 0.02 * HH], [tcx + 14 * u, chin - 0.02 * HH], [tcx, chin + 0.32 * HH]], "#ffffff", 1.5 * u);
      p.poly([[tcx - 5 * u, chin + 0.12 * HH], [tcx + 5 * u, chin + 0.12 * HH], [tcx + 7 * u, torsoBot - 0.25 * HH], [tcx, torsoBot - 0.14 * HH], [tcx - 7 * u, torsoBot - 0.25 * HH]], O.tie, 1.5 * u);
    }
    if (O.apron) {
      p.poly([[tcx - 0.62 * T.a, chin + 0.15 * HH], [tcx + 0.62 * T.a, chin + 0.15 * HH], [tcx + 0.72 * T.a, torsoBot + 0.15 * HH], [tcx - 0.72 * T.a, torsoBot + 0.15 * HH]], O.apron, 1.8 * u);
    }
    if (O.labcoat) {
      p.poly([[tcx - 0.32 * T.a, chin - 0.05 * HH], [tcx + 0.32 * T.a, chin - 0.05 * HH], [tcx + 0.22 * T.a, torsoBot + 0.1 * HH], [tcx - 0.22 * T.a, torsoBot + 0.1 * HH]], O.accent || "#3884c8", 1.6 * u);
      p.stroke([[tcx, chin + 0.22 * HH], [tcx, torsoBot + 0.1 * HH]], 2 * u, INK);
    }
    if (O.hawaii) {
      for (let i = 0; i < 6; i++) p.ell(tcx + Math.sin(i * 2.1) * 26 * u, chin + (0.2 + i * 0.12) * HH, 8 * u, 8 * u, i % 2 ? "#ffe054" : "#ff6b6b", 1.2 * u);
    }
  });
  p.inkRing(tp, ow, thick);
  for (const a of arms) if (a.front) drawArm(a);

  // Red GRAVITY OFF Remote prop for scientist
  if (remote) {
    const [hx, hy] = arms[1].pts[2];
    p.poly(rrect(hx - 14 * u, hy - 22 * u, hx + 16 * u, hy + 18 * u, 4 * u), "#4a5260", 2.5 * u);
    p.ell(hx + 1 * u, hy - 4 * u, 10 * u, 10 * u, "#ff3636", 2 * u);
    p.stroke([[hx + 1 * u, hy - 22 * u], [hx + 1 * u, hy - 38 * u]], 2.2 * u, INK);
    p.dot(hx + 1 * u, hy - 40 * u, 4 * u, "#ffe44d");
  }

  // ---- head ----
  const pivot = [cx, hipY];
  const [cpx, cpy] = rotAbout([cx, chin], rad(bodyRoll), pivot);
  const Ah = bodyRoll + headTilt + (lookUp ? -14 : 0);
  p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null;
  const hp = blobPts(cx, hc, H);
  if (O.hair && !O.cap && !O.sunhat) {
    const hb = blobPts(cx, hc - 0.04 * HH, { ...H, a: H.a * 1.04, b: H.b * 1.05 });
    p.poly(hb, O.hair, 0);
  }
  p.shadedFill(hp, skin, mul(skin, hypoxia ? [0.76, 0.84, 0.98] : SH_SKIN), light, H.a);
  if (hypoxia) {
    for (const s of [-1, 1]) p.ell(cx + s * 22 * u, hc + 10 * u, 10 * u, 7 * u, "#5c92e888", 0);
  }
  p.inkRing(hp, ow, thick);

  // Hats / hair
  if (O.sunhat) {
    const by = hc - H.b * 0.62;
    const dome = ellPts(cx, by + 2 * u, H.a * 0.8, H.b * 0.6, 180, 360, 0, 32);
    p.shadedFill(dome, O.sunhat, "#c8a448", light, H.a, 0.35); p.inkRing(dome, ow * 0.8, thick);
    p.poly(ellPts(cx, by + 5 * u, H.a * 1.38, H.b * 0.16, 0, 360, 0, 32), O.sunhat, ow * 0.75);
  } else if (O.cap) {
    hatOn(p, { hat: "cap", cap: O.cap, jacket: O.top }, hp, H, cx, hc, light, seed, facing, false);
  } else if (O.hair) {
    hatOn(p, { hat: "hair", hair: O.hair, jacket: O.top }, hp, H, cx, hc, light, seed, facing, false);
  }

  // Face (lookUp shifts pupils & face up dramatically!)
  const faceY = lookUp ? hc - 14 * u : hc;
  faceFront(p, cx, faceY, W, expr, facing, look, lid, false, skin, false, false);

  if (O.glasses) {
    for (const s of [-1, 1]) p.ell(cx + 7 * u * facing + s * 13 * u, faceY, 10.5 * u, 9.5 * u, null, 2.5 * u);
    p.stroke([[cx + 7 * u * facing - 3 * u, faceY], [cx + 7 * u * facing + 3 * u, faceY]], 2.4 * u);
  }
  if (O.shades) {
    for (const s of [-1, 1]) p.poly(rrect(cx + s * 14 * u - 12 * u, faceY - 8 * u, cx + s * 14 * u + 12 * u, faceY + 8 * u, 3 * u), "#1a1824", 2.2 * u);
    p.stroke([[cx - 2 * u, faceY - 3 * u], [cx + 2 * u, faceY - 3 * u]], 2.4 * u);
  }
  p.rot = null;
};

// ---------------- 2D FX Cards ----------------
export const fxWind = (p, t) => {
  // High-speed horizontal gale streaks slashing across the city!
  for (let i = 0; i < 8; i++) {
    const y = 140 + i * 105;
    const x0 = ((t * 950 + i * 173) % 850) - 200;
    const len = 180 + (i % 3) * 85;
    p.stroke([[x0, y], [x0 + len, y + Math.sin(i * 2) * 14]], 14, "#e8f7ff");
    p.stroke([[x0 + 18, y + 6], [x0 + len * 0.82, y + 6]], 6, "#88d8ff");
  }
};

export const fxSpeedLines = (p, t) => {
  // Intense vertical falling speed lines!
  for (let i = 0; i < 10; i++) {
    const x = 45 + i * 56;
    const y0 = ((t * 1100 + i * 197) % 1100) - 180;
    const len = 180 + (i % 3) * 90;
    p.stroke([[x, y0], [x, y0 + len]], 12, "#ffffffcc");
    p.stroke([[x, y0 + 16], [x, y0 + len * 0.7]], 5, INK);
  }
};

export const fxGasp = (p, t) => {
  // Rising pale air bubbles / breathless puffs
  for (let i = 0; i < 5; i++) {
    const k = (t + i * 0.2) % 1;
    const x = 250 + Math.sin(k * 8 + i) * 70 + i * 18;
    const y = 650 - k * 420;
    const r = 18 + (i % 3) * 12;
    p.g.save(); p.g.globalAlpha = Math.max(0, 1 - k);
    p.ell(x, y, r, r, "#d6f2ff", 6);
    p.ell(x - r * 0.3, y - r * 0.3, r * 0.28, r * 0.28, "#ffffff", 0);
    p.g.restore();
  }
};

export const fxSparkle = (p, t) => {
  const cols = ["#ffe854", "#68f0ff", "#ffffff", "#ff84d4"];
  for (let i = 0; i < 7; i++) {
    const a = t * Math.PI * 2 + i * 0.9;
    const x = 300 + Math.cos(a) * (150 + (i % 3) * 45);
    const y = 460 + Math.sin(a) * (190 + (i % 2) * 55);
    const s = 18 + 14 * Math.abs(Math.sin(t * 9 + i));
    p.poly([[x, y - s], [x + s * 0.35, y - s * 0.35], [x + s, y], [x + s * 0.35, y + s * 0.35], [x, y + s], [x - s * 0.35, y + s * 0.35], [x - s, y], [x - s * 0.35, y - s * 0.35]], cols[i % cols.length], 5);
  }
};

export const fxDust = (p, k, col = "#d8cec0") => {
  const g = p.g; g.save(); g.globalAlpha = Math.max(0, 0.94 * (1 - k * k));
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + k * 0.7, r = 85 + 150 * k;
    p.ell(300 + Math.cos(a) * r, 540 + Math.sin(a) * r * 0.52, 115 + 65 * k, 95 + 50 * k, col, 12);
  }
  p.ell(300, 540, 165 + 105 * k, 130 + 75 * k, col, 0);
  g.restore();
};

export const fxSplash2d = (p, t) => {
  // Align splash base cleanly to card ground (y = 975) so splash always erupts off the street!
  p.g.save();
  p.g.translate(-100, 290);
  p.g.scale(1.0, 1.0);
  fxSplash(p, t);
  p.g.restore();
};
