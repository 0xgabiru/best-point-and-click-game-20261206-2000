// shots.js — deterministic staging for screenshots and headless play-tests.
// A URL of ?shot=N sets the room to a fixed state and renders one frame:
//   1  harbour dusk, both items in the pack, lamp dark (the cover)
//   2  lamp lit, the wall code readable, Bram's new line
//   3  the brass key selected at the iron door
//   4  the ending: the door open, the light out to sea
// The driver (and any tester) can also call window.__game.clickAt(x, y)
// and read window.__game.state.

import { freshState } from './world.js';

export function applyShot(s, n) {
  const fresh = freshState();
  fresh.muted = true;
  Object.assign(s, fresh);
  if (n === 1) {
    s.screen = 'play';
    s.hasOil = true;
    s.oilTaken = true;
    s.hasKey = true;
    s.keyTaken = true;
    s.selected = 'oil';
    s.message = 'You take the oil can. It sloshes, half full.';
    s.messageAt = 0;
  } else if (n === 2) {
    s.screen = 'play';
    s.oilTaken = true;
    s.lampLit = true;
    s.message = 'Oil pours in — the wick catches! Light floods the room.';
    s.messageAt = 0;
  } else if (n === 3) {
    s.screen = 'play';
    s.oilTaken = true;
    s.lampLit = true;
    s.hasKey = true;
    s.keyTaken = true;
    s.selected = 'key';
    s.message = 'The brass key is selected — the iron door waits.';
    s.messageAt = 0;
  } else if (n === 4) {
    s.screen = 'ending';
    s.oilTaken = true;
    s.keyTaken = true;
    s.doorOpen = true;
    s.lampLit = true;
    s.endingAt = 0;
  }
  s.time = 1200; // fixed clock so every staged frame matches
}

export function shotFromUrl() {
  const m = /[?&]shot=([1-4])/.exec(window.location.search);
  return m ? Number(m[1]) : null;
}

export function installGameHook(s, canvas, clickAt) {
  window.__game = {
    state: s,
    clickAt: (x, y) => clickAt(x, y),
    canvas,
  };
}
