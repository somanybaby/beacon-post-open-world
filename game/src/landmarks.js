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
  if (lit) {
    const flicker = 0.82 + 0.18 * Math.sin(time * 2 + beacon.x);
    // A wide beam plus a halo around the lamp: a lit beacon is the
    // reward, so it should glow like one from across the island.
    const grad = ctx.createLinearGradient(s.x, s.y - 340 * z, s.x, s.y - 70 * z);
    grad.addColorStop(0, 'rgba(255,236,150,0)');
    grad.addColorStop(1, 'rgba(255,236,150,' + (0.8 * flicker) + ')');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(s.x - 30 * z, s.y - 68 * z);
    ctx.lineTo(s.x + 30 * z, s.y - 68 * z);
    ctx.lineTo(s.x + 112 * z, s.y - 350 * z);
    ctx.lineTo(s.x - 112 * z, s.y - 350 * z);
    ctx.closePath();
    ctx.fill();
    const halo = ctx.createRadialGradient(s.x, s.y - 122 * z, 4 * z, s.x, s.y - 122 * z, 58 * z);
    halo.addColorStop(0, 'rgba(255,240,170,' + (0.65 * flicker) + ')');
    halo.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(s.x, s.y - 122 * z, 58 * z, 0, Math.PI * 2); ctx.fill();
  }
  // Tower: cream shaft, three red bands, a shaded east face, gallery
  // rail and lamp room. Taller than everything around it on purpose.
  ctx.fillStyle = '#e8e2d2';
  ctx.fillRect(s.x - 23 * z, s.y - 112 * z, 46 * z, 112 * z);
  ctx.fillStyle = 'rgba(120,100,80,0.25)';
  ctx.fillRect(s.x + 9 * z, s.y - 112 * z, 14 * z, 112 * z);
  ctx.fillStyle = '#c94f38';
  ctx.fillRect(s.x - 23 * z, s.y - 88 * z, 46 * z, 17 * z);
  ctx.fillRect(s.x - 23 * z, s.y - 52 * z, 46 * z, 17 * z);
  ctx.fillRect(s.x - 23 * z, s.y - 18 * z, 46 * z, 14 * z);
  ctx.fillStyle = '#4a3a28';
  ctx.fillRect(s.x - 6 * z, s.y - 34 * z, 12 * z, 20 * z); // door, over the low band
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(s.x - 30 * z, s.y - 132 * z, 60 * z, 20 * z);
  ctx.strokeStyle = '#3d2f20';
  ctx.lineWidth = 2.4 * z;
  ctx.beginPath();
  for (let i = -3; i <= 3; i++) {
    ctx.moveTo(s.x + i * 9 * z, s.y - 132 * z);
    ctx.lineTo(s.x + i * 9 * z, s.y - 144 * z);
  }
  ctx.moveTo(s.x - 30 * z, s.y - 144 * z); ctx.lineTo(s.x + 30 * z, s.y - 144 * z);
  ctx.stroke();
  ctx.fillStyle = lit ? '#ffe95e' : '#77808a';
  ctx.beginPath();
  ctx.arc(s.x, s.y - 122 * z, 11 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d2f20';
  ctx.beginPath();
  ctx.moveTo(s.x - 13 * z, s.y - 132 * z); ctx.lineTo(s.x, s.y - 150 * z); ctx.lineTo(s.x + 13 * z, s.y - 132 * z);
  ctx.closePath(); ctx.fill();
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
  if (piece.kind === 'peak') {
    // A foothill mound first: the cone grows out of rising ground
    // instead of sitting on the grass like a paper triangle.
    ctx.fillStyle = '#6e6558';
    ctx.beginPath(); ctx.ellipse(s.x, s.y + 2 * z, 168 * z, 26 * z, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#7a7263';
    ctx.beginPath(); ctx.ellipse(s.x - 30 * z, s.y + 1 * z, 110 * z, 17 * z, 0, Math.PI, 0); ctx.fill();
    // Two rock faces: sunlit west, shaded east, snow cap over both.
    ctx.fillStyle = '#7c7466';
    ctx.beginPath();
    ctx.moveTo(s.x - 126 * z, s.y); ctx.lineTo(s.x, s.y - 238 * z); ctx.lineTo(s.x, s.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#57514a';
    ctx.beginPath();
    ctx.moveTo(s.x, s.y - 238 * z); ctx.lineTo(s.x + 126 * z, s.y); ctx.lineTo(s.x, s.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(s.x - 58 * z, s.y - 60 * z); ctx.lineTo(s.x - 30 * z, s.y - 128 * z); ctx.lineTo(s.x - 14 * z, s.y - 58 * z);
    ctx.closePath(); ctx.fill();
    // Rock grain: short darker strokes down both faces and two snow
    // patches settled on the ledges — the faces stop being flat paint.
    ctx.strokeStyle = 'rgba(40,36,30,0.35)';
    ctx.lineWidth = 3 * z;
    ctx.beginPath();
    ctx.moveTo(s.x - 70 * z, s.y - 42 * z); ctx.lineTo(s.x - 52 * z, s.y - 78 * z);
    ctx.moveTo(s.x - 34 * z, s.y - 96 * z); ctx.lineTo(s.x - 22 * z, s.y - 128 * z);
    ctx.moveTo(s.x + 62 * z, s.y - 50 * z); ctx.lineTo(s.x + 44 * z, s.y - 88 * z);
    ctx.moveTo(s.x + 30 * z, s.y - 110 * z); ctx.lineTo(s.x + 20 * z, s.y - 140 * z);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(s.x - 76 * z, s.y - 34 * z, 16 * z, 5 * z, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s.x + 70 * z, s.y - 26 * z, 13 * z, 4.4 * z, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(s.x - 44 * z, s.y - 152 * z); ctx.lineTo(s.x, s.y - 238 * z); ctx.lineTo(s.x + 44 * z, s.y - 152 * z);
    ctx.lineTo(s.x + 15 * z, s.y - 132 * z); ctx.lineTo(s.x - 8 * z, s.y - 162 * z); ctx.lineTo(s.x - 27 * z, s.y - 134 * z);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d84b35';
    ctx.fillRect(s.x, s.y - 238 * z, 3 * z, 16 * z);
    ctx.beginPath();
    ctx.moveTo(s.x + 3 * z, s.y - 238 * z); ctx.lineTo(s.x + 19 * z, s.y - 233 * z); ctx.lineTo(s.x + 3 * z, s.y - 228 * z);
    ctx.closePath(); ctx.fill();
  } else if (piece.kind === 'volcano') {
    // An ash apron around the cone base, same reason as the peak's
    // foothill: the volcano spreads out of its own debris field.
    ctx.fillStyle = '#61503f';
    ctx.beginPath(); ctx.ellipse(s.x, s.y + 2 * z, 178 * z, 25 * z, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#6e5c49';
    ctx.beginPath(); ctx.ellipse(s.x + 24 * z, s.y + 1 * z, 118 * z, 16 * z, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#6b5744';
    ctx.beginPath();
    ctx.moveTo(s.x - 136 * z, s.y); ctx.lineTo(s.x - 36 * z, s.y - 156 * z); ctx.lineTo(s.x, s.y - 156 * z); ctx.lineTo(s.x, s.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4e3f33';
    ctx.beginPath();
    ctx.moveTo(s.x, s.y - 156 * z); ctx.lineTo(s.x + 36 * z, s.y - 156 * z); ctx.lineTo(s.x + 136 * z, s.y); ctx.lineTo(s.x, s.y); ctx.closePath(); ctx.fill();
    // Lava streaks cooling down both flanks.
    ctx.strokeStyle = '#ff7a33';
    ctx.lineWidth = 4.5 * z;
    ctx.beginPath();
    ctx.moveTo(s.x - 12 * z, s.y - 148 * z); ctx.lineTo(s.x - 38 * z, s.y - 96 * z); ctx.lineTo(s.x - 30 * z, s.y - 52 * z);
    ctx.moveTo(s.x + 16 * z, s.y - 148 * z); ctx.lineTo(s.x + 44 * z, s.y - 104 * z); ctx.lineTo(s.x + 38 * z, s.y - 66 * z);
    ctx.stroke();
    ctx.strokeStyle = '#ffb03a';
    ctx.lineWidth = 2 * z;
    ctx.beginPath();
    ctx.moveTo(s.x - 12 * z, s.y - 148 * z); ctx.lineTo(s.x - 38 * z, s.y - 96 * z);
    ctx.moveTo(s.x + 16 * z, s.y - 148 * z); ctx.lineTo(s.x + 44 * z, s.y - 104 * z);
    ctx.stroke();
    // Ash and scree patches on the flanks: grey drifts and dark stones
    // so the cone reads as rock and ash, not a paper triangle.
    ctx.fillStyle = 'rgba(160,150,140,0.5)';
    ctx.beginPath(); ctx.ellipse(s.x - 62 * z, s.y - 44 * z, 22 * z, 7 * z, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s.x + 58 * z, s.y - 34 * z, 18 * z, 6 * z, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(40,32,26,0.5)';
    ctx.beginPath(); ctx.arc(s.x - 40 * z, s.y - 70 * z, 4.5 * z, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s.x + 30 * z, s.y - 92 * z, 3.8 * z, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s.x + 74 * z, s.y - 52 * z, 4.2 * z, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3d3230';
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 156 * z, 38 * z, 11 * z, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff7a33';
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 156 * z, 24 * z, 6.5 * z, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23a';
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 156 * z, 12 * z, 3.5 * z, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 3; i++) {
      const puff = (time * 14 + i * 40) % 120;
      ctx.fillStyle = 'rgba(230,230,230,' + (0.5 - puff * 0.003) + ')';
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
  const z = cam.zoom;
  ctx.textAlign = 'center';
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
  // The cottage: cream walls, red roof, chimney with a smoke curl,
  // lit window and a door, on a soft ground shadow.
  ctx.fillStyle = 'rgba(20,30,16,0.25)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 4 * z, 58 * z, 13 * z, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#efe3c2';
  ctx.fillRect(s.x - 46 * z, s.y - 40 * z, 92 * z, 42 * z);
  ctx.fillStyle = 'rgba(120,90,60,0.35)';
  ctx.fillRect(s.x + 22 * z, s.y - 40 * z, 24 * z, 42 * z);
  ctx.fillStyle = '#a34a32';
  ctx.beginPath();
  ctx.moveTo(s.x - 56 * z, s.y - 38 * z); ctx.lineTo(s.x, s.y - 74 * z); ctx.lineTo(s.x + 56 * z, s.y - 38 * z);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#84391f';
  ctx.beginPath();
  ctx.moveTo(s.x + 8 * z, s.y - 66 * z); ctx.lineTo(s.x + 56 * z, s.y - 38 * z); ctx.lineTo(s.x + 30 * z, s.y - 38 * z);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7d766b';
  ctx.fillRect(s.x + 26 * z, s.y - 76 * z, 11 * z, 24 * z);
  const puff = (time * 11) % 44;
  ctx.fillStyle = 'rgba(235,235,235,' + (0.55 - puff * 0.01) + ')';
  ctx.beginPath(); ctx.arc(s.x + 32 * z + puff * 0.4 * z, s.y - (84 + puff) * z, (6 + puff * 0.3) * z, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4a2c';
  ctx.fillRect(s.x - 10 * z, s.y - 26 * z, 19 * z, 28 * z);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(s.x - 1 * z, s.y - 12 * z, 2.2 * z, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe95e';
  ctx.fillRect(s.x - 34 * z, s.y - 32 * z, 13 * z, 12 * z);
  ctx.strokeStyle = '#6b4a2c'; ctx.lineWidth = 1.6 * z;
  ctx.strokeRect(s.x - 34 * z, s.y - 32 * z, 13 * z, 12 * z);
  ctx.beginPath(); ctx.moveTo(s.x - 27.5 * z, s.y - 32 * z); ctx.lineTo(s.x - 27.5 * z, s.y - 20 * z); ctx.stroke();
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
