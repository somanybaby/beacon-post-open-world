// terrain-paint.js — paints the ground: one tile at a time, all procedural.
// Design intent: no image files at all. Every tile colour comes from the
// terrain rule in world-island.js plus a seeded speckle, so the ground the
// player walks is exactly the ground the full map draws in miniature.

import { TILE, WORLD_W, WORLD_H, terrainAt, biomeAt, hash2 } from './world-island.js';
import { drawRoads } from './roads-and-routes.js';

export const TERRAIN_COLORS = {
  water: '#2e6da8', sand: '#e3cf8f', grass: '#69a84f', meadow: '#86c05e',
  forest: '#4d8a44', desert: '#dbb96e', snow: '#eef2f4', rock: '#8d8578', road: '#b08d57',
};

export function paintTerrain(ctx, cam, seed, time) {
  const view = cam.viewRect();
  const x0 = Math.max(0, Math.floor(view.x / TILE) * TILE);
  const y0 = Math.max(0, Math.floor(view.y / TILE) * TILE);
  const x1 = Math.min(WORLD_W, view.x + view.w + TILE);
  const y1 = Math.min(WORLD_H, view.y + view.h + TILE);
  // Sea first, so the island edge has water even outside the tile loop.
  ctx.fillStyle = TERRAIN_COLORS.water;
  ctx.fillRect(0, 0, cam.w, cam.h);
  for (let ty = y0; ty < y1; ty += TILE) {
    for (let tx = x0; tx < x1; tx += TILE) {
      const cx = tx + TILE / 2, cy = ty + TILE / 2;
      const t = terrainAt(cx, cy, seed);
      if (t === 'water') continue;
      const s = cam.toScreen(tx, ty);
      const size = TILE * cam.zoom + 1;
      // Road tiles paint their underlying biome, not the road colour: the
      // smooth road line is drawn on top, and square road tiles under it
      // stuck out in stair-step teeth along every curve.
      ctx.fillStyle = TERRAIN_COLORS[t === 'road' ? biomeAt(cx, cy, seed) : t];
      ctx.fillRect(s.x, s.y, size, size);
      // Per-tile shade variation so big flat zones do not look like a
      // checkerboard: neighbouring tiles differ by a whisper of light.
      const shade = hash2(tx / TILE, ty / TILE, seed + 9);
      ctx.fillStyle = shade > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,40,0,0.06)';
      ctx.fillRect(s.x, s.y, size, size);
      paintSpeckle(ctx, cam, tx, ty, t, seed);
    }
  }
  drawRoads(ctx, cam);
  paintTrees(ctx, cam, view, seed);
  paintTileLife(ctx, cam, view, seed);
  paintCloudShadows(ctx, cam, view, seed, time);
  paintWaves(ctx, cam, view, seed, time);
}

function paintSpeckle(ctx, cam, tx, ty, t, seed) {
  const n = hash2(tx / TILE, ty / TILE, seed);
  if (n < 0.45) return;
  const s = cam.toScreen(tx + n * 40, ty + (1 - n) * 40);
  ctx.fillStyle = t === 'snow' ? '#ffffff' : t === 'desert' ? '#c9a355' : t === 'rock' ? '#6f675c' : 'rgba(30,70,25,0.25)';
  ctx.fillRect(s.x, s.y, 7 * cam.zoom, 4 * cam.zoom);
}

function paintTrees(ctx, cam, view, seed) {
  const x0 = Math.max(0, Math.floor(view.x / TILE) * TILE);
  const y0 = Math.max(0, Math.floor(view.y / TILE) * TILE);
  for (let ty = y0; ty < view.y + view.h + TILE; ty += TILE) {
    for (let tx = x0; tx < view.x + view.w + TILE; tx += TILE) {
      if (terrainAt(tx + 32, ty + 32, seed) !== 'forest') continue;
      const n = hash2(tx / TILE, ty / TILE, seed + 3);
      if (n < 0.22) continue;
      const s = cam.toScreen(tx + 14 + n * 34, ty + 44);
      const z = cam.zoom;
      ctx.fillStyle = 'rgba(20,30,16,0.25)';
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 13 * z, 4 * z, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5a4632';
      ctx.fillRect(s.x - 2 * z, s.y - 12 * z, 4 * z, 12 * z);
      ctx.fillStyle = '#2e6b34';
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - 46 * z);
      ctx.lineTo(s.x - 15 * z, s.y - 10 * z);
      ctx.lineTo(s.x + 15 * z, s.y - 10 * z);
      ctx.closePath(); ctx.fill();
    }
  }
}

function paintWaves(ctx, cam, view, seed, time) {
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = Math.max(1, 2 * cam.zoom);
  for (let i = 0; i < 26; i++) {
    const wx = hash2(i, 11, seed) * 7680;
    const wy = hash2(7, i, seed) * 5760;
    if (wx < view.x - 80 || wx > view.x + view.w + 80 || wy < view.y - 40 || wy > view.y + view.h + 40) continue;
    if (terrainAt(wx, wy, seed) !== 'water') continue;
    const s = cam.toScreen(wx + Math.sin(time + i) * 6, wy);
    ctx.beginPath();
    ctx.arc(s.x, s.y, 12 * cam.zoom, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
}

// Ground life, one prop per lucky tile: flowers and tufts on green ground,
// cacti in the desert, boulders on rock, shells on sand, sparkles on snow.
// This is the density layer — it fills foreground and background alike so
// no screenshot is ever a flat empty field.
function paintTileLife(ctx, cam, view, seed) {
  const x0 = Math.max(0, Math.floor(view.x / TILE) * TILE);
  const y0 = Math.max(0, Math.floor(view.y / TILE) * TILE);
  for (let ty = y0; ty < view.y + view.h + TILE; ty += TILE) {
    for (let tx = x0; tx < view.x + view.w + TILE; tx += TILE) {
      const t = terrainAt(tx + 32, ty + 32, seed);
      if (t === 'water' || t === 'road') continue;
      const n = hash2(tx / TILE + 31, ty / TILE + 7, seed + 21);
      if (n < 0.42) continue;
      const px = tx + 10 + n * 44, py = ty + 14 + (1 - n) * 38;
      const s = cam.toScreen(px, py);
      const z = cam.zoom;
      if (t === 'grass' || t === 'meadow') {
        ctx.fillStyle = n > 0.8 ? '#ffd94d' : n > 0.62 ? '#ffffff' : '#ff9db0';
        for (let f = 0; f < 3; f++) {
          ctx.beginPath(); ctx.arc(s.x + (f - 1) * 7 * z, s.y + (f % 2) * 5 * z, 2.6 * z, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = '#3f7a33'; ctx.lineWidth = 1.6 * z;
        ctx.beginPath(); ctx.moveTo(s.x, s.y + 6 * z); ctx.lineTo(s.x - 3 * z, s.y - 3 * z); ctx.moveTo(s.x + 4 * z, s.y + 6 * z); ctx.lineTo(s.x + 7 * z, s.y - 4 * z); ctx.stroke();
      } else if (t === 'desert') {
        ctx.fillStyle = '#3e7d3a';
        ctx.fillRect(s.x - 3 * z, s.y - 24 * z, 7 * z, 24 * z);
        ctx.fillRect(s.x - 10 * z, s.y - 18 * z, 7 * z, 4 * z);
        ctx.fillRect(s.x - 10 * z, s.y - 18 * z, 4 * z, 9 * z);
        ctx.fillRect(s.x + 4 * z, s.y - 14 * z, 8 * z, 4 * z);
        ctx.fillRect(s.x + 8 * z, s.y - 20 * z, 4 * z, 10 * z);
        ctx.fillStyle = '#e8e2d2';
        ctx.beginPath(); ctx.ellipse(s.x + (6 + n * 18) * z, s.y + (n - 0.5) * 9 * z, 8 * z, 3.4 * z, 0.4, 0, Math.PI * 2); ctx.fill();
      } else if (t === 'rock') {
        ctx.fillStyle = '#6f675c';
        ctx.beginPath(); ctx.arc(s.x, s.y, 10 * z, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#7d766b';
        ctx.beginPath(); ctx.arc(s.x + 11 * z, s.y, 6 * z, Math.PI, 0); ctx.fill();
      } else if (t === 'sand') {
        ctx.fillStyle = '#fff4d6';
        ctx.beginPath(); ctx.arc(s.x, s.y, 3.4 * z, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e8a0a0';
        ctx.beginPath(); ctx.arc(s.x + 9 * z, s.y + 3 * z, 2.6 * z, 0, Math.PI * 2); ctx.fill();
      } else if (t === 'snow') {
        ctx.strokeStyle = 'rgba(140,180,220,0.8)'; ctx.lineWidth = 1.4 * z;
        ctx.beginPath();
        ctx.moveTo(s.x - 5 * z, s.y); ctx.lineTo(s.x + 5 * z, s.y);
        ctx.moveTo(s.x, s.y - 5 * z); ctx.lineTo(s.x, s.y + 5 * z);
        ctx.stroke();
      } else if (t === 'forest') {
        ctx.fillStyle = '#2c5e2e';
        ctx.beginPath(); ctx.arc(s.x, s.y, 9 * z, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#d84b35';
        ctx.beginPath(); ctx.arc(s.x - 3 * z, s.y - 2 * z, 1.8 * z, 0, Math.PI * 2); ctx.arc(s.x + 4 * z, s.y + 2 * z, 1.8 * z, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

// Slow cloud shadows drift over the ground: a soft depth layer between
// the sky and the island, so even a plain field has foreground movement.
function paintCloudShadows(ctx, cam, view, seed, time) {
  ctx.fillStyle = 'rgba(20,40,30,0.07)';
  for (let i = 0; i < 4; i++) {
    const cx = view.x + ((hash2(i, 5, seed) * 3000 + time * 22 * (i + 1)) % (view.w + 700)) - 350;
    const cy = view.y + hash2(9, i, seed) * view.h;
    const s = cam.toScreen(cx, cy);
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 190 * cam.zoom, 62 * cam.zoom, 0, 0, Math.PI * 2);
    ctx.ellipse(s.x + 120 * cam.zoom, s.y + 18 * cam.zoom, 130 * cam.zoom, 44 * cam.zoom, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
