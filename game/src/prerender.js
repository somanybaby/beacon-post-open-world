// prerender.js — the static island, painted once onto a big offscreen
// canvas at load, then blitted every frame.
// Design intent: the old renderer repainted the whole ground from the
// tile grid every frame, which capped the detail at whatever 60fps
// allows and left grid steps on every edge. Painting the ground ONCE
// removes the cap: the base can run at 15-unit steps (nearly smooth
// curves), trees can carry four tiers and cluster partners, and the
// grain can be ten thousand specks — the per-frame cost is a single
// drawImage, and everything dynamic (player, cart, lamps, HUD) draws
// over the top exactly as before.

import { paintTerrain, TERRAIN_COLORS } from './terrain-paint.js';
import { WORLD_W, WORLD_H } from './world-island.js';

// 1.25 pixels per world unit: the source is 9600x7200 for a
// 7680x5760 world (~276MB of pixels). The frame itself is supersampled
// 2x (see main.js), so vector sprites render at up to ~1.9 backing
// pixels per world unit at the closest camera; 0.5, 0.75 and 1.0 bakes
// all read visibly softer than the sprites next to them. 1.25 closes
// most of that gap without the ~400MB+ a 1.5-2x bake would cost.
export const STATIC_SCALE = 1.25;

export function buildStaticLayer(seed) {
  const layer = document.createElement('canvas');
  layer.width = Math.round(WORLD_W * STATIC_SCALE);
  layer.height = Math.round(WORLD_H * STATIC_SCALE);
  const ctx = layer.getContext('2d');
  // A camera that sees the whole world at once and maps world units
  // onto offscreen pixels, so the existing painters can be reused
  // untouched: toScreen(wx, wy) = (wx * SCALE, wy * SCALE).
  const cam = {
    x: WORLD_W / 2, y: WORLD_H / 2,
    w: layer.width, h: layer.height,
    zoom: STATIC_SCALE,
    viewRect() {
      return { x: this.x - this.w / 2 / this.zoom, y: this.y - this.h / 2 / this.zoom, w: this.w / this.zoom, h: this.h / this.zoom };
    },
    toScreen(wx, wy) {
      return { x: (wx - this.x) * this.zoom + this.w / 2, y: (wy - this.y) * this.zoom + this.h / 2 };
    },
  };
  paintTerrain(ctx, cam, seed, 0, 15);
  bakeGrain(ctx, layer.width, layer.height);
  bakeWarmLight(ctx, layer.width, layer.height);
  return layer;
}

// World-anchored paper grain: the per-frame version sprinkled ~7k
// specks over one screen; baked over the whole island it can afford
// ten times that, at the same fixed LCG sequence family.
function bakeGrain(ctx, w, h) {
  let s = 1234567;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < 90000; i++) {
    const x = rnd() * w, y = rnd() * h;
    ctx.fillStyle = rnd() > 0.48 ? 'rgba(255,244,205,0.055)' : 'rgba(42,48,26,0.045)';
    ctx.fillRect(x, y, 1.6, 1.6);
  }
}

// The warm top-left light, baked once: the same two-stop wash the
// per-frame version stretched from a thumbnail, here painted at full
// island size so it costs nothing per frame.
function bakeWarmLight(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, w * 0.55, h * 0.55);
  g.addColorStop(0, 'rgba(255,204,112,0.095)');
  g.addColorStop(0.55, 'rgba(255,204,112,0.025)');
  g.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// Blit the visible slice of the baked island. The camera may hang up
// to 500 world units past the island edge (clampCameraToWorld), where
// the layer has no pixels: fill deep water first, then draw the
// clamped source rect at the matching destination offset.
export function drawStaticLayer(ctx, cam, layer) {
  const view = cam.viewRect();
  ctx.fillStyle = TERRAIN_COLORS.water;
  ctx.fillRect(0, 0, cam.w, cam.h);
  const sx = Math.max(0, view.x * STATIC_SCALE);
  const sy = Math.max(0, view.y * STATIC_SCALE);
  const sx2 = Math.min(layer.width, (view.x + view.w) * STATIC_SCALE);
  const sy2 = Math.min(layer.height, (view.y + view.h) * STATIC_SCALE);
  if (sx2 <= sx || sy2 <= sy) return;
  const dx = (sx / STATIC_SCALE - view.x) * cam.zoom;
  const dy = (sy / STATIC_SCALE - view.y) * cam.zoom;
  const dw = (sx2 - sx) / STATIC_SCALE * cam.zoom;
  const dh = (sy2 - sy) / STATIC_SCALE * cam.zoom;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(layer, sx, sy, sx2 - sx, sy2 - sy, dx, dy, dw, dh);
}
