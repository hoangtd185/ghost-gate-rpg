// Draws a flowing cape (gfx/cape.js simulates it) as pixel art that matches the characters: the cloth is filled pixel by
// pixel in its own coordinates (u = from the shoulders to the hem, v = from the back edge to the front edge), with flat
// shades, folds, a trim, an embroidered motif and a cut hem. No smooth gradients, nothing below the ground.
import { makeCanvas, shade, OUTLINE } from './draw.js';
import { gearPixels } from './humanoid/pixelart.js';

const CPX = 2.2;                 // art pixels per world unit, as in the character art
// scratch image: a cape in full flight reaches 126 px to either side of the shoulders, 66 px above and 75 px below, plus its outline
const CAPE_W = 264, CAPE_H = 170, CAPE_TOP = 72; // CAPE_TOP = room above the shoulders
const FOLD_SHADES = [-0.42, -0.2, 0, 0.16];
const MOTIF_SIZE = 48;

let scratch = null;
const rgbOf = (hex) => { const n = parseInt(hex.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mixHex = (a, b, k) => { const p = rgbOf(a), q = rgbOf(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };

// Colours of one cape look, worked out once
const tones = new Map();
function capeTones(spec, drawMotif) {
  const key = JSON.stringify(spec);
  if (tones.has(key)) return tones.get(key);
  const bands = 6, base = [];
  for (let b = 0; b < bands; b++) {
    const c = mixHex(spec.c, spec.c2 || shade(spec.c, -0.3), b / (bands - 1));
    base.push(FOLD_SHADES.map((s) => rgbOf(shade(c, s))));
  }
  const dim = (hex) => FOLD_SHADES.map((s) => rgbOf(shade(hex, s * 0.8)));
  const T = { bands, base, trim: dim(spec.t), lining: spec.lining ? dim(spec.lining) : null, motif: null };
  if (spec.motif) {
    const { ctx } = makeCanvas(MOTIF_SIZE, MOTIF_SIZE);
    if (spec.motif === 'dragon') { const g = gearPixels('dragonsew'); ctx.drawImage(g, Math.round((MOTIF_SIZE - g.width) / 2), Math.round((MOTIF_SIZE - g.height) / 2)); }
    else { ctx.translate(MOTIF_SIZE / 2, MOTIF_SIZE / 2); ctx.scale(2.7, 2.7); drawMotif(ctx, spec.motif, spec.mc || spec.t); }
    T.motif = ctx.getImageData(0, 0, MOTIF_SIZE, MOTIF_SIZE).data;
  }
  tones.set(key, T);
  return T;
}

// How far down the cloth reaches at v (1 = full length)
function hemAt(hem, v, t) {
  if (hem === 'plain') return 1 - 0.05 * (2 * v - 1) ** 2;
  const n = hem === 'tattered' ? 6 : 5, i = Math.min(n - 1, Math.floor(v * n)), f = v * n - i, c = Math.abs(2 * f - 1);
  if (hem === 'tattered') return 1 - (0.1 + ((i * 7) % 5) * 0.045 + Math.sin(t * 5 + i * 1.7) * 0.02) * (0.35 + c);
  if (hem === 'flame') return 1 - (0.24 + Math.sin(t * 9 + i * 2) * 0.05) * Math.abs(2 * f - 1 + Math.sin(t * 7 + i) * 0.25);
  return 1 - (hem === 'feather' ? 0.16 : 0.09) * c * c;
}

// pts: the simulated chain (world units), the middle of the cape; cam: camera x; (gx, gy): a corner of the character's
// sheet on the screen, so both share the same pixel grid; ground: world y the cloth must not pass
export function drawPixelCape(ctx, pts, t, cam, spec, facing, gx, gy, ground, drawMotif) {
  const T = capeTones(spec, drawMotif), n = pts.length;
  if (!scratch) { scratch = makeCanvas(CAPE_W, CAPE_H); scratch.img = scratch.ctx.createImageData(CAPE_W, CAPE_H); }
  const img = scratch.img, d = img.data;
  d.fill(0);
  // left top corner of the scratch image, on the character's pixel grid
  const ox = gx + Math.round((pts[0].x - cam - gx) * CPX - CAPE_W / 2) / CPX, oy = gy + Math.round((pts[0].y - gy) * CPX - CAPE_TOP) / CPX;
  const B = [], F = [];
  let len = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], k = (i / (n - 1)) ** 0.75;
    let tx = b.x - a.x, ty = b.y - a.y; const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m;
    if (i) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    const nx = -facing * ty, ny = facing * tx, fly = 1 - 0.3 * Math.abs(tx); // toward the back edge (up, when it flies out)
    const wb = (6 + (spec.w * 1.3 - 6) * k) * fly, wf = (6 + (spec.w * 1.0 - 6) * k) * fly;
    const at = (w) => [(pts[i].x + nx * w - cam - ox) * CPX, (Math.min(ground, pts[i].y + ny * w) - oy) * CPX];
    B.push(at(wb)); F.push(at(-wf));
  }
  const lenPx = len * CPX;
  const pixel = (x, y, u, v, wPx) => {
    const end = hemAt(spec.hem, v, t);
    if (u > end) return;
    const s = Math.sin(v * 10.5 + Math.sin(u * 3.2 + t * 2.1) * 0.7) * (0.45 + u * 0.75);
    const f = s > 0.55 ? 3 : s > -0.3 ? 2 : s > -0.8 ? 1 : 0;
    const edge = Math.min(v, 1 - v) * wPx, low = (end - u) * lenPx;
    let c;
    if (edge < 1.7 || low < 2.2) c = T.trim[f];
    else if (T.lining && edge < 3.2 && u > 0.12) c = T.lining[f];
    else {
      c = T.base[Math.min(T.bands - 1, Math.floor(Math.max(0, u) * (T.bands - 1) + ((x + y) & 1) * 0.5))][f];
      if (T.motif) {
        const mx = Math.round((v - 0.5) * wPx * facing + MOTIF_SIZE / 2), my = Math.round((u - 0.58) * lenPx + MOTIF_SIZE / 2);
        if (mx >= 0 && my >= 0 && mx < MOTIF_SIZE && my < MOTIF_SIZE) { const q = (my * MOTIF_SIZE + mx) * 4; if (T.motif[q + 3] > 120) c = [T.motif[q], T.motif[q + 1], T.motif[q + 2]]; }
      }
    }
    const i = (y * CAPE_W + x) * 4;
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  };
  // fill: two triangles per piece of the chain, with u and v carried along
  const tri = (p, q, r, wPx) => {
    const area = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]);
    if (Math.abs(area) < 0.01) return;
    const x0 = Math.max(1, Math.floor(Math.min(p[0], q[0], r[0]))), x1 = Math.min(CAPE_W - 2, Math.ceil(Math.max(p[0], q[0], r[0])));
    const y0 = Math.max(1, Math.floor(Math.min(p[1], q[1], r[1]))), y1 = Math.min(CAPE_H - 2, Math.ceil(Math.max(p[1], q[1], r[1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const X = x + 0.5, Y = y + 0.5;
      const b = ((X - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (Y - p[1])) / area, c = ((q[0] - p[0]) * (Y - p[1]) - (X - p[0]) * (q[1] - p[1])) / area, a = 1 - b - c;
      if (a >= -0.001 && b >= -0.001 && c >= -0.001) pixel(x, y, a * p[2] + b * q[2] + c * r[2], a * p[3] + b * q[3] + c * r[3], wPx);
    }
  };
  for (let i = 1; i < n; i++) {
    const u0 = (i - 1) / (n - 1), u1 = i / (n - 1), wPx = Math.hypot(B[i][0] - F[i][0], B[i][1] - F[i][1]);
    const b0 = [...B[i - 1], u0, 0], f0 = [...F[i - 1], u0, 1], b1 = [...B[i], u1, 0], f1 = [...F[i], u1, 1];
    tri(b0, f0, b1, wPx); tri(f0, f1, b1, wPx);
  }
  // one pixel dark outline
  const ink = rgbOf(OUTLINE), row = CAPE_W * 4;
  for (let y = 1; y < CAPE_H - 1; y++) for (let x = 1; x < CAPE_W - 1; x++) {
    const i = (y * CAPE_W + x) * 4;
    if (d[i + 3]) continue;
    if (d[i - 1] === 255 || d[i + 7] === 255 || d[i - row + 3] === 255 || d[i + row + 3] === 255) { d[i] = ink[0]; d[i + 1] = ink[1]; d[i + 2] = ink[2]; d[i + 3] = 254; }
  }
  scratch.ctx.putImageData(img, 0, 0);
  const smooth = ctx.imageSmoothingEnabled, alpha = ctx.globalAlpha;
  ctx.imageSmoothingEnabled = false;
  if (spec.alpha) ctx.globalAlpha = alpha * spec.alpha; // ghostly capes
  ctx.drawImage(scratch.c, ox, oy, CAPE_W / CPX, CAPE_H / CPX);
  ctx.imageSmoothingEnabled = smooth; ctx.globalAlpha = alpha;
}
