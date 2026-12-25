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

function buildCurvedRoad(line, roadIndex) {
  const out = [], n = line.length;
  const pins = [[1790, 3150], [5550, 2935], [4350, 3250]];
  const nearPin = (x, y) => Math.min(1, ...pins.map(([px, py]) => Math.max(0, (Math.hypot(x - px, y - py) - 45) / 175)));
  for (let i = 0; i + 1 < n; i++) {
    const p0 = line[Math.max(0, i - 1)], p1 = line[i], p2 = line[i + 1], p3 = line[Math.min(n - 1, i + 2)];
    const segLen = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
    const steps = Math.max(10, Math.ceil(segLen / 55));
    const nx = -(p2[1] - p1[1]) / segLen, ny = (p2[0] - p1[0]) / segLen;
    const amp = segLen > 380 ? Math.min(24, segLen * 0.028) * (((roadIndex * 7 + i * 3) % 2 === 0) ? 1 : -1) : 0;
    const freq = segLen > 850 ? 2 : 1;
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      let x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      let y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      if (amp) { const w = Math.sin(t * Math.PI * freq) * Math.sin(t * Math.PI) * amp * nearPin(x, y); x += nx * w; y += ny * w; }
      out.push([x, y]);
    }
  }
  out.push(line[n - 1]);
  return out;
}

export const CURVED_ROADS = ROADS.map((line, idx) => buildCurvedRoad(line, idx));

export function distanceToCurvedRoad(x, y) {
  let best = Infinity;
  for (const line of CURVED_ROADS) {
    for (let i = 0; i + 1 < line.length; i++) best = Math.min(best, distanceToSegment(x, y, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]));
  }
  return best;
}

export function drawRoads(ctx, cam) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const z = cam.zoom;
  const traceRoads = () => {
    ctx.beginPath();
    for (const line of CURVED_ROADS) {
      line.forEach((p, i) => {
        const s = cam.toScreen(p[0], p[1]);
        if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y);
      });
    }
    ctx.stroke();
  };
  ctx.strokeStyle = 'rgba(116,96,46,0.22)'; ctx.lineWidth = 30 * z; traceRoads();
  ctx.save(); ctx.translate(1.8 * z, 1.8 * z);
  ctx.strokeStyle = 'rgba(26,48,28,0.24)'; ctx.lineWidth = 24 * z; traceRoads();
  ctx.restore();
  ctx.strokeStyle = '#634c29'; ctx.lineWidth = 23.2 * z; traceRoads();
  ctx.strokeStyle = '#d79058'; ctx.lineWidth = 19.6 * z; traceRoads();
  ctx.save(); ctx.translate(-2.4 * z, -1.8 * z);
  ctx.strokeStyle = 'rgba(248,210,152,0.36)'; ctx.lineWidth = 6.2 * z; traceRoads();
  ctx.restore();
  ctx.save(); ctx.translate(2.6 * z, 2.0 * z);
  ctx.strokeStyle = 'rgba(158,92,46,0.32)'; ctx.lineWidth = 4.4 * z; traceRoads();
  ctx.restore();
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
  CURVED_ROADS.forEach((line, ri) => {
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
        const px = ax + ux * d - uy * 27 * side;
        const py = ay + uy * d + ux * 27 * side;
        if (Math.hypot(px - 4350, py - 3250) < 540) continue;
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
          // A pair of edge stones in the cool slate rock palette.
          ctx.fillStyle = '#467065';
          ctx.beginPath(); ctx.ellipse(s.x - 6 * z, s.y - 3 * z, 7 * z, 5 * z, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#92b097';
          ctx.beginPath(); ctx.ellipse(s.x + 6 * z, s.y - 2 * z, 5.5 * z, 4 * z, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
      carry = (carry + len) % 430;
    }
  });
}
