// quests-beacons.js — the main quest: relight all five beacons.
// Design intent: the quest state is plain data plus three functions —
// light a beacon, find the current target, read progress — so the HUD,
// the compass, the map and the shot scenes all agree with each other
// because they all read this one source of truth.

import { BEACONS } from './landmarks.js';

export function createQuest() {
  return { lit: {}, litCount: 0, done: false, startedAt: 0, finishedAt: 0, message: '', messageUntil: 0 };
}

export function currentTarget(quest) {
  for (const b of BEACONS) if (!quest.lit[b.id]) return b;
  return null;
}

export function lightBeacon(quest, beacon, nowSeconds) {
  if (quest.lit[beacon.id]) return false;
  quest.lit[beacon.id] = true;
  quest.litCount += 1;
  quest.message = beacon.name + ' lit!  ' + quest.litCount + ' / ' + BEACONS.length + ' beacons shining';
  quest.messageUntil = nowSeconds + 4;
  if (quest.litCount >= BEACONS.length) {
    quest.done = true;
    quest.finishedAt = nowSeconds;
    quest.message = 'ALL 5 BEACONS LIT — the island shines again!';
    quest.messageUntil = nowSeconds + 999;
  }
  return true;
}

export function nearBeacon(player, range) {
  for (const b of BEACONS) {
    if (Math.hypot(player.x - b.x, player.y - b.y) < (range || 95)) return b;
  }
  return null;
}

export function questSummary(quest, cacheState, steps, elapsed) {
  const mins = Math.floor(elapsed / 60);
  const secs = Math.floor(elapsed % 60);
  return {
    beacons: quest.litCount + ' / ' + BEACONS.length,
    caches: cacheState.foundCount + ' / 12',
    steps: Math.floor(steps),
    time: mins + ':' + String(secs).padStart(2, '0'),
  };
}

export function compassTo(player, target) {
  if (!target) return { angle: 0, dist: 0 };
  return {
    angle: Math.atan2(target.y - player.y, target.x - player.x),
    dist: Math.round(Math.hypot(target.x - player.x, target.y - player.y)),
  };
}
