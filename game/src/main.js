// Lantern Vale — boot, game state, the update loop, interactions, quests in action,
// saving, and click/key dispatch. Rendering lives in render.js + hud.js; the world
// itself is built by worldgen.js. ?seed=N reproduces a vale; ?shot=NAME stages a scene.
import {
  VIEW_W, VIEW_H, WORLD_W, WORLD_H, SAVE_KEY, STEP, SPEED,
  SECONDS_PER_HOUR, clamp, lerp, dist, angleDelta,
} from './config.js';
import { createRandom } from './random.js';
import {
  buildWorld, paintTerrain, BEACONS, LANDMARKS, surfaceAt, isWater, isMountain,
  onBridge, roadDistance, forestMask, desertMask, VILLAGE,
} from './worldgen.js';
import { createNpcs, updateNpcs, createAnimals, updateAnimals, Particles, createAmbient, updateAmbient } from './entities.js';
import { createQuests, mainObjective, sideObjective, findRoute, SHOP_ITEMS } from './quests.js';
import { ValeAudio } from './audio.js';
import { createInput } from './input.js';
import { drawScene, daylightAt } from './render.js';
import { drawHud, drawPanel, drawTitle, drawIntro } from './hud.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261224;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = createInput(canvas);
const audio = new ValeAudio();

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function freshState(terrain) {
  const world = buildWorld(seed);
  return {
    seed, world,
    terrain: terrain || paintTerrain(seed),
    rng: createRandom(seed ^ 0x11fe),
    screen: 'title', panel: 'none',
    t: 0, time: 18.35, weather: 'sun', weatherTimer: 90,
    night: 0,
    player: {
      x: VILLAGE.x + 30, y: VILLAGE.y + 96, vx: 0, vy: 0, angle: -Math.PI / 2,
      walkPhase: 0, moving: false, mode: 'foot', swimming: false,
      health: 100, energy: 100, stamina: 100, staminaDelay: 0, stepTimer: 0,
    },
    cart: { x: 1470, y: 1905, angle: 0, wheelRot: 0, trot: 0 },
    boat: { x: 3590, y: 1335, angle: -2.1 },
    cam: { x: VILLAGE.x, y: VILLAGE.y, zoom: 0.8, targetZoom: 0.8 },
    npcs: createNpcs(seed),
    animals: createAnimals(seed),
    ambient: createAmbient(seed),
    particles: new Particles(),
    quests: createQuests(),
    coins: 25, shardsCollected: 0,
    inventory: { boots: false, compass: false, map: false, oil: false, food: 1, herbs: 0 },
    discovered: [], currentPlace: 'Lantern Village',
    objective: null, sideObj: null, route: null, routeDirty: true, routeTimer: 0,
    waypoint: null,
    interactTarget: null, interactPrompt: '', nearNpc: null,
    dialogue: null, banner: null, toasts: [],
    clickRegions: [], mouse: input.mouse,
    hasSave: !!readSave(), audioMuted: false,
    playSeconds: 0, celebration: 0, victoryStats: null, victoryShown: false,
    intro: null, beaconFx: [],
    saveTimer: 0, discoverTimer: 0, titleAngle: 0,
  };
}
let S = freshState();
S.objective = mainObjective(S);
window.__game = S;

function readSave() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
function saveGame() {
  if (S.screen !== 'play') return;
  const data = {
    player: { x: S.player.x, y: S.player.y, angle: S.player.angle, health: S.player.health, energy: S.player.energy },
    cart: S.cart, boat: S.boat, time: S.time, weather: S.weather,
    quests: S.quests, coins: S.coins, shardsCollected: S.shardsCollected,
    inventory: S.inventory, discovered: S.discovered, playSeconds: S.playSeconds,
    takenShards: S.world.shards.filter((s) => s.taken).map((s) => s.id),
    takenHerbs: S.world.herbs.filter((h) => h.taken).map((h) => h.id),
    takenCoins: S.world.coins.filter((c) => c.taken).map((c) => c.id),
    cat: (() => { const c = S.animals.find((a) => a.kind === 'cat'); return { x: c.x, y: c.y }; })(),
  };
  try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(data)); S.hasSave = true; } catch { /* private mode */ }
}
function loadGame() {
  const data = readSave();
  if (!data) return false;
  Object.assign(S.player, data.player, { mode: 'foot', vx: 0, vy: 0 });
  S.cart = data.cart; S.boat = data.boat;
  S.time = data.time; S.weather = data.weather;
  S.quests = data.quests; S.coins = data.coins;
  S.shardsCollected = data.shardsCollected;
  S.inventory = data.inventory; S.discovered = data.discovered;
  S.playSeconds = data.playSeconds || 0;
  for (const s of S.world.shards) s.taken = data.takenShards.includes(s.id);
  for (const h of S.world.herbs) h.taken = data.takenHerbs.includes(h.id);
  for (const c of S.world.coins) c.taken = data.takenCoins.includes(c.id);
  const cat = S.animals.find((a) => a.kind === 'cat');
  if (cat && data.cat) { cat.x = data.cat.x; cat.y = data.cat.y; cat.home = [data.cat.x, data.cat.y]; }
  S.victoryShown = S.quests.main.lit.length === 5;
  S.cam.x = S.player.x; S.cam.y = S.player.y;
  S.cam.zoom = 1; S.cam.targetZoom = 1;
  S.routeDirty = true;
  return true;
}
function startPlay(fresh) {
  if (fresh) {
    S = freshState(S.terrain);
    window.__game = S;
    S.time = 9.2;
    S.player.x = VILLAGE.x + 30; S.player.y = VILLAGE.y + 96;
    S.discovered = ['village'];
    // Opening sweep: village rooftops, the sleeping Hearth beacon, then you.
    // Any movement key or click hands control straight back.
    S.intro = { t: 0, dur: 7.5 };
    toast('Elder Maren is waiting by the fountain — press E to talk.');
  } else if (!loadGame()) {
    startPlay(true);
    return;
  }
  S.screen = 'play';
  S.panel = 'none';
  S.cam.x = S.player.x; S.cam.y = S.player.y;
  if (fresh) { S.cam.zoom = 1; S.cam.targetZoom = 1; }
  S.objective = mainObjective(S);
  S.sideObj = sideObjective(S);
  S.routeDirty = true;
  audio.unlock();
  status.textContent = 'Lantern Vale. ' + S.objective.task;
}
function toast(text) {
  S.toasts.push({ text, t: 0 });
  if (S.toasts.length > 3) S.toasts.shift();
}
function banner(title, sub) {
  S.banner = { title, sub, t: 0 };
}

// ---- Dialogue and quest logic ------------------------------------------------
function openDialogue(npc) {
  const q = S.quests;
  let text = npc.lines[0];
  let choices = [{ label: 'Farewell', action: 'closePanel' }];
  if (npc.role === 'elder') {
    const lit = q.main.lit.length;
    text = lit === 0
      ? 'Ah, a traveller with a lantern! The five beacons of the vale have slept for a ' +
        'hundred years. Light them all — hearth, snowpeak, lake isle, castle and ruin — ' +
        'in any order you like, and the whole vale will glow again.'
      : lit < 5
        ? `${lit} beacon${lit > 1 ? 's' : ''} burning, ${5 - lit} still sleeping. ` +
          'Roads favour the cart, Mirror Lake favours the boat, and lit beacons ' +
          'will carry you home — open your map and touch one.'
        : 'Five beacons, burning bright! The festival is yours, Keeper of the Lanterns.';
    choices = [{ label: 'I’ll light them all', action: 'closePanel' },
      { label: 'How do I travel?', action: 'elderAdvice' }];
  } else if (npc.role === 'shop') {
    text = 'Boots, maps, compasses, bright oil and pies — Boro has it all! ' +
      'Coins are hiding along every road in the vale, friend.';
    choices = [{ label: 'Show me your goods', action: 'openShop' },
      { label: 'Just browsing', action: 'closePanel' }];
  } else if (npc.role === 'parcel') {
    if (q.parcel.stage === 'none') {
      text = 'Oh good, a runner! Farmer Tomas at Golden Farms, south of here, ' +
        'is waiting on this parcel. Roads are kind to carts, if your feet tire.';
      choices = [{ label: 'I’ll deliver it', action: 'acceptParcel' },
        { label: 'Not today', action: 'closePanel' }];
    } else if (q.parcel.stage === 'carrying') {
      text = 'Tomas is at Golden Farms, south past the wheat fields. Mind the sheep!';
    } else text = 'Tomas wrote back already. You’re faster than my pigeons!';
  } else if (npc.role === 'farmer') {
    if (q.parcel.stage === 'carrying') {
      text = 'My parcel! Pip said a lantern-carrying hero would bring it. ' +
        'Take these coins, and a meal for the road.';
      choices = [{ label: 'Here you are', action: 'deliverParcel' }];
    } else text = npc.lines[0];
  } else if (npc.role === 'cat') {
    if (q.cat.stage === 'none') {
      text = 'My Miso has run off to the Whisperwood again — ginger, proud, ' +
        'probably asleep in a sunbeam. West of the village, dear. Bring her home?';
      choices = [{ label: 'I’ll find Miso', action: 'acceptCat' },
        { label: 'Cats come home', action: 'closePanel' }];
    } else if (q.cat.stage === 'following') {
      text = 'Miso! There you are, you wicked, wonderful cat. Take this, dear — ' +
        'you’ve earned every coin.';
      choices = [{ label: 'She followed me home', action: 'deliverCat' }];
    } else if (q.cat.stage === 'searching') {
      text = 'The Whisperwood, west of here. Call her name — she pretends not to hear.';
    } else text = 'Miso sleeps by the fire now, dreaming of the Whisperwood.';
  } else if (npc.role === 'herbs') {
    if (q.herbs.stage === 'none') {
      text = 'Moonherbs, traveller — they glow violet where the forest is old. ' +
        'Bring me five and I’ll brew you something sparkling.';
      choices = [{ label: 'Five moonherbs, got it', action: 'acceptHerbs' },
        { label: 'Another time', action: 'closePanel' }];
    } else if (q.herbs.stage === 'gathering') {
      if (S.inventory.herbs >= 5) {
        text = 'Five moonherbs, still glowing! Hold still — there. ' +
          'You sparkle now. Coins, too, for your trouble.';
        choices = [{ label: 'Thank you, Sella', action: 'deliverHerbs' }];
      } else text = `You carry ${S.inventory.herbs} moonherb${S.inventory.herbs === 1 ? '' : 's'}. ` +
        'The Whisperwood and the old meadows grow them best.';
    } else text = 'The tonic worked, I see. You still sparkle a little.';
  }
  S.dialogue = { npc, text, choices };
  S.panel = 'dialogue';
  audio.talk();
}

function lightBeacon(beacon) {
  if (S.quests.main.lit.includes(beacon.id)) return;
  S.quests.main.lit.push(beacon.id);
  audio.beaconLit();
  S.particles.burst(beacon.x, beacon.y - 122, 70,
    { color: ['#ffd98a', '#ff9a3c', '#fff3cf'], speed: 190, lift: 150, life: 1.5, size: 4 });
  S.particles.burst(beacon.x, beacon.y - 60, 30,
    { color: '#ffe9a8', speed: 90, lift: 200, life: 1.8, size: 3 });
  // A pillar of light and three firework rings answer the new flame.
  S.beaconFx.push({ x: beacon.x, y: beacon.y, t: 0, rings: 0 });
  const lit = S.quests.main.lit.length;
  banner(beacon.name + ' Lit', lit === 5 ? 'The fifth flame — the vale glows again!'
    : `${lit} of 5 beacons burning`);
  S.coins += 15;
  toast(`+15 coins — beacon keeper’s reward`);
  S.routeDirty = true;
  saveGame();
  if (lit === 5 && !S.victoryShown) {
    S.celebration = 3.2;
    audio.victory();
  }
}
function showVictory() {
  S.victoryShown = true;
  const errands = [S.quests.parcel, S.quests.cat, S.quests.herbs]
    .filter((q) => q.stage === 'done').length;
  const score = S.shardsCollected * 2 + S.discovered.length + errands * 4;
  const mins = Math.floor(S.playSeconds / 60), secs = Math.floor(S.playSeconds % 60);
  S.victoryStats = {
    timeText: `${mins}m ${String(secs).padStart(2, '0')}s`,
    errands,
    rating: score >= 40 ? 'S' : score >= 30 ? 'A' : score >= 20 ? 'B' : 'C',
  };
  S.panel = 'victory';
  saveGame();
}

// ---- Actions from buttons, keys and clicks -----------------------------------
function handleAction(action) {
  if (!action || action === 'noop') return;
  audio.unlock();
  if (action === 'newGame') startPlay(true);
  else if (action === 'continue') startPlay(false);
  else if (action === 'openHelp') { S.panel = 'help'; }
  else if (action === 'openShop') { S.panel = 'shop'; audio.talk(); }
  else if (action === 'closePanel') {
    S.panel = 'none'; S.dialogue = null;
    if (S.screen === 'play') saveGame();
  } else if (action === 'toTitle') {
    saveGame();
    S.screen = 'title'; S.panel = 'none';
    S.time = 18.35; S.cam.zoom = 0.8; S.cam.targetZoom = 0.8;
    S.hasSave = !!readSave();
  } else if (action === 'toggleSound') {
    S.audioMuted = !S.audioMuted;
    audio.muted = S.audioMuted;
    if (audio.master) audio.master.gain.value = S.audioMuted ? 0 : 0.5;
  } else if (action === 'elderAdvice') {
    if (S.dialogue) {
      S.dialogue.text = 'The pony cart waits by the square — E to climb aboard, and roads ' +
        'make her fly. Fisher Wren’s boat crosses Mirror Lake. You can swim, slowly, ' +
        'and click anywhere to set a waypoint; the golden route follows the roads.';
      S.dialogue.choices = [{ label: 'Thank you, Elder', action: 'closePanel' }];
    }
  } else if (action === 'acceptParcel') {
    S.quests.parcel.stage = 'carrying';
    toast('📦 Parcel accepted — deliver to Farmer Tomas');
    S.panel = 'none'; S.dialogue = null; audio.questDone();
  } else if (action === 'deliverParcel') {
    S.quests.parcel.stage = 'done';
    S.coins += 40; S.inventory.food += 1;
    toast('📦 Delivered! +40 coins, +1 meal');
    S.panel = 'none'; S.dialogue = null; audio.questDone(); saveGame();
  } else if (action === 'acceptCat') {
    S.quests.cat.stage = 'searching';
    toast('🐱 Find Miso in the Whisperwood, west of the village');
    S.panel = 'none'; S.dialogue = null; audio.meow();
  } else if (action === 'deliverCat') {
    S.quests.cat.stage = 'done';
    S.coins += 45;
    toast('🐱 Miso is home! +45 coins');
    S.panel = 'none'; S.dialogue = null; audio.questDone(); audio.meow(); saveGame();
  } else if (action === 'acceptHerbs') {
    S.quests.herbs.stage = 'gathering';
    S.quests.herbs.gathered = S.inventory.herbs;
    toast('🌿 Gather 5 glowing moonherbs for Sella');
    S.panel = 'none'; S.dialogue = null; audio.pickup();
  } else if (action === 'deliverHerbs') {
    S.quests.herbs.stage = 'done';
    S.inventory.herbs -= 5;
    S.coins += 50; S.player.energy = 100; S.player.health = 100;
    toast('🌿 Sella’s tonic! +50 coins, fully restored');
    S.particles.burst(S.player.x, S.player.y - 30, 40,
      { color: ['#b48ce0', '#7ecb6f', '#ffd98a'], speed: 120, lift: 120, life: 1.2 });
    S.panel = 'none'; S.dialogue = null; audio.questDone(); saveGame();
  } else if (action.startsWith('buy:')) {
    const item = SHOP_ITEMS.find((i) => i.id === action.slice(4));
    if (!item) return;
    if (S.coins < item.price) { audio.denied(); toast('Not enough coins — roads hide more.'); return; }
    S.coins -= item.price;
    if (item.id === 'meal' || item.id === 'pie') S.inventory.food += 1;
    else S.inventory[item.id] = true;
    audio.buy();
    toast(`${item.icon} ${item.name} — yours!`);
    saveGame();
  } else if (action.startsWith('travel:')) {
    const beacon = BEACONS.find((b) => b.id === action.slice(7));
    if (!beacon) return;
    S.particles.burst(S.player.x, S.player.y - 30, 36,
      { color: ['#ffd98a', '#fff3cf'], speed: 130, lift: 140, life: 1 });
    S.player.x = beacon.x + 70; S.player.y = beacon.y + 46;
    S.player.mode = 'foot'; S.player.vx = 0; S.player.vy = 0;
    S.player.energy = Math.max(5, S.player.energy - 4);
    S.cam.x = S.player.x; S.cam.y = S.player.y;
    S.panel = 'none';
    S.routeDirty = true;
    audio.beaconLit();
    toast(`🏮 Lantern-light carried you to ${beacon.short}`);
    S.particles.burst(S.player.x, S.player.y - 30, 36,
      { color: ['#ffd98a', '#fff3cf'], speed: 130, lift: 140, life: 1 });
    saveGame();
  }
  S.objective = mainObjective(S);
  S.sideObj = sideObjective(S);
}

// ---- Interaction --------------------------------------------------------------
function findInteractTarget() {
  const p = S.player;
  if (p.mode === 'cart') return { kind: 'exitCart', x: S.cart.x, y: S.cart.y, prompt: '[E] Step down from the cart' };
  if (p.mode === 'boat') return { kind: 'exitBoat', x: S.boat.x, y: S.boat.y, prompt: '[E] Step ashore (or swim)' };
  const candidates = [];
  for (const npc of S.npcs) {
    const d = dist(p.x, p.y, npc.x, npc.y);
    if (d < 78) candidates.push({ kind: 'npc', npc, x: npc.x, y: npc.y, d, prompt: `[E] Talk to ${npc.name}` });
  }
  for (const b of BEACONS) {
    const d = dist(p.x, p.y, b.x, b.y);
    if (d < 132) {
      const lit = S.quests.main.lit.includes(b.id);
      candidates.push({ kind: 'beacon', beacon: b, x: b.x, y: b.y, d,
        prompt: lit ? `[E] ${b.short} beacon — open map to travel` : `[E] Light the ${b.name}` });
    }
  }
  const dCart = dist(p.x, p.y, S.cart.x, S.cart.y);
  if (dCart < 105) candidates.push({ kind: 'cart', x: S.cart.x, y: S.cart.y, d: dCart, prompt: '[E] Board the lantern cart' });
  const dBoat = dist(p.x, p.y, S.boat.x, S.boat.y);
  if (dBoat < 105) candidates.push({ kind: 'boat', x: S.boat.x, y: S.boat.y, d: dBoat, prompt: '[E] Board the sail boat' });
  if (S.quests.cat.stage === 'searching') {
    const cat = S.animals.find((a) => a.kind === 'cat');
    const d = dist(p.x, p.y, cat.x, cat.y);
    if (d < 70) candidates.push({ kind: 'cat', x: cat.x, y: cat.y, d, prompt: '[E] Miso! Coax her to follow' });
  }
  candidates.sort((a, b) => a.d - b.d);
  return candidates[0] || null;
}
function doInteract() {
  const target = S.interactTarget;
  if (!target) return;
  const p = S.player;
  if (target.kind === 'npc') openDialogue(target.npc);
  else if (target.kind === 'beacon') {
    if (S.quests.main.lit.includes(target.beacon.id)) S.panel = 'map';
    else lightBeacon(target.beacon);
  } else if (target.kind === 'cart') {
    p.mode = 'cart';
    p.x = S.cart.x; p.y = S.cart.y; p.angle = S.cart.angle;
    audio.talk();
    toast('🐴 The cart flies on roads — Shift for a gallop');
  } else if (target.kind === 'boat') {
    p.mode = 'boat';
    p.x = S.boat.x; p.y = S.boat.y; p.angle = S.boat.angle;
    audio.splash();
    toast('⛵ Sail with WASD — the isle beacon waits');
  } else if (target.kind === 'exitCart') {
    p.mode = 'foot';
    p.x = S.cart.x - Math.sin(S.cart.angle) * 56;
    p.y = S.cart.y + Math.cos(S.cart.angle) * 56 + 10;
    p.vx = 0; p.vy = 0;
  } else if (target.kind === 'exitBoat') {
    p.mode = 'foot';
    p.x = S.boat.x - Math.sin(S.boat.angle) * 54;
    p.y = S.boat.y + Math.cos(S.boat.angle) * 54;
    p.vx = 0; p.vy = 0;
    if (isWater(p.x, p.y)) audio.splash();
  } else if (target.kind === 'cat') {
    S.quests.cat.stage = 'following';
    audio.meow();
    toast('🐱 Miso will follow you — bring her home to Widow Fern');
    S.particles.burst(target.x, target.y - 24, 18, { color: '#e87a9a', speed: 70, lift: 80, life: 0.9 });
    S.sideObj = sideObjective(S);
  }
  S.routeDirty = true;
}

// ---- Movement and world update -------------------------------------------------
function collide(x, y, radius) {
  // Push a circle out of every nearby solid; returns corrected position.
  for (const c of S.world.colliders) {
    const dx = x - c.x, dy = y - c.y;
    const d2 = dx * dx + dy * dy;
    const min = radius + c.r;
    if (d2 < min * min && d2 > 0.01) {
      const d = Math.sqrt(d2);
      x = c.x + (dx / d) * min;
      y = c.y + (dy / d) * min;
    }
  }
  return [clamp(x, 56, WORLD_W - 56), clamp(y, 56, WORLD_H - 56)];
}
function updatePlayer(dt) {
  const p = S.player;
  const move = input.moveVector();
  const sprinting = input.down('shift') && p.stamina > 1 && (move.x || move.y);
  const surface = surfaceAt(p.x, p.y);
  p.swimming = p.mode === 'foot' && surface === 'water';
  let speed;
  if (p.mode === 'cart') speed = surface === 'road' || surface === 'bridge' ? SPEED.cartRoad : SPEED.cart;
  else if (p.mode === 'boat') speed = SPEED.boat;
  else if (p.swimming) speed = SPEED.swim;
  else speed = sprinting ? SPEED.sprint : SPEED.walk;
  if (S.inventory.boots && p.mode === 'foot' && !p.swimming) speed *= 1.18;
  if (sprinting && p.mode !== 'foot') speed *= 1.22;
  if (p.energy <= 0 && p.mode === 'foot') speed *= 0.72;

  const accel = p.mode === 'foot' ? 11 : 5.2;
  p.vx = lerp(p.vx, move.x * speed, 1 - Math.exp(-accel * dt));
  p.vy = lerp(p.vy, move.y * speed, 1 - Math.exp(-accel * dt));
  const vel = Math.hypot(p.vx, p.vy);
  p.moving = vel > 18;
  if (p.moving) {
    const targetAngle = Math.atan2(p.vy, p.vx);
    p.angle += angleDelta(p.angle, targetAngle) * Math.min(1, dt * (p.mode === 'foot' ? 14 : 5));
    p.walkPhase += dt * (p.swimming ? 6 : 4 + vel / 26);
  }
  let nx = p.x + p.vx * dt;
  let ny = p.y + p.vy * dt;
  if (p.mode === 'boat') {
    // The boat floats: land (that is not a bridge span) stops her.
    if (!isWater(nx, ny) && !onBridge(nx, ny)) {
      if (isWater(nx, p.y)) ny = p.y;
      else if (isWater(p.x, ny)) nx = p.x;
      else { nx = p.x; ny = p.y; p.vx *= 0.4; p.vy *= 0.4; }
    }
    [nx, ny] = [clamp(nx, 60, WORLD_W - 60), clamp(ny, 60, WORLD_H - 60)];
    if (p.moving && Math.random() < dt * 22) {
      S.particles.spawn({ x: nx - Math.cos(p.angle) * 52, y: ny - Math.sin(p.angle) * 52 + 8,
        life: 0.9, maxLife: 0.9, size: 15, color: 'rgba(255,255,255,0.75)', shape: 'ring', g: 0 });
    }
  } else if (p.mode === 'cart') {
    if (isWater(nx, ny) && !onBridge(nx, ny)) { nx = p.x; ny = p.y; p.vx *= 0.3; p.vy *= 0.3; }
    if (isMountain(nx, ny)) { nx = p.x; ny = p.y; }
    [nx, ny] = collide(nx, ny, 30);
    if (p.moving && surface !== 'road' && Math.random() < dt * 16) {
      S.particles.spawn({ x: nx - Math.cos(p.angle) * 50, y: ny + 12,
        vx: -p.vx * 0.14, vy: -26, life: 0.6, maxLife: 0.6, size: 4.5, color: 'rgba(216,196,158,0.8)', g: 60 });
    }
  } else {
    if (isMountain(nx, ny)) {
      if (!isMountain(nx, p.y)) ny = p.y;
      else if (!isMountain(p.x, ny)) nx = p.x;
      else { nx = p.x; ny = p.y; }
    }
    [nx, ny] = collide(nx, ny, 15);
  }
  p.x = nx; p.y = ny;
  if (p.mode === 'cart') {
    S.cart.x = p.x; S.cart.y = p.y; S.cart.angle = p.angle;
    S.cart.wheelRot += (vel * dt) / 21;
    S.cart.trot += dt * (2 + vel / 42);
  } else if (p.mode === 'boat') {
    S.boat.x = p.x; S.boat.y = p.y; S.boat.angle = p.angle;
  }
  // Stamina, energy, health.
  if (sprinting && p.mode === 'foot') { p.stamina -= 21 * dt; p.staminaDelay = 0.7; }
  else {
    p.staminaDelay -= dt;
    if (p.staminaDelay <= 0) p.stamina += 17 * dt;
  }
  p.stamina = clamp(p.stamina, 0, 100);
  p.energy = clamp(p.energy - dt * (sprinting ? 0.22 : 0.115), 0, 100);
  if (p.energy <= 0) p.health -= dt * 1.1;
  else if (p.energy > 55) p.health += dt * 0.55;
  p.health = clamp(p.health, 0, 100);
  if (p.health <= 0) {
    p.x = VILLAGE.x + 30; p.y = VILLAGE.y + 96; p.mode = 'foot';
    p.health = 62; p.energy = 62; p.vx = 0; p.vy = 0;
    banner('You wake in Lantern Village', 'Someone carried you home by lantern-light.');
    S.routeDirty = true;
  }
  // Footsteps and swim splashes.
  if (p.moving && p.mode === 'foot') {
    p.stepTimer -= dt * (vel / 150);
    if (p.stepTimer <= 0) {
      p.stepTimer = 0.34;
      audio.step(surface);
      if (p.swimming) S.particles.spawn({ x: p.x, y: p.y + 8, life: 0.7, maxLife: 0.7, size: 13, color: 'rgba(255,255,255,0.8)', shape: 'ring', g: 0 });
    }
  }
}
function updatePickups() {
  const p = S.player;
  if (p.mode !== 'foot') return;
  for (const c of S.world.coins) {
    if (!c.taken && dist(p.x, p.y, c.x, c.y) < 44) {
      c.taken = true; S.coins += 2; audio.coin();
      S.particles.burst(c.x, c.y - 12, 8, { color: '#f2c14e', speed: 60, lift: 70, life: 0.55, size: 3 });
      toast('🪙 +2 coins');
    }
  }
  for (const s of S.world.shards) {
    if (!s.taken && dist(p.x, p.y, s.x, s.y) < 80) {
      s.taken = true; S.shardsCollected++; audio.shard();
      S.particles.burst(s.x, s.y - 18, 34, { color: ['#ffd98a', '#fff3cf'], speed: 130, lift: 110, life: 1.1 });
      banner('Star Shard Found', `${S.shardsCollected} of 12 shards gathered`);
      saveGame();
    }
  }
  for (const h of S.world.herbs) {
    if (!h.taken && dist(p.x, p.y, h.x, h.y) < 46) {
      h.taken = true; S.inventory.herbs++; audio.pickup();
      if (S.quests.herbs.stage === 'gathering') {
        S.quests.herbs.gathered = S.inventory.herbs;
        S.sideObj = sideObjective(S);
      }
      S.particles.burst(h.x, h.y - 16, 14, { color: '#b48ce0', speed: 70, lift: 80, life: 0.8 });
      toast(`🌿 Moonherb gathered (${S.inventory.herbs})`);
    }
  }
}
function updateDiscovery(dt) {
  S.discoverTimer -= dt;
  if (S.discoverTimer > 0) return;
  S.discoverTimer = 0.3;
  const p = S.player;
  let nearest = null, nearestD = 1e9;
  for (const lm of LANDMARKS) {
    const d = dist(p.x, p.y, lm.x, lm.y);
    if (d < nearestD) { nearestD = d; nearest = lm; }
    if (d < lm.r && !S.discovered.includes(lm.id)) {
      S.discovered.push(lm.id);
      S.coins += 8;
      banner(lm.name, 'A new place in the vale · +8 coins');
      audio.discover();
      saveGame();
    }
  }
  if (nearest && nearestD < nearest.r + 160) S.currentPlace = nearest.name;
  else if (desertMask(p.x, p.y) > 0.55) S.currentPlace = 'Sunscar Desert';
  else if (forestMask(p.x, p.y) > 0.55) S.currentPlace = 'The Whisperwood';
  else if (p.y < 760) S.currentPlace = 'Snowpeak Slopes';
  else if (isWater(p.x, p.y)) S.currentPlace = p.x > 3000 ? 'Mirror Lake' : 'The River Liss';
  else S.currentPlace = 'The Open Vale';
}
function updateWeather(dt) {
  S.weatherTimer -= dt;
  if (S.weatherTimer > 0) return;
  S.weatherTimer = S.rng.range(75, 140);
  const roll = S.rng.next();
  S.weather = roll < 0.5 ? 'sun' : roll < 0.74 ? 'cloudy' : roll < 0.89 ? 'rain' : 'fog';
  audio.setWeather(S.weather);
  if (S.weather === 'rain') toast('🌧 Rain rolls over the vale');
  else if (S.weather === 'fog') toast('🌫 Fog settles between the hills');
}
function updateCamera(dt) {
  const p = S.player;
  if (input.mouse.wheel && S.screen === 'play' && S.panel === 'none') {
    S.cam.targetZoom = clamp(S.cam.targetZoom - input.mouse.wheel * 0.09, 0.62, 1.35);
  }
  S.cam.zoom = lerp(S.cam.zoom, S.cam.targetZoom, Math.min(1, dt * 6));
  const lookX = clamp(p.vx * 0.42, -170, 170);
  const lookY = clamp(p.vy * 0.42, -130, 130);
  const tx = p.x + lookX, ty = p.y + lookY;
  const k = 1 - Math.exp(-4.2 * dt);
  S.cam.x = lerp(S.cam.x, tx, k);
  S.cam.y = lerp(S.cam.y, ty, k);
  const halfW = VIEW_W / S.cam.zoom / 2, halfH = VIEW_H / S.cam.zoom / 2;
  S.cam.x = clamp(S.cam.x, Math.min(halfW, WORLD_W / 2), Math.max(WORLD_W - halfW, WORLD_W / 2));
  S.cam.y = clamp(S.cam.y, Math.min(halfH, WORLD_H / 2), Math.max(WORLD_H - halfH, WORLD_H / 2));
}
function updateRoute(dt) {
  S.routeTimer -= dt;
  if (!S.routeDirty && S.routeTimer > 0) return;
  S.routeDirty = false;
  S.routeTimer = 0.6;
  S.objective = mainObjective(S);
  S.sideObj = sideObjective(S);
  const target = S.waypoint || S.objective;
  S.route = findRoute(S.player.x, S.player.y, target.x, target.y);
}

function update(dt) {
  S.t += dt;
  S.particles.update(dt);
  for (const toastItem of S.toasts) toastItem.t += dt;
  S.toasts = S.toasts.filter((item) => item.t < 3.6);
  if (S.banner) { S.banner.t += dt; if (S.banner.t > 4.2) S.banner = null; }

  if (S.screen === 'title') {
    S.titleAngle += dt * 0.045;
    S.cam.x = VILLAGE.x + Math.cos(S.titleAngle) * 300;
    S.cam.y = VILLAGE.y + Math.sin(S.titleAngle) * 190 - 60;
    S.time = 18.35;
    updateNpcs(S.npcs, dt, { x: -9999, y: -9999 }, S.rng);
    updateAnimals(S.animals, dt, S.player, S.rng, false);
    updateAmbient(S.ambient, dt, S.t, S.cam);
    return;
  }
  // In play: panels pause the world but keep it breathing.
  const frozen = S.panel !== 'none';
  updateAmbient(S.ambient, dt, S.t, S.cam);
  if (frozen) return;
  S.playSeconds += dt;
  S.time = (S.time + dt / SECONDS_PER_HOUR) % 24;
  updateWeather(dt);
  updatePlayer(dt);
  updatePickups();
  updateDiscovery(dt);
  updateNpcs(S.npcs, dt, S.player, S.rng);
  updateAnimals(S.animals, dt, S.player, S.rng, S.quests.cat.stage === 'following');
  S.interactTarget = findInteractTarget();
  S.interactPrompt = S.interactTarget ? S.interactTarget.prompt : '';
  S.nearNpc = S.interactTarget && S.interactTarget.kind === 'npc' ? S.interactTarget.npc : null;
  if (S.waypoint && dist(S.player.x, S.player.y, S.waypoint.x, S.waypoint.y) < 64) {
    S.waypoint = null;
    toast('◆ Waypoint reached');
    S.routeDirty = true;
  }
  updateRoute(dt);
  updateCamera(dt);
  if (S.intro) {
    S.intro.t += dt;
    const u = clamp(S.intro.t / S.intro.dur, 0, 1);
    const ease = u * u * (3 - 2 * u);
    // Keyframed sweep: square -> Hearth Hill beacon -> the traveller.
    const hearth = BEACONS[0];
    const stops = [
      { x: VILLAGE.x, y: VILLAGE.y - 120, zoom: 0.6 },
      { x: hearth.x, y: hearth.y - 60, zoom: 0.72 },
      { x: S.player.x, y: S.player.y, zoom: 1 },
    ];
    const seg = Math.min(1, Math.floor(ease * 2));
    const local = ease * 2 - seg;
    const a = stops[seg], b = stops[seg + 1];
    S.cam.x = lerp(a.x, b.x, local);
    S.cam.y = lerp(a.y, b.y, local);
    S.cam.zoom = lerp(a.zoom, b.zoom, local);
    S.cam.targetZoom = S.cam.zoom;
    if (u >= 1) S.intro = null;
  }
  for (const fx of S.beaconFx) {
    fx.t += dt;
    const due = Math.floor(fx.t / 0.55);
    while (fx.rings < due && fx.rings < 3) {
      fx.rings++;
      S.particles.burst(fx.x, fx.y - 190 - fx.rings * 46, 46, {
        color: ['#ffd98a', '#e87a9a', '#7ec8e3', '#fff3cf'],
        speed: 230, lift: 0, life: 1.4, size: 4, g: 80,
      });
      audio.noise(0.45, 0.07, 1500);
    }
  }
  S.beaconFx = S.beaconFx.filter((fx) => fx.t < 2.6);
  if (S.celebration > 0) {
    S.celebration -= dt;
    if (Math.random() < dt * 7) {
      const bx = S.player.x + (Math.random() - 0.5) * 900;
      const by = S.player.y - 260 - Math.random() * 220;
      S.particles.burst(bx, by, 42, {
        color: ['#ffd98a', '#e87a9a', '#7ec8e3', '#7ecb6f'], speed: 210, lift: 0, life: 1.3, size: 4, g: 90,
      });
      audio.noise(0.4, 0.08, 1600);
    }
    if (S.celebration <= 0 && !S.victoryShown) showVictory();
  }
  S.saveTimer -= dt;
  if (S.saveTimer <= 0) { S.saveTimer = 6; saveGame(); }
  audio.update(daylightAt(S.time).night);
}

// ---- Input dispatch -------------------------------------------------------------
function handleKeys() {
  if (S.intro && (input.wasPressed('w', 'a', 's', 'd', 'arrowup', 'arrowdown',
    'arrowleft', 'arrowright', 'e', ' ', 'enter', 'escape'))) S.intro = null;
  if (input.wasPressed('m') && S.screen === 'play') {
    S.panel = S.panel === 'map' ? 'none' : 'map';
    if (S.panel === 'map') S.routeDirty = true;
  }
  if (input.wasPressed('j') && S.screen === 'play') S.panel = S.panel === 'journal' ? 'none' : 'journal';
  if ((input.wasPressed('tab') || input.wasPressed('i')) && S.screen === 'play') {
    S.panel = S.panel === 'inventory' ? 'none' : 'inventory';
  }
  if (input.wasPressed('h')) S.panel = S.panel === 'help' ? 'none' : 'help';
  if (input.wasPressed('escape')) {
    if (S.panel !== 'none') { S.panel = 'none'; S.dialogue = null; }
    else if (S.screen === 'play') S.panel = 'pause';
  }
  if (S.panel === 'dialogue' && S.dialogue) {
    const choices = S.dialogue.choices || [];
    for (let i = 0; i < choices.length; i++) {
      if (input.wasPressed(String(i + 1))) handleAction(choices[i].action);
    }
  }
  if (S.screen === 'play' && S.panel === 'none') {
    if (input.wasPressed('e', 'f', ' ')) doInteract();
    if (input.wasPressed('q')) {
      if (S.inventory.food > 0 && S.player.energy < 98) {
        S.inventory.food--;
        S.player.energy = clamp(S.player.energy + 44, 0, 100);
        S.player.health = clamp(S.player.health + 9, 0, 100);
        audio.eat();
        toast('🍲 Warm and full. Energy restored.');
        S.particles.burst(S.player.x, S.player.y - 34, 12, { color: '#7ecb6f', speed: 55, lift: 70, life: 0.7 });
      } else if (S.inventory.food <= 0) toast('No food — Boro and Jun sell meals in the village.');
    }
    if (input.wasPressed('x') && S.waypoint) {
      S.waypoint = null; S.routeDirty = true;
      toast('Waypoint cleared');
    }
  }
  if (S.screen === 'title' && input.wasPressed('enter')) {
    handleAction(S.hasSave ? 'continue' : 'newGame');
  }
}
function handleClick() {
  if (!input.mouse.clicked) return;
  audio.unlock();
  const { x, y } = input.mouse;
  for (const region of S.clickRegions) {
    if (x >= region.x && x <= region.x + region.w && y >= region.y && y <= region.y + region.h) {
      handleAction(region.action);
      return;
    }
  }
  // Clicking the world sets a waypoint.
  if (S.screen === 'play' && S.panel === 'none') {
    const wx = S.cam.x + (x - VIEW_W / 2) / S.cam.zoom;
    const wy = S.cam.y + (y - VIEW_H / 2) / S.cam.zoom;
    S.waypoint = { x: clamp(wx, 60, WORLD_W - 60), y: clamp(wy, 60, WORLD_H - 60) };
    S.routeDirty = true;
    audio.talk();
    toast('◆ Waypoint set — golden route updated (X clears)');
  }
}

// ---- Render + loop ---------------------------------------------------------------
function render() {
  S.clickRegions = [];
  drawScene(ctx, S);
  if (S.screen === 'title') {
    drawTitle(ctx, S);
    if (S.panel === 'help') drawPanel(ctx, S);
  } else {
    drawHud(ctx, S);
    if (S.intro) drawIntro(ctx, S);
    if (S.panel !== 'none') drawPanel(ctx, S);
  }
}
let lastTime = performance.now();
let accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = clamp((now - lastTime) / 1000, 0, 0.25);
  lastTime = now;
  accumulator += elapsed;
  handleKeys();
  handleClick();
  while (accumulator >= STEP) {
    update(STEP);
    accumulator -= STEP;
  }
  render();
  input.endFrame();
}

if (shotName) {
  stageShot(S, shotName);
  S.objective = mainObjective(S);
  S.sideObj = sideObjective(S);
  // Step the living world so smoke, sails, fireflies and bubbles settle into frame,
  // holding the staged hour and weather still.
  const heldTime = S.time, heldWeather = S.weather;
  const heldPanel = S.panel;
  const heldCam = { ...S.cam };
  S.panel = 'none';
  for (let i = 0; i < 170; i++) {
    update(STEP);
    S.time = heldTime; S.weather = heldWeather;
    S.cam.x = heldCam.x; S.cam.y = heldCam.y; S.cam.zoom = heldCam.zoom;
  }
  S.panel = heldPanel;
  S.time = heldTime; S.weather = heldWeather;
  S.interactTarget = null; S.interactPrompt = '';
  S.routeDirty = true;
  updateRoute(1);
  render();
  render();
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
