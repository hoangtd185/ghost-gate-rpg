// Classes drawn from pixel art (Swordsman, Taoist, Assassin): own sheet with a three-step strike, recoloured and dressed by the equipment.
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, newPage, openGame, shot } from './helpers.mjs';

for (const cls of ['taoist', 'swordsman', 'assassin']) describe(`pixel art ${cls}`, { timeout: 60_000 }, () => {
  let browser, page, errors;
  const E = (js) => page.evaluate(js);
  const pixels = () => E("(() => { const s = __game().player.sheet; return s.img.getContext('2d').getImageData(0, 0, s.fw * s.s, s.fh * s.s).data.reduce((h, v) => (h * 31 + v) >>> 0, 7); })()");

  before(async () => {
    browser = await launch();
    ({ page, errors } = await newPage(browser));
    await openGame(page, cls, 'Pixel');
    await E('(() => { const w = __game(); w.player.invuln = 1e9; w.monsters.length = 0; })()');
  });
  after(() => browser?.close());

  it('the strike goes through wind-up, swing and full reach', async () => {
    const seen = await E("(() => { const p = __game().player; p.anim = 'atk'; p.atkDur = 0.4; const out = [0.39, 0.25, 0.1, 0].map((t) => { p.atkT = t; return p.frameIndex(); }); p.atkT = 0; p.anim = 'idle'; return out; })()");
    assert.deepEqual(seen, [10, 20, 11, 11]);
  });

  it('armour, hats and outfits change the drawing', async () => {
    const seen = new Set([await pixels()]);
    for (const [slot, id] of [['armor', 'arm_chain'], ['hat', 'hat_straw'], ['outfit', 'out_white_fox'], ['outfit', 'out_blood_moon']]) {
      await page.evaluate(([slot, id]) => { const w = __game(); w.ch.equip[slot] = { uid: slot + id, id, qty: 1, r: 0, b: {} }; w.player.refreshLook(); }, [slot, id]);
      seen.add(await pixels());
    }
    assert.equal(seen.size, 5);
    await shot(page, `pixelart-${cls}.png`);
  });

  it('no errors on the page', () => assert.deepEqual(errors, []));
});
