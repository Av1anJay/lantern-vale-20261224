// The vale itself: hand-placed landmarks, roads and beacons over procedural terrain.
// buildWorld(seed) scatters trees, rocks, flowers, collectibles and colliders; the terrain
// is painted once into an offscreen canvas that the renderer and the maps blit from.
import { WORLD_W, WORLD_H, clamp, lerp, smoothstep, dist } from './config.js';
import { createRandom, fbm, hash2 } from './random.js';

/** The river centre line: a lazy S running north to south through the vale. */
export const riverX = (y) => 2500 + 380 * Math.sin(y / 800 + 1.0);
export const riverHalf = (y) => 95 + 25 * Math.sin(y / 500);
export const LAKE = { x: 3750, y: 950, rx: 720, ry: 430 };
export const ISLAND = { x: 3750, y: 950, r: 150 };
export const OASIS = { x: 3820, y: 2920, rx: 190, ry: 120 };
export const VILLAGE = { x: 1350, y: 1850 };

/** The five beacon shrines of the main quest, spread so any route order works. */
export const BEACONS = [
  { id: 'hearth', name: 'Hearth Hill Beacon', short: 'Hearth Hill', x: 1870, y: 1400 },
  { id: 'snowpeak', name: 'Snowpeak Beacon', short: 'Snowpeak', x: 1500, y: 470 },
  { id: 'isle', name: 'Lake Isle Beacon', short: 'Lake Isle', x: 3750, y: 920 },
  { id: 'brighthold', name: 'Brighthold Beacon', short: 'Brighthold', x: 3910, y: 1850 },
  { id: 'ruin', name: 'Sunken Ruin Beacon', short: 'Sunken Ruin', x: 4280, y: 3010 },
];

/** Named places: discovery popups, map labels and fast-travel flavour. */
export const LANDMARKS = [
  { id: 'village', name: 'Lantern Village', x: 1350, y: 1850, r: 330, icon: 'village' },
  { id: 'windmill', name: 'Windmill Hill', x: 980, y: 1400, r: 260, icon: 'windmill' },
  { id: 'farms', name: 'Golden Farms', x: 1220, y: 2420, r: 340, icon: 'farm' },
  { id: 'whisperwood', name: 'The Whisperwood', x: 600, y: 2050, r: 380, icon: 'forest' },
  { id: 'emberbridge', name: 'Ember Bridge', x: 2435, y: 1855, r: 240, icon: 'bridge' },
  { id: 'southford', name: 'South Ford Bridge', x: 2135, y: 2760, r: 240, icon: 'bridge' },
  { id: 'lake', name: 'Mirror Lake', x: 3750, y: 950, r: 520, icon: 'lake' },
  { id: 'lighthouse', name: 'Lighthouse Point', x: 4500, y: 940, r: 300, icon: 'lighthouse' },
  { id: 'castle', name: 'Castle Brighthold', x: 4080, y: 2000, r: 360, icon: 'castle' },
  { id: 'oasis', name: 'Oasis of Palms', x: 3820, y: 2920, r: 300, icon: 'oasis' },
  { id: 'ruin', name: 'The Sunken Ruin', x: 4280, y: 3020, r: 320, icon: 'ruin' },
  { id: 'snowpeak', name: 'Snowpeak Shrine', x: 1500, y: 470, r: 320, icon: 'peak' },
  { id: 'dock', name: 'Fisher’s Dock', x: 3480, y: 1460, r: 240, icon: 'dock' },
];

/** Road graph nodes; edges double as the drawn roads and the route-finding graph. */
export const ROAD_NODES = {
  village: [1350, 1850], vEast: [1750, 1830], bridgeW: [2240, 1848], bridgeE: [2630, 1860],
  midEast: [3050, 1930], castleRoad: [3600, 2000], castle: [3960, 2050],
  dockBranch: [3300, 1650], dock: [3480, 1460], shore1: [4050, 1400],
  shore2: [4430, 1160], lighthouse: [4500, 990],
  windmillRoad: [1160, 1640], windmill: [1010, 1470], north1: [1200, 1100],
  pass: [1400, 730], snowbeacon: [1500, 510],
  hearthPath: [1620, 1630], hearth: [1870, 1430],
  farmRoad: [1300, 2140], farm: [1240, 2400], south1: [1720, 2600],
  sBridgeW: [1960, 2740], sBridgeE: [2320, 2780], desert1: [2950, 2900],
  oasisRoad: [3600, 2980], ruin: [4260, 3040], castleSouth: [4150, 2550],
  forestPath: [950, 1950], catClearing: [620, 2050],
};
export const ROAD_EDGES = [
  ['village', 'vEast'], ['vEast', 'bridgeW'], ['bridgeW', 'bridgeE'], ['bridgeE', 'midEast'],
  ['midEast', 'castleRoad'], ['castleRoad', 'castle'],
  ['midEast', 'dockBranch'], ['dockBranch', 'dock'], ['dock', 'shore1'],
  ['shore1', 'shore2'], ['shore2', 'lighthouse'],
  ['village', 'windmillRoad'], ['windmillRoad', 'windmill'], ['windmill', 'north1'],
  ['north1', 'pass'], ['pass', 'snowbeacon'],
  ['village', 'hearthPath'], ['hearthPath', 'hearth'],
  ['village', 'farmRoad'], ['farmRoad', 'farm'], ['farm', 'south1'],
  ['south1', 'sBridgeW'], ['sBridgeW', 'sBridgeE'], ['sBridgeE', 'desert1'],
  ['desert1', 'oasisRoad'], ['oasisRoad', 'ruin'],
  ['castle', 'castleSouth'], ['castleSouth', 'oasisRoad'],
  ['village', 'forestPath'], ['forestPath', 'catClearing'],
];
export const BRIDGES = [
  { a: ROAD_NODES.bridgeW, b: ROAD_NODES.bridgeE, name: 'Ember Bridge' },
  { a: ROAD_NODES.sBridgeW, b: ROAD_NODES.sBridgeE, name: 'South Ford Bridge' },
];

const FOREST_BLOBS = [
  [520, 1750, 520, 620], [620, 2450, 460, 520], [420, 1150, 420, 420],
  [3050, 1050, 380, 420], [3350, 2350, 420, 380], [2150, 900, 360, 340],
  [900, 3050, 520, 420], [2600, 3250, 420, 340],
];
const FIELDS = [
  { x: 880, y: 2320, w: 430, h: 270, rot: -0.06, crop: 'wheat' },
  { x: 1420, y: 2520, w: 400, h: 250, rot: 0.05, crop: 'green' },
  { x: 760, y: 1580, w: 340, h: 220, rot: 0.1, crop: 'wheat' },
  { x: 1560, y: 2180, w: 330, h: 210, rot: -0.04, crop: 'lavender' },
];

export function forestMask(x, y) {
  let m = 0;
  for (const [cx, cy, rx, ry] of FOREST_BLOBS) {
    const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    m = Math.max(m, smoothstep(1.15, 0.45, d));
  }
  return m;
}
export function desertMask(x, y) {
  return smoothstep(0.1, 1.15, (x - 3450) / 650 + (y - 2520) / 650);
}
/** Height of the northern mountain wall; the pass near x=1450 stays walkable. */
export function mountainLine(x) {
  return 600 + 150 * Math.sin(x / 520 + 0.7) + 90 * Math.sin(x / 210);
}
export function isMountain(x, y) {
  if (Math.abs(x - 1470) < 190 && y > 330) return false; // the Snowpeak pass
  return y < mountainLine(x) - 130;
}
export function waterDepth(x, y) {
  // Returns 0 on land, up to 1 in deep water.
  let d = 0;
  const rd = Math.abs(x - riverX(y)) / riverHalf(y);
  if (rd < 1) d = Math.max(d, 1 - rd);
  const ld = ((x - LAKE.x) / LAKE.rx) ** 2 + ((y - LAKE.y) / LAKE.ry) ** 2;
  if (ld < 1) d = Math.max(d, 1 - Math.sqrt(ld));
  const od = ((x - OASIS.x) / OASIS.rx) ** 2 + ((y - OASIS.y) / OASIS.ry) ** 2;
  if (od < 1) d = Math.max(d, 0.8 * (1 - Math.sqrt(od)));
  const id = dist(x, y, ISLAND.x, ISLAND.y);
  if (id < ISLAND.r) d = 0; // the beacon isle rises out of the lake
  return d;
}
export const isWater = (x, y) => waterDepth(x, y) > 0.04;

function segmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
  return dist(px, py, ax + dx * t, ay + dy * t);
}
/** Distance to the nearest road centre line (drives cart speed and scatter exclusion). */
export function roadDistance(x, y) {
  let best = 1e9;
  for (const [a, b] of ROAD_EDGES) {
    const [ax, ay] = ROAD_NODES[a], [bx, by] = ROAD_NODES[b];
    if (x < Math.min(ax, bx) - 90 || x > Math.max(ax, bx) + 90) continue;
    if (y < Math.min(ay, by) - 90 || y > Math.max(ay, by) + 90) continue;
    best = Math.min(best, segmentDistance(x, y, ax, ay, bx, by));
  }
  return best;
}
export const onBridge = (x, y) => BRIDGES.some(({ a, b }) =>
  segmentDistance(x, y, a[0], a[1], b[0], b[1]) < 46 &&
  x > Math.min(a[0], b[0]) - 10 && x < Math.max(a[0], b[0]) + 10);

/** Surface under a point, for movement rules and footstep sounds. */
export function surfaceAt(x, y) {
  if (onBridge(x, y)) return 'bridge';
  if (isWater(x, y)) return 'water';
  if (roadDistance(x, y) < 34) return 'road';
  if (isMountain(x, y)) return 'mountain';
  if (desertMask(x, y) > 0.55) return 'sand';
  if (y < mountainLine(x) + 40) return 'snow';
  return 'grass';
}

const HOUSES = [
  // Lantern Village ring around the square: x, y, w, roof colour, wall colour.
  [1120, 1680, 118, '#b5533c', '#f3e5c8'], [1330, 1620, 126, '#2e8f86', '#f7ecd4'],
  [1550, 1680, 112, '#7a4a7e', '#f3e5c8'], [1080, 1900, 108, '#c96f35', '#efe0c0'],
  [1620, 1920, 116, '#b5533c', '#f7ecd4'], [1180, 2100, 110, '#3f6d9e', '#f3e5c8'],
  [1520, 2110, 120, '#2e8f86', '#efe0c0'], [1350, 2180, 104, '#c96f35', '#f7ecd4'],
  [1150, 2320, 112, '#b5533c', '#f3e5c8'], // farmhouse
  [1380, 2470, 128, '#9c4a34', '#e8d3ac'], // barn
  [3420, 1560, 104, '#3f6d9e', '#f3e5c8'], // fisher cottage
  [4430, 1060, 100, '#b5533c', '#f7ecd4'], // lighthouse cottage
  [760, 1830, 100, '#5d7d4a', '#efe0c0'],   // herbalist hut
];
const STALLS = [
  { x: 1245, y: 1995, kind: 'goods', name: 'Boro’s Goods' },
  { x: 1385, y: 2015, kind: 'fruit', name: 'Fruit Stall' },
  { x: 1515, y: 1990, kind: 'bread', name: 'Bakery Stall' },
  { x: 1180, y: 1760, kind: 'cloth', name: 'Cloth Stall' },
];
const LAMPS = [
  [1260, 1760], [1440, 1760], [1260, 1960], [1440, 1960], [1350, 1850 - 120],
  [1750, 1790], [2240, 1800], [2630, 1810], [3050, 1880], [1010, 1420],
  [3480, 1410], [1960, 2690], [2320, 2730], [3960, 1990], [4500, 940],
];
const SHARD_SPOTS = [
  [980, 1330], [1500, 400], [1870, 1330], [2435, 1780], [3750, 820], [4500, 860],
  [3910, 1780], [4280, 2940], [620, 1980], [2135, 2690], [3820, 2850], [1350, 1700],
];
const HERB_SPOTS = [
  [700, 1900], [520, 2250], [860, 1700], [3100, 1000], [3300, 2300],
  [2100, 850], [1050, 2950], [2600, 3180], [440, 1300], [1700, 1150],
];

/** Build every placed thing in the vale for a seed. */
export function buildWorld(seed) {
  const rng = createRandom(seed ^ 0x51ab);
  const objects = [];   // drawn sorted by y: trees, houses, landmarks…
  const colliders = []; // {x,y,r}
  const add = (o) => { objects.push(o); if (o.r) colliders.push({ x: o.x, y: o.y, r: o.r }); return o; };

  for (const [x, y, w, roof, wall] of HOUSES) add({ kind: 'house', x, y, w, roof, wall, r: w * 0.42, seed: rng.next() });
  for (const s of STALLS) add({ kind: 'stall', ...s, r: 44, seed: rng.next() });
  add({ kind: 'fountain', x: VILLAGE.x, y: VILLAGE.y, r: 46 });
  add({ kind: 'windmill', x: 980, y: 1400, r: 52 });
  add({ kind: 'lighthouse', x: 4540, y: 880, r: 46 });
  add({ kind: 'castle', x: 4080, y: 1980, r: 150 });
  add({ kind: 'ruin', x: 4280, y: 3030, r: 90 });
  add({ kind: 'dock', x: 3520, y: 1420, r: 0 });
  add({ kind: 'dock', x: 3750, y: 1085, r: 0 });
  for (const b of BEACONS) add({ kind: 'beacon', x: b.x, y: b.y, id: b.id, r: 30 });
  for (const [x, y] of LAMPS) add({ kind: 'lamp', x, y, r: 8 });
  // Northern peaks and the great north-west summit.
  add({ kind: 'peak', x: 600, y: 1150, w: 400, seed: 0.3, r: 130 });
  for (let x = 150; x < WORLD_W; x += 430) {
    add({ kind: 'peak', x: x + rng.range(-70, 70), y: mountainLine(x) - rng.range(120, 230), w: rng.range(380, 560), seed: rng.next() });
  }
  // Hills under the Hearth beacon and the castle.
  add({ kind: 'hill', x: 1870, y: 1430, w: 430 });
  add({ kind: 'hill', x: 4000, y: 1960, w: 560 });

  // Scattered nature, kept off roads, water, the village square and steep rock.
  const clearOf = (x, y, pad = 0) =>
    !isWater(x, y) && roadDistance(x, y) > 52 + pad &&
    dist(x, y, VILLAGE.x, VILLAGE.y) > 330 && !isMountain(x, y) &&
    BEACONS.every((b) => dist(x, y, b.x, b.y) > 110) &&
    HOUSES.every(([hx, hy]) => dist(x, y, hx, hy) > 105);
  let placedTrees = 0;
  for (let i = 0; i < 5200 && placedTrees < 780; i++) {
    const x = rng.range(70, WORLD_W - 70), y = rng.range(330, WORLD_H - 70);
    const forest = forestMask(x, y), desert = desertMask(x, y);
    const density = 0.05 + forest * 0.9 + (y < 900 ? 0.35 : 0);
    if (!rng.chance(density) || desert > 0.45 || !clearOf(x, y)) continue;
    const pine = y < 1050 || rng.chance(0.3);
    add({ kind: pine ? 'pine' : 'tree', x, y, s: rng.range(0.8, 1.35), seed: rng.next(), r: 11 });
    placedTrees++;
  }
  for (let i = 0; i < 260; i++) { // rocks, cacti, palms, bushes
    const x = rng.range(70, WORLD_W - 70), y = rng.range(300, WORLD_H - 70);
    if (!clearOf(x, y, -14)) continue;
    const desert = desertMask(x, y);
    if (desert > 0.5 && rng.chance(0.75)) add({ kind: 'cactus', x, y, s: rng.range(0.8, 1.3), seed: rng.next(), r: 10 });
    else if (rng.chance(0.45)) add({ kind: 'rock', x, y, s: rng.range(0.7, 1.5), seed: rng.next(), r: 14 });
    else add({ kind: 'bush', x, y, s: rng.range(0.8, 1.3), seed: rng.next() });
  }
  for (let i = 0; i < 16; i++) { // oasis palms
    const a = rng.range(0, Math.PI * 2);
    const x = OASIS.x + Math.cos(a) * rng.range(210, 300), y = OASIS.y + Math.sin(a) * rng.range(140, 210);
    if (!isWater(x, y)) add({ kind: 'palm', x, y, s: rng.range(0.9, 1.25), seed: rng.next(), r: 10 });
  }
  for (let i = 0; i < 26; i++) { // willows along the river banks
    const y = rng.range(500, WORLD_H - 300);
    const x = riverX(y) + (rng.chance(0.5) ? -1 : 1) * (riverHalf(y) + rng.range(26, 70));
    if (clearOf(x, y, -20)) add({ kind: 'willow', x, y, s: rng.range(0.9, 1.2), seed: rng.next(), r: 11 });
  }
  // Fences and hay bales around the farms.
  for (let i = 0; i < 9; i++) add({ kind: 'hay', x: rng.range(820, 1650), y: rng.range(2250, 2650), seed: rng.next(), r: 16 });
  add({ kind: 'signpost', x: 1420, y: 1920, text: 'Beacons →' });
  add({ kind: 'signpost', x: 2200, y: 1790, text: 'Ember Bridge' });
  add({ kind: 'signpost', x: 3440, y: 1500, text: 'Boats' });

  const shards = SHARD_SPOTS.map(([x, y], i) => ({ id: 'shard' + i, x, y, taken: false }));
  const herbs = HERB_SPOTS.map(([x, y], i) => ({ id: 'herb' + i, x, y, taken: false }));
  const coins = [];
  for (const [a, b] of ROAD_EDGES) {
    const [ax, ay] = ROAD_NODES[a], [bx, by] = ROAD_NODES[b];
    const n = Math.floor(dist(ax, ay, bx, by) / 260);
    for (let i = 1; i <= n; i++) {
      if (!rng.chance(0.72)) continue;
      const t = i / (n + 1);
      coins.push({ id: 'coin' + coins.length, x: lerp(ax, bx, t) + rng.range(-46, 46), y: lerp(ay, by, t) + rng.range(-46, 46), taken: false });
    }
  }
  return { objects, colliders, shards, herbs, coins, fields: FIELDS, seed };
}

// ---- Terrain painting -------------------------------------------------------
function mixColor(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}
const C = {
  meadowA: [106, 168, 74], meadowB: [150, 199, 96], dryGrass: [186, 196, 105],
  forestFloor: [74, 128, 66], sand: [236, 217, 160], desert: [232, 192, 120],
  desertDeep: [219, 168, 96], rock: [141, 143, 163], snow: [244, 248, 255],
  waterShallow: [127, 212, 224], waterDeep: [45, 130, 168],
};
function terrainColor(x, y, seed) {
  const n = fbm(x / 520, y / 520, seed, 4);
  const fine = fbm(x / 90, y / 90, seed + 7, 2);
  let col = mixColor(C.meadowA, C.meadowB, n);
  col = mixColor(col, C.dryGrass, smoothstep(0.62, 0.85, fbm(x / 700 + 9, y / 700, seed + 3, 3)) * 0.55);
  col = mixColor(col, C.forestFloor, forestMask(x, y) * 0.75);
  const desert = desertMask(x, y);
  col = mixColor(col, mixColor(C.desert, C.desertDeep, fbm(x / 300, y / 300, seed + 5, 3)), desert);
  const line = mountainLine(x);
  col = mixColor(col, C.rock, smoothstep(line + 60, line - 120, y));
  col = mixColor(col, C.snow, smoothstep(line - 60, line - 330, y));
  const depth = waterDepth(x, y);
  // Sandy shore where land meets water.
  const shore = smoothstep(0.35, 0.02, Math.abs(depth - 0.0)) * (depth === 0 ? shoreNear(x, y) : 0);
  col = mixColor(col, C.sand, clamp(shore, 0, 1) * 0.9);
  if (depth > 0) col = mixColor(C.waterShallow, C.waterDeep, clamp(depth * 1.6, 0, 1));
  const v = 0.94 + fine * 0.12;
  return [col[0] * v, col[1] * v, col[2] * v];
}
function shoreNear(x, y) {
  // Cheap shoreline test: is any neighbour a few steps away in water?
  return (isWater(x + 26, y) || isWater(x - 26, y) || isWater(x, y + 26) || isWater(x, y - 26)) ? 1 : 0;
}

/** Paint the whole vale at half scale; returns {canvas, scale}. */
export function paintTerrain(seed) {
  const scale = 0.5;
  const w = Math.floor(WORLD_W * scale), h = Math.floor(WORLD_H * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const data = img.data;
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const [r, g, b] = terrainColor(px / scale, py / scale, seed);
      const i = (py * w + px) * 4;
      data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  ctx.save();
  ctx.scale(scale, scale);
  paintFields(ctx, seed);
  paintRoads(ctx, seed);
  paintWaterSparkle(ctx, seed);
  ctx.restore();
  return { canvas, scale };
}
function paintFields(ctx, seed) {
  const rng = createRandom(seed ^ 0xf1e1);
  for (const f of FIELDS) {
    ctx.save();
    ctx.translate(f.x, f.y); ctx.rotate(f.rot);
    const base = f.crop === 'wheat' ? '#e3c46a' : f.crop === 'lavender' ? '#9a86c8' : '#7fae4e';
    const row = f.crop === 'wheat' ? '#cfa94e' : f.crop === 'lavender' ? '#7d68b0' : '#67953c';
    ctx.fillStyle = base;
    roundRect(ctx, -f.w / 2, -f.h / 2, f.w, f.h, 18); ctx.fill();
    ctx.strokeStyle = row; ctx.lineWidth = 7;
    for (let x = -f.w / 2 + 16; x < f.w / 2 - 8; x += 30) {
      ctx.beginPath(); ctx.moveTo(x, -f.h / 2 + 10); ctx.lineTo(x + rng.range(-4, 4), f.h / 2 - 10); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(122,90,50,0.55)'; ctx.lineWidth = 5;
    roundRect(ctx, -f.w / 2, -f.h / 2, f.w, f.h, 18); ctx.stroke();
    ctx.restore();
  }
}
function paintRoads(ctx, seed) {
  const rng = createRandom(seed ^ 0x90ad);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const pass of [[64, '#c9ae74'], [50, '#e3cf9f'], [34, '#ecd9ab']]) {
    ctx.strokeStyle = pass[1]; ctx.lineWidth = pass[0];
    for (const [a, b] of ROAD_EDGES) {
      const [ax, ay] = ROAD_NODES[a], [bx, by] = ROAD_NODES[b];
      ctx.beginPath(); ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo((ax + bx) / 2 + rng.range(-14, 14), (ay + by) / 2 + rng.range(-14, 14), bx, by);
      ctx.stroke();
    }
  }
  // Village square cobbles.
  ctx.fillStyle = '#d9c49a';
  ctx.beginPath(); ctx.ellipse(VILLAGE.x, VILLAGE.y, 240, 190, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(160,130,84,0.5)'; ctx.lineWidth = 4;
  for (let r = 50; r < 235; r += 46) {
    ctx.beginPath(); ctx.ellipse(VILLAGE.x, VILLAGE.y, r, r * 0.79, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // Stepping stones and pebbles sprinkled on the roads.
  ctx.fillStyle = 'rgba(150,124,80,0.5)';
  for (let i = 0; i < 900; i++) {
    const [a, b] = ROAD_EDGES[rng.int(0, ROAD_EDGES.length - 1)];
    const [ax, ay] = ROAD_NODES[a], [bx, by] = ROAD_NODES[b];
    const t = rng.next();
    ctx.beginPath();
    ctx.ellipse(lerp(ax, bx, t) + rng.range(-22, 22), lerp(ay, by, t) + rng.range(-22, 22), rng.range(3, 7), rng.range(2, 4), rng.range(0, 3), 0, Math.PI * 2);
    ctx.fill();
  }
}
function paintWaterSparkle(ctx, seed) {
  const rng = createRandom(seed ^ 0x5ea);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 420; i++) {
    const x = rng.range(0, WORLD_W), y = rng.range(0, WORLD_H);
    if (!isWater(x, y)) continue;
    const len = rng.range(14, 40);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + rng.range(-3, 3)); ctx.stroke();
  }
}
export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
export { hash2 };
