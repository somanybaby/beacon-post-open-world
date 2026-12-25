// hud-and-text.js — everything the player reads while playing.
// Design intent: the HUD answers four questions at a glance, in big type:
// What is my task? Where is it (compass + distance)? How far have I got
// (beacons, caches, steps, time)? What do I press next (context hint)?
// In screenshots this same HUD is what proves the game is playable.

import { currentTarget, compassTo, questSummary } from './quests-beacons.js';

// Rounded, gold-edged panel: the flat black rectangles of the first
// build read as debug overlays. Every HUD surface goes through here so
// they all share one finished look.
export function panel(ctx, x, y, w, h, alpha) {
  // Parchment plate with an ink-brown rule: the chart skin's chrome.
  const a = alpha === undefined ? 0.94 : Math.max(alpha, 0.9);
  ctx.fillStyle = 'rgba(8,30,24,0.18)'; ctx.beginPath(); ctx.roundRect(x + 2, y + 3, w, h, 10); ctx.fill();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(248,240,216,' + a + ')'); g.addColorStop(1, 'rgba(235,221,186,' + a + ')');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(96,68,30,0.9)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (h > 28 && w > 40) { ctx.strokeStyle = 'rgba(156,118,58,0.34)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.roundRect(x + 3.5, y + 3.5, w - 7, h - 7, 7); ctx.stroke(); }
}

export function drawHud(ctx, state, now) {
  const w = state.view.w;
  const target = currentTarget(state.quest);
  const sum = questSummary(state.quest, state.caches, state.player.steps, state.elapsed);
  // A soft vignette over the world, under the panels: darkens the frame
  // edges a touch so the scene sits like a picture, not a debug view.
  const vg = ctx.createRadialGradient(w / 2, state.view.h / 2, state.view.h * 0.42, w / 2, state.view.h / 2, state.view.h * 0.95);
  vg.addColorStop(0, 'rgba(8,16,8,0)');
  vg.addColorStop(1, 'rgba(8,16,8,0.20)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, state.view.h);
  panel(ctx, 14, 12, 560, 96);
  ctx.fillStyle = '#7c4f14';
  ctx.font = 'bold 21px Georgia, "Liberation Serif", serif';
  ctx.textAlign = 'left';
  ctx.fillText('BEACON POST — relight the 5 beacons', 28, 40);
  ctx.fillStyle = '#2e3a34';
  ctx.font = '16px system-ui, sans-serif';
  if (state.quest.done) {
    ctx.fillText('Quest complete! Final tally below.', 28, 66);
  } else if (target) {
    const c = compassTo(state.player, target);
    ctx.fillText('Next: ' + target.name + ' (' + target.zone + ') — ' + c.dist + 'm', 28, 66);
  }
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('Beacons ' + sum.beacons + '    Caches ' + sum.caches + '    Steps ' + sum.steps + '    Time ' + sum.time, 28, 92);
  drawCompass(ctx, state, target);
  drawBeaconChecklist(ctx, state);
  drawHint(ctx, state);
  if (state.quest.message && now < state.quest.messageUntil) drawToast(ctx, state, w);
  if (state.quest.done) drawWinPanel(ctx, state, sum);
}

function drawCompass(ctx, state, target) {
  const cx = 616, cy = 60;
  ctx.fillStyle = 'rgba(243,232,208,0.92)';
  ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(122,90,42,0.85)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = 'rgba(156,118,58,0.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#2e3a34';
  ctx.font = 'bold 12px Georgia, "Liberation Serif", serif'; ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - 19);
  if (target) {
    const c = compassTo(state.player, target), cos = Math.cos(c.angle), sin = Math.sin(c.angle);
    ctx.fillStyle = '#c84a32';
    ctx.beginPath(); ctx.moveTo(cx + cos * 23, cy + sin * 23); ctx.lineTo(cx - sin * 5.2, cy + cos * 5.2); ctx.lineTo(cx + sin * 5.2, cy - cos * 5.2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#244642';
    ctx.beginPath(); ctx.moveTo(cx - cos * 15, cy - sin * 15); ctx.lineTo(cx - sin * 4.5, cy + cos * 4.5); ctx.lineTo(cx + sin * 4.5, cy - cos * 4.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8ba46'; ctx.beginPath(); ctx.arc(cx, cy, 3.2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawHint(ctx, state) {
  // The bar runs flush to the bottom edge: a floating bar with world
  // leaking underneath it read as a rendering bug in every screenshot.
  // The panel is full height and its bottom corners are squared off
  // with a matching strip, so nothing peeks out below it.
  panel(ctx, 14, state.view.h - 46, state.view.w - 28, 46);
  ctx.fillStyle = 'rgba(243,232,208,0.92)';
  ctx.fillRect(14, state.view.h - 10, state.view.w - 28, 10);
  ctx.fillStyle = '#2e3a34';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  let hint = 'WASD / arrows: move · E: ride cart · M: map · Enter: light beacon / open cache';
  if (state.hint) hint = state.hint;
  ctx.fillText(hint, 26, state.view.h - 24);
  ctx.textAlign = 'right';
  ctx.fillText(state.player.mode === 'cart' ? 'RIDING THE SAIL CART' : 'ON FOOT', state.view.w - 28, state.view.h - 24);
}

function drawToast(ctx, state, w) {
  const text = state.quest.message;
  ctx.font = 'bold 23px Georgia, "Liberation Serif", serif';
  const tw = ctx.measureText(text).width + 84;
  ctx.fillStyle = 'rgba(243,232,208,0.96)';
  ctx.beginPath();
  ctx.roundRect(w / 2 - tw / 2, 122, tw, 46, 10);
  ctx.fill();
  ctx.strokeStyle = '#7a5a2a';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // A lit-lamp medallion at the left end: the milestone gets its icon.
  const mx = w / 2 - tw / 2 + 26, my = 145;
  const glow = ctx.createRadialGradient(mx, my, 2, mx, my, 17);
  glow.addColorStop(0, 'rgba(255,240,170,0.9)');
  glow.addColorStop(1, 'rgba(255,240,170,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(mx, my, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f5b921';
  ctx.beginPath(); ctx.arc(mx, my, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a18';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#c94f38';
  ctx.fillRect(mx - 5, my + 8, 10, 6);
  ctx.fillStyle = '#2e3a34';
  ctx.textAlign = 'center';
  ctx.fillText(text, w / 2 + 18, 153);
}

function drawWinPanel(ctx, state, sum) {
  const w = state.view.w, h = state.view.h;
  ctx.fillStyle = 'rgba(243,232,208,0.95)';
  ctx.fillRect(w / 2 - 300, h / 2 - 110, 600, 220);
  ctx.strokeStyle = '#7a5a2a'; ctx.lineWidth = 3; ctx.strokeRect(w / 2 - 300, h / 2 - 110, 600, 220);
  ctx.fillStyle = '#8a5a18';
  ctx.font = 'bold 32px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('THE ISLAND SHINES AGAIN!', w / 2, h / 2 - 58);
  ctx.fillStyle = '#2e3a34';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Beacons ' + sum.beacons + '   Caches ' + sum.caches, w / 2, h / 2 - 8);
  ctx.fillText('Steps ' + sum.steps + '   Time ' + sum.time, w / 2, h / 2 + 30);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Press R to play again', w / 2, h / 2 + 72);
}

export function drawTitleSplash(ctx, state) {
  if (state.elapsed > 5 || state.shot) return;
  const w = state.view.w;
  panel(ctx, w / 2 - 330, 150, 660, 104, 0.66);
  ctx.fillStyle = '#8a5a18';
  ctx.font = 'bold 40px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('BEACON POST', w / 2, 196);
  ctx.fillStyle = '#2e3a34';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('You are the island messenger. Relight all 5 beacons — on foot or by sail cart.', w / 2, 228);
}

// The quest checklist: all five beacons by name, gold when lit, with the
// zone you are standing in at the foot. It makes the whole quest — and
// how much of the island is left — readable in every single screenshot.
import { BEACONS } from './landmarks.js';
import { terrainAt } from './world-island.js';

const ZONE_NAMES = {
  water: 'the open sea', sand: 'the coast', grass: 'the green fields', meadow: 'the meadows',
  forest: 'the pine forest', desert: 'the desert canyon', snow: 'the snow cap', rock: 'the ember rocks', road: 'the dirt road',
};

export function drawBeaconChecklist(ctx, state) {
  const x = 14, y = 116, w = 252, rowH = 21;
  const h = 30 + BEACONS.length * rowH + 24;
  panel(ctx, x, y, w, h, 0.76);
  ctx.fillStyle = '#8a5a18';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('QUEST — THE FIVE BEACONS', x + 12, y + 20);
  BEACONS.forEach((b, i) => {
    const ry = y + 42 + i * rowH;
    const lit = state.quest.lit[b.id];
    const target = !state.quest.done && currentTarget(state.quest) === b;
    ctx.fillStyle = lit ? '#d29a26' : '#8a8f7a';
    ctx.beginPath(); ctx.arc(x + 18, ry - 4, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(46,58,52,0.8)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = lit ? '#7c5410' : '#2e3a34';
    ctx.font = (target ? 'bold ' : '') + '14px system-ui, sans-serif';
    ctx.fillText(b.name + (lit ? ' — LIT' : target ? ' — NEXT' : ''), x + 32, ry);
  });
  const terrainHere = terrainAt(state.player.x, state.player.y, 7);
  const zone = ZONE_NAMES[terrainHere] || 'the island';
  ctx.fillStyle = '#47584c';
  ctx.font = 'bold 12.5px system-ui, sans-serif';
  ctx.fillText('You are ' + (terrainHere === 'road' ? 'on ' : 'in ') + zone, x + 12, y + h - 8);
}
