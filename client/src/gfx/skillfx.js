// Skill effects as pixel art, on the same pixel size as the characters: sword arcs, magic circle, golden bell, lightning,
// dash shadows and the poison cloud. Flat tones and frame-by-frame motion, no smooth gradients.
// Everything here is only drawing: reach, timing and damage live in the skills and in game/world/combat.js.
import { makeCanvas, shade, drawFrame } from './draw.js';
import { HUM_W, HUM_FEET } from './humanoid/frames.js';

export const FXP = 1 / 2.2; // one art pixel in world units
const rgbList = (hex) => { const n = parseInt(hex.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const pixHash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

const fxCache = new Map();
// A cached picture: fn(x, y) returns [r, g, b, alpha 0..1] or nothing for each art pixel
export function pixelPicture(key, w, h, fn) {
  if (fxCache.has(key)) return fxCache.get(key);
  const { c, ctx } = makeCanvas(w, h);
  paintPixels(ctx, w, h, fn);
  fxCache.set(key, c);
  return c;
}
function paintPixels(ctx, w, h, fn) {
  const img = ctx.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = fn(x, y);
    if (!v) continue;
    const o = (y * w + x) * 4;
    d[o] = v[0]; d[o + 1] = v[1]; d[o + 2] = v[2]; d[o + 3] = v[3] === undefined ? 255 : v[3] * 255;
  }
  ctx.putImageData(img, 0, 0);
}
// Draws a picture centred on (x, y), sharp, optionally mirrored
export function blitPixels(ctx, pic, x, y, flipX = false, flipY = false) {
  const w = pic.width * FXP, h = pic.height * FXP, smooth = ctx.imageSmoothingEnabled;
  ctx.save();
  ctx.translate(x, y);
  if (flipX || flipY) ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(pic, -w / 2, -h / 2, w, h);
  ctx.imageSmoothingEnabled = smooth;
  ctx.restore();
}
const fourTones = (c) => [[255, 255, 255], rgbList(shade(c, 0.5)), rgbList(c), rgbList(shade(c, -0.38))];

// ----- Sword arc: the bright head sweeps down, speed lines trail behind it -----
const ARC_STEPS = [[-1.5, -0.35], [-1.5, 0.6], [-1.25, 1.2], [-0.5, 1.35], [0.35, 1.4]];
export function drawSlash(ctx, x, y, k, d) {
  const color = d.color || '#bcd8ff', big = !!d.big, f = Math.min(ARC_STEPS.length - 1, Math.floor(k * ARC_STEPS.length));
  const R = big ? 60 : 50, size = R * 2 + 6, T = (big ? 34 : 28) * [0.8, 1, 1, 0.75, 0.45][f];
  const [a0, a1] = ARC_STEPS[f], tone = fourTones(color);
  const pic = pixelPicture(`arc${color}${big}${f}`, size, size, (px, py) => {
    const dx = (px - size / 2) * 1.08, dy = py - size / 2, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    if (a < a0 || a > a1) return null;
    const u = (a - a0) / (a1 - a0), th = T * u ** 0.6 * Math.min(1, (1 - u) * 3.2) ** 0.7, into = (R - r) / Math.max(1, th);
    if (into < 0 || into > 1 || th < 1) return null;
    if (u < 0.6 && pixHash(Math.floor((R - r) / 2), f) > u * 2 + 0.25) return null; // the tail breaks into speed lines
    return into < 0.2 ? tone[1] : into < 0.55 ? tone[0] : into < 0.8 ? tone[1] : into < 0.92 ? tone[2] : tone[3];
  });
  blitPixels(ctx, pic, x - d.dir * 10, y, d.dir < 0, (d.i || 0) % 2 === 1);
}

// ----- Magic circle under the feet: two rings, eight trigram marks turning -----
export function drawCastCircle(ctx, x, y, k, t, d) {
  const R = Math.round((d.r || 22) / FXP), w = R * 2 + 6, sq = 0.3, h = Math.ceil(w * sq) + 4, f = Math.floor(t * 14) % 6;
  const tone = fourTones(d.color);
  const pic = pixelPicture(`circle${d.color}${R}${f}`, w, h, (px, py) => {
    const dx = px - w / 2 + 0.5, dy = (py - h / 2 + 0.5) / sq, r = Math.hypot(dx, dy) || 1;
    const steep = Math.hypot(dx / r, dy / (sq * r)), on = (q, lw) => Math.abs(r - q) / steep < lw;
    if (on(R, 1)) return tone[1];
    if (on(R * 0.66, 0.7)) return tone[2];
    const turn = ((Math.atan2(dy, dx) + (f / 6) * (Math.PI / 4) + Math.PI * 4) % (Math.PI / 4)) - Math.PI / 8;
    const bar = Math.floor((r / R - 0.72) / 0.075);
    if (bar >= 0 && bar < 3 && Math.abs(turn) < 0.2 && !(bar === 1 && Math.abs(turn) < 0.05)) return tone[bar === 1 ? 0 : 1];
    if (r < R) return [...tone[2], 0.16];
    return null;
  });
  ctx.globalAlpha = k < 0.15 ? k / 0.15 : k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
  blitPixels(ctx, pic, x, y);
}

// ----- Flat ring that opens on the ground, with rising motes (potions, heals) -----
export function drawAura(ctx, x, y, k, d) {
  const f = Math.min(5, Math.floor(k * 6)), R = Math.round((d.small ? 12 : 20) + f * (d.small ? 3 : 6)), w = R * 2 + 4, h = Math.ceil(w * 0.32) + 4;
  const tone = fourTones(d.color);
  const pic = pixelPicture(`aura${d.color}${R}${f}`, w, h, (px, py) => {
    const dx = px - w / 2 + 0.5, dy = (py - h / 2 + 0.5) / 0.32, r = Math.hypot(dx, dy) || 1, q = (R - r) / Math.hypot(dx / r, dy / (0.32 * r));
    return q < 0 || q > 2.6 - f * 0.25 ? null : tone[q < 1 ? 1 : 2];
  });
  ctx.globalAlpha = 1 - k * k;
  blitPixels(ctx, pic, x, y + 14);
  for (let i = 0; i < 7; i++) { // little plus signs floating up
    const px = x - 13 + i * 4.4, py = y + 12 - k * (22 + (i * 7) % 13) - (i % 3) * 5;
    ctx.fillStyle = i % 2 ? d.color : shade(d.color, 0.5);
    ctx.fillRect(px - FXP, py, FXP * 3, FXP); ctx.fillRect(px, py - FXP, FXP, FXP * 3);
  }
}

// ----- Kim Cương Thể: a golden bell drops over the body, shines, then breaks into light -----
const BELL_W = 104, BELL_H = 122;
export function drawBell(ctx, x, feet, k) {
  const f = Math.floor(k * 12), gold = { hi: [255, 252, 214], lt: [255, 226, 122], md: [240, 176, 48], dk: [150, 88, 20] };
  const pic = pixelPicture(`bell${f}`, BELL_W, BELL_H, (px, py) => {
    const cx = px - BELL_W / 2 + 0.5, top = 10, v = (py - top) / (BELL_H - top - 2);
    if (v < 0) { const q = Math.hypot(cx, py - 6); return q < 5.5 && q > 2.4 ? (q > 4.2 ? gold.md : gold.hi) : null; } // the ring on top
    const half = (BELL_W / 2 - 2) * (v < 0.22 ? 0.68 * Math.sqrt(1 - (1 - v / 0.22) ** 2) : 0.68 + 0.32 * ((v - 0.22) / 0.78) ** 2.4);
    const edge = half - Math.abs(cx);
    if (edge < 0 || v > 1) return null;
    if (f > 7 && pixHash(Math.floor(px / 3), Math.floor(py / 3)) < (f - 7) / 4.6) return null; // breaking up
    if (edge < 1.3) return gold.dk;
    if (edge < 3.4) return gold.lt;
    const round = cx / half, line = py + Math.round(round * round * 5); // bands curve round the bell
    const sweep = ((px + py * 0.6 - f * 19) % 230 + 230) % 230;
    const band = [38, 42, 92, 104].includes(line);
    if (v > 0.965) return gold.lt;
    if (band) return Math.abs(round) > 0.8 ? gold.dk : gold.lt;
    if (line > 93 && line < 104) return ((Math.round(Math.asin(round) * 14) + line) % 6 + 6) % 6 < 2 ? gold.lt : [...gold.md, 0.55]; // carved band
    if (line > 45 && line < 89 && Math.abs(Math.abs(round) - 0.52) < 0.03) return [...gold.lt, 0.7];
    if (line > 48 && line < 86 && (line - 48) % 9 < 3 && Math.abs(Math.abs(round) - 0.76) < 0.05) return gold.hi; // studs
    if (sweep < 13) return [...gold.hi, 0.62];
    return [...(Math.abs(round) > 0.72 ? gold.md : gold.lt), Math.abs(round) > 0.72 ? 0.42 : 0.2];
  });
  const drop = k < 0.16 ? (1 - k / 0.16) ** 2 * 26 : 0;
  ctx.globalAlpha = Math.min(1, k * 9);
  blitPixels(ctx, pic, x, feet + 2 - (BELL_H * FXP) / 2 - drop);
}

// ----- Lightning: a jagged bolt with side branches that flickers, and a burst where it lands -----
const BOLT_TONES = [['#2f5fd8', 4], ['#8cc4ff', 2.5], ['#ffffff', 1]]; // colour, half width in art pixels
function boltPath(ground) {
  const pts = [], rows = Math.ceil(ground / FXP);
  let at = (Math.random() - 0.5) * 24;
  for (let row = 0; row < rows;) { pts.push([Math.round(at), row]); row += 14 + Math.random() * 20; at = (Math.random() - 0.5) * 34; }
  pts.push([0, rows]);
  const lines = [pts];
  for (let i = 0; i < 4; i++) {
    const p = pts[1 + Math.floor(Math.random() * (pts.length - 2))], s = Math.random() < 0.5 ? -1 : 1;
    lines.push([p, [p[0] + s * 13, p[1] + 9], [p[0] + s * 17, p[1] + 21], [p[0] + s * 31, p[1] + 32]]);
  }
  return lines;
}
export function drawBolt(ctx, x, ground, k, d) {
  const flick = Math.floor(k * 4);
  if (d.flick !== flick && flick < 3) { d.flick = flick; d.lines = boltPath(ground); }
  if (k < 0.72) for (const [color, half] of BOLT_TONES) {
    ctx.fillStyle = color;
    d.lines.forEach((pts, n) => {
      const w = n ? (half > 3 ? 2 : half > 2 ? 1 : 0) : Math.max(0.5, half * (1 - k * 0.7));
      if (!w) return;
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
        for (let row = ay; row < by; row++) {
          const q = ax + ((bx - ax) * (row - ay)) / (by - ay), run = Math.abs((bx - ax) / (by - ay)) / 2;
          ctx.fillRect(x + Math.round(q - w - run) * FXP, Math.floor(row) * FXP, Math.max(1, Math.round((w + run) * 2)) * FXP, FXP * 1.15);
        }
      }
    });
  }
  const f = Math.min(4, Math.floor(k * 5)), W = 92, H = 50;
  const pic = pixelPicture(`burst${f}`, W, H, (px, py) => { // spikes of light thrown up from the ground
    const dx = px - W / 2 + 0.5, dy = H - 6 - py, r = Math.hypot(dx, dy * 1.25), a = Math.atan2(dy, dx);
    if (dy < 0) return Math.abs(dx) < 34 - f * 3 && dy > -4 && pixHash(px, 3) > f * 0.2 ? (dy > -2 ? [140, 196, 255] : [47, 95, 216]) : null;
    const i = Math.floor((a / Math.PI) * 11), c = Math.abs(((a / Math.PI) * 11) % 1 - 0.5) * 2;
    const reach = (17 + pixHash(i, 5) * 27) * (0.6 + f * 0.12) * (1 - c), hollow = f * 7;
    if (r > reach + (f < 2 ? 8 : 0) || r < hollow) return null;
    return r < reach * 0.45 ? [255, 255, 255] : r < reach * 0.8 ? [190, 224, 255] : [94, 148, 246];
  });
  ctx.globalAlpha = 1 - k * k * 0.7;
  blitPixels(ctx, pic, x, ground - (H * FXP) / 2 + 3);
}

// ----- Ảnh Sát: the pose of the dash repeated along the way as violet shadows, and a cut through the middle -----
let shadowPad = null;
export function drawDashShadows(ctx, body, cam, k, d) {
  const sh = body.sheet, now = body.x + body.w / 2;
  if (d.frame === undefined) { d.frame = body.frameIndex(); d.flip = body.facing < 0; d.feet = body.y + body.h; }
  if (!d.done) { d.done = body.dashT <= 0; d.x1 = d.done ? body.dashEnd ?? now : now; } // ends where the dash ended, then stays put
  const PW = 110, PH = 100, S = 2.2; // the feet stand 10 units above the bottom of the scratch image
  if (!shadowPad) shadowPad = makeCanvas(PW * S, PH * S);
  const far = Math.abs(d.x1 - d.x0), n = 5;
  for (let i = 0; i < n; i++) {
    const at = i / n, life = 1 - k * (1.9 - at);
    if (life <= 0 || far * (1 - at) < 7) continue;
    const c = shadowPad.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, PW * S, PH * S);
    c.setTransform(S, 0, 0, S, 0, 0);
    drawFrame(c, sh, d.frame, (PW - HUM_W) / 2, PH - 10 - HUM_FEET, d.flip);
    c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.78;
    c.fillStyle = ['#4a1f9a', '#5c2cb8', '#7440d0', '#8f5ce4', '#ab7cf4'][i]; c.fillRect(0, 0, PW, PH); c.globalAlpha = 1;
    ctx.globalAlpha = Math.min(1, life * 1.2) * (0.35 + at * 0.5);
    const top = d.feet - (PH - 10);
    const smooth = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(shadowPad.c, d.x0 + (d.x1 - d.x0) * at - PW / 2 - cam, top, PW, PH);
    ctx.imageSmoothingEnabled = smooth;
  }
  // the cut: a thin blade of light, thick in the middle, that closes from the back
  const lo = Math.min(d.x0, d.x1), len = Math.round(far / FXP), dir = d.x1 >= d.x0 ? 1 : -1, y = d.feet - 17;
  ctx.globalAlpha = 1;
  for (let i = 0; i < len; i++) {
    const u = dir > 0 ? i / len : 1 - i / len;
    if (u < k * 1.5 - 0.4) continue;
    const half = Math.round(Math.sin(Math.PI * Math.min(1, u * 1.02)) * 5 * (1 - k));
    if (half < 1) continue;
    const px = lo - cam + i * FXP, w = FXP * 1.1;
    ctx.fillStyle = '#7a3ce0'; ctx.fillRect(px, y - half * FXP, w, half * 2 * FXP);
    if (half > 1) { ctx.fillStyle = '#d9b8ff'; ctx.fillRect(px, y - (half - 1) * FXP, w, (half - 1) * 2 * FXP); }
    if (half > 2) { ctx.fillStyle = '#ffffff'; ctx.fillRect(px, y - (half - 2) * FXP, w, (half - 2) * 2 * FXP); }
  }
}

// ----- Độc Vụ: a rolling bank of fog in three greens, a skull rising out of it now and then -----
const SKULL = ['..11111..', '.1111111.', '111111111', '122111221', '122111221', '111121111', '.1111111.', '..12121..', '..12121..'];
const MIST = [[28, 74, 44], [46, 116, 62], [98, 178, 74], [176, 226, 110]];
const FOG_TONES = [[...MIST[1], 115], [...MIST[2], 117], [...MIST[1], 140], [...MIST[2], 153], [...MIST[3], 140]]; // r, g, b, alpha
// Plain loops over typed arrays: this runs while fighting, so it must stay within a few milliseconds
function paintFog(pad, W, H, puffs, t, left) {
  if (!pad.field) { pad.field = new Float32Array(W * H); pad.img = pad.ctx.createImageData(W, H); }
  const F = pad.field, d = pad.img.data;
  F.fill(0); d.fill(0);
  for (const [bx, by, r2] of puffs) { // each puff only touches the pixels it covers
    const rx = Math.sqrt(r2) / 0.72, ry = Math.sqrt(r2) / 1.35;
    const x0 = Math.max(0, Math.ceil(bx - rx)), x1 = Math.min(W - 1, Math.floor(bx + rx)), y1 = Math.min(H - 3, Math.floor(by + ry));
    for (let y = Math.max(0, Math.ceil(by - ry)); y <= y1; y++) {
      const dy = (y - by) * 1.35, rest = 1 - (dy * dy) / r2;
      for (let x = x0; x <= x1; x++) { const dx = (x - bx) * 0.72, q = rest - (dx * dx) / r2; if (q > 0) F[y * W + x] += q * q; }
    }
  }
  const wave = new Float32Array(W);
  for (let x = 0; x < W; x++) wave[x] = Math.sin(x * 0.09 + t * 2.2) * 0.09;
  for (let y = 0; y < H - 2; y++) {
    const rowWave = Math.sin(y * 0.21 - t * 1.4), bend = Math.sin(y * 0.13 + t) * 1.7 - t * 1.6;
    for (let x = 0; x < W; x++) {
      const at = y * W + x;
      if (F[at] < 0.07) continue;
      const f = F[at] + wave[x] * rowWave, odd = (x + y) & 1;
      if (f < 0.16 || (f < 0.24 && !odd)) continue;
      if (left < 0.8 && pixHash(x >> 1, y >> 1) > left / 0.8) continue; // thins out at the end
      const v = f + Math.sin(x * 0.075 + bend) * 0.28 + odd * 0.1; // dithered edges
      const tone = FOG_TONES[f < 0.24 || v < 0.5 ? 0 : v < 0.95 ? 1 : v < 1.35 ? 2 : v < 1.62 ? 3 : 4], o = at * 4;
      d[o] = tone[0]; d[o + 1] = tone[1]; d[o + 2] = tone[2]; d[o + 3] = tone[3];
    }
  }
  pad.ctx.putImageData(pad.img, 0, 0);
}
export function drawPoisonCloud(ctx, z, cam) {
  const W = Math.ceil((z.r * 2 + 16) / FXP), H = Math.ceil(66 / FXP), step = Math.floor(z.t * 9);
  if (!z.mist) z.mist = makeCanvas(W, H);
  if (z.mistStep !== step) { // redrawn 9 times a second, like an animation frame
    z.mistStep = step;
    const t = step / 9, grow = Math.min(1, 0.4 + t * 2.4), left = z.dur - t, puffs = [];
    for (let i = 0; i < 15; i++) { // overlapping puffs melt into one bank of fog, higher in the middle
      const a = (i / 14) * 2 - 1, high = i % 3, r = (high === 0 ? 34 : 27) + pixHash(i, 1) * 9;
      puffs.push([W / 2 + a * (W / 2 - 30) * grow + Math.sin(t * 0.9 + i * 2.1) * 7, H - 16 - high * 21 * (1 - a * a * 0.8) * grow - Math.sin(t * 1.3 + i * 1.7) * 5, r * r * (0.55 + 0.45 * grow)]);
    }
    paintFog(z.mist, W, H, puffs, t, left);
  }
  const smooth = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(z.mist.c, z.x - cam - (W * FXP) / 2, z.y + 22 - H * FXP, W * FXP, H * FXP);
  ctx.imageSmoothingEnabled = smooth;
  for (let n = 0; n < 2; n++) {
    const cyc = z.t / 1.5 + n * 0.5, u = cyc % 1, side = pixHash(Math.floor(cyc), n) * 2 - 1;
    if (z.t < 0.35 || z.dur - z.t < 0.5) continue;
    ctx.globalAlpha = Math.sin(u * Math.PI) * 0.9;
    const x0 = z.x - cam + side * z.r * 0.6 + Math.sin(u * 7) * 2, y0 = z.y - 8 - u * 24, s = FXP * 1.5;
    SKULL.forEach((row, j) => { for (let i = 0; i < 9; i++) if (row[i] !== '.') { ctx.fillStyle = row[i] === '1' ? '#dcf7a8' : '#1c4a2c'; ctx.fillRect(x0 + (i - 4.5) * s, y0 + j * s, s * 1.05, s * 1.05); } });
  }
  ctx.globalAlpha = 1;
}
