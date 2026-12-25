// terrain-paint.js — paints the ground: one tile at a time, all procedural.
// Design intent: no image files at all. Every tile colour comes from the
// terrain rule in world-island.js plus a seeded speckle, so the ground the
// player walks is exactly the ground the full map draws in miniature.

import { TILE, WORLD_W, WORLD_H, terrainAt, biomeAt, hash2, islandDistance, smoothNoise, LAKE, VOLCANO } from './world-island.js';
import { drawRoads, drawRoadDressing } from './roads-and-routes.js';
import { BEACONS, VILLAGES } from './landmarks.js';

export const TERRAIN_COLORS = {
  // Vintage nautical-chart palette (art direction picked by the owner
  // from generated samples): Prussian-teal sea, parchment shores, sage
  // meadows, ink-green woods. Every other colour in the game keys off
  // this table or the chart constants beside it.
  water: '#17475e', sand: '#ecd9ae', grass: '#7f9c5f', meadow: '#96ad72',
  forest: '#5f7f4c', desert: '#dfc084', snow: '#f4efe2', rock: '#6f6a5e', road: '#bc7440',
};

let grainPattern = null;
// A fine grain over the painted ground: a pre-rendered tile of tiny
// black and white specks, pattern-filled once per frame at very low
// alpha. Flat colour is what reads as "crude" up close; this gives
// every biome the same paper-like tooth without per-cell cost.
export function paintGrain(ctx, view) {
  if (!grainPattern) {
    const g = document.createElement('canvas');
    g.width = 256; g.height = 256;
    const gc = g.getContext('2d');
    let s = 1234567;
    const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    for (let i = 0; i < 6800; i++) {
      gc.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)';
      gc.fillRect(Math.floor(rnd() * 256), Math.floor(rnd() * 256), 2, 2);
    }
    grainPattern = ctx.createPattern(g, 'repeat');
  }
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = grainPattern;
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.restore();
}

let warmCanvas = null;
// One warm wash from the top-left, the reference painting's sunlight:
// a screen-space gradient so every biome shares the same light. It is
// pre-rendered once into a small offscreen canvas and stretched over
// the view each frame — a full-screen gradient fill every frame cost
// a third of the frame rate in the software-rendered probe, and a
// gradient stretched from small is indistinguishable.
export function paintWarmLight(ctx, view) {
  if (!warmCanvas) {
    warmCanvas = document.createElement('canvas');
    warmCanvas.width = 256; warmCanvas.height = 160;
    const wc = warmCanvas.getContext('2d');
    const g = wc.createLinearGradient(0, 0, 256 * 0.75, 160 * 0.9);
    g.addColorStop(0, 'rgba(255,216,140,0.07)');
    g.addColorStop(0.55, 'rgba(255,216,140,0.0)');
    g.addColorStop(1, 'rgba(30,40,90,0.045)');
    wc.fillStyle = g;
    wc.fillRect(0, 0, 256, 160);
  }
  ctx.drawImage(warmCanvas, 0, 0, view.w, view.h);
}

export function paintTerrain(ctx, cam, seed, time, stepOverride) {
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
  // frame rate collapse in play, so half-tile is the floor — per frame.
  // The pre-render pass passes a much finer step, because it pays the
  // cost once at load instead of every frame.)
  const STEP = stepOverride || TILE / 2;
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
        ctx.fillStyle = d < 1.025 ? '#4a8595' : d < 1.09 ? '#2f6a80' : d < 1.3 ? '#235a72' : TERRAIN_COLORS.water;
        ctx.fillRect(s.x, s.y, size, size);
        // Slow current shading over the sea: the same smooth noise as
        // the land shade, so open water drifts light and dark in pools
        // instead of staying one flat blue.
        const cur = smoothNoise(cx, cy, seed + 21, 620);
        ctx.fillStyle = cur > 0.5 ? 'rgba(200,235,255,' + ((cur - 0.5) * 0.09) + ')' : 'rgba(0,20,60,' + ((0.5 - cur) * 0.22) + ')';
        ctx.fillRect(s.x, s.y, size, size);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        const fw = Math.max(1.2, 4 * cam.zoom);
        if (terrainAt(cx - STEP, cy, seed) !== 'water') ctx.fillRect(s.x, s.y, fw, size);
        if (terrainAt(cx + STEP, cy, seed) !== 'water') ctx.fillRect(s.x + size - fw, s.y, fw, size);
        if (terrainAt(cx, cy - STEP, seed) !== 'water') ctx.fillRect(s.x, s.y, size, fw);
        if (terrainAt(cx, cy + STEP, seed) !== 'water') ctx.fillRect(s.x, s.y + size - fw, size, fw);
        // (Depth rings used to be drawn as cell-edge segments here;
        // they are now smooth marching-squares curves — see
        // paintSmoothContours below.)
        continue;
      }
      // Road tiles paint their underlying biome, not the road colour: the
      // smooth road line is drawn on top, and square road tiles under it
      // stuck out in stair-step teeth along every curve.
      ctx.fillStyle = TERRAIN_COLORS[t === 'road' ? biomeAt(cx, cy, seed) : t];
      ctx.fillRect(s.x, s.y, size, size);
      // Wet sand: a sand cell touching water darkens, so the shoreline
      // steps water → wet sand → dry sand instead of two colours
      // colliding at the foam line.
      if (t === 'sand'
        && (terrainAt(cx - STEP, cy, seed) === 'water' || terrainAt(cx + STEP, cy, seed) === 'water'
          || terrainAt(cx, cy - STEP, seed) === 'water' || terrainAt(cx, cy + STEP, seed) === 'water')) {
        ctx.fillStyle = 'rgba(146,116,66,0.38)';
        ctx.fillRect(s.x, s.y, size, size);
      }
      // Shade from the same smooth noise as the biomes: light drifts
      // across the ground in soft pools instead of flipping per tile.
      const shade = smoothNoise(cx, cy, seed + 9, 340);
      ctx.fillStyle = shade > 0.5 ? 'rgba(255,255,220,' + ((shade - 0.5) * 0.07) + ')' : 'rgba(0,40,0,' + ((0.5 - shade) * 0.17) + ')';
      ctx.fillRect(s.x, s.y, size, size);
      // (Land contour lines used to be drawn as cell-edge segments
      // here — axis-aligned, they read as hairline seams. They are
      // now smooth marching-squares curves: paintSmoothContours.)
      // (An earlier edge-blend wash was tried and removed: per-cell
      // translucent squares showed as a halo along grove borders. The
      // smooth-noise biome edge at half-tile steps stands on its own.)
      if ((tx / STEP + ty / STEP) % 2 === 0) paintSpeckle(ctx, cam, tx, ty, t, seed);
    }
  }
  paintSoftPatches(ctx, cam, view, seed);
  paintSmoothContours(ctx, cam, seed);
  drawRoads(ctx, cam);
  // Ground life BEFORE the trees: flower tufts used to land on top of
  // canopies wherever a tree shared their tile.
  paintTileLife(ctx, cam, view, seed);
  paintTrees(ctx, cam, view, seed);
  drawRoadDressing(ctx, cam);
  paintCloudShadows(ctx, cam, view, seed, time);
  paintWaves(ctx, cam, view, seed, time);
}

// Smooth boundary curves over the cell base, extracted with marching
// squares from the same fields the terrain rule uses. The cell base
// alone — even at 15-unit steps — still shows axis-aligned steps on
// every coastline and grove edge; a filled band centred on the true
// field boundary rounds the staircase into a curve, and a hairline on
// the boundary itself gives the engraved chart edge. This runs inside
// paintTerrain, whose only caller now is the pre-render bake, so the
// per-field grid cost is paid once at load.
function traceField(ctx, cam, values, nx, ny, x0, y0, step, color, widthWorld) {
  const at = (i, j) => values[j * nx + i];
  const lerp = (a, b) => (a === b ? 0.5 : (0 - a) / (b - a));
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, widthWorld * cam.zoom);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let j = 0; j + 1 < ny; j++) {
    for (let i = 0; i + 1 < nx; i++) {
      const tl = at(i, j), tr = at(i + 1, j), br = at(i + 1, j + 1), bl = at(i, j + 1);
      let code = 0;
      if (tl > 0) code |= 1;
      if (tr > 0) code |= 2;
      if (br > 0) code |= 4;
      if (bl > 0) code |= 8;
      if (code === 0 || code === 15) continue;
      const gx = x0 + i * step, gy = y0 + j * step;
      const T = [gx + step * lerp(tl, tr), gy];
      const R = [gx + step, gy + step * lerp(tr, br)];
      const B = [gx + step * lerp(bl, br), gy + step];
      const L = [gx, gy + step * lerp(tl, bl)];
      const seg = (a, b) => {
        const pa = cam.toScreen(a[0], a[1]), pb = cam.toScreen(b[0], b[1]);
        ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y);
      };
      switch (code) {
        case 1: case 14: seg(T, L); break;
        case 2: case 13: seg(T, R); break;
        case 3: case 12: seg(L, R); break;
        case 4: case 11: seg(B, R); break;
        case 5: seg(T, L); seg(B, R); break;
        case 6: case 9: seg(T, B); break;
        case 7: case 8: seg(L, B); break;
        case 10: seg(T, R); seg(L, B); break;
      }
    }
  }
  ctx.stroke();
}

function fieldGrid(field, step) {
  const x0 = -72, y0 = -72;
  const nx = Math.ceil((WORLD_W + 144) / step) + 1;
  const ny = Math.ceil((WORLD_H + 144) / step) + 1;
  const values = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) values[j * nx + i] = field(x0 + i * step, y0 + j * step);
  }
  return { values, nx, ny, x0, y0, step };
}

function paintSmoothContours(ctx, cam, seed) {
  const s = seed || 7;
  const STEP = 36;
  const trace = (grid, color, w) => traceField(ctx, cam, grid.values, grid.nx, grid.ny, grid.x0, grid.y0, grid.step, color, w);
  // Island-distance family: depth rings, the sand band and the coast.
  const dist = fieldGrid((x, y) => islandDistance(x, y), STEP);
  const shifted = (grid, f) => ({ ...grid, values: grid.values.map(f) });
  // Smooth the depth-band fills themselves: a band of the deeper
  // colour centred on each threshold hides the cell steps between
  // the water shades, then the pale ring line goes on top.
  trace(shifted(dist, (v) => v - 1.025), '#2f6a80', 22);
  trace(shifted(dist, (v) => v - 1.09), '#235a72', 22);
  trace(shifted(dist, (v) => v - 1.3), TERRAIN_COLORS.water, 22);
  for (const t of [1.3, 1.09, 1.025]) trace(shifted(dist, (v) => v - t), 'rgba(215,238,232,0.5)', 2.4);
  // The biome fields run everywhere — under the sea and across the
  // desert too — but the terrain rule masks them: water, sand, snow,
  // desert and rock all outrank the forest/meadow noise. The traced
  // bands must be masked the same way, or ribbons of meadow colour
  // loop across the dunes and out into the ocean. maskHere is
  // positive only where the noise biomes are actually in charge.
  const duneEdge = (y) => 5550 + (smoothNoise(0, y, s + 3, 700) - 0.5) * 700;
  const duneNorth = (x) => 1350 + (smoothNoise(x, 0, s + 8, 700) - 0.5) * 420;
  const duneSouth = (x) => 3100 + (smoothNoise(x, 999, s + 11, 700) - 0.5) * 500;
  const desertF = (x, y) => Math.min(x - duneEdge(y), y - duneNorth(x), duneSouth(x) - y);
  const snowF = (x, y) => 1 - Math.hypot((x - 3850) / 780, (y - 820) / 540);
  const rockEdge = (y) => 5450 + (smoothNoise(0, y, s + 17, 800) - 0.5) * 500;
  const rockF = (x, y) => Math.max(Math.min(x - rockEdge(y), y - 3600), 330 - Math.hypot(x - VOLCANO.x, y - VOLCANO.y));
  const lakeOut = (x, y) => Math.hypot(x - LAKE.x, y - LAKE.y) - LAKE.r;
  const maskGrid = fieldGrid((x, y) => Math.min((0.93 - islandDistance(x, y)) * 2, -desertF(x, y) / 300, -snowF(x, y), -rockF(x, y) / 300, lakeOut(x, y) / 300), STEP);
  const biomeN = (x, y) => 0.7 * smoothNoise(x, y, s, 560) + 0.3 * smoothNoise(x, y, s + 13, 210);
  const nGrid = fieldGrid(biomeN, STEP);
  const masked = (grid, f) => ({ ...grid, values: grid.values.map((v, i) => Math.min(f(v), maskGrid.values[i])) });
  trace(masked(nGrid, (v) => v - 0.565), TERRAIN_COLORS.forest, 17);
  trace(masked(nGrid, (v) => 0.21 - v), TERRAIN_COLORS.meadow, 17);
  trace(fieldGrid((x, y) => Math.min(desertF(x, y), (0.93 - islandDistance(x, y)) * 300, lakeOut(x, y)), STEP), TERRAIN_COLORS.desert, 18);
  trace(fieldGrid((x, y) => Math.min(snowF(x, y), (0.93 - islandDistance(x, y)) * 2), STEP), TERRAIN_COLORS.snow, 16);
  trace(fieldGrid((x, y) => Math.min(rockF(x, y), (0.93 - islandDistance(x, y)) * 300), STEP), TERRAIN_COLORS.rock, 16);
  // Sand bands last among the fills: the inner edge (d = 0.93), the
  // coastline itself, and the lake shore.
  trace(shifted(dist, (v) => 0.93 - v), TERRAIN_COLORS.sand, 15);
  trace(shifted(dist, (v) => 1 - v), TERRAIN_COLORS.sand, 27);
  trace(fieldGrid((x, y) => Math.hypot(x - LAKE.x, y - LAKE.y) - LAKE.r, STEP), TERRAIN_COLORS.sand, 18);
  // Foam hairlines on both shorelines, then the chart's ink edge.
  trace(shifted(dist, (v) => 1 - v), 'rgba(255,255,255,0.5)', 3);
  trace(shifted(dist, (v) => 1 - v), 'rgba(58,66,44,0.30)', 1.6);
  // Topographic levels from the shade field.
  const shade = fieldGrid((x, y) => smoothNoise(x, y, s + 9, 340), STEP);
  for (let k = 1; k < 7; k++) trace(shifted(shade, (v) => v - k / 7), 'rgba(58,66,44,0.15)', 2);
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
      g.addColorStop(0, warm ? 'rgba(255,246,190,0.05)' : 'rgba(18,60,20,0.13)');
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
      ctx.fillStyle = 'rgba(20,30,16,0.34)';
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 17 * z * sc, 5 * z, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5a4632';
      ctx.fillRect(s.x - 2.4 * z, s.y - 14 * z * sc, 4.8 * z, 14 * z * sc);
      if (n > 0.86) {
        // A round leafy tree mixed into the pines: canopy of five lobes,
        // a lit crown, and fruit — drawn bigger than the old sprite so a
        // tree reads as a tree at screenshot zoom, not a green dot.
        ctx.fillStyle = '#26552b';
        ctx.beginPath();
        ctx.arc(s.x - 17 * z * sc, s.y - 18 * z * sc, 11 * z * sc, 0, Math.PI * 2);
        ctx.arc(s.x + 17 * z * sc, s.y - 18 * z * sc, 11 * z * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2f6b35';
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
        // Layered pine: four stacked skirts, dark at the base and lit
        // toward the tip, with a pale sun edge on the left of each tier.
        // A rare pine has turned amber — a warm accent that breaks the
        // all-green canopy. Muted earth tones, not traffic-cone orange:
        // the first saturated palette shouted over the landmarks.
        const amber = n > 0.80 && n <= 0.86;
        const tiers = amber
          ? [[26, 10, '#6e451c'], [21, 24, '#7c4f20'], [16, 38, '#96652a'], [11, 52, '#b0823a']]
          : [[26, 10, '#1c3324'], [21, 24, '#274430'], [16, 38, '#35543f'], [11, 52, '#47705c']];
        // A smaller partner pine behind-left on some tiles: groves read
        // as clusters, not a grid of single trees.
        if (n > 0.45 && n < 0.72) {
          const px = s.x - 20 * z * sc, py = s.y + 2 * z;
          ctx.fillStyle = 'rgba(20,30,16,0.20)';
          ctx.beginPath(); ctx.ellipse(px, py, 13 * z * sc, 4 * z, 0, 0, Math.PI * 2); ctx.fill();
          for (const [halfW, base, col] of tiers) {
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.moveTo(px, py - (base + 17) * z * sc * 0.72);
            ctx.lineTo(px - halfW * z * sc * 0.72, py - base * z * sc * 0.72 + 9 * z * sc);
            ctx.lineTo(px + halfW * z * sc * 0.72, py - base * z * sc * 0.72 + 9 * z * sc);
            ctx.closePath(); ctx.fill();
          }
        }
        for (const [halfW, base, col] of tiers) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y - (base + 21) * z * sc);
          ctx.lineTo(s.x - halfW * z * sc, s.y - base * z * sc + 12 * z * sc);
          ctx.lineTo(s.x + halfW * z * sc, s.y - base * z * sc + 12 * z * sc);
          ctx.closePath(); ctx.fill();
          // A thin ink outline on every tier — the engraved edge that
          // makes the whole world read as a printed chart.
          ctx.strokeStyle = 'rgba(24,36,28,0.5)';
          ctx.lineWidth = Math.max(1, 1.1 * z);
          ctx.stroke();
          ctx.fillStyle = amber ? 'rgba(255,230,170,0.22)' : 'rgba(190,255,180,0.20)';
          ctx.beginPath();
          ctx.moveTo(s.x, s.y - (base + 21) * z * sc);
          ctx.lineTo(s.x - halfW * 0.55 * z * sc, s.y - base * z * sc + 12 * z * sc);
          ctx.lineTo(s.x - halfW * 0.1 * z * sc, s.y - base * z * sc + 12 * z * sc);
          ctx.closePath(); ctx.fill();
          // Dark right facet: the sample's trees are lit from the left
          // and fall off into shade on the right — one flat triangle
          // per tier is what made ours read as paper cut-outs.
          ctx.fillStyle = 'rgba(8,20,12,0.20)';
          ctx.beginPath();
          ctx.moveTo(s.x, s.y - (base + 21) * z * sc);
          ctx.lineTo(s.x + halfW * 0.12 * z * sc, s.y - base * z * sc + 12 * z * sc);
          ctx.lineTo(s.x + halfW * z * sc, s.y - base * z * sc + 12 * z * sc);
          ctx.closePath(); ctx.fill();
        }
        // Underbrush at the foot: two dark tufts so the tree sits IN
        // the grove instead of standing on bare ground.
        ctx.fillStyle = 'rgba(30,52,34,0.5)';
        ctx.beginPath();
        ctx.arc(s.x - 13 * z * sc, s.y - 1 * z, 4.5 * z * sc, 0, Math.PI * 2);
        ctx.arc(s.x + 12 * z * sc, s.y - 1 * z, 3.8 * z * sc, 0, Math.PI * 2);
        ctx.fill();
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
      // Boulders keep clear of beacon yards and villages: one spawned
      // under the Lake Beacon tower base and read as damage to it.
      const nearHome = BEACONS.some((b) => Math.hypot(px - b.x, py - b.y) < 110)
        || VILLAGES.some((v) => Math.hypot(px - v.x, py - v.y) < 130);
      if (t === 'grass' || t === 'meadow') {
        if (n > 0.90 && n <= 0.945 && !nearHome) {
          // A weathered boulder in the fields: grey dome, lit top-left,
          // a crack line. Fields stop being only green and dots.
          ctx.fillStyle = 'rgba(20,30,16,0.22)';
          ctx.beginPath(); ctx.ellipse(s.x, s.y + 3 * z, 13 * z, 4 * z, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#8d8d84';
          ctx.beginPath(); ctx.ellipse(s.x, s.y, 12 * z, 9 * z, 0, Math.PI, 0); ctx.fill();
          ctx.fillRect(s.x - 12 * z, s.y - 1 * z, 24 * z, 3 * z);
          ctx.fillStyle = '#a9a9a0';
          ctx.beginPath(); ctx.ellipse(s.x - 3 * z, s.y - 4 * z, 6.5 * z, 4 * z, -0.3, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(60,60,55,0.55)';
          ctx.lineWidth = 1.4 * z;
          ctx.beginPath(); ctx.moveTo(s.x + 2 * z, s.y - 8 * z); ctx.lineTo(s.x - 1 * z, s.y - 2 * z); ctx.lineTo(s.x + 3 * z, s.y + 1 * z); ctx.stroke();
        } else if (n > 0.945) {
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
          // Extra grass blades around the flowers: the reference ground
          // is textured grass all over, not dots on flat colour. Thin
          // fillRects, not strokes — a stroke version of this cost a
          // third of the frame rate in the headless probe.
          ctx.fillStyle = 'rgba(46,94,32,0.5)';
          ctx.fillRect(s.x - 10 * z, s.y - 2 * z, 1.7 * z, (6 + n * 5) * z);
          ctx.fillRect(s.x + 12 * z, s.y - 1 * z, 1.7 * z, (5 + n * 6) * z);
          if (n > 0.4) ctx.fillRect(s.x + 1 * z, s.y + 1 * z, 1.7 * z, (5 + n * 4) * z);
          ctx.fillStyle = 'rgba(168,214,120,0.55)';
          ctx.fillRect(s.x - 6 * z, s.y, 1.7 * z, (5 + n * 5) * z);
          if (n < 0.75) ctx.fillRect(s.x + 9 * z, s.y - 2 * z, 1.7 * z, (6 + n * 4) * z);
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
