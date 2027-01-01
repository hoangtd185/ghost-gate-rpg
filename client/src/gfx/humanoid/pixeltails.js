// The nine fox tails of pixel art characters, alive: the stored picture of the fan (GEAR_ART.tails) is bent around the root
// of the tails, pixel by pixel. A wave runs from the root to the tips, and running closes the fan toward straight back.
// Every drawing is made once per colour and kept. Tuning: GAME.tailFan.
import { GAME } from '../../../../shared/config.js';
import { makeCanvas } from '../draw.js';
import { tailGear } from './pixelart.js';

const TAIL_PAD = 16, TAIL_PX = 2.2; // room for the swing around the picture (art pixels) · art pixels per world unit
const tailFrames = new Map();

function tailPicture(t, step, sweep) {
  const key = `${t.c} ${t.tip} ${step} ${sweep}`;
  if (tailFrames.has(key)) return tailFrames.get(key);
  const F = GAME.tailFan, G = tailGear(t), rx = -G.at[1], ry = -G.at[2]; // the root inside the picture
  const w = G.w + TAIL_PAD * 2, h = G.h + TAIL_PAD * 2, { c, ctx } = makeCanvas(w, h), img = ctx.createImageData(w, h);
  const phase = (step / F.pixelFrames) * Math.PI * 2, close = (sweep / (F.pixelTrailSteps - 1)) * F.pixelTrail, back = Math.PI * 1.02, reach = G.w * 0.6;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x - TAIL_PAD - rx, dy = ry - (y - TAIL_PAD), r = Math.hypot(dx, dy), k = r / reach;
    let a = Math.atan2(dy, dx); if (a < -Math.PI / 2) a += Math.PI * 2; // 0 = forward, PI / 2 = up, PI = straight back
    const from = (a - Math.sin(phase - k * F.waves + a * 2) * F.pixelWave * k - back * close) / (1 - close); // where this pixel was before bending
    if (from < -Math.PI / 2 || from > Math.PI * 1.5) continue;
    const sx = Math.round(rx + Math.cos(from) * r), sy = Math.round(ry - Math.sin(from) * r);
    const n = sx >= 0 && sy >= 0 && sx < G.w && sy < G.h ? G.px[sy * G.w + sx] : 0;
    if (n) img.data.set([...G.colors[n].map(Math.round), 255], (y * w + x) * 4);
  }
  ctx.putImageData(img, 0, 0);
  const pic = { img: c, rx: rx + TAIL_PAD, ry: ry + TAIL_PAD };
  tailFrames.set(key, pic);
  return pic;
}

// (0, 0) = the root of the tails, facing right · t = look.tails · time in seconds · trail 0..1 = how fast the wearer runs ·
// ground: how far below the root the feet stand (nothing is drawn lower)
export function drawPixelTails(ctx, t, time, trail, ground) {
  const F = GAME.tailFan, step = Math.floor(((time * F.waveSpeed) / (Math.PI * 2)) * F.pixelFrames) % F.pixelFrames;
  const { img, rx, ry } = tailPicture(t, step, Math.round(trail * (F.pixelTrailSteps - 1)));
  const rows = Math.min(img.height, Math.round(ry + ground * TAIL_PX)), smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, img.width, rows, -rx / TAIL_PX, -ry / TAIL_PX, img.width / TAIL_PX, rows / TAIL_PX);
  ctx.imageSmoothingEnabled = smooth;
}
