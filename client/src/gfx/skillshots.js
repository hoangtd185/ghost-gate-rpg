// The flying skills as pixel art, a few frames each: sword wave (Thiên Kiếm Phá), fire dragon (Hỏa Long Phù) and
// thunder orb (Lôi Cầu Truy Hồn). All face right; the caller mirrors them.
import { pixelPicture, blitPixels } from './skillfx.js';
import { makeCanvas } from './draw.js';

const shotHash = (a, b = 0) => { const s = Math.sin(a * 91.7 + b * 47.3) * 15731.743; return s - Math.floor(s); };

function waveShot(f) {
  const W = 84, H = 100, R = 46;
  return pixelPicture(`wave${f}`, W, H, (px, py) => {
    const cy = py - H / 2 + 0.5, v = cy / R;
    if (Math.abs(v) >= 1) return null;
    const front = 40 + Math.sqrt(1 - v * v) * 40, th = 24 * (1 - v * v) ** 1.1, into = front - px; // from the cutting edge backwards
    if (into < 0) return null;
    if (into < th) return into < 2 ? [214, 240, 255] : into < th * 0.5 ? [255, 255, 255] : into < th * 0.75 ? [176, 220, 255] : [98, 166, 246];
    const lane = Math.floor(py / 2), tail = shotHash(lane, f) * 42 * (1 - v * v); // broken speed lines behind it
    return into < th + tail && shotHash(lane, f + 9) > 0.74 ? (into < th + tail * 0.4 ? [120, 184, 250] : [60, 112, 214]) : null;
  });
}

function orbShot(f) {
  const S = 44;
  return pixelPicture(`orb${f}`, S, S, (px, py) => {
    const dx = px - S / 2 + 0.5, dy = py - S / 2 + 0.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    if (r < 12) { // the ball, lit from the upper left
      const l = Math.hypot(dx + 3, dy + 3);
      return r > 10.8 ? [40, 74, 190] : l < 5 ? [255, 255, 255] : l < 8.5 ? [196, 230, 255] : l < 12 ? [112, 176, 255] : [66, 116, 236];
    }
    for (let i = 0; i < 4; i++) { // crackling arcs
      const base = i * 1.57 + f * 0.7 + Math.sin(Math.floor(r / 2.5) * 2.4 + i + f) * 0.24;
      let q = a - base; q = Math.atan2(Math.sin(q), Math.cos(q));
      if (r < 15 + shotHash(i, f) * 7 && Math.abs(q) * r < 1.15) return r < 16 ? [255, 255, 255] : [140, 196, 255];
    }
    return null;
  });
}

// The dragon: a winding body built from round slices, then the head from flat shapes
const FIRE = { line: [96, 16, 12], dark: [196, 44, 20], mid: [240, 104, 28], light: [255, 176, 52], pale: [255, 236, 150] };
function dragonShot(f) {
  const W = 112, H = 64, key = `dragon${f}`, neck = 74, spine = [];
  for (let i = 0; i <= 90; i++) {
    const u = i / 90, x = 8 + u * (neck - 8), y = 35 + Math.sin(u * 7.2 - (f * Math.PI) / 2) * 9 * (1 - u * 0.75);
    spine.push([x, y, 1.6 + 7.4 * Math.min(1, u * 1.5) ** 0.8, u]);
  }
  const { ctx } = makeCanvas(W, H); // flat shapes of the head, one plain colour per part, read back as pixels
  const fill = (c, pts) => { ctx.fillStyle = `rgb(${c})`; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); };
  const ny = spine[90][1] - 35;
  ctx.translate(0, ny);
  const flick = f % 2 ? 2 : 0;
  fill(FIRE.dark, [[80, 24], [62, 17 - flick], [71, 25], [54, 27 + flick], [68, 31], [56, 39 - flick], [70, 38], [62, 48 + flick], [80, 44]]); // mane
  fill(FIRE.pale, [[82, 23], [72, 9], [67, 5], [75, 8], [80, 13], [88, 21]]); // horn
  fill(FIRE.light, [[88, 21], [82, 9], [79, 5], [86, 9], [93, 20]]);
  fill(FIRE.mid, [[74, 27], [80, 22], [90, 20], [96, 23], [104, 26], [109, 28], [109, 33], [104, 35], [93, 36], [90, 41], [78, 45], [72, 38]]); // skull and snout
  fill(FIRE.light, [[80, 24], [90, 22], [97, 25], [108, 29], [96, 29], [86, 28]]);
  fill(FIRE.line, [[108, 34], [93, 36], [88, 41], [98, 41], [104, 40]]); // open mouth
  fill(FIRE.pale, [[104, 34], [102, 38], [100, 34]]); fill(FIRE.pale, [[98, 35], [96, 39], [94, 36]]); // fangs
  fill(FIRE.mid, [[84, 41], [92, 41], [104, 41], [103, 45], [92, 48], [80, 46]]); // jaw
  fill(FIRE.light, [[88, 45], [103, 43], [92, 48]]);
  fill([255, 255, 255], [[88, 25], [95, 28], [89, 30]]); fill(FIRE.line, [[91, 26], [94, 28], [91, 30]]); // eye
  fill(FIRE.line, [[86, 23], [97, 27], [96, 28], [86, 25]]); // brow
  fill(FIRE.line, [[105, 28], [107, 29], [105, 30]]);
  const head = ctx.getImageData(0, 0, W, H).data, flat = Object.values(FIRE).concat([[255, 255, 255]]);
  const inkAt = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return null;
    const o = (y * W + x) * 4;
    if (head[o + 3] > 127) { let best = null, bd = 1e9; for (const c of flat) { const e = Math.abs(c[0] - head[o]) + Math.abs(c[1] - head[o + 1]) + Math.abs(c[2] - head[o + 2]); if (e < bd) { bd = e; best = c; } } return best; }
    let hit = null;
    for (const [sx, sy, r, u] of spine) {
      const dx = x - sx, dy = y - sy;
      if (dx * dx + dy * dy <= r * r) { const v = dy / r; hit = v > 0.45 ? (Math.floor(u * 26) % 2 ? FIRE.pale : FIRE.light) : v < -0.55 ? FIRE.dark : (Math.floor(u * 22 + v * 1.5) % 3 === 0 ? FIRE.dark : FIRE.mid); }
      else if (dy < 0 && Math.abs(dx) < 1 && u > 0.06) { const tooth = (u * 13 + f * 0.25) % 1; if (-dy < r + 6 * (1 - tooth) && !hit) hit = tooth < 0.4 ? FIRE.light : FIRE.pale; } // flames along the back
    }
    return hit;
  };
  return pixelPicture(key, W, H, (x, y) => inkAt(x, y) || (inkAt(x - 1, y) || inkAt(x + 1, y) || inkAt(x, y - 1) || inkAt(x, y + 1) ? FIRE.line : null));
}

const SHOTS = { wave: [waveShot, 3, 14], thunderorb: [orbShot, 6, 16], fire: [dragonShot, 4, 10] }; // maker, frames, frames per second
const shotSets = {};
// Draws the projectile if it has pixel frames; false = the caller uses the plain sprite (icons.js)
export function drawSkillShot(ctx, kind, x, y, t, flip) {
  const def = SHOTS[kind];
  if (!def) return false;
  if (!shotSets[kind]) shotSets[kind] = Array.from({ length: def[1] }, (_, f) => def[0](f));
  const back = kind === 'fire' ? 9 : kind === 'wave' ? 6 : 0; // the head, not the tail, sits on the hit box
  blitPixels(ctx, shotSets[kind][Math.floor(t * def[2]) % def[1]], x + (flip ? back : -back), y, flip);
  return true;
}
