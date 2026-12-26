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
  water: '#1d5567', sand: '#f1e5cc', grass: '#8ea478', meadow: '#a9ba8b',
  forest: '#6c8958', desert: '#e6cf9a', snow: '#f4efe2', rock: '#8a8378', road: '#c47f4b',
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
  ctx.textAlign = 'left';
  ctx.fillStyle = TERRAIN_COLORS.water;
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
        ctx.fillStyle = d < 1.025 ? '#6bb7af' : d < 1.09 ? '#46939a' : d < 1.3 ? '#2d7183' : TERRAIN_COLORS.water;
        ctx.fillRect(s.x, s.y, size, size);
        // Slow current shading over the sea: the same smooth noise as
        // the land shade, so open water drifts light and dark in pools
        // instead of staying one flat blue.
        const cur = smoothNoise(cx, cy, seed + 21, 620);
        ctx.fillStyle = cur > 0.5 ? 'rgba(200,235,255,' + ((cur - 0.5) * 0.16) + ')' : 'rgba(0,20,60,' + ((0.5 - cur) * 0.20) + ')';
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
      ctx.fillStyle = shade > 0.5 ? 'rgba(255,255,220,' + ((shade - 0.5) * 0.14) + ')' : 'rgba(0,40,0,' + ((0.5 - shade) * 0.14) + ')';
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
function traceField(ctx, cam, values, nx, ny, x0, y0, step, color, widthWorld, mask) {
  const at = (i, j) => values[j * nx + i];
  const lerp = (a, b) => (a === b ? 0.5 : (0 - a) / (b - a));
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, widthWorld * cam.zoom);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let j = 0; j + 1 < ny; j++) {
    for (let i = 0; i + 1 < nx; i++) {
      if (mask && mask[j * nx + i] <= 0) continue;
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
  ctx.restore();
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
  ctx.textAlign = 'left';
  ctx.fillStyle = TERRAIN_COLORS.water;
  const s = seed || 7;
  const STEP = 36;
  const trace = (grid, color, w, mask) => traceField(ctx, cam, grid.values, grid.nx, grid.ny, grid.x0, grid.y0, grid.step, color, w, mask);
  // Island-distance family: depth rings, the sand band and the coast.
  const dist = fieldGrid((x, y) => islandDistance(x, y), STEP);
  const shifted = (grid, f) => ({ ...grid, values: grid.values.map(f) });
  // Smooth the depth-band fills themselves: a band of the deeper
  // colour centred on each threshold hides the cell steps between
  // the water shades, then the pale ring line goes on top.
  trace(shifted(dist, (v) => v - 1.025), '#46939a', 22);
  trace(shifted(dist, (v) => v - 1.09), '#2d7183', 22);
  trace(shifted(dist, (v) => v - 1.3), TERRAIN_COLORS.water, 22);
  for (const t of [1.3, 1.09, 1.055, 1.025]) trace(shifted(dist, (v) => v - t), t === 1.055 ? 'rgba(215,244,236,0.38)' : 'rgba(215,238,232,0.5)', t === 1.055 ? 1.8 : 2.4);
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
  const forestEdge = masked(nGrid, (v) => v - 0.565);
  trace(forestEdge, TERRAIN_COLORS.forest, 17);
  // Build a real-tree presence grid matching paintTrees so the forest-edge
  // ambient shadow vanishes on treeless forest patches and stays soft on
  // open clearings instead of painting a heavy dark-olive ribbon everywhere.
  const treeWeight = new Float32Array(forestEdge.nx * forestEdge.ny);
  const treeR = 92;
  for (let ty = 0; ty < WORLD_H; ty += TILE) {
    for (let tx = 0; tx < WORLD_W; tx += TILE) {
      if (terrainAt(tx + 32, ty + 32, s) !== 'forest') continue;
      const tn = hash2(tx / TILE, ty / TILE, s + 3);
      if (tn < 0.16) continue;
      const jx = tx + 8 + tn * 40, jy = ty + 30 + hash2(ty / TILE, tx / TILE, s + 8) * 26;
      if (terrainAt(jx, jy, s) !== 'forest') continue;
      const gi0 = Math.max(0, Math.floor((jx - treeR - forestEdge.x0) / STEP));
      const gi1 = Math.min(forestEdge.nx - 1, Math.ceil((jx + treeR - forestEdge.x0) / STEP));
      const gj0 = Math.max(0, Math.floor((jy - treeR - forestEdge.y0) / STEP));
      const gj1 = Math.min(forestEdge.ny - 1, Math.ceil((jy + treeR - forestEdge.y0) / STEP));
      for (let gj = gj0; gj <= gj1; gj++) {
        const wy = forestEdge.y0 + gj * STEP;
        for (let gi = gi0; gi <= gi1; gi++) {
          const wx = forestEdge.x0 + gi * STEP;
          const d = Math.hypot(wx - jx, wy - jy);
          if (d < treeR) treeWeight[gj * forestEdge.nx + gi] += 1 - d / treeR;
        }
      }
    }
  }
  const treeMask = (thr) => {
    const m = new Float32Array(forestEdge.nx * forestEdge.ny);
    for (let j = 0; j + 1 < forestEdge.ny; j++) {
      for (let i = 0; i + 1 < forestEdge.nx; i++) {
        const k = j * forestEdge.nx + i;
        const avg = 0.25 * (treeWeight[k] + treeWeight[k + 1] + treeWeight[k + forestEdge.nx] + treeWeight[k + forestEdge.nx + 1]);
        m[k] = avg > thr ? 1 : -1;
      }
    }
    return m;
  };
  trace(forestEdge, 'rgba(24,48,28,0.035)', 14, treeMask(0.28));
  trace(forestEdge, 'rgba(24,48,28,0.035)', 18, treeMask(0.60));
  trace(forestEdge, 'rgba(24,48,28,0.032)', 22, treeMask(0.95));
  trace(masked(nGrid, (v) => 0.21 - v), TERRAIN_COLORS.meadow, 17);
  const desertGrid = fieldGrid((x, y) => Math.min(desertF(x, y), (0.93 - islandDistance(x, y)) * 300, lakeOut(x, y)), STEP);
  trace(desertGrid, TERRAIN_COLORS.desert, 18);
  // Sculpted diagonal desert dunes: tapered to fine points at both ends,
  // half-contrast palette, and strictly clipped inside the desert biome mask.
  ctx.save();
  const ic = cam.toScreen(WORLD_W / 2, WORLD_H / 2);
  ctx.beginPath();
  ctx.ellipse(ic.x, ic.y, WORLD_W * 0.47 * 0.927 * cam.zoom, WORLD_H * 0.46 * 0.927 * cam.zoom, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.beginPath();
  for (let y = 1000; y <= 3500; y += 16) {
    const p = cam.toScreen(duneEdge(y) + 8, y);
    if (y === 1000) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
  const dBr = cam.toScreen(WORLD_W, 3500), dTr = cam.toScreen(WORLD_W, 1000);
  ctx.lineTo(dBr.x, dBr.y); ctx.lineTo(dTr.x, dTr.y); ctx.closePath();
  ctx.clip();
  ctx.beginPath();
  for (let x = 5000; x <= WORLD_W; x += 24) {
    const p = cam.toScreen(x, duneNorth(x) + 8);
    if (x === 5000) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
  for (let x = WORLD_W; x >= 5000; x -= 24) {
    const p = cam.toScreen(x, duneSouth(x) - 8);
    ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.clip();
  const duneMargin = (x, y) => Math.min(x - duneEdge(y), y - duneNorth(x), duneSouth(x) - y, (0.927 - islandDistance(x, y)) * 3400);
  const ux = 0.78087, uy = -0.62470, nx = 0.62470, ny = 0.78087;
  const ox = 6300, oy = 2250;
  const fillTapered = (pts, offA, offB, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], d = offA * p.f;
      const sc = cam.toScreen(p.x + p.nx * d, p.y + p.ny * d);
      if (i === 0) ctx.moveTo(sc.x, sc.y); else ctx.lineTo(sc.x, sc.y);
    }
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i], d = offB * p.f;
      const sc = cam.toScreen(p.x + p.nx * d, p.y + p.ny * d);
      ctx.lineTo(sc.x, sc.y);
    }
    ctx.closePath();
    ctx.fill();
  };
  for (let row = -7; row <= 7; row++) {
    const vBase = row * 195;
    let u = -1450 + hash2(row + 20, 1, s + 43) * 220;
    for (let k = 0; k < 8 && u < 1450; k++) {
      const len = 340 + hash2(row + 20, k * 3 + 2, s + 43) * 260;
      const gap = 130 + hash2(row + 20, k * 3 + 3, s + 43) * 180;
      const ws = 0.85 + hash2(row + 20, k * 3 + 4, s + 43) * 0.35;
      const bow = (hash2(row + 20, k * 3 + 5, s + 43) - 0.5) * 70;
      const M = 28, raw = [];
      for (let j = 0; j <= M; j++) {
        const t = j / M, uCur = u + t * len;
        const bx = ox + ux * uCur + nx * vBase, by = oy + uy * uCur + ny * vBase;
        const vWob = (smoothNoise(bx, by, s + 41, 460) - 0.5) * 180 + Math.sin(t * Math.PI) * bow;
        const wx = ox + ux * uCur + nx * (vBase + vWob), wy = oy + uy * uCur + ny * (vBase + vWob);
        const m = duneMargin(wx, wy);
        const ef0 = m <= 14 ? 0 : Math.min(1, (m - 14) / 95);
        const ef = ef0 * ef0 * (3 - 2 * ef0);
        const f = Math.pow(Math.sin(Math.PI * t), 1.35) * ef;
        raw.push({ x: wx, y: wy, f, m });
      }
      // Split into contiguous inside-desert runs, each starting and ending at f = 0.
      let idx = 0;
      while (idx < raw.length) {
        while (idx < raw.length && raw[idx].f <= 0.005) idx++;
        if (idx >= raw.length) break;
        const run = [];
        if (idx > 0) run.push({ x: raw[idx - 1].x, y: raw[idx - 1].y, f: 0 });
        else run.push({ x: raw[idx].x, y: raw[idx].y, f: 0 });
        while (idx < raw.length && raw[idx].f > 0.005) {
          run.push({ x: raw[idx].x, y: raw[idx].y, f: raw[idx].f });
          idx++;
        }
        if (idx < raw.length) run.push({ x: raw[idx].x, y: raw[idx].y, f: 0 });
        else run.push({ x: raw[idx - 1].x, y: raw[idx - 1].y, f: 0 });
        if (run.length >= 6) {
          for (let i = 0; i < run.length; i++) {
            const pA = run[Math.max(0, i - 1)], pB = run[Math.min(run.length - 1, i + 1)];
            const tx = pB.x - pA.x, ty = pB.y - pA.y, tl = Math.hypot(tx, ty) || 1;
            let pnx = -ty / tl, pny = tx / tl;
            if (pnx * nx + pny * ny < 0) { pnx = -pnx; pny = -pny; }
            run[i].nx = pnx; run[i].ny = pny;
          }
          fillTapered(run, -13 * ws, 0, 'rgba(255,244,208,0.24)');
          fillTapered(run, 0, 18 * ws, 'rgba(174,130,62,0.14)');
          fillTapered(run, -1.1, 1.1, 'rgba(155,112,48,0.16)');
        }
      }
      u += len + gap;
    }
  }
  ctx.restore();
  trace(fieldGrid((x, y) => Math.min(snowF(x, y), (0.93 - islandDistance(x, y)) * 2), STEP), TERRAIN_COLORS.snow, 16);
  trace(fieldGrid((x, y) => Math.min(rockF(x, y), (0.93 - islandDistance(x, y)) * 300), STEP), TERRAIN_COLORS.rock, 16);
  // Sand bands last among the fills: inner edge + coastal bluff shadow
  // (omitted where desert sand meets beach sand), coastline, lake shore.
  trace(shifted(dist, (v) => 0.93 - v), TERRAIN_COLORS.sand, 15);
  const bluffMask = (pad) => {
    const m = new Float32Array(dist.nx * dist.ny);
    for (let j = 0; j + 1 < dist.ny; j++) {
      for (let i = 0; i + 1 < dist.nx; i++) {
        const gx = dist.x0 + i * STEP, gy = dist.y0 + j * STEP;
        const maxD = Math.max(desertF(gx, gy), desertF(gx + STEP, gy), desertF(gx, gy + STEP), desertF(gx + STEP, gy + STEP));
        m[j * dist.nx + i] = maxD > -pad ? -1 : 1;
      }
    }
    return m;
  };
  trace(shifted(dist, (v) => v - 0.932), 'rgba(58,72,44,0.11)', 10, bluffMask(28));
  trace(shifted(dist, (v) => v - 0.932), 'rgba(58,72,44,0.11)', 10, bluffMask(84));
  trace(shifted(dist, (v) => 1 - v), TERRAIN_COLORS.sand, 27);
  const lakeGrid = fieldGrid(lakeOut, STEP);
  trace(lakeGrid, TERRAIN_COLORS.sand, 18);
  // Foam hairlines on both shorelines, then the chart's ink edge.
  trace(shifted(dist, (v) => 1 - v), 'rgba(255,255,255,0.5)', 3);
  trace(shifted(dist, (v) => 1 - v), 'rgba(58,66,44,0.30)', 1.6);
  // Topographic levels from the shade field, paired with faint sunlit uphill highlights.
  const landMask = dist.values.map((v, i) => (v < 0.98 && lakeGrid.values[i] > 10 ? 1 : -1));
  const shade = fieldGrid((x, y) => smoothNoise(x, y, s + 9, 340), STEP);
  for (let k = 1; k < 7; k++) {
    trace(shifted(shade, (v) => v - k / 7 - 0.014), 'rgba(245,244,215,0.14)', 2.4, landMask);
    trace(shifted(shade, (v) => v - k / 7), 'rgba(58,66,44,0.15)', 2);
  }
  // Offshore rocky sea-stack islets with surf rings strictly in unwalkable coastal shallows.
  const z = cam.zoom;
  ctx.save(); ctx.lineJoin = 'round';
  for (const [ix, iy, sc] of [[205, 2260, 1.1], [185, 2860, 0.95], [1320, 720, 1.15], [6120, 640, 1.0], [7550, 2320, 1.1], [6680, 4880, 1.15], [2650, 5580, 1.05], [580, 4280, 1.0]]) {
    const p = cam.toScreen(ix, iy), sz = z * sc;
    ctx.strokeStyle = 'rgba(240,250,248,0.65)'; ctx.lineWidth = Math.max(1.2, 2.4 * z);
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 4 * sz, 48 * sz, 22 * sz, -0.15, 0, Math.PI * 2); ctx.stroke();
    for (const [ox, oy, rw, rh] of [[-12, 2, 26, 28], [16, 6, 18, 19]]) {
      const rx = p.x + ox * sz, ry = p.y + oy * sz;
      ctx.fillStyle = '#4f5e62';
      ctx.beginPath(); ctx.moveTo(rx - rw * sz, ry + 6 * sz); ctx.lineTo(rx - rw * 0.25 * sz, ry - rh * sz); ctx.lineTo(rx + rw * 0.55 * sz, ry - rh * 0.55 * sz); ctx.lineTo(rx + rw * sz, ry + 6 * sz); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6d7d80';
      ctx.beginPath(); ctx.moveTo(rx - rw * sz, ry + 6 * sz); ctx.lineTo(rx - rw * 0.25 * sz, ry - rh * sz); ctx.lineTo(rx + 2 * sz, ry + 6 * sz); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#222e32'; ctx.lineWidth = Math.max(1.2, 2.0 * z);
      ctx.beginPath(); ctx.moveTo(rx - rw * sz, ry + 6 * sz); ctx.lineTo(rx - rw * 0.25 * sz, ry - rh * sz); ctx.lineTo(rx + rw * 0.55 * sz, ry - rh * 0.55 * sz); ctx.lineTo(rx + rw * sz, ry + 6 * sz); ctx.closePath(); ctx.stroke();
    }
  }
  ctx.restore();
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
  ctx.textAlign = 'left';
  ctx.fillStyle = '#243f2d';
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
        // A round leafy tree mixed into the pines: canopy of five lobes,
        // a lit crown, and crisp outer ink silhouette.
        ctx.strokeStyle = 'rgba(22,42,24,0.62)';
        ctx.lineWidth = Math.max(2, 2.6 * z);
        for (const [ox, oy, rad] of [[-17, -18, 11], [17, -18, 11], [0, -38, 19], [-14, -25, 13], [14, -25, 13]]) {
          ctx.beginPath(); ctx.arc(s.x + ox * z * sc, s.y + oy * z * sc, rad * z * sc, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = '#2f6b35';
        ctx.beginPath();
        ctx.arc(s.x - 17 * z * sc, s.y - 18 * z * sc, 11 * z * sc, 0, Math.PI * 2);
        ctx.arc(s.x + 17 * z * sc, s.y - 18 * z * sc, 11 * z * sc, 0, Math.PI * 2);
        ctx.fill();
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
        // Layered pine: four stacked skirts, dark at the base and lit
        // toward the tip, with a pale sun edge on the left of each tier.
        // A rare pine has turned amber — a warm accent that breaks the
        // all-green canopy. Muted earth tones, not traffic-cone orange:
        // the first saturated palette shouted over the landmarks.
        const amber = n > 0.80 && n <= 0.86;
        const tiers = amber
          ? [[26, 10, '#7c4f20'], [21, 24, '#8a5a24'], [16, 38, '#a5712f'], [11, 52, '#bf8f42']]
          : [[26, 10, '#243f2d'], [21, 24, '#2e4a38'], [16, 38, '#3b5947'], [11, 52, '#4a7263']];
        // A smaller partner pine behind-left on some tiles: groves read
        // as clusters, not a grid of single trees.
        const shadeCol = amber ? 'rgba(68,36,8,0.26)' : 'rgba(12,26,18,0.28)';
        const tierInk = Math.max(1, 1.3 * z);
        if (n > 0.45 && n < 0.72) {
          const px = s.x - 20 * z * sc, py = s.y + 2 * z;
          ctx.fillStyle = 'rgba(20,30,16,0.20)';
          ctx.beginPath(); ctx.ellipse(px, py, 13 * z * sc, 4 * z, 0, 0, Math.PI * 2); ctx.fill();
          for (const [halfW, base, col] of tiers) {
            const tipY = py - (base + 17) * z * sc * 0.72, botY = py - base * z * sc * 0.72 + 9 * z * sc, hw = halfW * z * sc * 0.72;
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.moveTo(px, tipY); ctx.lineTo(px - hw, botY); ctx.lineTo(px + hw, botY); ctx.closePath(); ctx.fill();
            ctx.fillStyle = shadeCol;
            ctx.beginPath(); ctx.moveTo(px, tipY); ctx.lineTo(px, botY); ctx.lineTo(px + hw, botY); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = 'rgba(18,30,22,0.72)'; ctx.lineWidth = tierInk;
            ctx.beginPath(); ctx.moveTo(px, tipY); ctx.lineTo(px - hw, botY); ctx.lineTo(px + hw, botY); ctx.closePath(); ctx.stroke();
          }
        }
        for (const [halfW, base, col] of tiers) {
          const tipY = s.y - (base + 21) * z * sc, botY = s.y - base * z * sc + 12 * z * sc, hw = halfW * z * sc;
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.moveTo(s.x, tipY); ctx.lineTo(s.x - hw, botY); ctx.lineTo(s.x + hw, botY); ctx.closePath(); ctx.fill();
          ctx.fillStyle = shadeCol;
          ctx.beginPath(); ctx.moveTo(s.x, tipY); ctx.lineTo(s.x, botY); ctx.lineTo(s.x + hw, botY); ctx.closePath(); ctx.fill();
          ctx.fillStyle = amber ? 'rgba(255,230,170,0.22)' : 'rgba(190,255,180,0.20)';
          ctx.beginPath(); ctx.moveTo(s.x, tipY); ctx.lineTo(s.x - hw * 0.55, botY); ctx.lineTo(s.x - hw * 0.1, botY); ctx.closePath(); ctx.fill();
          // Crisp ink outline on every tier — the engraved edge.
          ctx.strokeStyle = 'rgba(18,30,22,0.72)'; ctx.lineWidth = tierInk;
          ctx.beginPath(); ctx.moveTo(s.x, tipY); ctx.lineTo(s.x - hw, botY); ctx.lineTo(s.x + hw, botY); ctx.closePath(); ctx.stroke();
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
  ctx.textAlign = 'left';
  ctx.fillStyle = '#35763c';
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
          ctx.strokeStyle = 'rgba(22,42,24,0.62)'; ctx.lineWidth = Math.max(2, 2.6 * z);
          for (const [ox, oy, rad] of [[0, -24, 16], [-12, -14, 11], [12, -14, 11]]) {
            ctx.beginPath(); ctx.arc(s.x + ox * z, s.y + oy * z, rad * z, 0, Math.PI * 2); ctx.stroke();
          }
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
          ctx.strokeStyle = 'rgba(22,42,24,0.62)'; ctx.lineWidth = Math.max(2, 2.6 * z);
          for (const [ox, oy, rad] of [[0, 0, 10], [-8, 3, 7], [8, 3, 7]]) {
            ctx.beginPath(); ctx.arc(s.x + ox * z, s.y + oy * z, rad * z, 0, Math.PI * 2); ctx.stroke();
          }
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
