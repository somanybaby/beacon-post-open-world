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
  ctx.textAlign = 'center';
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
  // Sail outline and a shaded foot, so the canvas reads as cloth with
  // an edge, not a paper cut-out.
  ctx.strokeStyle = 'rgba(146,118,74,0.75)';
  ctx.lineWidth = 1.7 * z;
  ctx.stroke();
  ctx.fillStyle = 'rgba(190,160,105,0.5)';
  ctx.beginPath();
  ctx.moveTo(s.x + 3 * z, s.y - 14 * z);
  ctx.lineTo(s.x + (44 * cart.face) * z + sway, s.y - 14 * z);
  ctx.lineTo(s.x + (30 * cart.face) * z + sway, s.y - 24 * z);
  ctx.lineTo(s.x + 3 * z, s.y - 24 * z);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d84b35';
  ctx.beginPath();
  ctx.moveTo(s.x + 3 * z, s.y - 90 * z); ctx.lineTo(s.x + 20 * cart.face * z, s.y - 78 * z); ctx.lineTo(s.x + 3 * z, s.y - 66 * z); ctx.closePath(); ctx.fill();
  // The messenger's sun emblem painted on the sail, and a pennant at the
  // masthead streaming with the cart's facing.
  ctx.fillStyle = '#e8a13a';
  ctx.beginPath(); ctx.arc(s.x + 13 * cart.face * z, s.y - 34 * z, 7.5 * z, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8a13a';
  ctx.lineWidth = 2.2 * z;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    ctx.moveTo(s.x + 13 * cart.face * z + Math.cos(a) * 9.5 * z, s.y - 34 * z + Math.sin(a) * 9.5 * z);
    ctx.lineTo(s.x + 13 * cart.face * z + Math.cos(a) * 13 * z, s.y - 34 * z + Math.sin(a) * 13 * z);
  }
  ctx.stroke();
  const flutter = Math.sin(time * 6) * 2.4 * z;
  ctx.fillStyle = '#d84b35';
  ctx.beginPath();
  ctx.moveTo(s.x, s.y - 92 * z);
  ctx.lineTo(s.x - 22 * cart.face * z, s.y - 87 * z + flutter);
  ctx.lineTo(s.x, s.y - 81 * z);
  ctx.closePath(); ctx.fill();
  // Hull with plank lines, a mail crate and a stern lantern.
  ctx.fillStyle = '#8a5a30';
  ctx.fillRect(s.x - 34 * z, s.y - 16 * z, 68 * z, 13 * z);
  ctx.fillStyle = '#6b4222';
  ctx.fillRect(s.x - 34 * z, s.y - 5 * z, 68 * z, 5 * z);
  ctx.strokeStyle = 'rgba(74,50,32,0.6)';
  ctx.lineWidth = 1.6 * z;
  ctx.beginPath();
  ctx.moveTo(s.x - 34 * z, s.y - 10 * z); ctx.lineTo(s.x + 34 * z, s.y - 10 * z);
  ctx.stroke();
  ctx.fillStyle = '#9c6b30';
  ctx.fillRect(s.x - 30 * cart.face * z - 8 * z, s.y - 28 * z, 16 * z, 12 * z);
  ctx.strokeStyle = '#6b4222';
  ctx.strokeRect(s.x - 30 * cart.face * z - 8 * z, s.y - 28 * z, 16 * z, 12 * z);
  const lampX = s.x - 36 * cart.face * z;
  const lampGlow = ctx.createRadialGradient(lampX, s.y - 24 * z, 2 * z, lampX, s.y - 24 * z, 18 * z);
  lampGlow.addColorStop(0, 'rgba(255,214,110,0.55)');
  lampGlow.addColorStop(1, 'rgba(255,214,110,0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath(); ctx.arc(lampX, s.y - 24 * z, 18 * z, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9a0';
  ctx.beginPath(); ctx.arc(lampX, s.y - 24 * z, 3.8 * z, 0, Math.PI * 2); ctx.fill();
  for (const wx of [-24, 24]) {
    ctx.strokeStyle = '#4a3220';
    ctx.lineWidth = 4 * z;
    ctx.beginPath(); ctx.arc(s.x + wx * z, s.y + 2 * z, 10 * z, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2 * z;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = cart.walkPhase * 2 + i * Math.PI / 3;
      ctx.moveTo(s.x + wx * z - Math.cos(a) * 9 * z, s.y + 2 * z - Math.sin(a) * 9 * z);
      ctx.lineTo(s.x + wx * z + Math.cos(a) * 9 * z, s.y + 2 * z + Math.sin(a) * 9 * z);
    }
    ctx.stroke();
    ctx.fillStyle = '#6b4222';
    ctx.beginPath(); ctx.arc(s.x + wx * z, s.y + 2 * z, 3 * z, 0, Math.PI * 2); ctx.fill();
  }
  if (withDriver) {
    // The seated driver gets the same treatment as the walking
    // messenger: shaded coat side, outline, red scarf and straw hat —
    // he used to stay a flat blue block while his walking self was lit.
    ctx.fillStyle = '#2f6fb2';
    ctx.fillRect(s.x - 8 * z, s.y - 38 * z, 16 * z, 20 * z);
    ctx.fillStyle = 'rgba(18,48,86,0.45)';
    ctx.fillRect(s.x + 3 * z, s.y - 38 * z, 5 * z, 20 * z);
    ctx.strokeStyle = 'rgba(16,36,64,0.65)';
    ctx.lineWidth = 1.4 * z;
    ctx.strokeRect(s.x - 8 * z, s.y - 38 * z, 16 * z, 20 * z);
    ctx.fillStyle = '#d84b35';
    ctx.fillRect(s.x - 8 * z, s.y - 41 * z, 16 * z, 4.4 * z);
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath(); ctx.arc(s.x, s.y - 45 * z, 7.5 * z, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8b13a';
    ctx.fillRect(s.x - 8.5 * z, s.y - 52 * z, 17 * z, 5 * z);
    ctx.fillRect(s.x - 3.4 * z, s.y - 57 * z, 9.5 * z, 5.5 * z);
    ctx.fillStyle = '#c94f38';
    ctx.fillRect(s.x - 3.4 * z, s.y - 53 * z, 9.5 * z, 2.4 * z);
  }
}
