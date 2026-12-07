// render.js — the painted lighthouse room, drawn with canvas 2D only.
// Everything is hand-drawn shapes and gradients: no image assets, so the
// game loads offline and renders identically every run.

import { HOTSPOTS, VIEW_W, VIEW_H, dialogueFor, inventorySlots } from './world.js';

// Deterministic speckles for the painted texture.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rnd = mulberry32(20261206);
const SPECKS = Array.from({ length: 260 }, () => ({
  x: rnd() * VIEW_W, y: rnd() * 660, r: 0.6 + rnd() * 1.8, a: 0.03 + rnd() * 0.08,
}));

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

// The stone wall, dusk gradient, arched window to the sea.
function drawRoom(ctx, s, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 660);
  if (s.lampLit) { g.addColorStop(0, '#3a2a4d'); g.addColorStop(0.55, '#57402e'); g.addColorStop(1, '#2c1e26'); }
  else { g.addColorStop(0, '#241a3d'); g.addColorStop(0.55, '#3a2b45'); g.addColorStop(1, '#1c1424'); }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, 660);

  // Stone courses.
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 2;
  for (let y = 90; y < 660; y += 74) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
  }
  for (let y = 90; y < 660; y += 74) {
    for (let x = ((y / 74) % 2 === 0 ? 60 : 150); x < VIEW_W; x += 190) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 74); ctx.stroke();
    }
  }
  // Speckled plaster.
  for (const p of SPECKS) {
    ctx.fillStyle = `rgba(255,220,170,${p.a})`;
    ctx.fillRect(p.x, p.y, p.r, p.r);
  }

  drawWindow(ctx, s, t);
  drawTable(ctx, s, t);
  drawLamp(ctx, s, t);
  drawDoor(ctx, s, t);
  drawBram(ctx, s, t);

  // Warm pool of light when the lamp burns.
  if (s.lampLit) {
    const glow = ctx.createRadialGradient(640, 380, 30, 640, 380, 520);
    glow.addColorStop(0, 'rgba(255,196,90,0.34)');
    glow.addColorStop(0.6, 'rgba(255,170,60,0.10)');
    glow.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, VIEW_W, 660);
  }
}

// Round window: sky, sea, a ship, the low sun; a wall code appears in lamplight.
function drawWindow(ctx, s, t) {
  const cx = 880, cy = 190, r = 128;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  const sky = ctx.createLinearGradient(0, cy - r, 0, cy + r);
  sky.addColorStop(0, '#2e2a5e'); sky.addColorStop(0.55, '#b3543f'); sky.addColorStop(1, '#e08a4a');
  ctx.fillStyle = sky; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  // Sun.
  const sunX = cx + 44, sunY = cy + 26;
  const sg = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 60);
  sg.addColorStop(0, 'rgba(255,236,180,0.95)'); sg.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sunX, sunY, 60, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(sunX, sunY, 20, 0, Math.PI * 2); ctx.fill();
  // Sea.
  ctx.fillStyle = '#274b63'; ctx.fillRect(cx - r, cy + 44, r * 2, r);
  ctx.strokeStyle = 'rgba(255,200,130,0.55)'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const wy = cy + 62 + i * 18;
    const off = Math.sin(t / 900 + i * 1.7) * 8;
    ctx.beginPath(); ctx.moveTo(cx - 100 + off, wy); ctx.lineTo(cx + 100 - off, wy); ctx.stroke();
  }
  // The last ship, small on the horizon.
  ctx.fillStyle = '#1a2436';
  ctx.beginPath(); ctx.moveTo(cx - 58, cy + 46); ctx.lineTo(cx + 6, cy + 46); ctx.lineTo(cx - 4, cy + 60); ctx.lineTo(cx - 48, cy + 60); ctx.closePath(); ctx.fill();
  ctx.fillRect(cx - 34, cy + 22, 5, 26);
  ctx.beginPath(); ctx.moveTo(cx - 34, cy + 22); ctx.lineTo(cx - 8, cy + 40); ctx.lineTo(cx - 34, cy + 40); ctx.closePath(); ctx.fill();
  ctx.restore();
  // Stone ring and mullions.
  ctx.strokeStyle = '#6d5a44'; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();
  // The wall code, only readable in lamplight.
  if (s.lampLit) {
    ctx.fillStyle = 'rgba(255,220,140,0.95)';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('· VII ·', cx, cy + r + 46);
  }
}

// Work table with the oil can.
function drawTable(ctx, s, t) {
  ctx.fillStyle = '#5a3d24';
  ctx.fillRect(60, 540, 380, 26);
  ctx.fillStyle = '#3f2a17';
  ctx.fillRect(76, 566, 18, 94);
  ctx.fillRect(406, 566, 18, 94);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(60, 540, 380, 6);
  // Scattered tools: rag, wrench, small jar.
  ctx.fillStyle = '#7a6a55'; rr(ctx, 120, 512, 54, 22, 6); ctx.fill();
  ctx.fillStyle = '#8a7a5a'; ctx.fillRect(420, 500, 10, 40); ctx.fillRect(404, 500, 42, 10);
  ctx.fillStyle = '#4a6a7a'; rr(ctx, 220, 516, 30, 26, 8); ctx.fill();
  if (!s.oilTaken) drawOilCan(ctx, 344, 500, 1);
}

// The brass oil can, drawn at (x, y) as its centre-bottom, at scale k.
export function drawOilCan(ctx, x, y, k) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  const body = ctx.createLinearGradient(-30, -40, 30, 0);
  body.addColorStop(0, '#c9a24a'); body.addColorStop(0.5, '#e8c96a'); body.addColorStop(1, '#9a7a2e');
  ctx.fillStyle = body; rr(ctx, -30, -40, 60, 40, 10); ctx.fill();
  ctx.strokeStyle = '#6e5518'; ctx.lineWidth = 2; rr(ctx, -30, -40, 60, 40, 10); ctx.stroke();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.moveTo(24, -34); ctx.lineTo(44, -52); ctx.lineTo(50, -44); ctx.lineTo(30, -26); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6e5518'; ctx.beginPath(); ctx.moveTo(-14, -40); ctx.quadraticCurveTo(-34, -58, -8, -58); ctx.stroke();
  ctx.fillStyle = '#fff2b0'; ellipse(ctx, -10, -22, 7, 4);
  ctx.restore();
}

// The great oil lamp: brass, glass, flame when lit.
function drawLamp(ctx, s, t) {
  const x = 640, y = 560;
  // Pedestal and stand.
  ctx.fillStyle = '#4a3520'; ctx.fillRect(x - 70, y - 6, 140, 12);
  ctx.fillStyle = '#6e5518'; ctx.fillRect(x - 8, y - 120, 16, 114);
  // Brass body.
  const body = ctx.createLinearGradient(x - 60, 0, x + 60, 0);
  body.addColorStop(0, '#8a6a24'); body.addColorStop(0.5, '#e8c96a'); body.addColorStop(1, '#7a5c1c');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.moveTo(x - 58, y - 120); ctx.quadraticCurveTo(x - 66, y - 210, x - 20, y - 226);
  ctx.lineTo(x + 20, y - 226); ctx.quadraticCurveTo(x + 66, y - 210, x + 58, y - 120); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5a4410'; ctx.lineWidth = 2; ctx.stroke();
  // Glass chimney.
  ctx.fillStyle = 'rgba(210,235,255,0.28)';
  rr(ctx, x - 26, y - 268, 52, 46, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(230,245,255,0.6)'; ctx.lineWidth = 1.5; rr(ctx, x - 26, y - 268, 52, 46, 10); ctx.stroke();
  if (s.lampLit) {
    const fl = 1 + Math.sin(t / 160) * 0.08 + Math.sin(t / 57) * 0.05;
    const fg = ctx.createRadialGradient(x, y - 246, 2, x, y - 246, 34 * fl);
    fg.addColorStop(0, 'rgba(255,246,200,0.98)');
    fg.addColorStop(0.5, 'rgba(255,190,70,0.85)');
    fg.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.ellipse(x, y - 246, 16 * fl, 30 * fl, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6c8';
    ctx.beginPath(); ctx.ellipse(x, y - 240, 7, 14, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    // Cold wick.
    ctx.fillStyle = '#2a2a2a'; ctx.fillRect(x - 3, y - 232, 6, 12);
  }
}

// Iron door to the spiral stairs, brass key on its nail.
function drawDoor(ctx, s, t) {
  const d = HOTSPOTS.door;
  ctx.fillStyle = '#2e2a33';
  rr(ctx, d.x, d.y, d.w, d.h, 8); ctx.fill();
  ctx.strokeStyle = '#17141c'; ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(d.x, d.y + i * (d.h / 4)); ctx.lineTo(d.x + d.w, d.y + i * (d.h / 4)); ctx.stroke();
  }
  ctx.strokeStyle = '#4a4552'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(d.x + d.w - 34, d.y + d.h / 2, 12, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#c9a24a'; ctx.beginPath(); ctx.arc(d.x + d.w - 34, d.y + d.h / 2, 5, 0, Math.PI * 2); ctx.fill();
  // Keyhole glint when the key is selected.
  if (s.selected === 'key') {
    ctx.fillStyle = 'rgba(255,220,140,0.9)';
    ctx.beginPath(); ctx.arc(d.x + d.w - 34, d.y + d.h / 2, 9, 0, Math.PI * 2); ctx.fill();
  }
  if (s.doorOpen) {
    const open = ctx.createLinearGradient(d.x, d.y, d.x + d.w, d.y);
    open.addColorStop(0, '#ffe9b0'); open.addColorStop(1, '#ff9a3a');
    ctx.fillStyle = open; rr(ctx, d.x + 8, d.y + 8, d.w - 16, d.h - 16, 6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 22px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('THE STAIRS', d.x + d.w / 2, d.y + d.h / 2);
  }
  if (!s.keyTaken) drawBrassKey(ctx, 1028, 458, 1);
}

// The brass key, drawn at (x, y), scale k.
export function drawBrassKey(ctx, x, y, k) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.strokeStyle = '#d9b45a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 26); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -8, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(12, 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(10, 18); ctx.stroke();
  ctx.restore();
}

// Bram, the keeper: oilskin coat, beard, lantern in hand.
function drawBram(ctx, s, t) {
  const x = 238, base = 624;
  const bob = Math.sin(t / 700) * 2;
  // Coat.
  ctx.fillStyle = '#3d4a2e';
  ctx.beginPath(); ctx.moveTo(x - 52, base); ctx.lineTo(x - 44, base - 190 + bob);
  ctx.quadraticCurveTo(x, base - 216 + bob, x + 44, base - 190 + bob);
  ctx.lineTo(x + 52, base); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e3a22'; ctx.fillRect(x - 52, base - 8, 104, 8);
  // Head, beard, cap.
  ctx.fillStyle = '#e8b88a'; ctx.beginPath(); ctx.arc(x, base - 226 + bob, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d8d0c0';
  ctx.beginPath(); ctx.moveTo(x - 26, base - 214 + bob); ctx.quadraticCurveTo(x, base - 168 + bob, x + 26, base - 214 + bob);
  ctx.quadraticCurveTo(x + 14, base - 196 + bob, x, base - 200 + bob); ctx.quadraticCurveTo(x - 14, base - 196 + bob, x - 26, base - 214 + bob); ctx.fill();
  ctx.fillStyle = '#4a3520';
  ctx.beginPath(); ctx.arc(x, base - 246 + bob, 30, Math.PI, 0); ctx.fill();
  ctx.fillRect(x - 32, base - 252 + bob, 64, 10);
  // Eyes.
  ctx.fillStyle = '#1c1424';
  ctx.beginPath(); ctx.arc(x - 11, base - 228 + bob, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 11, base - 228 + bob, 3, 0, Math.PI * 2); ctx.fill();
  // Lantern in the raised hand.
  const lx = x + 58, ly = base - 190 + bob;
  ctx.strokeStyle = '#3d4a2e'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 40, base - 170 + bob); ctx.lineTo(lx, ly); ctx.stroke();
  ctx.fillStyle = '#2a2a2a'; rr(ctx, lx - 12, ly - 26, 24, 40, 5); ctx.fill();
  const lg = ctx.createRadialGradient(lx, ly - 6, 2, lx, ly - 6, 26);
  lg.addColorStop(0, s.lampLit ? 'rgba(255,220,130,0.95)' : 'rgba(255,190,90,0.55)');
  lg.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx, ly - 6, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9b0'; ellipse(ctx, lx, ly - 6, 5, 8);
}

// ---- overlays: hover, inventory, dialogue, screens ----

import { HOTSPOTS as HS } from './world.js';

// Soft outline + label on the hovered hotspot.
function drawHover(ctx, s) {
  if (!s.hover || s.screen !== 'play') return;
  const h = HS[s.hover];
  if (!h) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,220,140,0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  rr(ctx, h.x - 6, h.y - 6, h.w + 12, h.h + 12, 10);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(20,16,33,0.85)';
  const label = h.label;
  ctx.font = 'bold 15px Georgia, serif';
  const w = ctx.measureText(label).width + 24;
  const lx = Math.min(Math.max(h.x + h.w / 2 - w / 2, 8), VIEW_W - w - 8);
  const ly = Math.max(h.y - 34, 8);
  rr(ctx, lx, ly, w, 26, 6); ctx.fill();
  ctx.fillStyle = '#ffe9b0'; ctx.textAlign = 'center';
  ctx.fillText(label, lx + w / 2, ly + 18);
  ctx.restore();
}

// The inventory strip: two slots, always drawn, bottom of the screen.
function drawInventory(ctx, s) {
  const y = 664, slotW = 300, slotH = 46;
  ctx.fillStyle = 'rgba(16,12,28,0.92)';
  ctx.fillRect(0, 660, VIEW_W, 60);
  ctx.fillStyle = '#6e5518'; ctx.fillRect(0, 660, VIEW_W, 2);
  ctx.fillStyle = '#cbb98a'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('PACK', 16, 692);
  const slots = inventorySlots(s);
  slots.forEach((slot, i) => {
    const x = 90 + i * (slotW + 16);
    ctx.save();
    ctx.fillStyle = slot.selected ? 'rgba(255,200,90,0.22)' : 'rgba(255,255,255,0.05)';
    rr(ctx, x, y, slotW, slotH, 8); ctx.fill();
    ctx.strokeStyle = slot.selected ? '#ffd766' : '#6a5a3a';
    ctx.lineWidth = slot.selected ? 3 : 1.5;
    rr(ctx, x, y, slotW, slotH, 8); ctx.stroke();
    if (slot.held) {
      if (slot.id === 'oil') drawOilCan(ctx, x + 34, y + 40, 0.62);
      else drawBrassKey(ctx, x + 34, y + 26, 0.9);
    } else {
      ctx.strokeStyle = 'rgba(203,185,138,0.45)';
      ctx.setLineDash([4, 4]);
      rr(ctx, x + 12, y + 10, 44, 26, 6); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = slot.held ? '#f0e6d0' : 'rgba(203,185,138,0.55)';
    ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(slot.name, x + 66, y + 29);
    ctx.restore();
  });
  // Mute hint, right side.
  ctx.fillStyle = '#8a7a5a'; ctx.font = '13px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillText(s.muted ? 'M — sound off' : 'M — sound on', VIEW_W - 16, 692);
}

// Dialogue bar above the inventory, with Bram's line and the feedback message.
function drawDialogue(ctx, s) {
  const y = 596;
  ctx.fillStyle = 'rgba(16,12,28,0.88)';
  rr(ctx, 16, y, VIEW_W - 32, 56, 10); ctx.fill();
  ctx.strokeStyle = '#6a5a3a'; ctx.lineWidth = 1.5; rr(ctx, 16, y, VIEW_W - 32, 56, 10); ctx.stroke();
  ctx.fillStyle = '#ffd766'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('BRAM', 32, y + 20);
  ctx.fillStyle = '#f0e6d0'; ctx.font = '17px Georgia, serif';
  ctx.fillText(dialogueFor(s), 32, y + 42);
  if (s.message && s.time - s.messageAt < 5000) {
    ctx.fillStyle = '#a8d8a0'; ctx.font = 'italic 14px Georgia, serif'; ctx.textAlign = 'right';
    ctx.fillText(s.message, VIEW_W - 32, y - 8);
  }
}

// The travelling spark from Bram's lantern to the clicked hotspot.
function drawSpark(ctx, s) {
  if (!s.spark) return;
  const p = s.spark;
  const u = Math.min(p.t, 1);
  const x = p.x0 + (p.x1 - p.x0) * u;
  const y = p.y0 + (p.y1 - p.y0) * u - Math.sin(u * Math.PI) * 60;
  const g = ctx.createRadialGradient(x, y, 1, x, y, 22);
  g.addColorStop(0, 'rgba(255,240,180,0.95)');
  g.addColorStop(1, 'rgba(255,180,60,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
}

function drawTitle(ctx, s, t) {
  ctx.fillStyle = '#141021'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // A painted lighthouse silhouette behind the title.
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#241a3d'); g.addColorStop(0.6, '#b3543f'); g.addColorStop(1, '#e08a4a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, 460);
  ctx.fillStyle = '#1a1428';
  ctx.beginPath(); ctx.moveTo(560, 460); ctx.lineTo(600, 180); ctx.lineTo(680, 180); ctx.lineTo(720, 460); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1a1428'; ctx.fillRect(580, 140, 120, 40);
  const beam = ctx.createLinearGradient(700, 160, 1100, 60);
  beam.addColorStop(0, 'rgba(255,230,160,0.75)'); beam.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(700, 150); ctx.lineTo(1150, 40); ctx.lineTo(1150, 240); ctx.lineTo(700, 175); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(640, 160, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#274b63'; ctx.fillRect(0, 460, VIEW_W, 260);
  ctx.fillStyle = '#f0e6d0'; ctx.textAlign = 'center';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText("THE KEEPER'S LAST LIGHT", VIEW_W / 2, 540);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = '#ffd766';
  ctx.fillText('A point-and-click tale in one lighthouse room', VIEW_W / 2, 580);
  ctx.fillStyle = '#f0e6d0'; ctx.font = '17px Georgia, serif';
  ctx.fillText('Click a hotspot to walk there. Take the oil, light the lamp, open the iron door.', VIEW_W / 2, 616);
  const pulse = 0.65 + Math.sin(t / 350) * 0.35;
  ctx.fillStyle = `rgba(255,214,102,${pulse})`;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('CLICK TO BEGIN', VIEW_W / 2, 672);
}

function drawEnding(ctx, s, t) {
  ctx.fillStyle = '#1a1428'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Light pouring up the stairs.
  const g = ctx.createLinearGradient(0, VIEW_H, 0, 0);
  g.addColorStop(0, '#ff9a3a'); g.addColorStop(0.5, '#e08a4a'); g.addColorStop(1, '#241a3d');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const beam = ctx.createRadialGradient(VIEW_W / 2, VIEW_H - 80, 20, VIEW_W / 2, VIEW_H - 80, 520);
  beam.addColorStop(0, 'rgba(255,240,190,0.95)');
  beam.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = beam; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Dark panel so the ending text reads over the bright light.
  ctx.fillStyle = 'rgba(26,20,40,0.72)';
  rr(ctx, VIEW_W / 2 - 360, 240, 720, 320, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,102,0.5)'; ctx.lineWidth = 2;
  rr(ctx, VIEW_W / 2 - 360, 240, 720, 320, 16); ctx.stroke();
  ctx.fillStyle = '#ffe9b0'; ctx.textAlign = 'center';
  ctx.font = 'bold 48px Georgia, serif';
  ctx.fillText('THE LIGHT IS LIT', VIEW_W / 2, 300);
  ctx.fillStyle = '#f0e6d0'; ctx.font = '21px Georgia, serif';
  ctx.fillText('Bram climbs the spiral stairs. The beam sweeps out to sea,', VIEW_W / 2, 360);
  ctx.fillText('and the last ship turns for home.', VIEW_W / 2, 392);
  ctx.fillStyle = '#ffd766'; ctx.font = '17px Georgia, serif';
  ctx.fillText('You lit the lamp in one room, with two objects and three hotspots.', VIEW_W / 2, 448);
  const pulse = 0.65 + Math.sin(t / 350) * 0.35;
  ctx.fillStyle = `rgba(255,214,102,${pulse})`;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('CLICK TO PLAY AGAIN', VIEW_W / 2, 520);
}

export function render(ctx, s, t) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (s.screen === 'title') { drawTitle(ctx, s, t); return; }
  if (s.screen === 'ending') { drawEnding(ctx, s, t); return; }
  drawRoom(ctx, s, t);
  drawSpark(ctx, s);
  drawHover(ctx, s);
  drawDialogue(ctx, s);
  drawInventory(ctx, s);
}
