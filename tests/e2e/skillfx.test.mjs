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

  if (cls === 'assassin') it('the dash trail reaches the spot where the dash ends, then stays there', async () => {
    for (const dir of [1, -1]) {
      const got = await page.evaluate(async (dir) => {
        const w = __game(), p = w.player, frame = () => new Promise(requestAnimationFrame);
        w.spawnGroups = []; w.monsters = []; w.effects = []; p.x = 700; p.vx = 0; p.dashT = 0; p.atkT = 0; p.facing = dir; p.cooldowns = {}; w.ch.mp = 9999;
        w.castSkill(2);
        const trail = w.effects.find((e) => e.kind === 'afterimage').data;
        for (let i = 0; i < 120 && p.dashT > 0; i++) await frame();
        await frame(); await frame();
        const end = p.cx, x1 = trail.x1;
        p.x += 40; await frame(); await frame();
        return { moved: Math.abs(end - trail.x0), gap: Math.abs(x1 - end), later: trail.x1 - x1 };
      }, dir);
      assert.ok(got.moved > 30, `dashed: ${JSON.stringify(got)}`);
      assert.ok(got.gap < 0.01 && got.later === 0, `${dir > 0 ? 'right' : 'left'}: ${JSON.stringify(got)}`);
    }
  });

  if (cls === 'assassin') it('the dash trail ends at the dash even when several steps run between two drawings', async () => {
    const got = await page.evaluate(async () => {
      const w = __game(), p = w.player, held = { isDown: (a) => a === 'right', wasPressed: () => false, sprint: null };
      w.spawnGroups = []; w.monsters = []; w.effects = []; p.x = 700; p.vx = 0; p.dashT = 0; p.atkT = 0; p.facing = 1; p.cooldowns = {}; w.ch.mp = 9999;
      w.castSkill(2);
      const trail = w.effects.find((e) => e.kind === 'afterimage').data;
      while (p.dashT > 0) w.update(1 / 60, held);
      const end = p.cx;
      for (let i = 0; i < 6; i++) w.update(1 / 60, held); // one slow frame: the player already walks on
      const walked = p.cx - end;
      await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame);
      return { walked, gap: trail.x1 - end };
    });
    assert.ok(got.walked > 2, JSON.stringify(got)); assert.ok(Math.abs(got.gap) < 0.01, JSON.stringify(got));
  });

  it('no errors on the page', () => assert.deepEqual(errors, []));
});
