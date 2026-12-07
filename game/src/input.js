// input.js — pointer and keyboard input: hover labels, click to walk and use,
// inventory selection, title and ending screens, M to mute.

import { HOTSPOTS, clickHotspot, clickInventory, resetGame } from './world.js';

// Inventory slot rectangles, matching render.js drawInventory.
const SLOT_Y = 664, SLOT_W = 300, SLOT_H = 46;
const SLOTS = [
  { id: 'oil', x: 90, y: SLOT_Y, w: SLOT_W, h: SLOT_H },
  { id: 'key', x: 406, y: SLOT_Y, w: SLOT_W, h: SLOT_H },
];

function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

function hotspotAt(x, y) {
  // Small hotspots first so the key nail wins over the door behind it.
  for (const id of ['keyNail', 'oilCan', 'lamp', 'door', 'bram']) {
    if (inRect(x, y, HOTSPOTS[id])) return id;
  }
  return null;
}

function slotAt(x, y) {
  for (const slot of SLOTS) {
    if (inRect(x, y, slot)) return slot.id;
  }
  return null;
}

export function attachInput(canvas, s, audio) {
  const toGame = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 1280,
      y: ((e.clientY - rect.top) / rect.height) * 720,
    };
  };

  canvas.addEventListener('mousemove', (e) => {
    if (s.screen !== 'play') { s.hover = null; return; }
    const p = toGame(e);
    s.hover = hotspotAt(p.x, p.y);
    canvas.style.cursor = s.hover ? 'pointer' : 'default';
  });

  canvas.addEventListener('click', (e) => {
    audio.unlock();
    const p = toGame(e);
    if (s.screen === 'title') {
      s.screen = 'play';
      audio.play('start');
      return;
    }
    if (s.screen === 'ending') {
      resetGame(s);
      audio.play('start');
      return;
    }
    const slot = slotAt(p.x, p.y);
    if (slot) {
      clickInventory(s, slot, s.time);
      audio.play('click');
      return;
    }
    const hot = hotspotAt(p.x, p.y);
    if (hot) {
      const before = JSON.stringify([s.hasOil, s.hasKey, s.lampLit, s.doorOpen]);
      clickHotspot(s, hot, s.time);
      const after = JSON.stringify([s.hasOil, s.hasKey, s.lampLit, s.doorOpen]);
      audio.play(before === after ? 'click' : (s.doorOpen ? 'door' : (s.lampLit ? 'lamp' : 'take')));
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'm' || e.key === 'M') {
      s.muted = !s.muted;
      audio.setMuted(s.muted);
    }
  });
}
