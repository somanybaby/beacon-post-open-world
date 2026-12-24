// player-on-foot.js — the messenger on foot: walking, terrain, drawing.
// Design intent: walking works everywhere except open water, but ground
// matters — sand and snow drag, roads fly. The little figure has a satchel,
// a bob while walking and a soft shadow, so movement feels weighted.

import { terrainAt, TERRAIN_SPEED, WORLD_W, WORLD_H } from './world-island.js';

export function createPlayer(x, y) {
  return { x, y, vx: 0, vy: 0, face: 1, walkPhase: 0, steps: 0, mode: 'foot' };
}

export function moveOnFoot(player, input, dt, seed) {
  const speedBase = 185;
  const t = terrainAt(player.x, player.y, seed);
  const factor = TERRAIN_SPEED[t] || 1;
  const wantX = input.x * speedBase * factor;
  const wantY = input.y * speedBase * factor;
  const ease = Math.min(1, dt * 9);
  player.vx += (wantX - player.vx) * ease;
  player.vy += (wantY - player.vy) * ease;
  stepBody(player, dt, seed);
  if (Math.abs(player.vx) > 12) player.face = player.vx > 0 ? 1 : -1;
  return t;
}

export function stepBody(body, dt, seed) {
  const nx = body.x + body.vx * dt;
  const ny = body.y + body.vy * dt;
  // Water blocks the body axis by axis, so you can slide along a shore.
  if (terrainAt(nx, body.y, seed) !== 'water') body.x = nx;
  if (terrainAt(body.x, ny, seed) !== 'water') body.y = ny;
  body.x = Math.max(50, Math.min(WORLD_W - 50, body.x));
  body.y = Math.max(50, Math.min(WORLD_H - 50, body.y));
  const moved = Math.hypot(body.vx, body.vy) * dt;
  body.steps = (body.steps || 0) + moved / 26;
  body.walkPhase = (body.walkPhase || 0) + moved * 0.055;
}

export function drawPlayer(ctx, cam, player) {
  const s = cam.toScreen(player.x, player.y);
  const z = cam.zoom;
  const bob = Math.sin(player.walkPhase) * 3 * z;
  ctx.fillStyle = 'rgba(20,30,16,0.3)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y, 15 * z, 5 * z, 0, 0, Math.PI * 2); ctx.fill();
  // Legs, coat, head, and the red messenger satchel.
  ctx.strokeStyle = '#3c3a55';
  ctx.lineWidth = 5 * z;
  ctx.beginPath();
  ctx.moveTo(s.x, s.y - 16 * z + bob);
  ctx.lineTo(s.x - 7 * z, s.y - 1 * z + Math.sin(player.walkPhase) * 3 * z);
  ctx.moveTo(s.x, s.y - 16 * z + bob);
  ctx.lineTo(s.x + 7 * z, s.y - 1 * z - Math.sin(player.walkPhase) * 3 * z);
  ctx.stroke();
  ctx.fillStyle = '#2f6fb2';
  ctx.fillRect(s.x - 10 * z, s.y - 36 * z + bob, 20 * z, 22 * z);
  ctx.fillStyle = '#d84b35';
  ctx.fillRect(s.x + (player.face > 0 ? 2 : -15) * z, s.y - 28 * z + bob, 13 * z, 12 * z);
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(s.x, s.y - 44 * z + bob, 8.5 * z, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b13a';
  ctx.fillRect(s.x - 10 * z, s.y - 54 * z + bob, 20 * z, 6 * z);
  ctx.fillRect(s.x - 4 * z, s.y - 60 * z + bob, 12 * z, 7 * z);
}
