// Characters made from pixel art (look.art = a key of PIXEL_ARTS) instead of curves. The art is stored in humanoid/art/*.js
// as indexed pixels, so there are still no image files. Every palette colour belongs to a part (robe, trim, hair, staff…):
// parts are recoloured from the look, hidden under hoods and hats, or drawn again over an accessory.
//
// Data format: px = frames one below the other, one byte per pixel (0 = empty, n = colour n), packed as text.
//   control character < 36: that many + 1 literal pixels follow; else a copy: length (control + 1 char), distance (3 chars)
import { makeCanvas } from '../draw.js';
import { drawPattern } from './outfit.js';
import { TAOIST_ART } from './art/taoist.js';
import { SWORDSMAN_ART } from './art/swordsman.js';
import { ASSASSIN_ART } from './art/assassin.js';
import { GEAR_ART } from './art/gear.js';

const PIXEL_ARTS = { taoist: TAOIST_ART, swordsman: SWORDSMAN_ART, assassin: ASSASSIN_ART };
const PX_CHARS = Array.from({ length: 92 }, (_, i) => String.fromCharCode(35 + i)).filter((c) => !'\\`<>$&\'"'.includes(c)).slice(0, 80);
const PX_CODE = new Map(PX_CHARS.map((c, i) => [c, i]));

export function unpackPixels(text, size) {
  const out = new Uint8Array(size), at = (i) => PX_CODE.get(text[i]);
  let n = 0, i = 0;
  while (i < text.length) {
    const c = at(i++);
    if (c < 36) { for (let k = 0; k <= c; k++) out[n++] = at(i++); continue; }
    const len = (c - 36) * 80 + at(i), dist = at(i + 1) * 6400 + at(i + 2) * 80 + at(i + 3);
    i += 4;
    for (let k = 0; k < len; k++, n++) out[n] = out[n - dist];
  }
  return out;
}

const hexRgb = (h) => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const lumOf = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;

// The shades of a part moved to another colour: darker and lighter steps keep their distance to the main shade
function recolored(shades, main, hex) {
  let to = hexRgb(hex);
  const pale = lumOf(to) > 205; // near-white cloth: soft bluish shadows, or its shades would melt into plain white
  const l0 = pale ? Math.max(...shades.map(lumOf)) : lumOf(main);
  if (lumOf(to) < 60) to = to.map((v) => v + (255 - v) * 0.13); // very dark cloth still needs visible folds
  return shades.map((c) => {
    const t = lumOf(c) / l0;
    if (pale && t > 0.38) { const k = (1 - t) * 0.42; return [to[0] * (1 - k * 1.15), to[1] * (1 - k), to[2] * (1 - k * 0.7)].map(Math.round); }
    return to.map((v) => Math.round(t <= 1 ? v * t : v + (255 - v) * Math.min(0.6, (t - 1) * 0.7)));
  });
}

const unpacked = new Map();
function unpackedArt(key) {
  if (!unpacked.has(key)) {
    const A = PIXEL_ARTS[key], colors = [[0, 0, 0]], part = [''];
    for (const [name, list] of Object.entries(A.pal)) for (const h of list.split(' ')) { colors.push(hexRgb(h)); part.push(name); }
    unpacked.set(key, { colors, part, px: unpackPixels(A.px, A.w * A.h * A.count) });
  }
  return unpacked.get(key);
}
function unpackedGear(name) {
  if (!unpacked.has('gear ' + name)) {
    const G = GEAR_ART[name], colors = [[0, 0, 0]], main = [false];
    for (const h of G.pal.split(' ')) { colors.push(hexRgb(h)); main.push(h.endsWith('*')); }
    const px = unpackPixels(G.px, G.w * G.h);
    unpacked.set('gear ' + name, { ...G, colors, main, px });
  }
  return unpacked.get('gear ' + name);
}

// A piece of gear as a small canvas, in its own colours
export function gearPixels(name) {
  const G = unpackedGear(name), { c, ctx } = makeCanvas(G.w, G.h), img = ctx.createImageData(G.w, G.h);
  G.px.forEach((n, i) => { if (n) img.data.set([...G.colors[n], 255], i * 4); });
  ctx.putImageData(img, 0, 0);
  return c;
}

// Gear with its main colour replaced
function tintedGear(name, hex) {
  const G = unpackedGear(name);
  if (!hex) return G;
  const own = G.colors.filter((_, i) => G.main[i]).sort((a, b) => lumOf(a) - lumOf(b));
  const next = recolored(G.colors, own[Math.floor(own.length * 0.7)], hex);
  return { ...G, colors: G.colors.map((c, i) => (G.main[i] ? next[i] : c)) };
}

// The fan of nine tails in the colours of look.tails: c for the fur, tip for the ends
export function tailGear(t) {
  const G = tintedGear('tails', t.c);
  if (!t.tip) return G;
  const tip = hexRgb(t.tip), top = Math.max(...G.colors.filter((_, i) => i && !G.main[i]).map(lumOf));
  return { ...G, colors: G.colors.map((c, i) => (!i || G.main[i] ? c : tip.map((v) => Math.round(v * (0.3 + (0.7 * lumOf(c)) / top))))) };
}

const HAT_GEAR = { band: 'band', conical: 'conical', helm: 'helm', daoist: 'daoist' };
const OVER_GEAR = new Set(['wood', 'metal', 'tassel', 'hand']); // held in front of everything
const HEAD_PARTS = new Set(['skin', 'face', 'hair']);

// Half mask over the left side of the face, relative to the head anchor; null where the face shows
const MASK_RED = [[74, 12, 24], [138, 22, 40], [196, 44, 58]], MASK_GOLD = [232, 190, 96];
function halfMaskColor(x, y) {
  const right = 29 - Math.max(0, y - 38) * 0.75, bottom = 47 - Math.max(0, x - 18) * 0.35;
  if (x > right || y < 25 || y > bottom) return null;
  if (((x - 20.5) / 6.2) ** 2 + ((y - 33) / 5) ** 2 < 1) return null;
  if (x > right - 1.6 || y > bottom - 1.4) return MASK_GOLD;
  if (((x - 20.5) / 7.4) ** 2 + ((y - 33) / 6.2) ** 2 < 1) return MASK_RED[0];
  if (y > 39 && Math.abs(x - 20) < 1.2) return MASK_GOLD; // a painted tear below the eye
  return MASK_RED[y < 29 || x < 16 ? 2 : 1];
}

export function hasPixelArt(look) { return !!PIXEL_ARTS[look.art]; }

export function pixelArtSheet(look) {
  const A = PIXEL_ARTS[look.art], { colors, part, px } = unpackedArt(look.art), { w, h } = A;
  // ---- colours of the parts ----
  const pal = colors.slice();
  const tint = (name, hex) => {
    const ids = part.map((p, i) => (p === name ? i : -1)).filter((i) => i > 0), shades = ids.map((i) => colors[i]);
    const use = name === 'robe' || name === 'trim' ? hexRgb((A.main || A.base)[name]) : shades.slice().sort((a, b) => lumOf(a) - lumOf(b))[Math.floor(shades.length * 0.6)];
    recolored(shades, use, hex).forEach((c, k) => { pal[ids[k]] = c; });
  };
  for (const name of ['robe', 'trim']) if (look[name] && look[name] !== A.base[name]) tint(name, look[name]);
  if (look.weaponColor) tint('metal', look.weaponColor);
  if (look.boots) { tint('boot', look.boots); if (A.pal.leather) tint('leather', look.boots); }
  if (look.gloves) tint('hand', look.gloves);
  // ---- accessories ----
  const under = [], body = [], top = [];
  if (look.sash) under.push(tintedGear('silk', look.sash));
  if (look.tail) under.push(tintedGear('tail', look.tail));
  if (look.tails) under.push(tailGear(look.tails)); // still picture for portraits; in the game: pixeltails.js
  if (look.fur) body.push(tintedGear('fur', look.fur));
  if (look.shoulder) body.push(tintedGear('shl', look.shoulder), tintedGear('shr', look.shoulder));
  const cover = look.hood ? tintedGear(look.hood.ghost ? 'ghost' : 'foxhood', look.hood.c) : !look.crown && HAT_GEAR[look.hat] ? tintedGear(HAT_GEAR[look.hat], look.hat === 'conical' ? null : look.hatColor) : null;
  if (cover) {
    top.push(cover);
    // the dark inside of a hood or helmet shows behind the face
    const lining = look.hood ? (look.hood.ghost ? 'ghostin' : 'foxhoodin') : look.hat === 'helm' ? 'helmin' : null;
    if (lining) under.push(tintedGear(lining, look.hood && look.hood.ghost ? look.hood.c : null));
  }
  if (look.ears && !look.hood) top.push(tintedGear('ears', look.ears));
  if (look.crown) top.push(tintedGear(look.crown.art || look.crown.kind)); // crowns keep the colours of their art

  const { c: cv, ctx } = makeCanvas(w * A.count, h), img = ctx.createImageData(cv.width, h), d = img.data;
  const set = (x, y, c) => { const i = (y * cv.width + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
  for (let f = 0; f < A.count; f++) {
    const an = A.anchors[f], x0 = f * w, base = f * w * h;
    const each = (fn) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = px[base + y * w + x]; if (n) fn(x, y, n, part[n]); } };
    const put = (g, inside) => {
      const gx = an[g.at[0] * 2] + g.at[1], gy = an[g.at[0] * 2 + 1] + g.at[2];
      for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
        const n = g.px[y * g.w + x], X = gx + x, Y = gy + y;
        if (n && X >= 0 && X < w && Y >= 0 && Y < A.ay && (!inside || inside(X, Y))) set(x0 + X, Y, g.colors[n]);
      }
    };
    // vector parts of outfits (robe patterns), drawn around the neck and turned into hard pixels
    const vector = (fn, only) => {
      const t = makeCanvas(w, h), k = A.s * 1.04;
      t.ctx.translate(an[6], an[7]); t.ctx.scale(k, k); fn(t.ctx);
      const q = t.ctx.getImageData(0, 0, w, h).data;
      for (let y = 0; y < A.ay; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4, a = q[i + 3] / 255;
        if (a < 0.3 || (only && part[px[base + y * w + x]] !== only)) continue;
        const o = ((y * cv.width) + x0 + x) * 4, m = only ? Math.max(a, 0.65) : 1;
        set(x0 + x, y, [0, 1, 2].map((c) => Math.round(q[i + c] * m + d[o + c] * (1 - m))));
      }
    };
    // ground shadow
    for (let y = -4; y <= 3; y++) for (let x = -26; x <= 26; x++) if ((x * x) / 676 + (y * y) / 14 <= 1) { const i = ((A.ay - 1 + y) * cv.width + x0 + A.ax + x) * 4; if (A.ay - 1 + y < h) d[i + 3] = 70; }
    under.forEach((g) => put(g));
    // hair that a hood or hat hides: everything outside the hood's outline, or above the hat
    const rows = new Map(), cols = new Map();
    if (cover) {
      const gx = an[0] + cover.at[1], gy = an[1] + cover.at[2];
      for (let y = 0; y < cover.h; y++) for (let x = 0; x < cover.w; x++) if (cover.px[y * cover.w + x]) {
        const r = rows.get(gy + y) || [999, -999]; r[0] = Math.min(r[0], gx + x); r[1] = Math.max(r[1], gx + x); rows.set(gy + y, r);
        if (!cols.has(gx + x)) cols.set(gx + x, gy + y);
      }
    }
    const hidden = (x, y, p) => {
      if (!cover) return !!look.crown && !!A.loosePin && p === 'pin';
      if (p === 'bun' || p === 'pin') return true;
      if (p === 'back') { // the loose hair: gone under a hood (except at the neck), free below a hat
        return look.hood ? !(x > an[0] - 2 && y > an[1] + 42 && y < an[1] + 60) : y < an[1] + 14;
      }
      if (p !== 'hair' && !(p === 'fix' && y < an[1] + 26 && x > an[0] - 6 && x < an[0] + 54)) return false; // fix: dark outline of the hair
      if (look.hood) { const r = rows.get(y); return r ? x < r[0] || x > r[1] : y < an[1] + 30; }
      return y < (cols.get(x) ?? an[1] + 16); // nothing sticks out above or beside the hat
    };
    each((x, y, n, p) => { if (!hidden(x, y, p)) set(x0 + x, y, pal[n]); });
    if (look.pattern) vector((c) => drawPattern(c, 0, 0, look.pattern, 0), 'robe');
    body.forEach((g) => put(g));
    if (look.halfmask) each((x, y, n, p) => { // lacquered half mask with a gold rim, only on the face; the eye stays visible
      const c = p === 'skin' || p === 'face' ? halfMaskColor(x - an[0], y - an[1]) : null;
      if (c) set(x0 + x, y, c);
    });
    if (body.length) each((x, y, n, p) => {
      if (hidden(x, y, p)) return;
      if (p === 'hair' || (p === 'back' && y < an[7]) || (!look.halfmask && HEAD_PARTS.has(p) && y < an[1] + 49)) set(x0 + x, y, pal[n]);
    });
    top.forEach((g) => put(g));
    if (body.length || top.length) each((x, y, n, p) => { if (OVER_GEAR.has(p)) set(x0 + x, y, pal[n]); });
  }
  ctx.putImageData(img, 0, 0);
  // ox / oy: where the sheet lies relative to a normal character frame (68 wide, feet at y = 60)
  return { img: cv, fw: w / A.s, fh: h / A.s, s: A.s, frames: A.frames, pixel: true, ox: 34.5 - A.ax / A.s, oy: 60 - A.ay / A.s, slotW: 68,
    neck: A.anchors.map((a) => [34.5 + (a[6] - A.ax) / A.s, 60 + (a[7] - 2 - A.ay) / A.s]),
    tail: A.anchors.map((a) => [34.5 + (a[8] - A.ax) / A.s, 60 + (a[9] - A.ay) / A.s]) };
}
