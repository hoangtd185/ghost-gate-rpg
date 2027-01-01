// Humanoid characters (player, bots, NPCs): drawn with curves, with outlines and shading.
// Chibi proportions: big head, big anime eyes, wide-sleeved crossed-collar robe. Facing right.
import { GAME } from '../../../shared/config.js';
import { makeSheet, makeHi, shade, rgba, paint, shadeIn, ellipse, rrect, radial, linear, OUTLINE } from './draw.js';
import { HUM_W, HUM_H, HUM_FEET, SIDE, TOP, POSES, HUM_FRAMES, walkSwing } from './humanoid/frames.js';
import { drawLeg, armJoints, drawArm, drawWeapon, faceShape, drawEye, drawBackHair, drawFrontHair, drawHat } from './humanoid/parts.js';
import { drawCape, drawTail, drawNineTails, drawSash, drawPattern, drawFur, drawShoulder, drawHood, drawEars, drawCrown, drawHalfMask } from './humanoid/outfit.js';
import { hasPixelArt, pixelArtSheet } from './humanoid/pixelart.js';
export { HUM_W, HUM_H, HUM_FEET, HUM_FRAMES, capeAnchor, tailAnchor, walkSwing } from './humanoid/frames.js';
export { drawNineTails } from './humanoid/outfit.js';

// Chibi head size: everything of the head (hair, face, eyes, hat) is drawn at HEAD_K times its size, around the chin
const HEAD_K = 1.06;
function headScaled(ctx, hcx, hcy, fn) {
  ctx.save();
  ctx.translate(hcx, hcy + 9); ctx.scale(HEAD_K, HEAD_K); ctx.translate(-hcx, -(hcy + 9));
  fn();
  ctx.restore();
}

function drawBody(ctx, x, y, look, hemSwing) {
  const robe = look.robe, trim = look.trim;
  const inner = look.inner || shade(robe, -0.38);
  const sw = hemSwing;
  // ankle-length robe, flaring wide at the hem, the flaps swaying with each step
  const p = new Path2D();
  p.moveTo(x - 3.2, y - 1.2);
  p.quadraticCurveTo(x - 6.2, y - 0.6, x - 6, y + 3);
  p.lineTo(x - 5.2, y + 9);
  p.bezierCurveTo(x - 7.5, y + 13, x - 10 - sw * 0.4, y + 18, x - 10.8 - sw, y + 20.0);
  p.quadraticCurveTo(x - 5, y + 21.2, x + 0.5, y + 20.6);
  p.quadraticCurveTo(x + 6, y + 21.2, x + 11.4 + sw, y + 19.4);
  p.bezierCurveTo(x + 10.4 + sw * 0.4, y + 17.5, x + 8, y + 13, x + 5.6, y + 9);
  p.lineTo(x + 6, y + 3);
  p.quadraticCurveTo(x + 6.2, y - 0.6, x + 3.2, y - 1.2);
  p.closePath();
  paint(ctx, p, linear(ctx, x - 11, 0, x + 11, 0, [[0, shade(robe, -0.2)], [0.55, robe], [1, shade(robe, 0.15)]]), OUTLINE, 1);
  ctx.save(); ctx.clip(p);
  // vertical pleats down the front of the skirt
  ctx.strokeStyle = rgba(shade(robe, -0.5), 0.4); ctx.lineWidth = 0.6;
  for (const d of [-4.2, -1.4, 1.6, 4.4]) { ctx.beginPath(); ctx.moveTo(x + d * 0.9, y + 10.5); ctx.quadraticCurveTo(x + d * 1.25, y + 17, x + d * 1.6 + (d > 0 ? sw : -sw * 0.4), y + 20.4); ctx.stroke(); }
  // cloth folds
  ctx.strokeStyle = rgba(shade(robe, -0.5), 0.55); ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.moveTo(x - 2.5, y + 11); ctx.bezierCurveTo(x - 3.2, y + 15, x - 4.5 - sw * 0.4, y + 19, x - 5.2 - sw * 0.6, y + 20.4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 0.8, y + 11.5); ctx.quadraticCurveTo(x + 0.6, y + 17, x + 0.4 + sw * 0.3, y + 20.4); ctx.stroke();
  ctx.strokeStyle = rgba('#ffffff', 0.16); ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x - 5.4, y + 11); ctx.quadraticCurveTo(x - 7.5, y + 17, x - 9 - sw * 0.7, y + 19.4); ctx.stroke();
  // collar: a V of trim meeting at the chest, over the light under-robe
  ctx.fillStyle = '#f4ecdc';
  ctx.beginPath(); ctx.moveTo(x - 2.8, y - 1.5); ctx.lineTo(x + 2.8, y - 1.5); ctx.lineTo(x + 0.3, y + 4.2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = trim; ctx.lineWidth = 1.7;
  ctx.beginPath(); ctx.moveTo(x - 3.5, y - 1.7); ctx.quadraticCurveTo(x - 1.2, y + 2.4, x + 0.3, y + 6.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 3.6, y - 1.7); ctx.quadraticCurveTo(x + 1.8, y + 2.4, x + 0.3, y + 6.6); ctx.stroke();
  // hem trim
  ctx.strokeStyle = trim; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x - 11 - sw, y + 19.8); ctx.quadraticCurveTo(x - 5, y + 21.0, x + 0.5, y + 20.4); ctx.quadraticCurveTo(x + 6, y + 21.0, x + 11.6 + sw, y + 19.2); ctx.stroke();
  if (look.pattern) drawPattern(ctx, x, y, look.pattern, sw);
  if (look.apron) {
    ctx.fillStyle = '#4a3424';
    ctx.beginPath(); ctx.moveTo(x - 2.5, y + 5); ctx.lineTo(x + 6, y + 5); ctx.lineTo(x + 8 + sw, y + 19.4); ctx.lineTo(x - 3.5, y + 20.4); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // belt + sash ties
  paint(ctx, rrect(x - 6.4, y + 6.8, 12.8, 2.9, 1.2), shade(trim, -0.1), OUTLINE, 0.8);
  const tail = new Path2D();
  tail.moveTo(x + 0.2, y + 9); tail.bezierCurveTo(x + 1.2 + sw * 0.5, y + 13, x + 0.0 + sw * 0.8, y + 16, x + 0.2 + sw, y + 18.5);
  tail.lineTo(x + 2.2 + sw, y + 18.2); tail.bezierCurveTo(x + 2.0 + sw * 0.8, y + 15.5, x + 3.2 + sw * 0.5, y + 12.5, x + 2.2, y + 9); tail.closePath();
  paint(ctx, tail, trim, OUTLINE, 0.7);
  paint(ctx, ellipse(x + 1.3, y + 8.3, 2.3, 2.1), shade(trim, 0.12), OUTLINE, 0.8);
  paint(ctx, ellipse(x + 0.8, y + 7.6, 0.8, 0.6), rgba('#ffffff', 0.45), null);
}

export function drawHumanoid(ctx, look, f) {
  const P = POSES[f];
  const b = P.bob, l = P.lean;
  const skin = look.skin || '#f8d8bc';
  const pants = look.pants || '#2a2a33';
  // shoes: dark, but never so dark that they vanish against the pants and the ground shadow
  const pn = parseInt(pants.slice(1, 7), 16), lum = (((pn >> 16) & 255) + ((pn >> 8) & 255) + (pn & 255)) / 765;
  const boot = look.boots || (lum < 0.28 ? '#4a362c' : shade(pants, -0.3)); // an outfit can bring its own shoes
  const hand = look.gloves || skin; // ... and gloves
  const robe = look.robe, trim = look.trim;
  const hipY = 41 + b;
  const bodyX = 24.5 + l * 0.6, bodyY = 27.5 + b;
  const hcx = 25 + l, hcy = 16.6 + b;
  const iris = look.eye || '#5a3424';
  ctx.translate(SIDE, TOP);
  // shadow under the feet
  ctx.fillStyle = rgba('#000000', 0.28);
  ctx.beginPath(); ctx.ellipse(24.5, HUM_FEET - TOP + 0.4, 9, 1.8, 0, 0, Math.PI * 2); ctx.fill();
  const sw = walkSwing(f);
  // outfit parts behind the body: cape, silk sash, tail
  if (look.cape) drawCape(ctx, bodyX, bodyY, look.cape, sw);
  if (look.sash) drawSash(ctx, bodyX, bodyY, look.sash, sw, b);
  if (look.tail) drawTail(ctx, bodyX, bodyY + 4, look.tail, sw);
  if (look.tails) drawNineTails(ctx, bodyX, bodyY + 4, look.tails, sw);
  // back hair + back arm + legs
  // upper body pitched forward around the hips (run); legs stay upright
  const pitch = () => { if (P.tilt) { ctx.translate(bodyX, hipY); ctx.rotate(P.tilt); ctx.translate(-bodyX, -hipY); } };
  ctx.save(); pitch();
  if (!look.hood) headScaled(ctx, hcx, hcy, () => drawBackHair(ctx, look.hairStyle, look.hair, hcx, hcy));
  // the far arm hangs out past the torso so both arms show (the body is turned a little, not seen from the side)
  drawArm(ctx, bodyX - 5.4, bodyY + 1.2, P.b1, P.b2, robe, trim, hand, true);
  if (look.shoulder) drawShoulder(ctx, bodyX - 5.4, bodyY + 1.4, look.shoulder, true);
  ctx.restore();
  // standing still: legs apart, toes pointing outward (relaxed stance, seen a little from the front)
  const stand = !!P.stand;
  drawLeg(ctx, (stand ? 21.7 : 22.3) + l * 0.3, hipY, P.lb, shade(pants, -0.15), boot, P.fold, stand ? -1 : 0);
  drawLeg(ctx, (stand ? 27.3 : 26.6) + l * 0.3, hipY, P.lf, pants, boot, P.fold, stand ? 1 : 0);
  ctx.save(); pitch();
  // torso
  drawBody(ctx, bodyX, bodyY, look, sw);
  if (look.fur) drawFur(ctx, bodyX + 0.5, bodyY - 1, look.fur);
  // front arm + weapon: drawn behind the head when raised high, otherwise in front of the body
  const sx = bodyX + 5, sy = bodyY + 1.2;
  const armUp = P.a1 < -1.2;
  const frontArm = () => {
    const J = armJoints(sx, sy, P.a1, P.a2);
    // sword/darts are drawn behind the hand so the hand grips the hilt; same for the staff
    if (look.weapon) drawWeapon(ctx, look.weapon, look.weaponColor || '#c9ced6', J.hx, J.hy, look.weapon === 'staff' ? P.sd : P.wd);
    drawArm(ctx, sx, sy, P.a1, P.a2, robe, trim, hand, false);
    if (look.shoulder) drawShoulder(ctx, sx + 0.8, sy - 1.2, look.shoulder, false);
    // thumb wrapped over the grip
    paint(ctx, ellipse(J.hx + 0.6, J.hy - 0.9, 0.9, 0.8), hand, OUTLINE, 0.6);
  };
  if (armUp) frontArm();
  headScaled(ctx, hcx, hcy, () => {
    // chin shadow on the collar (no separate neck, to keep it simple)
    ctx.fillStyle = rgba('#000000', 0.18);
    ctx.beginPath(); ctx.ellipse(hcx + 1.5, hcy + 9.6, 5, 1.6, 0, 0, Math.PI * 2); ctx.fill();
    const face = faceShape(hcx, hcy);
    paint(ctx, face, radial(ctx, hcx + 2, hcy - 1, 2, 12, [[0, shade(skin, 0.08)], [1, skin]]), OUTLINE, 1.05);
    shadeIn(ctx, face, ellipse(hcx - 9, hcy + 2, 4, 9), rgba(shade(skin, -0.4), 0.25));
    // rosy cheeks
    for (const [bx, r] of [[hcx - 5.4, 2.6], [hcx + 5.8, 2.4]]) {
      ctx.fillStyle = radial(ctx, bx, hcy + 5.2, 0.2, r, [[0, 'rgba(255,125,140,0.6)'], [1, 'rgba(255,125,140,0)']]);
      ctx.fillRect(bx - r, hcy + 5.2 - r, r * 2, r * 2);
    }
    // eyes, eyebrows, mouth
    const ey = hcy + 1.4;
    drawEye(ctx, hcx - 3.5, ey, 0.95, iris, P.eye);
    drawEye(ctx, hcx + 4.2, ey, 1, iris, P.eye);
    ctx.save(); ctx.translate(-0.9, 0);
    ctx.strokeStyle = shade(look.hair, -0.1); ctx.lineWidth = 0.75;
    const browY = P.eye === 'focus' ? ey - 4.3 : ey - 5.3;
    const knit = P.eye === 'focus' ? 0.8 : 0;
    ctx.beginPath(); ctx.moveTo(hcx - 4.4, browY + 0.3); ctx.quadraticCurveTo(hcx - 2.6, browY - 0.5, hcx - 0.8, browY + knit); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hcx + 2.8, browY + knit); ctx.quadraticCurveTo(hcx + 4.8, browY - 0.6, hcx + 7, browY + 0.2); ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.translate(-2.95, 0);
    ctx.strokeStyle = shade(skin, -0.5); ctx.lineWidth = 0.7;
    ctx.beginPath();
    if (P.eye === 'hurt') { ctx.ellipse(hcx + 3.3, hcy + 6.8, 0.9, 1.1, 0, 0, Math.PI * 2); ctx.fillStyle = '#8a2a32'; ctx.fill(); }
    else if (P.eye === 'focus') { ctx.moveTo(hcx + 2.4, hcy + 6.8); ctx.lineTo(hcx + 4.2, hcy + 6.6); ctx.stroke(); }
    else { ctx.moveTo(hcx + 2.3, hcy + 6.3); ctx.quadraticCurveTo(hcx + 3.3, hcy + 7.3, hcx + 4.3, hcy + 6.3); ctx.stroke(); }
    ctx.restore();
    // tiny nose
    ctx.fillStyle = rgba(shade(skin, -0.4), 0.5); ctx.beginPath(); ctx.ellipse(hcx + 0.4, hcy + 4.4, 0.4, 0.28, 0, 0, Math.PI * 2); ctx.fill();
    if (look.hairStyle === 2) { // face mask
      ctx.save(); ctx.translate(-2.4, 0); // the face is centred now
      const m = new Path2D();
      m.moveTo(hcx - 5, hcy + 3.2); m.quadraticCurveTo(hcx + 3, hcy + 2.4, hcx + 9.9, hcy + 2.6);
      m.bezierCurveTo(hcx + 9.8, hcy + 6, hcx + 6.5, hcy + 9.4, hcx + 2.4, hcy + 9.6); m.quadraticCurveTo(hcx - 3, hcy + 9.4, hcx - 5, hcy + 3.2); m.closePath();
      paint(ctx, m, linear(ctx, 0, hcy + 2, 0, hcy + 10, [[0, shade(look.hair, 0.2)], [1, look.hair]]), OUTLINE, 0.9);
      ctx.restore();
    }
    if (look.beard) {
      ctx.save(); ctx.translate(-2.4, 0);
      const bd = new Path2D();
      bd.moveTo(hcx - 2, hcy + 5); bd.quadraticCurveTo(hcx + 4, hcy + 4.5, hcx + 9, hcy + 4);
      bd.quadraticCurveTo(hcx + 8, hcy + 12, hcx + 4, hcy + 17); bd.quadraticCurveTo(hcx + 2, hcy + 12, hcx - 2, hcy + 5); bd.closePath();
      paint(ctx, bd, linear(ctx, 0, hcy + 4, 0, hcy + 17, [[0, look.hair], [1, shade(look.hair, -0.15)]]), OUTLINE, 0.9);
      ctx.strokeStyle = shade(look.hair, -0.1); ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(hcx + 1, hcy + 4.5); ctx.quadraticCurveTo(hcx + 3.5, hcy + 3.8, hcx + 6, hcy + 4.6); ctx.stroke();
      ctx.restore();
    }
    if (look.halfmask) drawHalfMask(ctx, hcx, hcy);
    if (look.hood) drawHood(ctx, hcx, hcy, look.hood);
    else {
      drawFrontHair(ctx, look.hairStyle, look.hair, hcx, hcy);
      if (look.ears) drawEars(ctx, hcx, hcy, look.ears, false);
    }
    if (look.crown) drawCrown(ctx, hcx, hcy, look.crown);
    else if (look.hat && !look.hood) drawHat(ctx, look.hat, look.hatColor || '#2a2a3a', hcx, hcy);
  });
  if (!armUp) frontArm();
  ctx.restore();
}

const humCache = new Map();
const INK = 0.4; // thickness of the bold outer outline around the whole character (logical units)

// Adds a bold dark line around the silhouette of every frame (like inked art), under the drawn character
function inked(sheet) {
  const { img, fw, fh, s } = sheet, W = img.width, H = img.height;
  const sil = makeHi(img.width / s, img.height / s, s);
  sil.ctx.setTransform(1, 0, 0, 1, 0, 0);
  sil.ctx.drawImage(img, 0, 0);
  sil.ctx.globalCompositeOperation = 'source-in';
  sil.ctx.fillStyle = '#2e1c1a'; sil.ctx.fillRect(0, 0, W, H);
  const out = makeHi(img.width / s, img.height / s, s);
  const o = out.ctx; o.setTransform(1, 0, 0, 1, 0, 0);
  const frames = Math.round(W / (fw * s)), r = INK * s;
  for (let f = 0; f < frames; f++) {
    o.save(); o.beginPath(); o.rect(f * fw * s, 0, fw * s, fh * s); o.clip();
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; o.drawImage(sil.c, Math.cos(a) * r, Math.sin(a) * r); }
    o.restore();
  }
  o.drawImage(img, 0, 0);
  return { ...sheet, img: out.c };
}

// Pixel art version of a sheet: shrink to one pixel per drawn unit, drop the soft edges, use fewer colours and add a
// one pixel dark outline around each frame's silhouette
function pixelated(sheet) {
  const { img, fw, fh, s } = sheet, PX = GAME.gfx;
  const k = PX.pixelsPerUnit, W = Math.round(img.width / s * k), H = Math.round(img.height / s * k);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] < PX.pixelAlpha) { p[i + 3] = 0; continue; }
    p[i + 3] = 255;
    for (let k = 0; k < 3; k++) p[i + k] = Math.min(255, Math.round(p[i + k] / PX.pixelStep) * PX.pixelStep);
  }
  const out = x.createImageData(W, H), q = out.data;
  q.set(p);
  const on = (px, py) => px >= 0 && py >= 0 && px < W && py < H && p[(py * W + px) * 4 + 3] === 255;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const i = (py * W + px) * 4;
    if (p[i + 3] === 255) continue;
    const fx = px % (fw * k); // stay inside the frame
    if ((fx > 0 && on(px - 1, py)) || (fx < fw * k - 1 && on(px + 1, py)) || on(px, py - 1) || on(px, py + 1)) { q[i] = 0x2e; q[i + 1] = 0x1c; q[i + 2] = 0x1a; q[i + 3] = 255; }
  }
  x.putImageData(out, 0, 0);
  return { ...sheet, img: c, s: k, pixel: true };
}

export function humanoidSheet(look) {
  const key = JSON.stringify(look);
  if (!humCache.has(key) && hasPixelArt(look)) humCache.set(key, pixelArtSheet(look));
  if (!humCache.has(key)) {
    const hi = makeSheet(HUM_W, HUM_H, POSES.length, (ctx, i) => drawHumanoid(ctx, look, i), HUM_FRAMES);
    humCache.set(key, GAME.gfx.pixelCharacters ? pixelated(hi) : inked(hi));
  }
  return humCache.get(key);
}
