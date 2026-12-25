// shot-scenes.js — deterministic screenshot scenes (?shot=...&seed=7).
// Design intent: a shot scene is not a painting. It drives the real game
// state through the real quest and cache functions — beacons are lit by
// lightBeacon(), caches by collectCache(), the messenger's step count is
// derived from the distance the scene says he travelled — then the normal
// renderer draws that state. HUD numbers are computed, never typed in.

import { BEACONS } from './landmarks.js';
import { lightBeacon } from './quests-beacons.js';
import { collectCache, CACHES } from './supply-caches.js';

export function readShotRequest() {
  const q = new URLSearchParams(window.location.search);
  const name = q.get('shot');
  if (!name) return null;
  return { name, seed: parseInt(q.get('seed') || '7', 10) || 7 };
}

function travelSteps(state, fromX, fromY) {
  // Steps the messenger would have taken walking the road so far: the
  // step counter in player code grows by distance/26, mirrored here from
  // the scene's own route length so the HUD tally stays honest.
  let d = Math.hypot(state.player.x - fromX, state.player.y - fromY);
  state.player.steps += d / 26;
  state.elapsed += d / 150;
}

export function applyShotScene(state, shot) {
  state.shot = shot.name;
  const startX = 1500, startY = 4300;
  if (shot.name === 'cover') {
    lightBeacon(state.quest, BEACONS[0], 1);
    collectCache(state.caches, CACHES[0]);
    // The messenger has parked the cart on the ridge road and walked
    // west toward the lit beacon — subject, vehicle and goal in one line.
    state.player.x = 1560; state.player.y = 3140; state.player.face = -1;
    state.cart.x = 1790; state.cart.y = 3150; state.cart.face = -1;
    state.player.mode = 'foot';
    travelSteps(state, startX, startY);
    state.camera.x = 1620; state.camera.y = 2560; state.camera.zoom = 0.43;
    state.quest.message = '';
  } else if (shot.name === 'map') {
    lightBeacon(state.quest, BEACONS[0], 1);
    state.player.x = 3600; state.player.y = 2800;
    state.cart.x = 3480; state.cart.y = 2900;
    travelSteps(state, startX, startY);
    state.mapOpen = true;
  } else if (shot.name === 'drive') {
    lightBeacon(state.quest, BEACONS[0], 1);
    lightBeacon(state.quest, BEACONS[1], 2);
    collectCache(state.caches, CACHES[6]);
    state.player.mode = 'cart';
    state.player.x = 5550; state.player.y = 2935; state.player.face = 1;
    state.cart.x = 5550; state.cart.y = 2935; state.cart.face = 1;
    state.cart.vx = 390; state.cart.dust = 1;
    travelSteps(state, startX, startY);
    state.camera.x = 6050; state.camera.y = 2500; state.camera.zoom = 0.52;
  } else if (shot.name === 'beacon') {
    lightBeacon(state.quest, BEACONS[0], 1);
    lightBeacon(state.quest, BEACONS[1], 2);
    collectCache(state.caches, CACHES[0]);
    collectCache(state.caches, CACHES[2]);
    collectCache(state.caches, CACHES[6]);
    collectCache(state.caches, CACHES[9]);
    state.player.x = BEACONS[3].x - 115; state.player.y = BEACONS[3].y + 72;
    state.cart.x = BEACONS[3].x - 260; state.cart.y = BEACONS[3].y + 190;
    travelSteps(state, startX, startY);
    // The moment itself: lighting the third beacon through the quest code.
    lightBeacon(state.quest, BEACONS[3], state.elapsed + 1);
    state.quest.messageUntil = state.elapsed + 999;
    state.camera.x = state.player.x; state.camera.y = state.player.y - 60; state.camera.zoom = 0.9;
  }
}

export function isShotMode() {
  return new URLSearchParams(window.location.search).has('shot');
}
