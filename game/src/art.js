// All vector art, drawn in code: trees, houses, landmarks, people, the pony cart and boat.
// Every painter takes world coordinates; the renderer has already applied camera + zoom.
import { clamp } from './config.js';
import { roundRect } from './worldgen.js';

export function softShadow(ctx, x, y, rx, ry = rx * 0.32, alpha = 0.22) {
  ctx.fillStyle = `rgba(30,45,35,${alpha})`;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
/** Additive light pool for lanterns, windows and beacons after dark. */
export function glow(ctx, x, y, r, color = '255,190,90', alpha = 0.5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color},${alpha})`);
  g.addColorStop(0.55, `rgba(${color},${alpha * 0.32})`);
  g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

// ---- Nature -----------------------------------------------------------------
export function drawTree(ctx, o, t) {
  const s = o.s, sway = Math.sin(t * 0.9 + o.seed * 20) * 1.6;
  softShadow(ctx, o.x + 8 * s, o.y + 4, 30 * s);
  ctx.fillStyle = '#7a5230';
  roundRect(ctx, o.x - 5 * s, o.y - 34 * s, 10 * s, 36 * s, 4 * s); ctx.fill();
  const greens = ['#3e7d44', '#4c9150', '#5da75c', '#74bc6a'];
  const blobs = [[0, -62, 34], [-24, -46, 25], [24, -46, 25], [-10, -78, 24], [13, -80, 22]];
  blobs.forEach(([dx, dy, r], i) => circle(ctx, o.x + (dx + sway) * s, o.y + dy * s, r * s, greens[i % 4]));
  circle(ctx, o.x + (-12 + sway) * s, o.y - 74 * s, 13 * s, 'rgba(190,235,160,0.55)');
  if (o.seed > 0.62) { // apple tree
    ctx.fillStyle = '#d94f3d';
    for (let i = 0; i < 7; i++) {
      const a = o.seed * 40 + i * 2.4;
      circle(ctx, o.x + Math.cos(a) * 24 * s + sway * s, o.y + (-58 + Math.sin(a) * 20) * s, 3.4 * s, '#d94f3d');
    }
  }
}
export function drawPine(ctx, o, t) {
  const s = o.s, sway = Math.sin(t * 0.7 + o.seed * 20) * 1.2;
  softShadow(ctx, o.x + 7 * s, o.y + 4, 24 * s);
  ctx.fillStyle = '#6b4630';
  roundRect(ctx, o.x - 4 * s, o.y - 20 * s, 8 * s, 22 * s, 3 * s); ctx.fill();
  const tiers = [[-88, 17], [-66, 26], [-42, 35]];
  tiers.forEach(([dy, w], i) => {
    ctx.fillStyle = ['#2f6b4a', '#357a52', '#3f8a5c'][i];
    ctx.beginPath();
    ctx.moveTo(o.x + sway * s, o.y + dy * s);
    ctx.lineTo(o.x + (w + sway * 0.4) * s, o.y + (dy + 34) * s);
    ctx.lineTo(o.x + (-w + sway * 0.4) * s, o.y + (dy + 34) * s);
    ctx.closePath(); ctx.fill();
  });
  if (o.y < 950) { // dusting of snow
    ctx.fillStyle = 'rgba(244,248,255,0.9)';
    ctx.beginPath();
    ctx.moveTo(o.x + sway * s, o.y - 88 * s);
    ctx.lineTo(o.x + 9 * s, o.y - 70 * s); ctx.lineTo(o.x - 9 * s, o.y - 70 * s);
    ctx.closePath(); ctx.fill();
  }
}
export function drawWillow(ctx, o, t) {
  const s = o.s, sway = Math.sin(t * 0.8 + o.seed * 20) * 3;
  softShadow(ctx, o.x + 8 * s, o.y + 4, 32 * s);
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 9 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.quadraticCurveTo(o.x + 4 * s, o.y - 30 * s, o.x + sway * 0.4, o.y - 52 * s); ctx.stroke();
  ctx.strokeStyle = 'rgba(96,166,92,0.85)'; ctx.lineWidth = 5 * s;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(o.x + i * 6 * s, o.y - 56 * s);
    ctx.quadraticCurveTo(o.x + (i * 11 + sway) * s, o.y - 30 * s, o.x + (i * 13 + sway * 1.6) * s, o.y - 4 * s);
    ctx.stroke();
  }
  circle(ctx, o.x + sway * 0.5, o.y - 60 * s, 24 * s, '#6db364');
  circle(ctx, o.x - 16 * s, o.y - 48 * s, 16 * s, '#5da75c');
  circle(ctx, o.x + 16 * s, o.y - 48 * s, 16 * s, '#7cc26e');
}
export function drawPalm(ctx, o, t) {
  const s = o.s, sway = Math.sin(t + o.seed * 20) * 2.4;
  softShadow(ctx, o.x + 10 * s, o.y + 4, 26 * s);
  ctx.strokeStyle = '#9a7448'; ctx.lineWidth = 8 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(o.x, o.y);
  ctx.quadraticCurveTo(o.x + 10 * s, o.y - 40 * s, o.x + 20 * s, o.y - 72 * s); ctx.stroke();
  ctx.strokeStyle = '#4c9150'; ctx.lineWidth = 5.5 * s;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(o.x + 20 * s, o.y - 72 * s);
    ctx.quadraticCurveTo(
      o.x + (20 + Math.cos(a) * 30) * s, o.y + (-72 + Math.sin(a) * 16 - 12) * s,
      o.x + (20 + Math.cos(a) * 46 + sway) * s, o.y + (-72 + Math.sin(a) * 26 + 12) * s);
    ctx.stroke();
  }
  circle(ctx, o.x + 16 * s, o.y - 66 * s, 5 * s, '#8a6238');
  circle(ctx, o.x + 25 * s, o.y - 64 * s, 5 * s, '#8a6238');
}
export function drawCactus(ctx, o) {
  const s = o.s;
  softShadow(ctx, o.x + 6 * s, o.y + 3, 16 * s);
  ctx.fillStyle = '#4a8a5a';
  roundRect(ctx, o.x - 8 * s, o.y - 52 * s, 16 * s, 54 * s, 8 * s); ctx.fill();
  roundRect(ctx, o.x - 24 * s, o.y - 38 * s, 10 * s, 24 * s, 5 * s); ctx.fill();
  roundRect(ctx, o.x - 24 * s, o.y - 20 * s, 18 * s, 9 * s, 4 * s); ctx.fill();
  roundRect(ctx, o.x + 14 * s, o.y - 44 * s, 10 * s, 26 * s, 5 * s); ctx.fill();
  roundRect(ctx, o.x + 6 * s, o.y - 24 * s, 18 * s, 9 * s, 4 * s); ctx.fill();
  circle(ctx, o.x, o.y - 54 * s, 5 * s, '#e87a9a');
}
export function drawBush(ctx, o) {
  const s = o.s;
  softShadow(ctx, o.x + 4, o.y + 3, 20 * s, 7 * s, 0.16);
  circle(ctx, o.x - 11 * s, o.y - 10 * s, 13 * s, '#4c9150');
  circle(ctx, o.x + 11 * s, o.y - 10 * s, 13 * s, '#5da75c');
  circle(ctx, o.x, o.y - 18 * s, 15 * s, '#6db364');
  if (o.seed > 0.5) for (let i = 0; i < 5; i++) circle(ctx, o.x + Math.cos(i * 2.2 + o.seed * 9) * 13 * s, o.y - 14 * s + Math.sin(i * 2.2) * 7 * s, 2.6 * s, '#e87a9a');
}
export function drawRock(ctx, o) {
  const s = o.s;
  softShadow(ctx, o.x + 5 * s, o.y + 3, 20 * s);
  ctx.fillStyle = '#9aa0ae';
  ctx.beginPath();
  ctx.moveTo(o.x - 20 * s, o.y); ctx.lineTo(o.x - 13 * s, o.y - 20 * s);
  ctx.lineTo(o.x + 2 * s, o.y - 28 * s); ctx.lineTo(o.x + 18 * s, o.y - 14 * s);
  ctx.lineTo(o.x + 21 * s, o.y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b6bcc8';
  ctx.beginPath();
  ctx.moveTo(o.x - 13 * s, o.y - 20 * s); ctx.lineTo(o.x + 2 * s, o.y - 28 * s);
  ctx.lineTo(o.x + 8 * s, o.y - 8 * s); ctx.lineTo(o.x - 6 * s, o.y - 6 * s);
  ctx.closePath(); ctx.fill();
}
export function drawHay(ctx, o) {
  softShadow(ctx, o.x + 5, o.y + 4, 22);
  circle(ctx, o.x, o.y - 15, 17, '#e3c46a');
  ctx.strokeStyle = '#c9a44a'; ctx.lineWidth = 3;
  for (const r of [12, 7]) { ctx.beginPath(); ctx.arc(o.x, o.y - 15, r, 0.4, 5.6); ctx.stroke(); }
}
export function drawSignpost(ctx, o) {
  softShadow(ctx, o.x + 4, o.y + 3, 14);
  ctx.fillStyle = '#7a5230';
  roundRect(ctx, o.x - 3, o.y - 44, 6, 46, 2); ctx.fill();
  ctx.fillStyle = '#a97c4c';
  roundRect(ctx, o.x - 34, o.y - 52, 68, 17, 4); ctx.fill();
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 2; roundRect(ctx, o.x - 34, o.y - 52, 68, 17, 4); ctx.stroke();
  ctx.fillStyle = '#fff6e3'; ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(o.text, o.x, o.y - 43);
}
export function drawLamp(ctx, o, night) {
  softShadow(ctx, o.x + 3, o.y + 2, 10);
  ctx.strokeStyle = '#3c4654'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x, o.y - 46); ctx.stroke();
  ctx.fillStyle = '#3c4654';
  roundRect(ctx, o.x - 8, o.y - 62, 16, 18, 3); ctx.fill();
  circle(ctx, o.x, o.y - 53, 5.5, night > 0.25 ? '#ffd98a' : '#e8e2cc');
}
export function drawHill(ctx, o) {
  const g = ctx.createRadialGradient(o.x, o.y - 30, 30, o.x, o.y, o.w / 2);
  g.addColorStop(0, 'rgba(190,225,140,0.5)');
  g.addColorStop(0.75, 'rgba(150,199,96,0.28)');
  g.addColorStop(1, 'rgba(150,199,96,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(o.x, o.y, o.w / 2, o.w / 3.4, 0, 0, Math.PI * 2); ctx.fill();
}
export function drawPeak(ctx, o) {
  const w = o.w, h = w * 0.78, x = o.x, y = o.y + h * 0.42;
  ctx.fillStyle = '#7d84a0';
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w * 0.16, y - h * 0.62);
  ctx.lineTo(x, y - h); ctx.lineTo(x + w * 0.2, y - h * 0.55);
  ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#959db6';
  ctx.beginPath();
  ctx.moveTo(x, y - h); ctx.lineTo(x + w * 0.2, y - h * 0.55);
  ctx.lineTo(x + w / 2, y); ctx.lineTo(x + w * 0.08, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4f8ff';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.13, y - h * 0.76);
  ctx.lineTo(x, y - h); ctx.lineTo(x + w * 0.14, y - h * 0.74);
  ctx.lineTo(x + w * 0.05, y - h * 0.8); ctx.lineTo(x - w * 0.02, y - h * 0.7);
  ctx.lineTo(x - w * 0.08, y - h * 0.82); ctx.closePath(); ctx.fill();
}

// ---- Buildings --------------------------------------------------------------
export function drawHouse(ctx, o, night, t) {
  const w = o.w, h = w * 0.62, x = o.x, y = o.y;
  softShadow(ctx, x + 10, y + 6, w * 0.58, w * 0.2, 0.2);
  ctx.fillStyle = o.wall;
  roundRect(ctx, x - w / 2, y - h, w, h, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(122,90,50,0.35)'; ctx.lineWidth = 2;
  roundRect(ctx, x - w / 2, y - h, w, h, 5); ctx.stroke();
  // Timber beams.
  ctx.strokeStyle = 'rgba(122,82,48,0.6)'; ctx.lineWidth = 4;
  for (const dx of [-w / 2 + 6, w / 2 - 6]) { ctx.beginPath(); ctx.moveTo(x + dx, y - h + 4); ctx.lineTo(x + dx, y - 3); ctx.stroke(); }
  // Roof with ridge and shingle lines.
  ctx.fillStyle = o.roof;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.62, y - h + 6); ctx.lineTo(x, y - h - w * 0.44);
  ctx.lineTo(x + w * 0.62, y - h + 6); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const yy = y - h + 6 - (w * 0.44 + 6) * (i / 4);
    const half = w * 0.62 * (1 - i / 4.6);
    ctx.beginPath(); ctx.moveTo(x - half, yy); ctx.lineTo(x + half, yy); ctx.stroke();
  }
  // Chimney with drifting smoke.
  ctx.fillStyle = '#a08b74';
  roundRect(ctx, x + w * 0.26, y - h - w * 0.4, 15, 30, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.14 + i / 3 + o.seed) % 1;
    circle(ctx, x + w * 0.26 + 8 + ph * 26, y - h - w * 0.4 - ph * 44, 6 + ph * 11, `rgba(255,255,255,${0.42 * (1 - ph)})`);
  }
  // Door and glowing windows.
  ctx.fillStyle = '#7a4a2c';
  roundRect(ctx, x - 11, y - 42, 22, 42, 9); ctx.fill();
  circle(ctx, x + 6, y - 20, 2.6, '#f2c14e');
  for (const dx of [-w * 0.32, w * 0.32]) {
    ctx.fillStyle = night > 0.25 ? '#ffd98a' : '#bfe3ea';
    roundRect(ctx, x + dx - 10, y - h + 22, 20, 24, 4); ctx.fill();
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 2.5;
    roundRect(ctx, x + dx - 10, y - h + 22, 20, 24, 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + dx, y - h + 22); ctx.lineTo(x + dx, y - h + 46); ctx.stroke();
    // Flower box.
    ctx.fillStyle = '#8a6238'; roundRect(ctx, x + dx - 12, y - h + 47, 24, 7, 3); ctx.fill();
    for (let i = -1; i <= 1; i++) circle(ctx, x + dx + i * 8, y - h + 46, 3.4, ['#e87a9a', '#f2c14e', '#e4574f'][i + 1]);
  }
}
export function drawStall(ctx, o, night) {
  const x = o.x, y = o.y;
  softShadow(ctx, x + 6, y + 5, 52, 16, 0.2);
  ctx.fillStyle = '#a97c4c';
  roundRect(ctx, x - 44, y - 34, 88, 34, 4); ctx.fill();
  ctx.fillStyle = '#8a6238';
  roundRect(ctx, x - 44, y - 34, 88, 9, 4); ctx.fill();
  for (const dx of [-42, 42]) { ctx.fillStyle = '#7a5230'; roundRect(ctx, x + dx - 3, y - 78, 6, 78, 2); ctx.fill(); }
  // Striped scalloped awning.
  const stripes = o.kind === 'fruit' ? ['#e4574f', '#fff6e3'] : o.kind === 'bread' ? ['#e8a33c', '#fff6e3']
    : o.kind === 'cloth' ? ['#7a4a7e', '#f2d5e8'] : ['#2e8f86', '#fff6e3'];
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = stripes[i % 2];
    const sx = x - 54 + i * 18;
    ctx.beginPath();
    ctx.moveTo(sx, y - 58); ctx.lineTo(sx + 9, y - 84); ctx.lineTo(sx + 18, y - 58);
    ctx.arc(sx + 9, y - 58, 9, 0, Math.PI);
    ctx.closePath(); ctx.fill();
  }
  // Goods on the counter.
  if (o.kind === 'fruit') {
    for (let i = 0; i < 9; i++) circle(ctx, x - 34 + (i % 5) * 16, y - 40 - Math.floor(i / 5) * 9, 6.5, ['#e4574f', '#f2a03c', '#a8d94e'][i % 3]);
  } else if (o.kind === 'bread') {
    ctx.fillStyle = '#d9a05a';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(x - 30 + i * 20, y - 40, 9, 6, 0, 0, Math.PI * 2); ctx.fill(); }
  } else if (o.kind === 'cloth') {
    ['#3f6d9e', '#e87a9a', '#7ecb6f', '#f2c14e'].forEach((c, i) => {
      ctx.fillStyle = c; roundRect(ctx, x - 36 + i * 19, y - 48, 15, 16, 3); ctx.fill();
    });
  } else {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = ['#7ec8e3', '#b48ce0', '#7ecb6f', '#f2a03c'][i];
      roundRect(ctx, x - 34 + i * 19, y - 52, 11, 19, 4); ctx.fill();
      ctx.fillStyle = '#7a5230'; roundRect(ctx, x - 31 + i * 19, y - 57, 5, 6, 2); ctx.fill();
    }
  }
  if (night > 0.25) circle(ctx, x + 48, y - 66, 5, '#ffd98a');
}
export function drawFountain(ctx, o, t) {
  softShadow(ctx, o.x + 6, o.y + 6, 52, 20, 0.18);
  ctx.fillStyle = '#b9c2cc';
  ctx.beginPath(); ctx.ellipse(o.x, o.y, 50, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5fb6c9';
  ctx.beginPath(); ctx.ellipse(o.x, o.y - 4, 42, 27, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9aa6b2';
  roundRect(ctx, o.x - 7, o.y - 52, 14, 48, 5); ctx.fill();
  circle(ctx, o.x, o.y - 58, 11, '#b9c2cc');
  ctx.strokeStyle = 'rgba(200,240,250,0.9)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(o.x, o.y - 62);
    ctx.quadraticCurveTo(o.x + i * 17, o.y - 74 + Math.sin(t * 3 + i) * 2, o.x + i * 19, o.y - 14);
    ctx.stroke();
  }
}
export function drawWindmill(ctx, o, t, night) {
  const x = o.x, y = o.y;
  softShadow(ctx, x + 14, y + 8, 66, 22, 0.2);
  ctx.fillStyle = '#f3e5c8';
  ctx.beginPath();
  ctx.moveTo(x - 42, y); ctx.lineTo(x - 26, y - 150); ctx.lineTo(x + 26, y - 150); ctx.lineTo(x + 42, y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(122,90,50,0.4)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#b5533c';
  ctx.beginPath();
  ctx.moveTo(x - 34, y - 148); ctx.lineTo(x, y - 196); ctx.lineTo(x + 34, y - 148);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a4a2c';
  roundRect(ctx, x - 12, y - 46, 24, 46, 10); ctx.fill();
  ctx.fillStyle = night > 0.25 ? '#ffd98a' : '#bfe3ea';
  roundRect(ctx, x - 9, y - 104, 18, 22, 4); ctx.fill();
  roundRect(ctx, x - 8, y - 140, 16, 18, 4); ctx.fill();
  // Four lattice sails turning in the vale breeze.
  const hub = { x, y: y - 162 };
  ctx.save(); ctx.translate(hub.x, hub.y); ctx.rotate(t * 0.45);
  for (let i = 0; i < 4; i++) {
    ctx.save(); ctx.rotate(i * Math.PI / 2);
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -104); ctx.stroke();
    ctx.fillStyle = 'rgba(255,246,227,0.92)';
    roundRect(ctx, 3, -102, 30, 74, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(122,82,48,0.55)'; ctx.lineWidth = 2.5;
    for (let j = 1; j <= 3; j++) { ctx.beginPath(); ctx.moveTo(3, -102 + j * 19); ctx.lineTo(33, -102 + j * 19); ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
  circle(ctx, hub.x, hub.y, 9, '#7a4a2c');
}
export function drawLighthouse(ctx, o, t, night) {
  const x = o.x, y = o.y;
  softShadow(ctx, x + 12, y + 8, 58, 20, 0.22);
  ctx.fillStyle = '#8d95a5';
  ctx.beginPath(); ctx.ellipse(x, y + 4, 62, 24, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 5; i++) { // red and white bands, tapering
    const y0 = y - i * 44, w0 = 34 - i * 3.4, w1 = 34 - (i + 1) * 3.4;
    ctx.fillStyle = i % 2 ? '#f7ecd4' : '#d94f3d';
    ctx.beginPath();
    ctx.moveTo(x - w0, y0); ctx.lineTo(x - w1, y0 - 44);
    ctx.lineTo(x + w1, y0 - 44); ctx.lineTo(x + w0, y0);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#3c4654';
  roundRect(ctx, x - 24, y - 232, 48, 12, 4); ctx.fill();
  ctx.fillStyle = night > 0.2 ? '#ffe9a8' : '#bfe3ea';
  roundRect(ctx, x - 15, y - 262, 30, 30, 4); ctx.fill();
  ctx.strokeStyle = '#3c4654'; ctx.lineWidth = 3;
  roundRect(ctx, x - 15, y - 262, 30, 30, 4); ctx.stroke();
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath();
  ctx.moveTo(x - 22, y - 262); ctx.lineTo(x, y - 292); ctx.lineTo(x + 22, y - 262);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a4a2c';
  roundRect(ctx, x - 10, y - 38, 20, 38, 8); ctx.fill();
  if (night > 0.2) { // twin rotating beams over the lake
    const a = t * 0.5;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of [0, Math.PI]) {
      const ang = a + s;
      const grad = ctx.createLinearGradient(x, y - 247, x + Math.cos(ang) * 560, y - 247 + Math.sin(ang) * 560);
      grad.addColorStop(0, `rgba(255,233,168,${0.34 * night})`);
      grad.addColorStop(1, 'rgba(255,233,168,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x, y - 247);
      ctx.lineTo(x + Math.cos(ang - 0.09) * 560, y - 247 + Math.sin(ang - 0.09) * 560);
      ctx.lineTo(x + Math.cos(ang + 0.09) * 560, y - 247 + Math.sin(ang + 0.09) * 560);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}
export function drawCastle(ctx, o, t, night) {
  const x = o.x, y = o.y;
  softShadow(ctx, x + 18, y + 12, 190, 46, 0.22);
  ctx.fillStyle = '#aab2c0';
  roundRect(ctx, x - 130, y - 120, 260, 128, 8); ctx.fill(); // curtain wall
  ctx.fillStyle = '#98a2b2';
  for (let i = 0; i < 9; i++) roundRect(ctx, x - 128 + i * 30, y - 138, 18, 22, 3), ctx.fill();
  const tower = (tx, h, r) => {
    ctx.fillStyle = '#b6becb';
    roundRect(ctx, tx - r, y - h, r * 2, h + 8, 6); ctx.fill();
    ctx.fillStyle = '#3f6d9e';
    ctx.beginPath();
    ctx.moveTo(tx - r - 8, y - h); ctx.lineTo(tx, y - h - 58); ctx.lineTo(tx + r + 8, y - h);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = night > 0.25 ? '#ffd98a' : '#33404f';
    roundRect(ctx, tx - 6, y - h + 34, 12, 20, 6); ctx.fill();
    // Banner snapping in the wind.
    const wave = Math.sin(t * 4 + tx) * 4;
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(tx, y - h - 58); ctx.lineTo(tx, y - h - 84); ctx.stroke();
    ctx.fillStyle = '#e8a33c';
    ctx.beginPath();
    ctx.moveTo(tx, y - h - 84); ctx.lineTo(tx + 34, y - h - 76 + wave); ctx.lineTo(tx, y - h - 66);
    ctx.closePath(); ctx.fill();
  };
  tower(x - 128, 196, 34); tower(x + 128, 196, 34); tower(x, 252, 46);
  ctx.fillStyle = '#5a4632'; // gate
  ctx.beginPath();
  ctx.moveTo(x - 30, y + 8); ctx.lineTo(x - 30, y - 58);
  ctx.arc(x, y - 58, 30, Math.PI, 0); ctx.lineTo(x + 30, y + 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 3;
  for (const dx of [-15, 0, 15]) { ctx.beginPath(); ctx.moveTo(x + dx, y - 84); ctx.lineTo(x + dx, y + 8); ctx.stroke(); }
  for (const dx of [-84, 84]) {
    ctx.fillStyle = night > 0.25 ? '#ffd98a' : '#33404f';
    roundRect(ctx, x + dx - 7, y - 92, 14, 24, 7); ctx.fill();
  }
}
export function drawRuin(ctx, o, t) {
  const x = o.x, y = o.y;
  softShadow(ctx, x + 12, y + 10, 130, 34, 0.18);
  ctx.fillStyle = 'rgba(216,196,158,0.85)';
  ctx.beginPath(); ctx.ellipse(x, y + 8, 128, 44, 0, 0, Math.PI * 2); ctx.fill();
  const column = (cx, h, broken) => {
    ctx.fillStyle = '#d8c49e';
    roundRect(ctx, cx - 13, y - h, 26, h, 4); ctx.fill();
    ctx.fillStyle = '#c4ac7e';
    roundRect(ctx, cx - 17, y - 12, 34, 12, 3); ctx.fill();
    if (!broken) roundRect(ctx, cx - 17, y - h - 12, 34, 12, 3), ctx.fill();
    ctx.strokeStyle = 'rgba(140,116,76,0.6)'; ctx.lineWidth = 2.5;
    for (const dx of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(cx + dx, y - h + 6); ctx.lineTo(cx + dx, y - 14); ctx.stroke(); }
  };
  column(x - 104, 128, false); column(x - 58, 84, true);
  column(x + 62, 104, true); column(x + 108, 140, false);
  ctx.fillStyle = '#d8c49e'; // fallen architrave
  ctx.save(); ctx.translate(x - 80, y - 138); ctx.rotate(0.1);
  roundRect(ctx, -34, -9, 68, 18, 4); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(x + 40, y + 26); ctx.rotate(0.5);
  roundRect(ctx, -40, -11, 80, 22, 10); ctx.fill(); ctx.restore();
}
export function drawBeacon(ctx, o, lit, t, night) {
  const x = o.x, y = o.y;
  softShadow(ctx, x + 8, y + 6, 52, 18, 0.22);
  ctx.fillStyle = 'rgba(150,140,120,0.8)';
  ctx.beginPath(); ctx.ellipse(x, y + 6, 58, 24, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 7; i++) { // ring of standing stones
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const sx = x + Math.cos(a) * 52, sy = y + Math.sin(a) * 22 + 4;
    ctx.fillStyle = '#9aa0ae';
    roundRect(ctx, sx - 7, sy - 26 - (i % 3) * 5, 14, 28 + (i % 3) * 5, 5); ctx.fill();
  }
  // Tapered stone pillar with a lantern chamber.
  ctx.fillStyle = '#b0a58e';
  ctx.beginPath();
  ctx.moveTo(x - 20, y + 4); ctx.lineTo(x - 13, y - 96);
  ctx.lineTo(x + 13, y - 96); ctx.lineTo(x + 20, y + 4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(110,96,70,0.55)'; ctx.lineWidth = 2.5;
  for (const yy of [-30, -58, -82]) { ctx.beginPath(); ctx.moveTo(x - 17, y + yy); ctx.lineTo(x + 17, y + yy); ctx.stroke(); }
  ctx.fillStyle = '#8a7a5c';
  roundRect(ctx, x - 21, y - 104, 42, 10, 4); ctx.fill();
  ctx.fillStyle = '#3c4654';
  roundRect(ctx, x - 17, y - 142, 34, 40, 5); ctx.fill();
  if (lit) {
    const flick = 1 + Math.sin(t * 9 + x) * 0.08;
    circle(ctx, x, y - 122, 13 * flick, '#ffd98a');
    circle(ctx, x, y - 122, 7 * flick, '#fff3cf');
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 112);
    ctx.quadraticCurveTo(x, y - 142 - Math.sin(t * 7) * 5, x + 6, y - 112);
    ctx.closePath(); ctx.fill();
  } else {
    circle(ctx, x, y - 122, 8, '#5a6472');
    circle(ctx, x, y - 122, 3.5, 'rgba(255,154,60,0.75)'); // a sleeping ember
  }
  ctx.fillStyle = '#b5533c';
  ctx.beginPath();
  ctx.moveTo(x - 24, y - 142); ctx.lineTo(x, y - 170); ctx.lineTo(x + 24, y - 142);
  ctx.closePath(); ctx.fill();
  if (lit && night > 0.15) { // a column of light the whole vale can navigate by
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createLinearGradient(x, y - 130, x, y - 640);
    grad.addColorStop(0, `rgba(255,205,110,${0.3 * night})`);
    grad.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x - 13, y - 130); ctx.lineTo(x - 34, y - 640);
    ctx.lineTo(x + 34, y - 640); ctx.lineTo(x + 13, y - 130);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}
export function drawDock(ctx, o) {
  const x = o.x, y = o.y;
  ctx.fillStyle = '#a97c4c';
  roundRect(ctx, x - 16, y - 70, 32, 86, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(90,62,34,0.6)'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x - 16, y - 58 + i * 15); ctx.lineTo(x + 16, y - 58 + i * 15); ctx.stroke(); }
  for (const [dx, dy] of [[-20, -64], [20, -64], [-20, 8], [20, 8]]) {
    ctx.fillStyle = '#7a5230'; circle(ctx, x + dx, y + dy, 6, '#7a5230');
  }
  ctx.fillStyle = '#c96f35'; // crates and a barrel waiting for the boat
  roundRect(ctx, x + 26, y - 6, 24, 24, 3); ctx.fill();
  circle(ctx, x - 34, y + 8, 12, '#a97c4c');
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(x - 34, y + 8, 12, 0, Math.PI * 2); ctx.stroke();
}
export function drawBridge(ctx, bridge) {
  const [ax, ay] = bridge.a, [bx, by] = bridge.b;
  const ang = Math.atan2(by - ay, bx - ax);
  const len = Math.hypot(bx - ax, by - ay);
  ctx.save();
  ctx.translate(ax, ay); ctx.rotate(ang);
  softShadow(ctx, len / 2, 16, len / 2, 26, 0.25);
  ctx.fillStyle = '#a97c4c';
  roundRect(ctx, -14, -40, len + 28, 80, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(90,62,34,0.55)'; ctx.lineWidth = 3;
  for (let x = 6; x < len; x += 26) { ctx.beginPath(); ctx.moveTo(x, -38); ctx.lineTo(x, 38); ctx.stroke(); }
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (const side of [-44, 44]) { ctx.beginPath(); ctx.moveTo(-10, side); ctx.lineTo(len + 10, side); ctx.stroke(); }
  ctx.fillStyle = '#8a6238';
  for (let x = 0; x <= len; x += 64) for (const side of [-44, 44]) circle(ctx, x, side, 7, '#8a6238');
  // Stone piers in the current.
  ctx.fillStyle = '#9aa0ae';
  for (const px of [len * 0.32, len * 0.68]) roundRect(ctx, px - 16, -48, 32, 96, 8), ctx.fill();
  ctx.restore();
}

// ---- People and animals -----------------------------------------------------
/** A chibi traveller: cloak, swinging arms and legs, optional hood, hat, beard or lantern. */
export function drawCharacter(ctx, x, y, look, angle, walkPhase, moving, t, night) {
  const s = look.scale || 1;
  const fx = Math.cos(angle), fy = Math.sin(angle);
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 3.2 : Math.sin(t * 2 + x * 0.01) * 0.8;
  softShadow(ctx, x, y + 3, 15 * s, 6 * s, 0.28);
  const swing = moving ? Math.sin(walkPhase) * 7 : 0;
  // Legs and boots.
  ctx.fillStyle = look.legs || '#5a4632';
  roundRect(ctx, x - 8 * s + swing * 0.55 * s, y - 13 * s - bob * 0.3, 6.5 * s, 14 * s, 3 * s); ctx.fill();
  roundRect(ctx, x + 2 * s - swing * 0.55 * s, y - 13 * s - bob * 0.3, 6.5 * s, 14 * s, 3 * s); ctx.fill();
  // Cloak or dress.
  ctx.fillStyle = look.cloak;
  ctx.beginPath();
  const hem = look.dress ? 17 : 13.5;
  ctx.moveTo(x - hem * s, y - 4 * s - bob * 0.4);
  ctx.quadraticCurveTo(x - 12 * s, y - 30 * s - bob, x - 7 * s, y - 34 * s - bob);
  ctx.lineTo(x + 7 * s, y - 34 * s - bob);
  ctx.quadraticCurveTo(x + 12 * s, y - 30 * s - bob, x + hem * s, y - 4 * s - bob * 0.4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.beginPath();
  ctx.moveTo(x + 2 * s, y - 34 * s - bob); ctx.lineTo(x + hem * s, y - 4 * s - bob * 0.4);
  ctx.lineTo(x + 4 * s, y - 4 * s - bob * 0.4); ctx.closePath(); ctx.fill();
  if (!look.dress) { ctx.fillStyle = '#7a4a2c'; roundRect(ctx, x - 10 * s, y - 19 * s - bob * 0.7, 20 * s, 4.5 * s, 2 * s); ctx.fill(); }
  // Arms.
  ctx.strokeStyle = look.cloak; ctx.lineWidth = 6.5 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 9 * s, y - 30 * s - bob);
  ctx.lineTo(x - 14 * s - swing * 0.5 * s, y - 16 * s - bob * 0.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 9 * s, y - 30 * s - bob);
  ctx.lineTo(x + 14 * s + swing * 0.5 * s, y - 16 * s - bob * 0.6); ctx.stroke();
  circle(ctx, x - 14 * s - swing * 0.5 * s, y - 15 * s - bob * 0.6, 3.4 * s, look.skin);
  circle(ctx, x + 14 * s + swing * 0.5 * s, y - 15 * s - bob * 0.6, 3.4 * s, look.skin);
  // Head.
  const hy = y - 44 * s - bob;
  circle(ctx, x, hy, 11.5 * s, look.skin);
  const back = fy < -0.45;
  if (look.hood) {
    ctx.fillStyle = look.hood;
    ctx.beginPath(); ctx.arc(x, hy - 1 * s, 13.5 * s, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 13.5 * s, hy - 1 * s); ctx.lineTo(x - 10 * s, hy + 13 * s);
    ctx.lineTo(x - 6 * s, hy + 4 * s); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 13.5 * s, hy - 1 * s); ctx.lineTo(x + 10 * s, hy + 13 * s);
    ctx.lineTo(x + 6 * s, hy + 4 * s); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = look.hair;
    ctx.beginPath(); ctx.arc(x, hy - 2.5 * s, 11.8 * s, Math.PI * (back ? 0.02 : 0.95), Math.PI * (back ? 0.98 : 2.05)); ctx.fill();
    if (back) { ctx.beginPath(); ctx.arc(x, hy + 2 * s, 11 * s, 0, Math.PI); ctx.fill(); }
    if (look.bun) circle(ctx, x, hy - 13 * s, 5.5 * s, look.hair);
  }
  if (look.hat) {
    ctx.fillStyle = look.hat;
    ctx.beginPath(); ctx.ellipse(x, hy - 8 * s, 17 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
    roundRect(ctx, x - 9 * s, hy - 19 * s, 18 * s, 12 * s, 5 * s); ctx.fill();
  }
  if (!back) {
    const ex = fx * 3.4 * s;
    ctx.fillStyle = '#26303c';
    circle(ctx, x - 4 * s + ex, hy + 1 * s, 1.7 * s, '#26303c');
    circle(ctx, x + 4 * s + ex, hy + 1 * s, 1.7 * s, '#26303c');
    ctx.fillStyle = 'rgba(232,122,154,0.55)';
    circle(ctx, x - 7.5 * s + ex, hy + 5 * s, 2.6 * s, 'rgba(232,122,154,0.55)');
    circle(ctx, x + 7.5 * s + ex, hy + 5 * s, 2.6 * s, 'rgba(232,122,154,0.55)');
    ctx.strokeStyle = '#8a5a44'; ctx.lineWidth = 1.6 * s;
    ctx.beginPath(); ctx.arc(x + ex, hy + 4.5 * s, 3 * s, 0.25, Math.PI - 0.25); ctx.stroke();
    if (look.beard) {
      ctx.fillStyle = look.beard;
      ctx.beginPath();
      ctx.moveTo(x - 9 * s, hy + 3 * s);
      ctx.quadraticCurveTo(x, hy + 24 * s, x + 9 * s, hy + 3 * s);
      ctx.quadraticCurveTo(x, hy + 10 * s, x - 9 * s, hy + 3 * s);
      ctx.fill();
    }
  }
  if (look.scarf) {
    ctx.fillStyle = look.scarf;
    roundRect(ctx, x - 9 * s, hy + 9 * s, 18 * s, 6 * s, 3 * s); ctx.fill();
    const tail = Math.sin(t * 3 + walkPhase) * 3;
    ctx.beginPath();
    ctx.moveTo(x - 8 * s, hy + 13 * s);
    ctx.lineTo(x - 15 * s - fx * 6, hy + 26 * s + tail);
    ctx.lineTo(x - 4 * s, hy + 24 * s);
    ctx.closePath(); ctx.fill();
  }
  if (look.lantern) {
    const lx = x + 17 * s + swing * 0.4 * s, ly = y - 13 * s - bob * 0.6;
    ctx.strokeStyle = '#3c4654'; ctx.lineWidth = 2.4 * s;
    ctx.beginPath(); ctx.moveTo(x + 14 * s, y - 16 * s - bob * 0.6); ctx.lineTo(lx, ly - 7 * s); ctx.stroke();
    ctx.fillStyle = '#3c4654';
    roundRect(ctx, lx - 5.5 * s, ly - 7 * s, 11 * s, 14 * s, 3 * s); ctx.fill();
    circle(ctx, lx, ly, 3.8 * s, night > 0.2 ? '#ffe9a8' : '#ffd98a');
  }
  if (look.pack) { // a traveller's backpack, seen from behind and the side
    ctx.fillStyle = '#a97c4c';
    roundRect(ctx, x - 9 * s - fx * 7 * s, y - 34 * s - bob, 17 * s, 19 * s, 5 * s); ctx.fill();
    ctx.fillStyle = '#e4574f';
    roundRect(ctx, x - 9 * s - fx * 7 * s, y - 38 * s - bob, 17 * s, 7 * s, 3.5 * s); ctx.fill();
  }
}
export const PLAYER_LOOK = {
  cloak: '#2e8f86', skin: '#f2c49b', hair: '#5a3a26', hood: '#25736c',
  scarf: '#f29a3c', legs: '#4a5a6a', lantern: true, pack: true,
};

/** The lantern cart: a pony, two big spoked wheels, crates and glowing lanterns. */
export function drawCart(ctx, x, y, angle, wheelRot, trot, t, night, seated) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  softShadow(ctx, 0, 14, 86, 26, 0.26);
  const legSwing = Math.sin(trot) * 10;
  // Pony (facing +x).
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const [lx, ph] of [[52, 0], [58, Math.PI], [78, Math.PI], [84, 0]]) {
    ctx.beginPath(); ctx.moveTo(lx, 8);
    ctx.lineTo(lx + Math.sin(trot + ph) * 9, 26); ctx.stroke();
  }
  ctx.fillStyle = '#b07a45';
  ctx.beginPath(); ctx.ellipse(66, -4, 30, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c48a52';
  ctx.beginPath(); ctx.ellipse(66, -9, 26, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(92, -16); ctx.rotate(0.5 + Math.sin(trot * 0.5) * 0.05);
  ctx.fillStyle = '#b07a45';
  roundRect(ctx, -8, -11, 34, 20, 9); ctx.fill();
  ctx.fillStyle = '#8a5a34';
  roundRect(ctx, 16, -6, 14, 13, 6); ctx.fill(); // muzzle
  circle(ctx, 8, -4, 2.6, '#26303c');
  ctx.fillStyle = '#6b4630'; // mane
  ctx.beginPath();
  ctx.moveTo(-10, -12); ctx.quadraticCurveTo(2, -24, 14, -13);
  ctx.quadraticCurveTo(2, -16, -6, -4); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-4, -12); ctx.lineTo(-1, -22); ctx.lineTo(4, -12); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 7; // tail
  ctx.beginPath(); ctx.moveTo(38, -8);
  ctx.quadraticCurveTo(26, 4 + Math.sin(t * 3) * 3, 30, 20); ctx.stroke();
  ctx.fillStyle = '#e4574f'; // saddle blanket + harness
  roundRect(ctx, 52, -20, 26, 12, 4); ctx.fill();
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(44, -2); ctx.lineTo(6, 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(44, 8); ctx.lineTo(6, 12); ctx.stroke();
  // Cart bed, rails, cargo.
  ctx.fillStyle = '#a97c4c';
  roundRect(ctx, -58, -22, 74, 44, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(90,62,34,0.6)'; ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-58, -22 + i * 11); ctx.lineTo(16, -22 + i * 11); ctx.stroke(); }
  ctx.fillStyle = '#c96f35';
  roundRect(ctx, -52, -16, 26, 26, 3); ctx.fill();
  ctx.strokeStyle = '#8a4a24'; ctx.lineWidth = 2.5;
  roundRect(ctx, -52, -16, 26, 26, 3); ctx.stroke();
  circle(ctx, -36, 12, 13, '#b07a45');
  ctx.strokeStyle = '#7a5230';
  ctx.beginPath(); ctx.arc(-36, 12, 13, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#7ecb6f'; // a sack of greens
  ctx.beginPath(); ctx.ellipse(-8, 12, 13, 10, 0.3, 0, Math.PI * 2); ctx.fill();
  // Driver's bench.
  ctx.fillStyle = '#8a6238';
  roundRect(ctx, -6, -26, 20, 52, 5); ctx.fill();
  // Big spoked wheels.
  for (const wy of [-30, 30]) {
    ctx.save(); ctx.translate(-34, wy);
    ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 6; i++) {
      const a = wheelRot + i * Math.PI / 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20); ctx.stroke();
    }
    circle(ctx, 0, 0, 5.5, '#8a6238');
    ctx.restore();
  }
  // Lantern posts at the corners.
  for (const [lx, ly] of [[14, -30], [14, 30], [-58, -28]]) {
    ctx.strokeStyle = '#3c4654'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx, ly - 22); ctx.stroke();
    ctx.fillStyle = '#3c4654';
    roundRect(ctx, lx - 6, ly - 36, 12, 15, 3); ctx.fill();
    circle(ctx, lx, ly - 28, 4.2, night > 0.2 ? '#ffe9a8' : '#ffd98a');
  }
  ctx.restore();
  if (seated) {
    // The driver, drawn upright over the bench so the character reads clearly.
    const bx = x + Math.cos(angle) * 2, by = y + Math.sin(angle) * 2 - 16;
    drawCharacter(ctx, bx, by, { ...PLAYER_LOOK, lantern: false, pack: false }, angle, 0, false, t, night);
    ctx.strokeStyle = 'rgba(90,70,50,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx + 12, by - 18);
    ctx.lineTo(x + Math.cos(angle) * 92 - Math.sin(angle) * 6, y + Math.sin(angle) * 92 + Math.cos(angle) * 6 - 14);
    ctx.stroke();
  }
}

/** A little sail boat for Mirror Lake and the river. */
export function drawBoat(ctx, x, y, angle, t, night, seated) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  const bob = Math.sin(t * 1.6 + x * 0.01) * 2;
  ctx.translate(0, bob * 0.4);
  ctx.fillStyle = 'rgba(30,70,90,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 12, 62, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a97c4c'; // hull
  ctx.beginPath();
  ctx.moveTo(-52, -20); ctx.quadraticCurveTo(30, -26, 62, 0);
  ctx.quadraticCurveTo(30, 26, -52, 20);
  ctx.quadraticCurveTo(-62, 0, -52, -20);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c48a52';
  ctx.beginPath();
  ctx.moveTo(-44, -14); ctx.quadraticCurveTo(26, -19, 50, 0);
  ctx.quadraticCurveTo(26, 19, -44, 14);
  ctx.quadraticCurveTo(-52, 0, -44, -14);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,62,34,0.55)'; ctx.lineWidth = 3;
  for (const yy of [-9, 0, 9]) { ctx.beginPath(); ctx.moveTo(-42, yy); ctx.lineTo(44, yy * 0.4); ctx.stroke(); }
  ctx.fillStyle = '#8a6238'; // benches
  roundRect(ctx, -34, -15, 10, 30, 3); ctx.fill();
  roundRect(ctx, 18, -13, 10, 26, 3); ctx.fill();
  // Mast and cream sail with a lantern emblem.
  ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(2, -96); ctx.stroke();
  const billow = Math.sin(t * 1.8) * 5;
  ctx.fillStyle = '#fff6e3';
  ctx.beginPath();
  ctx.moveTo(5, -94);
  ctx.quadraticCurveTo(48 + billow, -58, 40, -16);
  ctx.lineTo(5, -16);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(160,130,84,0.6)'; ctx.lineWidth = 2.5; ctx.stroke();
  circle(ctx, 22 + billow * 0.4, -52, 9, '#f2c14e');
  circle(ctx, 22 + billow * 0.4, -52, 4.5, '#ff9a3c');
  ctx.fillStyle = '#e4574f'; // pennant
  ctx.beginPath();
  ctx.moveTo(2, -96); ctx.lineTo(26, -90 + Math.sin(t * 5) * 2.5); ctx.lineTo(2, -84);
  ctx.closePath(); ctx.fill();
  // Bow lantern.
  ctx.strokeStyle = '#3c4654'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(52, 0); ctx.lineTo(58, -20); ctx.stroke();
  ctx.fillStyle = '#3c4654';
  roundRect(ctx, 52, -34, 12, 15, 3); ctx.fill();
  circle(ctx, 58, -26, 4.2, night > 0.2 ? '#ffe9a8' : '#ffd98a');
  ctx.restore();
  if (seated) {
    const bx = x - Math.cos(angle) * 26, by = y - Math.sin(angle) * 26 - 12;
    drawCharacter(ctx, bx, by, { ...PLAYER_LOOK, lantern: false, pack: false }, angle, 0, false, t, night);
  }
}

// ---- Animals ----------------------------------------------------------------
export function drawSheep(ctx, a, t) {
  const flip = Math.cos(a.angle) < 0 ? -1 : 1;
  softShadow(ctx, a.x, a.y + 3, 20, 7, 0.2);
  ctx.strokeStyle = '#6b5a4a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  const step = a.moving ? Math.sin(a.phase) * 4 : 0;
  for (const [dx, ph] of [[-11, 0], [-5, 1], [9, 1], [15, 0]]) {
    ctx.beginPath(); ctx.moveTo(a.x + dx * flip, a.y - 8);
    ctx.lineTo(a.x + (dx + step * (ph ? 1 : -1)) * flip, a.y + 3); ctx.stroke();
  }
  for (const [dx, dy, r] of [[-13, -18, 13], [0, -23, 16], [13, -18, 13], [-6, -13, 12], [7, -13, 12]]) {
    circle(ctx, a.x + dx * flip, a.y + dy, r, '#f7f2e4');
  }
  circle(ctx, a.x + 24 * flip, a.y - 20, 8, '#6b5a4a');
  circle(ctx, a.x + 27 * flip, a.y - 22, 1.8, '#fff');
  circle(ctx, a.x + 19 * flip, a.y - 27, 4.5, '#f7f2e4');
}
export function drawChicken(ctx, a, t) {
  const flip = Math.cos(a.angle) < 0 ? -1 : 1;
  const peck = Math.max(0, Math.sin(t * 2.4 + a.seed * 20)) * (a.moving ? 0 : 5);
  softShadow(ctx, a.x, a.y + 2, 10, 4, 0.2);
  ctx.fillStyle = a.color;
  ctx.beginPath(); ctx.ellipse(a.x, a.y - 9, 11, 8.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); // tail feathers
  ctx.moveTo(a.x - 9 * flip, a.y - 12);
  ctx.lineTo(a.x - 18 * flip, a.y - 22); ctx.lineTo(a.x - 5 * flip, a.y - 16);
  ctx.closePath(); ctx.fill();
  circle(ctx, a.x + 10 * flip, a.y - 16 + peck, 5.5, a.color);
  circle(ctx, a.x + 10 * flip, a.y - 21 + peck, 3, '#e4574f');
  ctx.fillStyle = '#f2a03c';
  ctx.beginPath();
  ctx.moveTo(a.x + 15 * flip, a.y - 16 + peck);
  ctx.lineTo(a.x + 20 * flip, a.y - 14 + peck);
  ctx.lineTo(a.x + 15 * flip, a.y - 12 + peck);
  ctx.closePath(); ctx.fill();
}
export function drawDuck(ctx, a, t) {
  const flip = Math.cos(a.angle) < 0 ? -1 : 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(a.x, a.y + 3, 17 + Math.sin(t * 2 + a.seed * 9) * 3, 6, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#f7f2e4';
  ctx.beginPath(); ctx.ellipse(a.x, a.y - 5, 15, 9, 0, 0, Math.PI * 2); ctx.fill();
  circle(ctx, a.x + 13 * flip, a.y - 13, 6.5, a.mallard ? '#2e8f6e' : '#f7f2e4');
  ctx.fillStyle = '#f2a03c';
  ctx.beginPath(); ctx.ellipse(a.x + 20 * flip, a.y - 12, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
  circle(ctx, a.x + 14 * flip, a.y - 15, 1.6, '#26303c');
}
export function drawDeer(ctx, a, t) {
  const flip = Math.cos(a.angle) < 0 ? -1 : 1;
  softShadow(ctx, a.x, a.y + 3, 24, 8, 0.2);
  ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  const step = a.moving ? Math.sin(a.phase) * 6 : 0;
  for (const [dx, ph] of [[-15, 0], [-9, 1], [13, 1], [19, 0]]) {
    ctx.beginPath(); ctx.moveTo(a.x + dx * flip, a.y - 16);
    ctx.lineTo(a.x + (dx + step * (ph ? 1 : -1)) * flip, a.y + 3); ctx.stroke();
  }
  ctx.fillStyle = '#b07a45';
  ctx.beginPath(); ctx.ellipse(a.x, a.y - 26, 26, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,246,227,0.8)';
  for (let i = 0; i < 5; i++) circle(ctx, a.x + (-14 + i * 7) * flip, a.y - 30 + (i % 2) * 7, 2.6, 'rgba(255,246,227,0.8)');
  ctx.save(); ctx.translate(a.x + 24 * flip, a.y - 38); ctx.scale(flip, 1);
  ctx.fillStyle = '#b07a45';
  roundRect(ctx, -6, -8, 26, 15, 7); ctx.fill();
  circle(ctx, 12, -3, 2, '#26303c');
  ctx.strokeStyle = '#d8c49e'; ctx.lineWidth = 3;
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(2, -8);
    ctx.quadraticCurveTo(0, -22, -6 + s * 4, -30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(7, -26); ctx.stroke();
  }
  ctx.restore();
}
export function drawCat(ctx, a, t) {
  const flip = Math.cos(a.angle) < 0 ? -1 : 1;
  softShadow(ctx, a.x, a.y + 2, 13, 5, 0.22);
  ctx.strokeStyle = '#e8913c'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  const step = a.moving ? Math.sin(a.phase) * 4 : 0;
  for (const [dx, ph] of [[-9, 0], [9, 1]]) {
    ctx.beginPath(); ctx.moveTo(a.x + dx * flip, a.y - 6);
    ctx.lineTo(a.x + (dx + step * (ph ? 1 : -1)) * flip, a.y + 2); ctx.stroke();
  }
  ctx.fillStyle = '#f29a3c';
  ctx.beginPath(); ctx.ellipse(a.x, a.y - 11, 16, 9.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d97e2c'; ctx.lineWidth = 3;
  for (const dx of [-7, 0, 7]) { ctx.beginPath(); ctx.moveTo(a.x + dx * flip, a.y - 19); ctx.lineTo(a.x + dx * flip, a.y - 12); ctx.stroke(); }
  circle(ctx, a.x + 16 * flip, a.y - 16, 8, '#f29a3c');
  ctx.fillStyle = '#f29a3c';
  for (const dx of [11, 20]) {
    ctx.beginPath();
    ctx.moveTo(a.x + (dx - 3.5) * flip, a.y - 21);
    ctx.lineTo(a.x + dx * flip, a.y - 29);
    ctx.lineTo(a.x + (dx + 3.5) * flip, a.y - 21);
    ctx.closePath(); ctx.fill();
  }
  circle(ctx, a.x + 18 * flip, a.y - 17, 1.7, '#26303c');
  ctx.strokeStyle = '#f29a3c'; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(a.x - 15 * flip, a.y - 13);
  ctx.quadraticCurveTo(a.x - 26 * flip, a.y - 22 + Math.sin(t * 3) * 3, a.x - 22 * flip, a.y - 32);
  ctx.stroke();
}

// ---- Pickups ----------------------------------------------------------------
export function drawShard(ctx, x, y, t) {
  const bobY = Math.sin(t * 2.4 + x * 0.02) * 4;
  glow(ctx, x, y - 18 + bobY, 34, '255,220,120', 0.4);
  ctx.fillStyle = '#ffd98a';
  ctx.save(); ctx.translate(x, y - 18 + bobY); ctx.rotate(Math.sin(t * 1.6 + x) * 0.25);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 6 : 15;
    ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
export function drawCoin(ctx, x, y, t) {
  const squash = Math.abs(Math.cos(t * 2.6 + x * 0.05));
  softShadow(ctx, x, y + 3, 8, 3, 0.18);
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.ellipse(x, y - 8 + Math.sin(t * 3 + x) * 1.5, 3 + squash * 5.5, 8.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.ellipse(x, y - 8 + Math.sin(t * 3 + x) * 1.5, (3 + squash * 5.5) * 0.55, 5, 0, 0, Math.PI * 2); ctx.fill();
}
export function drawHerb(ctx, x, y, t) {
  softShadow(ctx, x, y + 2, 13, 5, 0.16);
  ctx.strokeStyle = '#3f8a5c'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    const sway = Math.sin(t * 1.8 + x + i) * 2;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + i * 6, y - 14, x + i * 9 + sway, y - 24 - Math.abs(2 - Math.abs(i)) * 3);
    ctx.stroke();
    circle(ctx, x + i * 9 + sway, y - 26 - Math.abs(2 - Math.abs(i)) * 3, 3.6, '#b48ce0');
  }
  glow(ctx, x, y - 16, 22, '180,140,224', 0.3);
}
export { clamp };
