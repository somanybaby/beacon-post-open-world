// main.js — assembly and the main loop for Beacon Post.
// Design intent: this file only wires the parts together — input, update
// (foot or cart), camera, world drawing in depth order, HUD, map — and
// owns the game state object every other module reads. Each system lives
// in its own file; nothing here knows how a tree or a beacon is drawn.

import { Camera, clampCameraToWorld } from './camera-follow.js';
import { buildStaticLayer, drawStaticLayer } from './prerender.js';
import { BEACONS, VILLAGES, SET_PIECES, SIGNPOSTS, BOATS, SHEEP, drawBeacon, drawSetPiece, drawVillage, drawSignpost, drawBirds, drawBoat, drawSheep, drawStoneCircle, drawFarmstead, drawBeachUmbrella, drawDesertBones } from './landmarks.js';
import { createPlayer, moveOnFoot, drawPlayer } from './player-on-foot.js';
import { createCart, moveCart, nearCart, drawCart } from './sail-cart.js';
import { createQuest, lightBeacon, nearBeacon } from './quests-beacons.js';
import { createCacheState, collectCache, nearCache, drawCache, CACHES } from './supply-caches.js';
import { drawMinimap, drawFullMap } from './minimap-and-map.js';
import { drawHud, drawTitleSplash } from './hud-and-text.js';
import { ensureAudio, playBlip, playChime, setCartHum } from './sound-synth.js';
import { terrainAt } from './world-island.js';
import { readShotRequest, applyShotScene } from './shot-scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const shot = readShotRequest();
const SEED = shot ? shot.seed : 7;
// Supersampling: the world is painted into a backing store SS times
// the CSS size and the browser scales it back down, which smooths
// every diagonal, circle and beam edge — the single biggest cure for
// the "crude" stair-step look. ?ss=1 turns it off for weak machines.
const SS = Math.max(1, Math.min(2, parseFloat(new URLSearchParams(window.location.search).get('ss') || '2') || 2));

export const state = {
  view: { w: 1280, h: 800 },
  player: createPlayer(1500, 4300),
  cart: createCart(1620, 4360),
  quest: createQuest(),
  caches: createCacheState(),
  camera: new Camera(1280, 800),
  keys: {},
  mapOpen: false,
  elapsed: 0,
  hint: '',
  shot: null,
};
state.camera.x = state.player.x;
state.camera.y = state.player.y;

// The whole static island is painted once, here: ground, roads,
// trees, ground life, grain and light. Every frame afterwards just
// blits the visible slice (see prerender.js for why).
const staticLayer = buildStaticLayer(SEED);

function resize() {
  canvas.width = Math.round(window.innerWidth * SS);
  canvas.height = Math.round(window.innerHeight * SS);
  canvas.style.width = window.innerWidth + 'px';
  canvas.style.height = window.innerHeight + 'px';
  state.view.w = window.innerWidth;
  state.view.h = window.innerHeight;
  state.camera.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();

window.addEventListener('keydown', (e) => {
  ensureAudio();
  state.keys[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === 'm') state.mapOpen = !state.mapOpen;
  if (e.key.toLowerCase() === 'r' && state.quest.done) window.location.reload();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
});
window.addEventListener('keyup', (e) => { state.keys[e.key.toLowerCase()] = false; });
window.addEventListener('blur', () => { state.keys = {}; });

function readInput() {
  const k = state.keys;
  let x = 0, y = 0;
  if (k['a'] || k['arrowleft']) x -= 1;
  if (k['d'] || k['arrowright']) x += 1;
  if (k['w'] || k['arrowup']) y -= 1;
  if (k['s'] || k['arrowdown']) y += 1;
  if (x && y) { x *= 0.7071; y *= 0.7071; }
  return { x, y };
}

let interactWasDown = false;
let rideWasDown = false;
let lastCartSteps = 0;
let stickyHint = '';
let stickyHintUntil = 0;
function update(dt) {
  state.elapsed += dt;
  const input = readInput();
  const p = state.player;
  if (p.mode === 'cart') {
    const r = moveCart(state.cart, input, dt, SEED);
    p.x = state.cart.x; p.y = state.cart.y; p.vx = state.cart.vx; p.vy = state.cart.vy;
    // Steps accumulate across both modes: add only the cart's new steps,
    // never overwrite the player's total with the cart's own counter.
    p.steps += state.cart.steps - lastCartSteps; lastCartSteps = state.cart.steps;
    p.face = state.cart.face; p.walkPhase = state.cart.walkPhase;
    setCartHum(true, Math.min(1, r.speed / 430));
  } else {
    moveOnFoot(p, input, dt, SEED);
    setCartHum(false, 0);
  }
  // The per-frame hint reset comes BEFORE the E toggle, so a hint set by
  // mounting or dismounting survives to be drawn this frame.
  state.hint = '';
  if (performance.now() / 1000 < stickyHintUntil) state.hint = stickyHint;
  // E toggles riding, on the press edge only.
  const rideDown = !!state.keys['e'];
  if (rideDown && !rideWasDown) {
    if (p.mode === 'foot' && nearCart(p, state.cart)) {
      p.mode = 'cart'; state.cart.parked = false;
      lastCartSteps = state.cart.steps;
      stickyHint = 'Riding! Roads are fastest. Press E to step off.';
      stickyHintUntil = performance.now() / 1000 + 3;
      state.hint = stickyHint;
    } else if (p.mode === 'cart') {
      // Step off onto dry land only: try the spots around the cart and
      // stay mounted if every one of them is water (mid-causeway).
      const spots = [[55, 30], [-55, 30], [55, -30], [-55, -30], [0, 72], [0, -72], [72, 0], [-72, 0]];
      const spot = spots.find(([dx, dy]) => terrainAt(state.cart.x + dx, state.cart.y + dy, SEED) !== 'water');
      if (spot) {
        p.mode = 'foot'; state.cart.parked = true;
        state.cart.vx = 0; state.cart.vy = 0;
        p.x = state.cart.x + spot[0]; p.y = state.cart.y + spot[1];
      } else {
        stickyHint = 'Too wet to step off here — ride to dry land first.';
        stickyHintUntil = performance.now() / 1000 + 2;
        state.hint = stickyHint;
      }
    }
  }
  rideWasDown = rideDown;
  // Enter interacts: light a beacon, or open a cache you are standing at.
  const actDown = !!state.keys['enter'];
  const b = nearBeacon(p, 110);
  const c = nearCache(p, state.caches, 70);
  if (b && !state.quest.lit[b.id]) state.hint = 'Press ENTER to light ' + b.name + '!';
  else if (c) state.hint = 'Press ENTER to open the supply cache!';
  else if (p.mode === 'foot' && nearCart(p, state.cart)) state.hint = 'Press E to ride the sail cart';
  if (actDown && !interactWasDown) {
    if (b && lightBeacon(state.quest, b, state.elapsed)) playChime();
    else if (c && collectCache(state.caches, c)) {
      playBlip();
      state.quest.message = 'Supply cache found!  ' + state.caches.foundCount + ' / ' + CACHES.length;
      state.quest.messageUntil = state.elapsed + 3;
    }
  }
  interactWasDown = actDown;
  const focus = p.mode === 'cart' ? state.cart : p;
  state.camera.follow(focus, focus.vx, focus.vy, dt);
  if (!shot) state.camera.zoom += ((p.mode === 'cart' ? 0.82 : 0.95) - state.camera.zoom) * Math.min(1, dt * 2);
  clampCameraToWorld(state.camera);
}

function draw(now) {
  const cam = state.camera;
  drawStaticLayer(ctx, cam, staticLayer);
  // Depth order: caches on the ground, then every tall thing sorted by y.
  for (const c of CACHES) drawCache(ctx, cam, c, state.caches.found[c.id], now / 1000);
  const tall = [];
  for (const v of VILLAGES) tall.push({ y: v.y + 60, fn: () => drawVillage(ctx, cam, v, SEED) });
  for (const pc of SET_PIECES) tall.push({ y: pc.y, fn: () => drawSetPiece(ctx, cam, pc, now / 1000) });
  for (const b of BEACONS) tall.push({ y: b.y, fn: () => drawBeacon(ctx, cam, b, state.quest.lit[b.id], now / 1000) });
  for (const sg of SIGNPOSTS) tall.push({ y: sg.y, fn: () => drawSignpost(ctx, cam, sg) });
  for (const bt of BOATS) tall.push({ y: bt.y, fn: () => drawBoat(ctx, cam, bt, now / 1000) });
  for (const sh of SHEEP) tall.push({ y: sh.y, fn: () => drawSheep(ctx, cam, sh, now / 1000) });
  tall.push({ y: 2640, fn: () => drawStoneCircle(ctx, cam, now / 1000) });
  tall.push({ y: 2450 + 66, fn: () => drawFarmstead(ctx, cam, now / 1000) });
  tall.push({ y: 2500 + 30, fn: () => drawBeachUmbrella(ctx, cam) });
  tall.push({ y: 2750 + 20, fn: () => drawDesertBones(ctx, cam) });
  tall.push({ y: state.cart.y + 6, fn: () => drawCart(ctx, cam, state.cart, state.player.mode === 'cart', now / 1000) });
  if (state.player.mode === 'foot') tall.push({ y: state.player.y + 4, fn: () => drawPlayer(ctx, cam, state.player) });
  tall.sort((a, b2) => a.y - b2.y);
  for (const t of tall) t.fn();
  drawBirds(ctx, cam, now / 1000, SEED);
  drawHud(ctx, state, state.elapsed);
  drawMinimap(ctx, state, SEED);
  drawTitleSplash(ctx, state);
  if (state.mapOpen) drawFullMap(ctx, state, SEED);
}

if (shot) applyShotScene(state, shot);
let last = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  if (!shot && !state.mapOpen) update(dt);
  else if (shot) { state.elapsed += 0; }
  ctx.setTransform(SS, 0, 0, SS, 0, 0);
  draw(nowMs);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
