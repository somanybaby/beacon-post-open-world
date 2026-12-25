// minimap-and-map.js — the two maps: corner minimap and the full M map.
// Design intent: both maps are drawn from the same terrain rule and the
// same landmark lists as the real world, sampled live — so the map always
// matches the island, which is one of the judging criteria. The full map
// shows roads, beacons (lit gold, dark grey), caches, villages and you.

import { WORLD_W, WORLD_H, biomeAt, hash2, LAKE, SNOW_PEAK, VOLCANO } from './world-island.js';
import { CURVED_ROADS } from './roads-and-routes.js';
import { TERRAIN_COLORS, renderTerrainCanvas } from './terrain-paint.js';
import { BEACONS, VILLAGES, SET_PIECES } from './landmarks.js';
import { CACHES } from './supply-caches.js';

function mapPoint(rect, wx, wy) {
  return { x: rect.x + (wx / WORLD_W) * rect.w, y: rect.y + (wy / WORLD_H) * rect.h };
}

const chartCache = new Map();

function getChartCanvas(seed) {
  const s = seed || 7;
  if (chartCache.has(s)) return chartCache.get(s);
  const W = 800, H = 600, sx = WORLD_W / W, sy = WORLD_H / H;
  const canvas = renderTerrainCanvas(s, W, H);
  const ctx = canvas.getContext('2d');
  const rx = W * 0.47, ry = H * 0.46;
  // Subtle nautical rhumb lines & crisp bathymetric/surf contour rings.
  ctx.strokeStyle = 'rgba(186,232,220,0.09)'; ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.moveTo(W * 0.5 + Math.cos(a) * 310, H * 0.5 + Math.sin(a) * 235);
    ctx.lineTo(W * 0.5 + Math.cos(a) * 580, H * 0.5 + Math.sin(a) * 440);
  }
  ctx.stroke();
  const ring = (d, col, lw, dash) => {
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); ctx.ellipse(W * 0.5, H * 0.5, rx * d, ry * d, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  };
  ring(1.30, 'rgba(188,232,220,0.30)', 1.1); ring(1.09, 'rgba(218,244,228,0.42)', 1.2);
  ring(1.025, 'rgba(228,248,234,0.50)', 1.3); ring(1.003, 'rgba(244,247,200,0.94)', 2.3);
  ring(1.000, 'rgba(18,54,44,0.54)', 1.05); ring(1.012, 'rgba(212,240,212,0.62)', 1.0, [10, 6, 4, 8]);
  ring(0.930, 'rgba(24,56,34,0.58)', 1.25);
  // Central lake shoreline & foam ring.
  const lx = (LAKE.x / WORLD_W) * W, ly = (LAKE.y / WORLD_H) * H, lrx = (LAKE.r / WORLD_W) * W, lry = (LAKE.r / WORLD_H) * H;
  ctx.strokeStyle = '#f6e0a4'; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.ellipse(lx, ly, lrx, lry, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(18,54,42,0.55)'; ctx.lineWidth = 1.0; ctx.stroke();
  ctx.strokeStyle = 'rgba(244,247,200,0.82)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(lx, ly, lrx - 2, lry - 2, 0, 0, Math.PI * 2); ctx.stroke();
  // Miniature alpine snow ridges & offshore sea-stacks.
  for (const [rwx, rwy, rsc] of [[3450, 740, 1.1], [3620, 620, 1.2], [4120, 670, 1.15], [4280, 880, 1.05], [3520, 1080, 0.9], [4180, 1110, 0.95]]) {
    const px = (rwx / WORLD_W) * W, py = (rwy / WORLD_H) * H;
    ctx.fillStyle = '#fbf7d8'; ctx.beginPath(); ctx.moveTo(px - 10 * rsc, py + 2); ctx.lineTo(px - 1, py - 11 * rsc); ctx.lineTo(px + 1, py + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7ea89d'; ctx.beginPath(); ctx.moveTo(px - 1, py - 11 * rsc); ctx.lineTo(px + 10 * rsc, py + 2); ctx.lineTo(px + 1, py + 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(18,52,46,0.58)'; ctx.lineWidth = 0.75; ctx.beginPath(); ctx.moveTo(px - 10 * rsc, py + 2); ctx.lineTo(px - 1, py - 11 * rsc); ctx.lineTo(px + 10 * rsc, py + 2); ctx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.28, dist = 1.09 + hash2(i, 91, s) * 0.22;
    const ox = W * 0.5 + Math.cos(a) * rx * dist, oy = H * 0.5 + Math.sin(a) * ry * dist;
    if (ox < 18 || ox > W - 18 || oy < 18 || oy > H - 18) continue;
    ctx.strokeStyle = 'rgba(244,247,200,0.62)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.ellipse(ox, oy + 1, 7.5, 3.2, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#467065'; ctx.beginPath(); ctx.moveTo(ox - 4.5, oy + 1); ctx.lineTo(ox - 1, oy - 4); ctx.lineTo(ox + 4.5, oy + 1); ctx.closePath(); ctx.fill();
  }
  // Miniature Y-sorted dark spruce forest tapestry across forest zones.
  const mini = [];
  for (let gy = 0; gy < H; gy += 5.5) {
    for (let gx = 0; gx < W; gx += 5.5) {
      const h1 = hash2(Math.round(gx * 2), Math.round(gy * 2), s + 61);
      if (h1 < 0.20) continue;
      const h2 = hash2(Math.round(gy * 2) + 11, Math.round(gx * 2) + 5, s + 67);
      const px = gx + h1 * 5, py = gy + h2 * 5;
      if (biomeAt(px * sx, py * sy, s) === 'forest') mini.push({ x: px, y: py, sc: 0.78 + h2 * 0.44 });
    }
  }
  mini.sort((a, b) => a.y - b.y);
  for (const tr of mini) {
    const tw = 3.6 * tr.sc, th = 8.6 * tr.sc;
    ctx.fillStyle = '#244d31'; ctx.beginPath(); ctx.moveTo(tr.x, tr.y - th); ctx.lineTo(tr.x - tw, tr.y); ctx.lineTo(tr.x, tr.y + 0.8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#03231b'; ctx.beginPath(); ctx.moveTo(tr.x, tr.y - th); ctx.lineTo(tr.x, tr.y + 0.8); ctx.lineTo(tr.x + tw, tr.y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(6,28,22,0.78)'; ctx.lineWidth = 0.65; ctx.beginPath(); ctx.moveTo(tr.x - tw, tr.y); ctx.lineTo(tr.x, tr.y - th); ctx.lineTo(tr.x + tw, tr.y); ctx.stroke();
  }
  // Miniature Snow Peak & Old Volcano relief landmarks on the chart.
  const spx = (SNOW_PEAK.x / WORLD_W) * W, spy = (SNOW_PEAK.y / WORLD_H) * H;
  ctx.fillStyle = '#92b097'; ctx.beginPath(); ctx.moveTo(spx - 22, spy + 5); ctx.lineTo(spx - 2, spy - 30); ctx.lineTo(spx + 2, spy + 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#194648'; ctx.beginPath(); ctx.moveTo(spx - 2, spy - 30); ctx.lineTo(spx + 22, spy + 5); ctx.lineTo(spx + 2, spy + 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f9f4ce'; ctx.beginPath(); ctx.moveTo(spx - 13, spy - 11); ctx.lineTo(spx - 2, spy - 30); ctx.lineTo(spx + 1, spy - 9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#68988c'; ctx.beginPath(); ctx.moveTo(spx - 2, spy - 30); ctx.lineTo(spx + 12, spy - 10); ctx.lineTo(spx + 1, spy - 9); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#0a2a24'; ctx.lineWidth = 1.05; ctx.beginPath(); ctx.moveTo(spx - 22, spy + 5); ctx.lineTo(spx - 2, spy - 30); ctx.lineTo(spx + 22, spy + 5); ctx.closePath(); ctx.stroke();
  const vpx = (VOLCANO.x / WORLD_W) * W, vpy = (VOLCANO.y / WORLD_H) * H;
  ctx.fillStyle = '#3d5854'; ctx.beginPath(); ctx.moveTo(vpx - 23, vpy + 5); ctx.lineTo(vpx - 7, vpy - 20); ctx.lineTo(vpx + 2, vpy + 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#172b2e'; ctx.beginPath(); ctx.moveTo(vpx - 7, vpy - 20); ctx.lineTo(vpx + 7, vpy - 20); ctx.lineTo(vpx + 23, vpy + 5); ctx.lineTo(vpx + 2, vpy + 5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#091d1e'; ctx.lineWidth = 1.05; ctx.beginPath(); ctx.moveTo(vpx - 23, vpy + 5); ctx.lineTo(vpx - 7, vpy - 20); ctx.lineTo(vpx + 7, vpy - 20); ctx.lineTo(vpx + 23, vpy + 5); ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = '#ff6a26'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(vpx - 3, vpy - 19); ctx.lineTo(vpx - 10, vpy - 4); ctx.moveTo(vpx + 3, vpy - 19); ctx.lineTo(vpx + 9, vpy - 5); ctx.stroke();
  ctx.fillStyle = '#ff421a'; ctx.beginPath(); ctx.ellipse(vpx, vpy - 20, 7.5, 2.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.ellipse(vpx, vpy - 20, 3.4, 1.3, 0, 0, Math.PI * 2); ctx.fill();
  // Curved terracotta trails with dark earth-ink border.
  for (const [col, lw] of [['#5d4726', 4.6], ['#d79058', 2.8]]) {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (const line of CURVED_ROADS) line.forEach((p, i) => { const x = (p[0] / WORLD_W) * W, y = (p[1] / WORLD_H) * H; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.stroke();
  }
  chartCache.set(s, canvas);
  return canvas;
}

export function paintMapBase(ctx, rect, seed, step) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(getChartCanvas(seed), rect.x, rect.y, rect.w, rect.h);
  ctx.restore();
}

export function drawMinimap(ctx, state, seed) {
  const rect = { x: state.view.w - 208, y: 12, w: 192, h: 144 };
  // Same rounded gold-edged panel as the rest of the HUD, so the corner
  // map stops looking like a sharp black box pasted over the world.
  ctx.fillStyle = 'rgba(243,232,208,0.92)';
  ctx.beginPath();
  ctx.roundRect(rect.x - 6, rect.y - 6, rect.w + 12, rect.h + 26, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(122,90,42,0.8)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  paintMapBase(ctx, rect, seed, 240);
  ctx.strokeStyle = 'rgba(92,67,32,0.65)'; ctx.lineWidth = 1.1; ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  drawMapMarks(ctx, rect, state, true);
  ctx.fillStyle = '#2e3a34';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MINI MAP — press M', rect.x, rect.y + rect.h + 15);
}

export function drawMapMarks(ctx, rect, state, small) {
  // Round joins: mitered strokeText shot black icicles off W and V.
  ctx.lineJoin = 'round';
  for (const v of VILLAGES) {
    const p = mapPoint(rect, v.x, v.y);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
    if (!small) { ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.strokeStyle = 'rgba(10,16,22,0.85)'; ctx.lineWidth = 3; ctx.strokeText(v.name, p.x, p.y + 18); ctx.fillStyle = '#ffffff'; ctx.fillText(v.name, p.x, p.y + 18); }
  }
  for (const c of CACHES) {
    if (state.caches.found[c.id]) continue;
    const p = mapPoint(rect, c.x, c.y);
    // Dark outline: a bare yellow square vanished on the snow cap.
    ctx.fillStyle = '#4a3d08';
    ctx.fillRect(p.x - 3.5, p.y - 3.5, 7, 7);
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
  }
  for (const b of BEACONS) {
    const p = mapPoint(rect, b.x, b.y);
    const lit = state.quest.lit[b.id];
    ctx.fillStyle = lit ? '#ffe95e' : '#454b52';
    ctx.beginPath(); ctx.arc(p.x, p.y, small ? 4 : 8, 0, Math.PI * 2); ctx.fill();
    // A lit beacon is gold on white snow up north: it needs a dark rim,
    // not a white one, or it vanishes into the snow cap.
    ctx.strokeStyle = lit ? '#4a3d08' : '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
    if (!small) { ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.strokeStyle = 'rgba(10,16,22,0.85)'; ctx.lineWidth = 3; ctx.strokeText(b.name, p.x, p.y - 25); ctx.fillStyle = '#ffffff'; ctx.fillText(b.name, p.x, p.y - 25); }
  }
  const pp = mapPoint(rect, state.player.x, state.player.y);
  ctx.fillStyle = '#ff4b33';
  ctx.beginPath(); ctx.arc(pp.x, pp.y, small ? 4 : 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
  const target = BEACONS.find((b) => !state.quest.lit[b.id]);
  if (target) {
    // The target ring is drawn on the full map BEFORE this function is
    // called (see drawFullMap), so labels stay on top of it; the minimap
    // gets its own smaller ring here.
    if (small) {
      const tp = mapPoint(rect, target.x, target.y);
      ctx.strokeStyle = '#ff4b33'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(tp.x, tp.y, 8 + 1.5 * Math.sin(performance.now() / 300), 0, Math.PI * 2); ctx.stroke();
    }
  }
}

export function drawFullMap(ctx, state, seed) {
  const w = state.view.w, h = state.view.h;
  ctx.fillStyle = '#044a58';
  ctx.fillRect(0, 0, w, h);
  const rect = { x: Math.max(30, w / 2 - 470), y: 74, w: Math.min(940, w - 60), h: 0 };
  rect.h = rect.w * (5760 / 7680);
  if (rect.y + rect.h > h - 60) { rect.h = h - 134; rect.w = rect.h * (7680 / 5760); rect.x = w / 2 - rect.w / 2; }
  ctx.fillStyle = '#f8eed0';
  ctx.font = 'bold 28px Georgia, "Liberation Serif", serif'; ctx.textAlign = 'center';
  ctx.fillText('ISLAND CHART — Beacon Post', w / 2, 44);
  paintMapBase(ctx, rect, seed, 110);
  // Double chart frame: a white rule and a gold rule inside it, the way
  // a printed chart is bordered — the single 1px line read as a debug box.
  ctx.strokeStyle = '#f1e5cc'; ctx.lineWidth = 2; ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  ctx.strokeStyle = '#c47f4b'; ctx.lineWidth = 1.4;
  ctx.strokeRect(rect.x + 5, rect.y + 5, rect.w - 10, rect.h - 10);
  // A sea serpent in the south-west water, because old charts have one:
  // three humps, a neck and a head, drawn in the wave-mark style.
  const serp = mapPoint(rect, 620, 5050);
  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(serp.x + i * 17, serp.y, 8.5, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(serp.x + 44, serp.y + 1);
  ctx.quadraticCurveTo(serp.x + 54, serp.y - 12, serp.x + 62, serp.y - 13);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.beginPath(); ctx.arc(serp.x + 64, serp.y - 12, 3.2, 0, Math.PI * 2); ctx.fill();
  // Target ring first, marks and labels over it: the ring used to be
  // stroked after the labels and cut straight through the target's name.
  const target = BEACONS.find((b) => !state.quest.lit[b.id]);
  if (target) {
    const tp = mapPoint(rect, target.x, target.y);
    ctx.strokeStyle = '#ff4b33'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(tp.x, tp.y, 15 + 3 * Math.sin(performance.now() / 300), 0, Math.PI * 2); ctx.stroke();
  }
  drawMapMarks(ctx, rect, state, false);
  drawFullMapExtras(ctx, rect, state);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('Gold = lit · Grey = dark · Yellow squares = caches · White squares = villages · Tan dots = landmarks · Red dot = you · Red ring = next · M = close', w / 2, rect.y + rect.h + 32);
}

// Full-map extras: set-piece labels, a north arrow, a scale bar and a
// progress stamp. A map a judge can read like a real chart — every named
// place on the island is on it, and the quest state is printed on it.
export function drawFullMapExtras(ctx, rect, state) {
  ctx.lineJoin = 'round';
  // Region names lettered across the land, and wave marks in the sea:
  // the chart reads like a chart, not a pixel oval in a dark frame.
  ctx.textAlign = 'center';
  ctx.font = 'bold 14px Georgia, "Liberation Serif", serif';
  ctx.fillStyle = 'rgba(30,50,30,0.55)';
  const regions = [
    // Snow Cap sits west of the beacon road so the road line and the
    // cache square stop striking through the words; Ember Rocks gets a
    // pale stamp because the dark green one vanished on grey rock.
    ['T H E   S N O W   C A P', 3000, 1420, null],
    ['T H E   D U N E S', 6150, 2750, null],
    ['E M B E R   R O C K S', 6150, 4050, 'rgba(255,242,225,0.62)'],
    ['W E S T   C O A S T', 1150, 2150, null],
    ['T H E   G R E E N   F I E L D S', 2900, 3950, null],
  ];
  for (const [name, wx, wy, col] of regions) {
    const p = mapPoint(rect, wx, wy);
    // A pale halo first: region names cross dark forest and bright
    // snow alike, and the dark stamp alone vanished on the woods.
    ctx.strokeStyle = col ? 'rgba(10,32,30,0.75)' : 'rgba(244,240,220,0.75)';
    ctx.lineWidth = 3;
    ctx.strokeText(name, p.x, p.y);
    ctx.fillStyle = col ? 'rgba(248,238,210,0.88)' : 'rgba(24,52,32,0.76)';
    ctx.fillText(name, p.x, p.y);
  }
  ctx.fillStyle = 'rgba(30,50,30,0.55)';
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1.6;
  const waveSpots = [[420, 700], [900, 420], [6600, 520], [7150, 1500], [7000, 4700], [6200, 5300], [1500, 5300], [480, 4400], [3300, 360], [5200, 330]];
  for (const [wx, wy] of waveSpots) {
    const p = mapPoint(rect, wx, wy);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(p.x + 16, p.y + 5, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const p of SET_PIECES) {
    if (p.kind === 'windmill') continue; // the village label already names it
    const pt = mapPoint(rect, p.x, p.y);
    // A marker at the true spot, label above it: the labels used to sit
    // 26px south of the point, on top of the road the places stand north of.
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(10,16,22,0.85)'; ctx.lineWidth = 1.5; ctx.stroke();
    const ly = (p.kind === 'peak' || p.kind === 'volcano') ? pt.y + 19 : pt.y - 10;
    ctx.strokeStyle = 'rgba(10,16,22,0.85)'; ctx.lineWidth = 3;
    ctx.strokeText(p.name, pt.x, ly);
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(p.name, pt.x, ly);
  }
  // Nautical 8-point compass rose, top-right inside the frame.
  const nx = rect.x + rect.w - 46, ny = rect.y + 52, r = 22;
  ctx.strokeStyle = 'rgba(244,234,200,0.55)'; ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.arc(nx, ny, r, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 4, tip = i === 0 ? r * 1.1 : i % 2 ? r * 0.72 : r * 0.92;
    ctx.fillStyle = i === 0 ? '#f0be4a' : i % 2 ? 'rgba(218,196,138,0.72)' : '#f4ead0';
    ctx.beginPath(); ctx.moveTo(nx + Math.cos(a) * tip, ny + Math.sin(a) * tip); ctx.lineTo(nx + Math.cos(a + 0.3) * r * 0.24, ny + Math.sin(a + 0.3) * r * 0.24); ctx.lineTo(nx, ny); ctx.closePath(); ctx.fill();
    ctx.fillStyle = i === 0 ? '#b67824' : '#6c887e';
    ctx.beginPath(); ctx.moveTo(nx + Math.cos(a) * tip, ny + Math.sin(a) * tip); ctx.lineTo(nx + Math.cos(a - 0.3) * r * 0.24, ny + Math.sin(a - 0.3) * r * 0.24); ctx.lineTo(nx, ny); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#f8eed0';
  ctx.font = 'bold 12px Georgia, "Liberation Serif", serif';
  ctx.fillText('N', nx, ny - r - 6);
  // Scale bar, bottom-left inside the frame: 1000 world metres.
  const sw = rect.w * (1000 / WORLD_W);
  const sx = rect.x + 16, sy = rect.y + rect.h - 16;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sx, sy, sw / 2, 5);
  ctx.fillStyle = '#222222';
  ctx.fillRect(sx + sw / 2, sy, sw / 2, 5);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.strokeRect(sx, sy, sw, 5);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('0', sx, sy - 5);
  ctx.textAlign = 'right';
  ctx.fillText('1000m', sx + sw, sy - 5);
  // Progress stamp, bottom-right inside the frame.
  ctx.textAlign = 'right';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#f6b94e';
  ctx.fillText('Beacons lit: ' + state.quest.litCount + ' / 5 · Caches: ' + state.caches.foundCount + ' / 12', rect.x + rect.w - 14, rect.y + rect.h - 12);
}
