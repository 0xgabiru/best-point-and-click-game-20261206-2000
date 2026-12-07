// main.js — boot and loop for The Keeper's Last Light.
// Fixed 1280x720 canvas; the loop advances the clock, moves the spark and
// renders every frame. Staged shots (?shot=N) render one fixed frame.

import { freshState, clickHotspot, clickInventory, HOTSPOTS } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot, shotFromUrl, installGameHook } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const state = freshState();
const audio = createAudio();
attachInput(canvas, state, audio);

const shot = shotFromUrl();
if (shot !== null) applyShot(state, shot);

// Click at canvas pixels, for the headless driver and for tests.
function clickAt(x, y) {
  audio.unlock();
  if (state.screen === 'title') { state.screen = 'play'; return 'title->play'; }
  if (state.screen === 'ending') {
    state.screen = 'play';
    Object.assign(state, freshState(), { screen: 'play', muted: state.muted });
    return 'ending->play';
  }
  for (const slot of [{ id: 'oil', x: 90, y: 664, w: 300, h: 46 }, { id: 'key', x: 406, y: 664, w: 300, h: 46 }]) {
    if (x >= slot.x && x < slot.x + slot.w && y >= slot.y && y < slot.y + slot.h) {
      clickInventory(state, slot.id, state.time);
      return `slot:${slot.id}`;
    }
  }
  for (const id of ['keyNail', 'oilCan', 'lamp', 'door', 'bram']) {
    const h = HOTSPOTS[id];
    if (x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) {
      clickHotspot(state, id, state.time);
      return `hotspot:${id}`;
    }
  }
  return 'none';
}
installGameHook(state, canvas, clickAt);

let last = performance.now();
function frame(now) {
  const dt = Math.min(now - last, 100);
  last = now;
  if (shot === null) {
    state.time += dt;
    if (state.spark) {
      state.spark.t += dt / 450;
      if (state.spark.t >= 1) state.spark = null;
    }
  }
  render(ctx, state, state.time);
  if (shot === null) requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
