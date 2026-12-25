// landmarks.js — the places that pull you forward: 5 beacons plus set pieces.
// Design intent: landmarks are tall sprites with shadows, drawn after the
// ground and sorted by depth, so a beacon or the volcano reads from far
// away and gives the camera something to frame. Lit beacons throw a beam
// of light into the sky — the reward you can see across the island.

export const BEACONS = [
  { id: 'west', name: 'West Beacon', x: 1000, y: 3050, zone: 'the west coast' },
  { id: 'snow', name: 'Snow Beacon', x: 3850, y: 850, zone: 'the snow cap' },
  { id: 'east', name: 'East Beacon', x: 6650, y: 2050, zone: 'the desert dunes' },
  { id: 'lake', name: 'Lake Beacon', x: 4550, y: 4750, zone: 'the south shore' },
  { id: 'ember', name: 'Ember Beacon', x: 6250, y: 4450, zone: 'the ember rocks' },
];

export const VILLAGES = [
  { name: 'Harbour Village', x: 1500, y: 4300, houses: 6 },
  { name: 'Windmill Village', x: 3600, y: 2800, houses: 5 },
  { name: 'Lake Town', x: 4800, y: 3400, houses: 5 },
];

export const SET_PIECES = [
  { kind: 'peak', name: 'Snow Peak', x: 2150, y: 2250 },
  { kind: 'volcano', name: 'Old Volcano', x: 2850, y: 2300 },
  { kind: 'windmill', name: 'Windmill Village', x: 3600, y: 2800 },
  { kind: 'tower', name: 'Lake Tower', x: 4350, y: 3250 },
];

export function drawShadow(ctx, cam, x, y, w) {
  const s = cam.toScreen(x, y), z = cam.zoom;
  ctx.fillStyle = 'rgba(12,42,30,0.22)';
  ctx.beginPath();
  ctx.ellipse(s.x + w * 0.24 * z, s.y + w * 0.08 * z, w * 1.05 * z, w * 0.30 * z, 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(8,32,22,0.20)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + z, w * 0.62 * z, w * 0.19 * z, 0, 0, Math.PI * 2); ctx.fill();
}

// Oblique inked 3D cottage shared by villages, the farmstead, and beacon yards:
// consistent top-left light, two-plane pitched roof with ridge & tile/eave shading,
// timber-framed plaster walls, stepped door, cross-mullioned warm windows, chimney
// smoke curl, grounded contact shadow, and small cottage dressing.
function drawCottage(ctx, cam, wx, wy, o) {
  const s = cam.toScreen(wx, wy), z = cam.zoom;
  const INK = '#0e2820', inkW = Math.max(0.9, 1.3 * z), thinW = Math.max(0.65, 0.95 * z);
  const hw = o.w * 0.5 * z, wallH = o.h * z, sideW = o.w * 0.28 * z, frontW = o.w * z - sideW;
  const lift = sideW * 0.24, roofH = o.h * 0.84 * z;
  const xL = s.x - hw, xM = s.x + hw - sideW, xR = s.x + hw;
  const yB = s.y, yT = yB - wallH, yRB = yB - lift, yRT = yT - lift;
  const rLx = xL + frontW * 0.22, rRx = xM - frontW * 0.04, rY = yT - roofH;
  const ovL = 5.5 * z, ovF = 2.4 * z, ovR = 5.0 * z;
  const eFLx = xL - ovL, eFLy = yT + ovF, eFMx = xM + ovL * 0.45, eFMy = yT + ovF;
  const eBRx = xR + ovR, eBRy = yRT + ovF * 0.7;
  const doorFrac = o.twoWin ? 0.44 : 0.58, doorW = frontW * (o.twoWin ? 0.22 : 0.27);
  const doorH = wallH * 0.58, doorX = xL + frontW * doorFrac, doorCX = doorX + doorW * 0.5;
  const poly = (pts, fill) => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => { if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  };
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // Directional lower-right cast shadow + tight ground contact occlusion seam.
  const shX = o.w * 0.34 * z, shY = o.h * 0.33 * z;
  poly([[xL + 2 * z, yB], [xM, yB], [xR, yRB], [xR + shX, yRB + shY], [xM + shX * 0.85, yB + shY], [xL + shX * 0.5, yB + shY * 0.62]], 'rgba(12,42,30,0.23)');
  ctx.strokeStyle = 'rgba(8,32,22,0.34)'; ctx.lineWidth = Math.max(1.8, 3.3 * z);
  ctx.beginPath(); ctx.moveTo(xL - z, yB + 0.8 * z); ctx.lineTo(xM + 0.5 * z, yB + 0.8 * z); ctx.lineTo(xR + z, yRB + 0.8 * z); ctx.stroke();
  // Path stones leading out from the doorstep.
  for (let i = 0; i < (o.stones || 0); i++) {
    const sx = doorCX + (i % 2 ? 2.2 : -1.4) * z + (o.stoneDrift || 0) * i * z;
    const sy = yB + ((o.stoneStart || 7.8) + (o.stoneStep || 8.2) * i) * z;
    ctx.fillStyle = '#aeb9a4'; ctx.strokeStyle = 'rgba(14,40,32,0.58)'; ctx.lineWidth = thinW * 0.85;
    ctx.beginPath(); ctx.ellipse(sx, sy, (5.8 - i * 0.3) * z, (2.6 - i * 0.12) * z, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // Front lit plaster wall, shaded right putty wall, stone plinth, & eave shadow.
  const plH = Math.max(2.6 * z, wallH * 0.14);
  ctx.fillStyle = o.wallLit || '#f2e6c6'; ctx.fillRect(xL, yT, frontW, wallH);
  ctx.fillStyle = '#b9be9f'; ctx.fillRect(xL, yB - plH, frontW, plH);
  poly([[xM, yT], [xR, yRT], [xR, yRB], [xM, yB]], '#a7ae95');
  poly([[xM, yB - plH], [xR, yRB - plH], [xR, yRB], [xM, yB]], '#798b7e');
  ctx.fillStyle = 'rgba(14,42,34,0.22)'; ctx.fillRect(xL, yT, frontW, 4.6 * z);
  poly([[xM, yT], [xR, yRT], [xR, yRT + 4.4 * z], [xM, yT + 4.6 * z]], 'rgba(14,42,34,0.22)');
  // Timber framing lines (posts, beams, and shaded side diagonal brace).
  ctx.strokeStyle = '#624628'; ctx.lineWidth = Math.max(0.75, 1.3 * z);
  ctx.beginPath();
  ctx.moveTo(xL + 1.2 * z, yT); ctx.lineTo(xL + 1.2 * z, yB - plH);
  ctx.moveTo(xM - 1.0 * z, yT); ctx.lineTo(xM - 1.0 * z, yB - plH);
  ctx.moveTo(xL, yT + wallH * 0.22); ctx.lineTo(xM, yT + wallH * 0.22);
  ctx.moveTo(xL, yB - plH); ctx.lineTo(xM, yB - plH);
  for (const pf of (o.twoWin ? [0.38, 0.70] : [0.51])) { ctx.moveTo(xL + frontW * pf, yT + wallH * 0.22); ctx.lineTo(xL + frontW * pf, yB - plH); }
  ctx.stroke();
  ctx.strokeStyle = '#403425'; ctx.lineWidth = Math.max(0.7, 1.15 * z);
  ctx.beginPath();
  ctx.moveTo(xM, yT + wallH * 0.24); ctx.lineTo(xR, yRT + wallH * 0.24);
  ctx.moveTo(xM, yB - plH); ctx.lineTo(xR, yRB - plH);
  ctx.moveTo(xM + 1.2 * z, yT + wallH * 0.25); ctx.lineTo(xR - 1.2 * z, yRB - plH);
  ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = inkW;
  ctx.beginPath();
  ctx.moveTo(xL, yT); ctx.lineTo(xM, yT); ctx.lineTo(xR, yRT); ctx.lineTo(xR, yRB); ctx.lineTo(xM, yB); ctx.lineTo(xL, yB); ctx.closePath();
  ctx.moveTo(xM, yT); ctx.lineTo(xM, yB); ctx.stroke();
  // Door with timber lintel, plank seam, brass knob, and stone step.
  ctx.fillStyle = '#4a321b'; ctx.fillRect(doorX - 1.4 * z, yB - doorH - 2.2 * z, doorW + 2.8 * z, 2.4 * z);
  ctx.fillStyle = '#6b4726'; ctx.fillRect(doorX, yB - doorH, doorW, doorH);
  ctx.fillStyle = 'rgba(20,12,6,0.28)'; ctx.fillRect(doorX, yB - doorH, doorW, 2.5 * z);
  ctx.strokeStyle = INK; ctx.lineWidth = thinW; ctx.strokeRect(doorX, yB - doorH, doorW, doorH);
  ctx.strokeStyle = 'rgba(30,18,8,0.45)'; ctx.beginPath(); ctx.moveTo(doorCX, yB - doorH); ctx.lineTo(doorCX, yB); ctx.stroke();
  ctx.fillStyle = '#ecc552'; ctx.beginPath(); ctx.arc(doorX + doorW * 0.76, yB - doorH * 0.45, Math.max(0.9, 1.3 * z), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#cdd3ba'; ctx.fillRect(doorX - 2.0 * z, yB - 0.8 * z, doorW + 4.0 * z, 2.4 * z);
  ctx.fillStyle = '#788a7d'; ctx.fillRect(doorX - 2.0 * z, yB + 1.5 * z, doorW + 4.0 * z, 2.0 * z);
  ctx.strokeStyle = INK; ctx.lineWidth = thinW * 0.9; ctx.strokeRect(doorX - 2.0 * z, yB - 0.8 * z, doorW + 4.0 * z, 4.3 * z);
  // Warm lit windows with cross muntins, sill, and optional flower box.
  const winH = wallH * 0.35, winY = yT + wallH * 0.30;
  for (const [wf, ww] of (o.twoWin ? [[0.11, 0.21], [0.74, 0.19]] : [[0.14, 0.29]])) {
    const wx0 = xL + frontW * wf, wW = frontW * ww;
    ctx.fillStyle = '#ffd96a'; ctx.fillRect(wx0, winY, wW, winH);
    ctx.fillStyle = '#fff2b0'; ctx.fillRect(wx0 + wW * 0.1, winY + winH * 0.1, wW * 0.45, winH * 0.45);
    ctx.strokeStyle = '#48311b'; ctx.lineWidth = thinW; ctx.strokeRect(wx0, winY, wW, winH);
    ctx.beginPath();
    ctx.moveTo(wx0 + wW * 0.5, winY); ctx.lineTo(wx0 + wW * 0.5, winY + winH);
    ctx.moveTo(wx0, winY + winH * 0.5); ctx.lineTo(wx0 + wW, winY + winH * 0.5); ctx.stroke();
    ctx.fillStyle = '#5a3d22'; ctx.fillRect(wx0 - 1.3 * z, winY + winH, wW + 2.6 * z, 1.9 * z);
    if (o.hasFlower) {
      ctx.fillStyle = '#8b4e30'; ctx.fillRect(wx0 - 1.0 * z, winY + winH + 1.6 * z, wW + 2.0 * z, 3.0 * z);
      ctx.strokeStyle = INK; ctx.lineWidth = thinW * 0.75; ctx.strokeRect(wx0 - 1.0 * z, winY + winH + 1.6 * z, wW + 2.0 * z, 3.0 * z);
      for (let k = 0; k < 3; k++) {
        const fx = wx0 + (0.18 + k * 0.32) * wW, fy = winY + winH + 1.2 * z;
        ctx.fillStyle = '#3b6d36'; ctx.beginPath(); ctx.arc(fx, fy, 1.8 * z, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = k === 1 ? '#ffe066' : '#e0553c'; ctx.beginPath(); ctx.arc(fx, fy - 0.7 * z, 1.1 * z, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // Stacked firewood pile flush along the shaded right wall's ground slope.
  if (o.hasWood) {
    const u0 = 0.14, u1 = 0.86, wpH = 6.4 * z;
    const p0x = xM + sideW * u0, p0y = yB - lift * u0, p1x = xM + sideW * u1, p1y = yB - lift * u1;
    const wpPts = [[p0x, p0y - wpH], [p1x, p1y - wpH], [p1x, p1y], [p0x, p0y]];
    poly(wpPts, '#4e341c');
    for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) {
      const u = u0 + (u1 - u0) * (0.2 + col * 0.3);
      ctx.fillStyle = (row + col) % 2 ? '#d4a766' : '#bd8d4f';
      ctx.beginPath(); ctx.arc(xM + sideW * u, yB - lift * u - (1.7 + row * 2.5) * z, Math.max(1.0, 1.45 * z), 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = INK; ctx.lineWidth = thinW * 0.85;
    ctx.beginPath(); wpPts.forEach(([px, py], i) => { if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = '#3c2917'; ctx.lineWidth = Math.max(1.2, 2.0 * z);
    ctx.beginPath(); ctx.moveTo(p0x - 0.8 * z, p0y - wpH - 0.5 * z); ctx.lineTo(p1x + 0.8 * z, p1y - wpH - 0.5 * z); ctx.stroke();
  }
  // Stone chimney with stepped cap & soft continuous smoke curl.
  const chW = Math.max(6.5, o.w * 0.13) * z, chX = o.chLeft ? rLx + chW * 0.35 : rRx - chW * 1.4;
  const chY = rY - Math.max(5.5 * z, roofH * 0.28), chH = roofH * 0.75;
  ctx.fillStyle = '#a4ab94'; ctx.fillRect(chX, chY, chW, chH);
  ctx.fillStyle = '#5c746a'; ctx.fillRect(chX + chW * 0.56, chY, chW * 0.44, chH);
  ctx.strokeStyle = INK; ctx.lineWidth = thinW; ctx.strokeRect(chX, chY, chW, chH);
  ctx.fillStyle = '#b9bfa8'; ctx.fillRect(chX - 1.3 * z, chY - 2.4 * z, chW + 2.6 * z, 2.8 * z);
  ctx.strokeRect(chX - 1.3 * z, chY - 2.4 * z, chW + 2.6 * z, 2.8 * z);
  const ph = ((o.time || 0) * 0.2 + (o.seed || 0) * 0.37) % 1;
  for (let k = 0; k < 4; k++) {
    const t = (ph + k * 0.25) % 1;
    ctx.fillStyle = 'rgba(246,242,226,' + (Math.sin(t * Math.PI) * 0.40) + ')';
    ctx.beginPath();
    ctx.arc(chX + chW * 0.5 + (2.0 + t * 14 + Math.sin(t * 5.2) * 1.8) * z, chY - (3.0 + t * 20) * z, (2.6 + t * 3.8) * z, 0, Math.PI * 2);
    ctx.fill();
  }
  // Two-plane pitched roof: sunlit front-left plane + shaded right hip plane.
  const lerp = (a, b, t) => a + (b - a) * t;
  poly([[eFLx, eFLy], [rLx, rY], [rRx, rY], [eFMx, eFMy]], o.roofLit);
  poly([[rLx, rY], [rRx, rY], [lerp(rRx, eFMx, 0.35), lerp(rY, eFMy, 0.35)], [lerp(rLx, eFLx, 0.35), lerp(rY, eFLy, 0.35)]], 'rgba(255,244,204,0.15)');
  poly([[lerp(rLx, eFLx, 0.78), lerp(rY, eFLy, 0.78)], [lerp(rRx, eFMx, 0.78), lerp(rY, eFMy, 0.78)], [eFMx, eFMy], [eFLx, eFLy]], 'rgba(14,34,28,0.22)');
  poly([[rRx, rY], [eBRx, eBRy], [eFMx, eFMy]], o.roofShade);
  poly([[lerp(rRx, eFMx, 0.76), lerp(rY, eFMy, 0.76)], [lerp(rRx, eBRx, 0.76), lerp(rY, eBRy, 0.76)], [eBRx, eBRy], [eFMx, eFMy]], 'rgba(10,28,24,0.24)');
  // Shingle/tile courses + staggered tile seams on both planes.
  ctx.strokeStyle = 'rgba(14,34,28,0.23)'; ctx.lineWidth = thinW * 0.8;
  const rows = [0, 0.28, 0.54, 0.78, 1];
  ctx.beginPath();
  for (let r = 1; r <= 3; r++) {
    const t = rows[r], t0 = rows[r - 1], lx = lerp(rLx, eFLx, t), rx = lerp(rRx, eFMx, t), cy = lerp(rY, eFLy, t);
    ctx.moveTo(lx, cy); ctx.lineTo(rx, cy); ctx.lineTo(lerp(rRx, eBRx, t), lerp(rY, eBRy, t));
    const n = o.twoWin ? 6 : 4;
    for (let j = 1; j < n; j++) {
      const u = (j + (r % 2 ? 0.35 : -0.15)) / n;
      ctx.moveTo(lerp(lerp(rLx, eFLx, t0), lerp(rRx, eFMx, t0), u), lerp(rY, eFLy, t0)); ctx.lineTo(lerp(lx, rx, u), cy);
    }
  }
  ctx.stroke();
  // Dark eave fascia lip, sunlit ridge/hip highlight, ridge cap, and ink contour.
  ctx.strokeStyle = '#2d251c'; ctx.lineWidth = Math.max(1.2, 2.0 * z);
  ctx.beginPath(); ctx.moveTo(eFLx, eFLy + 0.8 * z); ctx.lineTo(eFMx, eFMy + 0.8 * z); ctx.lineTo(eBRx, eBRy + 0.6 * z); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,244,206,0.48)'; ctx.lineWidth = Math.max(0.9, 1.4 * z);
  ctx.beginPath(); ctx.moveTo(eFLx + 1.5 * z, eFLy - 1.2 * z); ctx.lineTo(rLx + 0.8 * z, rY + 1.4 * z); ctx.lineTo(rRx - z, rY + 1.4 * z); ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = inkW;
  ctx.beginPath();
  ctx.moveTo(eFLx, eFLy); ctx.lineTo(rLx, rY); ctx.lineTo(rRx, rY); ctx.lineTo(eBRx, eBRy); ctx.lineTo(eFMx, eFMy); ctx.closePath();
  ctx.moveTo(rRx, rY); ctx.lineTo(eFMx, eFMy); ctx.stroke();
  ctx.lineWidth = Math.max(1.3, 2.0 * z);
  ctx.beginPath(); ctx.moveTo(rLx - 0.8 * z, rY); ctx.lineTo(rRx + 0.8 * z, rY); ctx.stroke();
  ctx.restore();
}

// Each line carries its target's coordinates: the arrow on a signpost
// must point the way the place actually lies, not alternate by list order.
export const SIGNPOSTS = [
  { x: 1750, y: 3600, lines: [{ t: 'West Beacon', x: 1000, y: 3050 }, { t: 'Harbour Village', x: 1500, y: 4300 }] },
  { x: 2520, y: 2520, lines: [{ t: 'Snow Peak', x: 2150, y: 2250 }, { t: 'Windmill Village', x: 3600, y: 2800 }] },
  { x: 3680, y: 2680, lines: [{ t: 'Snow Beacon', x: 3850, y: 850 }, { t: 'Lake Town', x: 4800, y: 3400 }] },
  { x: 4880, y: 3280, lines: [{ t: 'East Beacon', x: 6650, y: 2050 }, { t: 'Lake Beacon', x: 4550, y: 4750 }] },
  { x: 5480, y: 4720, lines: [{ t: 'Ember Beacon', x: 6250, y: 4450 }, { t: 'Lake Beacon', x: 4550, y: 4750 }] },
];

export function drawSignpost(ctx, cam, sign) {
  const s = cam.toScreen(sign.x, sign.y);
  const z = cam.zoom;
  ctx.textAlign = 'center';
  // Cull by the ground point: the pole is screen-space and reaches up
  // 66px, so a post just below the frame leaked its plates into the
  // bottom edge of screenshots.
  if (s.x < -80 || s.x > cam.w + 80 || s.y < -30 || s.y > cam.h - 30) return;
  ctx.fillStyle = 'rgba(20,30,16,0.3)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y, 12 * z, 4 * z, 0, 0, Math.PI * 2); ctx.fill();
  // The pole is screen-space like the plates it carries: a zoom-scaled
  // pole stopped far below the plates at wide zoom and they floated.
  ctx.fillStyle = '#6b4a2c';
  ctx.fillRect(s.x - 2.5, s.y - 56, 5, 56);
  ctx.fillStyle = '#8a5a30';
  ctx.beginPath(); ctx.arc(s.x, s.y - 58, 4, 0, Math.PI * 2); ctx.fill();
  // Labels are screen-space plates sized to their text: a zoom-scaled
  // wooden plank can never hold a readable name at wide zoom, and the
  // arrow follows the target's real direction from this post. The whole
  // post is a touch smaller than before — at wide zoom it stood taller
  // than the pine trees around it.
  ctx.font = 'bold 11px system-ui, sans-serif';
  sign.lines.forEach((line, i) => {
    const dir = line.x >= sign.x ? 1 : -1;
    const text = dir > 0 ? line.t + ' →' : '← ' + line.t;
    const w = ctx.measureText(text).width + 14;
    const px = dir > 0 ? s.x + 8 : s.x - 8 - w;
    const py = s.y - 53 + i * 22;
    ctx.fillStyle = '#8a5a30';
    ctx.beginPath();
    ctx.roundRect(px, py, w, 17, 3);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.textAlign = 'left';
    ctx.fillText(text, px + 7, py + 12.5);
  });
  ctx.textAlign = 'center';
}

export function drawBirds(ctx, cam, time, seed) {
  const view = cam.viewRect();
  ctx.strokeStyle = 'rgba(30,40,50,0.75)';
  ctx.lineWidth = Math.max(1.2, 2 * cam.zoom);
  for (let i = 0; i < 9; i++) {
    const drift = ((time * (14 + i * 3) + i * 1400) % (view.w + 300)) - 150;
    const bx = view.x + drift;
    const by = view.y + 120 + (i * 173) % Math.max(200, view.h * 0.45) + Math.sin(time * 2 + i) * 12;
    const s = cam.toScreen(bx, by);
    const w = 11 * cam.zoom, flap = Math.sin(time * 9 + i * 2) * 4 * cam.zoom;
    ctx.beginPath();
    ctx.moveTo(s.x - w, s.y - flap);
    ctx.quadraticCurveTo(s.x - w * 0.4, s.y + 3 * cam.zoom, s.x, s.y);
    ctx.quadraticCurveTo(s.x + w * 0.4, s.y + 3 * cam.zoom, s.x + w, s.y - flap);
    ctx.stroke();
  }
}

export function drawBeacon(ctx, cam, beacon, lit, time) {
  const s = cam.toScreen(beacon.x, beacon.y);
  const z = cam.zoom;
  ctx.textAlign = 'center';
  drawShadow(ctx, cam, beacon.x, beacon.y, 50);
  const inkW = Math.max(1.0, 1.35 * z);
  const INK = '#0e2820';
  if (lit) {
    const fl = 0.88 + 0.12 * Math.sin(time * 2.1 + beacon.x), lx = s.x, ly = s.y - 126 * z, dir = beacon.x < 3800 ? 1 : -1;
    const sky = ctx.createRadialGradient(lx, ly - 55 * z, 10 * z, lx, ly - 55 * z, 165 * z);
    sky.addColorStop(0, 'rgba(255,236,154,' + (0.48 * fl) + ')'); sky.addColorStop(0.5, 'rgba(255,220,116,' + (0.18 * fl) + ')'); sky.addColorStop(1, 'rgba(255,212,102,0)');
    ctx.fillStyle = sky; ctx.beginPath(); ctx.arc(lx, ly - 55 * z, 165 * z, 0, Math.PI * 2); ctx.fill();
    const sweep = ctx.createLinearGradient(lx, ly, lx + dir * 305 * z, ly + 72 * z);
    sweep.addColorStop(0, 'rgba(255,242,172,' + (0.76 * fl) + ')'); sweep.addColorStop(0.45, 'rgba(255,224,124,' + (0.40 * fl) + ')'); sweep.addColorStop(1, 'rgba(255,204,96,0)');
    ctx.fillStyle = sweep; ctx.beginPath();
    ctx.moveTo(lx, ly - 8 * z); ctx.lineTo(lx + dir * 305 * z, ly - 28 * z); ctx.lineTo(lx + dir * 248 * z, ly + 136 * z); ctx.lineTo(lx, ly + 9 * z); ctx.closePath(); ctx.fill();
    const rayG = ctx.createLinearGradient(lx, ly, lx + dir * 255 * z, ly + 50 * z);
    rayG.addColorStop(0, 'rgba(255,250,204,' + (0.34 * fl) + ')'); rayG.addColorStop(1, 'rgba(255,240,168,0)');
    ctx.strokeStyle = rayG; ctx.lineWidth = Math.max(0.8, 1.5 * z); ctx.beginPath();
    for (const f of [-0.08, 0.08, 0.24, 0.38]) { ctx.moveTo(lx + dir * 8 * z, ly); ctx.lineTo(lx + dir * 255 * z, ly + f * 240 * z); }
    ctx.stroke();
    const halo = ctx.createRadialGradient(lx, ly, 4 * z, lx, ly, 60 * z);
    halo.addColorStop(0, 'rgba(255,246,192,' + (0.80 * fl) + ')'); halo.addColorStop(0.5, 'rgba(255,220,118,' + (0.26 * fl) + ')'); halo.addColorStop(1, 'rgba(255,218,116,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(lx, ly, 60 * z, 0, Math.PI * 2); ctx.fill();
  }
  // Stepped circular verdigris-slate plinth & tapered cylindrical shaft.
  ctx.strokeStyle = INK; ctx.lineWidth = inkW; ctx.lineJoin = 'round';
  ctx.fillStyle = '#738e83'; ctx.beginPath(); ctx.ellipse(s.x, s.y + z, 31 * z, 9.5 * z, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#92b097'; ctx.beginPath(); ctx.ellipse(s.x, s.y - 4 * z, 26.5 * z, 7.5 * z, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const botW = 24 * z, topW = 15.5 * z, shaftH = 112 * z;
  const shaft = () => {
    ctx.beginPath(); ctx.moveTo(s.x - botW, s.y - 4 * z); ctx.lineTo(s.x - topW, s.y - shaftH);
    ctx.lineTo(s.x + topW, s.y - shaftH); ctx.lineTo(s.x + botW, s.y - 4 * z); ctx.closePath();
  };
  ctx.save(); shaft(); ctx.clip();
  ctx.fillStyle = '#f5eac6'; ctx.fillRect(s.x - botW - 2, s.y - shaftH - 2, botW * 2 + 4, shaftH + 4);
  ctx.fillStyle = '#c94a34';
  for (const [bTop, bBot] of [[90, 72], [58, 40], [26, 10]]) {
    ctx.beginPath();
    ctx.moveTo(s.x - botW - 2, s.y - bTop * z); ctx.quadraticCurveTo(s.x, s.y - (bTop - 3.5) * z, s.x + botW + 2, s.y - bTop * z);
    ctx.lineTo(s.x + botW + 2, s.y - bBot * z); ctx.quadraticCurveTo(s.x, s.y - (bBot - 3.5) * z, s.x - botW - 2, s.y - bBot * z);
    ctx.closePath(); ctx.fill();
  }
  const cyl = ctx.createLinearGradient(s.x - botW, 0, s.x + botW, 0);
  cyl.addColorStop(0, 'rgba(255,250,224,0.34)'); cyl.addColorStop(0.55, 'rgba(0,0,0,0)'); cyl.addColorStop(1, 'rgba(10,34,36,0.38)');
  ctx.fillStyle = cyl; ctx.fillRect(s.x - botW - 2, s.y - shaftH - 2, botW * 2 + 4, shaftH + 4);
  ctx.restore();
  shaft(); ctx.strokeStyle = INK; ctx.lineWidth = inkW; ctx.stroke();
  // Arched doorway & masonry window slits.
  ctx.fillStyle = '#4a3522';
  ctx.beginPath(); ctx.moveTo(s.x - 5.5 * z, s.y - 5 * z); ctx.lineTo(s.x - 5.5 * z, s.y - 19 * z); ctx.arc(s.x, s.y - 19 * z, 5.5 * z, Math.PI, 0); ctx.lineTo(s.x + 5.5 * z, s.y - 5 * z); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#233b36'; ctx.fillRect(s.x - 2.6 * z, s.y - 68 * z, 5.2 * z, 9.5 * z); ctx.fillRect(s.x - 2.2 * z, s.y - 98 * z, 4.4 * z, 8.5 * z);
  // Corbelled flared gallery deck, glazed lantern room, balustrade & domed cupola.
  ctx.fillStyle = '#92b097';
  ctx.beginPath(); ctx.moveTo(s.x - 16 * z, s.y - 110 * z); ctx.lineTo(s.x - 24 * z, s.y - 117 * z); ctx.lineTo(s.x + 24 * z, s.y - 117 * z); ctx.lineTo(s.x + 16 * z, s.y - 110 * z); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = lit ? '#fff098' : '#7d9894'; ctx.fillRect(s.x - 12.5 * z, s.y - 137 * z, 25 * z, 20 * z);
  if (lit) { ctx.fillStyle = '#fffbe0'; ctx.beginPath(); ctx.arc(s.x - z, s.y - 127 * z, 7.5 * z, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = INK; ctx.strokeRect(s.x - 12.5 * z, s.y - 137 * z, 25 * z, 20 * z);
  ctx.beginPath();
  for (const mx of [-5, 5]) { ctx.moveTo(s.x + mx * z, s.y - 137 * z); ctx.lineTo(s.x + mx * z, s.y - 117 * z); }
  for (let i = -3; i <= 3; i++) { ctx.moveTo(s.x + i * 7.2 * z, s.y - 117 * z); ctx.lineTo(s.x + i * 7.2 * z, s.y - 126 * z); }
  ctx.moveTo(s.x - 23 * z, s.y - 126 * z); ctx.lineTo(s.x + 23 * z, s.y - 126 * z); ctx.stroke();
  ctx.fillStyle = '#3f685e';
  ctx.beginPath(); ctx.moveTo(s.x - 15 * z, s.y - 137 * z); ctx.quadraticCurveTo(s.x - 12 * z, s.y - 150 * z, s.x, s.y - 154 * z); ctx.quadraticCurveTo(s.x + 12 * z, s.y - 150 * z, s.x + 15 * z, s.y - 137 * z); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s.x, s.y - 154 * z); ctx.lineTo(s.x, s.y - 162 * z); ctx.stroke();
  ctx.fillStyle = '#e8b948'; ctx.beginPath(); ctx.arc(s.x, s.y - 157 * z, 2.4 * z, 0, Math.PI * 2); ctx.fill();
  if (lit) {
    // Sparkles wheel slowly around a lit lamp — the celebration layer.
    ctx.fillStyle = '#fff6b0';
    for (let i = 0; i < 8; i++) {
      const a = time * 1.4 + i * Math.PI / 4;
      const px = s.x + Math.cos(a) * 30 * z, py = s.y - 122 * z + Math.sin(a) * 18 * z;
      ctx.beginPath(); ctx.arc(px, py, 2.8 * z, 0, Math.PI * 2); ctx.fill();
    }
  }
  drawBeaconYard(ctx, cam, beacon, time);
  drawLabel(ctx, s.x, s.y + Math.max(46, 104 * z), beacon.name + (lit ? ' · LIT' : ''), z);
}

export function drawLabel(ctx, x, y, text, z) {
  ctx.font = 'bold ' + Math.max(11, 15 * z) + 'px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 14;
  // Rounded pill, same family as the HUD panels: the sharp black name
  // rectangles clashed with the rounded chrome everywhere else.
  ctx.fillStyle = 'rgba(243,232,208,0.88)';
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 13, w, 20, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(122,90,42,0.65)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#2e3a34';
  ctx.fillText(text, x, y + 2);
}

export function drawSetPiece(ctx, cam, piece, time) {
  const s = cam.toScreen(piece.x, piece.y);
  const z = cam.zoom;
  drawShadow(ctx, cam, piece.x, piece.y, piece.kind === 'tower' ? 30 : 90);
  const inkW = Math.max(1.0, 1.45 * z);
  const poly = (pts, fill, col) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(s.x + x * z, s.y + y * z); else ctx.lineTo(s.x + x * z, s.y + y * z); });
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = col || '#0a2a24'; ctx.lineWidth = inkW; ctx.lineJoin = 'round'; ctx.stroke();
  };
  if (piece.kind === 'peak') {
    // Multi-peaked chiseled polygonal alpine massif with slate foothills & parchment snow.
    poly([[-198, 12], [-150, -48], [-102, -68], [-58, -12], [-102, 16]], '#467065');
    poly([[-198, 12], [-150, -48], [-126, -30], [-140, 14]], '#92b097');
    poly([[-102, -68], [-58, -12], [-102, 16], [-118, -26]], '#194648');
    poly([[-118, 22], [-78, -28], [-22, -22], [18, 20], [-62, 26]], '#92b097');
    poly([[38, -28], [108, -62], [168, -36], [202, 14], [92, 18]], '#467065');
    poly([[108, -62], [168, -36], [202, 14], [128, -26]], '#194648');
    // West & east snowy shoulder peaks.
    poly([[-148, 8], [-94, -138], [-44, -96], [-40, 12]], '#467065');
    poly([[-148, 8], [-94, -138], [-82, -68], [-100, 10]], '#92b097');
    poly([[-122, -66], [-94, -138], [-78, -68], [-102, -48]], '#f7f2c8');
    poly([[-94, -138], [-58, -104], [-78, -68]], '#86b0a4');
    poly([[28, 10], [74, -152], [154, 10]], '#194648');
    poly([[28, 10], [74, -152], [88, -60], [54, 12]], '#467065');
    poly([[46, -86], [74, -152], [90, -76], [64, -56]], '#f2ebc0');
    poly([[74, -152], [118, -72], [90, -76]], '#639388');
    // Central soaring snow massif: warm parchment lit faces & celadon-teal ice shadows.
    poly([[-102, 14], [-62, -98], [-8, -64], [-26, 16]], '#92b097');
    poly([[-26, 16], [-8, -64], [38, -86], [104, 14]], '#194648');
    poly([[-86, -54], [-42, -166], [-6, -264], [-14, -136], [-48, -50]], '#fbf7d8');
    poly([[-48, -50], [-14, -136], [12, -108], [6, -42]], '#f3ecc2');
    poly([[-42, -166], [-6, -264], [-14, -136]], '#fdfae2');
    poly([[-86, -54], [-48, -50], [-36, -16], [-72, -18]], '#e7e0b4');
    poly([[-6, -264], [38, -156], [18, -124], [-14, -136]], '#8db5a9');
    poly([[-6, -264], [62, -118], [38, -156]], '#649488');
    poly([[18, -124], [38, -156], [84, -64], [34, -44]], '#56867c');
    poly([[-14, -136], [18, -124], [34, -44], [6, -42]], '#77a498');
    for (const [tx, ty, sc] of [[-158, 16, 0.78], [-134, 22, 0.68], [128, 16, 0.74], [150, 20, 0.64]]) {
      const mx = s.x + tx * z, my = s.y + ty * z, ms = sc * z;
      ctx.fillStyle = '#2b5335'; ctx.beginPath(); ctx.moveTo(mx, my - 34 * ms); ctx.lineTo(mx - 9 * ms, my); ctx.lineTo(mx, my); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#052b21'; ctx.beginPath(); ctx.moveTo(mx, my - 34 * ms); ctx.lineTo(mx, my); ctx.lineTo(mx + 9 * ms, my); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = '#3d2a1a'; ctx.lineWidth = Math.max(1.0, 2.2 * z);
    ctx.beginPath(); ctx.moveTo(s.x - 6 * z, s.y - 264 * z); ctx.lineTo(s.x - 6 * z, s.y - 282 * z); ctx.stroke();
    ctx.fillStyle = '#c94a34';
    ctx.beginPath(); ctx.moveTo(s.x - 5 * z, s.y - 282 * z); ctx.lineTo(s.x + 13 * z, s.y - 276 * z); ctx.lineTo(s.x - 5 * z, s.y - 270 * z); ctx.closePath(); ctx.fill();
  } else if (piece.kind === 'volcano') {
    // Fluted dark basalt-slate volcanic cone with craggy radial spurs & glowing caldera.
    ctx.fillStyle = '#243a3a'; ctx.beginPath(); ctx.ellipse(s.x, s.y + 8 * z, 212 * z, 44 * z, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(9,29,30,0.68)'; ctx.lineWidth = inkW; ctx.stroke();
    ctx.fillStyle = '#395450'; ctx.beginPath(); ctx.ellipse(s.x - 16 * z, s.y + 4 * z, 166 * z, 32 * z, 0, 0, Math.PI * 2); ctx.fill();
    poly([[-182, 8], [-102, -74], [-48, -166], [-12, -158], [-44, 14]], '#395350', '#091d1e');
    poly([[-182, 8], [-122, -58], [-48, -166], [-86, -48], [-120, 12]], '#526f68', '#091d1e');
    poly([[-44, 14], [-12, -158], [26, -158], [60, 16]], '#263d3f', '#091d1e');
    poly([[26, -158], [48, -166], [182, 8], [60, 16]], '#172b2e', '#091d1e');
    poly([[-198, 16], [-146, -36], [-108, -18], [-136, 18]], '#4b6862', '#091d1e');
    poly([[108, -24], [154, -44], [198, 16], [126, 18]], '#142629', '#091d1e');
    poly([[-66, 18], [-38, -62], [-10, -28], [-20, 18]], '#4d6a64', '#091d1e');
    poly([[24, 18], [46, -54], [78, -22], [86, 18]], '#1e3436', '#091d1e');
    const pulse = 0.88 + 0.12 * Math.sin((time || 0) * 2.8);
    const glow = ctx.createRadialGradient(s.x, s.y - 162 * z, 8 * z, s.x, s.y - 162 * z, 96 * z);
    glow.addColorStop(0, 'rgba(255,112,38,' + (0.62 * pulse) + ')'); glow.addColorStop(0.5, 'rgba(255,64,24,' + (0.24 * pulse) + ')'); glow.addColorStop(1, 'rgba(255,64,24,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(s.x, s.y - 162 * z, 96 * z, 0, Math.PI * 2); ctx.fill();
    const lava = (pts, w) => {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); pts.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(s.x + x * z, s.y + y * z); else ctx.lineTo(s.x + x * z, s.y + y * z); });
      ctx.strokeStyle = 'rgba(255,62,24,0.88)'; ctx.lineWidth = w * z; ctx.stroke();
      ctx.strokeStyle = '#ffbc38'; ctx.lineWidth = Math.max(1.0, w * 0.42 * z); ctx.stroke();
    };
    lava([[-18, -156], [-44, -108], [-64, -74], [-96, -32], [-116, -6]], 4.8);
    lava([[-44, -108], [-32, -62], [-44, -22]], 3.2);
    lava([[6, -154], [14, -104], [4, -60], [18, -18]], 4.4);
    lava([[24, -156], [58, -106], [84, -72], [112, -26]], 4.2);
    ctx.fillStyle = '#1b2b2c'; ctx.beginPath(); ctx.ellipse(s.x, s.y - 162 * z, 44 * z, 13 * z, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#081819'; ctx.lineWidth = inkW; ctx.stroke();
    ctx.fillStyle = '#ff3d1c'; ctx.beginPath(); ctx.ellipse(s.x, s.y - 162 * z, 33 * z, 9.2 * z, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff8c28'; ctx.beginPath(); ctx.ellipse(s.x, s.y - 162 * z, 22 * z, 6.2 * z, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe570'; ctx.beginPath(); ctx.ellipse(s.x, s.y - 162 * z, 11 * z, 3.2 * z, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 3; i++) {
      const puff = (time * 14 + i * 40) % 120;
      ctx.fillStyle = 'rgba(218,224,214,' + (0.36 - puff * 0.0028) + ')';
      ctx.beginPath(); ctx.arc(s.x + (10 + puff * 0.35) * z, s.y - (182 + puff) * z, (13 + puff * 0.28) * z, 0, Math.PI * 2); ctx.fill();
    }
  } else if (piece.kind === 'windmill') {
    ctx.fillStyle = '#d9c9a3';
    ctx.beginPath();
    ctx.moveTo(s.x - 17 * z, s.y); ctx.lineTo(s.x - 12 * z, s.y - 108 * z);
    ctx.lineTo(s.x + 12 * z, s.y - 108 * z); ctx.lineTo(s.x + 17 * z, s.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(120,100,80,0.3)';
    ctx.beginPath();
    ctx.moveTo(s.x + 4 * z, s.y); ctx.lineTo(s.x + 4 * z, s.y - 108 * z);
    ctx.lineTo(s.x + 12 * z, s.y - 108 * z); ctx.lineTo(s.x + 17 * z, s.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a34a32';
    ctx.beginPath();
    ctx.moveTo(s.x - 16 * z, s.y - 106 * z); ctx.lineTo(s.x, s.y - 130 * z); ctx.lineTo(s.x + 16 * z, s.y - 106 * z);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6b4a2c';
    ctx.fillRect(s.x - 5 * z, s.y - 22 * z, 10 * z, 22 * z);
    ctx.fillStyle = '#ffe95e';
    ctx.fillRect(s.x - 4 * z, s.y - 66 * z, 8 * z, 10 * z);
    // Lattice sails: a spar plus cross bars, turning slowly.
    const a = time * 0.7;
    for (let i = 0; i < 4; i++) {
      const ang = a + i * Math.PI / 2;
      const ex = s.x + Math.cos(ang) * 56 * z, ey = s.y - 104 * z + Math.sin(ang) * 56 * z;
      ctx.strokeStyle = '#8a6b42';
      ctx.lineWidth = 3.4 * z;
      ctx.beginPath(); ctx.moveTo(s.x, s.y - 104 * z); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.strokeStyle = '#f2ead6';
      ctx.lineWidth = 5 * z;
      const px = -Math.sin(ang), py = Math.cos(ang);
      for (const t of [0.45, 0.7, 0.95]) {
        const cxp = s.x + Math.cos(ang) * 56 * t * z, cyp = s.y - 104 * z + Math.sin(ang) * 56 * t * z;
        ctx.beginPath();
        ctx.moveTo(cxp, cyp);
        ctx.lineTo(cxp + px * 13 * z, cyp + py * 13 * z);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#5a4632';
    ctx.beginPath(); ctx.arc(s.x, s.y - 104 * z, 5 * z, 0, Math.PI * 2); ctx.fill();
  } else if (piece.kind === 'tower') {
    ctx.fillStyle = '#9aa3ab';
    ctx.fillRect(s.x - 17 * z, s.y - 124 * z, 34 * z, 124 * z);
    ctx.fillStyle = 'rgba(70,80,90,0.35)';
    ctx.fillRect(s.x + 6 * z, s.y - 124 * z, 11 * z, 124 * z);
    ctx.strokeStyle = 'rgba(70,80,90,0.4)';
    ctx.lineWidth = 1.6 * z;
    ctx.beginPath();
    for (const yy of [-96, -68, -40]) { ctx.moveTo(s.x - 17 * z, s.y + yy * z); ctx.lineTo(s.x + 17 * z, s.y + yy * z); }
    ctx.stroke();
    // Battlements and a hanging banner: an old watchtower, kept up.
    ctx.fillStyle = '#7d868f';
    ctx.fillRect(s.x - 21 * z, s.y - 136 * z, 42 * z, 12 * z);
    for (let i = 0; i < 4; i++) ctx.fillRect(s.x + (-21 + i * 12) * z, s.y - 146 * z, 7 * z, 10 * z);
    ctx.fillStyle = '#2f6fb2';
    ctx.fillRect(s.x - 8 * z, s.y - 124 * z, 16 * z, 34 * z);
    ctx.beginPath();
    ctx.moveTo(s.x - 8 * z, s.y - 90 * z); ctx.lineTo(s.x, s.y - 80 * z); ctx.lineTo(s.x + 8 * z, s.y - 90 * z);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(s.x, s.y - 112 * z, 4.6 * z, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe95e';
    ctx.fillRect(s.x - 5 * z, s.y - 70 * z, 10 * z, 13 * z);
    ctx.fillStyle = '#4a3a28';
    ctx.fillRect(s.x - 6 * z, s.y - 20 * z, 12 * z, 20 * z);
  }
  // The windmill stands in Windmill Village, whose own label already
  // names the place — a second identical label would just stack on it.
  if (piece.kind !== 'windmill') drawLabel(ctx, s.x, s.y + 24 * z, piece.name, z);
}

// Where each village keeps its crop field, clear of its roads.
const VILLAGE_FIELDS = [
  { dx: -330, dy: 150 }, // Harbour: south-west of the harbour road
  { dx: -340, dy: 170 }, // Windmill: south-west, clear of spine and lake roads
  { dx: 330, dy: 190 },  // Lake Town: south-east, clear of east and south roads
];

export function drawVillage(ctx, cam, village, seed) {
  const z = cam.zoom;
  ctx.textAlign = 'center';
  const vi = VILLAGES.indexOf(village);
  // Crop field: tilled soil, striped crop rows, hay bales at the edge.
  const field = VILLAGE_FIELDS[vi] || VILLAGE_FIELDS[0];
  const fx = village.x + field.dx, fy = village.y + field.dy;
  const fs = cam.toScreen(fx - 160, fy - 90);
  ctx.fillStyle = '#8a6b42';
  ctx.fillRect(fs.x, fs.y, 320 * z, 180 * z);
  for (let row = 0; row < 6; row++) {
    ctx.fillStyle = row % 2 ? '#7fae4c' : '#93c25a';
    ctx.fillRect(fs.x + 8 * z, fs.y + (10 + row * 28) * z, 304 * z, 16 * z);
  }
  ctx.strokeStyle = '#6b4a2c';
  ctx.lineWidth = 3 * z;
  ctx.strokeRect(fs.x, fs.y, 320 * z, 180 * z);
  for (const [bx, by] of [[-110, 118], [30, 128], [118, 112]]) {
    const bs = cam.toScreen(fx + bx, fy + by);
    ctx.fillStyle = 'rgba(20,30,16,0.25)';
    ctx.beginPath(); ctx.ellipse(bs.x, bs.y + 6 * z, 15 * z, 4.5 * z, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e3c15e';
    ctx.beginPath(); ctx.arc(bs.x, bs.y, 13 * z, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c9a355';
    ctx.lineWidth = 2 * z;
    ctx.beginPath(); ctx.arc(bs.x, bs.y, 8 * z, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(bs.x, bs.y, 3.5 * z, 0, Math.PI * 2); ctx.stroke();
  }
  const roofs = [
    ['#c65638', '#893320'], ['#4f7788', '#2f5060'], ['#b47b3e', '#7c5024'],
    ['#ba4e36', '#812e1d'], ['#497362', '#2b4d40'], ['#be6c36', '#85461f'],
  ];
  const walls = ['#f3e7c7', '#ece0be', '#f5edd4'];
  for (let i = 0; i < village.houses; i++) {
    // A real grid: two rows of three, spaced wider than a house, so no
    // two houses ever stack on top of each other.
    const hx = village.x + (i % 3) * 100 - 100;
    const hy = village.y + Math.floor(i / 3) * 88 - 44;
    const [roofLit, roofShade] = roofs[i % roofs.length];
    drawCottage(ctx, cam, hx, hy, {
      w: i % 2 ? 54 : 52, h: i % 3 === 1 ? 29 : 27, roofLit, roofShade, wallLit: walls[i % walls.length],
      seed: vi * 7 + i * 3 + 1, chLeft: i % 3 === 0, hasFlower: true, hasWood: i % 2 === 1, stones: 2,
    });
  }
  // Market stall east of the houses: striped awning, counter, produce.
  const st = cam.toScreen(village.x + 168, village.y + 34);
  drawShadow(ctx, cam, village.x + 168, village.y + 34, 34);
  ctx.fillStyle = '#6b4a2c';
  ctx.fillRect(st.x - 30 * z, st.y - 34 * z, 5 * z, 34 * z);
  ctx.fillRect(st.x + 25 * z, st.y - 34 * z, 5 * z, 34 * z);
  ctx.fillStyle = '#9c6b30';
  ctx.fillRect(st.x - 32 * z, st.y - 16 * z, 64 * z, 12 * z);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#f2ead6' : '#c94f38';
    ctx.beginPath();
    ctx.moveTo(st.x + (-36 + i * 12) * z, st.y - 34 * z);
    ctx.lineTo(st.x + (-30 + i * 12) * z, st.y - 50 * z);
    ctx.lineTo(st.x + (-18 + i * 12) * z, st.y - 50 * z);
    ctx.lineTo(st.x + (-24 + i * 12) * z, st.y - 34 * z);
    ctx.closePath(); ctx.fill();
  }
  const produce = ['#d84b35', '#e3a13a', '#7fae4c', '#d84b35', '#e3c15e'];
  produce.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(st.x + (-22 + i * 11) * z, st.y - 19 * z, 4.6 * z, 0, Math.PI * 2); ctx.fill();
  });
  // The village well, west of the houses.
  const wl = cam.toScreen(village.x - 168, village.y + 52);
  drawShadow(ctx, cam, village.x - 168, village.y + 52, 26);
  ctx.fillStyle = '#8d8578';
  ctx.beginPath(); ctx.ellipse(wl.x, wl.y, 17 * z, 9 * z, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e4a5e';
  ctx.beginPath(); ctx.ellipse(wl.x, wl.y - 2 * z, 12 * z, 6 * z, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4a2c';
  ctx.fillRect(wl.x - 16 * z, wl.y - 36 * z, 4 * z, 36 * z);
  ctx.fillRect(wl.x + 12 * z, wl.y - 36 * z, 4 * z, 36 * z);
  ctx.fillStyle = '#a34a32';
  ctx.beginPath();
  ctx.moveTo(wl.x - 20 * z, wl.y - 34 * z); ctx.lineTo(wl.x, wl.y - 48 * z); ctx.lineTo(wl.x + 20 * z, wl.y - 34 * z);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#4a3a28';
  ctx.lineWidth = 1.8 * z;
  ctx.beginPath(); ctx.moveTo(wl.x, wl.y - 40 * z); ctx.lineTo(wl.x, wl.y - 18 * z); ctx.stroke();
  ctx.fillStyle = '#7a4f24';
  ctx.fillRect(wl.x - 5 * z, wl.y - 18 * z, 10 * z, 8 * z);
  // Bunting over the green: two poles, a sagging string, triangle flags.
  const b1 = cam.toScreen(village.x - 170, village.y - 66);
  const b2 = cam.toScreen(village.x + 170, village.y - 66);
  ctx.strokeStyle = '#6b4a2c';
  ctx.lineWidth = 3.4 * z;
  ctx.beginPath();
  ctx.moveTo(b1.x, b1.y); ctx.lineTo(b1.x, b1.y - 92 * z);
  ctx.moveTo(b2.x, b2.y); ctx.lineTo(b2.x, b2.y - 92 * z);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(60,50,40,0.8)';
  ctx.lineWidth = 1.6 * z;
  ctx.beginPath();
  ctx.moveTo(b1.x, b1.y - 92 * z);
  ctx.quadraticCurveTo((b1.x + b2.x) / 2, b1.y - 58 * z, b2.x, b2.y - 92 * z);
  ctx.stroke();
  const flagColors = ['#d84b35', '#ffd94d', '#2f6fb2', '#4c9950', '#ff9db0'];
  for (let i = 1; i < 12; i++) {
    const t = i / 12;
    const fx2 = b1.x + (b2.x - b1.x) * t;
    const fy2 = (1 - t) * (1 - t) * (b1.y - 92 * z) + 2 * (1 - t) * t * (b1.y - 58 * z) + t * t * (b2.y - 92 * z);
    ctx.fillStyle = flagColors[i % flagColors.length];
    ctx.beginPath();
    ctx.moveTo(fx2 - 6 * z, fy2); ctx.lineTo(fx2 + 6 * z, fy2); ctx.lineTo(fx2, fy2 + 13 * z);
    ctx.closePath(); ctx.fill();
  }
  const c = cam.toScreen(village.x, village.y);
  drawLabel(ctx, c.x, c.y + 92 * cam.zoom, village.name, cam.zoom);
}

// Every beacon keeps a little yard: a keeper's cottage, a fence line and
// stacked crates and barrels. It gives each tower a foreground of its own,
// so arriving somewhere always lands in a place, not on empty grass.
export function drawBeaconYard(ctx, cam, beacon, time) {
  const z = cam.zoom;
  ctx.textAlign = 'center';
  const hx = beacon.x + 92, hy = beacon.y + 42;
  drawCottage(ctx, cam, hx, hy, {
    w: 52, h: 27, roofLit: '#4f7a8c', roofShade: '#2e5062', wallLit: '#f2e6c6',
    time, seed: beacon.x * 0.03, hasFlower: true, hasWood: true, stones: 2, stoneStart: 7.2, stoneStep: 6.2,
  });
  // Fence in two runs with a gate gap where the road comes in: a single
  // run straight across the road read as a barrier, not a yard fence.
  const fenceRuns = [[-105, -30], [38, 128]];
  ctx.strokeStyle = '#8a6b42';
  ctx.lineWidth = 3 * z;
  for (const [rx0, rx1] of fenceRuns) {
    const a = cam.toScreen(beacon.x + rx0, beacon.y + 58);
    const b = cam.toScreen(beacon.x + rx1, beacon.y + 58);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - 10 * z); ctx.lineTo(b.x, b.y - 10 * z);
    ctx.moveTo(a.x, a.y - 19 * z); ctx.lineTo(b.x, b.y - 19 * z);
    ctx.stroke();
    const posts = Math.max(2, Math.round((rx1 - rx0) / 26));
    for (let i = 0; i <= posts; i++) {
      const px = a.x + (b.x - a.x) * i / posts;
      ctx.fillStyle = '#6b4a2c';
      ctx.fillRect(px - 2 * z, a.y - 24 * z, 4 * z, 24 * z);
    }
  }
  // Gate posts stand taller, and carry the yard lanterns.
  const f = cam.toScreen(beacon.x - 30, beacon.y + 58);
  const f2 = cam.toScreen(beacon.x + 38, beacon.y + 58);
  ctx.fillStyle = '#5a3d22';
  ctx.fillRect(f.x - 3 * z, f.y - 34 * z, 6 * z, 34 * z);
  ctx.fillRect(f2.x - 3 * z, f2.y - 34 * z, 6 * z, 34 * z);
  // Crates and a barrel west of the tower.
  const c = cam.toScreen(beacon.x - 78, beacon.y + 26);
  ctx.fillStyle = '#9c6b30';
  ctx.fillRect(c.x - 13 * z, c.y - 13 * z, 26 * z, 13 * z);
  ctx.fillRect(c.x - 10 * z, c.y - 25 * z, 20 * z, 12 * z);
  ctx.fillStyle = '#7a4f24';
  ctx.beginPath(); ctx.ellipse(c.x + 24 * z, c.y - 6 * z, 8 * z, 10 * z, 0, 0, Math.PI * 2); ctx.fill();
  // Flower beds along both fence runs, on tilled soil strips so the
  // blooms sit in a bed instead of hovering over the grass.
  for (const [rx0, rx1] of fenceRuns) {
    const a = cam.toScreen(beacon.x + rx0, beacon.y + 66);
    const b = cam.toScreen(beacon.x + rx1, beacon.y + 66);
    ctx.fillStyle = '#6e5136';
    ctx.fillRect(a.x, a.y, b.x - a.x, 13 * z);
    ctx.fillStyle = '#7d5f40';
    ctx.fillRect(a.x, a.y, b.x - a.x, 4 * z);
    const blooms = Math.floor((rx1 - rx0) / 17);
    for (let i = 0; i < blooms; i++) {
      const bs = cam.toScreen(beacon.x + rx0 + 9 + i * 17, beacon.y + 72);
      ctx.fillStyle = i % 3 === 0 ? '#ff9db0' : i % 3 === 1 ? '#ffd94d' : '#ffffff';
      ctx.beginPath(); ctx.arc(bs.x, bs.y, 3.4 * z, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3f7a33';
      ctx.beginPath(); ctx.arc(bs.x + 5 * z, bs.y + 3 * z, 2.6 * z, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Stepping stones from the yard gate toward the road.
  ctx.fillStyle = '#b8b0a0';
  for (let i = 0; i < 4; i++) {
    const ss = cam.toScreen(beacon.x - 18 + (i % 2) * 16 - 8, beacon.y + 84 + i * 22);
    ctx.beginPath(); ctx.ellipse(ss.x, ss.y, 9 * z, 4.5 * z, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Lanterns on the two gate posts, and the keeper's flag by the cottage:
  // small warm points that make the yard feel lived in at any zoom.
  for (const end of [f, f2]) {
    const glow = ctx.createRadialGradient(end.x, end.y - 30 * z, 2 * z, end.x, end.y - 30 * z, 22 * z);
    glow.addColorStop(0, 'rgba(255,214,110,0.55)');
    glow.addColorStop(1, 'rgba(255,214,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(end.x, end.y - 30 * z, 22 * z, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe9a0';
    ctx.beginPath(); ctx.arc(end.x, end.y - 30 * z, 4.4 * z, 0, Math.PI * 2); ctx.fill();
  }
  // A clothesline on two posts south-east of the cottage, clear of the
  // road and the tower, with three cloths swaying: the keeper lives
  // here, and the yard should say so. (The first version hung off the
  // tower gap and read as a flag stuck on the road.)
  const l1 = cam.toScreen(beacon.x + 118, beacon.y + 98);
  const l2 = cam.toScreen(beacon.x + 176, beacon.y + 98);
  ctx.strokeStyle = '#6b4a2c';
  ctx.lineWidth = 2.6 * z;
  ctx.beginPath();
  ctx.moveTo(l1.x, l1.y); ctx.lineTo(l1.x, l1.y - 32 * z);
  ctx.moveTo(l2.x, l2.y); ctx.lineTo(l2.x, l2.y - 32 * z);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,240,230,0.85)';
  ctx.lineWidth = 1.6 * z;
  ctx.beginPath();
  ctx.moveTo(l1.x, l1.y - 32 * z);
  ctx.quadraticCurveTo((l1.x + l2.x) / 2, l1.y - 24 * z, l2.x, l2.y - 32 * z);
  ctx.stroke();
  const clothCols = ['#d84b35', '#f4e8c8', '#2f6fb2'];
  for (let i = 0; i < 3; i++) {
    const t = 0.2 + i * 0.3;
    const px = l1.x + (l2.x - l1.x) * t;
    const py = l1.y - 32 * z + Math.sin(t * Math.PI) * 6.4 * z;
    const sway = Math.sin((time || 0) * 2.2 + i * 1.7 + beacon.x) * 1.6 * z;
    ctx.fillStyle = clothCols[i];
    ctx.beginPath();
    ctx.moveTo(px - 6.5 * z, py);
    ctx.lineTo(px + 6.5 * z, py);
    ctx.lineTo(px + 6.5 * z + sway, py + 14 * z);
    ctx.lineTo(px - 6.5 * z + sway, py + 14 * z);
    ctx.closePath(); ctx.fill();
  }
  const fp = cam.toScreen(hx + 38, hy + 6);
  ctx.strokeStyle = '#6b4a2c';
  ctx.lineWidth = 3 * z;
  ctx.beginPath(); ctx.moveTo(fp.x, fp.y); ctx.lineTo(fp.x, fp.y - 74 * z); ctx.stroke();
  const wave = Math.sin((time || 0) * 3 + beacon.x) * 3 * z;
  ctx.fillStyle = '#d84b35';
  ctx.beginPath();
  ctx.moveTo(fp.x, fp.y - 74 * z);
  ctx.lineTo(fp.x + 30 * z, fp.y - 67 * z + wave);
  ctx.lineTo(fp.x, fp.y - 59 * z);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(fp.x + 9 * z, fp.y - 67 * z + wave * 0.4, 3.4 * z, 0, Math.PI * 2); ctx.fill();
}

// Small set dressing that gives the island inhabitants: fishing boats
// bobbing off the west coast, a flock grazing the central meadow, and an
// old stone circle on the ridge viewpoint. All fixed places, drawn in
// the same depth sort as the tall landmarks.
export const BOATS = [
  { x: 210, y: 3320 },
  { x: 1050, y: 4680 },
];

export function drawBoat(ctx, cam, boat, time) {
  const s = cam.toScreen(boat.x, boat.y);
  const z = cam.zoom;
  ctx.textAlign = 'center';
  const bob = Math.sin(time * 1.3 + boat.x) * 3 * z;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2 * z;
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 8 * z, 30 * z, 7 * z, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#7a4f24';
  ctx.beginPath();
  ctx.moveTo(s.x - 30 * z, s.y - 6 * z + bob);
  ctx.lineTo(s.x + 30 * z, s.y - 6 * z + bob);
  ctx.lineTo(s.x + 20 * z, s.y + 7 * z + bob);
  ctx.lineTo(s.x - 20 * z, s.y + 7 * z + bob);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,44,18,0.8)';
  ctx.lineWidth = 1.8 * z;
  ctx.stroke();
  ctx.fillStyle = '#9c6b30';
  ctx.fillRect(s.x - 30 * z, s.y - 10 * z + bob, 60 * z, 5 * z);
  ctx.strokeStyle = '#6b4a2c';
  ctx.lineWidth = 3.4 * z;
  ctx.beginPath(); ctx.moveTo(s.x, s.y - 8 * z + bob); ctx.lineTo(s.x, s.y - 58 * z + bob); ctx.stroke();
  ctx.fillStyle = '#f4e8c8';
  ctx.beginPath();
  ctx.moveTo(s.x + 3 * z, s.y - 56 * z + bob);
  ctx.lineTo(s.x + 3 * z, s.y - 14 * z + bob);
  ctx.lineTo(s.x + 27 * z, s.y - 14 * z + bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d84b35';
  ctx.beginPath();
  ctx.moveTo(s.x, s.y - 58 * z + bob);
  ctx.lineTo(s.x - 17 * z, s.y - 53 * z + bob);
  ctx.lineTo(s.x, s.y - 48 * z + bob);
  ctx.closePath(); ctx.fill();
}

export const SHEEP = [
  { x: 2010, y: 3320 }, { x: 2090, y: 3380 }, { x: 1960, y: 3410 }, { x: 2140, y: 3300 },
];

export function drawSheep(ctx, cam, sheep, time) {
  const s = cam.toScreen(sheep.x, sheep.y);
  const z = cam.zoom;
  ctx.textAlign = 'center';
  const graze = Math.sin(time * 0.9 + sheep.x * 0.7) > 0.2 ? 5 * z : 0;
  ctx.fillStyle = 'rgba(20,30,16,0.25)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 4 * z, 15 * z, 4.5 * z, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#4a3a38';
  ctx.lineWidth = 2.6 * z;
  ctx.beginPath();
  ctx.moveTo(s.x - 8 * z, s.y - 2 * z); ctx.lineTo(s.x - 8 * z, s.y + 5 * z);
  ctx.moveTo(s.x + 8 * z, s.y - 2 * z); ctx.lineTo(s.x + 8 * z, s.y + 5 * z);
  ctx.stroke();
  ctx.fillStyle = '#f2ead6';
  ctx.beginPath();
  ctx.arc(s.x, s.y - 10 * z, 13 * z, 0, Math.PI * 2);
  ctx.arc(s.x - 10 * z, s.y - 6 * z, 9 * z, 0, Math.PI * 2);
  ctx.arc(s.x + 10 * z, s.y - 6 * z, 9 * z, 0, Math.PI * 2);
  ctx.fill();
  // A soft wool outline and a shaded underside: the sheep stops being
  // a white blob floating on the grass.
  ctx.strokeStyle = 'rgba(168,152,118,0.85)';
  ctx.lineWidth = 1.6 * z;
  ctx.stroke();
  ctx.fillStyle = 'rgba(190,175,145,0.5)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y - 3 * z, 13 * z, 4.6 * z, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#4a3a38';
  ctx.beginPath(); ctx.ellipse(s.x + 16 * z, s.y - 8 * z + graze, 5.5 * z, 4.4 * z, 0.5, 0, Math.PI * 2); ctx.fill();
}

export function drawStoneCircle(ctx, cam, time) {
  const cx = 2280, cy = 2640;
  const z = cam.zoom;
  ctx.textAlign = 'center';
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + 0.4;
    const sx = cx + Math.cos(a) * 74, sy = cy + Math.sin(a) * 40;
    const s = cam.toScreen(sx, sy);
    const hgt = (34 + (i % 3) * 9) * z;
    ctx.fillStyle = 'rgba(20,30,16,0.25)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 12 * z, 4 * z, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i % 2 ? '#8d8578' : '#7d766b';
    ctx.beginPath();
    ctx.moveTo(s.x - 8 * z, s.y);
    ctx.lineTo(s.x - 6 * z, s.y - hgt);
    ctx.lineTo(s.x + 5 * z, s.y - hgt - 4 * z);
    ctx.lineTo(s.x + 8 * z, s.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(s.x - 6 * z, s.y - hgt, 4 * z, hgt);
  }
  // A fallen lintel across the two tallest back stones: it turns a
  // ring of sticks into a trilithon silhouette you can read at a glance.
  const topAt = (i) => {
    const a = i / 7 * Math.PI * 2 + 0.4;
    const p = cam.toScreen(cx + Math.cos(a) * 74, cy + Math.sin(a) * 40);
    return { x: p.x, y: p.y - (34 + (i % 3) * 9) * z };
  };
  const t4 = topAt(4), t5 = topAt(5);
  ctx.fillStyle = '#847c6e';
  ctx.beginPath();
  ctx.moveTo(t4.x - 10 * z, t4.y + 3 * z);
  ctx.lineTo(t4.x + 4 * z, t4.y - 5 * z);
  ctx.lineTo(t5.x + 6 * z, t5.y - 6 * z);
  ctx.lineTo(t5.x + 12 * z, t5.y + 4 * z);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(Math.min(t4.x, t5.x), Math.min(t4.y, t5.y) - 5 * z, Math.abs(t5.x - t4.x) * 0.5, 3.4 * z);
  const c = cam.toScreen(cx, cy);
  ctx.strokeStyle = '#6b4a2c';
  ctx.lineWidth = 3.4 * z;
  ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x, c.y - 66 * z); ctx.stroke();
  const wave = Math.sin(time * 3.2) * 3 * z;
  ctx.fillStyle = '#2f6fb2';
  ctx.beginPath();
  ctx.moveTo(c.x, c.y - 66 * z);
  ctx.lineTo(c.x + 28 * z, c.y - 59 * z + wave);
  ctx.lineTo(c.x, c.y - 51 * z);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(c.x + 8 * z, c.y - 59 * z + wave * 0.4, 3.2 * z, 0, Math.PI * 2); ctx.fill();
}

// A lone farmstead in the north-west meadow: cottage, kitchen garden,
// haystacks and a fence. It gives the cover's empty grass a homestead
// to rest the eye on, drawn in the same depth sort as the villages.
export function drawFarmstead(ctx, cam, time) {
  const fx = 1250, fy = 2450;
  const z = cam.zoom;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5a4632';
  const s = cam.toScreen(fx, fy);
  // Garden: three tilled rows east of the cottage, green sprout dots.
  for (let r = 0; r < 3; r++) {
    const g = cam.toScreen(fx + 95, fy - 34 + r * 34);
    ctx.fillStyle = '#6d5136';
    ctx.fillRect(g.x, g.y, 92 * z, 15 * z);
    ctx.fillStyle = '#7d5f40';
    ctx.fillRect(g.x, g.y, 92 * z, 4.5 * z);
    ctx.fillStyle = '#7fae4c';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.arc(g.x + (10 + i * 19) * z, g.y + 7 * z, 3.4 * z, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Fence along the south side with a gate gap.
  ctx.strokeStyle = '#8a6b42';
  ctx.lineWidth = 3 * z;
  for (const [x0, x1] of [[-105, -18], [22, 78]]) {
    const a = cam.toScreen(fx + x0, fy + 62), b = cam.toScreen(fx + x1, fy + 62);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - 9 * z); ctx.lineTo(b.x, b.y - 9 * z);
    ctx.moveTo(a.x, a.y - 17 * z); ctx.lineTo(b.x, b.y - 17 * z);
    ctx.stroke();
    ctx.fillStyle = '#6b4a2c';
    for (let i = 0; i <= 3; i++) {
      const px = a.x + (b.x - a.x) * i / 3;
      ctx.fillRect(px - 2 * z, a.y - 22 * z, 4 * z, 22 * z);
    }
    ctx.strokeStyle = '#8a6b42';
  }
  // Haystacks: gold cones with band lines, inside the fence on the
  // cottage's south-west side. (The first placement stood them on the
  // fence run itself, clipping through its rails.)
  for (const [hx, hy] of [[-72, 36], [-36, 44]]) {
    const h = cam.toScreen(fx + hx, fy + hy);
    ctx.fillStyle = 'rgba(20,30,16,0.22)';
    ctx.beginPath(); ctx.ellipse(h.x, h.y, 17 * z, 4.5 * z, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9a83e';
    ctx.beginPath();
    ctx.moveTo(h.x, h.y - 34 * z); ctx.lineTo(h.x - 16 * z, h.y); ctx.lineTo(h.x + 16 * z, h.y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#b8892e';
    ctx.lineWidth = 2 * z;
    ctx.beginPath();
    ctx.moveTo(h.x - 10 * z, h.y - 11 * z); ctx.lineTo(h.x + 10 * z, h.y - 11 * z);
    ctx.moveTo(h.x - 6 * z, h.y - 22 * z); ctx.lineTo(h.x + 6 * z, h.y - 22 * z);
    ctx.stroke();
  }
  // The cottage: oblique timber-framed farmhouse with terracotta pitched roof.
  drawCottage(ctx, cam, fx, fy + 2, {
    w: 88, h: 40, roofLit: '#c95638', roofShade: '#8a3220', wallLit: '#f3e7c7',
    time, seed: 7, twoWin: true, hasFlower: true, hasWood: true, stones: 3, stoneStart: 9.2, stoneStep: 11.5, stoneDrift: 3.5,
  });
}

// A beach umbrella and towel on the west sand: somebody's day off,
// in the cover's shoreline strip.
export function drawBeachUmbrella(ctx, cam) {
  const s = cam.toScreen(420, 2500);
  const z = cam.zoom;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d84b35';
  ctx.fillRect(s.x - 16 * z, s.y + 26 * z, 34 * z, 20 * z);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(s.x - 16 * z, s.y + 26 * z, 34 * z, 6 * z);
  ctx.strokeStyle = '#6b4a2c';
  ctx.lineWidth = 2.6 * z;
  ctx.beginPath(); ctx.moveTo(s.x + 4 * z, s.y + 24 * z); ctx.lineTo(s.x + 1 * z, s.y - 8 * z); ctx.stroke();
  ctx.fillStyle = '#e2543e';
  ctx.beginPath();
  ctx.moveTo(s.x + 1 * z, s.y - 30 * z);
  ctx.quadraticCurveTo(s.x - 24 * z, s.y - 12 * z, s.x - 22 * z, s.y - 4 * z);
  ctx.quadraticCurveTo(s.x - 8 * z, s.y - 10 * z, s.x + 1 * z, s.y - 5 * z);
  ctx.quadraticCurveTo(s.x + 12 * z, s.y - 10 * z, s.x + 24 * z, s.y - 4 * z);
  ctx.quadraticCurveTo(s.x + 22 * z, s.y - 14 * z, s.x + 1 * z, s.y - 30 * z);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(s.x + 1 * z, s.y - 30 * z);
  ctx.quadraticCurveTo(s.x - 8 * z, s.y - 16 * z, s.x - 7 * z, s.y - 7 * z);
  ctx.quadraticCurveTo(s.x - 2 * z, s.y - 9 * z, s.x + 1 * z, s.y - 5 * z);
  ctx.quadraticCurveTo(s.x + 5 * z, s.y - 9 * z, s.x + 8 * z, s.y - 7 * z);
  ctx.quadraticCurveTo(s.x + 7 * z, s.y - 16 * z, s.x + 1 * z, s.y - 30 * z);
  ctx.fill();
}

// Sun-bleached bones in the dunes: a ribcage arc and a skull, the
// desert's one storytelling prop, placed on the drive screenshot's road.
export function drawDesertBones(ctx, cam) {
  const s = cam.toScreen(6300, 2750);
  const z = cam.zoom;
  ctx.textAlign = 'center';
  // Ribcage and spine only, drawn smaller and thinner than the first
  // version: with a dot-eyed skull it read as a cartoon caterpillar.
  ctx.strokeStyle = 'rgba(239,230,204,0.9)';
  ctx.lineWidth = 3.2 * z;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(s.x + (i * 17 - 26) * z, s.y + 10 * z, (19 - Math.abs(i - 2) * 2.4) * z, Math.PI * 1.18, Math.PI * 1.94);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(190,175,140,0.85)';
  ctx.lineWidth = 2.4 * z;
  ctx.beginPath(); ctx.moveTo(s.x - 40 * z, s.y + 9 * z); ctx.lineTo(s.x + 52 * z, s.y + 9 * z); ctx.stroke();
  ctx.fillStyle = 'rgba(239,230,204,0.9)';
  ctx.beginPath(); ctx.ellipse(s.x + 66 * z, s.y + 5 * z, 11 * z, 8 * z, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(203,189,151,0.9)';
  ctx.beginPath(); ctx.ellipse(s.x + 66 * z, s.y + 11 * z, 6.5 * z, 3.6 * z, 0, 0, Math.PI * 2); ctx.fill();
}
