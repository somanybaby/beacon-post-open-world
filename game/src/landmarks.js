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

function poly(ctx, sx, sy, z, pts, fill, stroke, lw) {
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(sx + px * z, sy + py * z) : ctx.moveTo(sx + px * z, sy + py * z)));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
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
  const z = cam.zoom, ink = Math.max(1.2, 2.0 * z);
  ctx.textAlign = 'center'; ctx.fillStyle = '#2e3a34';
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.fillStyle = 'rgba(200,154,106,0.55)'; ctx.beginPath(); ctx.ellipse(s.x, s.y + 18 * z, 62 * z, 36 * z, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(130,122,108,0.6)';
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + 0.15; ctx.beginPath(); ctx.ellipse(s.x + Math.cos(a) * 60 * z, s.y + (18 + Math.sin(a) * 35) * z, 4.2 * z, 2.6 * z, a, 0, Math.PI * 2); ctx.fill(); }
  drawShadow(ctx, cam, beacon.x, beacon.y, 50);
  if (lit) {
    const flicker = 0.82 + 0.18 * Math.sin(time * 2 + beacon.x);
    const gb = ctx.createRadialGradient(s.x, s.y + 2 * z, 8 * z, s.x, s.y + 2 * z, 66 * z);
    gb.addColorStop(0, 'rgba(255,224,120,' + (0.34 * flicker) + ')'); gb.addColorStop(1, 'rgba(255,224,120,0)');
    ctx.fillStyle = gb; ctx.beginPath(); ctx.ellipse(s.x, s.y + 2 * z, 66 * z, 26 * z, 0, 0, Math.PI * 2); ctx.fill();
    const grad = ctx.createLinearGradient(s.x, s.y - 340 * z, s.x, s.y - 70 * z);
    grad.addColorStop(0, 'rgba(255,236,150,0)'); grad.addColorStop(1, 'rgba(255,236,150,' + (0.8 * flicker) + ')');
    poly(ctx, s.x, s.y, z, [[-30, -68], [30, -68], [112, -350], [-112, -350]], grad);
    const inner = ctx.createLinearGradient(s.x, s.y - 340 * z, s.x, s.y - 76 * z);
    inner.addColorStop(0, 'rgba(255,248,195,0)'); inner.addColorStop(1, 'rgba(255,248,195,' + (0.45 * flicker) + ')');
    poly(ctx, s.x, s.y, z, [[-14, -76], [14, -76], [48, -345], [-48, -345]], inner);
    const halo = ctx.createRadialGradient(s.x, s.y - 125 * z, 4 * z, s.x, s.y - 125 * z, 58 * z);
    halo.addColorStop(0, 'rgba(255,240,170,' + (0.65 * flicker) + ')'); halo.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(s.x, s.y - 125 * z, 58 * z, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#8b877d'; ctx.beginPath(); ctx.ellipse(s.x, s.y + 1 * z, 32 * z, 10 * z, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#26302a'; ctx.lineWidth = ink; ctx.stroke();
  for (const [pts, col, st] of [[[[ -29, 0], [-27, -10], [27, -10], [29, 0]], '#8b877d'], [[[-29, 0], [-27, -10], [-4, -10], [-4, 0]], '#a8a397'], [[[6, -10], [27, -10], [29, 0], [6, 0]], '#66625a'], [[[-29, 0], [-27, -10], [27, -10], [29, 0]], null, '#26302a']]) poly(ctx, s.x, s.y, z, pts, col, st, ink);
  const shaft = [[-26, -8], [-20, -114], [20, -114], [26, -8]];
  ctx.save(); ctx.beginPath(); shaft.forEach(([px, py], i) => (i ? ctx.lineTo(s.x + px * z, s.y + py * z) : ctx.moveTo(s.x + px * z, s.y + py * z))); ctx.closePath();
  ctx.fillStyle = '#efe7d4'; ctx.fill(); ctx.clip();
  ctx.fillStyle = '#c8422d'; for (const [by, bh] of [[-92, 16], [-58, 16], [-26, 15]]) ctx.fillRect(s.x - 28 * z, s.y + by * z, 56 * z, bh * z);
  ctx.strokeStyle = 'rgba(90,78,62,0.22)'; ctx.lineWidth = Math.max(0.8, 1.1 * z); ctx.beginPath();
  for (const cy of [-96, -74, -60, -40, -28]) { ctx.moveTo(s.x - 28 * z, s.y + cy * z); ctx.lineTo(s.x + 28 * z, s.y + cy * z); }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,252,235,0.22)'; ctx.fillRect(s.x - 27 * z, s.y - 115 * z, 18 * z, 110 * z);
  ctx.fillStyle = 'rgba(52,38,28,0.28)'; ctx.fillRect(s.x + 5 * z, s.y - 115 * z, 23 * z, 110 * z);
  ctx.restore();
  poly(ctx, s.x, s.y, z, shaft, null, '#26302a', ink);
  ctx.fillStyle = '#d8d2c4'; ctx.strokeStyle = '#26302a'; ctx.lineWidth = Math.max(1, 1.5 * z);
  ctx.beginPath(); ctx.arc(s.x, s.y - 23 * z, 8.5 * z, Math.PI, 0); ctx.lineTo(s.x + 8.5 * z, s.y - 8 * z); ctx.lineTo(s.x - 8.5 * z, s.y - 8 * z); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4a3524'; ctx.beginPath(); ctx.arc(s.x, s.y - 22 * z, 6 * z, Math.PI, 0); ctx.lineTo(s.x + 6 * z, s.y - 8 * z); ctx.lineTo(s.x - 6 * z, s.y - 8 * z); ctx.closePath(); ctx.fill();
  for (const py of [-66, -102]) {
    ctx.fillStyle = '#2d3e46'; ctx.beginPath(); ctx.arc(s.x, s.y + py * z, 4.4 * z, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(s.x - 1.4 * z, s.y + (py - 1.4) * z, 1.3 * z, 0, Math.PI * 2); ctx.fill();
  }
  poly(ctx, s.x, s.y, z, [[-27, -114], [-25, -121], [25, -121], [27, -114]], '#59554d', '#26302a', ink);
  if (lit) {
    // Back half of the sparkle orbit (behind the lantern glass).
    for (let i = 0; i < 8; i++) {
      const a = time * 1.4 + i * Math.PI / 4;
      if (Math.sin(a) >= 0) continue;
      const px = s.x + Math.cos(a) * 34 * z, py = s.y - 129.5 * z + Math.sin(a) * 5.5 * z;
      ctx.fillStyle = 'rgba(255,244,170,0.42)';
      ctx.beginPath(); ctx.arc(px, py, 3.8 * z, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff6b0';
      ctx.beginPath(); ctx.arc(px, py, 2.1 * z, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = lit ? '#fff39c' : '#dbe8ea'; ctx.fillRect(s.x - 15 * z, s.y - 138 * z, 30 * z, 17 * z);
  if (lit) { ctx.fillStyle = '#ffe852'; ctx.beginPath(); ctx.arc(s.x, s.y - 129 * z, 7.5 * z, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = '#252c2b'; ctx.lineWidth = Math.max(1, 1.5 * z); ctx.strokeRect(s.x - 15 * z, s.y - 138 * z, 30 * z, 17 * z);
  ctx.beginPath();
  for (const mx of [-7, 0, 7]) { ctx.moveTo(s.x + mx * z, s.y - 138 * z); ctx.lineTo(s.x + mx * z, s.y - 121 * z); }
  for (let i = -3; i <= 3; i++) { ctx.moveTo(s.x + i * 8.2 * z, s.y - 121 * z); ctx.lineTo(s.x + i * 8.2 * z, s.y - 129 * z); }
  ctx.moveTo(s.x - 25 * z, s.y - 129 * z); ctx.lineTo(s.x + 25 * z, s.y - 129 * z); ctx.stroke();
  ctx.fillStyle = '#365256'; ctx.beginPath(); ctx.moveTo(s.x - 17 * z, s.y - 138 * z); ctx.quadraticCurveTo(s.x, s.y - 157 * z, s.x + 17 * z, s.y - 138 * z); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#54787c'; ctx.beginPath(); ctx.moveTo(s.x - 14 * z, s.y - 139 * z); ctx.quadraticCurveTo(s.x - 4 * z, s.y - 151 * z, s.x - 1 * z, s.y - 139 * z); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#26302a'; ctx.lineWidth = ink; ctx.beginPath(); ctx.moveTo(s.x - 17 * z, s.y - 138 * z); ctx.quadraticCurveTo(s.x, s.y - 157 * z, s.x + 17 * z, s.y - 138 * z); ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = lit ? '#d4a638' : '#2c383a'; ctx.lineWidth = Math.max(1.2, 2.0 * z); ctx.beginPath(); ctx.moveTo(s.x, s.y - 148 * z); ctx.lineTo(s.x, s.y - 159 * z); ctx.stroke();
  ctx.fillStyle = lit ? '#f2c954' : '#4a5a5e'; ctx.beginPath(); ctx.arc(s.x, s.y - 159 * z, 2.8 * z, 0, Math.PI * 2); ctx.fill();
  if (!lit) { ctx.strokeStyle = '#26302a'; ctx.lineWidth = Math.max(0.9, 1.2 * z); ctx.stroke(); }
  if (lit) {
    // Front half of the sparkle orbit — tightly framing the lantern glass
    // (never touching the dome cap above or the gallery/tower wall below).
    for (let i = 0; i < 8; i++) {
      const a = time * 1.4 + i * Math.PI / 4;
      if (Math.sin(a) < 0) continue;
      const px = s.x + Math.cos(a) * 34 * z, py = s.y - 129.5 * z + Math.sin(a) * 5.5 * z;
      ctx.fillStyle = 'rgba(255,244,170,0.45)';
      ctx.beginPath(); ctx.arc(px, py, 4.2 * z, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff6b0';
      ctx.beginPath(); ctx.arc(px, py, 2.5 * z, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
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
  ctx.textAlign = 'center'; ctx.fillStyle = '#2e3a34';
  const s = cam.toScreen(piece.x, piece.y);
  const z = cam.zoom;
  if (piece.kind !== 'peak' && piece.kind !== 'volcano') {
    drawShadow(ctx, cam, piece.x, piece.y, piece.kind === 'tower' ? 30 : 90);
  }
  if (piece.kind === 'peak') {
    const ink = Math.max(1.2, 2.2 * z);
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // Soft feathered ground shadow under the curved alpine base.
    ctx.save();
    ctx.translate(s.x, s.y + 8 * z);
    ctx.scale(1, 0.24);
    const sg = ctx.createRadialGradient(0, 0, 36 * z, 0, 0, 192 * z);
    sg.addColorStop(0, 'rgba(18,30,20,0.34)');
    sg.addColorStop(0.68, 'rgba(18,30,20,0.17)');
    sg.addColorStop(1, 'rgba(18,30,20,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(0, 0, 192 * z, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Continuous solid back massif panel behind all side facets: guarantees
    // zero background bleed anywhere inside the mountain outline.
    ctx.fillStyle = '#5a7078';
    ctx.beginPath();
    ctx.moveTo(s.x - 165 * z, s.y + 2 * z);
    ctx.lineTo(s.x - 134 * z, s.y - 44 * z);
    ctx.lineTo(s.x - 82 * z, s.y - 118 * z);
    ctx.lineTo(s.x - 58 * z, s.y - 80 * z);
    ctx.lineTo(s.x - 58 * z, s.y - 112 * z);
    ctx.lineTo(s.x, s.y - 238 * z);
    ctx.lineTo(s.x + 62 * z, s.y - 108 * z);
    ctx.lineTo(s.x + 60 * z, s.y - 76 * z);
    ctx.lineTo(s.x + 86 * z, s.y - 108 * z);
    ctx.lineTo(s.x + 138 * z, s.y - 42 * z);
    ctx.lineTo(s.x + 165 * z, s.y + 2 * z);
    ctx.quadraticCurveTo(s.x, s.y + 24 * z, s.x - 165 * z, s.y + 2 * z);
    ctx.closePath();
    ctx.fill();
    for (const [pts, col, st] of [
      [[[-165, 2], [-134, -44], [-82, -118], [-44, -52], [-40, 13], [-108, 9]], '#7e9498'],
      [[[-82, -118], [-64, -56], [-40, 13], [-44, -52]], '#4f666c'],
      [[[-110, -76], [-82, -118], [-68, -68], [-90, -58]], '#f8f9f5'],
      [[[-82, -118], [-58, -72], [-68, -68]], '#a9c2cc'],
      [[[44, 13], [54, -58], [86, -108], [138, -42], [165, 2], [108, 9]], '#4f666c'],
      [[[54, -58], [86, -108], [82, 11], [44, 13]], '#7e9498'],
      [[[68, -76], [86, -108], [84, -64]], '#e7eef0'],
      [[[86, -108], [112, -72], [84, -64]], '#7e9aa8'],
      // Main peak solid under-panel + side and central facets (closing the inverted-V).
      [[[-112, 8], [-58, -112], [0, -238], [62, -108], [114, 8], [56, 13], [0, 14], [-56, 13]], '#5c747e'],
      [[[-112, 8], [-58, -112], [-22, -62], [-26, 14], [-68, 12]], '#6b7c80'],
      [[[20, -64], [62, -108], [114, 8], [68, 12], [28, 14]], '#4b5c62'],
      [[[-26, 14], [2, -102], [4, 14]], '#829aa4'],
      [[[2, -102], [28, 14], [4, 14]], '#536d78'],
      [[[-58, -112], [0, -238], [-18, -124], [-22, -62]], '#f8f9f5'],
      [[[-18, -124], [0, -238], [2, -102], [-26, 14], [-22, -62]], '#e7eef0'],
      [[[0, -238], [26, -128], [2, -102]], '#a9c2cc'],
      [[[0, -238], [62, -108], [26, -128]], '#7e9aa8'],
      [[[2, -102], [26, -128], [62, -108], [28, 14]], '#5d7b8a'],
    ]) poly(ctx, s.x, s.y, z, pts, col, st, ink);
    // Open upper ridge silhouettes (no razor-flat bottom line across the base;
    // sub-peak lines terminate cleanly where they meet the main peak slopes).
    ctx.strokeStyle = '#223034'; ctx.lineWidth = ink;
    ctx.beginPath();
    ctx.moveTo(s.x - 165 * z, s.y + 2 * z); ctx.lineTo(s.x - 134 * z, s.y - 44 * z); ctx.lineTo(s.x - 82 * z, s.y - 118 * z); ctx.lineTo(s.x - 67 * z, s.y - 92 * z);
    ctx.moveTo(s.x + 72 * z, s.y - 86 * z); ctx.lineTo(s.x + 86 * z, s.y - 108 * z); ctx.lineTo(s.x + 138 * z, s.y - 42 * z); ctx.lineTo(s.x + 165 * z, s.y + 2 * z);
    ctx.moveTo(s.x - 112 * z, s.y + 8 * z); ctx.lineTo(s.x - 58 * z, s.y - 112 * z); ctx.lineTo(s.x, s.y - 238 * z); ctx.lineTo(s.x + 62 * z, s.y - 108 * z); ctx.lineTo(s.x + 114 * z, s.y + 8 * z);
    ctx.moveTo(s.x, s.y - 238 * z); ctx.lineTo(s.x + 2 * z, s.y - 102 * z); ctx.lineTo(s.x + 4 * z, s.y + 14 * z);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(34,48,52,0.55)'; ctx.lineWidth = Math.max(0.9, 1.3 * z); ctx.beginPath();
    for (const [ax, ay, bx, by] of [[0, -238, -18, -124], [-18, -124, -22, -62], [-22, -62, -26, 14], [0, -238, 26, -128], [26, -128, 62, -108], [2, -102, 28, 14], [-82, -118, -74, -84], [86, -108, 84, -64]]) { ctx.moveTo(s.x + ax * z, s.y + ay * z); ctx.lineTo(s.x + bx * z, s.y + by * z); }
    ctx.stroke();
    // Grounded curved alpine foothill skirt blending the base into the meadow.
    for (const [x0, y0, cx1, cy1, x1, y1, cx2, cy2, col] of [
      [-172, 4, -122, -7, -52, 11, -116, 16, '#6e837a'],
      [52, 11, 120, -6, 172, 4, 116, 16, '#526864'],
      [-74, 10, 0, 1, 74, 10, 0, 20, '#617772'],
    ]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(s.x + x0 * z, s.y + y0 * z);
      ctx.quadraticCurveTo(s.x + cx1 * z, s.y + cy1 * z, s.x + x1 * z, s.y + y1 * z);
      ctx.quadraticCurveTo(s.x + cx2 * z, s.y + cy2 * z, s.x + x0 * z, s.y + y0 * z);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(34,48,52,0.38)'; ctx.lineWidth = Math.max(0.9, 1.3 * z);
    ctx.beginPath();
    ctx.moveTo(s.x - 170 * z, s.y + 4 * z); ctx.quadraticCurveTo(s.x - 116 * z, s.y - 6 * z, s.x - 54 * z, s.y + 10 * z);
    ctx.moveTo(s.x + 54 * z, s.y + 10 * z); ctx.quadraticCurveTo(s.x + 116 * z, s.y - 5 * z, s.x + 170 * z, s.y + 4 * z);
    ctx.stroke();
    ctx.fillStyle = '#d84b35'; ctx.fillRect(s.x, s.y - 245 * z, 3 * z, 16 * z);
    poly(ctx, s.x, s.y, z, [[3, -245], [19, -240], [3, -235]], '#d84b35');
    ctx.restore();
  } else if (piece.kind === 'volcano') {
    const ink = Math.max(1.2, 2.2 * z);
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // Soft feathered ground shadow under the volcanic base.
    ctx.save();
    ctx.translate(s.x, s.y + 8 * z);
    ctx.scale(1, 0.24);
    const vg = ctx.createRadialGradient(0, 0, 42 * z, 0, 0, 198 * z);
    vg.addColorStop(0, 'rgba(18,22,20,0.38)');
    vg.addColorStop(0.68, 'rgba(18,22,20,0.18)');
    vg.addColorStop(1, 'rgba(18,22,20,0)');
    ctx.fillStyle = vg;
    ctx.beginPath(); ctx.arc(0, 0, 198 * z, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    const glow = ctx.createRadialGradient(s.x, s.y - 154 * z, 10 * z, s.x, s.y - 154 * z, 95 * z);
    glow.addColorStop(0, 'rgba(255,90,28,0.48)'); glow.addColorStop(1, 'rgba(255,90,28,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(s.x, s.y - 154 * z, 95 * z, 0, Math.PI * 2); ctx.fill();
    for (const [pts, col, st] of [
      [[[-175, 2], [-146, -24], [-116, -12], [-96, -34], [98, -32], [126, -14], [150, -26], [175, 2], [116, 10], [0, 14], [-116, 10]], '#48494c'],
      [[[-146, -24], [-116, -12], [-96, -34], [-126, 8]], '#5b5856'],
      [[[-136, 7], [-38, -156], [-18, -152], [-66, 12]], '#3f4348'],
      [[[-66, 12], [-18, -152], [4, -150], [-4, 14]], '#54565a'],
      [[[-4, 14], [4, -150], [22, -152], [58, 12]], '#3f4348'],
      [[[58, 12], [22, -152], [38, -156], [136, 7]], '#2b2f35'],
    ]) poly(ctx, s.x, s.y, z, pts, col, st, ink);
    // Open skyline strokes for foothills and cone (no straight bottom line;
    // outer crags terminate cleanly where they meet the main cone flanks).
    ctx.strokeStyle = '#1b1f24'; ctx.lineWidth = ink;
    ctx.beginPath();
    ctx.moveTo(s.x - 175 * z, s.y + 2 * z); ctx.lineTo(s.x - 146 * z, s.y - 24 * z); ctx.lineTo(s.x - 123 * z, s.y - 15 * z);
    ctx.moveTo(s.x + 124 * z, s.y - 14 * z); ctx.lineTo(s.x + 150 * z, s.y - 26 * z); ctx.lineTo(s.x + 175 * z, s.y + 2 * z);
    ctx.moveTo(s.x - 136 * z, s.y + 7 * z); ctx.lineTo(s.x - 38 * z, s.y - 156 * z); ctx.lineTo(s.x + 38 * z, s.y - 156 * z); ctx.lineTo(s.x + 136 * z, s.y + 7 * z);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(27,31,36,0.65)'; ctx.lineWidth = Math.max(1, 1.4 * z); ctx.beginPath();
    for (const [ax, ay, bx, by] of [[-18, -152, -66, 12], [4, -150, -4, 14], [22, -152, 58, 12]]) { ctx.moveTo(s.x + ax * z, s.y + ay * z); ctx.lineTo(s.x + bx * z, s.y + by * z); }
    ctx.stroke();
    // Grounded curved basalt foothill apron along the base.
    for (const [x0, y0, cx1, cy1, x1, y1, cx2, cy2, col] of [
      [-182, 4, -124, -8, -50, 12, -118, 17, '#585654'],
      [50, 12, 122, -7, 182, 4, 118, 17, '#3a3d42'],
      [-76, 11, 0, 2, 76, 11, 0, 21, '#494b4e'],
    ]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(s.x + x0 * z, s.y + y0 * z);
      ctx.quadraticCurveTo(s.x + cx1 * z, s.y + cy1 * z, s.x + x1 * z, s.y + y1 * z);
      ctx.quadraticCurveTo(s.x + cx2 * z, s.y + cy2 * z, s.x + x0 * z, s.y + y0 * z);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(27,31,36,0.42)'; ctx.lineWidth = Math.max(0.9, 1.3 * z);
    ctx.beginPath();
    ctx.moveTo(s.x - 180 * z, s.y + 4 * z); ctx.quadraticCurveTo(s.x - 118 * z, s.y - 6 * z, s.x - 52 * z, s.y + 11 * z);
    ctx.moveTo(s.x + 52 * z, s.y + 11 * z); ctx.quadraticCurveTo(s.x + 118 * z, s.y - 5 * z, s.x + 180 * z, s.y + 4 * z);
    ctx.stroke();
    const veins = [[[-18, -150], [-42, -110], [-36, -80], [-62, -40]], [[-4, -148], [-12, -104], [-2, -68], [-14, -30]], [[14, -148], [32, -114], [24, -78], [46, -38]], [[26, -150], [58, -102], [74, -64], [96, -28]]];
    for (const [col, lw] of [['#f04c20', 4.2 * z], ['#ffc442', 1.8 * z]]) {
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
      for (const v of veins) v.forEach(([vx, vy], i) => (i ? ctx.lineTo(s.x + vx * z, s.y + vy * z) : ctx.moveTo(s.x + vx * z, s.y + vy * z)));
      ctx.stroke();
    }
    ctx.fillStyle = '#241d1c'; ctx.beginPath(); ctx.ellipse(s.x, s.y - 156 * z, 40 * z, 11.5 * z, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1b1f24'; ctx.lineWidth = ink; ctx.stroke();
    for (const [col, rx, ry] of [['#e8451e', 30, 8], ['#ff8a24', 21, 5.5], ['#ffe268', 11, 3]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(s.x, s.y - 156 * z, rx * z, ry * z, 0, 0, Math.PI * 2); ctx.fill(); }
    for (let i = 0; i < 3; i++) {
      const puff = (time * 14 + i * 40) % 120;
      ctx.fillStyle = 'rgba(230,230,230,' + (0.5 - puff * 0.003) + ')';
      ctx.beginPath(); ctx.arc(s.x + (10 + puff * 0.35) * z, s.y - (178 + puff) * z, (13 + puff * 0.28) * z, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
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
  const roofColors = ['#a34a32', '#5a7a9c', '#7a4a6b', '#a34a32', '#4a7a5c', '#b06a2c'];
  for (let i = 0; i < village.houses; i++) {
    // A real grid: two rows of three, spaced wider than a house, so no
    // two houses ever stack on top of each other.
    const hx = village.x + (i % 3) * 100 - 100;
    const hy = village.y + Math.floor(i / 3) * 88 - 44;
    const s = cam.toScreen(hx, hy);
    drawShadow(ctx, cam, hx, hy, 34);
    ctx.fillStyle = i % 2 ? '#e6d7b8' : '#dcc7ef';
    ctx.fillRect(s.x - 26 * z, s.y - 30 * z, 52 * z, 30 * z);
    ctx.fillStyle = roofColors[i % roofColors.length];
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
    ctx.fillStyle = '#c94f38';
    ctx.fillRect(s.x - 19 * z, s.y - 10 * z, 11 * z, 4 * z); // flower box
    ctx.fillStyle = '#6b4a2c';
    ctx.fillRect(s.x + 4 * z, s.y - 18 * z, 10 * z, 18 * z);
    // Stepping stones from the door.
    ctx.fillStyle = '#b8b0a0';
    ctx.beginPath(); ctx.ellipse(s.x + 9 * z, s.y + 7 * z, 7 * z, 3.4 * z, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s.x + 9 * z, s.y + 17 * z, 7 * z, 3.4 * z, 0, 0, Math.PI * 2); ctx.fill();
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
  const z = cam.zoom, ink = Math.max(1.1, 1.8 * z), thin = Math.max(1, 1.3 * z);
  ctx.textAlign = 'center'; ctx.fillStyle = '#2e3a34';
  const hx = beacon.x + 92, hy = beacon.y + 42;
  const s = cam.toScreen(hx, hy);
  ctx.save(); ctx.lineJoin = 'round';
  drawShadow(ctx, cam, hx, hy, 30);
  ctx.fillStyle = '#7e7a72'; ctx.fillRect(s.x - 26 * z, s.y - 4 * z, 52 * z, 5 * z);
  ctx.strokeStyle = '#2a3028'; ctx.lineWidth = thin; ctx.strokeRect(s.x - 26 * z, s.y - 4 * z, 52 * z, 5 * z);
  ctx.fillStyle = '#e6d7b8'; ctx.fillRect(s.x - 24 * z, s.y - 28 * z, 48 * z, 24 * z);
  ctx.fillStyle = 'rgba(72,56,40,0.22)'; ctx.fillRect(s.x + 8 * z, s.y - 28 * z, 16 * z, 24 * z);
  ctx.strokeStyle = '#5c422a'; ctx.lineWidth = Math.max(1.2, 2.0 * z); ctx.beginPath();
  for (const tx of [-23, 23]) { ctx.moveTo(s.x + tx * z, s.y - 28 * z); ctx.lineTo(s.x + tx * z, s.y - 4 * z); }
  ctx.moveTo(s.x - 23 * z, s.y - 18 * z); ctx.lineTo(s.x - 16 * z, s.y - 27 * z); ctx.moveTo(s.x + 23 * z, s.y - 18 * z); ctx.lineTo(s.x + 16 * z, s.y - 27 * z); ctx.stroke();
  ctx.strokeStyle = '#2a3028'; ctx.lineWidth = ink; ctx.strokeRect(s.x - 24 * z, s.y - 28 * z, 48 * z, 24 * z);
  ctx.fillStyle = '#7d766b'; ctx.fillRect(s.x + 11 * z, s.y - 46 * z, 7 * z, 15 * z); ctx.lineWidth = thin; ctx.strokeRect(s.x + 11 * z, s.y - 46 * z, 7 * z, 15 * z);
  const cp = ((time || 0) * 10 + beacon.x) % 28;
  ctx.fillStyle = 'rgba(235,235,235,' + (0.48 - cp * 0.012) + ')'; ctx.beginPath(); ctx.arc(s.x + (15 + cp * 0.3) * z, s.y - (50 + cp) * z, (3.5 + cp * 0.14) * z, 0, Math.PI * 2); ctx.fill();
  poly(ctx, s.x, s.y, z, [[-31, -26], [0, -46], [0, -26]], '#4d6e8c'); poly(ctx, s.x, s.y, z, [[0, -46], [31, -26], [0, -26]], '#37526c');
  ctx.strokeStyle = 'rgba(28,42,58,0.45)'; ctx.lineWidth = thin; ctx.beginPath();
  ctx.moveTo(s.x - 22 * z, s.y - 32 * z); ctx.lineTo(s.x + 22 * z, s.y - 32 * z); ctx.moveTo(s.x - 13 * z, s.y - 38 * z); ctx.lineTo(s.x + 13 * z, s.y - 38 * z); ctx.moveTo(s.x, s.y - 46 * z); ctx.lineTo(s.x, s.y - 26 * z); ctx.stroke();
  poly(ctx, s.x, s.y, z, [[-31, -26], [0, -46], [31, -26]], null, '#2a3028', ink);
  ctx.fillStyle = '#ffe95e'; ctx.fillRect(s.x - 16 * z, s.y - 20 * z, 10 * z, 9 * z);
  ctx.strokeStyle = '#5c422a'; ctx.lineWidth = thin; ctx.strokeRect(s.x - 16 * z, s.y - 20 * z, 10 * z, 9 * z);
  ctx.beginPath(); ctx.moveTo(s.x - 11 * z, s.y - 20 * z); ctx.lineTo(s.x - 11 * z, s.y - 11 * z); ctx.moveTo(s.x - 16 * z, s.y - 15.5 * z); ctx.lineTo(s.x - 6 * z, s.y - 15.5 * z); ctx.stroke();
  ctx.fillStyle = '#6b4a2c'; ctx.fillRect(s.x + 4 * z, s.y - 19 * z, 10 * z, 15 * z);
  ctx.fillStyle = '#52361e'; ctx.fillRect(s.x + 6 * z, s.y - 17 * z, 6 * z, 5 * z);
  ctx.strokeStyle = '#2a3028'; ctx.strokeRect(s.x + 4 * z, s.y - 19 * z, 10 * z, 15 * z);
  // Fence in two runs with a gate gap where the road comes in: a single
  // run straight across the road read as a barrier, not a yard fence.
  const fenceRuns = [[-105, -30], [38, 128]];
  ctx.strokeStyle = '#8a6b42';
  ctx.lineWidth = 3 * z;
  for (const [rx0, rx1] of fenceRuns) {
    const a = cam.toScreen(beacon.x + rx0, beacon.y + 58);
    const b = cam.toScreen(beacon.x + rx1, beacon.y + 58);
    ctx.strokeStyle = '#8a6b42'; ctx.lineWidth = 3 * z;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - 10 * z); ctx.lineTo(b.x, b.y - 10 * z);
    ctx.moveTo(a.x, a.y - 19 * z); ctx.lineTo(b.x, b.y - 19 * z);
    ctx.stroke();
    const posts = Math.max(2, Math.round((rx1 - rx0) / 26));
    for (let i = 0; i <= posts; i++) {
      const px = a.x + (b.x - a.x) * i / posts;
      ctx.fillStyle = '#6b4a2c';
      ctx.fillRect(px - 2 * z, a.y - 24 * z, 4 * z, 24 * z);
      ctx.strokeStyle = '#2a3028'; ctx.lineWidth = Math.max(0.9, 1.1 * z); ctx.strokeRect(px - 2 * z, a.y - 24 * z, 4 * z, 24 * z);
    }
  }
  // Gate posts stand taller, and carry the yard lanterns.
  const f = cam.toScreen(beacon.x - 30, beacon.y + 58);
  const f2 = cam.toScreen(beacon.x + 38, beacon.y + 58);
  ctx.fillStyle = '#5a3d22'; ctx.strokeStyle = '#2a3028'; ctx.lineWidth = thin;
  ctx.fillRect(f.x - 3 * z, f.y - 34 * z, 6 * z, 34 * z); ctx.strokeRect(f.x - 3 * z, f.y - 34 * z, 6 * z, 34 * z);
  ctx.fillRect(f2.x - 3 * z, f2.y - 34 * z, 6 * z, 34 * z); ctx.strokeRect(f2.x - 3 * z, f2.y - 34 * z, 6 * z, 34 * z);
  // Crates and a barrel west of the tower.
  const c = cam.toScreen(beacon.x - 78, beacon.y + 26);
  ctx.fillStyle = '#9c6b30';
  ctx.fillRect(c.x - 13 * z, c.y - 13 * z, 26 * z, 13 * z); ctx.strokeRect(c.x - 13 * z, c.y - 13 * z, 26 * z, 13 * z);
  ctx.fillRect(c.x - 10 * z, c.y - 25 * z, 20 * z, 12 * z); ctx.strokeRect(c.x - 10 * z, c.y - 25 * z, 20 * z, 12 * z);
  ctx.fillStyle = '#7a4f24';
  ctx.beginPath(); ctx.ellipse(c.x + 24 * z, c.y - 6 * z, 8 * z, 10 * z, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#383c40'; ctx.lineWidth = Math.max(1, 1.6 * z);
  ctx.beginPath(); ctx.moveTo(c.x + 17 * z, c.y - 10 * z); ctx.lineTo(c.x + 31 * z, c.y - 10 * z); ctx.moveTo(c.x + 17 * z, c.y - 2 * z); ctx.lineTo(c.x + 31 * z, c.y - 2 * z); ctx.stroke();
  ctx.restore();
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
  const z = cam.zoom, ink = Math.max(1.1, 1.6 * z);
  ctx.textAlign = 'center'; ctx.fillStyle = '#aba496';
  ctx.save(); ctx.lineJoin = 'round';
  // Seven standing stones arranged cleanly around the ring: back-left trilithon
  // sits clear left of the flagpole, back-right stands clear right of the blue
  // pennant, and the two right-hand pillars are well separated horizontally.
  const stones = [
    { dx: -20, dy: -41, h: 46, lintel: 'R' },
    { dx: 52, dy: -32, h: 40 },
    { dx: -58, dy: -30, h: 44, lintel: 'L' },
    { dx: 80, dy: 8, h: 38 },
    { dx: -80, dy: 9, h: 36 },
    { dx: -41, dy: 36, h: 46 },
    { dx: 36, dy: 38, h: 42 },
  ];
  const drawPillar = (st) => {
    const s = cam.toScreen(cx + st.dx, cy + st.dy), h = st.h;
    ctx.fillStyle = 'rgba(20,30,16,0.25)'; ctx.beginPath(); ctx.ellipse(s.x, s.y + 1 * z, 15 * z, 4.5 * z, 0, 0, Math.PI * 2); ctx.fill();
    poly(ctx, s.x, s.y, z, [[-11, 0], [-8.5, -h], [0, -h - 4], [0, 0]], '#aba496');
    poly(ctx, s.x, s.y, z, [[0, -h - 4], [7.5, -h - 2], [11, 0], [0, 0]], '#756e62');
    poly(ctx, s.x, s.y, z, [[-11, 0], [-8.5, -h], [0, -h - 4], [7.5, -h - 2], [11, 0]], null, '#2d2b26', ink);
    ctx.fillStyle = '#567844'; ctx.beginPath(); ctx.arc(s.x - 8 * z, s.y - 1 * z, 3.4 * z, Math.PI, 0); ctx.arc(s.x + 7 * z, s.y - 1 * z, 3.0 * z, Math.PI, 0); ctx.fill();
  };
  for (const st of stones) if (st.dy < 0) drawPillar(st);
  // Lintel rests cleanly ON TOP of the two back-left pillars after they are drawn
  // so no pillar cap pokes above the lintel slab.
  const stL = stones.find((st) => st.lintel === 'L');
  const stR = stones.find((st) => st.lintel === 'R');
  const pL = cam.toScreen(cx + stL.dx, cy + stL.dy), pR = cam.toScreen(cx + stR.dx, cy + stR.dy);
  const tL = { x: pL.x, y: pL.y - stL.h * z }, tR = { x: pR.x, y: pR.y - stR.h * z };
  const mx = (tL.x + tR.x) / 2, my = (tL.y + tR.y) / 2;
  ctx.fillStyle = '#756e62'; ctx.strokeStyle = '#2d2b26'; ctx.lineWidth = ink;
  ctx.beginPath();
  ctx.moveTo(tL.x - 13 * z, tL.y - 10 * z);
  ctx.quadraticCurveTo(mx, my - 17 * z, tR.x + 13 * z, tR.y - 10 * z);
  ctx.lineTo(tR.x + 11 * z, tR.y + 1 * z);
  ctx.quadraticCurveTo(mx, my - 4 * z, tL.x - 11 * z, tL.y + 1 * z);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#aba496'; ctx.lineWidth = 2.6 * z; ctx.beginPath();
  ctx.moveTo(tL.x - 11 * z, tL.y - 9 * z); ctx.quadraticCurveTo(mx, my - 15 * z, tR.x + 7 * z, tR.y - 9 * z); ctx.stroke();
  ctx.strokeStyle = 'rgba(45,43,38,0.55)'; ctx.lineWidth = Math.max(0.9, 1.1 * z); ctx.beginPath();
  ctx.moveTo(mx - 6 * z, my - 11 * z); ctx.lineTo(mx - 2 * z, my - 4 * z);
  ctx.moveTo(mx + 8 * z, my - 10 * z); ctx.lineTo(mx + 6 * z, my - 3 * z); ctx.stroke();
  // Center flagpole and blue pennant drawn in open space ahead of the back stones.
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
  for (const st of stones) if (st.dy >= 0) drawPillar(st);
  ctx.restore();
}

// A lone farmstead in the north-west meadow: cottage, kitchen garden,
// haystacks and a fence. It gives the cover's empty grass a homestead
// to rest the eye on, drawn in the same depth sort as the villages.
export function drawFarmstead(ctx, cam, time) {
  const fx = 1250, fy = 2450;
  const z = cam.zoom, ink = Math.max(1.1, 1.7 * z);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5a4632';
  const s = cam.toScreen(fx, fy);
  ctx.save(); ctx.lineJoin = 'round';
  const wp = cam.toScreen(fx - 315, fy - 83);
  ctx.fillStyle = '#6e5638'; ctx.fillRect(wp.x, wp.y, 140 * z, 76 * z);
  ctx.fillStyle = '#d8ba5c'; ctx.fillRect(wp.x + 4 * z, wp.y + 4 * z, 132 * z, 68 * z);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#e8cf78' : '#b8963e'; ctx.fillRect(wp.x + 6 * z, wp.y + (7 + i * 10.5) * z, 128 * z, 5.5 * z); }
  ctx.strokeStyle = 'rgba(44,36,24,0.5)'; ctx.lineWidth = Math.max(1, 1.4 * z); ctx.strokeRect(wp.x, wp.y, 140 * z, 76 * z);
  const gp = cam.toScreen(fx - 283, fy + 28);
  ctx.fillStyle = '#6e5638'; ctx.fillRect(gp.x, gp.y, 136 * z, 74 * z);
  ctx.fillStyle = '#86a854'; ctx.fillRect(gp.x + 4 * z, gp.y + 4 * z, 128 * z, 66 * z);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = '#6e5638'; ctx.fillRect(gp.x + 6 * z, gp.y + (11 + i * 12.5) * z, 124 * z, 3.2 * z);
    ctx.fillStyle = '#a8cb6e'; for (let k = 0; k < 7; k++) { ctx.beginPath(); ctx.arc(gp.x + (14 + k * 18) * z, gp.y + (9 + i * 12.5) * z, 2.2 * z, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.strokeStyle = 'rgba(44,36,24,0.5)'; ctx.strokeRect(gp.x, gp.y, 136 * z, 74 * z);
  const wv = cam.toScreen(fx - 140, fy - 72);
  ctx.strokeStyle = '#5c422a'; ctx.lineWidth = Math.max(1.2, 2.2 * z); ctx.beginPath();
  ctx.moveTo(wv.x - 10 * z, wv.y); ctx.lineTo(wv.x, wv.y - 52 * z); ctx.lineTo(wv.x + 10 * z, wv.y);
  ctx.moveTo(wv.x - 6.5 * z, wv.y - 18 * z); ctx.lineTo(wv.x + 6.5 * z, wv.y - 18 * z); ctx.moveTo(wv.x - 3.5 * z, wv.y - 34 * z); ctx.lineTo(wv.x + 3.5 * z, wv.y - 34 * z); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const ang = (time || 0) * 0.9 + i * Math.PI / 2, ca = Math.cos(ang), sa = Math.sin(ang), hx = wv.x, hy = wv.y - 52 * z;
    ctx.fillStyle = '#f2ead6'; ctx.strokeStyle = '#2a3028'; ctx.lineWidth = Math.max(0.9, 1.2 * z);
    ctx.beginPath(); ctx.moveTo(hx + ca * 3 * z, hy + sa * 3 * z); ctx.lineTo(hx + ca * 20 * z - sa * 4 * z, hy + sa * 20 * z + ca * 4 * z); ctx.lineTo(hx + ca * 20 * z + sa * 4 * z, hy + sa * 20 * z - ca * 4 * z); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#4a3524'; ctx.beginPath(); ctx.arc(wv.x, wv.y - 52 * z, 2.8 * z, 0, Math.PI * 2); ctx.fill();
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
  // Haystacks: gold cones with band lines, well inside the yard clear of
  // both the cottage foundation and the south fence rail.
  for (const [hx, hy] of [[-88, 25], [-56, 29]]) {
    const h = cam.toScreen(fx + hx, fy + hy);
    ctx.fillStyle = 'rgba(20,30,16,0.22)';
    ctx.beginPath(); ctx.ellipse(h.x, h.y, 17 * z, 4.5 * z, 0, 0, Math.PI * 2); ctx.fill();
    poly(ctx, h.x, h.y, z, [[0, -34], [-16, 0], [16, 0]], '#d9a83e', '#2a3028', ink);
    ctx.strokeStyle = '#b8892e';
    ctx.lineWidth = 2 * z;
    ctx.beginPath();
    ctx.moveTo(h.x - 10 * z, h.y - 11 * z); ctx.lineTo(h.x + 10 * z, h.y - 11 * z);
    ctx.moveTo(h.x - 6 * z, h.y - 22 * z); ctx.lineTo(h.x + 6 * z, h.y - 22 * z);
    ctx.stroke();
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
  // The cottage: cream walls, red roof, chimney with a smoke curl,
  // lit window and a door, on a soft ground shadow.
  ctx.fillStyle = 'rgba(20,30,16,0.25)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 4 * z, 58 * z, 13 * z, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7e7a72'; ctx.fillRect(s.x - 49 * z, s.y - 4 * z, 98 * z, 7 * z);
  ctx.strokeStyle = '#2a3028'; ctx.lineWidth = ink; ctx.strokeRect(s.x - 49 * z, s.y - 4 * z, 98 * z, 7 * z);
  ctx.fillStyle = '#efe3c2';
  ctx.fillRect(s.x - 46 * z, s.y - 40 * z, 92 * z, 38 * z);
  ctx.fillStyle = 'rgba(120,90,60,0.35)';
  ctx.fillRect(s.x + 22 * z, s.y - 40 * z, 24 * z, 38 * z);
  ctx.fillStyle = '#5c422a'; ctx.fillRect(s.x - 46 * z, s.y - 40 * z, 4.5 * z, 38 * z); ctx.fillRect(s.x + 41.5 * z, s.y - 40 * z, 4.5 * z, 38 * z);
  ctx.strokeRect(s.x - 46 * z, s.y - 40 * z, 92 * z, 38 * z);
  ctx.fillStyle = '#7d766b'; ctx.fillRect(s.x + 26 * z, s.y - 76 * z, 11 * z, 24 * z); ctx.strokeRect(s.x + 26 * z, s.y - 76 * z, 11 * z, 24 * z);
  poly(ctx, s.x, s.y, z, [[-56, -38], [0, -74], [56, -38]], '#a34a32'); poly(ctx, s.x, s.y, z, [[8, -66], [56, -38], [30, -38]], '#84391f');
  ctx.strokeStyle = 'rgba(58,24,14,0.42)'; ctx.lineWidth = Math.max(1, 1.3 * z); ctx.beginPath();
  ctx.moveTo(s.x - 40 * z, s.y - 48 * z); ctx.lineTo(s.x + 40 * z, s.y - 48 * z); ctx.moveTo(s.x - 24 * z, s.y - 59 * z); ctx.lineTo(s.x + 24 * z, s.y - 59 * z); ctx.stroke();
  poly(ctx, s.x, s.y, z, [[-56, -38], [0, -74], [56, -38]], null, '#2a3028', ink);
  const puff = (time * 11) % 44;
  ctx.fillStyle = 'rgba(235,235,235,' + (0.55 - puff * 0.01) + ')';
  ctx.beginPath(); ctx.arc(s.x + 32 * z + puff * 0.4 * z, s.y - (84 + puff) * z, (6 + puff * 0.3) * z, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4a2c';
  ctx.fillRect(s.x - 10 * z, s.y - 26 * z, 19 * z, 24 * z);
  ctx.strokeStyle = '#2a3028'; ctx.lineWidth = Math.max(1, 1.3 * z); ctx.strokeRect(s.x - 10 * z, s.y - 26 * z, 19 * z, 24 * z);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(s.x - 1 * z, s.y - 12 * z, 2.2 * z, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe95e';
  ctx.fillRect(s.x - 34 * z, s.y - 32 * z, 13 * z, 12 * z);
  ctx.strokeStyle = '#2a3028'; ctx.lineWidth = 1.6 * z;
  ctx.strokeRect(s.x - 34 * z, s.y - 32 * z, 13 * z, 12 * z);
  ctx.beginPath(); ctx.moveTo(s.x - 27.5 * z, s.y - 32 * z); ctx.lineTo(s.x - 27.5 * z, s.y - 20 * z); ctx.stroke();
  for (const [lx, ly] of [[53, -1], [59, -1], [65, -1], [56, -6], [62, -6], [59, -11]]) {
    ctx.fillStyle = '#c8a472'; ctx.strokeStyle = '#2a3028'; ctx.lineWidth = Math.max(0.9, 1.2 * z);
    ctx.beginPath(); ctx.arc(s.x + lx * z, s.y + ly * z, 3.1 * z, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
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
