// world-island.js — the island itself: size, seeded randomness, terrain rules.
// Design intent: one big island a player can cross in minutes, with terrain
// zones that read at a glance from far away (sand rim, green fields, dark
// pine forest, pale desert, white snow cap, grey rock) so screenshots and
// the full map tell the same story as the ground under your feet.

export const WORLD_W = 7680;
export const WORLD_H = 5760;
export const TILE = 64;

// Small deterministic hash noise: same seed, same island, every run.
// Shot scenes rely on this so a screenshot is a real frame, not a sketch.
export function hash2(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 974634211) | 0;
  h = (h ^ (h >> 13)) | 0;
  h = Math.imul(h, 1274126177);
  // Unsigned shift on purpose: with >> the top bit of the xor is always 0
  // (sign extension copies it), which would confine the result to [0, 0.5)
  // and silently kill every threshold above 0.5 — forest included.
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

// Smooth value noise: bilinear blend of the corner hashes of a coarse
// grid, with smoothstep easing. Biomes picked from this form blobby,
// organic shapes with soft wandering edges — the old per-cell hash
// painted the island as a checkerboard of hard squares, which read as
// crude in every screenshot no matter how much dressing sat on top.
export function smoothNoise(x, y, seed, cell) {
  const gx = x / cell, gy = y / cell;
  const ix = Math.floor(gx), iy = Math.floor(gy);
  const fx = gx - ix, fy = gy - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed), b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

export function makeRng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return function next() {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// The island is an ellipse; outside it is open sea.
export function islandDistance(x, y) {
  const dx = (x - WORLD_W / 2) / (WORLD_W * 0.47);
  const dy = (y - WORLD_H / 2) / (WORLD_H * 0.46);
  return Math.sqrt(dx * dx + dy * dy);
}

export const LAKE = { x: 4350, y: 3250, r: 520 };
export const SNOW_PEAK = { x: 2150, y: 2250 };
export const VOLCANO = { x: 2850, y: 2300 };

import { ROADS, distanceToSegment } from './roads-and-routes.js';

export function isOnRoad(x, y, width) {
  const w = width === undefined ? 34 : width;
  for (const line of ROADS) {
    for (let i = 0; i + 1 < line.length; i++) {
      if (distanceToSegment(x, y, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]) < w) return true;
    }
  }
  return false;
}

// The biome under a point, ignoring roads. The ground painter uses this
// under road tiles so the smooth road line sits on real ground instead of
// square road tiles sticking out in teeth along every curve.
export function biomeAt(x, y, seed) {
  const d = islandDistance(x, y);
  if (d > 1) return 'water';
  if (Math.hypot(x - LAKE.x, y - LAKE.y) < LAKE.r) return 'water';
  if (d > 0.93) return 'sand';
  if (Math.hypot((x - 3850) / 780, (y - 820) / 540) < 1) return 'snow';
  // The desert's edges wander with smooth noise on all three sides:
  // the old per-row hash wobble was too small to see, so the dune field
  // still read as a rectangle stamped on the island.
  const s0 = seed || 7;
  const duneEdge = 5550 + (smoothNoise(0, y, s0 + 3, 700) - 0.5) * 700;
  const duneNorth = 1350 + (smoothNoise(x, 0, s0 + 8, 700) - 0.5) * 420;
  const duneSouth = 3100 + (smoothNoise(x, 999, s0 + 11, 700) - 0.5) * 500;
  if (x > duneEdge && y > duneNorth && y < duneSouth) return 'desert';
  const rockEdge = 5450 + (smoothNoise(0, y, s0 + 17, 800) - 0.5) * 500;
  if ((x > rockEdge && y > 3600) || Math.hypot(x - VOLCANO.x, y - VOLCANO.y) < 330) return 'rock';
  // Forest and meadow from two octaves of smooth noise: big groves with
  // a finer wobble on their edges, never a straight grid line.
  const s = seed || 7;
  const n = 0.7 * smoothNoise(x, y, s, 560) + 0.3 * smoothNoise(x, y, s + 13, 210);
  if (n > 0.565) return 'forest';
  if (n < 0.21) return 'meadow';
  return 'grass';
}

// Terrain names double as speed keys and map colours elsewhere.
export function terrainAt(x, y, seed) {
  const lakeD = Math.hypot(x - LAKE.x, y - LAKE.y);
  if (lakeD < LAKE.r && !isOnRoad(x, y, 30)) return 'water'; // causeway road crosses the lake
  if (isOnRoad(x, y)) return 'road';
  return biomeAt(x, y, seed);
}

export const TERRAIN_SPEED = {
  water: 0, sand: 0.55, grass: 1, meadow: 1.05, forest: 0.7,
  desert: 0.8, snow: 0.6, rock: 0.65, road: 1.25,
};
export const CART_TERRAIN_SPEED = {
  water: 0, sand: 0.35, grass: 0.75, meadow: 0.8, forest: 0.4,
  desert: 0.6, snow: 0.45, rock: 0.4, road: 1.3,
};
