// Phone controls (ui/hud/touch.js, touch.css) with real multi-touch events in an emulated phone.
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, openGame, shot } from './helpers.mjs';

const SCREENS = { 'phone sideways': [844, 390], 'small phone sideways': [667, 375], 'phone upright': [390, 844] };

for (const [screen, [width, height]] of Object.entries(SCREENS)) describe(`touch controls: ${screen}`, { timeout: 120_000 }, () => {
  let browser, page, cdp; const errors = [];
  const E = (code) => page.evaluate(code);
  const at = (sel) => page.evaluate((s) => { const q = document.querySelector(s).getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; }, sel);
  const touch = (type, ...points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  const until = async (code, ms = 3000) => { for (let t = 0; t < ms; t += 50) { if (await E(code)) return true; await page.waitForTimeout(50); } return false; };

  before(async () => {
    browser = await launch();
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    await openGame(page, 'taoist', 'Chạm');
    cdp = await ctx.newCDPSession(page);
    await E("(() => { const w = __game(); w.player.invuln = 1e9; w.giveExp(60000); w.loadMap('forest', 700); w.spawnGroups = []; w.monsters = []; w.bots.update = () => {}; w.bots.list = []; w.ch.mp = 1e4; })()");
    await page.waitForTimeout(500);
  });
  after(() => browser?.close());

  it('every control is on the screen, big enough, and nothing lies over it', async () => {
    const bad = await page.evaluate(() => {
      const list = [...document.querySelectorAll('.tpad button, .tact button, .hud-bar .slot, .touch-top button')].filter((b) => b.getClientRects().length), out = [];
      if (list.length !== 14) out.push(`${list.length} controls`);
      for (const b of list) {
        const r = b.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2), name = b.textContent.trim() || b.dataset.pot;
        if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) out.push(`${name}: off the screen`);
        if (Math.min(r.width, r.height) < 36) out.push(`${name}: ${r.width} px`);
        if (!(top === b || b.contains(top) || (top.id === 'tPad' && b.closest('#tPad')))) out.push(`${name}: under ${top.className}`);
      }
      return out;
    });
    assert.deepEqual(bad, []);
    await shot(page, `touch-${width}.png`);
  });

  it('runs, jumps and attacks with two thumbs, and turns when the thumb slides', async () => {
    const right = { ...(await at('[data-k=right]')), id: 1 }, left = { ...(await at('[data-k=left]')), id: 1 };
    const x0 = await E('__game().player.x');
    await touch('touchStart', right);
    assert.ok(await until(`__game().player.x > ${x0 + 20}`), 'moves right');
    await touch('touchStart', right, { ...(await at('[data-k=jump]')), id: 2 });
    assert.ok(await until('!__game().player.onGround && __game().player.vx > 0'), 'jumps while running');
    await touch('touchEnd', right);
    await touch('touchStart', right, { ...(await at('[data-k=attack]')), id: 3 });
    assert.ok(await until('__game().player.atkT > 0'), 'attacks');
    await touch('touchEnd', right);
    for (let i = 1; i <= 6; i++) await touch('touchMove', { id: 1, y: right.y, x: right.x + ((left.x - right.x) * i) / 6 });
    assert.ok(await until('__game().player.vx < 0'), 'slides over to the left');
    await touch('touchEnd');
    assert.ok(await until('__game().player.vx === 0'), 'stops when the thumb is lifted');
  });

  it('skills and potions answer to a tap', async () => {
    await E('(() => { const w = __game(); w.ch.hp = 5; w.player.cooldowns = {}; w.projs = []; })()');
    const fire = await at('.hud-bar .skill[data-i="2"]'); await page.touchscreen.tap(fire.x, fire.y);
    assert.ok(await until("__game().projs.some((p) => p.kind === 'fire')"), 'fire dragon');
    const hp = await at('.hud-bar .pot[data-pot=hp]'); await page.touchscreen.tap(hp.x, hp.y);
    assert.ok(await until('__game().ch.hp > 30'), 'potion drunk');
  });

  it('the menu opens windows, which fit and close; chat opens its box', async () => {
    for (const win of ['inv', 'char', 'skill', 'quest', 'premium', 'sys']) {
      await page.tap('#tMenu'); await page.tap(`.hud-menu [data-win=${win}]`);
      assert.ok(await until(`!document.querySelector('#win').hidden && document.querySelector('#win').classList.contains('w-${win}')`), win);
      const r = await E("(() => { const r = document.querySelector('#win').getBoundingClientRect(); return [r.left, r.top, innerWidth - r.right, innerHeight - r.bottom]; })()");
      assert.ok(Math.min(...r) >= 0, `${win} fits: ${r}`);
      await page.tap('#win .x');
      assert.ok(await until("document.querySelector('#win').hidden"), `${win} closes`);
    }
    await page.tap('#tChat'); assert.ok(await E("document.activeElement.id === 'chatIn'"));
    await page.fill('#chatIn', 'chào cả nhà'); await page.press('#chatIn', 'Enter');
    assert.ok(await until("document.querySelector('#chatLog').textContent.includes('chào cả nhà') && !document.querySelector('.hud-chat.typing')"));
  });

  it('Enter on a keyboard opens the chat box too', async () => {
    await page.keyboard.press('Enter');
    assert.ok(await E("document.activeElement.id === 'chatIn' && document.querySelector('#chatIn').getClientRects().length > 0"));
    await page.keyboard.press('Escape'); assert.ok(await until("!document.querySelector('.hud-chat.typing')"));
  });

  it('a window that opens by itself closes the menu', async () => {
    await page.tap('#tMenu'); assert.ok(await E("document.querySelector('.hud-menu').getClientRects().length > 0"));
    await E("__ui().toggle('inv')");
    assert.ok(await until("document.querySelector('.hud-menu').getClientRects().length === 0"), 'menu gone');
    await page.tap('#win .x'); await page.waitForTimeout(100);
    assert.equal(await E("document.querySelector('.hud-menu').getClientRects().length"), 0, 'and it stays closed');
  });

  it('the menu fits narrow screens held sideways, and the two groups of controls never touch', async () => {
    for (const [w, h] of [[360, 320], [480, 320], [568, 320]]) {
      await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(200);
      const gap = await page.evaluate(() => Math.min(...[...document.querySelectorAll('.tact button, .hud-bar .slot')].filter((b) => b.getClientRects().length).map((b) => b.getBoundingClientRect().left)) - document.querySelector('#tPad').getBoundingClientRect().right);
      assert.ok(gap >= 4, `${w}x${h}: ${gap} px between the pad and the actions`);
      await page.tap('#tMenu');
      const bad = await page.evaluate(() => [...document.querySelectorAll('.hud-menu button')].filter((b) => b.getClientRects().length).filter((b) => {
        const r = b.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight || !b.contains(top);
      }).map((b) => b.textContent));
      const cols = await E("getComputedStyle(document.querySelector('.hud-menu')).gridTemplateColumns.split(' ').length");
      if (w === 360) await shot(page, `touch-menu-360-${width}.png`);
      await page.tap('#tMenu');
      assert.deepEqual({ size: [w, h], bad, cols }, { size: [w, h], bad: [], cols: 3 });
    }
    await page.setViewportSize({ width, height }); await page.waitForTimeout(200);
  });

  it('talking opens the dialogue without pressing anything in it or leaving the button stuck', async () => {
    await E("(() => { const w = __game(); w.loadMap('village'); const n = w.npcs.find((q) => q.id === 'elder'); w.player.x = n.x; })()");
    await page.waitForTimeout(700);
    const talk = await at('[data-k=interact]'); await touch('touchStart', { ...talk, id: 1 }); await page.waitForTimeout(120); await touch('touchEnd');
    assert.ok(await until("!document.querySelector('#win').hidden"), 'window open');
    await page.waitForTimeout(400);
    assert.ok(await E("!document.querySelector('#win').hidden && !document.querySelector('.tact .on')"));
    await shot(page, `touch-talk-${width}.png`);
  });

  it('a window that opens under the thumb stops the walk; the thumb moving on does nothing', async () => {
    await E("__game().loadMap('forest', 700)"); await page.waitForTimeout(300);
    if (await E("!document.querySelector('#win').hidden")) await page.tap('#win .x');
    const left = { ...(await at('[data-k=left]')), id: 1 };
    await touch('touchStart', left); assert.ok(await until('__game().player.vx < 0'), 'walks');
    await page.keyboard.press('i'); assert.ok(await until("!document.querySelector('#win').hidden"));
    assert.ok(await until('__game().player.vx === 0'), 'stopped while the thumb rests');
    await touch('touchMove', { ...left, x: left.x + 12 }); await page.waitForTimeout(150);
    assert.equal(await E('__game().player.vx'), 0, 'still stopped'); assert.equal(await E("document.querySelectorAll('.tpad .on').length"), 0);
    await touch('touchEnd'); await page.tap('#win .x');
  });

  it('dialogues stand on the bottom edge and fit; other windows are centred; the keyboard table can be opened', async () => {
    const box = () => E("(() => { const w = document.querySelector('#win'), r = w.getBoundingClientRect(); return { top: r.top, bottom: innerHeight - r.bottom, gap: parseFloat(getComputedStyle(w).bottom) }; })()");
    await page.tap('#tMenu'); await page.tap('.hud-menu [data-win=sys]'); await page.waitForTimeout(200);
    let r = await box(); assert.ok(Math.abs(r.top - r.bottom) < 2, `centred: ${JSON.stringify(r)}`);
    assert.equal(await E("document.querySelector('.keys').checkVisibility({ contentVisibilityAuto: true })"), false, 'closed at first');
    await page.tap('.w-sys summary');
    assert.ok(await E("document.querySelector('.keys kbd').checkVisibility({ contentVisibilityAuto: true })"), 'table and key names shown');
    await page.tap('#win .x');
    await E("(() => { const w = document.querySelector('#win'); w.className = 'win w-dialog'; w.innerHTML = '<div class=\"wb\"><p>' + 'Lời thoại rất dài. '.repeat(300) + '</p></div>'; w.hidden = false; })()");
    r = await box(); assert.ok(Math.abs(r.bottom - r.gap) < 1 && r.top >= 0, `dialogue: ${JSON.stringify(r)}`);
    await E("document.querySelector('#win').hidden = true");
  });

  it('no page errors', () => assert.deepEqual(errors, []));
});

describe('desktop without a touch screen', { timeout: 60_000 }, () => {
  it('keeps the desktop HUD', async () => {
    const browser = await launch();
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
      await openGame(page, 'taoist', 'Chuột');
      const seen = await page.evaluate(() => ({ touch: document.documentElement.classList.contains('touch-ui'), pad: document.querySelector('#tPad').getClientRects().length, extra: [...document.querySelectorAll('.only-touch')].filter((e) => e.getClientRects().length).length, menu: document.querySelectorAll('.hud-menu [data-win]').length, keys: (document.querySelector('.hud-menu [data-win=sys]').click(), document.querySelector('.keys kbd').checkVisibility({ contentVisibilityAuto: true })), bar: document.querySelector('.hud-bar').getBoundingClientRect().width }));
      assert.deepEqual({ ...seen, bar: seen.bar > 200 }, { touch: false, pad: 0, extra: 0, menu: 6, keys: true, bar: true });
      await shot(page, 'touch-desktop.png');
    } finally { await browser.close(); }
  });
});
