// Quests, the market shop, and road-graph route finding for the quest tracker and maps.
import { dist } from './config.js';
import { BEACONS, ROAD_NODES, ROAD_EDGES } from './worldgen.js';

export function createQuests() {
  return {
    main: { stage: 'unlit', lit: [] }, // stage: unlit -> done (all five lit)
    parcel: { stage: 'none' },         // none -> carrying -> done
    cat: { stage: 'none' },            // none -> searching -> following -> done
    herbs: { stage: 'none', gathered: 0 }, // none -> gathering -> done
  };
}

export const SHOP_ITEMS = [
  { id: 'boots', name: 'Trail Boots', price: 60, icon: '🥾', desc: 'Walk and sprint 18% faster, everywhere.' },
  { id: 'compass', name: 'Star Compass', price: 45, icon: '🧭', desc: 'Star shards glimmer on your minimap.' },
  { id: 'map', name: 'Vale Map', price: 40, icon: '🗺', desc: 'Every landmark named on the full map.' },
  { id: 'oil', name: 'Bright Lantern Oil', price: 35, icon: '🏮', desc: 'Your lantern glows twice as wide at night.' },
  { id: 'meal', name: 'Hearty Meal', price: 12, icon: '🍲', desc: 'Restores energy. Eat with Q.' },
  { id: 'pie', name: 'Apple Pie', price: 8, icon: '🥧', desc: 'A small, happy energy restore. Eat with Q.' },
];

/** The current main objective: nearest unlit beacon, or the village celebration. */
export function mainObjective(state) {
  const unlit = BEACONS.filter((b) => !state.quests.main.lit.includes(b.id));
  if (!unlit.length) {
    return { title: 'The Vale Glows Again', task: 'Return to Lantern Village', x: 1350, y: 1850, beacon: null };
  }
  const p = state.player;
  const nearest = unlit.reduce((best, b) =>
    dist(p.x, p.y, b.x, b.y) < dist(p.x, p.y, best.x, best.y) ? b : best, unlit[0]);
  return {
    title: `Relight the Five Beacons (${state.quests.main.lit.length}/5)`,
    task: `Light the ${nearest.name}`,
    x: nearest.x, y: nearest.y, beacon: nearest,
  };
}

/** Side-quest target, if one is active, for the journal and tracker sub-line. */
export function sideObjective(state) {
  const q = state.quests;
  if (q.parcel.stage === 'carrying') return { task: 'Deliver the parcel to Farmer Tomas', x: 1240, y: 2360 };
  if (q.cat.stage === 'searching') return { task: 'Find Miso the cat in the Whisperwood', x: 620, y: 2050 };
  if (q.cat.stage === 'following') return { task: 'Bring Miso home to Widow Fern', x: 1130, y: 1980 };
  if (q.herbs.stage === 'gathering') return { task: `Gather moonherbs for Sella (${Math.min(q.herbs.gathered, 5)}/5)`, x: 800, y: 1900 };
  return null;
}

const adjacency = new Map();
for (const id of Object.keys(ROAD_NODES)) adjacency.set(id, []);
for (const [a, b] of ROAD_EDGES) {
  const [ax, ay] = ROAD_NODES[a], [bx, by] = ROAD_NODES[b];
  const w = dist(ax, ay, bx, by);
  adjacency.get(a).push([b, w]);
  adjacency.get(b).push([a, w]);
}
function nearestNode(x, y) {
  let best = null, bestD = 1e18;
  for (const [id, [nx, ny]] of Object.entries(ROAD_NODES)) {
    const d = dist(x, y, nx, ny);
    if (d < bestD) { bestD = d; best = id; }
  }
  return best;
}
/**
 * A route the traveller could actually walk: player -> nearest road node ->
 * Dijkstra along the road graph -> target. Falls back to a straight line when
 * the target is off-road (the lake isle, a waypoint in the wilds).
 */
export function findRoute(x0, y0, x1, y1) {
  const start = nearestNode(x0, y0), goal = nearestNode(x1, y1);
  const offRoad = dist(x1, y1, ...ROAD_NODES[goal]) > 420 || dist(x0, y0, ...ROAD_NODES[start]) > 620;
  if (offRoad || start === goal) return [[x0, y0], [x1, y1]];
  const distMap = new Map([[start, 0]]);
  const prev = new Map();
  const queue = [[0, start]];
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [d, id] = queue.shift();
    if (id === goal) break;
    if (d > (distMap.get(id) ?? 1e18)) continue;
    for (const [next, w] of adjacency.get(id)) {
      const nd = d + w;
      if (nd < (distMap.get(next) ?? 1e18)) {
        distMap.set(next, nd);
        prev.set(next, id);
        queue.push([nd, next]);
      }
    }
  }
  if (!prev.has(goal) && goal !== start) return [[x0, y0], [x1, y1]];
  const nodes = [];
  let cur = goal;
  while (cur) { nodes.unshift(ROAD_NODES[cur]); cur = prev.get(cur); }
  return [[x0, y0], ...nodes, [x1, y1]];
}
export function routeLength(route) {
  let total = 0;
  for (let i = 1; i < route.length; i++) total += dist(route[i - 1][0], route[i - 1][1], route[i][0], route[i][1]);
  return total;
}
