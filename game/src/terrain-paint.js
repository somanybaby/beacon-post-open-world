// terrain-paint.js — paints the ground: one tile at a time, all procedural.
// Design intent: no image files at all. Every tile colour comes from the
// terrain rule in world-island.js plus a seeded speckle, so the ground the
// player walks is exactly the ground the full map draws in miniature.

import { TILE, WORLD_W, WORLD_H, terrainAt, biomeAt, hash2, islandDistance, smoothNoise, LAKE, SNOW_PEAK, VOLCANO } from './world-island.js';
import { drawRoads, drawRoadDressing, distanceToCurvedRoad } from './roads-and-routes.js';
import { BEACONS, VILLAGES, SET_PIECES } from './landmarks.js';

export const TERRAIN_COLORS = {
  // Vintage nautical-chart palette (art direction picked by the owner
  // from generated samples): Prussian-teal sea, parchment shores, sage
  // meadows, ink-green woods. Every other colour in the game keys off
  // this table or the chart constants beside it.
  water: '#044a58', sand: '#fde6ae', grass: '#9da658', meadow: '#b0b358',
  forest: '#4d683a', desert: '#e6c87d', snow: '#f7f2c8', rock: '#5a736a', road: '#d79058',
};

export const ELEV_LEVELS = [0.11, 0.20, 0.29, 0.38, 0.47, 0.56, 0.65, 0.74, 0.83];

// Coherent island elevation field for sculpted topographic terraces.
export function elevationAt(x, y, seed) {
  const s = seed || 7;
  const d = islandDistance(x, y);
  if (d >= 0.96) return 0;
  const ct = Math.max(0, Math.min(1, (0.932 - d) / 0.12));
  let h = ct * ct * (3 - 2 * ct) * 0.28
    + smoothNoise(x, y, s + 41, 1080) * 0.32
    + smoothNoise(x, y, s + 53, 520) * 0.16;
  const bump = (cx, cy, rad, amp) => {
    const dx = x - cx, dy = y - cy, r2 = dx * dx + dy * dy;
    return r2 > rad * rad * 7.3 ? 0 : amp * Math.exp(-r2 / (2 * rad * rad));
  };
  h += bump(SNOW_PEAK.x, SNOW_PEAK.y, 430, 0.36) + bump(VOLCANO.x, VOLCANO.y, 370, 0.30)
    + bump(2280, 2640, 230, 0.34) + bump(3850, 820, 620, 0.26);
  for (let i = 0; i < BEACONS.length; i++) h += bump(BEACONS[i].x, BEACONS[i].y, 230, 0.13);
  const ld = Math.hypot(x - LAKE.x, y - LAKE.y);
  if (ld < LAKE.r + 420) {
    const lt = Math.max(0, 1 - Math.max(0, ld - LAKE.r) / 420);
    h -= lt * lt * (3 - 2 * lt) * 0.35;
  }
  return Math.max(0, Math.min(1, h));
}

export function desertWave(x, y, seed) {
  const s = seed || 7;
  const warp = smoothNoise(x, y, s + 71, 480) * 3.2 + smoothNoise(x, y, s + 83, 220) * 1.15;
  return Math.sin(((x * 0.56 + y * 0.83) / 96 + warp) * Math.PI);
}

// Smooth high-res terrain buffer shared by the static bake and illustrated chart.
export function renderTerrainCanvas(seed, BW, BH) {
  const s = seed || 7, off = document.createElement('canvas');
  off.width = BW; off.height = BH;
  const octx = off.getContext('2d'), img = octx.createImageData(BW, BH), data = img.data;
  const sx = WORLD_W / BW, sy = WORLD_H / BH;
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let py = 0; py < BH; py++) {
    const wy = (py + 0.5) * sy;
    const duneE = 5550 + (smoothNoise(0, wy, s + 3, 700) - 0.5) * 700;
    const rockE = 5450 + (smoothNoise(0, wy, s + 17, 800) - 0.5) * 500;
    for (let px = 0; px < BW; px++) {
      const wx = (px + 0.5) * sx, d = islandDistance(wx, wy), b = biomeAt(wx, wy, s);
      let r, g, bl;
      if (b === 'water') {
        const ld = Math.hypot(wx - LAKE.x, wy - LAKE.y), lr = ld / LAKE.r;
        [r, g, bl] = ld < LAKE.r ? (lr > 0.84 ? [143, 200, 168] : lr > 0.54 ? [64, 176, 154] : [34, 140, 136])
          : (d < 1.008 ? [164, 212, 182] : d < 1.025 ? [143, 200, 168] : d < 1.09 ? [53, 163, 140] : d < 1.3 ? [21, 119, 115] : [4, 74, 88]);
        const cur = (smoothNoise(wx, wy, s + 21, 640) - 0.5) * 11;
        r += cur * 0.5; g += cur * 0.85; bl += cur * 0.9;
      } else if (b === 'sand') {
        r = 253; g = 230; bl = 174;
        if (d > 0.985) { const w = ss(0.984, 1, d); r += (216 - r) * w; g += (189 - g) * w; bl += (118 - bl) * w; }
        else if (d < 0.948) { const k = 1 - ss(0.93, 0.948, d); r -= k * 24; g -= k * 26; bl -= k * 36; }
      } else {
        const el = elevationAt(wx, wy, s), sp = (el - 0.11) / 0.09, fl = Math.floor(sp);
        const tier = Math.max(0, Math.min(9, fl + ss(0.84, 1, sp - fl))), sh = smoothNoise(wx, wy, s + 9, 440) - 0.5;
        const grR = 148 + tier * 3 + sh * 16, grG = 159 + tier * 2.3 + sh * 14, grB = 84 + tier * 0.8 + sh * 8;
        if (b === 'grass') { r = grR; g = grG; bl = grB; }
        else if (b === 'meadow') { r = 171 + tier * 2.8 + sh * 16; g = 175 + tier * 2.2 + sh * 14; bl = 84 + tier * 0.9 + sh * 8; }
        else if (b === 'forest') {
          const c = ss(0.565, 0.635, 0.7 * smoothNoise(wx, wy, s, 560) + 0.3 * smoothNoise(wx, wy, s + 13, 210));
          r = grR * 0.9 + (54 + tier * 1.6 - grR * 0.9) * c + sh * 8; g = grG * 0.92 + (86 + tier * 1.6 - grG * 0.92) * c + sh * 8; bl = grB * 0.92 + (48 - grB * 0.92) * c + sh * 4;
        } else if (b === 'desert') {
          const dw = desertWave(wx, wy, s), cr = dw > 0 ? Math.pow(dw, 0.72) : -Math.pow(-dw, 1.08);
          const dr = 230 + cr * 16 + sh * 13, dg = 199 + cr * 20 + sh * 12, db = 123 + cr * 22 + sh * 9;
          const dN = 1350 + (smoothNoise(wx, 0, s + 8, 700) - 0.5) * 420, dS = 3100 + (smoothNoise(wx, 999, s + 11, 700) - 0.5) * 500;
          const bf = 0.45 + 0.55 * ss(0, 72, Math.min(wx - duneE, wy - dN, dS - wy));
          r = grR + (dr - grR) * bf; g = grG + (dg - grG) * bf; bl = grB + (db - grB) * bf;
        } else if (b === 'snow') {
          const cl = Math.max(0, 6 - tier) * 3.8; r = 247 - cl * 1.1 + sh * 9; g = 242 - cl * 0.65 + sh * 9; bl = 202 - cl * 0.1 + sh * 7;
        } else {
          const vd = Math.hypot(wx - VOLCANO.x, wy - VOLCANO.y), vn = (smoothNoise(wx, wy, s + 63, 180) - 0.5) * 70;
          const vc = vd < 360 ? Math.max(0, 1 - vd / 340) : 0;
          const rr = 90 + tier * 4 - vc * 34 + sh * 13, rg = 115 + tier * 3.8 - vc * 36 + sh * 13, rb = 106 + tier * 2.8 - vc * 28 + sh * 11;
          const vm = (vd < 360 && !(wx > rockE && wy > 3600)) ? 1 - ss(200, 330, vd + vn) : 0.55 + 0.45 * ss(0, 65, Math.min(wx - rockE, wy - 3600) + vn * 0.4);
          r = grR + (rr - grR) * vm; g = grG + (rg - grG) * vm; bl = grB + (rb - grB) * vm;
        }
      }
      const i = (py * BW + px) * 4;
      data[i] = r < 0 ? 0 : r > 255 ? 255 : r; data[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g; data[i + 2] = bl < 0 ? 0 : bl > 255 ? 255 : bl; data[i + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  return off;
}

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
  if (stepOverride) {
    const off = renderTerrainCanvas(seed, 1280, 960);
    const p0 = cam.toScreen(0, 0), p1 = cam.toScreen(WORLD_W, WORLD_H);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
  }
  const STEP = stepOverride || TILE / 2;
  for (let ty = y0; !stepOverride && ty < y1; ty += STEP) {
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
        ctx.fillStyle = d < 1.025 ? '#8fc8a8' : d < 1.09 ? '#35a38c' : d < 1.3 ? '#157773' : TERRAIN_COLORS.water;
        ctx.fillRect(s.x, s.y, size, size);
        // Slow current shading over the sea: the same smooth noise as
        // the land shade, so open water drifts light and dark in pools
        // instead of staying one flat blue. Kept gentle (Neon spec):
        // strong current shading muddied the sampled sea-glass bands.
        const cur = smoothNoise(cx, cy, seed + 21, 620);
        ctx.fillStyle = cur > 0.5 ? 'rgba(180,235,215,' + ((cur - 0.5) * 0.08) + ')' : 'rgba(2,42,54,' + ((0.5 - cur) * 0.10) + ')';
        ctx.fillRect(s.x, s.y, size, size);
        // (Shore foam and the wet-sand lip used to be per-cell rects
        // here; they are smooth contour traces now — paintSmoothContours.)
        continue;
      }
      // Road tiles paint their underlying biome, not the road colour: the
      // smooth road line is drawn on top, and square road tiles under it
      // stuck out in stair-step teeth along every curve.
      ctx.fillStyle = TERRAIN_COLORS[t === 'road' ? biomeAt(cx, cy, seed) : t];
      ctx.fillRect(s.x, s.y, size, size);
      // (Wet sand used to be a per-cell dark overlay here; it is a
      // smooth contour lip now — paintSmoothContours.)
      // Shade from the same smooth noise as the biomes: warm light
      // pools and cool olive shade (Neon spec values).
      const shade = smoothNoise(cx, cy, seed + 9, 340);
      ctx.fillStyle = shade > 0.5 ? 'rgba(255,246,196,' + ((shade - 0.5) * 0.13) + ')' : 'rgba(28,58,28,' + ((0.5 - shade) * 0.12) + ')';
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
function traceField(ctx, cam, values, nx, ny, x0, y0, step, color, widthWorld, dash, accept) {
  const at = (i, j) => values[j * nx + i];
  const lerp = (a, b) => (a === b ? 0.5 : (0 - a) / (b - a));
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, widthWorld * cam.zoom);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (dash) ctx.setLineDash(dash.map((v) => v * cam.zoom));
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
        if (accept && !accept((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5)) return;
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
  if (dash) ctx.setLineDash([]);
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
  const STEP = 30;
  const trace = (grid, color, w, dash, accept) => traceField(ctx, cam, grid.values, grid.nx, grid.ny, grid.x0, grid.y0, grid.step, color, w, dash, accept);
  const dist = fieldGrid((x, y) => islandDistance(x, y), STEP);
  const shifted = (grid, f) => ({ ...grid, values: grid.values.map(f) });
  // Crisp sea-glass bathymetric contour rings & coastal bluff stack.
  trace(shifted(dist, (v) => v - 1.3), 'rgba(186,230,218,0.30)', 1.6);
  trace(shifted(dist, (v) => v - 1.09), 'rgba(218,244,228,0.42)', 1.7);
  trace(shifted(dist, (v) => v - 1.025), 'rgba(226,248,232,0.48)', 1.8);
  trace(shifted(dist, (v) => 0.93 - v), 'rgba(104,96,48,0.34)', 12);
  trace(shifted(dist, (v) => 0.93 - v), 'rgba(20,50,30,0.64)', 1.9);
  trace(shifted(dist, (v) => 1.0025 - v), 'rgba(244,247,200,0.95)', 4.4);
  trace(shifted(dist, (v) => 1 - v), 'rgba(18,54,44,0.52)', 1.4);
  trace(shifted(dist, (v) => 1.010 - v), 'rgba(218,244,214,0.72)', 2.1, [44, 18, 16, 22]);
  trace(shifted(dist, (v) => 1.019 - v), 'rgba(196,236,214,0.44)', 1.45, [28, 26, 12, 32]);
  // Central lake shoreline foam & inner depth rings.
  const lakeG = fieldGrid((x, y) => Math.hypot(x - LAKE.x, y - LAKE.y), STEP);
  trace(shifted(lakeG, (v) => v - LAKE.r), '#f7e1a6', 14);
  trace(shifted(lakeG, (v) => v - LAKE.r), 'rgba(22,56,42,0.54)', 1.6);
  trace(shifted(lakeG, (v) => v - (LAKE.r - 6)), 'rgba(244,247,200,0.88)', 3.0);
  trace(shifted(lakeG, (v) => v - LAKE.r * 0.84), 'rgba(222,246,232,0.44)', 1.5);
  trace(shifted(lakeG, (v) => v - LAKE.r * 0.54), 'rgba(202,238,226,0.34)', 1.4);
  // Sculpted topographic elevation terraces across non-desert interior land.
  const duneEdge = (y) => 5550 + (smoothNoise(0, y, s + 3, 700) - 0.5) * 700;
  const duneNorth = (x) => 1350 + (smoothNoise(x, 0, s + 8, 700) - 0.5) * 420;
  const duneSouth = (x) => 3100 + (smoothNoise(x, 999, s + 11, 700) - 0.5) * 500;
  const desertF = (x, y) => Math.min(x - duneEdge(y), y - duneNorth(x), duneSouth(x) - y);
  const elev = fieldGrid((x, y) => elevationAt(x, y, s), STEP);
  const allowT = (x, y) => islandDistance(x, y) < 0.922 && Math.hypot(x - LAKE.x, y - LAKE.y) > LAKE.r + 22 && desertF(x, y) < 0;
  const shTrace = (g, col, w, ox, oy, acc) => { ctx.save(); ctx.translate(ox * cam.zoom, oy * cam.zoom); trace(g, col, w, null, acc); ctx.restore(); };
  for (const lvl of ELEV_LEVELS) {
    const g = shifted(elev, (v) => v - lvl);
    shTrace(g, 'rgba(34,64,32,0.30)', 8.2, 4.4, 4.4, allowT);
    shTrace(g, 'rgba(240,234,150,0.32)', 2.2, -1.8, -1.8, allowT);
    trace(g, 'rgba(18,46,26,0.46)', 1.45, null, allowT);
  }
  // Soft wind-carved sand dune crests inside the desert interior.
  const duneG = fieldGrid((x, y) => desertWave(x, y, s) - 0.52, 32);
  const allowD = (x, y) => islandDistance(x, y) < 0.916 && desertF(x, y) > 42;
  shTrace(duneG, 'rgba(166,118,48,0.22)', 9.0, 4.4, 3.8, allowD);
  shTrace(duneG, 'rgba(255,244,196,0.56)', 3.0, -1.8, -1.6, allowD);
  trace(duneG, 'rgba(128,88,38,0.23)', 1.05, null, allowD);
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
      g.addColorStop(0, warm ? 'rgba(255,242,176,0.095)' : 'rgba(28,62,36,0.085)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function paintSpeckle(ctx, cam, tx, ty, t, seed) {
  // Organic ground flecks (Neon spec): tiny soft ellipses in olive and
  // warm cream instead of the old rectangular blocks.
  const n = hash2(tx / TILE, ty / TILE, seed);
  if (n >= 0.32) {
    const s = cam.toScreen(tx + n * 40, ty + (1 - n) * 40);
    ctx.fillStyle = 'rgba(78,96,44,0.12)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 4 * cam.zoom, 1.8 * cam.zoom, 0, 0, Math.PI * 2); ctx.fill();
  }
  const m = hash2(tx / TILE + 17, ty / TILE + 29, seed + 4);
  if (m >= 0.38) {
    const s = cam.toScreen(tx + m * 48, ty + (1 - m) * 48);
    ctx.fillStyle = 'rgba(225,214,126,0.14)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 3.2 * cam.zoom, 1.5 * cam.zoom, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawSlateRock(ctx, sx, sy, sc, z, v) {
  const w = 13 * z * sc, h = (10 + (v % 3) * 3.5) * z * sc, px = (v % 2 ? -2.2 : 1.8) * z * sc;
  ctx.fillStyle = 'rgba(12,42,30,0.22)';
  ctx.beginPath(); ctx.ellipse(sx + 6 * z * sc, sy + 2.5 * z * sc, 14 * z * sc, 4.5 * z * sc, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#467065';
  ctx.beginPath(); ctx.moveTo(sx - w, sy + z * sc); ctx.lineTo(sx - w * 0.65, sy - h * 0.68); ctx.lineTo(sx + px, sy - h); ctx.lineTo(sx + w * 0.72, sy - h * 0.56); ctx.lineTo(sx + w, sy + z * sc); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#92b097';
  ctx.beginPath(); ctx.moveTo(sx - w, sy + z * sc); ctx.lineTo(sx - w * 0.65, sy - h * 0.68); ctx.lineTo(sx + px, sy - h); ctx.lineTo(sx + px * 0.4 - 1.5 * z * sc, sy - h * 0.22); ctx.lineTo(sx - w * 0.35, sy + z * sc); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#194648';
  ctx.beginPath(); ctx.moveTo(sx + px, sy - h); ctx.lineTo(sx + w * 0.72, sy - h * 0.56); ctx.lineTo(sx + w, sy + z * sc); ctx.lineTo(sx + w * 0.22, sy + z * sc); ctx.lineTo(sx + px * 0.4 - 1.5 * z * sc, sy - h * 0.22); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#0a2c27'; ctx.lineWidth = Math.max(0.9, 1.15 * z); ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(sx - w, sy + z * sc); ctx.lineTo(sx - w * 0.65, sy - h * 0.68); ctx.lineTo(sx + px, sy - h); ctx.lineTo(sx + w * 0.72, sy - h * 0.56); ctx.lineTo(sx + w, sy + z * sc); ctx.closePath(); ctx.stroke();
}

function paintTrees(ctx, cam, view, seed) {
  const s = seed || 7, z = cam.zoom, CELL = 32;
  const x0 = Math.max(0, Math.floor((view.x - 90) / CELL) * CELL), y0 = Math.max(0, Math.floor((view.y - 90) / CELL) * CELL);
  const x1 = Math.min(WORLD_W, view.x + view.w + 90), y1 = Math.min(WORLD_H, view.y + view.h + 90);
  const clear = (wx, wy, copse) => {
    if (distanceToCurvedRoad(wx, wy) < 35) return false;
    if (BEACONS.some((b) => Math.hypot(wx - b.x, wy - b.y) < (copse ? 440 : 128) || (wx > b.x - 145 && wx < b.x + 200 && wy > b.y - 30 && wy < b.y + 140))) return false;
    if (VILLAGES.some((v) => Math.hypot(wx - v.x, wy - v.y) < 220)) return false;
    if (SET_PIECES.some((p) => Math.hypot(wx - p.x, wy - p.y) < (p.kind === 'peak' || p.kind === 'volcano' ? 195 : 108))) return false;
    return Math.hypot(wx - 2280, wy - 2640) >= 130 && Math.hypot(wx - 1250, wy - 2450) >= 205;
  };
  const trees = [];
  for (let ty = y0; ty < y1; ty += CELL) {
    for (let tx = x0; tx < x1; tx += CELL) {
      const gx = Math.round(tx / CELL), gy = Math.round(ty / CELL);
      const h1 = hash2(gx, gy, s + 3), h2 = hash2(gy + 19, gx + 7, s + 8);
      const wx = tx + 3 + h1 * (CELL - 6), wy = ty + 3 + h2 * (CELL - 6);
      const b = biomeAt(wx, wy, s);
      if (b === 'forest' && h1 >= 0.06 && clear(wx, wy, false)) {
        const h3 = hash2(gx + 51, gy + 13, s + 19);
        const fn = 0.7 * smoothNoise(wx, wy, s, 560) + 0.3 * smoothNoise(wx, wy, s + 13, 210);
        trees.push({ x: wx, y: wy, sc: 0.76 + h3 * 0.50, leafy: h3 > 0.972 && fn < 0.59, v: Math.floor(h3 * 97), g: true });
        if (fn > 0.585 && h2 > 0.42) {
          const cx = wx + (h3 - 0.5) * 24, cy = wy + (h1 - 0.5) * 18;
          if (biomeAt(cx, cy, s) === 'forest' && clear(cx, cy, false)) {
            trees.push({ x: cx, y: cy, sc: 0.66 + h1 * 0.38, leafy: false, v: Math.floor(h2 * 83), g: true });
          }
        }
      } else if ((b === 'grass' || b === 'meadow') && h1 > 0.994 && clear(wx, wy, true)) {
        const sc = 0.80 + h2 * 0.34;
        trees.push({ x: wx, y: wy, sc, leafy: false, v: Math.floor(h2 * 67), g: false });
        if (clear(wx - 16, wy - 7, true) && biomeAt(wx - 16, wy - 7, s) === b) {
          trees.push({ x: wx - 16, y: wy - 7, sc: sc * 0.78, leafy: false, v: Math.floor(h1 * 53), g: false });
        }
      }
    }
  }
  for (const tr of trees) {
    if (!tr.g) continue;
    const p = cam.toScreen(tr.x, tr.y);
    ctx.fillStyle = 'rgba(14,42,26,0.26)';
    ctx.beginPath(); ctx.ellipse(p.x + 4 * z * tr.sc, p.y + 2 * z * tr.sc, 27 * z * tr.sc, 11 * z * tr.sc, 0, 0, Math.PI * 2); ctx.fill();
  }
  trees.sort((a, b) => a.y - b.y);
  const PALS = [
    [['#1e452c', '#022019'], ['#275032', '#04271e'], ['#315c38', '#083024'], ['#3d683f', '#0f392b']],
    [['#193c26', '#011c16'], ['#22472d', '#03231b'], ['#2b5333', '#072c21'], ['#365f39', '#0d3528']],
  ];
  const TIERS = [[14.5, 7.2, 22.5], [12.0, 19.2, 20.5], [9.4, 31.2, 18.5], [6.5, 42.8, 18.0]];
  for (const tr of trees) {
    const p = cam.toScreen(tr.x, tr.y), sc = tr.sc * z;
    ctx.fillStyle = tr.g ? 'rgba(8,32,24,0.18)' : 'rgba(12,42,30,0.23)';
    ctx.beginPath(); ctx.ellipse(p.x + 8.5 * sc, p.y + 3 * sc, 14 * sc, 4.4 * sc, 0.22, 0, Math.PI * 2); ctx.fill();
    if (tr.leafy) {
      ctx.fillStyle = '#4f3d28'; ctx.fillRect(p.x - 2.2 * sc, p.y - 11 * sc, 4.4 * sc, 11 * sc);
      ctx.fillStyle = '#2d4c2a'; ctx.beginPath(); ctx.arc(p.x + 7 * sc, p.y - 19 * sc, 10 * sc, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#52733c'; ctx.beginPath(); ctx.arc(p.x - 6 * sc, p.y - 20 * sc, 10 * sc, 0, Math.PI * 2); ctx.arc(p.x - 1 * sc, p.y - 28 * sc, 12 * sc, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7c9450'; ctx.beginPath(); ctx.arc(p.x - 5 * sc, p.y - 30 * sc, 7.5 * sc, 0, Math.PI * 2); ctx.fill();
      continue;
    }
    ctx.fillStyle = 'rgba(5,22,16,0.30)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 0.8 * sc, 5.8 * sc, 2.1 * sc, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#30241a'; ctx.fillRect(p.x - 1.8 * sc, p.y - 9.5 * sc, 3.6 * sc, 9.5 * sc);
    const pal = PALS[tr.v % PALS.length], slim = 0.88 + ((tr.v * 17) % 5) * 0.055;
    for (let i = 0; i < TIERS.length; i++) {
      const halfW = TIERS[i][0] * slim * sc, base = TIERS[i][1] * sc, th = TIERS[i][2] * sc;
      const apexY = p.y - (base + th), botY = p.y - base, midY = p.y - (base - 2.8 * sc);
      const cx = halfW * 0.42, cy = apexY + th * 0.56;
      ctx.fillStyle = pal[i][0];
      ctx.beginPath(); ctx.moveTo(p.x, apexY); ctx.quadraticCurveTo(p.x - cx, cy, p.x - halfW, botY); ctx.lineTo(p.x, midY); ctx.closePath(); ctx.fill();
      ctx.fillStyle = pal[i][1];
      ctx.beginPath(); ctx.moveTo(p.x, apexY); ctx.lineTo(p.x, midY); ctx.lineTo(p.x + halfW, botY); ctx.quadraticCurveTo(p.x + cx, cy, p.x, apexY); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(6,28,22,0.90)'; ctx.lineWidth = Math.max(0.95, 1.2 * z); ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(p.x - halfW, botY); ctx.quadraticCurveTo(p.x - cx, cy, p.x, apexY); ctx.quadraticCurveTo(p.x + cx, cy, p.x + halfW, botY); ctx.stroke();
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
      if (n < 0.74) continue;
      const m = hash2(ty / TILE + 13, tx / TILE + 47, seed + 29);
      const px = tx + 10 + n * 44, py = ty + 10 + m * 44;
      if (distanceToCurvedRoad(px, py) < 34) continue;
      const s = cam.toScreen(px, py);
      const z = cam.zoom;
      const nearHome = BEACONS.some((b) => Math.hypot(px - b.x, py - b.y) < 140)
        || VILLAGES.some((v) => Math.hypot(px - v.x, py - v.y) < 195)
        || Math.hypot(px - 2280, py - 2640) < 120 || Math.hypot(px - 1250, py - 2450) < 200;
      if (nearHome) continue;
      if (t === 'grass' || t === 'meadow') {
        if (n > 0.968) {
          drawSlateRock(ctx, s.x, s.y, 0.78 + m * 0.42, z, Math.floor(m * 17));
        } else if (n > 0.948) {
          ctx.fillStyle = 'rgba(12,42,30,0.22)'; ctx.beginPath(); ctx.ellipse(s.x + 6 * z, s.y + 4 * z, 13 * z, 4.2 * z, 0.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#4f3d28'; ctx.fillRect(s.x - 2.2 * z, s.y - 10 * z, 4.4 * z, 12 * z);
          ctx.fillStyle = '#52733c'; ctx.beginPath(); ctx.arc(s.x, s.y - 24 * z, 13 * z, 0, Math.PI * 2); ctx.arc(s.x - 9 * z, s.y - 17 * z, 9 * z, 0, Math.PI * 2); ctx.arc(s.x + 9 * z, s.y - 17 * z, 9 * z, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#7c9450'; ctx.beginPath(); ctx.arc(s.x - 5 * z, s.y - 28 * z, 7.5 * z, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(18,44,26,0.82)'; ctx.lineWidth = Math.max(0.9, 1.15 * z); ctx.beginPath(); ctx.arc(s.x, s.y - 24 * z, 13 * z, Math.PI * 0.9, Math.PI * 2); ctx.stroke();
        } else if (n > 0.86) {
          ctx.strokeStyle = 'rgba(72,94,42,0.45)';
          ctx.lineWidth = 1.1 * z;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y + 3 * z); ctx.lineTo(s.x - 3 * z, s.y - 4 * z);
          ctx.moveTo(s.x + 2 * z, s.y + 3 * z); ctx.lineTo(s.x + 2 * z, s.y - 5 * z);
          ctx.moveTo(s.x + 4 * z, s.y + 3 * z); ctx.lineTo(s.x + 7 * z, s.y - 3 * z);
          ctx.stroke();
        } else if (n > 0.844) {
          ctx.fillStyle = '#f7e9a0';
          ctx.beginPath();
          ctx.arc(s.x, s.y, 1.5 * z, 0, Math.PI * 2);
          ctx.arc(s.x + 5 * z, s.y + 2 * z, 1.5 * z, 0, Math.PI * 2);
          ctx.arc(s.x - 4 * z, s.y + 3 * z, 1.5 * z, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (t === 'desert') {
        if (n > 0.950) {
          const sc = 0.85 + m * 0.65;
          ctx.fillStyle = 'rgba(104,72,30,0.20)'; ctx.beginPath(); ctx.ellipse(s.x + 6 * z * sc, s.y + 2.5 * z * sc, 15 * z * sc, 4.5 * z * sc, 0.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ba9250'; ctx.beginPath(); ctx.moveTo(s.x - 14 * z * sc, s.y + z * sc); ctx.lineTo(s.x - 8 * z * sc, s.y - 10 * z * sc); ctx.lineTo(s.x + 5 * z * sc, s.y - 12 * z * sc); ctx.lineTo(s.x + 14 * z * sc, s.y + z * sc); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#e8cb84'; ctx.beginPath(); ctx.moveTo(s.x - 14 * z * sc, s.y + z * sc); ctx.lineTo(s.x - 8 * z * sc, s.y - 10 * z * sc); ctx.lineTo(s.x + z * sc, s.y - 5 * z * sc); ctx.lineTo(s.x - 4 * z * sc, s.y + z * sc); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(72,48,20,0.68)'; ctx.lineWidth = Math.max(0.85, 1.1 * z); ctx.stroke();
        } else if (n > 0.908) {
          const sz = (0.78 + m * 0.42) * z;
          ctx.fillStyle = '#2e5735'; ctx.strokeStyle = '#0d261a'; ctx.lineWidth = Math.max(0.8, 1.05 * z);
          ctx.beginPath(); ctx.roundRect(s.x - 3.2 * sz, s.y - 23 * sz, 6.4 * sz, 23 * sz, 3.2 * sz); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.roundRect(s.x - 10.5 * sz, s.y - 18 * sz, 4.2 * sz, 10 * sz, 2.1 * sz); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.roundRect(s.x - 10.5 * sz, s.y - 11.5 * sz, 7.6 * sz, 3.8 * sz, 1.8 * sz); ctx.fill();
          if (m > 0.35) { ctx.beginPath(); ctx.roundRect(s.x + 6.2 * sz, s.y - 20 * sz, 4.2 * sz, 10.5 * sz, 2.1 * sz); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.roundRect(s.x + 2.8 * sz, s.y - 12.5 * sz, 7.6 * sz, 3.8 * sz, 1.8 * sz); ctx.fill(); }
          ctx.fillStyle = '#567f4a'; ctx.fillRect(s.x - 2 * sz, s.y - 21 * sz, 1.7 * sz, 18 * sz);
        } else if (n > 0.858) {
          ctx.strokeStyle = 'rgba(116,96,44,0.58)'; ctx.lineWidth = Math.max(0.85, 1.2 * z); ctx.beginPath();
          for (let b = -2; b <= 2; b++) { ctx.moveTo(s.x, s.y + 3 * z); ctx.lineTo(s.x + b * 4.5 * z, s.y - (7.5 - Math.abs(b) * 1.4) * z); }
          ctx.stroke();
        }
      } else if (t === 'rock' && n > 0.81 && Math.hypot(px - VOLCANO.x, py - VOLCANO.y) > 175) {
        drawSlateRock(ctx, s.x, s.y, 0.78 + m * 0.85, z, Math.floor(m * 29));
      } else if (t === 'sand') {
        const d = islandDistance(px, py);
        if (n > 0.968 && d > 0.945 && d < 0.985) drawSlateRock(ctx, s.x, s.y, 0.72 + m * 0.45, z, Math.floor(m * 19));
        else if (n > 0.905 && d < 0.955) { ctx.strokeStyle = 'rgba(104,122,58,0.55)'; ctx.lineWidth = Math.max(0.85, 1.25 * z); ctx.beginPath(); for (let b = -2; b <= 2; b++) { ctx.moveTo(s.x, s.y + 3 * z); ctx.lineTo(s.x + b * 3.8 * z, s.y - (8 - Math.abs(b) * 1.5) * z); } ctx.stroke(); }
      } else if (t === 'snow' && n > 0.92) {
        drawSlateRock(ctx, s.x, s.y, 0.68 + m * 0.4, z, Math.floor(m * 23));
      } else if (t === 'forest' && n > 0.975) {
        drawSlateRock(ctx, s.x, s.y, 0.62 + m * 0.3, z, Math.floor(m * 13));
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
    g.addColorStop(0, 'rgba(12,44,36,0.055)');
    g.addColorStop(1, 'rgba(12,44,36,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, r, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
