// Heads-up display and every panel: quest tracker, minimap, full map, journal,
// inventory, shop, dialogue, title, pause, help and the victory screen.
// Panels register click regions on S.clickRegions for main.js to dispatch.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, PALETTE, FONT_TITLE, FONT_UI, clamp, dist } from './config.js';
import { BEACONS, LANDMARKS, roundRect } from './worldgen.js';
import { SHOP_ITEMS } from './quests.js';

function panel(ctx, x, y, w, h, fill = PALETTE.panel) {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
}
function text(ctx, str, x, y, font, color = PALETTE.cream, align = 'left') {
  ctx.font = font; ctx.fillStyle = color;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function wrapText(ctx, str, x, y, maxWidth, lineHeight, font, color) {
  ctx.font = font;
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + ' ' + word).width > maxWidth && line) {
      text(ctx, line, x, yy, font, color); yy += lineHeight; line = word;
    } else line = line ? line + ' ' + word : word;
  }
  if (line) text(ctx, line, x, yy, font, color);
  return yy + lineHeight;
}
function button(ctx, S, x, y, w, h, label, action, opts = {}) {
  const hover = S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + h;
  ctx.fillStyle = opts.disabled ? 'rgba(90,100,114,0.55)' : hover ? '#2e8f86' : 'rgba(46,80,96,0.92)';
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = opts.primary ? PALETTE.gold : PALETTE.panelEdge;
  ctx.lineWidth = opts.primary ? 2.5 : 1.6;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, `600 ${opts.size || 17}px ${FONT_UI}`,
    opts.disabled ? 'rgba(255,246,227,0.5)' : PALETTE.cream, 'center');
  if (!opts.disabled) S.clickRegions.push({ x, y, w, h, action });
  return hover;
}

/** Letterboxed story cards over the opening camera sweep. */
export function drawIntro(ctx, S) {
  const u = S.intro.t / S.intro.dur;
  const bar = 64 * Math.min(1, S.intro.t * 2, (1 - u) * 6 + 0.001);
  ctx.fillStyle = 'rgba(8,12,20,0.88)';
  ctx.fillRect(0, 0, VIEW_W, bar);
  ctx.fillRect(0, VIEW_H - bar, VIEW_W, bar);
  const lines = [
    'A hundred years ago, the five beacons of Lantern Vale went dark.',
    'Tonight the festival waits — and the vale is yours to wander.',
    'Relight the beacons, in any order. Begin in the village square.',
  ];
  const idx = Math.min(2, Math.floor(u * 3));
  const local = u * 3 - idx;
  const alpha = Math.min(1, local * 5, (1 - local) * 5);
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  text(ctx, lines[idx], VIEW_W / 2, VIEW_H - bar / 2 - 4,
    `italic 600 21px ${FONT_TITLE}`, PALETTE.cream, 'center');
  ctx.restore();
  text(ctx, 'WASD / click to take control', VIEW_W - 18, bar / 2,
    `13px ${FONT_UI}`, 'rgba(255,246,227,0.6)', 'right');
}

/** Golden arrow pinned to the screen edge when the objective is off-screen. */
function drawObjectiveEdgeArrow(ctx, S) {
  const obj = S.objective;
  if (!obj || S.panel !== 'none') return;
  const zoom = S.cam.zoom;
  const sx = (obj.x - S.cam.x) * zoom + VIEW_W / 2;
  const sy = (obj.y - S.cam.y) * zoom + VIEW_H / 2;
  const margin = 54;
  if (sx > margin && sx < VIEW_W - margin && sy > margin && sy < VIEW_H - margin) return;
  const cx = VIEW_W / 2, cy = VIEW_H / 2;
  const ang = Math.atan2(sy - cy, sx - cx);
  const ex = clamp(sx, margin, VIEW_W - margin);
  const ey = clamp(sy, margin + 40, VIEW_H - margin);
  const pulse = 1 + Math.sin(S.t * 4) * 0.12;
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(ang);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = 'rgba(24,32,44,0.72)';
  ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(12, 0); ctx.lineTo(-7, -8); ctx.lineTo(-2, 0); ctx.lineTo(-7, 8);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  const metres = Math.round(dist(S.player.x, S.player.y, obj.x, obj.y) / 10);
  text(ctx, `${metres} m`, ex, ey + 32, `700 13px ${FONT_UI}`, PALETTE.gold, 'center');
}

export function drawHud(ctx, S) {
  drawObjectiveEdgeArrow(ctx, S);
  drawQuestTracker(ctx, S);
  drawMinimap(ctx, S);
  drawVitals(ctx, S);
  drawPurse(ctx, S);
  if (S.banner) drawBanner(ctx, S);
  drawToasts(ctx, S);
  if (S.interactPrompt && S.panel === 'none') {
    ctx.font = `600 16px ${FONT_UI}`;
    const w = ctx.measureText(S.interactPrompt).width + 44;
    panel(ctx, VIEW_W / 2 - w / 2, VIEW_H - 86, w, 38, 'rgba(24,32,44,0.78)');
    text(ctx, S.interactPrompt, VIEW_W / 2, VIEW_H - 66, `600 16px ${FONT_UI}`, PALETTE.cream, 'center');
  }
  text(ctx, 'WASD move · Shift sprint · E interact · M map · J journal · Tab pack · Q eat · Esc pause',
    VIEW_W / 2, VIEW_H - 22, `13px ${FONT_UI}`, 'rgba(255,246,227,0.75)', 'center');
}

function drawQuestTracker(ctx, S) {
  const obj = S.objective;
  const x = 18, y = 18, w = 348;
  const h = S.sideObj ? 118 : 92;
  panel(ctx, x, y, w, h);
  // Lantern bullet.
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(x + 26, y + 27, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6238';
  roundRect(ctx, x + 19, y + 12, 14, 6, 2); ctx.fill();
  text(ctx, obj.title, x + 46, y + 27, `700 17px ${FONT_UI}`, PALETTE.gold);
  text(ctx, obj.task, x + 24, y + 56, `600 16px ${FONT_UI}`);
  // Distance and direction arrow to the objective.
  const p = S.player;
  const metres = Math.round(dist(p.x, p.y, obj.x, obj.y) / 10);
  const ang = Math.atan2(obj.y - p.y, obj.x - p.x);
  const ax = x + w - 92, ay = y + 56;
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(13, 0); ctx.lineTo(-8, -8); ctx.lineTo(-3, 0); ctx.lineTo(-8, 8);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  text(ctx, `${metres} m`, x + w - 20, y + 56, `700 15px ${FONT_UI}`, PALETTE.cream, 'right');
  // Beacon pips.
  BEACONS.forEach((b, i) => {
    const lit = S.quests.main.lit.includes(b.id);
    const px = x + 30 + i * 30, py = y + h - 17;
    ctx.fillStyle = lit ? PALETTE.gold : 'rgba(255,246,227,0.28)';
    ctx.save(); ctx.translate(px, py); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-6, -6, 12, 12); ctx.restore();
  });
  text(ctx, 'beacons', x + 186, y + h - 17, `12px ${FONT_UI}`, 'rgba(255,246,227,0.65)');
  if (S.sideObj) {
    text(ctx, '◆ ' + S.sideObj.task, x + 24, y + h - 42, `14px ${FONT_UI}`, '#a8d8ce');
  }
}

const MAP_W = 224, MAP_H = 168;
function drawMinimap(ctx, S) {
  const x = VIEW_W - MAP_W - 18, y = 18;
  ctx.save();
  roundRect(ctx, x, y, MAP_W, MAP_H, 12); ctx.clip();
  ctx.drawImage(S.terrain.canvas, x, y, MAP_W, MAP_H);
  ctx.fillStyle = 'rgba(246,234,210,0.14)';
  ctx.fillRect(x, y, MAP_W, MAP_H);
  const mx = (wx) => x + (wx / WORLD_W) * MAP_W;
  const my = (wy) => y + (wy / WORLD_H) * MAP_H;
  if (S.route) {
    ctx.strokeStyle = 'rgba(255,180,60,0.95)'; ctx.lineWidth = 2.4;
    ctx.setLineDash([5, 4]); ctx.lineDashOffset = -S.t * 22;
    ctx.beginPath();
    S.route.forEach(([wx, wy], i) => ctx[i ? 'lineTo' : 'moveTo'](mx(wx), my(wy)));
    ctx.stroke(); ctx.setLineDash([]);
  }
  for (const lm of LANDMARKS) {
    if (!S.discovered.includes(lm.id) && !S.inventory.map) continue;
    ctx.fillStyle = 'rgba(255,246,227,0.9)';
    ctx.beginPath(); ctx.arc(mx(lm.x), my(lm.y), 2.6, 0, Math.PI * 2); ctx.fill();
  }
  for (const b of BEACONS) {
    const lit = S.quests.main.lit.includes(b.id);
    ctx.fillStyle = lit ? PALETTE.gold : 'rgba(70,80,95,0.9)';
    ctx.save(); ctx.translate(mx(b.x), my(b.y)); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4.5, -4.5, 9, 9);
    ctx.strokeStyle = '#fff6e3'; ctx.lineWidth = 1.4; ctx.strokeRect(-4.5, -4.5, 9, 9);
    ctx.restore();
  }
  if (S.inventory.compass) {
    ctx.fillStyle = '#ffe9a8';
    for (const s of S.world.shards) {
      if (s.taken) continue;
      ctx.beginPath(); ctx.arc(mx(s.x), my(s.y), 2.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (S.waypoint) {
    ctx.fillStyle = '#4fd8c8';
    ctx.save(); ctx.translate(mx(S.waypoint.x), my(S.waypoint.y)); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4, -4, 8, 8); ctx.restore();
  }
  // Objective star.
  const obj = S.objective;
  ctx.fillStyle = '#ffdf6e';
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 4.5 : 9.5;
    ctx[i ? 'lineTo' : 'moveTo'](mx(obj.x) + Math.cos(a) * r, my(obj.y) + Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Player arrow.
  const p = S.player;
  ctx.save(); ctx.translate(mx(p.x), my(p.y)); ctx.rotate(p.angle);
  ctx.fillStyle = '#fff6e3';
  ctx.strokeStyle = '#26303c'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(9, 0); ctx.lineTo(-6, -5.5); ctx.lineTo(-2.5, 0); ctx.lineTo(-6, 5.5);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2.5;
  roundRect(ctx, x, y, MAP_W, MAP_H, 12); ctx.stroke();
  text(ctx, 'N', x + MAP_W - 14, y + 14, `700 13px ${FONT_UI}`, PALETTE.cream, 'center');
  drawClock(ctx, S, x, y + MAP_H + 12);
}
function drawClock(ctx, S, x, y) {
  const w = MAP_W, h = 56;
  panel(ctx, x, y, w, h, 'rgba(24,32,44,0.78)');
  const cx = x + 30, cy = y + 22;
  ctx.strokeStyle = 'rgba(255,246,227,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 15, Math.PI, 0); ctx.stroke();
  const dayFrac = clamp((S.time - 6) / 13, 0, 1);
  const isDay = S.time >= 6 && S.time < 19;
  const a = Math.PI + dayFrac * Math.PI;
  ctx.fillStyle = isDay ? PALETTE.gold : '#dfe8f5';
  ctx.beginPath();
  ctx.arc(cx + Math.cos(a) * 15, cy + Math.sin(a) * 15, isDay ? 6 : 5, 0, Math.PI * 2);
  ctx.fill();
  const hh = Math.floor(S.time), mm = Math.floor((S.time - hh) * 60);
  const clock = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const weatherLabel = { sun: 'Sunny', cloudy: 'Cloudy', rain: 'Rain', fog: 'Fog' }[S.weather];
  text(ctx, `${clock} · ${weatherLabel}`, x + 58, cy, `600 15px ${FONT_UI}`);
  const place = S.currentPlace || 'The Open Vale';
  text(ctx, '📍 ' + place, x + 58, y + 44, `12.5px ${FONT_UI}`, 'rgba(255,246,227,0.8)');
}
function bar(ctx, x, y, w, frac, color, icon, label) {
  text(ctx, icon, x + 9, y + 9, `14px ${FONT_UI}`, PALETTE.cream, 'center');
  ctx.fillStyle = 'rgba(10,16,28,0.55)';
  roundRect(ctx, x + 22, y, w, 17, 8); ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0.01) { roundRect(ctx, x + 24, y + 2, (w - 4) * clamp(frac, 0, 1), 13, 6); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,246,227,0.4)'; ctx.lineWidth = 1.4;
  roundRect(ctx, x + 22, y, w, 17, 8); ctx.stroke();
  if (label) text(ctx, label, x + 30 + w, y + 9, `12px ${FONT_UI}`, 'rgba(255,246,227,0.8)');
}
function drawVitals(ctx, S) {
  const p = S.player;
  const x = 18, y = VIEW_H - 118;
  panel(ctx, x, y, 252, 76, 'rgba(24,32,44,0.72)');
  bar(ctx, x + 10, y + 9, 150, p.health / 100, PALETTE.heart, '❤', `${Math.ceil(p.health)}`);
  bar(ctx, x + 10, y + 31, 150, p.energy / 100, PALETTE.energy, '🍞', `${Math.ceil(p.energy)}`);
  bar(ctx, x + 10, y + 53, 150, p.stamina / 100, PALETTE.stamina, '⚡', p.swimming ? 'swim' : '');
}
function drawPurse(ctx, S) {
  const w = 252, x = VIEW_W - w - 18, y = VIEW_H - 118;
  panel(ctx, x, y, w, 76, 'rgba(24,32,44,0.72)');
  text(ctx, `🪙 ${S.coins}`, x + 18, y + 22, `700 17px ${FONT_UI}`, PALETTE.gold);
  text(ctx, `✦ ${S.shardsCollected}/12 shards`, x + 104, y + 22, `600 15px ${FONT_UI}`);
  text(ctx, `🍲 ${S.inventory.food} food`, x + 18, y + 50, `600 15px ${FONT_UI}`);
  const modeLabel = { foot: '🚶 On foot', cart: '🐴 Lantern cart', boat: '⛵ Sail boat' }[S.player.mode];
  text(ctx, modeLabel, x + w - 16, y + 50, `600 15px ${FONT_UI}`, '#a8d8ce', 'right');
}
function drawBanner(ctx, S) {
  const b = S.banner;
  const alpha = clamp(Math.min(b.t / 0.5, (4.2 - b.t) / 0.8), 0, 1);
  ctx.save(); ctx.globalAlpha = alpha;
  text(ctx, '✦  DISCOVERED  ✦', VIEW_W / 2, 86, `700 15px ${FONT_UI}`, PALETTE.gold, 'center');
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  text(ctx, b.title, VIEW_W / 2, 122, `700 42px ${FONT_TITLE}`, PALETTE.cream, 'center');
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  if (b.sub) text(ctx, b.sub, VIEW_W / 2, 152, `italic 17px ${FONT_TITLE}`, 'rgba(255,246,227,0.92)', 'center');
  ctx.restore();
}
function drawToasts(ctx, S) {
  S.toasts.forEach((toast, i) => {
    const alpha = clamp(Math.min(toast.t / 0.3, (3.6 - toast.t) / 0.6), 0, 1);
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.font = `600 15px ${FONT_UI}`;
    const w = ctx.measureText(toast.text).width + 36;
    const y = VIEW_H - 196 - i * 42;
    panel(ctx, VIEW_W / 2 - w / 2, y, w, 34, 'rgba(24,32,44,0.8)');
    text(ctx, toast.text, VIEW_W / 2, y + 18, `600 15px ${FONT_UI}`, PALETTE.cream, 'center');
    ctx.restore();
  });
}

// ---- Panels -----------------------------------------------------------------
export function drawPanel(ctx, S) {
  if (S.panel === 'map') drawFullMap(ctx, S);
  else if (S.panel === 'journal') drawJournal(ctx, S);
  else if (S.panel === 'inventory') drawInventory(ctx, S);
  else if (S.panel === 'shop') drawShop(ctx, S);
  else if (S.panel === 'dialogue') drawDialogue(ctx, S);
  else if (S.panel === 'help') drawHelp(ctx, S);
  else if (S.panel === 'pause') drawPause(ctx, S);
  else if (S.panel === 'victory') drawVictory(ctx, S);
}
function dim(ctx, alpha = 0.45) {
  ctx.fillStyle = `rgba(10,16,28,${alpha})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}
function drawFullMap(ctx, S) {
  dim(ctx, 0.5);
  const x = 90, y = 44, w = 1100, h = 632;
  ctx.fillStyle = '#e8d5ae';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 4;
  roundRect(ctx, x, y, w, h, 18); ctx.stroke();
  text(ctx, '✦  The Lantern Vale  ✦', x + w / 2 - 90, y + 36, `700 30px ${FONT_TITLE}`, '#5a4632', 'center');
  const mx0 = x + 34, my0 = y + 66, mw = 800, mh = 512;
  ctx.save();
  roundRect(ctx, mx0, my0, mw, mh, 12); ctx.clip();
  ctx.drawImage(S.terrain.canvas, mx0, my0, mw, mh);
  ctx.fillStyle = 'rgba(232,213,174,0.22)';
  ctx.fillRect(mx0, my0, mw, mh);
  const mx = (wx) => mx0 + (wx / WORLD_W) * mw;
  const my = (wy) => my0 + (wy / WORLD_H) * mh;
  if (S.route) {
    ctx.strokeStyle = '#c96f35'; ctx.lineWidth = 3.4;
    ctx.setLineDash([8, 6]); ctx.lineDashOffset = -S.t * 30;
    ctx.beginPath();
    S.route.forEach(([wx, wy], i) => ctx[i ? 'lineTo' : 'moveTo'](mx(wx), my(wy)));
    ctx.stroke(); ctx.setLineDash([]);
  }
  for (const lm of LANDMARKS) {
    const known = S.discovered.includes(lm.id) || S.inventory.map;
    ctx.fillStyle = known ? '#5a4632' : 'rgba(90,70,50,0.45)';
    ctx.beginPath(); ctx.arc(mx(lm.x), my(lm.y), 4.5, 0, Math.PI * 2); ctx.fill();
    const labelDy = lm.id === 'lake' ? -30 : lm.id === 'castle' ? -34 : lm.id === 'village' ? -22 : -15;
    text(ctx, known ? lm.name : '?', mx(lm.x), my(lm.y) + labelDy,
      `600 13.5px ${FONT_TITLE}`, known ? '#43351f' : 'rgba(90,70,50,0.6)', 'center');
  }
  for (const b of BEACONS) {
    const lit = S.quests.main.lit.includes(b.id);
    ctx.fillStyle = lit ? '#f2a03c' : '#6b7686';
    ctx.save(); ctx.translate(mx(b.x), my(b.y)); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-8, -8, 16, 16);
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 2; ctx.strokeRect(-8, -8, 16, 16);
    ctx.restore();
    const bDy = b.id === 'brighthold' ? 34 : 24;
    text(ctx, b.short + (lit ? ' ✦' : ''), mx(b.x) + (b.id === 'brighthold' ? -16 : 0), my(b.y) + bDy, `700 13px ${FONT_UI}`, '#43351f', 'center');
    if (lit) S.clickRegions.push({ x: mx(b.x) - 20, y: my(b.y) - 20, w: 40, h: 40, action: 'travel:' + b.id });
  }
  const p = S.player;
  ctx.save(); ctx.translate(mx(p.x), my(p.y)); ctx.rotate(p.angle);
  ctx.fillStyle = '#2e8f86'; ctx.strokeStyle = '#fff6e3'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(13, 0); ctx.lineTo(-8, -8); ctx.lineTo(-3.5, 0); ctx.lineTo(-8, 8);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  text(ctx, 'You', mx(p.x), my(p.y) + 24, `700 13px ${FONT_UI}`, '#1f5a54', 'center');
  ctx.restore();
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3;
  roundRect(ctx, mx0, my0, mw, mh, 12); ctx.stroke();
  // Legend.
  const lx = mx0 + mw + 26, lw = w - mw - 92;
  text(ctx, 'Legend', lx, my0 + 18, `700 19px ${FONT_TITLE}`, '#5a4632');
  const legend = [
    ['◆', '#f2a03c', 'Lit beacon — click to travel'],
    ['◆', '#6b7686', 'Sleeping beacon'],
    ['★', '#c96f35', 'Quest route'],
    ['●', '#5a4632', 'Landmark'],
    ['➤', '#2e8f86', 'You'],
  ];
  legend.forEach(([icon, color, label], i) => {
    text(ctx, icon, lx + 10, my0 + 56 + i * 34, `17px ${FONT_UI}`, color, 'center');
    wrapText(ctx, label, lx + 30, my0 + 56 + i * 34, lw - 30, 17, `13.5px ${FONT_UI}`, '#5a4632');
  });
  const obj = S.objective;
  text(ctx, 'Objective', lx, my0 + 248, `700 19px ${FONT_TITLE}`, '#5a4632');
  wrapText(ctx, obj.task, lx, my0 + 278, lw, 20, `600 15px ${FONT_UI}`, '#43351f');
  text(ctx, `${Math.round(dist(p.x, p.y, obj.x, obj.y) / 10)} m away`, lx, my0 + 326, `14px ${FONT_UI}`, '#7a6238');
  wrapText(ctx, 'Click the world to set a waypoint. Lit beacons are fast-travel points.',
    lx, my0 + 372, lw, 19, `13.5px ${FONT_UI}`, '#7a6238');
  button(ctx, S, lx, y + h - 74, lw, 44, 'Close  (M)', 'closePanel');
}
function drawJournal(ctx, S) {
  dim(ctx, 0.5);
  const x = 290, y = 70, w = 700, h = 580;
  panel(ctx, x, y, w, h, 'rgba(246,234,210,0.97)');
  text(ctx, '📖  Traveller’s Journal', x + w / 2, y + 44, `700 28px ${FONT_TITLE}`, '#5a4632', 'center');
  const q = S.quests;
  const entries = [
    { title: `Relight the Five Beacons (${q.main.lit.length}/5)`, done: q.main.lit.length === 5,
      body: BEACONS.map((b) => `${q.main.lit.includes(b.id) ? '✦' : '◇'} ${b.name}`).join('   ') },
    { title: 'A Parcel for the Farm', done: q.parcel.stage === 'done',
      body: q.parcel.stage === 'none' ? 'Postmaster Pip in Lantern Village always needs a runner.'
        : q.parcel.stage === 'carrying' ? 'Carrying Pip’s parcel to Farmer Tomas at Golden Farms.'
        : 'Delivered. Tomas sends his thanks (and turnips).' },
    { title: 'Miso, Lost and Found', done: q.cat.stage === 'done',
      body: q.cat.stage === 'none' ? 'Widow Fern has lost her ginger cat, Miso.'
        : q.cat.stage === 'searching' ? 'Miso was last seen in the Whisperwood, west of the village.'
        : q.cat.stage === 'following' ? 'Miso is following you home to Widow Fern.'
        : 'Miso is home, asleep by the fire.' },
    { title: 'Moonherbs for Sella', done: q.herbs.stage === 'done',
      body: q.herbs.stage === 'none' ? 'Herbalist Sella, at the forest edge, brews by moonlight.'
        : q.herbs.stage === 'gathering' ? `Gathered ${Math.min(q.herbs.gathered, 5)} of 5 glowing moonherbs.`
        : 'Sella’s tonic sparkles. So do you, slightly.' },
    { title: 'Star Shards', done: S.shardsCollected === 12,
      body: `${S.shardsCollected} of 12 shards found. They hide at beautiful places.` },
    { title: 'Places Discovered', done: S.discovered.length === LANDMARKS.length,
      body: `${S.discovered.length} of ${LANDMARKS.length} landmarks found across the vale.` },
  ];
  let yy = y + 92;
  for (const entry of entries) {
    text(ctx, entry.done ? '✦' : '◆', x + 44, yy, `17px ${FONT_UI}`, entry.done ? '#c9930a' : '#2e8f86', 'center');
    text(ctx, entry.title, x + 70, yy, `700 18px ${FONT_UI}`, '#43351f');
    yy = wrapText(ctx, entry.body, x + 70, yy + 26, w - 120, 20, `14.5px ${FONT_UI}`, '#6b5636') + 16;
  }
  button(ctx, S, x + w / 2 - 110, y + h - 66, 220, 44, 'Close  (J)', 'closePanel');
}
function drawInventory(ctx, S) {
  dim(ctx, 0.5);
  const x = 340, y = 90, w = 600, h = 540;
  panel(ctx, x, y, w, h, 'rgba(246,234,210,0.97)');
  text(ctx, '🎒  Traveller’s Pack', x + w / 2, y + 44, `700 28px ${FONT_TITLE}`, '#5a4632', 'center');
  const owned = SHOP_ITEMS.filter((item) => S.inventory[item.id]);
  const rows = [
    ['🪙', 'Coins', `${S.coins}`],
    ['✦', 'Star shards', `${S.shardsCollected} / 12`],
    ['🍲', 'Food (eat with Q)', `${S.inventory.food}`],
    ['🌿', 'Moonherbs', `${S.inventory.herbs}`],
    ...(S.quests.parcel.stage === 'carrying' ? [['📦', 'Pip’s parcel', 'for Tomas']] : []),
    ...owned.map((item) => [item.icon, item.name, 'equipped']),
  ];
  rows.forEach(([icon, name, value], i) => {
    const ry = y + 104 + i * 46;
    ctx.fillStyle = i % 2 ? 'rgba(138,98,56,0.1)' : 'rgba(138,98,56,0.04)';
    roundRect(ctx, x + 40, ry - 19, w - 80, 40, 9); ctx.fill();
    text(ctx, icon, x + 72, ry + 1, `19px ${FONT_UI}`, '#43351f', 'center');
    text(ctx, name, x + 104, ry + 1, `600 16.5px ${FONT_UI}`, '#43351f');
    text(ctx, value, x + w - 64, ry + 1, `600 15px ${FONT_UI}`, '#7a6238', 'right');
  });
  if (!owned.length) {
    wrapText(ctx, 'Boro’s market stall in Lantern Village sells boots, maps, compasses and pies.',
      x + 44, y + h - 128, w - 88, 20, `14.5px ${FONT_UI}`, '#6b5636');
  }
  button(ctx, S, x + w / 2 - 110, y + h - 66, 220, 44, 'Close  (Tab)', 'closePanel');
}
function drawShop(ctx, S) {
  dim(ctx, 0.42);
  const x = 640, y = 66, w = 560, h = 588;
  panel(ctx, x, y, w, h, 'rgba(246,234,210,0.97)');
  text(ctx, '🏮  Boro’s Goods', x + w / 2, y + 42, `700 28px ${FONT_TITLE}`, '#5a4632', 'center');
  text(ctx, `Your purse: 🪙 ${S.coins}`, x + w / 2, y + 76, `600 16px ${FONT_UI}`, '#8a6238', 'center');
  SHOP_ITEMS.forEach((item, i) => {
    const ry = y + 118 + i * 72;
    const isOwned = item.id !== 'meal' && item.id !== 'pie' && S.inventory[item.id];
    const afford = S.coins >= item.price;
    ctx.fillStyle = 'rgba(138,98,56,0.08)';
    roundRect(ctx, x + 28, ry - 30, w - 56, 62, 11); ctx.fill();
    text(ctx, item.icon, x + 62, ry + 1, `24px ${FONT_UI}`, '#43351f', 'center');
    text(ctx, item.name, x + 96, ry - 11, `700 17px ${FONT_UI}`, '#43351f');
    text(ctx, item.desc, x + 96, ry + 15, `13.5px ${FONT_UI}`, '#6b5636');
    if (isOwned) text(ctx, 'Owned ✓', x + w - 52, ry + 1, `700 15px ${FONT_UI}`, '#2e8f86', 'right');
    else button(ctx, S, x + w - 132, ry - 20, 88, 40, `🪙 ${item.price}`, 'buy:' + item.id, { disabled: !afford, size: 15 });
  });
  button(ctx, S, x + w / 2 - 110, y + h - 58, 220, 42, 'Leave shop  (Esc)', 'closePanel');
}
function drawDialogue(ctx, S) {
  const d = S.dialogue;
  if (!d) return;
  const x = 190, y = VIEW_H - 232, w = 900, h = 196;
  panel(ctx, x, y, w, h, 'rgba(246,234,210,0.97)');
  // Portrait medallion in the speaker's colours.
  const look = d.npc.look;
  ctx.fillStyle = look.cloak;
  ctx.beginPath(); ctx.arc(x + 78, y + 82, 52, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.fillStyle = look.skin;
  ctx.beginPath(); ctx.arc(x + 78, y + 74, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = look.hair;
  ctx.beginPath(); ctx.arc(x + 78, y + 70, 30, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  if (look.bun) { ctx.beginPath(); ctx.arc(x + 78, y + 38, 11, 0, Math.PI * 2); ctx.fill(); }
  if (look.hat) {
    ctx.fillStyle = look.hat;
    ctx.beginPath(); ctx.ellipse(x + 78, y + 52, 42, 11, 0, 0, Math.PI * 2); ctx.fill();
    roundRect(ctx, x + 78 - 22, y + 24, 44, 30, 9); ctx.fill();
  }
  if (look.beard) {
    ctx.fillStyle = look.beard;
    ctx.beginPath();
    ctx.moveTo(x + 54, y + 82);
    ctx.quadraticCurveTo(x + 78, y + 128, x + 102, y + 82);
    ctx.quadraticCurveTo(x + 78, y + 98, x + 54, y + 82);
    ctx.fill();
  }
  ctx.fillStyle = '#26303c';
  for (const dx of [-11, 11]) { ctx.beginPath(); ctx.arc(x + 78 + dx, y + 76, 3.4, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = '#8a5a44'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(x + 78, y + 86, 9, 0.3, Math.PI - 0.3); ctx.stroke();
  text(ctx, d.npc.name, x + 78, y + 158, `700 16px ${FONT_UI}`, '#5a4632', 'center');
  wrapText(ctx, d.text, x + 162, y + 48, w - 200, 27, `19px ${FONT_TITLE}`, '#43351f');
  const choices = d.choices && d.choices.length ? d.choices : [{ label: 'Farewell', action: 'closePanel' }];
  choices.forEach((choice, i) => {
    button(ctx, S, x + 162 + i * 252, y + h - 62, 238, 42,
      `${i + 1}. ${choice.label}`, choice.action, { size: 15.5, primary: i === 0 });
  });
}
function drawHelp(ctx, S) {
  dim(ctx, 0.55);
  const x = 240, y = 52, w = 800, h = 616;
  panel(ctx, x, y, w, h, 'rgba(246,234,210,0.97)');
  text(ctx, '🏮  How to Wander the Vale', x + w / 2, y + 44, `700 28px ${FONT_TITLE}`, '#5a4632', 'center');
  const rows = [
    ['W A S D / Arrows', 'Walk the vale (the camera looks ahead)'],
    ['Shift', 'Sprint — drains stamina'],
    ['E', 'Talk, light beacons, board the cart or boat, shop'],
    ['M', 'Full map — click a lit beacon to fast-travel'],
    ['J / Tab', 'Journal and pack'],
    ['Q', 'Eat food to restore energy'],
    ['Mouse click', 'Set a waypoint; the golden route follows roads'],
    ['Wheel', 'Zoom the camera'],
    ['Esc', 'Pause / close panels'],
  ];
  rows.forEach(([key, desc], i) => {
    const ry = y + 102 + i * 40;
    ctx.fillStyle = 'rgba(138,98,56,0.12)';
    roundRect(ctx, x + 48, ry - 16, 190, 33, 8); ctx.fill();
    text(ctx, key, x + 143, ry + 1, `700 14.5px ${FONT_UI}`, '#5a4632', 'center');
    text(ctx, desc, x + 262, ry + 1, `15.5px ${FONT_UI}`, '#43351f');
  });
  wrapText(ctx, 'Relight the five beacons in any order. Roads make the cart fly; the boat crosses ' +
    'Mirror Lake; you can swim, slowly. Days turn to lantern-lit nights, weather rolls through, ' +
    'and villagers always have errands. Progress saves automatically.',
    x + 52, y + h - 128, w - 104, 23, `15px ${FONT_UI}`, '#6b5636');
  button(ctx, S, x + w / 2 - 110, y + h - 62, 220, 44, 'Back', 'closePanel');
}
function drawPause(ctx, S) {
  dim(ctx, 0.55);
  const x = VIEW_W / 2 - 210, y = 170, w = 420, h = 380;
  panel(ctx, x, y, w, h);
  text(ctx, '🏮  Paused', x + w / 2, y + 56, `700 32px ${FONT_TITLE}`, PALETTE.cream, 'center');
  button(ctx, S, x + 70, y + 104, w - 140, 50, 'Keep wandering', 'closePanel', { primary: true });
  button(ctx, S, x + 70, y + 168, w - 140, 50, 'How to play', 'openHelp');
  button(ctx, S, x + 70, y + 232, w - 140, 50, S.audioMuted ? 'Sound: off' : 'Sound: on', 'toggleSound');
  button(ctx, S, x + 70, y + 296, w - 140, 50, 'Save & title screen', 'toTitle');
}
function drawVictory(ctx, S) {
  dim(ctx, 0.42);
  const x = VIEW_W / 2 - 330, y = 92, w = 660, h = 536;
  panel(ctx, x, y, w, h, 'rgba(246,234,210,0.97)');
  text(ctx, '✦  ✦  ✦', x + w / 2, y + 52, `22px ${FONT_UI}`, '#c9930a', 'center');
  text(ctx, 'The Vale Glows Again', x + w / 2, y + 98, `700 40px ${FONT_TITLE}`, '#5a4632', 'center');
  wrapText(ctx, 'Five beacons burn against the night, and every road in the Lantern Vale ' +
    'leads home by their light. Elder Maren is already planning the festival.',
    x + 70, y + 146, w - 140, 25, `16.5px ${FONT_TITLE}`, '#6b5636');
  const v = S.victoryStats || {};
  const rows = [
    ['Journey time', v.timeText || '—'],
    ['Beacons lit', '5 / 5'],
    ['Star shards', `${S.shardsCollected} / 12`],
    ['Places discovered', `${S.discovered.length} / ${LANDMARKS.length}`],
    ['Errands completed', `${v.errands ?? 0} / 3`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 232 + i * 42;
    text(ctx, label, x + 110, ry, `600 17px ${FONT_UI}`, '#43351f');
    text(ctx, value, x + w - 110, ry, `700 17px ${FONT_UI}`, '#8a6238', 'right');
  });
  // Rating medallion.
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(x + w / 2, y + h - 128, 40, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9930a'; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, v.rating || 'A', x + w / 2, y + h - 126, `700 42px ${FONT_TITLE}`, '#5a4632', 'center');
  text(ctx, 'Keeper of the Lanterns', x + w / 2, y + h - 72, `italic 16px ${FONT_TITLE}`, '#6b5636', 'center');
  button(ctx, S, x + 60, y + h - 56, 250, 44, 'Keep exploring', 'closePanel', { primary: true });
  button(ctx, S, x + w - 310, y + h - 56, 250, 44, 'Title screen', 'toTitle');
}

export function drawTitle(ctx, S) {
  // A warm dusk wash over the live village scene behind.
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, 'rgba(24,32,64,0.34)');
  grad.addColorStop(0.55, 'rgba(60,36,80,0.18)');
  grad.addColorStop(1, 'rgba(16,22,40,0.52)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 4;
  text(ctx, '🏮', VIEW_W / 2, 118, `44px ${FONT_UI}`, PALETTE.cream, 'center');
  text(ctx, 'LANTERN VALE', VIEW_W / 2, 196, `700 84px ${FONT_TITLE}`, '#fff6e3', 'center');
  ctx.shadowBlur = 8;
  text(ctx, '—  The Open Vale  —', VIEW_W / 2, 248, `italic 30px ${FONT_TITLE}`, PALETTE.gold, 'center');
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  text(ctx, 'Relight the five beacons. Cross the vale on foot, by pony cart, or by sail.',
    VIEW_W / 2, 292, `17px ${FONT_UI}`, 'rgba(255,246,227,0.94)', 'center');
  const bx = VIEW_W / 2 - 170;
  let by = 336;
  if (S.hasSave) {
    button(ctx, S, bx, by, 340, 54, '▶  Continue your journey', 'continue', { primary: true, size: 18 });
    by += 68;
  }
  button(ctx, S, bx, by, 340, 54, '✦  New journey', 'newGame', { primary: !S.hasSave, size: 18 });
  by += 68;
  button(ctx, S, bx, by, 340, 54, 'How to play', 'openHelp', { size: 18 });
  text(ctx, 'WASD move · E interact · M map · J journal — a whole vale, no loading screens',
    VIEW_W / 2, VIEW_H - 34, `14px ${FONT_UI}`, 'rgba(255,246,227,0.85)', 'center');
}
