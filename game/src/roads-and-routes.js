// roads-and-routes.js — the dirt road network: the routes a player chooses.
// Design intent: every beacon is reachable by a safe long road, and most
// also by a rough short cut over slow ground, so route choice is a real
// decision (fast road in the cart, slow shortcut on foot).

// Road polylines in world coordinates. Villages and beacons sit on them.
export const ROADS = [
  // West coast road: harbour village up to the west beacon.
  [[1500, 4300], [1250, 3750], [1050, 3300], [1000, 3050]],
  // Hero ridge road: harbour village east past the snow peak viewpoint.
  [[1500, 4300], [1750, 3600], [1800, 3000], [2150, 2500], [2600, 2450]],
  // Spine road: ridge to the middle windmill village.
  [[2600, 2450], [3100, 2600], [3600, 2800]],
  // North road: windmill village up to the snow beacon.
  [[3600, 2800], [3650, 2000], [3750, 1300], [3850, 850]],
  // Lake road: windmill village to the lake town and its tower.
  [[3600, 2800], [4000, 3050], [4350, 3250], [4800, 3400]],
  // East road: lake town across the desert to the east beacon.
  [[4800, 3400], [5600, 2900], [6200, 2400], [6650, 2050]],
  // South road: lake town down to the south beacon.
  [[4800, 3400], [4700, 4100], [4550, 4750]],
  // Ember road: south beacon east to the volcano beacon.
  [[4550, 4750], [5400, 4800], [6250, 4450]],
  // Volcano link: east beacon down to the volcano beacon.
  [[6650, 2050], [6700, 3300], [6250, 4450]],
];

export function distanceToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const len2 = vx * vx + vy * vy || 1;
  let t = ((px - ax) * vx + (py - ay) * vy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + vx * t;
  const cy = ay + vy * t;
  return Math.hypot(px - cx, py - cy);
}

export function nearestRoadPoint(x, y) {
  let best = null;
  let bestD = Infinity;
  for (const line of ROADS) {
    for (let i = 0; i + 1 < line.length; i++) {
      const ax = line[i][0], ay = line[i][1], bx = line[i + 1][0], by = line[i + 1][1];
      const vx = bx - ax, vy = by - ay;
      const len2 = vx * vx + vy * vy || 1;
      let t = ((x - ax) * vx + (y - ay) * vy) / len2;
      t = Math.max(0, Math.min(1, t));
      const cx = ax + vx * t, cy = ay + vy * t;
      const d = Math.hypot(x - cx, y - cy);
      if (d < bestD) { bestD = d; best = { x: cx, y: cy, d }; }
    }
  }
  return best;
}

function traceRoad(ctx, cam, line, off) {
  const n = line.length;
  const seg = (i) => {
    const dx = line[i + 1][0] - line[i][0], dy = line[i + 1][1] - line[i][1];
    const len = Math.hypot(dx, dy) || 1;
    return { ux: dx / len, uy: dy / len, nx: -dy / len, ny: dx / len, len };
  };
  const s0 = seg(0), p0 = cam.toScreen(line[0][0] + s0.nx * off, line[0][1] + s0.ny * off);
  ctx.moveTo(p0.x, p0.y);
  for (let i = 1; i + 1 < n; i++) {
    const a = seg(i - 1), b = seg(i), [vx, vy] = line[i];
    const r1 = Math.min(95, 0.35 * a.len), r2 = Math.min(95, 0.35 * b.len);
    const d = Math.max(0.5, 1 + a.nx * b.nx + a.ny * b.ny);
    const pa = cam.toScreen(vx - a.ux * r1 + a.nx * off, vy - a.uy * r1 + a.ny * off);
    const pc = cam.toScreen(vx + (a.nx + b.nx) / d * off, vy + (a.ny + b.ny) / d * off);
    const pb = cam.toScreen(vx + b.ux * r2 + b.nx * off, vy + b.uy * r2 + b.ny * off);
    ctx.lineTo(pa.x, pa.y); ctx.quadraticCurveTo(pc.x, pc.y, pb.x, pb.y);
  }
  const sl = seg(n - 2), pn = cam.toScreen(line[n - 1][0] + sl.nx * off, line[n - 1][1] + sl.ny * off);
  ctx.lineTo(pn.x, pn.y);
}

export function drawRoads(ctx, cam) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cc844c';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const z = cam.zoom;
  const passes = [
    { w: 78, c: 'rgba(142,88,46,0.30)' },
    { w: 62, c: 'rgba(62,42,24,0.68)' },
    { w: 57, c: '#9a5f36' },
    { w: 46, c: '#cc844c' },
  ];
  for (const pass of passes) {
    ctx.strokeStyle = pass.c;
    ctx.lineWidth = pass.w * z;
    ctx.beginPath();
    for (const line of ROADS) traceRoad(ctx, cam, line, 0);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(116,74,38,0.52)';
  ctx.lineWidth = 3.0 * z;
  for (const off of [-11, 11]) {
    ctx.beginPath();
    for (const line of ROADS) traceRoad(ctx, cam, line, off);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,240,205,0.42)';
  ctx.lineWidth = 2.4 * z;
  ctx.setLineDash([16 * z, 30 * z]);
  ctx.beginPath();
  for (const line of ROADS) traceRoad(ctx, cam, line, 0);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

// Road furniture, placed by walking each polyline at a fixed stride:
// edge stones most strides, a lamp post every third. The roads stop
// being bare ribbons — they read as kept routes across the island, and
// the lamps give the eye a rhythm to follow toward the next beacon.
export function drawRoadDressing(ctx, cam) {
  const view = cam.viewRect();
  const z = cam.zoom;
  ctx.textAlign = 'center';
  ROADS.forEach((line, ri) => {
    let carry = (ri * 170) % 430;
    let step = ri;
    for (let i = 0; i + 1 < line.length; i++) {
      const ax = line[i][0], ay = line[i][1], bx = line[i + 1][0], by = line[i + 1][1];
      const dx = bx - ax, dy = by - ay;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len, uy = dy / len;
      for (let d = 430 - carry; d < len; d += 430) {
        step++;
        const side = step % 2 ? 1 : -1;
        const px = ax + ux * d - uy * 54 * side;
        const py = ay + uy * d + ux * 54 * side;
        if (px < view.x - 90 || px > view.x + view.w + 90 || py < view.y - 120 || py > view.y + view.h + 60) continue;
        const s = cam.toScreen(px, py);
        ctx.fillStyle = 'rgba(20,30,16,0.25)';
        ctx.beginPath(); ctx.ellipse(s.x, s.y, 10 * z, 3.4 * z, 0, 0, Math.PI * 2); ctx.fill();
        if (step % 3 === 0) {
          // Lamp post: pole, cap, and a warm pool of light.
          const glow = ctx.createRadialGradient(s.x, s.y - 44 * z, 2 * z, s.x, s.y - 44 * z, 30 * z);
          glow.addColorStop(0, 'rgba(255,214,110,0.5)');
          glow.addColorStop(1, 'rgba(255,214,110,0)');
          ctx.fillStyle = glow;
          ctx.beginPath(); ctx.arc(s.x, s.y - 44 * z, 30 * z, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#6b5138';
          ctx.fillRect(s.x - 2.8 * z, s.y - 46 * z, 5.6 * z, 46 * z);
          ctx.fillStyle = '#4a3a28';
          ctx.fillRect(s.x - 7 * z, s.y - 56 * z, 14 * z, 5 * z);
          ctx.fillStyle = '#ffe9a0';
          ctx.beginPath(); ctx.arc(s.x, s.y - 45 * z, 5.5 * z, 0, Math.PI * 2); ctx.fill();
        } else {
          // A pair of edge stones, one weathered lighter.
          ctx.fillStyle = '#8d8578';
          ctx.beginPath(); ctx.ellipse(s.x - 6 * z, s.y - 3 * z, 7 * z, 5 * z, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#a39a8a';
          ctx.beginPath(); ctx.ellipse(s.x + 6 * z, s.y - 2 * z, 5.5 * z, 4 * z, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
      carry = (carry + len) % 430;
    }
  });
}
