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

export function drawRoads(ctx, cam) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pass of [{ w: 58, c: '#8a6b42' }, { w: 46, c: '#b08d57' }, { w: 6, c: '#c9a86a' }]) {
    ctx.strokeStyle = pass.c;
    ctx.lineWidth = pass.w * cam.zoom;
    ctx.beginPath();
    for (const line of ROADS) {
      line.forEach((p, i) => {
        const s = cam.toScreen(p[0], p[1]);
        if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y);
      });
    }
    ctx.stroke();
  }
  ctx.restore();
}
