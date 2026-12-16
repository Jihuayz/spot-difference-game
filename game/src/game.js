// Twin Pictures — an original spot-the-difference game.
// Two near-identical pictures sit side by side; click (or move the
// crosshair with the arrow keys and press Enter) on a difference in
// either picture to ring it on both. Three scenes, seven differences
// each, a mistakes counter, a timer, and three hints per scene.
// Everything is drawn with canvas shapes: no images, no network.
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
const W = 1280, H = 720;
// Picture panels: left and right, each 560x470 inside the frame.
const PANEL = { y: 150, w: 560, h: 470, lx: 40, rx: 680 };

// Each difference: normalised centre (x,y in 0..1 of a panel), a hit
// radius in panel pixels, and a label shown once it is found. The
// scene painters below read `side` ('L' original, 'R' altered) and
// change exactly these seven things on the right-hand picture.
const LEVELS = [
  {
    name: 'Scene 1 · The Cozy Kitchen',
    paint: paintKitchen,
    diffs: [
      { x: 0.16, y: 0.20, r: 52, label: 'the sun became a moon' },
      { x: 0.50, y: 0.16, r: 44, label: 'the clock lost an hour' },
      { x: 0.83, y: 0.24, r: 46, label: 'the picture changed' },
      { x: 0.30, y: 0.58, r: 48, label: 'a mug went missing' },
      { x: 0.62, y: 0.55, r: 50, label: 'the apples turned green' },
      { x: 0.86, y: 0.62, r: 52, label: 'the lamp switched off' },
      { x: 0.45, y: 0.86, r: 58, label: 'the cat changed colour' },
    ],
  },
  {
    name: 'Scene 2 · The Garden Gate',
    paint: paintGarden,
    diffs: [
      { x: 0.14, y: 0.16, r: 52, label: 'a cloud drifted away' },
      { x: 0.44, y: 0.22, r: 48, label: 'the bird flew off' },
      { x: 0.78, y: 0.30, r: 56, label: 'an apple vanished' },
      { x: 0.24, y: 0.78, r: 58, label: 'the tulips changed colour' },
      { x: 0.41, y: 0.64, r: 78, label: 'the butterfly moved' },
      { x: 0.82, y: 0.78, r: 52, label: 'the watering can tipped' },
      { x: 0.62, y: 0.48, r: 44, label: 'a fence plank broke' },
    ],
  },
  {
    name: 'Scene 3 · The Harbor at Dusk',
    paint: paintHarbor,
    diffs: [
      { x: 0.82, y: 0.15, r: 50, label: 'the moon shrank' },
      { x: 0.16, y: 0.34, r: 54, label: 'the lighthouse went dark' },
      { x: 0.42, y: 0.52, r: 56, label: 'the sail changed colour' },
      { x: 0.70, y: 0.42, r: 46, label: 'a gull disappeared' },
      { x: 0.26, y: 0.78, r: 50, label: 'the buoy lost its stripe' },
      { x: 0.58, y: 0.82, r: 52, label: 'a crate went missing' },
      { x: 0.88, y: 0.70, r: 48, label: 'the flag flipped' },
    ],
  },
];

const state = {
  screen: 'title', // title | hunt | clear | done
  level: 0,
  found: new Set(),
  mistakes: 0,
  hints: 3,
  hintAt: -1,
  hintUntil: 0,
  startedAt: 0,
  elapsed: 0,
  totalTime: 0,
  totalMistakes: 0,
  cursor: { x: 0.5, y: 0.5, side: 'L' },
  message: '',
  messageUntil: 0,
  shakeUntil: 0,
};

function startLevel(i) {
  state.level = i;
  state.found = new Set();
  state.mistakes = 0;
  state.hints = 3;
  state.hintAt = -1;
  state.startedAt = performance.now();
  state.elapsed = 0;
  state.screen = 'hunt';
  state.message = 'Find all 7 differences — click either picture.';
  state.messageUntil = performance.now() + 3500;
}

function remaining() {
  return LEVELS[state.level].diffs.length - state.found.size;
}

function guess(nx, ny) {
  if (state.screen !== 'hunt') return;
  const diffs = LEVELS[state.level].diffs;
  for (let i = 0; i < diffs.length; i++) {
    if (state.found.has(i)) continue;
    const d = diffs[i];
    const dx = (nx - d.x) * PANEL.w;
    const dy = (ny - d.y) * PANEL.h;
    if (dx * dx + dy * dy <= d.r * d.r) {
      state.found.add(i);
      state.hintAt = -1;
      state.message = `Found: ${d.label}. ${remaining()} to go.`;
      state.messageUntil = performance.now() + 3000;
      if (remaining() === 0) {
        state.totalTime += state.elapsed;
        state.totalMistakes += state.mistakes;
        state.screen = state.level === LEVELS.length - 1 ? 'done' : 'clear';
      }
      return;
    }
  }
  state.mistakes++;
  state.shakeUntil = performance.now() + 250;
  state.message = 'Not a difference — keep looking.';
  state.messageUntil = performance.now() + 1800;
}

function useHint() {
  if (state.screen !== 'hunt' || state.hints <= 0) return;
  const open = LEVELS[state.level].diffs
    .map((d, i) => i)
    .filter((i) => !state.found.has(i));
  if (!open.length) return;
  state.hints--;
  state.hintAt = open[Math.floor(Math.random() * open.length)];
  state.hintUntil = performance.now() + 1600;
}

// ---------- small drawing helpers (panel-local coordinates) ----------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function circle(x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
function text(str, x, y, size, fill, align = 'center', weight = 'bold') {
  ctx.fillStyle = fill;
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// ---------- scene 1: kitchen ----------
function paintKitchen(ox, oy, side) {
  const R = side === 'R';
  const X = (u) => ox + u * PANEL.w;
  const Y = (v) => oy + v * PANEL.h;
  // wall and floor
  ctx.fillStyle = '#f3dfC2'; ctx.fillRect(ox, oy, PANEL.w, PANEL.h * 0.72);
  ctx.fillStyle = '#b07a4a'; ctx.fillRect(ox, Y(0.72), PANEL.w, PANEL.h * 0.28);
  ctx.strokeStyle = 'rgba(90,55,25,.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(ox, Y(0.72) + i * 22); ctx.lineTo(ox + PANEL.w, Y(0.72) + i * 22); ctx.stroke();
  }
  // window with sun (left) / moon (right)  [diff 0]
  rr(X(0.05), Y(0.06), 150, 150, 8); ctx.fillStyle = R ? '#2c3e63' : '#aee2f5'; ctx.fill();
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 7; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(X(0.05) + 75, Y(0.06)); ctx.lineTo(X(0.05) + 75, Y(0.06) + 150);
  ctx.moveTo(X(0.05), Y(0.06) + 75); ctx.lineTo(X(0.05) + 150, Y(0.06) + 75); ctx.stroke();
  if (R) {
    circle(X(0.16), Y(0.20), 26, '#f6ead0');
    circle(X(0.16) + 12, Y(0.20) - 8, 22, '#2c3e63');
    circle(X(0.09), Y(0.12), 3, '#ffffff'); circle(X(0.24), Y(0.30), 3, '#ffffff');
  } else {
    circle(X(0.16), Y(0.20), 27, '#ffd93b');
    ctx.strokeStyle = '#f4a91f'; ctx.lineWidth = 5;
    for (let a = 0; a < 8; a++) {
      const t = (a / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(X(0.16) + Math.cos(t) * 34, Y(0.20) + Math.sin(t) * 34);
      ctx.lineTo(X(0.16) + Math.cos(t) * 46, Y(0.20) + Math.sin(t) * 46);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(X(0.24), Y(0.31), 30, 13, 0, 0, Math.PI * 2); ctx.fill();
  }
  // curtains
  ctx.fillStyle = '#c65b4e';
  ctx.fillRect(X(0.05), Y(0.06), 22, 150); ctx.fillRect(X(0.05) + 128, Y(0.06), 22, 150);
  // wall clock: 4 o'clock (left) / 3 o'clock (right)  [diff 1]
  circle(X(0.50), Y(0.16), 42, '#fffaf0');
  ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(X(0.50), Y(0.16), 42, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * Math.PI * 2;
    circle(X(0.50) + Math.sin(t) * 34, Y(0.16) - Math.cos(t) * 34, 2.5, '#6b4423');
  }
  const hour = R ? 3 : 4;
  ctx.strokeStyle = '#333333'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(X(0.50), Y(0.16));
  ctx.lineTo(X(0.50) + Math.sin((hour / 12) * Math.PI * 2) * 22,
             Y(0.16) - Math.cos((hour / 12) * Math.PI * 2) * 22); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(X(0.50), Y(0.16)); ctx.lineTo(X(0.50), Y(0.16) - 32); ctx.stroke();
  // framed picture: boat (left) / flower (right)  [diff 2]
  rr(X(0.72), Y(0.08), 124, 104, 4); ctx.fillStyle = '#fdf6e3'; ctx.fill();
  ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 7; ctx.stroke();
  if (R) {
    ctx.strokeStyle = '#3e7d3a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(X(0.83), Y(0.34)); ctx.lineTo(X(0.83), Y(0.24)); ctx.stroke();
    for (let a = 0; a < 6; a++) {
      const t = (a / 6) * Math.PI * 2;
      circle(X(0.83) + Math.cos(t) * 17, Y(0.20) + Math.sin(t) * 17, 12, '#e86aa0');
    }
    circle(X(0.83), Y(0.20), 10, '#ffd93b');
  } else {
    ctx.fillStyle = '#aee2f5'; ctx.fillRect(X(0.72) + 6, Y(0.08) + 6, 112, 58);
    ctx.fillStyle = '#2e7fb8'; ctx.fillRect(X(0.72) + 6, Y(0.08) + 64, 112, 34);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(X(0.83), Y(0.13)); ctx.lineTo(X(0.83), Y(0.27)); ctx.lineTo(X(0.89), Y(0.27));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath();
    ctx.moveTo(X(0.76), Y(0.29)); ctx.lineTo(X(0.90), Y(0.29));
    ctx.lineTo(X(0.87), Y(0.34)); ctx.lineTo(X(0.79), Y(0.34));
    ctx.closePath(); ctx.fill();
  }
  // counter and cabinets
  ctx.fillStyle = '#7a9e7e'; ctx.fillRect(ox, Y(0.62), PANEL.w, PANEL.h * 0.10);
  ctx.fillStyle = '#5d7f61';
  for (let i = 0; i < 4; i++) ctx.fillRect(X(0.04 + i * 0.25), Y(0.64), 118, 34);
  ctx.fillStyle = '#e8d8b8'; ctx.fillRect(ox, Y(0.60), PANEL.w, 12);
  // kettle
  ctx.fillStyle = '#b8c4cc';
  ctx.beginPath(); ctx.ellipse(X(0.12), Y(0.55), 34, 28, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7d8b94'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(X(0.12), Y(0.52), 24, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#7d8b94';
  ctx.beginPath(); ctx.moveTo(X(0.12) + 28, Y(0.56)); ctx.lineTo(X(0.12) + 52, Y(0.48));
  ctx.lineTo(X(0.12) + 34, Y(0.60)); ctx.closePath(); ctx.fill();
  // mugs: three (left) / two (right)  [diff 3]
  const mugs = R ? [[0.24, '#c65b4e'], [0.36, '#2e7fb8']]
                 : [[0.24, '#c65b4e'], [0.30, '#e9a13b'], [0.36, '#2e7fb8']];
  for (const [u, col] of mugs) {
    rr(X(u) - 17, Y(0.58) - 34, 34, 34, 5); ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(X(u) + 22, Y(0.58) - 17, 10, -1.2, 1.2); ctx.stroke();
  }
  // fruit bowl: red apples (left) / green apples (right)  [diff 4]
  const apple = R ? '#7ac74f' : '#d93b3b';
  circle(X(0.57), Y(0.53), 19, apple); circle(X(0.62), Y(0.50), 20, apple);
  circle(X(0.67), Y(0.53), 19, apple);
  ctx.strokeStyle = '#5d7f3a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(X(0.62), Y(0.50) - 18); ctx.lineTo(X(0.62) + 6, Y(0.50) - 30); ctx.stroke();
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath(); ctx.ellipse(X(0.62), Y(0.57), 62, 18, 0, 0, Math.PI); ctx.fill();
  ctx.fillRect(X(0.62) - 62, Y(0.57) - 4, 124, 6);
  // hanging lamp: lit (left) / dark (right)  [diff 5]
  ctx.strokeStyle = '#444444'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(X(0.86), oy); ctx.lineTo(X(0.86), Y(0.50)); ctx.stroke();
  if (!R) {
    const g = ctx.createRadialGradient(X(0.86), Y(0.62), 6, X(0.86), Y(0.62), 95);
    g.addColorStop(0, 'rgba(255,214,110,.85)');
    g.addColorStop(1, 'rgba(255,214,110,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(X(0.86), Y(0.62), 95, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = R ? '#8d99a4' : '#e9a13b';
  ctx.beginPath();
  ctx.moveTo(X(0.86) - 44, Y(0.62)); ctx.lineTo(X(0.86) + 44, Y(0.62));
  ctx.lineTo(X(0.86) + 18, Y(0.50)); ctx.lineTo(X(0.86) - 18, Y(0.50));
  ctx.closePath(); ctx.fill();
  circle(X(0.86), Y(0.63), 11, R ? '#c9d2d9' : '#ffe9a8');
  // rug
  ctx.fillStyle = '#a34a5e';
  ctx.beginPath(); ctx.ellipse(X(0.45), Y(0.90), 190, 42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c97b8c';
  ctx.beginPath(); ctx.ellipse(X(0.45), Y(0.90), 140, 30, 0, 0, Math.PI * 2); ctx.fill();
  // cat on the rug: orange (left) / grey (right)  [diff 6]
  const fur = R ? '#8d99a4' : '#e07b39';
  const furDark = R ? '#6e7a84' : '#c25e24';
  ctx.fillStyle = fur;
  ctx.beginPath(); ctx.ellipse(X(0.45), Y(0.87), 58, 30, 0, 0, Math.PI * 2); ctx.fill();
  circle(X(0.45) - 52, Y(0.83), 26, fur);
  ctx.beginPath();
  ctx.moveTo(X(0.45) - 72, Y(0.83) - 16); ctx.lineTo(X(0.45) - 66, Y(0.83) - 40);
  ctx.lineTo(X(0.45) - 50, Y(0.83) - 22); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(X(0.45) - 44, Y(0.83) - 24); ctx.lineTo(X(0.45) - 34, Y(0.83) - 42);
  ctx.lineTo(X(0.45) - 28, Y(0.83) - 18); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = furDark; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(X(0.45) + 52, Y(0.88));
  ctx.quadraticCurveTo(X(0.45) + 96, Y(0.86), X(0.45) + 92, Y(0.76));
  ctx.stroke();
  ctx.strokeStyle = '#333333'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(X(0.45) - 60, Y(0.83), 6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.arc(X(0.45) - 40, Y(0.83), 6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  circle(X(0.45) - 50, Y(0.85), 4, '#c65b7a');
  // plant on the counter
  ctx.fillStyle = '#c65b4e';
  ctx.beginPath();
  ctx.moveTo(X(0.95) - 20, Y(0.60)); ctx.lineTo(X(0.95) + 20, Y(0.60));
  ctx.lineTo(X(0.95) + 14, Y(0.60) - 30); ctx.lineTo(X(0.95) - 14, Y(0.60) - 30);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3e7d3a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
    ctx.beginPath();
    ctx.moveTo(X(0.95), Y(0.60) - 28);
    ctx.quadraticCurveTo(X(0.95) + Math.sin(a) * 26, Y(0.60) - 58,
                         X(0.95) + Math.sin(a) * 40, Y(0.60) - 76 + Math.abs(a) * 18);
    ctx.stroke();
  }
}

// ---------- scene 2: garden ----------
function paintGarden(ox, oy, side) {
  const R = side === 'R';
  const X = (u) => ox + u * PANEL.w;
  const Y = (v) => oy + v * PANEL.h;
  // sky and grass
  const sky = ctx.createLinearGradient(ox, oy, ox, Y(0.62));
  sky.addColorStop(0, '#8fd3f4'); sky.addColorStop(1, '#dff4fd');
  ctx.fillStyle = sky; ctx.fillRect(ox, oy, PANEL.w, PANEL.h * 0.62);
  ctx.fillStyle = '#69b455'; ctx.fillRect(ox, Y(0.62), PANEL.w, PANEL.h * 0.38);
  ctx.fillStyle = '#57a047';
  for (let i = 0; i < 40; i++) {
    const gx = ox + ((i * 137) % PANEL.w);
    const gy = Y(0.66) + ((i * 53) % 140);
    ctx.fillRect(gx, gy, 3, 12);
  }
  // sun
  circle(X(0.92), Y(0.13), 30, '#ffd93b');
  ctx.strokeStyle = '#f4a91f'; ctx.lineWidth = 5;
  for (let a = 0; a < 8; a++) {
    const t = (a / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(X(0.92) + Math.cos(t) * 38, Y(0.13) + Math.sin(t) * 38);
    ctx.lineTo(X(0.92) + Math.cos(t) * 50, Y(0.13) + Math.sin(t) * 50);
    ctx.stroke();
  }
  // clouds: two (left) / one (right)  [diff 0]
  const cloud = (u, v, s) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(X(u), Y(v), 52 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(X(u) - 30 * s, Y(v) + 6 * s, 34 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(X(u) + 32 * s, Y(v) + 6 * s, 36 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  if (!R) cloud(0.14, 0.16, 1);
  cloud(0.62, 0.11, 0.8);
  // bird on the wire: present (left) / gone (right)  [diff 1]
  ctx.strokeStyle = '#5a6b76'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ox, Y(0.30));
  ctx.quadraticCurveTo(X(0.5), Y(0.36), ox + PANEL.w, Y(0.28));
  ctx.stroke();
  if (!R) {
    ctx.fillStyle = '#3b6ea5';
    ctx.beginPath(); ctx.ellipse(X(0.44), Y(0.27), 30, 20, -0.25, 0, Math.PI * 2); ctx.fill();
    circle(X(0.44) + 26, Y(0.27) - 14, 14, '#3b6ea5');
    ctx.fillStyle = '#f4a91f';
    ctx.beginPath();
    ctx.moveTo(X(0.44) + 38, Y(0.27) - 14); ctx.lineTo(X(0.44) + 54, Y(0.27) - 9);
    ctx.lineTo(X(0.44) + 38, Y(0.27) - 5); ctx.closePath(); ctx.fill();
    circle(X(0.44) + 30, Y(0.27) - 17, 3.5, '#1d2733');
    ctx.fillStyle = '#2c557f';
    ctx.beginPath(); ctx.ellipse(X(0.44) - 4, Y(0.27), 20, 11, -0.35, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#333333'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(X(0.44) - 4, Y(0.27) + 18); ctx.lineTo(X(0.44) - 4, Y(0.27) + 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(0.44) + 8, Y(0.27) + 17); ctx.lineTo(X(0.44) + 8, Y(0.27) + 29); ctx.stroke();
  }
  // apple tree: five apples (left) / four (right)  [diff 2]
  ctx.fillStyle = '#7a4a26';
  ctx.beginPath();
  ctx.moveTo(X(0.78) - 16, Y(0.66)); ctx.lineTo(X(0.78) - 7, Y(0.38));
  ctx.lineTo(X(0.78) + 7, Y(0.38)); ctx.lineTo(X(0.78) + 16, Y(0.66));
  ctx.closePath(); ctx.fill();
  circle(X(0.78), Y(0.30), 78, '#3e7d3a');
  circle(X(0.70), Y(0.38), 52, '#4c8f46');
  circle(X(0.87), Y(0.38), 50, '#4c8f46');
  const apples = [[0.71, 0.26], [0.80, 0.20], [0.87, 0.34], [0.73, 0.42], [0.83, 0.44]];
  apples.forEach(([u, v], i) => {
    if (R && i === 1) return; // the top apple vanished
    circle(X(u), Y(v), 12, '#d93b3b');
    circle(X(u) - 4, Y(v) - 4, 3.5, '#ffb3b3');
  });
  // fence, one plank broken on the right  [diff 6]
  ctx.fillStyle = '#c9a06a';
  ctx.fillRect(ox, Y(0.55), PANEL.w, 10);
  ctx.fillRect(ox, Y(0.63), PANEL.w, 10);
  for (let i = 0; i < 10; i++) {
    const px = X(0.03 + i * 0.105);
    const broken = R && i === 6;
    ctx.fillStyle = '#dbb57e';
    if (broken) {
      ctx.save();
      ctx.translate(px + 14, Y(0.66));
      ctx.rotate(0.5);
      ctx.fillRect(-14, -46, 28, 46);
      ctx.restore();
      ctx.fillRect(px, Y(0.46), 28, 26);
    } else {
      ctx.beginPath();
      ctx.moveTo(px, Y(0.66)); ctx.lineTo(px, Y(0.48));
      ctx.lineTo(px + 14, Y(0.44)); ctx.lineTo(px + 28, Y(0.48));
      ctx.lineTo(px + 28, Y(0.66)); ctx.closePath(); ctx.fill();
    }
  }
  // path
  ctx.fillStyle = '#e6d3a8';
  ctx.beginPath();
  ctx.moveTo(X(0.40), Y(1.0)); ctx.lineTo(X(0.46), Y(0.66));
  ctx.lineTo(X(0.56), Y(0.66)); ctx.lineTo(X(0.66), Y(1.0));
  ctx.closePath(); ctx.fill();
  // tulips: red (left) / purple (right)  [diff 3]
  const tulip = R ? '#9b59c9' : '#d93b5e';
  for (let i = 0; i < 5; i++) {
    const u = 0.10 + i * 0.07;
    const v = 0.80 + (i % 2) * 0.06;
    ctx.strokeStyle = '#3e7d3a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(X(u), Y(v) + 52); ctx.lineTo(X(u), Y(v) + 8); ctx.stroke();
    ctx.fillStyle = tulip;
    ctx.beginPath();
    ctx.moveTo(X(u) - 15, Y(v) - 22);
    ctx.quadraticCurveTo(X(u) - 16, Y(v) + 12, X(u), Y(v) + 14);
    ctx.quadraticCurveTo(X(u) + 16, Y(v) + 12, X(u) + 15, Y(v) - 22);
    ctx.lineTo(X(u) + 7, Y(v) - 12); ctx.lineTo(X(u), Y(v) - 24);
    ctx.lineTo(X(u) - 7, Y(v) - 12);
    ctx.closePath(); ctx.fill();
  }
  // daisies on the right bed (same both sides)
  for (let i = 0; i < 4; i++) {
    const u = 0.66 + i * 0.08;
    const v = 0.90 + (i % 2) * 0.04;
    ctx.strokeStyle = '#3e7d3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(X(u), Y(v) + 34); ctx.lineTo(X(u), Y(v)); ctx.stroke();
    for (let a = 0; a < 6; a++) {
      const t = (a / 6) * Math.PI * 2;
      circle(X(u) + Math.cos(t) * 11, Y(v) - 6 + Math.sin(t) * 11, 7, '#ffffff');
    }
    circle(X(u), Y(v) - 6, 7, '#ffd93b');
  }
  // butterfly: over the path (left) / over the tulips (right)  [diff 4]
  const bx = R ? X(0.30) : X(0.52);
  const by = R ? Y(0.58) : Y(0.70);
  ctx.fillStyle = '#e86aa0';
  ctx.beginPath(); ctx.ellipse(bx - 20, by - 10, 22, 13, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(bx + 20, by - 10, 22, 13, 0.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2a0c4';
  ctx.beginPath(); ctx.ellipse(bx - 16, by + 12, 16, 10, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(bx + 16, by + 12, 16, 10, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a2c4a';
  ctx.beginPath(); ctx.ellipse(bx, by, 6, 20, 0, 0, Math.PI * 2); ctx.fill();
  circle(bx, by - 22, 7, '#4a2c4a');
  // watering can: upright (left) / tipped (right)  [diff 5]
  ctx.save();
  ctx.translate(X(0.82), Y(0.82));
  if (R) ctx.rotate(-0.55);
  ctx.fillStyle = '#2e8f86';
  rr(-34, -30, 68, 56, 8); ctx.fill();
  ctx.strokeStyle = '#2e8f86'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(30, -14); ctx.lineTo(72, -40); ctx.stroke();
  circle(76, -42, 13, '#22706a');
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(-6, -34, 26, Math.PI, 0); ctx.stroke();
  ctx.restore();
  if (R) {
    ctx.fillStyle = 'rgba(80,170,230,.75)';
    for (let i = 0; i < 7; i++) circle(X(0.82) + 58 + i * 9, Y(0.82) + 34 + (i % 3) * 7, 4, 'rgba(80,170,230,.75)');
  }
  // mushrooms
  for (const u of [0.05, 0.95]) {
    ctx.fillStyle = '#f3e5cf'; ctx.fillRect(X(u) - 7, Y(0.94), 14, 22);
    ctx.fillStyle = '#c65b4e';
    ctx.beginPath(); ctx.ellipse(X(u), Y(0.94), 24, 15, 0, Math.PI, 0); ctx.fill();
    circle(X(u) - 9, Y(0.94) - 8, 4, '#ffffff');
    circle(X(u) + 8, Y(0.94) - 11, 3.5, '#ffffff');
  }
}

// ---------- scene 3: harbor ----------
function paintHarbor(ox, oy, side) {
  const R = side === 'R';
  const X = (u) => ox + u * PANEL.w;
  const Y = (v) => oy + v * PANEL.h;
  // dusk sky and sea
  const sky = ctx.createLinearGradient(ox, oy, ox, Y(0.58));
  sky.addColorStop(0, '#2c3e63'); sky.addColorStop(0.7, '#7a5a8c');
  sky.addColorStop(1, '#e8906a');
  ctx.fillStyle = sky; ctx.fillRect(ox, oy, PANEL.w, PANEL.h * 0.58);
  const sea = ctx.createLinearGradient(ox, Y(0.58), ox, oy + PANEL.h);
  sea.addColorStop(0, '#e8906a'); sea.addColorStop(0.25, '#3a6ea5');
  sea.addColorStop(1, '#24486e');
  ctx.fillStyle = sea; ctx.fillRect(ox, Y(0.58), PANEL.w, PANEL.h * 0.42);
  // stars
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 26; i++) {
    const sx = ox + ((i * 173) % PANEL.w);
    const sy = oy + ((i * 67) % 170);
    ctx.globalAlpha = 0.35 + ((i * 29) % 60) / 100;
    circle(sx, sy, 2, '#ffffff');
  }
  ctx.globalAlpha = 1;
  // moon: full (left) / crescent (right)  [diff 0]
  circle(X(0.82), Y(0.15), 34, '#f6ead0');
  if (R) circle(X(0.82) + 18, Y(0.15) - 10, 30, '#35497a');
  else { circle(X(0.82) - 12, Y(0.15) - 8, 7, '#e3d3ae'); circle(X(0.82) + 10, Y(0.15) + 12, 5, '#e3d3ae'); }
  // distant hills
  ctx.fillStyle = '#3d4a6b';
  ctx.beginPath();
  ctx.moveTo(ox, Y(0.58));
  ctx.quadraticCurveTo(X(0.25), Y(0.42), X(0.52), Y(0.58));
  ctx.quadraticCurveTo(X(0.78), Y(0.46), ox + PANEL.w, Y(0.58));
  ctx.closePath(); ctx.fill();
  // lighthouse: lit beam (left) / dark (right)  [diff 1]
  ctx.fillStyle = '#5a4a3a';
  ctx.beginPath();
  ctx.moveTo(X(0.16) - 52, Y(0.62)); ctx.lineTo(X(0.16) - 30, Y(0.52));
  ctx.lineTo(X(0.16) + 34, Y(0.52)); ctx.lineTo(X(0.16) + 54, Y(0.62));
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#f3ead8' : '#c65b4e';
    const wTop = 26 - i * 2, wBot = 30 - i * 2;
    const yTop = Y(0.52) - (i + 1) * 34, yBot = Y(0.52) - i * 34;
    ctx.beginPath();
    ctx.moveTo(X(0.16) - wBot, yBot); ctx.lineTo(X(0.16) - wTop, yTop);
    ctx.lineTo(X(0.16) + wTop, yTop); ctx.lineTo(X(0.16) + wBot, yBot);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#333333';
  ctx.fillRect(X(0.16) - 20, Y(0.52) - 158, 40, 24);
  ctx.beginPath();
  ctx.moveTo(X(0.16) - 26, Y(0.52) - 158); ctx.lineTo(X(0.16), Y(0.52) - 186);
  ctx.lineTo(X(0.16) + 26, Y(0.52) - 158); ctx.closePath(); ctx.fill();
  if (!R) {
    const beam = ctx.createLinearGradient(X(0.16), 0, X(0.16) + 300, 0);
    beam.addColorStop(0, 'rgba(255,233,168,.75)');
    beam.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(X(0.16) + 14, Y(0.52) - 146);
    ctx.lineTo(X(0.16) + 310, Y(0.52) - 196);
    ctx.lineTo(X(0.16) + 310, Y(0.52) - 92);
    ctx.closePath(); ctx.fill();
    circle(X(0.16), Y(0.52) - 146, 10, '#ffe9a8');
  } else {
    circle(X(0.16), Y(0.52) - 146, 9, '#6e7a84');
  }
  // sailboat: white sail (left) / red sail (right)  [diff 2]
  ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(X(0.42), Y(0.66)); ctx.lineTo(X(0.42), Y(0.34)); ctx.stroke();
  ctx.fillStyle = R ? '#d93b3b' : '#fdf6e3';
  ctx.beginPath();
  ctx.moveTo(X(0.42) + 6, Y(0.36)); ctx.lineTo(X(0.42) + 6, Y(0.63));
  ctx.lineTo(X(0.42) + 74, Y(0.63)); ctx.closePath(); ctx.fill();
  ctx.fillStyle = R ? '#f2a0a0' : '#f3dfc2';
  ctx.beginPath();
  ctx.moveTo(X(0.42) - 6, Y(0.42)); ctx.lineTo(X(0.42) - 6, Y(0.63));
  ctx.lineTo(X(0.42) - 52, Y(0.63)); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.moveTo(X(0.42) - 66, Y(0.66)); ctx.lineTo(X(0.42) + 82, Y(0.66));
  ctx.lineTo(X(0.42) + 56, Y(0.73)); ctx.lineTo(X(0.42) - 42, Y(0.73));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c65b4e'; ctx.fillRect(X(0.42) - 66, Y(0.66), 148, 8);
  // gulls: three (left) / two (right)  [diff 3]
  const gull = (u, v, s) => {
    ctx.strokeStyle = '#fdf6e3'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(X(u) - 22 * s, Y(v));
    ctx.quadraticCurveTo(X(u) - 8 * s, Y(v) - 13 * s, X(u), Y(v));
    ctx.quadraticCurveTo(X(u) + 8 * s, Y(v) - 13 * s, X(u) + 22 * s, Y(v));
    ctx.stroke();
  };
  gull(0.56, 0.20, 0.9);
  if (!R) gull(0.70, 0.42, 1.15);
  gull(0.64, 0.30, 0.7);
  // small fishing boat (same both sides)
  ctx.fillStyle = '#2e7f86';
  ctx.beginPath();
  ctx.moveTo(X(0.78) - 52, Y(0.66)); ctx.lineTo(X(0.78) + 58, Y(0.66));
  ctx.lineTo(X(0.78) + 38, Y(0.72)); ctx.lineTo(X(0.78) - 34, Y(0.72));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f3ead8'; ctx.fillRect(X(0.78) - 16, Y(0.66) - 30, 34, 30);
  ctx.fillStyle = '#333333'; ctx.fillRect(X(0.78) - 8, Y(0.66) - 22, 12, 12);
  // waves
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const wx = ox + 30 + ((i * 149) % 500);
    const wy = Y(0.68) + ((i * 41) % 130);
    ctx.beginPath();
    ctx.moveTo(wx - 20, wy);
    ctx.quadraticCurveTo(wx - 7, wy - 7, wx, wy);
    ctx.quadraticCurveTo(wx + 7, wy + 7, wx + 20, wy);
    ctx.stroke();
  }
  // buoy: white stripe (left) / no stripe (right)  [diff 4]
  ctx.fillStyle = '#d93b3b';
  ctx.beginPath();
  ctx.moveTo(X(0.26) - 26, Y(0.84)); ctx.lineTo(X(0.26), Y(0.70));
  ctx.lineTo(X(0.26) + 26, Y(0.84)); ctx.closePath(); ctx.fill();
  if (!R) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(X(0.26) - 15, Y(0.785)); ctx.lineTo(X(0.26) + 15, Y(0.785));
    ctx.lineTo(X(0.26) + 20, Y(0.815)); ctx.lineTo(X(0.26) - 20, Y(0.815));
    ctx.closePath(); ctx.fill();
  }
  circle(X(0.26), Y(0.70), 7, '#ffd93b');
  ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(X(0.26), Y(0.86), 44, 9, 0, 0, Math.PI * 2); ctx.stroke();
  // dock with crates: three (left) / two (right)  [diff 5]
  ctx.fillStyle = '#6b4a2e'; ctx.fillRect(X(0.44), Y(0.88), PANEL.w * 0.56, 14);
  for (let i = 0; i < 5; i++) ctx.fillRect(X(0.47 + i * 0.12), Y(0.88), 10, 44);
  const crate = (u, v) => {
    ctx.fillStyle = '#b07a4a'; ctx.fillRect(X(u) - 27, Y(v) - 27, 54, 54);
    ctx.strokeStyle = '#7a4a26'; ctx.lineWidth = 4;
    ctx.strokeRect(X(u) - 27, Y(v) - 27, 54, 54);
    ctx.beginPath();
    ctx.moveTo(X(u) - 27, Y(v) - 27); ctx.lineTo(X(u) + 27, Y(v) + 27);
    ctx.moveTo(X(u) + 27, Y(v) - 27); ctx.lineTo(X(u) - 27, Y(v) + 27);
    ctx.stroke();
  };
  crate(0.52, 0.82);
  if (!R) crate(0.58, 0.82);
  crate(0.55, 0.705);
  // flag on the dock: points right (left) / points left (right)  [diff 6]
  ctx.strokeStyle = '#f3ead8'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(X(0.88), Y(0.88)); ctx.lineTo(X(0.88), Y(0.62)); ctx.stroke();
  ctx.fillStyle = '#e9a13b';
  ctx.beginPath();
  if (R) {
    ctx.moveTo(X(0.88), Y(0.62)); ctx.lineTo(X(0.88) - 52, Y(0.66));
    ctx.lineTo(X(0.88), Y(0.71));
  } else {
    ctx.moveTo(X(0.88), Y(0.62)); ctx.lineTo(X(0.88) + 52, Y(0.66));
    ctx.lineTo(X(0.88), Y(0.71));
  }
  ctx.closePath(); ctx.fill();
  circle(X(0.88), Y(0.615), 6, '#ffd93b');
}

// ---------- frame, HUD and screens ----------
function fmtTime(s) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}

function drawPanel(ox, side) {
  const level = LEVELS[state.level];
  ctx.save();
  rr(ox, PANEL.y, PANEL.w, PANEL.h, 14);
  ctx.clip();
  level.paint(ox, PANEL.y, side);
  ctx.restore();
  rr(ox, PANEL.y, PANEL.w, PANEL.h, 14);
  ctx.strokeStyle = '#0f1826'; ctx.lineWidth = 5; ctx.stroke();
  // rings on found differences, mirrored on both pictures
  for (const i of state.found) {
    const d = level.diffs[i];
    const cx = ox + d.x * PANEL.w;
    const cy = PANEL.y + d.y * PANEL.h;
    ctx.strokeStyle = '#ffcf3f'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(cx, cy, d.r * 0.82, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, d.r * 0.82 + 6, 0, Math.PI * 2); ctx.stroke();
  }
  // pulsing hint ring
  if (state.hintAt >= 0 && performance.now() < state.hintUntil) {
    const d = level.diffs[state.hintAt];
    const cx = ox + d.x * PANEL.w;
    const cy = PANEL.y + d.y * PANEL.h;
    const pulse = 1 + Math.sin(performance.now() / 110) * 0.14;
    ctx.strokeStyle = '#4dd0e1'; ctx.lineWidth = 6;
    ctx.setLineDash([12, 9]);
    ctx.beginPath(); ctx.arc(cx, cy, d.r * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  // keyboard crosshair
  if (state.screen === 'hunt' && state.cursor.side === side) {
    const cx = ox + state.cursor.x * PANEL.w;
    const cy = PANEL.y + state.cursor.y * PANEL.h;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 17, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy); ctx.lineTo(cx - 9, cy);
    ctx.moveTo(cx + 9, cy); ctx.lineTo(cx + 26, cy);
    ctx.moveTo(cx, cy - 26); ctx.lineTo(cx, cy - 9);
    ctx.moveTo(cx, cy + 9); ctx.lineTo(cx, cy + 26);
    ctx.stroke();
    circle(cx, cy, 3, '#ffffff');
  }
}

function draw() {
  const now = performance.now();
  if (state.screen === 'hunt') state.elapsed = (now - state.startedAt) / 1000;
  // backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#2b3d55'); bg.addColorStop(1, '#1d2733');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const shake = now < state.shakeUntil ? Math.sin(now / 18) * 5 : 0;
  ctx.save();
  ctx.translate(shake, 0);
  // header
  text('TWIN PICTURES', W / 2, 44, 44, '#fdf6e3');
  text(LEVELS[state.level].name, W / 2, 86, 24, '#bcd3e8', 'center', 'normal');
  // HUD pills: remaining counter is the star of the show
  const pill = (x, label, value, accent) => {
    rr(x, 104, 210, 36, 18);
    ctx.fillStyle = accent ? '#c0392b' : '#16222f'; ctx.fill();
    text(`${label}  ${value}`, x + 105, 123, 21, '#ffffff');
  };
  pill(40, 'REMAINING', `${remaining()} of 7`, true);
  pill(270, 'FOUND', `${state.found.size}`, false);
  pill(790, 'MISTAKES', `${state.mistakes}`, false);
  pill(1030, 'TIME', fmtTime(state.elapsed), false);
  text(`Hints: ${'●'.repeat(state.hints)}${'○'.repeat(3 - state.hints)}  (H)`,
       W / 2, 123, 20, '#bcd3e8', 'center', 'normal');
  drawPanel(PANEL.lx, 'L');
  drawPanel(PANEL.rx, 'R');
  text('ORIGINAL', PANEL.lx + PANEL.w / 2, PANEL.y + PANEL.h + 26, 19, '#8fa9c4');
  text('ALTERED', PANEL.rx + PANEL.w / 2, PANEL.y + PANEL.h + 26, 19, '#8fa9c4');
  // footer message / controls
  if (now < state.messageUntil && state.message) {
    text(state.message, W / 2, 686, 24, '#ffcf3f');
  } else {
    text('Click a difference in either picture · Arrows + Enter · H hint · R restart scene · 1-3 scene',
         W / 2, 686, 19, '#8fa9c4', 'center', 'normal');
  }
  ctx.restore();

  if (state.screen === 'title') {
    ctx.fillStyle = 'rgba(13,22,34,.78)'; ctx.fillRect(0, 0, W, H);
    text('TWIN PICTURES', W / 2, 190, 84, '#fdf6e3');
    text('a spot-the-difference game', W / 2, 252, 30, '#ffcf3f', 'center', 'italic');
    text('Two pictures look the same. They are not — seven things changed.',
         W / 2, 330, 26, '#e8f1fa', 'center', 'normal');
    text('Click each difference in either picture to ring it on both.',
         W / 2, 372, 26, '#e8f1fa', 'center', 'normal');
    text('Three scenes: a cozy kitchen, a garden gate, a harbor at dusk.',
         W / 2, 414, 26, '#e8f1fa', 'center', 'normal');
    rr(W / 2 - 190, 470, 380, 72, 36);
    ctx.fillStyle = '#c0392b'; ctx.fill();
    text('▶  START THE HUNT', W / 2, 507, 30, '#ffffff');
    text('Mouse or arrow keys + Enter · H for a hint', W / 2, 585, 21, '#8fa9c4', 'center', 'normal');
  }
  if (state.screen === 'clear' || state.screen === 'done') {
    ctx.fillStyle = 'rgba(13,22,34,.72)'; ctx.fillRect(0, 0, W, H);
    if (state.screen === 'clear') {
      text('SCENE CLEAR!', W / 2, 250, 64, '#ffcf3f');
      text(`All 7 differences found in ${fmtTime(state.elapsed)} with ${state.mistakes} mistake${state.mistakes === 1 ? '' : 's'}.`,
           W / 2, 330, 27, '#e8f1fa', 'center', 'normal');
      rr(W / 2 - 200, 400, 400, 70, 35);
      ctx.fillStyle = '#c0392b'; ctx.fill();
      text(`▶  NEXT: ${LEVELS[state.level + 1].name.split('·')[1].trim().toUpperCase()}`,
           W / 2, 436, 26, '#ffffff');
    } else {
      text('MASTER SPOTTER!', W / 2, 230, 68, '#ffcf3f');
      text('Every difference in all three scenes — found.',
           W / 2, 305, 28, '#e8f1fa', 'center', 'normal');
      text(`Total time ${fmtTime(state.totalTime)} · ${state.totalMistakes} mistakes`,
           W / 2, 355, 28, '#e8f1fa', 'center', 'normal');
      const stars = state.totalMistakes <= 3 ? '★★★' : state.totalMistakes <= 9 ? '★★☆' : '★☆☆';
      text(stars, W / 2, 420, 54, '#ffcf3f');
      rr(W / 2 - 180, 475, 360, 70, 35);
      ctx.fillStyle = '#c0392b'; ctx.fill();
      text('↻  PLAY AGAIN', W / 2, 511, 28, '#ffffff');
    }
  }
  requestAnimationFrame(draw);
}

// ---------- input ----------
function panelPoint(ev) {
  const rect = cv.getBoundingClientRect();
  const x = ((ev.clientX - rect.left) / rect.width) * W;
  const y = ((ev.clientY - rect.top) / rect.height) * H;
  for (const [ox, side] of [[PANEL.lx, 'L'], [PANEL.rx, 'R']]) {
    if (x >= ox && x <= ox + PANEL.w && y >= PANEL.y && y <= PANEL.y + PANEL.h) {
      return { nx: (x - ox) / PANEL.w, ny: (y - PANEL.y) / PANEL.h, side };
    }
  }
  return null;
}

cv.addEventListener('pointermove', (ev) => {
  const p = panelPoint(ev);
  if (p) state.cursor = { x: p.nx, y: p.ny, side: p.side };
});

cv.addEventListener('pointerdown', (ev) => {
  if (state.screen === 'title') { startLevel(0); return; }
  if (state.screen === 'clear') { startLevel(state.level + 1); return; }
  if (state.screen === 'done') {
    state.totalTime = 0; state.totalMistakes = 0; startLevel(0); return;
  }
  const p = panelPoint(ev);
  if (p) {
    state.cursor = { x: p.nx, y: p.ny, side: p.side };
    guess(p.nx, p.ny);
  }
});

window.addEventListener('keydown', (ev) => {
  const step = ev.shiftKey ? 0.02 : 0.055;
  if (state.screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) {
    startLevel(0); ev.preventDefault(); return;
  }
  if (state.screen === 'clear' && (ev.key === 'Enter' || ev.key === ' ')) {
    startLevel(state.level + 1); ev.preventDefault(); return;
  }
  if (state.screen === 'done' && (ev.key === 'Enter' || ev.key === ' ')) {
    state.totalTime = 0; state.totalMistakes = 0; startLevel(0);
    ev.preventDefault(); return;
  }
  switch (ev.key) {
    case 'ArrowLeft': state.cursor.x = Math.max(0, state.cursor.x - step); break;
    case 'ArrowRight': state.cursor.x = Math.min(1, state.cursor.x + step); break;
    case 'ArrowUp': state.cursor.y = Math.max(0, state.cursor.y - step); break;
    case 'ArrowDown': state.cursor.y = Math.min(1, state.cursor.y + step); break;
    case 'Tab':
      state.cursor.side = state.cursor.side === 'L' ? 'R' : 'L';
      break;
    case 'Enter': case ' ':
      guess(state.cursor.x, state.cursor.y);
      break;
    case 'h': case 'H': useHint(); break;
    case 'r': case 'R': startLevel(state.level); break;
    case '1': case '2': case '3': startLevel(Number(ev.key) - 1); break;
    default: return;
  }
  ev.preventDefault();
});

// Screenshot presets (?shot=...): deterministic mid-hunt states so the
// entry screenshots are real renders of this code — cover shows two
// near-identical pictures, rings on found differences, several still
// unfound, and the remaining counter.
const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'hunt') {
  startLevel(0);
  state.found = new Set([0, 3, 6]);
  state.mistakes = 1;
  state.elapsed = 74;
  state.startedAt = performance.now() - 74000;
  state.cursor = { x: 0.62, y: 0.55, side: 'R' };
  state.message = 'Found: the cat changed colour. 4 to go.';
  state.messageUntil = performance.now() + 60000;
} else if (shot === 'garden') {
  startLevel(1);
  state.found = new Set([1, 3]);
  state.elapsed = 52;
  state.startedAt = performance.now() - 52000;
  state.cursor = { x: 0.78, y: 0.30, side: 'L' };
  state.message = 'Found: the tulips changed colour. 5 to go.';
  state.messageUntil = performance.now() + 60000;
} else if (shot === 'harbor') {
  startLevel(2);
  state.found = new Set([1, 2, 4]);
  state.mistakes = 2;
  state.elapsed = 96;
  state.startedAt = performance.now() - 96000;
  state.cursor = { x: 0.82, y: 0.15, side: 'R' };
  state.message = 'Found: the sail changed colour. 4 to go.';
  state.messageUntil = performance.now() + 60000;
} else if (shot === 'title') {
  state.screen = 'title';
  state.level = 0;
}
requestAnimationFrame(draw);
