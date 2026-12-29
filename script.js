const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const calm = false; // always animate
let W, H, D, K, OX, OY, flowers = [], stem = [], start = performance.now();
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n) };
const pick = (s, r) => s[Math.floor(r * s.length)];

// Arching spray: x, y, radius, tilt
const F = [
  [300, 130, 80, -.25], [500, 82, 72, .05], [682, 108, 72, .22], [248, 305, 84, -.12],
  [440, 232, 90, .04], [610, 252, 84, .12], [790, 232, 64, .3]
];
const MAIN = [[330, 600], [325, 500], [316, 400], [325, 300], [360, 220], [430, 172], [520, 150], [620, 168], [710, 198], [790, 232], [855, 285], [882, 335]];

/* ---------- petal shape, in units of flower radius ---------- */
function inside(u, v, cx, cy, rx, ry, a) {
  const c = Math.cos(a), s = Math.sin(a), dx = u - cx, dy = v - cy;
  const x = (dx * c + dy * s) / rx, y = (-dx * s + dy * c) / ry;
  return Math.hypot(x, y);
}
function cell(u, v, h) {
  if (Math.hypot(u * 1.5, v + .02) < .17) return [pick('@%S', h), v < -.04 ? '#fff3fb' : '#ffc46b'];
  const lip = Math.min(inside(u, v, 0, .3, .2, .28, 0), inside(u, v, -.2, .1, .13, .21, -.7), inside(u, v, .2, .1, .13, .21, .7));
  if (lip < 1) return [pick('@#%@#S', h), lip > .75 ? '#ff4fc3' : v > .28 ? '#8a169c' : '#d0168a'];
  const petals = [[0, -.55, .36, .5, 0], [-.34, .48, .27, .46, .6], [.34, .48, .27, .46, -.6], [-.52, -.08, .52, .44, .12], [.52, -.08, .52, .44, -.12]];
  for (let i = petals.length - 1; i >= 0; i--) {
    const p = petals[i], d = inside(u, v, ...p);
    if (d > 1) continue;
    if (d > .87) return [pick('#@', h), '#fff0fb'];          // bright rim
    const vein = Math.abs(Math.sin(Math.atan2(v, u) * 17)) < .32;
    if (Math.hypot(u, v) < .36) return [pick('%S2X#', h), '#e24cb4'];
    if (vein) return [pick('2XS%', h), '#c962cf'];
    return [pick('AX2;A:', h), d > .55 ? '#f6c4ea' : i < 3 ? '#dba6ea' : '#eeaee0'];
  }
  return null;
}

/* ---------- build sprites and stem for the current screen ---------- */
function makeFlower(f) {
  const [x, y, r, tilt] = f, R = r * K, ch = Math.max(4.5, R / 17), cw = ch * .62, size = Math.ceil(R * 2.5);
  const raw = document.createElement('canvas'); raw.width = raw.height = size * D;
  const g = raw.getContext('2d'); g.scale(D, D);
  g.font = `bold ${ch * 1.12}px Consolas,"Courier New",monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const c = Math.cos(-tilt), s = Math.sin(-tilt);
  for (let py = ch / 2, j = 0; py < size; py += ch, j++)for (let px = cw / 2, i = 0; px < size; px += cw, i++) {
    const dx = (px - size / 2) / R, dy = (py - size / 2) / R;
    const q = cell(dx * c - dy * s, dx * s + dy * c, hash(i + x, j + y));
    if (!q) continue;
    g.fillStyle = '#240a30'; g.fillRect(px - cw / 2, py - ch / 2, cw + .6, ch + .6);
    g.globalAlpha = .3; g.fillStyle = q[1]; g.fillRect(px - cw / 2, py - ch / 2, cw + .6, ch + .6); g.globalAlpha = 1;
    g.fillStyle = q[1]; g.fillText(q[0], px, py);
  }
  const glow = document.createElement('canvas'); glow.width = glow.height = raw.width;
  const o = glow.getContext('2d');
  o.shadowColor = 'rgba(240,80,200,.75)'; o.shadowBlur = 7 * D; o.drawImage(raw, 0, 0);
  return { x, y, img: glow, size };
}
function build() {
  D = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
  cv.width = W * D; cv.height = H * D;
  const top = document.querySelector('header').getBoundingClientRect().bottom + 8, avail = Math.max(200, H - top - 80);
  K = Math.min(avail / 610, W / 760);
  OX = W / 2 - 530 * K; OY = top + (avail - 600 * K) / 2;

  stem = [];
  const step = 5, add = (a, b, d0, thick, leafy) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(len / step);
    for (let i = 0; i < n; i++) {
      const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
      for (let k = 0; k < thick; k++) {
        const h = hash(x + k, y);
        stem.push({
          x: x + (k - (thick - 1) / 2) * 3.2, y, d: d0 + len * t, ch: pick(leafy ? ';:.' : '#%S2X#', h),
          col: h < .5 ? '#8d4bb0' : h < .8 ? '#5f9a6b' : '#b374d6'
        });
      }
    }
    return d0 + len;
  };
  const dist = {}; let d = 0;
  MAIN.forEach((p, i) => { if (i) d = add(MAIN[i - 1], p, d, i < 8 ? 3 : 2); dist[p] = d; });
  const blob = (cx, cy, rx, ry, a, d0, cols) => {
    for (let v = -ry; v <= ry; v += 7)for (let u = -rx; u <= rx; u += 5) {
      const q = (u / rx) ** 2 + (v / ry) ** 2;
      if (q > 1) continue;
      const h = hash(u + cx, v + cy);
      stem.push({
        x: cx + u * Math.cos(a) - v * Math.sin(a), y: cy + u * Math.sin(a) + v * Math.cos(a), d: d0 + (u + rx) * .8,
        ch: pick(q > .7 ? '#@' : Math.abs(v) < 4 ? '=-' : '%S2;:', h), col: q > .7 ? cols[0] : cols[1]
      });
    }
  };
  const green = ['#8fd6a0', '#4f8a68'], bud = ['#ffb8e8', '#c9529f'];
  blob(232, 558, 105, 28, .38, 20, green);
  blob(428, 562, 105, 28, -.34, 40, green);
  blob(856, 285, 17, 21, 0, dist[MAIN[10]], bud);
  blob(884, 340, 13, 17, 0, dist[MAIN[11]], bud);
  flowers = F.map(f => {
    const node = [f[0], f[1]];
    // nearest main stem point below the node
    let base = MAIN[0];
    for (const p of MAIN) if (Math.hypot(p[0] - node[0], p[1] - node[1]) < Math.hypot(base[0] - node[0], base[1] - node[1])) base = p;
    const s = makeFlower(f);
    s.at = add(base, [f[0], f[1]], dist[base], 1);
    return s;
  });
}

/* ---------- particles and animation ---------- */
const dots = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random(), s: 8 + Math.random() * 10, v: .004 + Math.random() * .012, p: Math.random() * 7, ch: pick('..·*✦', Math.random()), c: pick(['#ffd27a', '#ff8fd8', '#b99cff'], Math.random()) }));
const SPEED = 130, BLOOM = 1.3;
const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3);

function frame(now) {
  const t = calm ? 99 : (now - start) / 1000;
  ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const p of dots) {
    const y = ((p.y - (calm ? 0 : now / 1000 * p.v)) % 1 + 1) % 1;
    ctx.globalAlpha = .2 + .5 * Math.abs(Math.sin(now / 900 + p.p));
    ctx.fillStyle = p.c; ctx.font = p.s + 'px monospace';
    ctx.fillText(p.ch, p.x * W + (calm ? 0 : Math.sin(now / 2000 + p.p) * 8), y * H);
  }
  ctx.globalAlpha = 1;

  const grown = t * SPEED;
  const done = Math.max(...flowers.map(f => f.at)) / SPEED + BLOOM;
  const wind = calm ? 0 : ease((t - done) / 2);
  const angle = wind * Math.sin(now / 1100) * .014;
  const rootX = OX + 330 * K, rootY = OY + 600 * K;
  ctx.save();
  ctx.translate(rootX, rootY); ctx.rotate(angle); ctx.translate(-rootX, -rootY);

  ctx.font = `bold ${Math.max(6, 6.5 * K)}px Consolas,"Courier New",monospace`;
  for (const s of stem) {
    if (s.d > grown) continue;
    ctx.fillStyle = grown - s.d < 18 && t < done ? '#f4d9ff' : s.col;
    ctx.fillText(s.ch, OX + s.x * K, OY + s.y * K);
  }
  flowers.forEach((f, i) => {
    const p = ease((t - f.at / SPEED) / BLOOM);
    if (!p) return;
    ctx.save();
    ctx.translate(OX + f.x * K, OY + f.y * K);
    ctx.rotate((1 - p) * -.5 + wind * Math.sin(now / 850 + i * 1.7) * .025);
    ctx.scale(p, p);
    ctx.beginPath(); ctx.arc(0, 0, f.size * .71 * p, 0, Math.PI * 2); ctx.clip();  // reveal from centre
    ctx.drawImage(f.img, -f.size / 2, -f.size / 2, f.size, f.size);
    ctx.restore();
  });
  ctx.restore();
  extras(now, ease(t - done + 1));
  requestAnimationFrame(frame);
}

const petals = Array.from({ length: 22 }, () => ({ x: Math.random(), y: Math.random(), v: .03 + Math.random() * .04, p: Math.random() * 7 }));
let hearts = [];
addEventListener('pointerdown', e => {
  if (e.target.id === 'replay') return;
  for (let i = 0; i < 14; i++) hearts.push({ x: e.clientX, y: e.clientY, vx: (Math.random() - .5) * 4, vy: -1 - Math.random() * 4, life: 1 });
});
function extras(now, show) {
  const T = now / 1000;
  for (const p of petals) {                       // falling petals
    ctx.save();
    ctx.translate(p.x * W + Math.sin(T + p.p) * 30, ((p.y + T * p.v) % 1) * H);
    ctx.rotate(T + p.p); ctx.globalAlpha = .65 * show; ctx.fillStyle = '#f3a6da';
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.5, 0, 0, 7); ctx.fill(); ctx.restore();
  }
  [['#ffd27a', 0], ['#b99cff', 3.4]].forEach(([col, o]) => {   // butterflies
    ctx.save();
    ctx.translate(W / 2 + Math.sin(T * .35 + o) * Math.min(W * .4, 520), H * .5 + Math.sin(T * .9 + o) * H * .18);
    ctx.scale(.25 + .75 * Math.abs(Math.sin(T * 9 + o)), 1);
    ctx.globalAlpha = show; ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 14;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(side * 11, -6, 12, 9, side * -.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(side * 8, 8, 8, 6, side * .5, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#fff'; ctx.fillRect(-1.5, -10, 3, 22); ctx.restore();
  });
  ctx.fillStyle = '#ff7fcb'; ctx.font = '20px sans-serif';      // tap hearts
  hearts = hearts.filter(h => h.life > 0);
  for (const h of hearts) {
    h.x += h.vx; h.y += h.vy; h.vy += .07; h.life -= .012;
    ctx.globalAlpha = Math.max(0, h.life); ctx.fillText('\u2665', h.x, h.y);
  }
  ctx.globalAlpha = 1;
}

document.getElementById('replay').onclick = () => { start = performance.now() };
let timer;
addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(build, 150) });
build();
requestAnimationFrame(frame);