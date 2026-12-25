// Skill effects drawn as pixel art (gfx/skillfx.js, gfx/skillshots.js): every skill shows its own effect, both ways.
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, newPage, openGame, shot } from './helpers.mjs';

// What each skill (in slot order) must put on the screen
const EXPECT = {
  swordsman: ['fx:slash', 'fx:slash', 'shot:wave', 'fx:bell'],
  taoist: ['shot:talisman', 'fx:lightning', 'shot:fire', 'shot:thunderorb'],
  assassin: ['shot:dart', 'shot:dart', 'fx:afterimage', 'zone'],
};

for (const [cls, expected] of Object.entries(EXPECT)) describe(`skill effects of the ${cls}`, { timeout: 90_000 }, () => {
  let browser, page, errors;
  before(async () => {
    browser = await launch();
    ({ page, errors } = await newPage(browser));
    await openGame(page, cls, 'Chiêu');
    await page.evaluate("(() => { const w = __game(); w.player.invuln = 1e9; w.giveExp(60000); w.loadMap('forest', 700); w.bots.update = () => {}; w.bots.list = []; })()");
    await page.waitForTimeout(500);
  });
  after(() => browser?.close());

  expected.forEach((want, slot) => it(`skill ${slot + 1} shows ${want}`, async () => {
    for (const dir of [1, -1]) {
      const got = await page.evaluate(async ([slot, dir]) => {
        const w = __game(), p = w.player, M = window.__Monster;
        w.spawnGroups = []; w.projs = []; w.effects = []; w.zones = []; w.timers = [];
        p.x = 700; p.vx = 0; p.dashT = 0; p.atkT = 0; p.facing = dir; p.cooldowns = {}; w.ch.mp = 9999;
        w.monsters = [new M('fox', 700 + dir * 60, p.y + p.h, [700 + dir * 60 - 1, 700 + dir * 60 + 1])]; w.monsters[0].hp = w.monsters[0].maxHp = 1e9;
        w.castSkill(slot);
        const seen = new Set();
        for (let i = 0; i < 20; i++) {
          await new Promise(requestAnimationFrame);
          w.effects.forEach((e) => seen.add('fx:' + e.kind)); w.projs.forEach((q) => seen.add('shot:' + q.kind)); if (w.zones.length) seen.add('zone');
        }
        return [...seen];
      }, [slot, dir]);
      assert.ok(got.includes(want), `${dir > 0 ? 'right' : 'left'}: ${got}`);
      await shot(page, `skill-${cls}-${slot + 1}${dir > 0 ? '' : '-left'}.png`);
    }
  }));

  it('no errors on the page', () => assert.deepEqual(errors, []));
});
