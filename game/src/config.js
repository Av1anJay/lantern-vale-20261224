// Lantern Vale — shared constants: view size, world size, speeds, palette, save key.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 4800;
export const WORLD_H = 3600;
export const SAVE_KEY = 'lantern-vale-save-v1';
export const STEP = 1 / 60;

/** Player speeds in world pixels per second, by travel mode and surface. */
export const SPEED = {
  walk: 178, sprint: 272, swim: 88,
  cart: 345, cartRoad: 445, boat: 305,
};
export const STAMINA_MAX = 100;
export const ENERGY_MAX = 100;
export const HEALTH_MAX = 100;
/** One in-game hour lasts this many real seconds (a full day is about 18 minutes). */
export const SECONDS_PER_HOUR = 45;

export const PALETTE = {
  ink: '#26303c', parchment: '#f6ead2', parchmentDark: '#e8d5ae',
  panel: 'rgba(24,32,44,0.82)', panelEdge: 'rgba(246,234,210,0.55)',
  gold: '#f2c14e', ember: '#ff9a3c', teal: '#2e8f86', cream: '#fff6e3',
  heart: '#e4574f', energy: '#f2c14e', stamina: '#7ecb6f',
};

export const FONT_TITLE = 'Georgia, "Times New Roman", serif';
export const FONT_UI = '"Segoe UI", system-ui, -apple-system, sans-serif';

export const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Shortest signed angle from a to b. */
export const angleDelta = (a, b) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};
