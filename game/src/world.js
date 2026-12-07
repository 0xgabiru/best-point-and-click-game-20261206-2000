// world.js — the lighthouse room: hotspots, puzzle state, progress, ending.
// One room, one story: help Bram light the lamp before the last ship passes.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Hotspot rectangles (x, y, w, h) in canvas pixels.
export const HOTSPOTS = {
  lamp: { x: 556, y: 296, w: 168, h: 268, label: 'Oil Lamp' },
  oilCan: { x: 296, y: 470, w: 96, h: 74, label: 'Oil Can' },
  door: { x: 1056, y: 372, w: 148, h: 272, label: 'Iron Door' },
  keyNail: { x: 1008, y: 428, w: 40, h: 64, label: 'Brass Key' },
  bram: { x: 150, y: 272, w: 176, h: 352, label: 'Bram the Keeper' },
};

export function freshState() {
  return {
    screen: 'title', // 'title' | 'play' | 'ending'
    hasOil: false,
    oilTaken: false,
    hasKey: false,
    keyTaken: false,
    lampLit: false,
    doorOpen: false,
    selected: null, // 'oil' | 'key' | null
    hover: null, // hotspot id under the cursor
    dialogue: 0, // index into DIALOGUE for the current progress
    message: '', // one-line feedback shown under the dialogue
    messageAt: 0,
    spark: null, // {x0,y0,x1,y1,t} travelling light from Bram to a hotspot
    endingAt: 0,
    time: 0,
    muted: false,
  };
}

// Dialogue Bram speaks, by progress. The line always shows in play.
export function dialogueFor(s) {
  if (s.doorOpen) return 'The light is lit. The ship turns home.';
  if (s.lampLit && s.hasKey) return 'The iron door opens with the brass key. Up the stairs, the light goes out to sea.';
  if (s.lampLit) return 'She burns again! Take the key by the door — the lamp room is yours.';
  if (s.hasOil && s.hasKey) return 'Oil in hand, key in hand. Pour the oil into the lamp.';
  if (s.hasOil) return 'Good, you found the oil. Pour it in the lamp, then we will have light.';
  if (s.hasKey) return 'A key already! Now fetch the oil can from the work table.';
  return "The lamp's been dark three nights. The last ship passes at dusk — help me light it.";
}

export function progressOf(s) {
  if (s.doorOpen) return 4;
  if (s.lampLit) return 3;
  if (s.hasOil || s.hasKey) return 1;
  return 0;
}

// What happens when the player clicks a hotspot. Returns nothing; mutates s.
export function clickHotspot(s, id, now) {
  if (s.screen !== 'play') return;
  const startSpark = (x1, y1) => { s.spark = { x0: 262, y0: 420, x1, y1, t: 0 }; };
  if (id === 'bram') {
    s.message = hintFor(s);
    s.messageAt = now;
    return;
  }
  if (id === 'oilCan') {
    if (s.hasOil) { s.message = 'The oil can is already in your pack.'; s.messageAt = now; return; }
    startSpark(344, 500);
    s.oilTaken = true;
    s.hasOil = true;
    s.selected = 'oil';
    s.message = 'You take the oil can. It sloshes, half full.';
    s.messageAt = now;
    return;
  }
  if (id === 'keyNail') {
    if (s.hasKey) { s.message = 'The nail is bare now.'; s.messageAt = now; return; }
    startSpark(1028, 458);
    s.keyTaken = true;
    s.hasKey = true;
    s.selected = 'key';
    s.message = 'You take the brass key from its nail.';
    s.messageAt = now;
    return;
  }
  if (id === 'lamp') {
    if (s.lampLit) { s.message = 'The lamp burns steady and bright.'; s.messageAt = now; return; }
    if (s.selected === 'oil' && s.hasOil) {
      startSpark(640, 420);
      s.lampLit = true;
      s.hasOil = false;
      s.selected = null;
      s.message = 'Oil pours in — the wick catches! Light floods the room.';
      s.messageAt = now;
      return;
    }
    s.message = 'The lamp is dry. It needs oil first.';
    s.messageAt = now;
    return;
  }
  if (id === 'door') {
    if (s.doorOpen) return;
    if (s.selected === 'key' && s.hasKey) {
      startSpark(1130, 500);
      s.doorOpen = true;
      s.hasKey = false;
      s.selected = null;
      s.screen = 'ending';
      s.endingAt = now;
      s.message = 'The key turns. The iron door swings open.';
      s.messageAt = now;
      return;
    }
    s.message = 'Locked. It needs a brass key.';
    s.messageAt = now;
  }
}

export function hintFor(s) {
  if (!s.hasOil && !s.hasKey) return 'Bram: "Oil can on the table, key on the nail by the door."';
  if (!s.hasOil) return 'Bram: "The oil can sits on the work table, left side."';
  if (!s.lampLit) return 'Bram: "Pour the oil into the lamp — select the can first."';
  if (!s.hasKey) return 'Bram: "Take the brass key by the iron door."';
  if (!s.doorOpen) return 'Bram: "Select the key, then turn it in the iron door."';
  return 'Bram: "Up you go, keeper."';
}

// Inventory slots, always two, always drawn.
export function inventorySlots(s) {
  return [
    { id: 'oil', name: 'Oil Can', held: s.hasOil, selected: s.selected === 'oil' },
    { id: 'key', name: 'Brass Key', held: s.hasKey, selected: s.selected === 'key' },
  ];
}

// Click on an inventory slot: select / deselect the item.
export function clickInventory(s, id, now) {
  if (s.screen !== 'play') return;
  const slot = inventorySlots(s).find((x) => x.id === id);
  if (!slot || !slot.held) { s.message = 'Nothing there yet.'; s.messageAt = now; return; }
  s.selected = s.selected === id ? null : id;
  s.message = s.selected ? `${slot.name} selected — click a hotspot to use it.` : `${slot.name} put away.`;
  s.messageAt = now;
}

export function resetGame(s) {
  const fresh = freshState();
  fresh.muted = s.muted;
  Object.assign(s, fresh);
  s.screen = 'play';
}
