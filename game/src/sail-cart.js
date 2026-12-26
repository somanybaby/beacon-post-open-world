// sail-cart.js — the wind sail cart: the vehicle that crosses the island.
// Design intent: the cart is much faster than walking but only truly fast
// on roads and open flat ground; forest, rock and snow choke it. That one
// rule makes the road network matter and route choice a real system.

import { terrainAt, CART_TERRAIN_SPEED } from './world-island.js';
import { stepBody } from './player-on-foot.js';
import { ROADS, distanceToSegment } from './roads-and-routes.js';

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
  const z = cam.zoom, ink = Math.max(1.1, 1.8 * z);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20,30,16,0.3)';
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 4 * z, 36 * z, 9 * z, 0, 0, Math.PI * 2); ctx.fill();
  if (cart.dust > 0.1) {
    // Trail direction opposes the cart's true movement heading. When vy is ~0
    // on a diagonal road (e.g. deterministic drive shot), align with the road
    // tangent so puffs and streaks follow the road surface behind the rear wheel.
    let hx = cart.vx || 0, hy = cart.vy || 0;
    const spd = Math.hypot(hx, hy);
    if (spd > 10) { hx /= spd; hy /= spd; }
    else { hx = cart.face || 1; hy = 0; }
    if (Math.abs(hy) < 0.05) {
      let bestD = 42, rtx = 0, rty = 0;
      for (const line of ROADS) {
        for (let i = 0; i + 1 < line.length; i++) {
          const [ax, ay] = line[i], [bx2, by2] = line[i + 1];
          const d = distanceToSegment(cart.x, cart.y, ax, ay, bx2, by2);
          if (d < bestD) {
            const ddx = bx2 - ax, ddy = by2 - ay, len = Math.hypot(ddx, ddy) || 1;
            const uux = ddx / len, uuy = ddy / len;
            if (Math.abs(uux) > 0.35) {
              bestD = d;
              const sign = (uux * (hx || cart.face || 1)) >= 0 ? 1 : -1;
              rtx = uux * sign; rty = uuy * sign;
            }
          }
        }
      }
      if (rtx || rty) { hx = rtx; hy = rty; }
    }
    const bx = -hx, by = -hy;
    const px = -by, py = bx;
    const rearX = s.x + (Math.abs(bx) > 0.2 ? -cart.face * 24 : bx * 24) * z;
    const rearY = s.y + 8 * z;
    for (let i = 0; i < 6; i++) {
      const fade = 1 - i * 0.12, dist = (6 + i * 18) * z, wob = (i % 2 ? 1 : -1) * 2.2 * z;
      const dx = rearX + bx * dist + px * wob, dy = rearY + by * dist + py * wob - i * 0.8 * z;
      const r = (6.5 + i * 2.5) * z;
      ctx.fillStyle = 'rgba(148,104,54,' + (0.34 * cart.dust * fade) + ')'; ctx.beginPath(); ctx.arc(dx, dy + 2.5 * z, r * 0.92, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(252,243,218,' + (0.72 * cart.dust * fade) + ')'; ctx.beginPath(); ctx.arc(dx, dy - 1 * z, r, 0, Math.PI * 2); ctx.fill();
      const gdist = (4 + i * 14) * z, gwob = ((i % 3) - 1) * 4.2 * z;
      ctx.fillStyle = 'rgba(146,82,42,' + (0.75 * cart.dust * fade) + ')';
      ctx.beginPath(); ctx.arc(rearX + bx * gdist + px * gwob, rearY + by * gdist + py * gwob, (1.8 + (i % 2) * 0.9) * z, 0, Math.PI * 2); ctx.fill();
    }
    for (const [oy, len, lw] of [[-86, 56, 2.0], [-62, 68, 1.6], [-38, 52, 1.2]]) {
      const wx0 = s.x + bx * 14 * z, wy0 = s.y + oy * z + by * 14 * z;
      const wmx = wx0 + bx * len * 0.5 * z + px * (-3.5 * z), wmy = wy0 + by * len * 0.5 * z + py * (-3.5 * z);
      const wx1 = wx0 + bx * len * z + px * (1.5 * z), wy1 = wy0 + by * len * z + py * (1.5 * z);
      ctx.strokeStyle = 'rgba(255,250,235,' + (0.62 * cart.dust) + ')'; ctx.lineWidth = lw * z;
      ctx.beginPath(); ctx.moveTo(wx0, wy0); ctx.quadraticCurveTo(wmx, wmy, wx1, wy1); ctx.stroke();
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
  ctx.strokeStyle = '#2b2218';
  ctx.lineWidth = ink;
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
  const prowX = s.x + 48 * cart.face * z, prowY = s.y - 19 * z;
  ctx.strokeStyle = '#2b2218'; ctx.lineWidth = 4.2 * z; ctx.beginPath(); ctx.moveTo(s.x + 30 * cart.face * z, s.y - 11 * z); ctx.lineTo(prowX, prowY); ctx.stroke();
  ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 2.4 * z; ctx.stroke();
  ctx.strokeStyle = 'rgba(68,48,30,0.65)'; ctx.lineWidth = 1.3 * z; ctx.beginPath(); ctx.moveTo(s.x, s.y - 91 * z); ctx.lineTo(prowX, prowY); ctx.stroke();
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
  ctx.strokeStyle = '#2b2218'; ctx.lineWidth = ink; ctx.strokeRect(s.x - 34 * z, s.y - 16 * z, 68 * z, 16 * z);
  const cx = s.x - 30 * cart.face * z - 8 * z;
  ctx.fillStyle = '#9c6b30'; ctx.fillRect(cx, s.y - 28 * z, 16 * z, 12 * z);
  ctx.fillStyle = '#4a3220'; ctx.fillRect(cx + 6.5 * z, s.y - 28 * z, 3 * z, 12 * z);
  ctx.strokeStyle = '#2b2218'; ctx.strokeRect(cx, s.y - 28 * z, 16 * z, 12 * z);
  ctx.fillStyle = '#ffd94d'; ctx.fillRect(cx + 6.5 * z, s.y - 23 * z, 3 * z, 2.8 * z);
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
    ctx.strokeStyle = '#2b2218'; ctx.lineWidth = ink; ctx.stroke();
    ctx.fillStyle = '#e8b13a';
    ctx.fillRect(s.x - 8.5 * z, s.y - 52 * z, 17 * z, 5 * z);
    ctx.fillRect(s.x - 3.4 * z, s.y - 57 * z, 9.5 * z, 5.5 * z);
    ctx.fillStyle = '#c94f38';
    ctx.fillRect(s.x - 3.4 * z, s.y - 53 * z, 9.5 * z, 2.4 * z);
    ctx.strokeStyle = '#2b2218'; ctx.lineWidth = ink; ctx.strokeRect(s.x - 8.5 * z, s.y - 52 * z, 17 * z, 5 * z); ctx.strokeRect(s.x - 3.4 * z, s.y - 57 * z, 9.5 * z, 5.5 * z);
  }
  ctx.restore();
}
