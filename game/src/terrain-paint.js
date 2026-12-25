// terrain-paint.js — paints the ground: one tile at a time, all procedural.
// Design intent: no image files at all. Every tile colour comes from the
// terrain rule in world-island.js plus a seeded speckle, so the ground the
// player walks is exactly the ground the full map draws in miniature.

import { TILE, WORLD_W, WORLD_H, terrainAt, biomeAt, hash2, islandDistance, smoothNoise } from './world-island.js';
import { drawRoads, drawRoadDressing } from './roads-and-routes.js';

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
  // The base is painted at half-tile steps: biome edges then step in
  // 32-unit increments instead of 64, and with the smooth-noise biomes
  // the coastline and grove edges come out as curves, not staircases.
  // (Quarter-tile steps were tried: the per-cell terrain rule made the
  // frame rate collapse in play, so half-tile is the floor.)
  const STEP = TILE / 2;
  for (let ty = y0; ty < y1; ty += STEP) {
    for (let tx = x0; tx < x1; tx += STEP) {
      const cx = tx + STEP / 2, cy = ty + STEP / 2;
      const t = terrainAt(cx, cy, seed);
      const s = cam.toScreen(tx, ty);
      const size = STEP * cam.zoom + 1;
      if (t === 'water') {
        // Depth-tinted sea: pale shallows hugging the shore and the lake,
        // deepening outward, with a foam lip where water meets land. The
        // coast stops being a flat blue cut-out and gains a shoreline.
        const d = islandDistance(cx, cy);
        ctx.fillStyle = d < 1.05 ? '#3f88ba' : d < 1.14 ? '#3578ad' : TERRAIN_COLORS.water;
        ctx.fillRect(s.x, s.y, size, size);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        const fw = Math.max(1.2, 4 * cam.zoom);
        if (terrainAt(cx - STEP, cy, seed) !== 'water') ctx.fillRect(s.x, s.y, fw, size);
        if (terrainAt(cx + STEP, cy, seed) !== 'water') ctx.fillRect(s.x + size - fw, s.y, fw, size);
        if (terrainAt(cx, cy - STEP, seed) !== 'water') ctx.fillRect(s.x, s.y, size, fw);
        if (terrainAt(cx, cy + STEP, seed) !== 'water') ctx.fillRect(s.x, s.y + size - fw, size, fw);
        continue;
      }
      // Road tiles paint their underlying biome, not the road colour: the
      // smooth road line is drawn on top, and square road tiles under it
      // stuck out in stair-step teeth along every curve.
      ctx.fillStyle = TERRAIN_COLORS[t === 'road' ? biomeAt(cx, cy, seed) : t];
      ctx.fillRect(s.x, s.y, size, size);
      // Shade from the same smooth noise as the biomes: light drifts
      // across the ground in soft pools instead of flipping per tile.
      const shade = smoothNoise(cx, cy, seed + 9, 340);
      ctx.fillStyle = shade > 0.5 ? 'rgba(255,255,220,' + ((shade - 0.5) * 0.14) + ')' : 'rgba(0,40,0,' + ((0.5 - shade) * 0.14) + ')';
      ctx.fillRect(s.x, s.y, size, size);
      // (An earlier edge-blend wash was tried and removed: per-cell
      // translucent squares showed as a halo along grove borders. The
      // smooth-noise biome edge at half-tile steps stands on its own.)
      if ((tx / STEP + ty / STEP) % 2 === 0) paintSpeckle(ctx, cam, tx, ty, t, seed);
    }
  }
  paintSoftPatches(ctx, cam, view, seed);
  drawRoads(ctx, cam);
  paintTrees(ctx, cam, view, seed);
  paintTileLife(ctx, cam, view, seed);
  drawRoadDressing(ctx, cam);
  paintCloudShadows(ctx, cam, view, seed, time);
  paintWaves(ctx, cam, view, seed, time);
}

// Large soft light and colour pools laid over the base: a painterly
// wash that breaks up any remaining flatness. One patch per coarse
// cell, drawn as a radial gradient so it has no edge at all.
function paintSoftPatches(ctx, cam, view, seed) {
  const CELL = 460;
  const x0 = Math.floor(view.x / CELL) - 1, y0 = Math.floor(view.y / CELL) - 1;
  const x1 = Math.floor((view.x + view.w) / CELL) + 1, y1 = Math.floor((view.y + view.h) / CELL) + 1;
  for (let gy = y0; gy <= y1; gy++) {
    for (let gx = x0; gx <= x1; gx++) {
      const n = hash2(gx, gy, seed + 31);
      if (n < 0.25) continue;
      const wx = gx * CELL + n * 260, wy = gy * CELL + hash2(gy, gx, seed + 37) * 260;
      const t = terrainAt(wx, wy, seed);
      if (t === 'water') continue;
      const s = cam.toScreen(wx, wy);
      const r = (130 + n * 130) * cam.zoom;
      const warm = n > 0.62;
      const g = ctx.createRadialGradient(s.x, s.y, r * 0.1, s.x, s.y, r);
      g.addColorStop(0, warm ? 'rgba(255,246,190,0.10)' : 'rgba(18,60,20,0.10)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function paintSpeckle(ctx, cam, tx, ty, t, seed) {
  ctx.fillStyle = t === 'snow' ? '#ffffff' : t === 'desert' ? '#c9a355' : t === 'rock' ? '#6f675c' : 'rgba(30,70,25,0.25)';
  const n = hash2(tx / TILE, ty / TILE, seed);
  if (n >= 0.32) {
    const s = cam.toScreen(tx + n * 40, ty + (1 - n) * 40);
    ctx.fillRect(s.x, s.y, 7 * cam.zoom, 4 * cam.zoom);
  }
  // A second, smaller fleck from a different hash lane: ground texture
  // at two scales, so no tile reads as one flat colour.
  const m = hash2(tx / TILE + 17, ty / TILE + 29, seed + 4);
  if (m >= 0.38) {
    const s = cam.toScreen(tx + m * 48, ty + (1 - m) * 48);
    ctx.fillRect(s.x, s.y, 4.5 * cam.zoom, 2.8 * cam.zoom);
  }
}

function paintTrees(ctx, cam, view, seed) {
  const x0 = Math.max(0, Math.floor(view.x / TILE) * TILE);
  const y0 = Math.max(0, Math.floor(view.y / TILE) * TILE);
  for (let ty = y0; ty < view.y + view.h + TILE; ty += TILE) {
    for (let tx = x0; tx < view.x + view.w + TILE; tx += TILE) {
      if (terrainAt(tx + 32, ty + 32, seed) !== 'forest') continue;
      const n = hash2(tx / TILE, ty / TILE, seed + 3);
      if (n < 0.16) continue;
      // Position from two hash lanes, and the tree only stands if its
      // own ground is forest too: a single-lane offset lined the pines
      // up in visible grid rows and let edge trees lean onto roads.
      const jx = tx + 8 + n * 40, jy = ty + 30 + hash2(ty / TILE, tx / TILE, seed + 8) * 26;
      if (terrainAt(jx, jy, seed) !== 'forest') continue;
      const s = cam.toScreen(jx, jy);
      const z = cam.zoom;
      const sc = 0.85 + n * 0.55; // no two pines the same height
      ctx.fillStyle = 'rgba(20,30,16,0.25)';
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 17 * z * sc, 5 * z, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5a4632';
      ctx.fillRect(s.x - 2.4 * z, s.y - 14 * z * sc, 4.8 * z, 14 * z * sc);
      if (n > 0.86) {
        // A round leafy tree mixed into the pines: canopy of three lobes,
        // a lit crown, and fruit — drawn bigger than the old sprite so a
        // tree reads as a tree at screenshot zoom, not a green dot.
        ctx.fillStyle = '#35763c';
        ctx.beginPath();
        ctx.arc(s.x, s.y - 38 * z * sc, 19 * z * sc, 0, Math.PI * 2);
        ctx.arc(s.x - 14 * z * sc, s.y - 25 * z * sc, 13 * z * sc, 0, Math.PI * 2);
        ctx.arc(s.x + 14 * z * sc, s.y - 25 * z * sc, 13 * z * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4c9950';
        ctx.beginPath(); ctx.arc(s.x - 6 * z * sc, s.y - 45 * z * sc, 10 * z * sc, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#67b96a';
        ctx.beginPath(); ctx.arc(s.x - 9 * z * sc, s.y - 48 * z * sc, 5 * z * sc, 0, Math.PI * 2); ctx.fill();
      } else {
        // Layered pine: three stacked skirts, dark at the base and lit
        // toward the tip, with a pale sun edge on the left of each tier.
        const tiers = [[21, 12, '#27592c'], [16, 27, '#2e6b34'], [11, 42, '#3f8a44']];
        for (const [halfW, base, col] of tiers) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y - (base + 21) * z * sc);
          ctx.lineTo(s.x - halfW * z * sc, s.y - base * z * sc + 12 * z * sc);
          ctx.lineTo(s.x + halfW * z * sc, s.y - base * z * sc + 12 * z * sc);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(190,255,180,0.20)';
          ctx.beginPath();
          ctx.moveTo(s.x, s.y - (base + 21) * z * sc);
          ctx.lineTo(s.x - halfW * 0.55 * z * sc, s.y - base * z * sc + 12 * z * sc);
          ctx.lineTo(s.x - halfW * 0.1 * z * sc, s.y - base * z * sc + 12 * z * sc);
          ctx.closePath(); ctx.fill();
        }
      }
    }
  }
}

function paintWaves(ctx, cam, view, seed, time) {
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = Math.max(1, 2 * cam.zoom);
  for (let i = 0; i < 38; i++) {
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
      if (n < 0.28) continue;
      const px = tx + 10 + n * 44, py = ty + 14 + (1 - n) * 38;
      const s = cam.toScreen(px, py);
      const z = cam.zoom;
      if (t === 'grass' || t === 'meadow') {
        if (n > 0.945) {
          // A lone leafy tree out in the fields — a landmark in miniature.
          ctx.fillStyle = 'rgba(20,30,16,0.25)';
          ctx.beginPath(); ctx.ellipse(s.x, s.y + 8 * z, 14 * z, 4.5 * z, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#5a4632';
          ctx.fillRect(s.x - 2.4 * z, s.y - 8 * z, 4.8 * z, 16 * z);
          ctx.fillStyle = '#35763c';
          ctx.beginPath();
          ctx.arc(s.x, s.y - 24 * z, 16 * z, 0, Math.PI * 2);
          ctx.arc(s.x - 12 * z, s.y - 14 * z, 11 * z, 0, Math.PI * 2);
          ctx.arc(s.x + 12 * z, s.y - 14 * z, 11 * z, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#4c9950';
          ctx.beginPath(); ctx.arc(s.x - 6 * z, s.y - 30 * z, 9 * z, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#d84b35';
          ctx.beginPath();
          ctx.arc(s.x - 8 * z, s.y - 18 * z, 2 * z, 0, Math.PI * 2);
          ctx.arc(s.x + 6 * z, s.y - 26 * z, 2 * z, 0, Math.PI * 2);
          ctx.arc(s.x + 11 * z, s.y - 12 * z, 2 * z, 0, Math.PI * 2);
          ctx.fill();
        } else if (n > 0.87) {
          // A berry bush: dark lobes with red fruit.
          ctx.fillStyle = '#2c5e2e';
          ctx.beginPath();
          ctx.arc(s.x, s.y, 10 * z, 0, Math.PI * 2);
          ctx.arc(s.x - 8 * z, s.y + 3 * z, 7 * z, 0, Math.PI * 2);
          ctx.arc(s.x + 8 * z, s.y + 3 * z, 7 * z, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#d84b35';
          ctx.beginPath();
          ctx.arc(s.x - 4 * z, s.y - 3 * z, 1.9 * z, 0, Math.PI * 2);
          ctx.arc(s.x + 5 * z, s.y + 1 * z, 1.9 * z, 0, Math.PI * 2);
          ctx.arc(s.x, s.y + 5 * z, 1.9 * z, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = n > 0.72 ? '#ffd94d' : n > 0.55 ? '#ffffff' : '#ff9db0';
          for (let f = 0; f < 4; f++) {
            ctx.beginPath(); ctx.arc(s.x + (f - 1.5) * 7 * z, s.y + (f % 2) * 5 * z, 2.6 * z, 0, Math.PI * 2); ctx.fill();
          }
          ctx.strokeStyle = '#3f7a33'; ctx.lineWidth = 1.6 * z;
          ctx.beginPath(); ctx.moveTo(s.x, s.y + 6 * z); ctx.lineTo(s.x - 3 * z, s.y - 3 * z); ctx.moveTo(s.x + 4 * z, s.y + 6 * z); ctx.lineTo(s.x + 7 * z, s.y - 4 * z); ctx.stroke();
        }
      } else if (t === 'desert' && n < 0.52) {
        // Dry scrub between the cacti: twiggy strokes, sun-bleached tips.
        ctx.strokeStyle = '#8a7a3a'; ctx.lineWidth = 1.8 * z;
        ctx.beginPath();
        for (let b = -2; b <= 2; b++) {
          ctx.moveTo(s.x, s.y + 4 * z);
          ctx.lineTo(s.x + b * 6 * z, s.y - (10 - Math.abs(b) * 2) * z);
        }
        ctx.stroke();
        ctx.fillStyle = '#c9b458';
        ctx.beginPath(); ctx.arc(s.x, s.y - 11 * z, 2.2 * z, 0, Math.PI * 2); ctx.fill();
      } else if (t === 'desert' && n < 0.68) {
        // A dune ridge: two wind-combed arcs, lit crest over shadow.
        ctx.strokeStyle = 'rgba(160,120,60,0.55)';
        ctx.lineWidth = 3 * z;
        ctx.beginPath(); ctx.arc(s.x, s.y + 6 * z, 20 * z, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,240,200,0.7)';
        ctx.lineWidth = 2.2 * z;
        ctx.beginPath(); ctx.arc(s.x, s.y + 3 * z, 20 * z, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
      } else if (t === 'desert') {
        ctx.fillStyle = '#3e7d3a';
        ctx.fillRect(s.x - 3 * z, s.y - 24 * z, 7 * z, 24 * z);
        ctx.fillRect(s.x - 10 * z, s.y - 18 * z, 7 * z, 4 * z);
        ctx.fillRect(s.x - 10 * z, s.y - 18 * z, 4 * z, 9 * z);
        ctx.fillRect(s.x + 4 * z, s.y - 14 * z, 8 * z, 4 * z);
        ctx.fillRect(s.x + 8 * z, s.y - 20 * z, 4 * z, 10 * z);
        // A sun-bleached animal skull beside the cactus: warm bone with
        // dark eye sockets, so it reads as a skull and not a white shadow.
        const skx = s.x + (6 + n * 18) * z, sky = s.y + (n - 0.5) * 9 * z;
        ctx.fillStyle = '#d8cdb2';
        ctx.beginPath(); ctx.ellipse(skx, sky, 8 * z, 3.6 * z, 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#5a4a38';
        ctx.beginPath(); ctx.arc(skx - 2.6 * z, sky - 0.6 * z, 1.5 * z, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(skx + 1.8 * z, sky + 0.8 * z, 1.5 * z, 0, Math.PI * 2); ctx.fill();
      } else if (t === 'rock') {
        ctx.fillStyle = '#6f675c';
        ctx.beginPath(); ctx.arc(s.x, s.y, 10 * z, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#7d766b';
        ctx.beginPath(); ctx.arc(s.x + 11 * z, s.y, 6 * z, Math.PI, 0); ctx.fill();
      } else if (t === 'sand') {
        if (n > 0.93) {
          // A coastal boulder with a foam-white cap of dried salt.
          ctx.fillStyle = 'rgba(20,30,16,0.22)';
          ctx.beginPath(); ctx.ellipse(s.x, s.y + 5 * z, 13 * z, 4 * z, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#8d8578';
          ctx.beginPath(); ctx.arc(s.x, s.y, 11 * z, Math.PI, 0); ctx.fill();
          ctx.fillStyle = '#a39a8a';
          ctx.beginPath(); ctx.arc(s.x - 3 * z, s.y - 4 * z, 6 * z, Math.PI, 0); ctx.fill();
        } else if (n > 0.82) {
          // Beach grass: a tuft of pale blades above the foam line.
          ctx.strokeStyle = '#7a9a4a'; ctx.lineWidth = 1.8 * z;
          ctx.beginPath();
          for (let b = -2; b <= 2; b++) {
            ctx.moveTo(s.x, s.y + 5 * z);
            ctx.lineTo(s.x + b * 5 * z, s.y - (12 - Math.abs(b) * 2.5) * z);
          }
          ctx.stroke();
        } else {
          ctx.fillStyle = '#fff4d6';
          ctx.beginPath(); ctx.arc(s.x, s.y, 3.4 * z, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#e8a0a0';
          ctx.beginPath(); ctx.arc(s.x + 9 * z, s.y + 3 * z, 2.6 * z, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#e07a4a';
          ctx.beginPath(); ctx.arc(s.x - 8 * z, s.y + 5 * z, 2.4 * z, 0, Math.PI * 2); ctx.fill();
        }
      } else if (t === 'snow') {
        if (n > 0.9) {
          // A snow-dusted sapling, white on its sun side.
          ctx.fillStyle = '#2e6b34';
          ctx.beginPath();
          ctx.moveTo(s.x, s.y - 26 * z); ctx.lineTo(s.x - 9 * z, s.y + 4 * z); ctx.lineTo(s.x + 9 * z, s.y + 4 * z);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(s.x, s.y - 26 * z); ctx.lineTo(s.x - 5 * z, s.y - 10 * z); ctx.lineTo(s.x + 4 * z, s.y - 10 * z);
          ctx.closePath(); ctx.fill();
        } else {
          ctx.strokeStyle = 'rgba(140,180,220,0.8)'; ctx.lineWidth = 1.4 * z;
          ctx.beginPath();
          ctx.moveTo(s.x - 5 * z, s.y); ctx.lineTo(s.x + 5 * z, s.y);
          ctx.moveTo(s.x, s.y - 5 * z); ctx.lineTo(s.x, s.y + 5 * z);
          ctx.stroke();
        }
      } else if (t === 'forest') {
        // A plain dark bush. The old red berry dots repeated on every
        // forest tile read as red noise sprinkled over the whole map.
        ctx.fillStyle = '#2c5e2e';
        ctx.beginPath(); ctx.arc(s.x, s.y, 9 * z, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3a7038';
        ctx.beginPath(); ctx.arc(s.x - 3 * z, s.y - 3 * z, 5 * z, 0, Math.PI * 2); ctx.fill();
        if (n > 0.93) {
          // Mushrooms at the bush foot: cream stems, red caps.
          ctx.fillStyle = '#f2e6cc';
          ctx.fillRect(s.x + 9 * z, s.y + 4 * z, 3 * z, 5 * z);
          ctx.fillRect(s.x + 15 * z, s.y + 6 * z, 2.4 * z, 4 * z);
          ctx.fillStyle = '#c94f38';
          ctx.beginPath(); ctx.arc(s.x + 10.5 * z, s.y + 4 * z, 4 * z, Math.PI, 0); ctx.fill();
          ctx.beginPath(); ctx.arc(s.x + 16.2 * z, s.y + 6 * z, 3.2 * z, Math.PI, 0); ctx.fill();
        }
      }
    }
  }
}

// Slow cloud shadows drift over the ground: a soft depth layer between
// the sky and the island, so even a plain field has foreground movement.
function paintCloudShadows(ctx, cam, view, seed, time) {
  // Feathered radial gradients, not flat ellipses: a hard-rimmed oval
  // reads as a decal puddle stuck on the ground.
  for (let i = 0; i < 6; i++) {
    const cx = view.x + ((hash2(i, 5, seed) * 3000 + time * 22 * (i + 1)) % (view.w + 700)) - 350;
    const cy = view.y + hash2(9, i, seed) * view.h;
    const s = cam.toScreen(cx, cy);
    const r = 210 * cam.zoom;
    const g = ctx.createRadialGradient(s.x, s.y, r * 0.15, s.x, s.y, r);
    g.addColorStop(0, 'rgba(20,40,30,0.075)');
    g.addColorStop(1, 'rgba(20,40,30,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, r, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
