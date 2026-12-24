// sail-cart.js — the wind sail cart: the vehicle that crosses the island.
// Design intent: the cart is much faster than walking but only truly fast
// on roads and open flat ground; forest, rock and snow choke it. That one
// rule makes the road network matter and route choice a real system.

import { terrainAt, CART_TERRAIN_SPEED } from './world-island.js';
import { stepBody } from './player-on-foot.js';

export function createCart(x, y) {
  return { x, y, vx: 0, vy: 0, face: 1, walkPhase: 0, steps: 0, parked: true, dust: 0 };
}

export function moveCart(cart, input, dt, seed) {
  const speedBase = 430;
  const t = terrainAt(cart.x, cart.y, seed);
  const factor = CART_TERRAIN_SPEED[t] || 0.6;
  const ease = Math.min(1, dt * 3.2); // heavier than walking: it rolls
  cart.vx += (input.x * speedBase * factor - cart.vx) * ease;
  cart.vy += (input.y * speedBase * factor - cart.vy) * ease;
  stepBody(cart, dt, seed);
  if (Math.abs(cart.vx) > 12) cart.face = cart.vx > 0 ? 1 : -1;
  const speed = Math.hypot(cart.vx, cart.vy);
  cart.dust = speed > 160 && t !== 'water' ? Math.min(1, cart.dust + dt * 5) : Math.max(0, cart.dust - dt * 5);
  return { terrain: t, speed };
}

export function nearCart(player, cart, range) {
  return Math.hypot(player.x - cart.x, player.y - cart.y) < (range || 85);
}

export function drawCart(ctx, cam, cart, withDriver, time) {
  const s = cam.toScreen(cart.x, cart.y);
  const z = cam.zoom;
  ctx.fillStyle = 'rgba(20,30,16,0.3)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 4 * z, 36 * z, 9 * z, 0, 0, Math.PI * 2); ctx.fill();
  if (cart.dust > 0.1) {
    ctx.fillStyle = 'rgba(196,164,110,' + (0.4 * cart.dust) + ')';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(s.x - cart.face * (34 + i * 15) * z, s.y - i * 3 * z, (7 + i * 4) * z, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Mast and sail: a cream triangle that sways a little with time.
  const sway = Math.sin(time * 1.7) * 4 * z;
  ctx.strokeStyle = '#6b4a2c';
  ctx.lineWidth = 5 * z;
  ctx.beginPath(); ctx.moveTo(s.x, s.y - 8 * z); ctx.lineTo(s.x, s.y - 92 * z); ctx.stroke();
  ctx.fillStyle = '#f4e8c8';
  ctx.beginPath();
  ctx.moveTo(s.x + 3 * z, s.y - 90 * z);
  ctx.lineTo(s.x + 3 * z, s.y - 14 * z);
  ctx.lineTo(s.x + (44 * cart.face) * z + sway, s.y - 14 * z);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d84b35';
  ctx.beginPath();
  ctx.moveTo(s.x + 3 * z, s.y - 90 * z); ctx.lineTo(s.x + 20 * cart.face * z, s.y - 78 * z); ctx.lineTo(s.x + 3 * z, s.y - 66 * z); ctx.closePath(); ctx.fill();
  // Hull and two spoked wheels.
  ctx.fillStyle = '#8a5a30';
  ctx.fillRect(s.x - 34 * z, s.y - 16 * z, 68 * z, 13 * z);
  ctx.fillStyle = '#6b4222';
  ctx.fillRect(s.x - 34 * z, s.y - 5 * z, 68 * z, 5 * z);
  for (const wx of [-24, 24]) {
    ctx.strokeStyle = '#4a3220';
    ctx.lineWidth = 4 * z;
    ctx.beginPath(); ctx.arc(s.x + wx * z, s.y + 2 * z, 10 * z, 0, Math.PI * 2); ctx.stroke();
  }
  if (withDriver) {
    ctx.fillStyle = '#2f6fb2';
    ctx.fillRect(s.x - 8 * z, s.y - 38 * z, 16 * z, 20 * z);
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath(); ctx.arc(s.x, s.y - 45 * z, 7.5 * z, 0, Math.PI * 2); ctx.fill();
  }
}
