// Keyboard and mouse, normalised into game actions. The canvas is a fixed 1280x720
// surface CSS-scaled to the window, so mouse positions are mapped back into view space.
import { VIEW_W, VIEW_H } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // edge-triggered, cleared each frame by the game
  const mouse = { x: VIEW_W / 2, y: VIEW_H / 2, down: false, clicked: false, wheel: 0 };
  const toView = (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) / rect.width * VIEW_W;
    mouse.y = (event.clientY - rect.top) / rect.height * VIEW_H;
  };
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (!event.repeat) pressed.add(key);
    keys.add(key);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => { keys.clear(); mouse.down = false; });
  canvas.addEventListener('mousemove', toView);
  canvas.addEventListener('mousedown', (event) => { toView(event); mouse.down = true; mouse.clicked = true; });
  window.addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('wheel', (event) => { mouse.wheel += Math.sign(event.deltaY); }, { passive: true });
  canvas.addEventListener('touchstart', (event) => {
    const touch = event.touches[0];
    toView(touch); mouse.clicked = true; mouse.down = true;
  }, { passive: true });
  canvas.addEventListener('touchend', () => { mouse.down = false; }, { passive: true });

  return {
    mouse,
    down: (...names) => names.some((n) => keys.has(n)),
    wasPressed: (...names) => names.some((n) => pressed.has(n)),
    /** Movement vector from WASD / arrows, normalised. */
    moveVector() {
      let x = 0, y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      const len = Math.hypot(x, y);
      return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
    },
    endFrame() { pressed.clear(); mouse.clicked = false; mouse.wheel = 0; },
  };
}
