// Pixel art characters: the packed data unpacks, and every accessory in the game has art to wear
import test from 'node:test';
import assert from 'node:assert/strict';
import { unpackPixels } from '../../client/src/gfx/humanoid/pixelart.js';
import { TAOIST_ART } from '../../client/src/gfx/humanoid/art/taoist.js';
import { SWORDSMAN_ART } from '../../client/src/gfx/humanoid/art/swordsman.js';
import { ASSASSIN_ART } from '../../client/src/gfx/humanoid/art/assassin.js';
import { GEAR_ART } from '../../client/src/gfx/humanoid/art/gear.js';
import { ITEMS } from '../../shared/data/items.js';

for (const [name, A] of Object.entries({ taoist: TAOIST_ART, swordsman: SWORDSMAN_ART, assassin: ASSASSIN_ART })) test(`${name} frames unpack to the exact size with known colours only`, () => {
  const px = unpackPixels(A.px, A.w * A.h * A.count);
  const colors = Object.values(A.pal).join(' ').split(' ').length;
  assert.ok(px.every((n) => n <= colors));
  for (let f = 0; f < A.count; f++) assert.ok(px.subarray(f * A.w * A.h, (f + 1) * A.w * A.h).some((n) => n), `frame ${f} is not empty`);
  assert.equal(A.anchors.length, A.count);
  for (const list of Object.values(A.frames)) assert.ok(list.every((f) => f < A.count));
});

test('accessories unpack, and every hat and crown in the items has art', () => {
  for (const [id, g] of Object.entries(GEAR_ART)) {
    const px = unpackPixels(g.px, g.w * g.h);
    assert.ok(px.some((n) => n) && px.every((n) => n <= g.pal.split(' ').length), id);
  }
  for (const [id, it] of Object.entries(ITEMS)) {
    if (it.slot === 'hat') assert.ok(GEAR_ART[it.look], `${id}: ${it.look}`);
    if (it.slot === 'outfit' && it.look.crown) assert.ok(GEAR_ART[it.look.crown.art || it.look.crown.kind], `${id}: ${it.look.crown.kind}`);
  }
});
