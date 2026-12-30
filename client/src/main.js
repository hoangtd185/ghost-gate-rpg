// Game entry point
import { Input } from './engine/input.js';
import { GameWorld } from './game/world.js';
import { lookFor, Monster } from './game/entities.js';
import { humanoidSheet } from './gfx/humanoid.js';
import { GameUI } from './ui/hud.js';
import { Screens } from './ui/screens.js';
import { createStorage, SaveQueue } from './storage/storage.js';
import { buildMapGraphics, drawLayer, VIEW_W, VIEW_H } from './gfx/backgrounds.js';
import { MAPS } from '../../shared/data/maps.js';
import { monsterSheet } from './gfx/monsters.js';
import { drawFrame } from './gfx/draw.js';
import { GAME } from '../../shared/config.js';
import { Realtime } from './net/realtime.js';

const stage = document.getElementById('stage');
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hudRoot = document.getElementById('hud');
const screenRoot = document.getElementById('screen');

const input = new Input();
let world = null, ui = null, saver = null, storage = null, autoSaveT = 0;
let net = null; // realtime multiplayer connection (server backend only)
let scale = 1;

// Keep 16:9, sharp canvas for the device pixel ratio
function resize() {
  const vw = window.innerWidth, vh = window.innerHeight;
  let w = vw, h = (vw * 9) / 16;
  if (h > vh) { h = vh; w = (vh * 16) / 9; }
  stage.style.width = w + 'px'; stage.style.height = h + 'px';
  stage.style.setProperty('--u', (w / VIEW_W).toFixed(4));
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  scale = canvas.width / VIEW_W;
}
window.addEventListener('resize', resize);
resize();

// Animated background for the title screen
const titleMap = MAPS.graveyard;
const titleGfx = buildMapGraphics(titleMap);
let titleT = 0;
function renderTitle(dt) {
  titleT += dt;
  const camX = (Math.sin(titleT * 0.05) * 0.5 + 0.5) * (titleMap.width - VIEW_W);
  drawLayer(ctx, titleGfx.sky, 0);
  drawLayer(ctx, titleGfx.far.img, -camX * titleGfx.far.factor);
  drawLayer(ctx, titleGfx.mid.img, -camX * titleGfx.mid.factor);
  drawLayer(ctx, titleGfx.fg, -camX);
  const s = monsterSheet('wisp');
  for (let i = 0; i < 7; i++) {
    const x = ((i * 97 + titleT * (14 + i * 3)) % (VIEW_W + 60)) - 30;
    const y = 120 + Math.sin(titleT * 1.3 + i * 2) * 40 + i * 18;
    const f = Math.floor(titleT * 7 + i) % 4;
    ctx.globalAlpha = 0.85;
    drawFrame(ctx, s, f, x, y);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(8,6,14,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// Queue a save. It goes to the local outbox at once and uploads in the background (see SaveQueue).
function doSave(onExit = false) {
  if (!world || !saver) return;
  world.ch.x = Math.round(world.player.x);
  world.ch.savedAt = Date.now();
  if (onExit) saver.saveOnExit(world.ch); else saver.save(world.ch);
}

// What the server did with an upload (online play): it may have refused some items, or ignored items and gold
// because it changed them since (a pickup or trade this client has not applied yet).
async function onSaveResult(res, snap) {
  const w = world;
  if (!w || w.ch.id !== snap.id) return;
  if (res.stale && (w.ch.itemRev || 0) < res.itemRev && !(net && net.connected)) {
    // no realtime connection to replay the changes: fetch them
    try { const c = await storage.changes(w.ch.id, w.ch.itemRev || 0); if (world === w) w.applyChanges(c.list, c.rev); } catch { /* next save tries again */ }
  } else if (!res.stale && net) w.claimPending(); // quest completions are saved now: ask for their Nguyên Bảo
  if (res.items && !res.stale && (w.ch.itemRev || 0) === res.itemRev) {
    w.ch.inventory = res.items.inventory;
    w.ch.equip = { ...w.ch.equip, ...res.items.equip };
    w.recalc(); w.player.refreshLook(); ui.refreshAll();
    ui.toast('Máy chủ đã từ chối một số vật phẩm không hợp lệ', 'warn');
  }
}

function enterGame(ch, isNew) {
  hudRoot.hidden = false;
  if (!saver) saver = new SaveQueue(storage, (st, msg) => {
    if (ui && ui.world) ui.saveStatus(st, msg);
    if (st === 'saved' && net) net.saved(); // others see our new gear/level/title
  }, onSaveResult);
  const hooks = {
    toast: (m, k) => ui.toast(m, k),
    banner: (html) => ui.banner(html),
    chat: (n, m, t) => ui.addChat(n, m, t),
    openNpc: (id) => ui.openNpc(id),
    death: (loss) => ui.showDeath(loss),
    changed: (what) => { if (!ui.world) return; if (what === 'bars') ui.refreshBars(); else ui.refreshAll(); },
    save: () => doSave(),
    mapChanged: (map) => ui && ui.world && ui.setMap(map),
    levelUp: (lv) => { doSave(); /* online the server's damage formula uses the saved level */ ui.banner(`<small>Chúc mừng</small>Đạt cấp ${lv}`); ui.toast(`Thăng cấp ${lv}! +${GAME.player.statPointsPerLevel} điểm tiềm năng, +${GAME.player.skillPointsPerLevel} điểm kỹ năng`, 'quest'); ui.refreshAll(); },
    questProgress: (q) => ui.questProgress(q),
    gotItem: (d) => ui.gotItem(d),
    useItemById: (id) => ui.useItemById(id),
  };
  world = new GameWorld(ch, hooks);
  ui.attach(world);
  world.takeEventExp(ch.eventExp); // EXP from server events that ended while this character was offline
  if (storage.kind === 'api') {
    net = new Realtime(storage, {
      chat: (name, text, type) => ui.addChat(name, text, type),
      online: (n) => ui.setOnline(n),
      toast: (m, k) => ui.toast(m, k),
      trade: (m) => ui.onTrade(m),
      party: (m) => ui.onParty(m),
      event: (m) => ui.onEvent(m),
      premium: (m) => ui.onPremium(m),
    });
    net.attach(world);
  }
  ui.setMap(world.map);
  ui.addChat('Hệ thống', `Chào mừng ${ch.name} đến với Quỷ Môn Quan!`, 'system');
  if (isNew) {
    ui.addChat('Hệ thống', 'Đến gặp Trưởng Làng (bên trái) để nhận nhiệm vụ đầu tiên. ' + (document.documentElement.classList.contains('touch-ui') ? 'Chạm ☰ rồi Hệ thống để xem cách điều khiển.' : 'Nhấn Esc để xem phím.'), 'system');
    world.timers.push({ t: 1.2, fn: () => { const n = world.npcs.find((x) => x.id === 'elder'); if (n) n.say = { text: 'Lại đây, người trẻ tuổi!', t: 4 }; } });
  }
}

function exitGame() {
  if (net) { net.disconnect(); net = null; }
  doSave();
  world = null;
  ui.detach();
  hudRoot.hidden = true;
  screens.showSelect();
}

let screens;
async function boot() {
  storage = await createStorage();
  ui = new GameUI(hudRoot, input, {
    save: (manual) => { doSave(); if (manual === true) ui.toast('Đã lưu tiến trình'); },
    exit: exitGame,
    logout: () => { doSave(true); saver && saver.reset(); if (net) { net.disconnect(); net = null; } storage.logout(); world = null; ui.detach(); hudRoot.hidden = true; screens.showAuth('login'); },
    storage,
  });
  screens = new Screens(screenRoot, storage, (ch, isNew) => enterGame(ch, isNew));
  screens.start();
  document.getElementById('boot').remove();
}

// Game loop: logic updates at a fixed 1/60 s step
let last = performance.now(), acc = 0;
const STEP = 1 / 60;
function frame(now) {
  let dt = (now - last) / 1000; last = now;
  if (dt > 0.25) dt = 0.25;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (world) {
    acc += dt;
    while (acc >= STEP) { world.update(STEP, input); input.endFrame(); acc -= STEP; }
    world.render(ctx);
    ui.tick();
    autoSaveT += dt;
    if (autoSaveT > GAME.save.autosaveSec) { autoSaveT = 0; doSave(); }
  } else {
    renderTitle(dt);
    input.endFrame();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Debug tools: only on locally (file://, localhost) or with ?debug in the URL.
// Open DevTools and type __game() to inspect/tweak the game world.
const DEBUG = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || new URLSearchParams(location.search).has('debug');
if (DEBUG) {
  window.__game = () => world; window.__ui = () => ui;
  window.__lookFor = lookFor; window.__humSheet = humanoidSheet; window.__drawFrame = drawFrame; window.__Monster = Monster;
}

// Closing the tab, Alt+F4, switching apps on a phone: write the outbox and send a keepalive upload
window.addEventListener('pagehide', () => doSave(true));
window.addEventListener('beforeunload', () => doSave(true));
document.addEventListener('visibilitychange', () => { if (document.hidden) doSave(true); });

boot();

