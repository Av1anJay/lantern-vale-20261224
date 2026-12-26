// The scene renderer: terrain, route line, y-sorted world objects and people,
// weather, the day-night tint and lantern light. HUD lives in hud.js.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, clamp, lerp, smoothstep } from './config.js';
import { BRIDGES, BEACONS, VILLAGE, isWater, desertMask, roundRect } from './worldgen.js';
import { hash2 } from './random.js';
import * as art from './art.js';

/** How dark it is (0 noon .. 1 deep night) and the colour wash for an hour of day. */
export function daylightAt(hour) {
  const dawn = smoothstep(5.2, 7.6, hour);
  const dusk = smoothstep(17.2, 19.8, hour);
  const night = clamp(1 - dawn + dusk, 0, 1) * (hour < 12 ? 1 - dawn : dusk) ;
  const n = hour < 12 ? 1 - dawn : dusk;
  const golden = Math.max(
    Math.exp(-((hour - 6.6) ** 2) / 1.4),
    Math.exp(-((hour - 18.6) ** 2) / 1.8));
  return { night: clamp(n, 0, 1), golden: clamp(golden, 0, 1) };
}

export function drawScene(ctx, S) {
  const { cam, t } = S;
  const { night, golden } = daylightAt(S.time);
  S.night = night;
  const zoom = cam.zoom;
  const viewW = VIEW_W / zoom, viewH = VIEW_H / zoom;
  const left = cam.x - viewW / 2, top = cam.y - viewH / 2;
  const right = left + viewW, bottom = top + viewH;

  ctx.fillStyle = '#5d9a52';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.scale(zoom, zoom);
  ctx.translate(-left, -top);

  // Terrain (painted once at half scale).
  const ts = S.terrain.scale;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(S.terrain.canvas,
    Math.max(0, left * ts), Math.max(0, top * ts),
    Math.min(S.terrain.canvas.width, viewW * ts), Math.min(S.terrain.canvas.height, viewH * ts),
    Math.max(0, left), Math.max(0, top),
    Math.min(WORLD_W, viewW), Math.min(WORLD_H, viewH));
  drawGroundDetail(ctx, S, left, top, right, bottom);
  for (const o of S.world.objects) {
    if (o.kind === 'hill' && inView(o, left, top, right, bottom, 320)) art.drawHill(ctx, o);
  }
  for (const bridge of BRIDGES) {
    const mx = (bridge.a[0] + bridge.b[0]) / 2, my = (bridge.a[1] + bridge.b[1]) / 2;
    if (mx > left - 340 && mx < right + 340 && my > top - 200 && my < bottom + 200) art.drawBridge(ctx, bridge);
  }
  drawRouteLine(ctx, S, t);
  drawCloudShadows(ctx, S, left, top, right, bottom);

  // Everything standing on the ground, painted back to front.
  const drawList = [];
  const push = (y, fn) => drawList.push({ y, fn });
  for (const o of S.world.objects) {
    if (o.kind === 'hill') continue;
    if (!inView(o, left, top, right, bottom, 340)) continue;
    push(o.kind === 'peak' ? o.y + 190 : o.y, () => drawObject(ctx, S, o, night));
  }
  for (const c of S.world.coins) if (!c.taken && inView(c, left, top, right, bottom, 40)) push(c.y, () => art.drawCoin(ctx, c.x, c.y, t));
  for (const h of S.world.herbs) if (!h.taken && inView(h, left, top, right, bottom, 40)) push(h.y, () => art.drawHerb(ctx, h.x, h.y, t));
  for (const s of S.world.shards) if (!s.taken && inView(s, left, top, right, bottom, 60)) push(s.y, () => art.drawShard(ctx, s.x, s.y, t));
  for (const a of S.animals) {
    if (!inView(a, left, top, right, bottom, 80)) continue;
    push(a.y, () => {
      if (a.kind === 'sheep') art.drawSheep(ctx, a, t);
      else if (a.kind === 'chicken') art.drawChicken(ctx, a, t);
      else if (a.kind === 'duck') art.drawDuck(ctx, a, t);
      else if (a.kind === 'deer') art.drawDeer(ctx, a, t);
      else if (a.kind === 'cat') art.drawCat(ctx, a, t);
    });
  }
  for (const npc of S.npcs) {
    if (!inView(npc, left, top, right, bottom, 90)) continue;
    push(npc.y, () => {
      art.drawCharacter(ctx, npc.x, npc.y, npc.look, npc.angle, npc.walkPhase, npc.moving, t + npc.seed * 9, night);
      drawNameTag(ctx, npc.x, npc.y - 66, npc.name, S.nearNpc === npc);
      if (npc.bubbleT > 0 && npc.bubble) drawSpeech(ctx, npc.x, npc.y - 92, npc.bubble);
    });
  }
  push(S.cart.y + 6, () => art.drawCart(ctx, S.cart.x, S.cart.y, S.cart.angle, S.cart.wheelRot, S.cart.trot, t, night, S.player.mode === 'cart'));
  push(S.boat.y + 6, () => art.drawBoat(ctx, S.boat.x, S.boat.y, S.boat.angle, t, night, S.player.mode === 'boat'));
  if (S.player.mode === 'foot') {
    push(S.player.y, () => {
      if (S.player.swimming) drawSwimmer(ctx, S, t);
      else art.drawCharacter(ctx, S.player.x, S.player.y, art.PLAYER_LOOK, S.player.angle, S.player.walkPhase, S.player.moving, t, night);
    });
  }
  drawList.sort((a, b) => a.y - b.y);
  for (const item of drawList) item.fn();
  drawFestivalStrings(ctx, S, night, left, top, right, bottom);
  drawBeaconPillars(ctx, S, night);
  drawPetals(ctx, S, night, left, top, right, bottom);

  if (S.interactTarget) drawInteractMarker(ctx, S.interactTarget, t);
  S.particles.draw(ctx);
  drawAmbient(ctx, S, night, left, top, right, bottom);
  ctx.restore();

  // Day-night wash, golden-hour warmth, then lantern light punched back in.
  if (golden > 0.03) {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, `rgba(255,150,70,${0.16 * golden})`);
    grad.addColorStop(1, `rgba(150,70,120,${0.13 * golden})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (night > 0.02) {
    ctx.fillStyle = `rgba(16,26,62,${0.54 * night})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawLights(ctx, S, night, left, top);
  }
  drawWeather(ctx, S, night);
  // Soft vignette to frame the vale.
  const vig = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  vig.addColorStop(0, 'rgba(10,16,28,0)');
  vig.addColorStop(1, 'rgba(10,16,28,0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

/** Festival bunting and paper lanterns strung around the village square. */
function drawFestivalStrings(ctx, S, night, left, top, right, bottom) {
  const cx = VILLAGE.x, cy = VILLAGE.y;
  if (cx < left - 420 || cx > right + 420 || cy < top - 420 || cy > bottom + 420) return;
  const t = S.t;
  const poles = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.39;
    poles.push([cx + Math.cos(a) * 238, cy + Math.sin(a) * 196]);
  }
  const flagColors = ['#e87a9a', '#f2a03c', '#7ec8e3', '#7ecb6f', '#b48ce0', '#ffd98a'];
  for (let i = 0; i < poles.length; i++) {
    const [x1, y1] = poles[i];
    const [x2, y2] = poles[(i + 1) % poles.length];
    const sag = 34 + Math.sin(t * 1.3 + i * 1.7) * 3;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + sag;
    ctx.strokeStyle = 'rgba(70,52,36,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1 - 92);
    ctx.quadraticCurveTo(mx, my - 92 + sag, x2, y2 - 92);
    ctx.stroke();
    for (let j = 1; j < 9; j++) {
      const u = j / 9;
      const px = (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * mx + u * u * x2;
      const py = (1 - u) * (1 - u) * (y1 - 92) + 2 * (1 - u) * u * (my - 92 + sag) + u * u * (y2 - 92);
      const sway = Math.sin(t * 2.1 + i * 3 + j) * 2.5;
      if (j % 3 === 0) {
        // Paper lantern, glowing as dusk falls.
        const glowA = 0.25 + night * 0.75;
        art.glow(ctx, px, py + 13, 30, '255,190,100', 0.4 * glowA);
        ctx.fillStyle = j % 6 === 0 ? '#f2a03c' : '#e87a9a';
        ctx.beginPath();
        ctx.ellipse(px + sway * 0.4, py + 13, 8, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,240,200,0.85)';
        ctx.beginPath();
        ctx.ellipse(px + sway * 0.4, py + 13, 3.6, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = flagColors[(i * 3 + j) % flagColors.length];
        ctx.beginPath();
        ctx.moveTo(px - 7, py);
        ctx.lineTo(px + 7, py);
        ctx.lineTo(px + sway, py + 15);
        ctx.closePath(); ctx.fill();
      }
    }
    // Pole.
    ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1, y1 - 94); ctx.stroke();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(x1, y1 - 97, 4, 0, Math.PI * 2); ctx.fill();
  }
}

/** Light pillars over lit beacons, visible across the vale; rings on lighting. */
function drawBeaconPillars(ctx, S, night) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const b of BEACONS) {
    if (!S.quests.main.lit.includes(b.id)) continue;
    const flicker = 0.85 + Math.sin(S.t * 2.6 + b.x) * 0.15;
    const h = 620, w = 34;
    const grad = ctx.createLinearGradient(b.x, b.y - 122, b.x, b.y - 122 - h);
    grad.addColorStop(0, `rgba(255,205,110,${(0.3 + night * 0.4) * flicker})`);
    grad.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(b.x - w, b.y - 122);
    ctx.lineTo(b.x + w, b.y - 122);
    ctx.lineTo(b.x + w * 0.35, b.y - 122 - h);
    ctx.lineTo(b.x - w * 0.35, b.y - 122 - h);
    ctx.closePath(); ctx.fill();
  }
  for (const fx of S.beaconFx || []) {
    const u = fx.t / 2.6;
    ctx.strokeStyle = `rgba(255,217,138,${0.55 * (1 - u)})`;
    ctx.lineWidth = 5 * (1 - u) + 1;
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y - 40, 60 + u * 420, (60 + u * 420) * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Drifting blossom petals by day, embers of pollen in golden light. */
function drawPetals(ctx, S, night, left, top, right, bottom) {
  if (night > 0.55 || S.weather === 'rain') return;
  const t = S.t;
  for (let i = 0; i < 70; i++) {
    const spanX = 1500, spanY = 1050;
    const x = left + ((hash2(i, 21, 5) * spanX + t * (16 + (i % 5) * 4)) % spanX);
    const y = top + ((hash2(i, 33, 5) * spanY + t * (11 + (i % 4) * 3)) % spanY);
    const sway = Math.sin(t * 1.8 + i * 2.4) * 9;
    ctx.save();
    ctx.translate(x + sway, y);
    ctx.rotate(t * (0.7 + (i % 3) * 0.3) + i);
    ctx.fillStyle = i % 3 === 0
      ? `rgba(255,217,138,${0.5 * (1 - night)})`
      : `rgba(248,196,216,${0.62 * (1 - night)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function inView(o, left, top, right, bottom, pad) {
  return o.x > left - pad && o.x < right + pad && o.y > top - pad && o.y < bottom + pad;
}
function drawObject(ctx, S, o, night) {
  const t = S.t;
  switch (o.kind) {
    case 'tree': art.drawTree(ctx, o, t); break;
    case 'pine': art.drawPine(ctx, o, t); break;
    case 'willow': art.drawWillow(ctx, o, t); break;
    case 'palm': art.drawPalm(ctx, o, t); break;
    case 'cactus': art.drawCactus(ctx, o); break;
    case 'bush': art.drawBush(ctx, o); break;
    case 'rock': art.drawRock(ctx, o); break;
    case 'hay': art.drawHay(ctx, o); break;
    case 'signpost': art.drawSignpost(ctx, o); break;
    case 'lamp': art.drawLamp(ctx, o, night); break;
    case 'house': art.drawHouse(ctx, o, night, t); break;
    case 'stall': art.drawStall(ctx, o, night); break;
    case 'fountain': art.drawFountain(ctx, o, t); break;
    case 'windmill': art.drawWindmill(ctx, o, t, night); break;
    case 'lighthouse': art.drawLighthouse(ctx, o, t, night); break;
    case 'castle': art.drawCastle(ctx, o, t, night); break;
    case 'ruin': art.drawRuin(ctx, o, t); break;
    case 'dock': art.drawDock(ctx, o); break;
    case 'peak': art.drawPeak(ctx, o); break;
    case 'beacon': art.drawBeacon(ctx, o, S.quests.main.lit.includes(o.id), t, night); break;
  }
}
function drawSwimmer(ctx, S, t) {
  const p = S.player;
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 3;
  for (let i = 0; i < 2; i++) {
    const r = 20 + ((t * 26 + i * 17) % 30);
    ctx.globalAlpha = 1 - r / 56;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, r, r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Head, hood and paddling arms above the waterline.
  ctx.save();
  ctx.beginPath(); ctx.rect(p.x - 40, p.y - 80, 80, 78); ctx.clip();
  art.drawCharacter(ctx, p.x, p.y + 16, art.PLAYER_LOOK, p.angle, p.walkPhase, true, t, S.night);
  ctx.restore();
}
function drawNameTag(ctx, x, y, name, highlighted) {
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
  const w = ctx.measureText(name).width + 16;
  ctx.fillStyle = highlighted ? 'rgba(46,143,134,0.88)' : 'rgba(24,32,44,0.55)';
  roundRect(ctx, x - w / 2, y - 11, w, 21, 10); ctx.fill();
  ctx.fillStyle = '#fff6e3';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(name, x, y);
}
function drawSpeech(ctx, x, y, text) {
  ctx.font = '14px Georgia, serif';
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if (ctx.measureText(line + ' ' + word).width > 210 && line) { lines.push(line); line = word; }
    else line = line ? line + ' ' + word : word;
  }
  if (line) lines.push(line);
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 24;
  const h = lines.length * 19 + 16;
  ctx.fillStyle = 'rgba(255,248,232,0.95)';
  roundRect(ctx, x - w / 2, y - h, w, h, 10); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 7, y - 2); ctx.lineTo(x + 7, y - 2); ctx.lineTo(x, y + 9);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a3226';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, x, y - h + 17 + i * 19));
}
function drawInteractMarker(ctx, target, t) {
  const bobY = Math.sin(t * 4) * 4;
  ctx.strokeStyle = 'rgba(242,193,78,0.9)'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(target.x, target.y + 4, 30 + Math.sin(t * 4) * 3, 12, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(target.x, target.y - 78 + bobY, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#3a2a12';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('E', target.x, target.y - 77 + bobY);
}
/** The golden dashed route to the objective, drawn on the ground itself. */
function drawRouteLine(ctx, S, t) {
  if (!S.route || S.route.length < 2 || S.screen !== 'play' || S.player.mode === 'boat') return;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.setLineDash([16, 14]);
  ctx.lineDashOffset = -t * 46;
  ctx.strokeStyle = 'rgba(58,42,18,0.55)'; ctx.lineWidth = 8;
  ctx.beginPath();
  S.route.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,214,110,0.95)'; ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.setLineDash([]);
  const [tx, ty] = S.route[S.route.length - 1];
  const pulse = 1 + Math.sin(t * 3.4) * 0.16;
  ctx.strokeStyle = 'rgba(255,214,110,0.95)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(tx, ty + 4, 34 * pulse, 15 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd66e';
  ctx.save(); ctx.translate(tx, ty - 66 + Math.sin(t * 2.6) * 6); ctx.rotate(Math.PI / 4);
  ctx.fillRect(-10, -10, 20, 20);
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 2.5; ctx.strokeRect(-10, -10, 20, 20);
  ctx.restore();
  ctx.restore();
}
/** Grass tufts and wildflowers from a seeded grid — detail without storing it. */
function drawGroundDetail(ctx, S, left, top, right, bottom) {
  const cell = 86;
  const x0 = Math.floor(left / cell), x1 = Math.ceil(right / cell);
  const y0 = Math.floor(top / cell), y1 = Math.ceil(bottom / cell);
  ctx.lineCap = 'round';
  for (let gy = y0; gy <= y1; gy++) {
    for (let gx = x0; gx <= x1; gx++) {
      const h = hash2(gx, gy, S.seed);
      if (h < 0.34) continue;
      const x = gx * cell + hash2(gx, gy, S.seed + 1) * cell;
      const y = gy * cell + hash2(gx, gy, S.seed + 2) * cell;
      if (isWater(x, y) || desertMask(x, y) > 0.5 || y < 640) continue;
      if (h > 0.86) { // wildflower cluster
        const colors = ['#e87a9a', '#f2c14e', '#fff6e3', '#b48ce0'];
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = colors[Math.floor(hash2(gx * 3 + i, gy, S.seed) * 4)];
          ctx.beginPath();
          ctx.arc(x + (hash2(gx + i, gy + 5, S.seed) - 0.5) * 30, y + (hash2(gx, gy + i, S.seed) - 0.5) * 18, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else { // grass tuft
        ctx.strokeStyle = h > 0.6 ? 'rgba(74,140,62,0.75)' : 'rgba(96,166,82,0.7)';
        ctx.lineWidth = 2.6;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(x + i * 4, y);
          ctx.quadraticCurveTo(x + i * 5, y - 9, x + i * 7 + Math.sin(S.t * 1.6 + x * 0.05) * 2, y - 15);
          ctx.stroke();
        }
      }
    }
  }
}
function drawCloudShadows(ctx, S, left, top, right, bottom) {
  if (S.night > 0.7) return;
  ctx.fillStyle = `rgba(40,60,80,${0.1 * (1 - S.night)})`;
  for (let i = 0; i < 6; i++) {
    const speed = 26 + i * 5;
    const span = WORLD_W + 900;
    const x = ((i * 1730 + S.t * speed) % span) - 450;
    const y = 420 + ((i * 977) % 2900) + Math.sin(S.t * 0.05 + i) * 40;
    if (x < left - 420 || x > right + 420 || y < top - 300 || y > bottom + 300) continue;
    for (const [dx, dy, r] of [[0, 0, 300], [-200, 40, 200], [210, 30, 220], [40, -70, 190]]) {
      ctx.beginPath(); ctx.ellipse(x + dx, y + dy, r, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}
function drawAmbient(ctx, S, night, left, top, right, bottom) {
  const t = S.t;
  // Birds by day: a flapping silhouette and its shadow on the ground.
  if (night < 0.75) {
    ctx.strokeStyle = 'rgba(38,48,60,0.85)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const b of S.ambient.birds) {
      if (b.x < left - 60 || b.x > right + 60 || b.y < top - 60 || b.y > bottom + 60) continue;
      const flap = Math.sin(t * 9 + b.phase) * 7;
      ctx.beginPath();
      ctx.moveTo(b.x - 13, b.y - 120 + flap);
      ctx.quadraticCurveTo(b.x - 4, b.y - 128, b.x, b.y - 121);
      ctx.quadraticCurveTo(b.x + 4, b.y - 128, b.x + 13, b.y - 120 + flap);
      ctx.stroke();
      ctx.fillStyle = 'rgba(30,45,35,0.16)';
      ctx.beginPath(); ctx.ellipse(b.x + 26, b.y + 8, 13, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Butterflies by day, fireflies after dark.
  for (const f of S.ambient.flies) {
    if (f.x < left - 40 || f.x > right + 40 || f.y < top - 40 || f.y > bottom + 40) continue;
    const bobY = Math.sin(t * 2.2 + f.phase * 4) * 7;
    if (night > 0.45) {
      const pulse = 0.35 + 0.65 * Math.max(0, Math.sin(t * 1.7 + f.phase * 6));
      art.glow(ctx, f.x, f.y - 26 + bobY, 17, '210,255,140', 0.5 * pulse * night);
      ctx.fillStyle = `rgba(230,255,170,${pulse})`;
      ctx.beginPath(); ctx.arc(f.x, f.y - 26 + bobY, 2.4, 0, Math.PI * 2); ctx.fill();
    } else if (night < 0.3) {
      const flap = Math.abs(Math.sin(t * 11 + f.phase * 5));
      ctx.fillStyle = ['#e87a9a', '#f2a03c', '#b48ce0', '#7ec8e3'][Math.floor(f.hue * 4)];
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(f.x + s * (3 + flap * 4), f.y - 24 + bobY, 3 + flap * 4.5, 5.5, s * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#3a3226';
      ctx.beginPath(); ctx.ellipse(f.x, f.y - 24 + bobY, 1.8, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}
/** Lantern light pools, drawn in screen space over the night wash. */
function drawLights(ctx, S, night, left, top) {
  const zoom = S.cam.zoom;
  const toScreen = (x, y) => [(x - left) * zoom, (y - top) * zoom];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const pool = (x, y, r, color, alpha) => {
    const [sx, sy] = toScreen(x, y);
    if (sx < -r * zoom || sx > VIEW_W + r * zoom || sy < -r * zoom || sy > VIEW_H + r * zoom) return;
    art.glow(ctx, sx, sy, r * zoom, color, alpha * night);
  };
  for (const o of S.world.objects) {
    if (o.kind === 'lamp') pool(o.x, o.y - 52, 120, '255,190,90', 0.5);
    else if (o.kind === 'house') pool(o.x, o.y - 40, 130, '255,180,90', 0.34);
    else if (o.kind === 'stall') pool(o.x, o.y - 40, 110, '255,190,90', 0.4);
    else if (o.kind === 'beacon' && S.quests.main.lit.includes(o.id)) pool(o.x, o.y - 122, 300, '255,205,110', 0.62);
    else if (o.kind === 'lighthouse') pool(o.x, o.y - 247, 210, '255,233,168', 0.55);
    else if (o.kind === 'windmill' || o.kind === 'castle') pool(o.x, o.y - 70, 160, '255,190,90', 0.3);
  }
  const p = S.player;
  const lanternR = S.inventory.oil ? 300 : 185;
  pool(p.x, p.y - 24, lanternR, '255,200,105', 0.55);
  if (p.mode === 'cart') pool(S.cart.x, S.cart.y - 30, 240, '255,195,100', 0.5);
  if (p.mode === 'boat') pool(S.boat.x, S.boat.y - 26, 230, '255,200,105', 0.5);
  ctx.restore();
}
function drawWeather(ctx, S, night) {
  if (S.weather === 'rain') {
    ctx.fillStyle = 'rgba(70,90,120,0.16)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.strokeStyle = 'rgba(190,220,245,0.55)';
    ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 150; i++) {
      const x = (hash2(i, 3, 7) * (VIEW_W + 200) + S.t * 260) % (VIEW_W + 200) - 100;
      const y = (hash2(i, 9, 7) * (VIEW_H + 120) + S.t * 780) % (VIEW_H + 120) - 60;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 7, y + 24);
    }
    ctx.stroke();
  } else if (S.weather === 'fog') {
    for (let i = 0; i < 9; i++) {
      const x = ((i * 431 + S.t * (14 + i * 3)) % (VIEW_W + 700)) - 350;
      const y = 90 + (i * 173) % (VIEW_H - 140);
      const grad = ctx.createRadialGradient(x, y, 10, x, y, 330);
      grad.addColorStop(0, `rgba(235,242,248,${0.34 - night * 0.12})`);
      grad.addColorStop(1, 'rgba(235,242,248,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.ellipse(x, y, 340, 130, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (S.weather === 'cloudy') {
    ctx.fillStyle = 'rgba(90,105,130,0.1)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}
export { lerp };
