// Living things: villagers with names and errands, farm animals, wildlife and particles.
import { clamp, dist } from './config.js';
import { createRandom } from './random.js';
import { isWater } from './worldgen.js';

/** The vale's people. `home` is their wander anchor; `role` wires them into quests. */
export const NPC_DEFS = [
  { id: 'maren', name: 'Elder Maren', role: 'elder', home: [1330, 1720], wander: 90,
    look: { cloak: '#7a4a7e', skin: '#e8b48c', hair: '#e8e2d4', bun: true, dress: true },
    lines: ['The five beacons have slept for a hundred years, child.',
      'Light them all, and the whole vale will glow like a lantern again.',
      'Take the cart if your feet tire — roads are kind to wheels.'] },
  { id: 'boro', name: 'Boro the Merchant', role: 'shop', home: [1245, 2055], wander: 26,
    look: { cloak: '#c96f35', skin: '#c98a5a', hair: '#3a2a1e', beard: '#3a2a1e', hat: '#e8a33c' },
    lines: ['Boots, maps, compasses, pies — Boro has it all!'] },
  { id: 'pip', name: 'Postmaster Pip', role: 'parcel', home: [1470, 1760], wander: 110,
    look: { cloak: '#3f6d9e', skin: '#f2c49b', hair: '#8a4a24', hat: '#2e4a6e' },
    lines: ['Parcels! Letters! The vale never stops writing.'] },
  { id: 'fern', name: 'Widow Fern', role: 'cat', home: [1130, 1980], wander: 80,
    look: { cloak: '#5d7d4a', skin: '#f2c49b', hair: '#b0a58e', bun: true, dress: true },
    lines: ['Have you seen my cat? Ginger, proud, answers to Miso.'] },
  { id: 'sella', name: 'Herbalist Sella', role: 'herbs', home: [800, 1900], wander: 90,
    look: { cloak: '#4a7d5a', skin: '#a86a44', hair: '#26303c', dress: true, hat: '#7a9a4a' },
    lines: ['Moonherbs glow faintly where the forest is old.'] },
  { id: 'tomas', name: 'Farmer Tomas', role: 'farmer', home: [1240, 2360], wander: 130,
    look: { cloak: '#a97c4c', skin: '#d99a68', hair: '#5a3a26', hat: '#e3c46a' },
    lines: ['Wheat’s high, sheep are fat. A good year, traveller.'] },
  { id: 'wren', name: 'Fisher Wren', role: 'fisher', home: [3440, 1520], wander: 70,
    look: { cloak: '#2e6e8f', skin: '#f2c49b', hair: '#c94a3c', hat: '#f2c14e' },
    lines: ['Mirror Lake is calm today. The isle beacon waits out there.',
      'Take my boat — just bring her back with the light lit.'] },
  { id: 'bram', name: 'Old Bram', role: 'keeper', home: [4460, 1030], wander: 70,
    look: { cloak: '#5a6472', skin: '#e8b48c', hair: '#e8e2d4', beard: '#e8e2d4', hat: '#3c4654' },
    lines: ['I keep the lighthouse. The beacons were my grandfather’s pride.',
      'On a clear night you can see every one of them from here.'] },
  { id: 'jun', name: 'Jun the Baker', role: 'villager', home: [1515, 2060], wander: 40,
    look: { cloak: '#e8dcc0', skin: '#f2c49b', hair: '#3a2a1e', dress: true },
    lines: ['Fresh honey buns! Still warm from the oven.'] },
  { id: 'ilo', name: 'Ilo the Shepherd', role: 'villager', home: [1060, 2560], wander: 150,
    look: { cloak: '#8a6a9e', skin: '#c98a5a', hair: '#26303c', hat: '#5d7d4a' },
    lines: ['The sheep know every path in the vale. I just follow.'] },
];

export function createNpcs(seed) {
  const rng = createRandom(seed ^ 0x9c0);
  return NPC_DEFS.map((def) => ({
    ...def,
    x: def.home[0], y: def.home[1],
    tx: def.home[0], ty: def.home[1],
    angle: rng.range(0, Math.PI * 2),
    walkPhase: 0, moving: false, wait: rng.range(0, 3),
    bubble: '', bubbleT: 0, seed: rng.next(),
  }));
}

/** Villagers amble around home, pause, and chat when the player is near. */
export function updateNpcs(npcs, dt, player, rng) {
  for (const npc of npcs) {
    const nearPlayer = dist(npc.x, npc.y, player.x, player.y) < 120;
    if (nearPlayer) {
      npc.moving = false;
      npc.angle = Math.atan2(player.y - npc.y, player.x - npc.x);
      if (npc.bubbleT <= 0 && rng.chance(dt * 0.12)) {
        npc.bubble = npc.lines[Math.floor(rng.next() * npc.lines.length)];
        npc.bubbleT = 3.4;
      }
    } else if (npc.wait > 0) {
      npc.wait -= dt; npc.moving = false;
    } else {
      const d = dist(npc.x, npc.y, npc.tx, npc.ty);
      if (d < 8) {
        npc.wait = rng.range(1.5, 5);
        const a = rng.range(0, Math.PI * 2), r = rng.range(0, npc.wander);
        npc.tx = npc.home[0] + Math.cos(a) * r;
        npc.ty = npc.home[1] + Math.sin(a) * r * 0.8;
      } else {
        npc.moving = true;
        npc.angle = Math.atan2(npc.ty - npc.y, npc.tx - npc.x);
        const sp = 52;
        npc.x += Math.cos(npc.angle) * sp * dt;
        npc.y += Math.sin(npc.angle) * sp * dt;
        npc.walkPhase += dt * 7;
      }
    }
    if (npc.bubbleT > 0) npc.bubbleT -= dt;
  }
}

export function createAnimals(seed) {
  const rng = createRandom(seed ^ 0xa111);
  const animals = [];
  const add = (kind, x, y, extra = {}) => animals.push({
    kind, x, y, home: [x, y], tx: x, ty: y, angle: rng.range(0, 6.28),
    phase: 0, moving: false, wait: rng.range(0, 3), seed: rng.next(), ...extra,
  });
  for (let i = 0; i < 7; i++) add('sheep', 1000 + rng.range(-160, 160), 2560 + rng.range(-90, 90));
  for (let i = 0; i < 6; i++) add('chicken', 1350 + rng.range(-260, 260), 1920 + rng.range(-160, 200),
    { color: ['#f7f2e4', '#e8b48c', '#c96f35'][i % 3] });
  for (let i = 0; i < 5; i++) add('duck', 3400 + rng.range(-140, 220), 1180 + rng.range(-120, 120), { mallard: i === 0 });
  for (let i = 0; i < 4; i++) add('deer', 620 + rng.range(-200, 200), 2250 + rng.range(-220, 220));
  add('cat', 620, 2050, { id: 'miso' });
  return animals;
}

export function updateAnimals(animals, dt, player, rng, catFollowing) {
  for (const a of animals) {
    if (a.kind === 'cat' && catFollowing) {
      const d = dist(a.x, a.y, player.x, player.y);
      a.moving = d > 46;
      if (a.moving) {
        a.angle = Math.atan2(player.y - a.y, player.x - a.x);
        const sp = d > 320 ? 330 : 215;
        a.x += Math.cos(a.angle) * sp * dt;
        a.y += Math.sin(a.angle) * sp * dt;
        a.phase += dt * 13;
      }
      continue;
    }
    if (a.wait > 0) { a.wait -= dt; a.moving = false; continue; }
    const d = dist(a.x, a.y, a.tx, a.ty);
    if (d < 10) {
      a.wait = rng.range(1, 4.5);
      const ang = rng.range(0, Math.PI * 2), r = rng.range(20, a.kind === 'duck' ? 190 : 130);
      a.tx = a.home[0] + Math.cos(ang) * r;
      a.ty = a.home[1] + Math.sin(ang) * r * 0.75;
      if (a.kind === 'duck' && !isWater(a.tx, a.ty)) { a.tx = a.home[0]; a.ty = a.home[1]; }
      if (a.kind !== 'duck' && isWater(a.tx, a.ty)) { a.tx = a.home[0]; a.ty = a.home[1]; }
    } else {
      a.moving = true;
      a.angle = Math.atan2(a.ty - a.y, a.tx - a.x);
      const sp = a.kind === 'duck' ? 42 : a.kind === 'chicken' ? 62 : 48;
      a.x += Math.cos(a.angle) * sp * dt;
      a.y += Math.sin(a.angle) * sp * dt;
      a.phase += dt * (a.kind === 'chicken' ? 16 : 8);
    }
  }
}

/** Tiny particle pool: sparks, splashes, dust, confetti, firework trails. */
export class Particles {
  constructor() { this.list = []; }
  spawn(p) { if (this.list.length < 900) this.list.push({ life: 1, vx: 0, vy: 0, g: 0, size: 3, color: '#ffd98a', ...p }); }
  burst(x, y, n, opts = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (opts.speed || 90) * (0.3 + Math.random());
      this.spawn({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (opts.lift || 30),
        g: opts.g ?? 130, life: opts.life || 0.9, maxLife: opts.life || 0.9,
        size: opts.size || 3.5, color: Array.isArray(opts.color) ? opts.color[i % opts.color.length] : (opts.color || '#ffd98a'),
        shape: opts.shape || 'circle',
      });
    }
  }
  update(dt) {
    for (const p of this.list) {
      p.life -= dt;
      p.vy += (p.g || 0) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
  }
  draw(ctx) {
    for (const p of this.list) {
      const a = clamp(p.life / (p.maxLife || 1), 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      if (p.shape === 'ring') {
        ctx.strokeStyle = p.color; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size * (1.6 - a), p.size * 0.45 * (1.6 - a), 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}

/** Ambient life: birds crossing the sky, butterflies by day, fireflies by night. */
export function createAmbient(seed) {
  const rng = createRandom(seed ^ 0xb12d);
  const birds = Array.from({ length: 9 }, () => ({
    x: rng.range(0, 4800), y: rng.range(0, 3600), vx: rng.range(38, 70), phase: rng.range(0, 9),
  }));
  const flies = Array.from({ length: 46 }, () => ({
    x: rng.range(0, 4800), y: rng.range(0, 3600), phase: rng.range(0, 9), hue: rng.next(),
  }));
  return { birds, flies };
}
export function updateAmbient(ambient, dt, t, cam) {
  for (const b of ambient.birds) {
    b.x += b.vx * dt; b.y += Math.sin(t * 0.7 + b.phase) * 14 * dt;
    if (b.x > cam.x + 1500) { b.x = cam.x - 900; b.y = cam.y + (Math.random() - 0.5) * 900; }
  }
  for (const f of ambient.flies) {
    f.x += Math.sin(t * 0.9 + f.phase * 3) * 22 * dt;
    f.y += Math.cos(t * 1.1 + f.phase * 2) * 18 * dt;
    // Keep the swarm loosely around the camera so it is always alive on screen.
    if (Math.abs(f.x - cam.x) > 950) f.x = cam.x + (Math.random() - 0.5) * 1300;
    if (Math.abs(f.y - cam.y) > 650) f.y = cam.y + (Math.random() - 0.5) * 800;
  }
}
