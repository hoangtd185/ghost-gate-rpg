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

  it('the nine tails sway with time, close while running and open again', async () => {
    const r = await E(`(() => { const p = __game().player, now = performance.now, face = p.facing;
      __game().ch.equip.outfit = { uid: 'o9', id: 'out_fox', qty: 1, r: 0, b: {} }; p.refreshLook(); p.facing = 1;
      const [ax, ay] = p.sheet.tail[0];
      const draw = (ms, vx) => { // the picture (hash) and how wide the fan opens around the root of the tails (radians)
        const c = document.createElement('canvas'); c.width = 240; c.height = 200; const x = c.getContext('2d');
        performance.now = () => ms; p.vx = vx; p.drawTails(x, 90, 60, 0);
        const d = x.getImageData(0, 0, 240, 200).data; let hash = 7, lo = 9, hi = -9;
        for (let i = 3; i < d.length; i += 4) { hash = (hash * 31 + d[i] + d[i - 1]) >>> 0; if (d[i] < 200) continue;
          const at = (i - 3) / 4, dx = (at % 240) - 90 - ax, dy = 60 + ay - Math.floor(at / 240); if (Math.hypot(dx, dy) < 18) continue;
          let a = Math.atan2(dy, dx); if (a < -Math.PI / 2) a += Math.PI * 2; lo = Math.min(lo, a); hi = Math.max(hi, a); }
        return { hash, fan: hi - lo };
      };
      const many = (vx, n) => { let last; for (let i = 0; i < n; i++) last = draw(1000, vx); return last.fan; };
      p.tailTrail = 0; // set once: from here on only the speed moves it
      try { return { sway: [draw(1000, 0).hash, draw(2000, 0).hash], still: many(0, 3), start: many(190, 3), run: many(190, 40), rest: many(0, 60) }; }
      finally { performance.now = now; p.vx = 0; p.facing = face; } })()`);
    assert.notEqual(r.sway[0], r.sway[1], 'moves with time');
    assert.ok(r.run < r.still - 0.25, `running narrows the fan: ${JSON.stringify(r)}`);
    assert.ok(r.start > r.run + 0.05, `little by little: ${JSON.stringify(r)}`);
    assert.ok(Math.abs(r.rest - r.still) < 0.02, `and it opens again: ${JSON.stringify(r)}`);
  });

  it('no errors on the page', () => assert.deepEqual(errors, []));
});
