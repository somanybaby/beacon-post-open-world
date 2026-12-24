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
  const s = cam.toScreen(x, y);
  ctx.fillStyle = 'rgba(20,30,16,0.28)';
  ctx.beginPath();
  ctx.ellipse(s.x, s.y, w * cam.zoom, w * 0.32 * cam.zoom, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Each line carries its target's coordinates: the arrow on a signpost
// must point the way the place actually lies, not alternate by list order.
export const SIGNPOSTS = [
  { x: 1750, y: 3600, lines: [{ t: 'West Beacon', x: 1000, y: 3050 }, { t: 'Harbour Village', x: 1500, y: 4300 }] },
  { x: 2620, y: 2380, lines: [{ t: 'Snow Peak', x: 2150, y: 2250 }, { t: 'Windmill Village', x: 3600, y: 2800 }] },
  { x: 3680, y: 2680, lines: [{ t: 'Snow Beacon', x: 3850, y: 850 }, { t: 'Lake Town', x: 4800, y: 3400 }] },
  { x: 4880, y: 3280, lines: [{ t: 'East Beacon', x: 6650, y: 2050 }, { t: 'Lake Beacon', x: 4550, y: 4750 }] },
  { x: 5480, y: 4720, lines: [{ t: 'Ember Beacon', x: 6250, y: 4450 }, { t: 'Lake Beacon', x: 4550, y: 4750 }] },
];

export function drawSignpost(ctx, cam, sign) {
  const s = cam.toScreen(sign.x, sign.y);
  const z = cam.zoom;
  ctx.fillStyle = 'rgba(20,30,16,0.3)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y, 12 * z, 4 * z, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4a2c';
  ctx.fillRect(s.x - 3 * z, s.y - 52 * z, 6 * z, 52 * z);
  // Labels are screen-space plates sized to their text: a zoom-scaled
  // wooden plank can never hold a readable name at wide zoom, and the
  // arrow follows the target's real direction from this post.
  ctx.font = 'bold 12px system-ui, sans-serif';
  sign.lines.forEach((line, i) => {
    const dir = line.x >= sign.x ? 1 : -1;
    const text = dir > 0 ? line.t + ' →' : '← ' + line.t;
    const w = ctx.measureText(text).width + 16;
    const px = dir > 0 ? s.x + 9 : s.x - 9 - w;
    const py = s.y - 62 + i * 25;
    ctx.fillStyle = '#8a5a30';
    ctx.fillRect(px, py, w, 19);
    ctx.fillStyle = '#ffe9b0';
    ctx.textAlign = 'left';
    ctx.fillText(text, px + 8, py + 14);
  });
  ctx.textAlign = 'center';
}

export function drawBirds(ctx, cam, time, seed) {
  const view = cam.viewRect();
  ctx.strokeStyle = 'rgba(30,40,50,0.75)';
  ctx.lineWidth = Math.max(1.2, 2 * cam.zoom);
  for (let i = 0; i < 6; i++) {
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
  drawShadow(ctx, cam, beacon.x, beacon.y, 44);
  if (lit) {
    const flicker = 0.82 + 0.18 * Math.sin(time * 2 + beacon.x);
    const grad = ctx.createLinearGradient(s.x, s.y - 300 * z, s.x, s.y - 60 * z);
    grad.addColorStop(0, 'rgba(255,236,150,0)');
    grad.addColorStop(1, 'rgba(255,236,150,' + (0.75 * flicker) + ')');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(s.x - 26 * z, s.y - 58 * z);
    ctx.lineTo(s.x + 26 * z, s.y - 58 * z);
    ctx.lineTo(s.x + 90 * z, s.y - 310 * z);
    ctx.lineTo(s.x - 90 * z, s.y - 310 * z);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8e2d2';
  ctx.fillRect(s.x - 20 * z, s.y - 95 * z, 40 * z, 95 * z);
  ctx.fillStyle = '#c94f38';
  ctx.fillRect(s.x - 20 * z, s.y - 70 * z, 40 * z, 16 * z);
  ctx.fillRect(s.x - 20 * z, s.y - 34 * z, 40 * z, 16 * z);
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(s.x - 26 * z, s.y - 112 * z, 52 * z, 18 * z);
  ctx.fillStyle = lit ? '#ffe95e' : '#77808a';
  ctx.beginPath();
  ctx.arc(s.x, s.y - 103 * z, 9 * z, 0, Math.PI * 2);
  ctx.fill();
  if (lit) {
    // Sparkles wheel slowly around a lit lamp — the celebration layer.
    ctx.fillStyle = '#fff6b0';
    for (let i = 0; i < 6; i++) {
      const a = time * 1.4 + i * Math.PI / 3;
      const px = s.x + Math.cos(a) * 24 * z, py = s.y - 103 * z + Math.sin(a) * 15 * z;
      ctx.beginPath(); ctx.arc(px, py, 2.6 * z, 0, Math.PI * 2); ctx.fill();
    }
  }
  drawBeaconYard(ctx, cam, beacon);
  drawLabel(ctx, s.x, s.y + Math.max(46, 104 * z), beacon.name + (lit ? ' · LIT' : ''), z);
}

export function drawLabel(ctx, x, y, text, z) {
  ctx.font = 'bold ' + Math.max(11, 15 * z) + 'px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 14;
  ctx.fillStyle = 'rgba(18,24,20,0.72)';
  ctx.fillRect(x - w / 2, y - 13, w, 20);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, x, y + 2);
}

export function drawSetPiece(ctx, cam, piece, time) {
  const s = cam.toScreen(piece.x, piece.y);
  const z = cam.zoom;
  drawShadow(ctx, cam, piece.x, piece.y, piece.kind === 'tower' ? 30 : 90);
  if (piece.kind === 'peak') {
    ctx.fillStyle = '#7c766a';
    ctx.beginPath();
    ctx.moveTo(s.x - 120 * z, s.y); ctx.lineTo(s.x, s.y - 230 * z); ctx.lineTo(s.x + 120 * z, s.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(s.x - 42 * z, s.y - 148 * z); ctx.lineTo(s.x, s.y - 230 * z); ctx.lineTo(s.x + 42 * z, s.y - 148 * z);
    ctx.lineTo(s.x + 14 * z, s.y - 128 * z); ctx.lineTo(s.x - 8 * z, s.y - 156 * z); ctx.lineTo(s.x - 26 * z, s.y - 130 * z);
    ctx.closePath(); ctx.fill();
  } else if (piece.kind === 'volcano') {
    ctx.fillStyle = '#6d5a4a';
    ctx.beginPath();
    ctx.moveTo(s.x - 130 * z, s.y); ctx.lineTo(s.x - 34 * z, s.y - 150 * z); ctx.lineTo(s.x + 34 * z, s.y - 150 * z); ctx.lineTo(s.x + 130 * z, s.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3d3230';
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 150 * z, 36 * z, 10 * z, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff7a33';
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 150 * z, 22 * z, 6 * z, 0, 0, Math.PI * 2); ctx.fill();
    const puff = (time * 14) % 60;
    ctx.fillStyle = 'rgba(230,230,230,0.5)';
    ctx.beginPath(); ctx.arc(s.x + 10 * z, s.y - (175 + puff) * z, (14 + puff * 0.3) * z, 0, Math.PI * 2); ctx.fill();
  } else if (piece.kind === 'windmill') {
    ctx.fillStyle = '#d9c9a3';
    ctx.fillRect(s.x - 14 * z, s.y - 105 * z, 28 * z, 105 * z);
    ctx.strokeStyle = '#f2ead6';
    ctx.lineWidth = 7 * z;
    const a = time * 0.7;
    for (let i = 0; i < 4; i++) {
      const ang = a + i * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(s.x, s.y - 100 * z);
      ctx.lineTo(s.x + Math.cos(ang) * 52 * z, s.y - 100 * z + Math.sin(ang) * 52 * z); ctx.stroke();
    }
  } else if (piece.kind === 'tower') {
    ctx.fillStyle = '#9aa3ab';
    ctx.fillRect(s.x - 16 * z, s.y - 120 * z, 32 * z, 120 * z);
    ctx.fillStyle = '#54606a';
    ctx.beginPath(); ctx.moveTo(s.x - 24 * z, s.y - 118 * z); ctx.lineTo(s.x, s.y - 148 * z); ctx.lineTo(s.x + 24 * z, s.y - 118 * z); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe95e';
    ctx.fillRect(s.x - 5 * z, s.y - 96 * z, 10 * z, 14 * z);
  }
  // The windmill stands in Windmill Village, whose own label already
  // names the place — a second identical label would just stack on it.
  if (piece.kind !== 'windmill') drawLabel(ctx, s.x, s.y + 24 * z, piece.name, z);
}

export function drawVillage(ctx, cam, village, seed) {
  for (let i = 0; i < village.houses; i++) {
    // A real grid: two rows of three, spaced wider than a house, so no
    // two houses ever stack on top of each other.
    const hx = village.x + (i % 3) * 100 - 100;
    const hy = village.y + Math.floor(i / 3) * 88 - 44;
    const s = cam.toScreen(hx, hy);
    const z = cam.zoom;
    drawShadow(ctx, cam, hx, hy, 34);
    ctx.fillStyle = i % 2 ? '#e6d7b8' : '#dcc7ef';
    ctx.fillRect(s.x - 26 * z, s.y - 30 * z, 52 * z, 30 * z);
    ctx.fillStyle = '#a34a32';
    ctx.beginPath();
    ctx.moveTo(s.x - 32 * z, s.y - 28 * z); ctx.lineTo(s.x, s.y - 52 * z); ctx.lineTo(s.x + 32 * z, s.y - 28 * z); ctx.closePath(); ctx.fill();
    // Chimney with a curl of smoke, a lit window and a door: houses that
    // look lived in, not boxes.
    ctx.fillStyle = '#7a6a58';
    ctx.fillRect(s.x + 12 * z, s.y - 52 * z, 8 * z, 16 * z);
    ctx.fillStyle = 'rgba(240,240,240,0.55)';
    ctx.beginPath(); ctx.arc(s.x + 16 * z, s.y - 62 * z, 5 * z, 0, Math.PI * 2); ctx.arc(s.x + 20 * z, s.y - 70 * z, 7 * z, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe95e';
    ctx.fillRect(s.x - 18 * z, s.y - 20 * z, 9 * z, 9 * z);
    ctx.fillStyle = '#6b4a2c';
    ctx.fillRect(s.x + 4 * z, s.y - 18 * z, 10 * z, 18 * z);
  }
  const c = cam.toScreen(village.x, village.y);
  drawLabel(ctx, c.x, c.y + 92 * cam.zoom, village.name, cam.zoom);
}

// Every beacon keeps a little yard: a keeper's cottage, a fence line and
// stacked crates and barrels. It gives each tower a foreground of its own,
// so arriving somewhere always lands in a place, not on empty grass.
export function drawBeaconYard(ctx, cam, beacon) {
  const z = cam.zoom;
  const hx = beacon.x + 92, hy = beacon.y + 42;
  const s = cam.toScreen(hx, hy);
  drawShadow(ctx, cam, hx, hy, 30);
  ctx.fillStyle = '#e6d7b8';
  ctx.fillRect(s.x - 24 * z, s.y - 26 * z, 48 * z, 26 * z);
  ctx.fillStyle = '#5a7a9c';
  ctx.beginPath();
  ctx.moveTo(s.x - 30 * z, s.y - 24 * z); ctx.lineTo(s.x, s.y - 44 * z); ctx.lineTo(s.x + 30 * z, s.y - 24 * z); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe95e';
  ctx.fillRect(s.x - 14 * z, s.y - 17 * z, 8 * z, 8 * z);
  ctx.fillStyle = '#6b4a2c';
  ctx.fillRect(s.x + 5 * z, s.y - 15 * z, 9 * z, 15 * z);
  // Fence posts with two rails, running west from the tower.
  ctx.strokeStyle = '#8a6b42';
  ctx.lineWidth = 3 * z;
  const f = cam.toScreen(beacon.x - 105, beacon.y + 58);
  const f2 = cam.toScreen(beacon.x + 55, beacon.y + 58);
  ctx.beginPath();
  ctx.moveTo(f.x, f.y - 10 * z); ctx.lineTo(f2.x, f2.y - 10 * z);
  ctx.moveTo(f.x, f.y - 19 * z); ctx.lineTo(f2.x, f2.y - 19 * z);
  ctx.stroke();
  for (let i = 0; i <= 4; i++) {
    const px = f.x + (f2.x - f.x) * i / 4;
    ctx.fillStyle = '#6b4a2c';
    ctx.fillRect(px - 2 * z, f.y - 24 * z, 4 * z, 24 * z);
  }
  // Crates and a barrel west of the tower.
  const c = cam.toScreen(beacon.x - 78, beacon.y + 26);
  ctx.fillStyle = '#9c6b30';
  ctx.fillRect(c.x - 13 * z, c.y - 13 * z, 26 * z, 13 * z);
  ctx.fillRect(c.x - 10 * z, c.y - 25 * z, 20 * z, 12 * z);
  ctx.fillStyle = '#7a4f24';
  ctx.beginPath(); ctx.ellipse(c.x + 24 * z, c.y - 6 * z, 8 * z, 10 * z, 0, 0, Math.PI * 2); ctx.fill();
}
