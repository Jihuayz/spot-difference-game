// Double Take — an original spot-the-difference game.
// Everything is painted with canvas shapes at runtime: no images, no fonts,
// no network. Two near-identical pictures sit side by side; seven details in
// each scene have been quietly changed in the right-hand copy.

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const W = 1280;
const H = 720;

// The two picture frames. Difference coordinates are stored as fractions of
// a frame, so the same point maps onto either copy.
const FRAMES = [
  { x: 36, y: 148, w: 588, h: 472 },
  { x: 656, y: 148, w: 588, h: 472 },
];

const SCENES = [
  {
    id: 'meadow',
    name: 'Meadow Picnic',
    blurb: 'A sunny field, a kite, and one very smug cat.',
    diffs: [
      { x: 0.845, y: 0.145, r: 0.075, label: 'the sun changed colour' },
      { x: 0.215, y: 0.135, r: 0.085, label: 'a cloud lost its puff' },
      { x: 0.52, y: 0.205, r: 0.06, label: 'an extra bird joined the flock' },
      { x: 0.155, y: 0.47, r: 0.065, label: 'an apple vanished from the tree' },
      { x: 0.705, y: 0.53, r: 0.06, label: 'the cottage window went dark' },
      { x: 0.455, y: 0.345, r: 0.065, label: 'the kite swapped its stripes' },
      { x: 0.33, y: 0.845, r: 0.065, label: 'a picnic flower changed colour' },
    ],
  },
  {
    id: 'harbor',
    name: 'Harbour at Dusk',
    blurb: 'Lighthouse, fishing boats and the last light.',
    diffs: [
      { x: 0.13, y: 0.15, r: 0.07, label: 'the moon grew a crater' },
      { x: 0.8, y: 0.42, r: 0.065, label: 'a lighthouse stripe is missing' },
      { x: 0.42, y: 0.55, r: 0.075, label: 'the big sail turned teal' },
      { x: 0.62, y: 0.3, r: 0.055, label: 'a star blinked out' },
      { x: 0.24, y: 0.78, r: 0.06, label: 'the buoy lost its stripe' },
      { x: 0.56, y: 0.72, r: 0.06, label: 'a cabin window lit up' },
      { x: 0.9, y: 0.82, r: 0.06, label: 'a wave curl appeared' },
    ],
  },
  {
    id: 'snow',
    name: 'Snowy Village',
    blurb: 'Lanterns, a snowman and fresh footprints.',
    diffs: [
      { x: 0.5, y: 0.13, r: 0.065, label: 'the tree-top star changed colour' },
      { x: 0.18, y: 0.3, r: 0.07, label: 'the chimney smoke curled away' },
      { x: 0.78, y: 0.38, r: 0.06, label: 'a shop awning stripe flipped' },
      { x: 0.34, y: 0.655, r: 0.06, label: 'the snowman lost a button' },
      { x: 0.62, y: 0.58, r: 0.055, label: 'a lantern went out' },
      { x: 0.86, y: 0.74, r: 0.065, label: 'the sled turned red' },
      { x: 0.12, y: 0.82, r: 0.06, label: 'a footprint pair is missing' },
    ],
  },
];

// ---- tiny drawing helpers -------------------------------------------------
function disc(x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}
function oval(x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}
function box(x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}
function rbox(x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}
function poly(points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
function stroke(points, colour, width, cap = 'round') {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = cap;
  ctx.lineJoin = 'round';
  ctx.stroke();
}
function ring(x, y, r, colour, width) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
}
function star(x, y, r, fill, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = rot + (i * Math.PI) / 5;
    pts.push([x + Math.cos(a) * rad, y + Math.sin(a) * rad]);
  }
  poly(pts, fill);
}
function text(str, x, y, size, colour, align = 'center', weight = '700') {
  ctx.font = `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
}
// Deterministic scatter so both copies share identical decoration.
function scatter(seed, n) {
  const out = [];
  let s = seed;
  for (let i = 0; i < n; i++) {
    s = (s * 1103515245 + 12345) % 2147483648;
    const a = s / 2147483648;
    s = (s * 1103515245 + 12345) % 2147483648;
    out.push([a, s / 2147483648]);
  }
  return out;
}

// ---- scene painters -------------------------------------------------------
// Each painter receives a frame and `alt`: false for the left (original)
// copy, true for the right copy where the seven details differ.
function paintMeadow(f, alt) {
  const X = (u) => f.x + u * f.w;
  const Y = (v) => f.y + v * f.h;
  const sky = ctx.createLinearGradient(0, f.y, 0, Y(0.62));
  sky.addColorStop(0, '#7ec8f2');
  sky.addColorStop(1, '#dff3ff');
  box(f.x, f.y, f.w, f.h, '#dff3ff');
  ctx.fillStyle = sky;
  ctx.fillRect(f.x, f.y, f.w, f.h * 0.62);

  // sun (difference 1: colour)
  const sunC = alt ? '#ff8c42' : '#ffd93b';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.4;
    stroke(
      [[X(0.845) + Math.cos(a) * 42, Y(0.145) + Math.sin(a) * 42],
       [X(0.845) + Math.cos(a) * 56, Y(0.145) + Math.sin(a) * 56]],
      sunC, 6);
  }
  disc(X(0.845), Y(0.145), 36, sunC);
  disc(X(0.83), Y(0.13), 5, '#8a5a12');
  disc(X(0.862), Y(0.13), 5, '#8a5a12');
  ctx.beginPath();
  ctx.arc(X(0.845), Y(0.155), 14, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = '#8a5a12';
  ctx.lineWidth = 4;
  ctx.stroke();

  // clouds (difference 2: the left cloud loses a puff)
  const cloud = (cx, cy, s, puffs) => {
    for (const [dx, dy, r] of puffs) disc(cx + dx * s, cy + dy * s, r * s, '#ffffff');
    oval(cx, cy + 12 * s, 52 * s, 17 * s, '#ffffff');
  };
  cloud(X(0.215), Y(0.135), 1,
    alt ? [[-34, 4, 22], [30, 6, 24]]
        : [[-34, 4, 22], [0, -14, 30], [34, 4, 24]]);
  cloud(X(0.62), Y(0.1), 0.7, [[-30, 4, 20], [0, -12, 27], [30, 4, 21]]);

  // birds (difference 3: one extra)
  const bird = (bx, by, s) => {
    ctx.beginPath();
    ctx.arc(bx - 11 * s, by, 11 * s, Math.PI * 1.08, Math.PI * 1.92);
    ctx.arc(bx + 11 * s, by, 11 * s, Math.PI * 1.08, Math.PI * 1.92);
    ctx.strokeStyle = '#2c4a63';
    ctx.lineWidth = 3.4;
    ctx.stroke();
  };
  bird(X(0.47), Y(0.19), 1);
  bird(X(0.565), Y(0.225), 0.8);
  if (alt) bird(X(0.52), Y(0.205), 0.95);

  // rolling hills and meadow
  oval(X(0.18), Y(0.72), 300, 120, '#8fd07a');
  oval(X(0.85), Y(0.74), 320, 130, '#7cc46a');
  box(f.x, Y(0.68), f.w, f.h * 0.32, '#69b857');
  oval(X(0.5), Y(1.04), 420, 110, '#5cab4c');

  // kite (difference 6: stripes swap)
  const kx = X(0.455), ky = Y(0.345);
  stroke([[kx, ky + 44], [kx - 26, ky + 96], [kx + 8, ky + 140]], '#5b4632', 2.5);
  for (const [tx, ty] of [[kx - 14, ky + 72], [kx - 8, ky + 112]]) {
    poly([[tx - 9, ty], [tx + 9, ty - 6], [tx + 9, ty + 8]], '#e4572e');
  }
  poly([[kx, ky - 46], [kx + 34, ky], [kx, ky + 46]], alt ? '#2a9d8f' : '#e4572e');
  poly([[kx, ky - 46], [kx - 34, ky], [kx, ky + 46]], alt ? '#e4572e' : '#2a9d8f');
  stroke([[kx, ky - 46], [kx, ky + 46]], '#ffffff', 3);

  // apple tree (difference 4: one apple gone)
  box(X(0.145), Y(0.55), 16, 120, '#7a4a26');
  stroke([[X(0.155), Y(0.6)], [X(0.09), Y(0.5)]], '#7a4a26', 9);
  stroke([[X(0.155), Y(0.58)], [X(0.23), Y(0.48)]], '#7a4a26', 9);
  disc(X(0.155), Y(0.42), 66, '#3e8e4f');
  disc(X(0.09), Y(0.5), 44, '#47a05a');
  disc(X(0.225), Y(0.5), 46, '#35934a');
  disc(X(0.155), Y(0.35), 42, '#4cab62');
  const apples = [[0.1, 0.4], [0.21, 0.38], [0.24, 0.52], [0.08, 0.54], [0.18, 0.3]];
  for (const [ax, ay] of apples) disc(X(ax), Y(ay), 8, '#e63946');
  if (!alt) disc(X(0.155), Y(0.47), 9, '#e63946');

  // cottage (difference 5: window goes dark)
  box(X(0.63), Y(0.47), 150, 108, '#fff3d6');
  poly([[X(0.61), Y(0.47)], [X(0.755), Y(0.345)], [X(0.9), Y(0.47)]], '#c1553b');
  box(X(0.815), Y(0.36), 22, 44, '#9c6644');
  rbox(X(0.665), Y(0.485), 48, 48, 5, '#ffffff');
  box(X(0.672), Y(0.492), 34, 34, alt ? '#33424f' : '#ffd93b');
  stroke([[X(0.705), Y(0.492)], [X(0.705), Y(0.565)]], '#ffffff', 4);
  rbox(X(0.79), Y(0.52), 42, 84, 16, '#8a5a33');
  disc(X(0.852), Y(0.61), 4.5, '#ffd93b');

  // fence along the back of the field
  for (let i = 0; i < 9; i++) {
    const fx = X(0.3) + i * 34;
    if (fx > X(0.62)) break;
    box(fx, Y(0.655), 7, 34, '#e8dcc3');
    poly([[fx, Y(0.655)], [fx + 3.5, Y(0.64)], [fx + 7, Y(0.655)]], '#e8dcc3');
  }
  box(X(0.3), Y(0.675), 190, 5, '#e8dcc3');

  // picnic blanket, basket and cat
  poly([[X(0.36), Y(0.9)], [X(0.62), Y(0.9)], [X(0.68), Y(0.985)], [X(0.3), Y(0.985)]], '#e4572e');
  poly([[X(0.425), Y(0.9)], [X(0.5), Y(0.9)], [X(0.52), Y(0.985)], [X(0.42), Y(0.985)]], '#f6f1e7');
  poly([[X(0.36), Y(0.938)], [X(0.65), Y(0.938)], [X(0.68), Y(0.985)], [X(0.3), Y(0.985)]], '#f6f1e7');
  rbox(X(0.545), Y(0.865), 52, 34, 6, '#b07d48');
  ctx.beginPath();
  ctx.arc(X(0.59), Y(0.865), 24, Math.PI, 0);
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 6;
  ctx.stroke();
  // cat sitting on the blanket corner
  oval(X(0.4), Y(0.905), 26, 20, '#f2a65a');
  disc(X(0.4), Y(0.862), 17, '#f2a65a');
  poly([[X(0.378), Y(0.845)], [X(0.382), Y(0.818)], [X(0.396), Y(0.84)]], '#f2a65a');
  poly([[X(0.404), Y(0.84)], [X(0.418), Y(0.818)], [X(0.422), Y(0.845)]], '#f2a65a');
  disc(X(0.393), Y(0.86), 2.6, '#263238');
  disc(X(0.408), Y(0.86), 2.6, '#263238');
  stroke([[X(0.425), Y(0.915)], [X(0.46), Y(0.885)]], '#f2a65a', 8);

  // scattered wildflowers; the big one by the blanket is difference 7
  for (const [u, v] of scatter(41, 26)) {
    const fx = X(0.04 + u * 0.92);
    const fy = Y(0.72 + v * 0.25);
    disc(fx, fy, 3.4, ['#ffffff', '#ffd93b', '#ff8fab'][Math.floor(u * 3) % 3]);
  }
  const flower = (fx, fy, petal) => {
    stroke([[fx, fy + 8], [fx, fy + 30]], '#2f7d3c', 4);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      disc(fx + Math.cos(a) * 11, fy + Math.sin(a) * 11, 8, petal);
    }
    disc(fx, fy, 7, '#ffd93b');
  };
  flower(X(0.33), Y(0.845), alt ? '#9b5de5' : '#ff5d8f');
  flower(X(0.13), Y(0.8), '#ffffff');
  flower(X(0.9), Y(0.86), '#ff8fab');
}

function paintHarbor(f, alt) {
  const X = (u) => f.x + u * f.w;
  const Y = (v) => f.y + v * f.h;
  const sky = ctx.createLinearGradient(0, f.y, 0, Y(0.66));
  sky.addColorStop(0, '#1d3557');
  sky.addColorStop(0.7, '#457b9d');
  sky.addColorStop(1, '#f4a261');
  ctx.fillStyle = sky;
  ctx.fillRect(f.x, f.y, f.w, f.h * 0.66);
  box(f.x, Y(0.66), f.w, f.h * 0.34, '#175676');
  oval(X(0.5), Y(0.68), 380, 26, '#1d6a8a');

  // stars (difference 4: one blinks out)
  for (const [u, v] of scatter(97, 34)) {
    disc(X(0.03 + u * 0.94), Y(0.04 + v * 0.34), 2, 'rgba(255,255,255,0.85)');
  }
  if (!alt) star(X(0.62), Y(0.3), 11, '#ffe8a3');

  // moon (difference 1: a crater appears)
  disc(X(0.13), Y(0.15), 34, '#f7ead1');
  disc(X(0.115), Y(0.135), 7, '#e3d3ae');
  disc(X(0.15), Y(0.175), 5, '#e3d3ae');
  if (alt) disc(X(0.13), Y(0.15), 10, '#cbb98d');
  oval(X(0.13), Y(0.72), 46, 7, 'rgba(247,234,209,0.35)');
  oval(X(0.13), Y(0.79), 62, 6, 'rgba(247,234,209,0.22)');

  // distant headland + lighthouse (difference 2: a stripe goes missing)
  poly([[X(0.68), Y(0.66)], [X(0.78), Y(0.56)], [X(1), Y(0.6)], [X(1), Y(0.66)]], '#264653');
  const lx = X(0.8);
  poly([[lx - 26, Y(0.6)], [lx - 17, Y(0.26)], [lx + 17, Y(0.26)], [lx + 26, Y(0.6)]], '#f6f1e7');
  const stripe = (v0, v1, colour) => {
    const w0 = 26 - (0.6 - v0) * 26;
    const w1 = 26 - (0.6 - v1) * 26;
    poly([[lx - w0, Y(v0)], [lx + w0, Y(v0)], [lx + w1, Y(v1)], [lx - w1, Y(v1)]], colour);
  };
  stripe(0.52, 0.6, '#e63946');
  stripe(0.38, 0.46, alt ? '#f6f1e7' : '#e63946');
  rbox(lx - 15, Y(0.2), 30, 30, 4, '#263238');
  disc(lx, Y(0.232), 9, '#ffd93b');
  poly([[lx - 20, Y(0.2)], [lx, Y(0.155)], [lx + 20, Y(0.2)]], '#e63946');
  poly([[lx - 8, Y(0.225)], [X(0.52), Y(0.13)], [X(0.55), Y(0.24)]], 'rgba(255,217,59,0.16)');

  // big sailboat (difference 3: sail colour)
  stroke([[X(0.42), Y(0.34)], [X(0.42), Y(0.7)]], '#5b4632', 6);
  poly([[X(0.42), Y(0.36)], [X(0.42), Y(0.68)], [X(0.545), Y(0.68)]], alt ? '#2a9d8f' : '#f6f1e7');
  poly([[X(0.405), Y(0.42)], [X(0.405), Y(0.68)], [X(0.315), Y(0.68)]], '#e4572e');
  poly([[X(0.3), Y(0.7)], [X(0.56), Y(0.7)], [X(0.52), Y(0.775)], [X(0.345), Y(0.775)]], '#8a5a33');
  box(X(0.3), Y(0.7), 153, 9, '#6f4525');
  poly([[X(0.42), Y(0.34)], [X(0.465), Y(0.355)], [X(0.42), Y(0.375)]], '#e63946');

  // little motor boat (difference 6: cabin window lights up)
  poly([[X(0.52), Y(0.76)], [X(0.66), Y(0.76)], [X(0.63), Y(0.815)], [X(0.55), Y(0.815)]], '#457b9d');
  rbox(X(0.535), Y(0.685), 56, 38, 6, '#f6f1e7');
  box(X(0.545), Y(0.695), 17, 20, alt ? '#ffd93b' : '#33424f');
  box(X(0.572), Y(0.695), 17, 20, '#33424f');
  stroke([[X(0.625), Y(0.685)], [X(0.625), Y(0.63)]], '#263238', 4);
  disc(X(0.625), Y(0.625), 5, '#e63946');

  // buoy (difference 5: stripe gone)
  oval(X(0.24), Y(0.815), 34, 8, 'rgba(255,255,255,0.25)');
  poly([[X(0.24), Y(0.705)], [X(0.27), Y(0.8)], [X(0.21), Y(0.8)]], '#e63946');
  if (!alt) poly([[X(0.226), Y(0.765)], [X(0.254), Y(0.765)], [X(0.262), Y(0.79)], [X(0.218), Y(0.79)]], '#ffffff');
  disc(X(0.24), Y(0.7), 6, '#ffd93b');

  // wave strokes (difference 7: an extra curl bottom-right)
  const wave = (wx, wy, s) => {
    ctx.beginPath();
    ctx.arc(wx, wy, 16 * s, Math.PI * 1.05, Math.PI * 1.95);
    ctx.strokeStyle = 'rgba(168,218,220,0.8)';
    ctx.lineWidth = 4;
    ctx.stroke();
  };
  wave(X(0.1), Y(0.9), 1);
  wave(X(0.42), Y(0.88), 0.85);
  wave(X(0.68), Y(0.92), 1.1);
  wave(X(0.86), Y(0.7), 0.8);
  if (alt) {
    wave(X(0.9), Y(0.82), 1.25);
    ctx.beginPath();
    ctx.arc(X(0.9), Y(0.82), 9, Math.PI * 0.2, Math.PI * 1.7);
    ctx.strokeStyle = '#e0fbfc';
    ctx.lineWidth = 4.5;
    ctx.stroke();
  }
  // gulls
  for (const [gx, gy] of [[0.34, 0.16], [0.45, 0.11]]) {
    ctx.beginPath();
    ctx.arc(X(gx) - 10, Y(gy), 10, Math.PI * 1.1, Math.PI * 1.9);
    ctx.arc(X(gx) + 10, Y(gy), 10, Math.PI * 1.1, Math.PI * 1.9);
    ctx.strokeStyle = '#e0fbfc';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function paintSnow(f, alt) {
  const X = (u) => f.x + u * f.w;
  const Y = (v) => f.y + v * f.h;
  const sky = ctx.createLinearGradient(0, f.y, 0, Y(0.6));
  sky.addColorStop(0, '#274060');
  sky.addColorStop(1, '#7fa8c9');
  ctx.fillStyle = sky;
  ctx.fillRect(f.x, f.y, f.w, f.h * 0.62);
  box(f.x, Y(0.62), f.w, f.h * 0.38, '#eef6fb');
  oval(X(0.2), Y(0.66), 280, 60, '#e2eff8');
  oval(X(0.85), Y(0.68), 300, 64, '#e8f2f9');
  for (const [u, v] of scatter(7, 46)) {
    disc(X(u), Y(v * 0.92), 2.4, 'rgba(255,255,255,0.9)');
  }
  disc(X(0.9), Y(0.12), 26, '#f7ead1');

  // cottage left (difference 2: chimney smoke)
  box(X(0.07), Y(0.42), 150, 104, '#a9714b');
  poly([[X(0.05), Y(0.42)], [X(0.197), Y(0.3)], [X(0.345), Y(0.42)]], '#6d4c41');
  poly([[X(0.05), Y(0.42)], [X(0.197), Y(0.3)], [X(0.345), Y(0.42)], [X(0.32), Y(0.42)], [X(0.197), Y(0.325)], [X(0.075), Y(0.42)]], '#ffffff');
  box(X(0.155), Y(0.27), 26, 46, '#8d6e63');
  if (!alt) {
    disc(X(0.18), Y(0.24), 13, 'rgba(255,255,255,0.9)');
    disc(X(0.2), Y(0.19), 17, 'rgba(255,255,255,0.75)');
    disc(X(0.235), Y(0.135), 21, 'rgba(255,255,255,0.55)');
  } else {
    disc(X(0.145), Y(0.3), 10, 'rgba(255,255,255,0.85)');
    disc(X(0.115), Y(0.26), 13, 'rgba(255,255,255,0.6)');
  }
  box(X(0.1), Y(0.47), 36, 36, '#ffd93b');
  stroke([[X(0.13), Y(0.47)], [X(0.13), Y(0.545)]], '#6d4c41', 4);
  rbox(X(0.22), Y(0.48), 40, 76, 14, '#5d4037');
  ring(X(0.254), Y(0.53), 12, '#2e7d4f', 6);
  disc(X(0.254), Y(0.518), 3.4, '#e63946');

  // shop right (difference 3: awning stripe flips)
  box(X(0.68), Y(0.4), 168, 118, '#f3e5d8');
  poly([[X(0.66), Y(0.4)], [X(0.823), Y(0.29)], [X(0.985), Y(0.4)]], '#455a64');
  for (let i = 0; i < 6; i++) {
    const ax = X(0.685) + i * 27;
    const flipped = alt && i === 2;
    box(ax, Y(0.425), 27, 26, (i % 2 === 0) !== flipped ? '#e63946' : '#ffffff');
    oval(ax + 13.5, Y(0.48), 13.5, 8, (i % 2 === 0) !== flipped ? '#e63946' : '#ffffff');
  }
  box(X(0.71), Y(0.52), 62, 52, '#ffd93b');
  stroke([[X(0.762), Y(0.52)], [X(0.762), Y(0.63)]], '#8d6e63', 4);
  rbox(X(0.865), Y(0.5), 42, 82, 6, '#37474f');
  disc(X(0.9), Y(0.585), 4, '#ffd93b');

  // big pine in the middle (difference 1: star colour)
  box(X(0.487), Y(0.6), 16, 52, '#6d4c41');
  poly([[X(0.5), Y(0.16)], [X(0.425), Y(0.36)], [X(0.575), Y(0.36)]], '#2e7d4f');
  poly([[X(0.5), Y(0.3)], [X(0.405), Y(0.52)], [X(0.595), Y(0.52)]], '#35945c');
  poly([[X(0.5), Y(0.44)], [X(0.385), Y(0.66)], [X(0.615), Y(0.66)]], '#2e7d4f');
  for (const [u, v, c] of [[0.47, 0.34, '#e63946'], [0.53, 0.42, '#ffd93b'], [0.45, 0.52, '#4cc9f0'], [0.55, 0.58, '#e63946'], [0.49, 0.62, '#ffd93b']]) {
    disc(X(u), Y(v), 6, c);
  }
  star(X(0.5), Y(0.13), 17, alt ? '#ff5d8f' : '#ffd93b');

  // snowman (difference 4: a button goes missing)
  disc(X(0.34), Y(0.76), 46, '#ffffff');
  disc(X(0.34), Y(0.645), 33, '#ffffff');
  disc(X(0.34), Y(0.555), 24, '#ffffff');
  poly([[X(0.34), Y(0.555)], [X(0.385), Y(0.565)], [X(0.34), Y(0.575)]], '#f4842c');
  disc(X(0.328), Y(0.545), 3.2, '#263238');
  disc(X(0.352), Y(0.545), 3.2, '#263238');
  box(X(0.312), Y(0.5), 34, 9, '#263238');
  box(X(0.32), Y(0.462), 19, 40, '#263238');
  box(X(0.32), Y(0.49), 19, 9, '#e63946');
  stroke([[X(0.312), Y(0.64)], [X(0.245), Y(0.58)]], '#6d4c41', 5);
  stroke([[X(0.368), Y(0.64)], [X(0.435), Y(0.57)]], '#6d4c41', 5);
  disc(X(0.34), Y(0.62), 4.6, '#263238');
  if (!alt) disc(X(0.34), Y(0.655), 4.6, '#263238');
  disc(X(0.34), Y(0.69), 4.6, '#263238');

  // lantern post (difference 5: lamp out)
  box(X(0.617), Y(0.58), 7, 130, '#37474f');
  stroke([[X(0.62), Y(0.58)], [X(0.62), Y(0.545)]], '#37474f', 6);
  if (!alt) disc(X(0.62), Y(0.58), 30, 'rgba(255,217,59,0.3)');
  rbox(X(0.6), Y(0.545), 24, 34, 5, '#263238');
  box(X(0.606), Y(0.553), 13, 18, alt ? '#546e7a' : '#ffd93b');

  // sled (difference 6: colour)
  const sledC = alt ? '#e63946' : '#2a9d8f';
  stroke([[X(0.8), Y(0.79)], [X(0.93), Y(0.79)], [X(0.945), Y(0.765)]], '#8d6e63', 5);
  for (let i = 0; i < 4; i++) box(X(0.805) + i * 19, Y(0.715), 14, 34, sledC);
  box(X(0.8), Y(0.71), 78, 9, sledC);
  stroke([[X(0.93), Y(0.72)], [X(0.97), Y(0.68)]], '#8d6e63', 3.5);

  // footprints (difference 7: one pair missing)
  const prints = (u, v) => {
    oval(X(u), Y(v), 7, 11, '#c9dcea', 0.3);
    oval(X(u + 0.028), Y(v + 0.022), 7, 11, '#c9dcea', 0.3);
  };
  prints(0.2, 0.88);
  prints(0.27, 0.93);
  if (!alt) prints(0.12, 0.82);
}

// ---- game state -----------------------------------------------------------
const PAINTERS = { meadow: paintMeadow, harbor: paintHarbor, snow: paintSnow };
const state = {
  mode: 'title', // title | play | clear | win
  scene: 0,
  found: new Set(),
  mistakes: 0,
  hints: 0,
  elapsed: 0, // seconds in the current scene
  totalTime: 0,
  totalMistakes: 0,
  toast: '',
  toastUntil: 0,
  missFlash: null, // {frame, x, y, until}
  hintMark: null, // {diff, until}
  cursor: { x: FRAMES[0].x + FRAMES[0].w / 2, y: FRAMES[0].y + FRAMES[0].h / 2, shown: false },
  startedAt: performance.now(),
  frozen: false, // screenshot presets freeze the clock
};

function scene() { return SCENES[state.scene]; }
function remaining() { return scene().diffs.length - state.found.size; }
function fmtTime(s) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}
function say(message, seconds = 2.6) {
  state.toast = message;
  state.toastUntil = performance.now() + seconds * 1000;
}

function startScene(index) {
  state.scene = index;
  state.found = new Set();
  state.mistakes = 0;
  state.hints = 0;
  state.elapsed = 0;
  state.hintMark = null;
  state.missFlash = null;
  state.mode = 'play';
  state.startedAt = performance.now();
  say(`${scene().name} — find all ${scene().diffs.length} differences!`, 3);
}
function startGame() {
  state.totalTime = 0;
  state.totalMistakes = 0;
  startScene(0);
}

function frameAt(px, py) {
  for (let i = 0; i < FRAMES.length; i++) {
    const f = FRAMES[i];
    if (px >= f.x && px <= f.x + f.w && py >= f.y && py <= f.y + f.h) return i;
  }
  return -1;
}

// A guess in either copy counts: convert to frame fractions and test the
// still-hidden differences.
function guess(px, py) {
  if (state.mode !== 'play') return;
  const fi = frameAt(px, py);
  if (fi < 0) return;
  const f = FRAMES[fi];
  const u = (px - f.x) / f.w;
  const v = (py - f.y) / f.h;
  let best = -1;
  let bestDist = Infinity;
  scene().diffs.forEach((d, i) => {
    if (state.found.has(i)) return;
    const dist = Math.hypot((u - d.x) * f.w, (v - d.y) * f.h);
    if (dist < d.r * f.w && dist < bestDist) { best = i; bestDist = dist; }
  });
  if (best >= 0) {
    state.found.add(best);
    if (state.hintMark && state.hintMark.diff === best) state.hintMark = null;
    if (remaining() === 0) {
      state.totalTime += state.elapsed;
      state.totalMistakes += state.mistakes;
      state.mode = state.scene === SCENES.length - 1 ? 'win' : 'clear';
    } else {
      say(`Found it — ${scene().diffs[best].label}. ${remaining()} to go!`);
    }
  } else {
    state.mistakes++;
    state.missFlash = { frame: fi, x: px, y: py, until: performance.now() + 650 };
    say('No difference there — keep looking.', 1.6);
  }
}

function useHint() {
  if (state.mode !== 'play' || remaining() === 0) return;
  const hidden = scene().diffs.map((_, i) => i).filter((i) => !state.found.has(i));
  const pick = hidden[Math.floor(Math.random() * hidden.length)];
  state.hints++;
  state.elapsed += 10; // a hint costs ten seconds
  state.startedAt -= 10000;
  state.hintMark = { diff: pick, until: performance.now() + 2400 };
  say('Hint: watch the pulsing ring (+10s).', 2.2);
}

// Clickable HUD buttons, rebuilt every frame so hit-testing stays honest.
let buttons = [];
function button(x, y, w, h, label, action, accent = false) {
  buttons.push({ x, y, w, h, action });
  rbox(x, y, w, h, 12, accent ? '#f4a261' : '#2b4258');
  ctx.strokeStyle = accent ? '#ffd9ae' : '#47617c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, 21, accent ? '#3a2410' : '#eaf3fb');
}

// ---- rendering ------------------------------------------------------------
function drawFrame(fi, alt) {
  const f = FRAMES[fi];
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(f.x, f.y, f.w, f.h, 14);
  ctx.clip();
  PAINTERS[scene().id](f, alt);
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(f.x, f.y, f.w, f.h, 14);
  ctx.strokeStyle = '#0e1824';
  ctx.lineWidth = 5;
  ctx.stroke();
  text(alt ? 'CHANGED COPY' : 'ORIGINAL', f.x + 14, f.y + 22, 16, 'rgba(255,255,255,0.92)', 'left');
}

function drawMarks(now) {
  for (const i of state.found) {
    const d = scene().diffs[i];
    for (const f of FRAMES) {
      const x = f.x + d.x * f.w;
      const y = f.y + d.y * f.h;
      ring(x, y, d.r * f.w * 0.82, '#ffffff', 7);
      ring(x, y, d.r * f.w * 0.82, '#2ecc71', 4);
      disc(x + d.r * f.w * 0.58, y - d.r * f.w * 0.58, 11, '#2ecc71');
      text('✓', x + d.r * f.w * 0.58, y - d.r * f.w * 0.58 + 1, 15, '#ffffff');
    }
  }
  if (state.hintMark && now < state.hintMark.until) {
    const d = scene().diffs[state.hintMark.diff];
    const pulse = 1 + 0.16 * Math.sin(now / 130);
    for (const f of FRAMES) {
      ring(f.x + d.x * f.w, f.y + d.y * f.h, d.r * f.w * pulse, '#ffd93b', 5);
    }
  }
  if (state.missFlash && now < state.missFlash.until) {
    const { x, y } = state.missFlash;
    stroke([[x - 13, y - 13], [x + 13, y + 13]], '#e63946', 6);
    stroke([[x + 13, y - 13], [x - 13, y + 13]], '#e63946', 6);
  }
  if (state.cursor.shown && state.mode === 'play') {
    const { x, y } = state.cursor;
    ring(x, y, 17, '#ffffff', 5);
    ring(x, y, 17, '#14202e', 2.5);
    disc(x, y, 3.5, '#e63946');
    stroke([[x - 26, y], [x - 20, y]], '#ffffff', 4);
    stroke([[x + 20, y], [x + 26, y]], '#ffffff', 4);
    stroke([[x, y - 26], [x, y - 20]], '#ffffff', 4);
    stroke([[x, y + 20], [x, y + 26]], '#ffffff', 4);
  }
}

function drawHud(now) {
  text('DOUBLE TAKE', 36, 44, 34, '#f6f1e7', 'left', '800');
  text(`${scene().name}  ·  scene ${state.scene + 1} of ${SCENES.length}`,
    36, 82, 20, '#a9c4da', 'left', '600');

  // Big remaining counter in the middle — the number that matters.
  rbox(500, 18, 280, 96, 16, '#f4a261');
  text(String(remaining()), 640, 56, 52, '#3a2410', 'center', '800');
  text(remaining() === 1 ? 'difference left' : 'differences left', 640, 96, 19, '#5b3a1a', 'center', '700');

  text(`Found ${state.found.size}/${scene().diffs.length}`, 1244, 36, 22, '#eaf3fb', 'right');
  text(`Mistakes ${state.mistakes}   ·   Hints ${state.hints}`, 1244, 66, 20, '#a9c4da', 'right', '600');
  text(`Time ${fmtTime(state.elapsed)}`, 1244, 94, 20, '#a9c4da', 'right', '600');

  // progress pips
  scene().diffs.forEach((_, i) => {
    disc(48 + i * 27, 132, 9, state.found.has(i) ? '#2ecc71' : '#47617c');
  });

  if (now < state.toastUntil && state.toast) {
    text(state.toast, 640, 132, 21, '#ffe8a3', 'center', '700');
  }

  button(36, 640, 150, 52, '💡 Hint (H)', useHint);
  button(202, 640, 170, 52, '↺ Restart (R)', () => startScene(state.scene));
  SCENES.forEach((s, i) => {
    button(846 + i * 134, 640, 124, 52, `${i + 1} ${s.name.split(' ')[0]}`,
      () => startScene(i), i === state.scene);
  });
  text('Click a difference in either picture',
    606, 666, 18, '#7e9ab3', 'center', '600');
}

function drawPlay(now) {
  drawFrame(0, false);
  drawFrame(1, true);
  drawMarks(now);
  drawHud(now);
}

function overlayPanel(w, h) {
  ctx.fillStyle = 'rgba(10,18,28,0.72)';
  ctx.fillRect(0, 0, W, H);
  rbox((W - w) / 2, (H - h) / 2, w, h, 24, '#1e3247');
  ctx.strokeStyle = '#47617c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect((W - w) / 2, (H - h) / 2, w, h, 24);
  ctx.stroke();
}

function drawTitle(now) {
  // Show the first scene behind the panel so the idea reads instantly.
  drawFrame(0, false);
  drawFrame(1, true);
  overlayPanel(760, 470);
  text('DOUBLE TAKE', 640, 215, 72, '#f6f1e7', 'center', '800');
  text('spot the difference', 640, 268, 30, '#f4a261', 'center', '700');
  text('Two pictures, seven sneaky changes in each scene.', 640, 330, 23, '#d7e6f2', 'center', '600');
  text('Click a difference in either copy — or steer the crosshair', 640, 366, 21, '#a9c4da', 'center', '600');
  text('with the arrow keys and press Enter. Hints cost 10 seconds.', 640, 396, 21, '#a9c4da', 'center', '600');
  text('Meadow Picnic  ·  Harbour at Dusk  ·  Snowy Village', 640, 442, 20, '#7e9ab3', 'center', '700');
  button(490, 478, 300, 64, '▶  Start hunting', startGame, true);
  text('or press Enter', 640, 566, 18, '#7e9ab3', 'center', '600');
  void now;
}

function drawClear() {
  drawPlay(performance.now());
  overlayPanel(640, 360);
  text('Scene clear! 🎉', 640, 262, 52, '#f6f1e7', 'center', '800');
  text(`${scene().name} — all ${scene().diffs.length} differences found`, 640, 322, 24, '#d7e6f2', 'center', '600');
  text(`Time ${fmtTime(state.elapsed)}  ·  Mistakes ${state.mistakes}  ·  Hints ${state.hints}`,
    640, 362, 22, '#a9c4da', 'center', '600');
  button(470, 402, 340, 62, `Next: ${SCENES[state.scene + 1].name} ▶`,
    () => startScene(state.scene + 1), true);
  text('or press Enter', 640, 496, 18, '#7e9ab3', 'center', '600');
}

function drawWin() {
  drawPlay(performance.now());
  overlayPanel(680, 400);
  text('Eagle eyes! 🏆', 640, 240, 56, '#ffd93b', 'center', '800');
  text('You cleared all three scenes.', 640, 304, 26, '#d7e6f2', 'center', '600');
  text(`Total time ${fmtTime(state.totalTime)}  ·  Mistakes ${state.totalMistakes}`,
    640, 350, 24, '#a9c4da', 'center', '600');
  text(state.totalMistakes === 0 ? 'A flawless hunt — not one wrong click!'
    : 'Play again and try to beat your time.', 640, 392, 21, '#7e9ab3', 'center', '600');
  button(480, 430, 320, 62, '↺  Play again', startGame, true);
  text('or press Enter', 640, 524, 18, '#7e9ab3', 'center', '600');
}

function render(now) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1b2c3f');
  bg.addColorStop(1, '#14202e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  buttons = [];
  if (state.mode === 'title') drawTitle(now);
  else if (state.mode === 'clear') drawClear();
  else if (state.mode === 'win') drawWin();
  else drawPlay(now);
}

// ---- input ----------------------------------------------------------------
function toCanvas(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}
canvas.addEventListener('pointerdown', (event) => {
  canvas.focus();
  const p = toCanvas(event);
  for (const b of buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      b.action();
      return;
    }
  }
  guess(p.x, p.y);
});
canvas.addEventListener('pointermove', (event) => {
  const p = toCanvas(event);
  state.cursor.x = p.x;
  state.cursor.y = p.y;
});

window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === 'Enter' || key === ' ') {
    if (state.mode === 'title' || state.mode === 'win') { startGame(); return; }
    if (state.mode === 'clear') { startScene(state.scene + 1); return; }
    state.cursor.shown = true;
    guess(state.cursor.x, state.cursor.y);
    event.preventDefault();
    return;
  }
  if (state.mode !== 'play') return;
  const step = event.shiftKey ? 42 : 16;
  const move = {
    ArrowLeft: [-step, 0], ArrowRight: [step, 0],
    ArrowUp: [0, -step], ArrowDown: [0, step],
  }[key];
  if (move) {
    state.cursor.shown = true;
    state.cursor.x = Math.min(W - 8, Math.max(8, state.cursor.x + move[0]));
    state.cursor.y = Math.min(H - 8, Math.max(8, state.cursor.y + move[1]));
    event.preventDefault();
  } else if (key === 'h' || key === 'H') useHint();
  else if (key === 'r' || key === 'R') startScene(state.scene);
  else if (key >= '1' && key <= String(SCENES.length)) startScene(Number(key) - 1);
});

// ---- screenshot presets (?shot=...) ---------------------------------------
// Deterministic mid-hunt states for the store screenshots: some differences
// already ringed, the rest still hiding, counter showing what is left.
function applyShot(name) {
  state.frozen = true;
  if (name === 'title') { state.mode = 'title'; return; }
  const presets = {
    hunt: { scene: 0, found: [0, 3, 5], mistakes: 1, hints: 0, elapsed: 47 },
    harbor: { scene: 1, found: [1, 2], mistakes: 2, hints: 1, elapsed: 83 },
    snow: { scene: 2, found: [0, 3, 4], mistakes: 0, hints: 0, elapsed: 35 },
  };
  const preset = presets[name];
  if (!preset) return;
  state.scene = preset.scene;
  state.found = new Set(preset.found);
  state.mistakes = preset.mistakes;
  state.hints = preset.hints;
  state.elapsed = preset.elapsed;
  state.mode = 'play';
  state.cursor = { x: FRAMES[1].x + FRAMES[1].w * 0.62, y: FRAMES[1].y + FRAMES[1].h * 0.68, shown: true };
  say(`Found it — ${scene().diffs[preset.found[preset.found.length - 1]].label}. ${remaining()} to go!`, 9999);
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyShot(shot);

// ---- main loop --------------------------------------------------------------
function tick(now) {
  if (state.mode === 'play' && !state.frozen) {
    state.elapsed = (now - state.startedAt) / 1000;
  }
  render(now);
  requestAnimationFrame(tick);
}
canvas.focus();
requestAnimationFrame(tick);
