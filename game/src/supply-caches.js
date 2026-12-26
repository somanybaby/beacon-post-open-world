// supply-caches.js — the discovery side quest: 12 supply caches.
// Design intent: caches sit just off the roads, close enough to spot from
// the cart, far enough to reward stepping off the route. Finding one is a
// small celebration (a golden burst and a counter), never a chore.
// Cache 7 sits ON the lake causeway: the water beside the causeway is
// deeper than the pickup range, so an off-road spot there would be
// impossible to collect — every cache must be reachable on foot.

export const CACHES = [
  { id: 1, x: 1320, y: 3980 }, { id: 2, x: 900, y: 3450 },
  { id: 3, x: 2050, y: 2820 }, { id: 4, x: 2950, y: 2720 },
  { id: 5, x: 3520, y: 2150 }, { id: 6, x: 3980, y: 1150 },
  { id: 7, x: 4110, y: 3125 }, { id: 8, x: 5250, y: 3180 },
  { id: 9, x: 6423, y: 2335 }, { id: 10, x: 4780, y: 4380 },
  { id: 11, x: 5520, y: 4620 }, { id: 12, x: 6480, y: 3820 },
];

export function createCacheState() {
  return { found: {}, foundCount: 0 };
}

export function collectCache(state, cache) {
  if (state.found[cache.id]) return false;
  state.found[cache.id] = true;
  state.foundCount += 1;
  return true;
}

export function nearCache(player, state, range) {
  for (const c of CACHES) {
    if (!state.found[c.id] && Math.hypot(player.x - c.x, player.y - c.y) < (range || 62)) return c;
  }
  return null;
}

export function drawCache(ctx, cam, cache, found, time) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9c6b30';
  if (found) return;
  const s = cam.toScreen(cache.x, cache.y);
  const z = cam.zoom;
  const glow = 0.5 + 0.5 * Math.sin(time * 3 + cache.id);
  ctx.fillStyle = 'rgba(255,214,80,' + (0.22 + 0.18 * glow) + ')';
  ctx.beginPath(); ctx.arc(s.x, s.y - 10 * z, 24 * z, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(20,30,16,0.3)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y, 17 * z, 5 * z, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9c6b30';
  ctx.fillRect(s.x - 15 * z, s.y - 20 * z, 30 * z, 20 * z);
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(s.x - 15 * z, s.y - 20 * z, 30 * z, 6 * z);
  ctx.fillStyle = '#4a443c';
  ctx.fillRect(s.x - 10.5 * z, s.y - 20 * z, 3 * z, 20 * z);
  ctx.fillRect(s.x + 7.5 * z, s.y - 20 * z, 3 * z, 20 * z);
  ctx.strokeStyle = '#2e2214';
  ctx.lineWidth = Math.max(1, 1.5 * z);
  ctx.strokeRect(s.x - 15 * z, s.y - 20 * z, 30 * z, 20 * z);
  ctx.beginPath(); ctx.moveTo(s.x - 15 * z, s.y - 14 * z); ctx.lineTo(s.x + 15 * z, s.y - 14 * z); ctx.stroke();
  ctx.fillStyle = '#ffe95e';
  ctx.fillRect(s.x - 3 * z, s.y - 15 * z, 6 * z, 9 * z);
  ctx.strokeRect(s.x - 3 * z, s.y - 15 * z, 6 * z, 9 * z);
}
