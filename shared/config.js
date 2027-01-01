// ============================================================================
//  GAME CONFIG — every tuning number in one place.
//  Change values here; the rest of the code reads them from GAME.
//
//  What lives where:
//    client/src/config.js  (this file)  balance and feel: speeds, rates, multipliers, timers, limits
//    client/src/data/*.js               content: classes, skills, items, monsters, maps, quests, dialogue
//    .env / server/src/config.js        server deployment: port, secrets, rate limits, registration
//
//  The server imports this file too (server/src/index.js, db.js) for the values both sides must
//  agree on: classes, equipment slots, level cap, points per level. Keep it plain data (no DOM).
// ============================================================================

export const GAME = {
  // ----- Character -----
  player: {
    classes: ['swordsman', 'taoist', 'assassin'], // ids in data/classes.js
    equipSlots: ['weapon', 'hat', 'armor', 'acc', 'outfit', 'cape'],
    maxLevel: 50,
    invSize: 36,
    statPointsPerLevel: 5,
    skillPointsPerLevel: 1,
    startGold: 50,
    skillMaxLv: 10,
    passiveMaxLv: 5,
    maxRes: 75, // elemental resistance cap (%)
    // EXP needed for the next level: a * lv^p + b * lv
    expCurve: { a: 22, p: 1.85, b: 28 },
    deathExpLoss: 0.05, // share of the current level's EXP lost on death
    respawnHpMp: 0.5, // HP/MP after respawning in the village
    // Natural regen per tick: maxHp * hpPct + 1 (×2 in safe maps). Ticks every `every` seconds, faster while sitting
    regen: { hpPct: 0.02, mpPct: 0.03, every: 3, sittingEvery: 1, safeMapMult: 2 },
    baseDodge: 0.04,
    skillDmgPerLv: 0.12, // each skill level above 1 adds +12% damage
  },

  // ----- Movement and physics -----
  physics: {
    gravity: 980,
    moveSpeed: 118,
    jumpV: -330, // initial jump impulse
    jumpHoldTime: 0.2, // how long holding Space keeps pushing up
    jumpHoldAccel: 620,
    doubleJumpMult: 0.95,
    sprintMult: 1.6, // double-tap and hold ← / →
    doubleTapMs: 280,
    dropThroughTime: 0.3, // ↓ + Space / Ctrl + ↓ ignores platforms for this long
    botJumpV: -385,
    botSpeedMult: [0.9, 0.85], // bots walk slightly slower than players (wandering, hunting)
  },

  // ----- Monsters -----
  monsters: {
    // extra levels rolled on spawn: 0..max (higher on later maps)
    levelBonus: { max: 2, maxFromLv13: 3 },
    // per extra level: +12% HP, +7% attack, +5% defense, +15% EXP, +10% gold
    perLevel: { hp: 0.12, atk: 0.07, def: 0.05, exp: 0.15, gold: 0.1 },
    respawnSec: [6, 11], // regular monsters
    bossRespawnSec: 150,
    // smartness tier by monster level (see data/affixes.js for what each tier does)
    smartTierFromLv: [6, 13, 21], // tier 1 from lv 6, tier 2 from lv 13, tier 3 from lv 21
    // elite chance by level: [fromLv, chance], the highest matching row wins
    eliteChance: [[5, 0.03], [13, 0.05], [21, 0.07]],
    elite: { hp: 4, atk: 1.4, def: 1.2, exp: 5, gold: 4, scale: 1.28, affixes: 1, affixesFromLv13: 2, luck: 0.08 },
    // chieftain ("Đầu Lĩnh", mini boss): a regular spawn that rolls this chance, max one per map at a time
    chief: {
      chance: 0.015,
      hp: 7, atk: 1.35, def: 1.25, exp: 6, gold: 6, scale: 1.45, luck: 0.12, minRarity: 1,
      drops: [['stone', 1], ['stone', 0.5], ['GEM1', 0.7], ['hp_l', 0.6], ['mp_l', 0.5], ['protect', 0.08], ['mat_dew', 0.06]],
    },
  },

  // ----- Loot -----
  loot: {
    // rarity roll for equipment drops (minus luck): < r3 → Legendary, < r2 → Rare, < r1 → Fine
    rarity: { r3: 0.02, r2: 0.09, r1: 0.28 },
    dropLifeSec: 60, // items on the ground disappear after this
  },

  // ----- Forge -----
  forge: {
    enhanceMax: 10,
    enhanceRate: [1, 0.95, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.22], // success rate from +n to +(n+1)
    enhanceSafe: 4, // from +5 up, a failure drops one level
    enhanceBonus: 0.1, // each level adds +10% of the base stats
    gemFuse: [{ gold: 300, rate: 1 }, { gold: 1500, rate: 0.75 }], // grade 1→2, grade 2→3
  },

  // ----- Story -----
  story: {
    // reward EXP = EXP needed for the quest's level × share (so players still need to grind)
    expShare: { talk: 0.12, collect: 0.28, kill: 0.3, act: 0.1, namedBoss: 0.45, chapterFinale: 0.65 },
  },

  // ----- Pet -----
  pet: { pickRange: 330, flySpeed: 240 },

  // ----- Premium shop (Vạn Bảo Các) and its currency, Nguyên Bảo (ingots) -----
  // Ingots are never bought with money: they come from the daily check-in, field bosses, chieftains and some quests.
  // Online the server owns the balance (see server/src/premium.js); offline it lives in the save.
  premium: {
    utcOffsetH: 7, // the check-in day starts at midnight Vietnam time, wherever the server runs
    checkin: { ingots: 10, streakDays: 7, streakBonus: 40 }, // +40 more on every 7th day in a row
    kill: { chief: 2, fieldBoss: 5 }, // for the group that did the most damage (each party member)
    chapterIngots: 30, // for each chapter finale (st7, st12, st18)
    opsPerMin: 30, // premium requests per player per minute (online)
    replyTimeoutSec: 8, // online: how long a buy / check-in button stays disabled while waiting for the server's answer
  },

  // ----- Look of the characters (gfx/humanoid.js) -----
  gfx: {
    pixelCharacters: true, // draw characters as pixel art (one drawn unit = one pixel) instead of smooth vector art
    pixelsPerUnit: 2, // pixel density of the art: 1 = chunky, 2 = finer
    pixelAlpha: 120, // pixels more transparent than this (0-255) are left out
    pixelStep: 12, // colours are rounded to multiples of this (fewer shades, like a limited palette)
  },

  // ----- Nine fox tails (outfit look `tails`, gfx/humanoid/outfit.js): a fan behind the back -----
  tailFan: {
    count: 9,
    from: 1.2, to: 3.42, // the fan's first and last tail (radians: 0 = forward, PI / 2 = straight up, PI = straight back)
    len: 29, // length of the middle tail (px in the sprite)
    edge: 0.76, // the outer tails are this share of it
    wid: 5.4, // half width of a tail at its widest
    curl: 1.1, // how much the outer tails bend along their length (radians at the tip; the middle one stays straight)
    wave: 0.5, // size of the S-wave along a tail (radians at the tip)
    waves: 3.4, // how much of a wave fits along one tail (radians of phase from base to tip)
    waveSpeed: 2.4, // how fast the wave travels (radians per second): the tails flow
    sway: 0.05, // radians per unit of walk swing
    trailSpeed: 190, // speed (px/s) at which the fan is fully swept back
    trail: 0.45, // running sweeps the fan this far toward straight back (0 = not at all, 1 = fully)
    // on pixel art characters the stored tails (gfx/humanoid/pixeltails.js) are bent frame by frame instead of drawn from curves:
    pixelWave: 0.13, // how far a tail tip swings (radians)
    pixelFrames: 24, // drawings in one sway, lasting 2 PI / waveSpeed seconds
    pixelTrail: 0.28, // like `trail`, but gentler: closing the stored picture also makes its tails thinner
    pixelTrailSteps: 5, // drawings between the open fan and the swept back one
  },

  // ----- Capes: cloth simulation (gfx/cape.js) -----
  cape: {
    segments: 7, // points along the cape, the first one pinned to the shoulders
    gravity: 520,
    step: 1 / 120, // fixed simulation step (s), independent of the frame rate
    airDrag: 9, // share of the cloth's own speed lost per second: the air holds it back, so it trails while running
    backPull: 170, // drift backward (away from the facing direction) so the cape drapes over the back, even standing still
    flutter: 0.6, // wave strength while moving (× speed)
    flutterFreq: 9,
    idleSway: 9, // gentle breeze while standing still
    iterations: 3, // length constraint passes per step
    maxRise: 0.35, // a point may rise at most this share of a segment above the one before (no cape flipping over the head)
    maxDt: 1 / 15, // longer frames (tab in the background) are not caught up
    resetDist: 90, // the anchor jumped this far (teleport, map change): restart the cloth
    botChance: 0.3, // share of bots wearing a cape
  },

  // ----- Server events (data/dungeons.js, game/traps.js, server/src/dungeon.js) -----
  dungeon: {
    // when the event opens: these weekdays (0 = Sunday … 6 = Saturday) at hour:minute in UTC+utcOffset (Vietnam = 7)
    schedule: { days: [6, 0], hour: 15, minute: 0, utcOffset: 7, durationMin: 30 },
    announceMin: [5, 1], // world-chat warnings this many minutes before it opens
    rankEverySec: 2, // the live top-10 damage ranking is sent to participants this often
    topN: 10, // ranked places that earn a reward
    npcRange: 140, // stand this close (px) to the keeper to enter
    exitRange: 50, // and this close to a floor's exit gate to go up
    minMsgMs: 400, // event requests (enter, next) accepted at most this often per player
    lostRetryMs: 3000, // a client stuck on a floor it may not be on is sent home at most this often
    resumeMs: 10000, // a reconnecting player may stay in the village this long while the server puts them back on their floor
    reviveHp: 0.5, // dying in the event: back on your feet at the floor's start with this share of HP/MP, no EXP lost
    reviveInvuln: 3, // seconds of invulnerability after that
    summonMax: 4, // a summoning object (pillar) keeps at most this many minions alive
    trap: {
      warn: 0.6, // spikes, flames, teeth, lasers, gas and wheels glow this long before they strike
      crumbleWarn: 0.8, // a crumbling platform shakes this long before it falls away
      spikeH: 12, // how tall spikes stand (px)
      laserH: 10, // a laser beam's height above its ledge
      rock: 22, // falling rock size (px); it falls from the top of the screen during `fall` seconds
      ball: 14, // rolling fireball size (px)
    },
    // damage as a share of max HP (level independent); a trap's own `dmg` overrides it (0.9 = nearly a one-hit kill)
    trapDmg: { spikes: 0.12, flame: 0.18, pit: 0.2, drop: 0.25, fireball: 0.9, wheel: 0.9, laser: 0.35, gas: 0.06, teeth: 0.5 },
    gasSlowSec: 2, // gas with `slow` also slows you this long
    trapKnock: 240, // upward knock when hit
  },

  // ----- Saving -----
  save: {
    autosaveSec: 20,
    retryMinMs: 2000, // failed uploads retry with backoff up to retryMaxMs
    retryMaxMs: 30000,
  },

  // ----- Multiplayer (realtime presence + chat, server/src/realtime.js) -----
  net: {
    sendHz: 10, // client position updates per second (only when something changed)
    tickHz: 10, // server state broadcasts per second
    maxPosPerSec: 20, // server drops position updates beyond this
    savedMinMs: 1000, // `saved` (refresh what others see) at most this often; a later one is merged and applied when the window opens
    maxEnterPerSec: 4, // map entries (a fresh snapshot each): extra ones within this window are merged into one
    interpDelayMs: 120, // remote players are drawn this far in the past for smooth movement
    chatMaxLen: 80,
    chatBurst: 5, // chat rate limit: up to 5 messages at once, then one per chatRefillMs
    chatRefillMs: 1500,
    maxPayload: 4096, // bytes per WebSocket message
    helloTimeoutMs: 5000,
    pingMs: 25000,
    reconnectMs: [1000, 2000, 5000, 10000], // client reconnect backoff
    // Server-side loot (online play). Shared monsters are rewarded by the server itself; kill reports are only
    // accepted for personal story bosses
    loot: {
      killBurst: 10, // story-boss kill reports accepted at once, then killPerSec
      killPerSec: 0.5,
      storyBossCooldownSec: 60,
      maxDropsPerPlayer: 60, // oldest unpicked drops are forgotten beyond this
      dropGraceSec: 15, // server keeps a drop this much longer than it shows on the ground
      pickRange: 420, // max distance (px) between the player and a drop being picked up (the pet picks from afar)
      pickBurst: 20, // pickups accepted at once per player, then pickPerSec
      pickPerSec: 10,
      commitMs: 25, // pickups are collected this long and written in one transaction (group commit)
      commitBatch: 200, // ... or as soon as this many are waiting
      queueMax: 5000, // admission control: beyond this many waiting pickups, new ones are answered "busy"
    },
    // Shared monsters run by the server (online)
    mobs: {
      tickHz: 20, // simulation ticks per second (each split into `substeps` steps)
      substeps: 3,
      snapHz: 10, // monster position updates sent to players per second
      idleSec: 30, // a map nobody is on keeps its monsters this long, then stops
      hitSlack: 160, // a hit may land this much further (px) than the skill's reach (movement, latency)
      hitRangeY: 300, // and at most this far up or down
    },
    // Parties: EXP split evenly between members on the map, each member gets their own drops
    party: {
      maxSize: 4,
      inviteRange: 220,
      inviteTimeoutSec: 20,
    },
    // Player-to-player trade
    trade: {
      range: 220, // must stand this close (px) to ask for a trade
      askTimeoutSec: 20, // an unanswered request expires
      maxItems: 12, // items each side can put in
    },
  },
};
