// Cloud rush: the "Start workout" transition. Realistic clouds race across the screen left to right,
// cover it while the workout screen swaps in underneath, then clear.
// The clouds are drawn by code (layered noise, lit from above), once, then reused, so no image files.
// Only transform and opacity animate, which keeps it smooth on Android.

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// Smooth value noise on a wrapping grid, added up at several scales (fractal noise).
function noiseField(seed) {
  const N = 256, r = rng(seed), v = new Float32Array(N * N);
  for (let i = 0; i < v.length; i++) v[i] = r();
  const at = (x, y) => v[((y & 255) << 8) | (x & 255)];
  const smooth = (t) => t * t * (3 - 2 * t);
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = smooth(x - xi), yf = smooth(y - yi);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
  return (x, y) => {
    let sum = 0, amp = 0.5, f = 1;
    for (let o = 0; o < 6; o++) { sum += amp * noise(x * f, y * f); f *= 2.03; amp *= 0.5; }
    return sum; // about 0..1
  };
}

// One cloud: a cumulus bank built like cauliflower: big domes with smaller domes piled on them,
// blended softly, roughened by noise, then lit from above by the slope of each lump. Flat, shaded base.
export function makeCloud(w, h, seed) {
  const r = rng(seed * 7 + 3), fbm = noiseField(seed), warp = noiseField(seed + 101);
  const baseY = h * 0.76;
  const blobs = [];
  const add = (x, y, rad) => blobs.push({ x, y, r: rad });
  // big domes along the base, taller in the middle
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.2 + r() * 0.6) / 9, hump = 1 - Math.pow(Math.abs(t - 0.5) * 2, 1.4);
    const rad = h * (0.16 + 0.16 * hump + r() * 0.05);
    add(w * (0.1 + t * 0.8), baseY - rad * (0.25 + hump * 0.5), rad);
  }
  // smaller domes sitting on the upper surface of the big ones, two passes
  for (let pass = 0; pass < 2; pass++) {
    const parents = blobs.slice();
    for (const p of parents) {
      const k = pass ? 1 : 3;
      for (let j = 0; j < k; j++) {
        const ang = -Math.PI * (0.15 + r() * 0.7);
        const rad = p.r * (0.35 + r() * 0.2);
        add(p.x + Math.cos(ang) * p.r * 0.72, p.y + Math.sin(ang) * p.r * 0.72, rad);
      }
    }
  }
  const K = 0.12; // softness of the blend between domes
  const H = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const wx = x + (warp(x / 70, y / 70) - 0.5) * 22, wy = y + (warp(x / 70 + 9, y / 70 + 9) - 0.5) * 14;
      let sum = 0;
      for (const b of blobs) {
        const dx = wx - b.x, dy = wy - b.y, q = (dx * dx + dy * dy) / (b.r * b.r);
        if (q < 1) sum += Math.exp(K * b.r * (1 - q) * 0.9);
      }
      let hh = sum > 0 ? Math.log(sum) / K : -20;
      hh += (fbm(x / 26, y / 26) - 0.5) * 14 + (fbm(x / 9 + 40, y / 9) - 0.5) * 3;
      if (wy > baseY) hh -= (wy - baseY) * 3; // flat bottom
      H[y * w + x] = hh;
    }
  }
  const at = (x, y) => H[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  const L = [-0.35, -0.75, 0.56]; // light: from up and a little left, partly toward us
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d'), img = ctx.createImageData(w, h), px = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const hh = at(x, y);
      const edge = Math.min(1, x / 24, (w - x) / 24, y / 16, (h - y) / 10);
      const a = Math.min(1, Math.max(0, (hh + 10) / 30)) * Math.max(0, edge);
      if (a <= 0) continue;
      let nx = (at(x - 4, y) - at(x + 4, y)) / 8, ny = (at(x, y - 4) - at(x, y + 4)) / 8, nz = 1;
      const n = Math.hypot(nx, ny, nz); nx /= n; ny /= n; nz /= n;
      const diff = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]); // facing the light
      const low = Math.max(0, (y - (baseY - h * 0.3)) / (h * 0.3)); // underside gets darker
      let lit = 0.6 + diff * 0.5 - low * 0.32 + (1 - a) * 0.25; // thin edges glow
      lit = Math.min(1, Math.max(0.38, lit));
      const i = (y * w + x) * 4;
      px[i] = 112 + 143 * lit;      // shadows: soft blue-grey; light: white
      px[i + 1] = 124 + 131 * lit;
      px[i + 2] = 152 + 103 * lit;
      px[i + 3] = 255 * a * a * (3 - 2 * a);
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

const SEEDS = [11, 29, 47, 83];
const sprites = [];
const makeOne = (i) => { if (!sprites[i]) sprites[i] = makeCloud(i % 2 ? 420 : 520, i % 2 ? 210 : 250, SEEDS[i]); };
function getSprites() { SEEDS.forEach((_, i) => makeOne(i)); return sprites; }
// Draw them ahead of time, one per idle moment, so the first tap starts instantly and nothing stutters.
export function prepareClouds() {
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 400));
  let i = 0;
  const next = () => { if (i < SEEDS.length) { makeOne(i++); idle(next, { timeout: 4000 }); } };
  idle(next, { timeout: 4000 });
}

// Runs the transition. onCovered() runs while the screen is hidden behind cloud (swap the screen there).
export function cloudRush(onCovered) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { onCovered(); return; }
  const W = innerWidth, H = innerHeight, src = getSprites();
  const layer = document.createElement('div');
  layer.className = 'cloud-rush';
  layer.setAttribute('aria-hidden', 'true');
  const sky = document.createElement('div');
  sky.className = 'cloud-rush-sky';
  layer.append(sky);
  document.body.append(layer);

  const TOTAL = 1250, COVER = 0.46; // ms; the screen is fully covered around 46% of the way through
  sky.animate([{ opacity: 0 }, { opacity: 1, offset: 0.36 }, { opacity: 1, offset: 0.58 }, { opacity: 0 }],
    { duration: TOTAL, easing: 'linear', fill: 'forwards' });

  // Rows of clouds from top to bottom; big near ones are faster (depth), each enters left and exits right.
  const rows = Math.ceil(H / 120) + 2;
  for (let i = 0; i < rows * 3; i++) {
    const near = i % 3; // 0 far, 1 mid, 2 near
    const s = src[i % src.length];
    const scale = (0.9 + near * 0.55) * (W / 390) * (0.85 + ((i * 37) % 10) / 25);
    const cw = s.width * scale, ch = s.height * scale;
    const el = document.createElement('canvas');
    el.width = s.width; el.height = s.height;
    el.getContext('2d').drawImage(s, 0, 0);
    el.className = 'cloud-rush-cloud';
    el.style.width = cw + 'px';
    el.style.height = ch + 'px';
    el.style.top = ((Math.floor(i / 3) - 1) * 120 + ((i * 53) % 70) - ch * 0.45) + 'px';
    el.style.zIndex = String(near + 1);
    if (i % 2) el.style.transform = 'scaleX(-1)';
    layer.append(el);
    // Each cloud is centred on the screen around the cover moment, so the screen is full of cloud then.
    const lead = ((i * 71) % 100) / 100 * 0.16 - 0.08; // stagger
    const travel = W + cw * 1.2;
    const speed = 1 + near * 0.35;
    const xMid = (W - cw) / 2 + ((i * 97) % 100 - 50) / 100 * W * 0.5;
    const flip = i % 2 ? ' scaleX(-1)' : '';
    el.animate([
      { transform: `translateX(${xMid - travel * speed * 0.55}px)${flip}` },
      { transform: `translateX(${xMid}px)${flip}`, offset: Math.min(0.9, Math.max(0.1, COVER + lead)) },
      { transform: `translateX(${xMid + travel * speed * 0.55}px)${flip}` },
    ], { duration: TOTAL, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'forwards' });
  }
  setTimeout(onCovered, TOTAL * COVER);
  setTimeout(() => layer.remove(), TOTAL + 50);
  navigator.vibrate?.(10);
}
