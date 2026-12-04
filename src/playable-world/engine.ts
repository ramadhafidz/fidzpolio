import {
  GRID_COLS,
  GRID_ROWS,
  HUB_CENTER_TILE,
  INTERACT_RADIUS_PX,
  PLAYER_HALF_H,
  PLAYER_HALF_W,
  PLAYER_SPEED,
  TILE_SIZE,
  WORLD_ZONES,
  ZONE_MAP,
  getZoneOccupyingTile,
  isTileSolid,
  tileCenterPx,
} from './worldData';
import type {
  Direction,
  InputState,
  PlayableWorldSnapshot,
  SparkParticle,
  TilePoint,
  WorldState,
  WorldZoneId,
} from './types';

const MAX_PARTICLES = 28;
const GRID_CELL_COUNT = GRID_COLS * GRID_ROWS;

// Preallocated BFS buffers so click/zone pathfinding causes zero typed-array churn per query
const bfsVisited = new Uint8Array(GRID_CELL_COUNT);
const bfsParent = new Int16Array(GRID_CELL_COUNT);
const bfsQueue = new Int16Array(GRID_CELL_COUNT);

const INITIAL_ANNOUNCEMENT =
  'The pixel world is ready to explore. Activate the controls to walk, or choose a station from the panel.';

function createParticlePool(): SparkParticle[] {
  const pool: SparkParticle[] = [];
  for (let i = 0; i < MAX_PARTICLES; i++) {
    pool.push({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.45,
      tone: 'accent',
    });
  }
  return pool;
}

export function createWorldState(options?: {
  reducedMotion?: boolean;
  active?: boolean;
  muted?: boolean;
}): WorldState {
  const spawn = tileCenterPx(HUB_CENTER_TILE.x, HUB_CENTER_TILE.y);
  return {
    tick: 0,
    elapsed: 0,
    active: Boolean(options?.active),
    reducedMotion: Boolean(options?.reducedMotion),
    muted: options?.muted ?? true,
    player: {
      x: spawn.x,
      y: spawn.y,
      vx: 0,
      vy: 0,
      facing: 'up',
      walkPhase: 0,
      moving: false,
    },
    targetTile: null,
    pathQueue: [],
    nearbyZoneId: null,
    selectedZoneId: null,
    syncedZones: {
      'node-01': false,
      'bus-web': false,
      'lab-karya': false,
    },
    syncedCount: 0,
    allSynced: false,
    lastAnnouncement: INITIAL_ANNOUNCEMENT,
    particles: createParticlePool(),
  };
}

export function resetWorldState(state: WorldState): void {
  const spawn = tileCenterPx(HUB_CENTER_TILE.x, HUB_CENTER_TILE.y);
  state.tick = 0;
  state.player.x = spawn.x;
  state.player.y = spawn.y;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.facing = 'up';
  state.player.walkPhase = 0;
  state.player.moving = false;
  state.targetTile = null;
  state.pathQueue.length = 0;
  state.nearbyZoneId = null;
  state.selectedZoneId = null;
  state.syncedZones['node-01'] = false;
  state.syncedZones['bus-web'] = false;
  state.syncedZones['lab-karya'] = false;
  state.syncedCount = 0;
  state.allSynced = false;
  state.lastAnnouncement = 'Character position and station sync status have been reset.';
  for (let i = 0; i < state.particles.length; i++) {
    state.particles[i].active = false;
  }
}

export function pxToTile(px: number, py: number): TilePoint {
  return {
    x: Math.max(0, Math.min(GRID_COLS - 1, Math.floor(px / TILE_SIZE))),
    y: Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(py / TILE_SIZE))),
  };
}

export function isBoxColliding(cx: number, cy: number): boolean {
  const left = Math.floor((cx - PLAYER_HALF_W) / TILE_SIZE);
  const right = Math.floor((cx + PLAYER_HALF_W - 0.001) / TILE_SIZE);
  const top = Math.floor((cy - PLAYER_HALF_H) / TILE_SIZE);
  const bottom = Math.floor((cy + PLAYER_HALF_H - 0.001) / TILE_SIZE);

  for (let ty = top; ty <= bottom; ty++) {
    for (let tx = left; tx <= right; tx++) {
      if (isTileSolid(tx, ty)) {
        return true;
      }
    }
  }
  return false;
}

export function findNearbyZone(px: number, py: number): WorldZoneId | null {
  let closestId: WorldZoneId | null = null;
  let closestDistSq = Infinity;

  for (let i = 0; i < WORLD_ZONES.length; i++) {
    const zone = WORLD_ZONES[i];
    const minX = zone.tileX * TILE_SIZE;
    const maxX = (zone.tileX + zone.widthTiles) * TILE_SIZE;
    const minY = zone.tileY * TILE_SIZE;
    const maxY = (zone.tileY + zone.heightTiles) * TILE_SIZE;

    const clampedX = Math.max(minX, Math.min(px, maxX));
    const clampedY = Math.max(minY, Math.min(py, maxY));
    const dx = px - clampedX;
    const dy = py - clampedY;
    const distSq = dx * dx + dy * dy;

    if (distSq <= INTERACT_RADIUS_PX * INTERACT_RADIUS_PX && distSq < closestDistSq) {
      closestDistSq = distSq;
      closestId = zone.id;
    }
  }

  return closestId;
}

function findNearestWalkableTile(tx: number, ty: number): TilePoint | null {
  if (!isTileSolid(tx, ty)) {
    return { x: tx, y: ty };
  }
  const zone = getZoneOccupyingTile(tx, ty);
  if (zone) {
    return { x: zone.standX, y: zone.standY };
  }
  // Search immediate 4-neighbors first, then 8-neighbors
  const offsets: readonly [number, number][] = [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ];
  for (let i = 0; i < offsets.length; i++) {
    const nx = tx + offsets[i][0];
    const ny = ty + offsets[i][1];
    if (!isTileSolid(nx, ny)) {
      return { x: nx, y: ny };
    }
  }
  return null;
}

const CARDINAL_DIRS: readonly [number, number][] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

export function findTilePath(
  startX: number,
  startY: number,
  rawGoalX: number,
  rawGoalY: number
): TilePoint[] {
  const goal = findNearestWalkableTile(rawGoalX, rawGoalY);
  if (!goal) return [];

  const sx = Math.max(0, Math.min(GRID_COLS - 1, startX));
  const sy = Math.max(0, Math.min(GRID_ROWS - 1, startY));

  if (sx === goal.x && sy === goal.y) {
    return [{ x: goal.x, y: goal.y }];
  }

  bfsVisited.fill(0);
  bfsParent.fill(-1);

  const startIdx = sy * GRID_COLS + sx;
  const goalIdx = goal.y * GRID_COLS + goal.x;

  let head = 0;
  let tail = 0;
  bfsQueue[tail++] = startIdx;
  bfsVisited[startIdx] = 1;

  let found = false;
  while (head < tail) {
    const curr = bfsQueue[head++];
    if (curr === goalIdx) {
      found = true;
      break;
    }
    const cx = curr % GRID_COLS;
    const cy = (curr - cx) / GRID_COLS;

    for (let i = 0; i < 4; i++) {
      const nx = cx + CARDINAL_DIRS[i][0];
      const ny = cy + CARDINAL_DIRS[i][1];
      if (nx < 0 || ny < 0 || nx >= GRID_COLS || ny >= GRID_ROWS) continue;
      if (isTileSolid(nx, ny)) continue;
      const nIdx = ny * GRID_COLS + nx;
      if (bfsVisited[nIdx]) continue;
      bfsVisited[nIdx] = 1;
      bfsParent[nIdx] = curr;
      bfsQueue[tail++] = nIdx;
    }
  }

  if (!found) return [];

  const reversed: TilePoint[] = [];
  let cursor = goalIdx;
  while (cursor !== -1 && cursor !== startIdx) {
    const x = cursor % GRID_COLS;
    const y = (cursor - x) / GRID_COLS;
    reversed.push({ x, y });
    cursor = bfsParent[cursor];
  }
  reversed.reverse();
  return reversed;
}

export function spawnSyncParticles(
  state: WorldState,
  originX: number,
  originY: number,
  tone: 'accent' | 'signal'
): void {
  if (state.reducedMotion) return;
  let spawned = 0;
  for (let i = 0; i < state.particles.length && spawned < 12; i++) {
    const p = state.particles[i];
    if (p.active) continue;
    const angle = (spawned / 12) * Math.PI * 2 + (state.tick % 5) * 0.15;
    const speed = 18 + (spawned % 3) * 14;
    p.active = true;
    p.x = originX;
    p.y = originY;
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed - 6;
    p.life = 0;
    p.maxLife = 0.35 + (spawned % 4) * 0.08;
    p.tone = spawned % 3 === 0 ? 'ink' : tone;
    spawned++;
  }
}

function tickParticles(state: WorldState, dt: number): boolean {
  let anyActive = false;
  for (let i = 0; i < state.particles.length; i++) {
    const p = state.particles[i];
    if (!p.active) continue;
    p.life += dt;
    if (p.life >= p.maxLife) {
      p.active = false;
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
    anyActive = true;
  }
  return anyActive;
}

function movePlayerWithCollision(state: WorldState, dx: number, dy: number): boolean {
  const prevX = state.player.x;
  const prevY = state.player.y;

  if (dx !== 0) {
    const nextX = state.player.x + dx;
    if (!isBoxColliding(nextX, state.player.y)) {
      state.player.x = nextX;
    }
  }

  if (dy !== 0) {
    const nextY = state.player.y + dy;
    if (!isBoxColliding(state.player.x, nextY)) {
      state.player.y = nextY;
    }
  }

  return state.player.x !== prevX || state.player.y !== prevY;
}

function facingFromVector(vx: number, vy: number, fallback: Direction): Direction {
  if (Math.abs(vx) > Math.abs(vy)) {
    return vx > 0 ? 'right' : 'left';
  }
  if (Math.abs(vy) > 0.001) {
    return vy > 0 ? 'down' : 'up';
  }
  return fallback;
}

export type StepResult = {
  moved: boolean;
  nearbyChanged: boolean;
  hasActiveParticles: boolean;
};

export function stepWorld(state: WorldState, input: InputState, rawDt: number): StepResult {
  const dt = Math.max(0, Math.min(0.05, rawDt));
  state.tick += 1;
  state.elapsed += dt;

  let dirX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dirY = (input.down ? 1 : 0) - (input.up ? 1 : 0);

  // Manual directional input takes priority over click-to-move pathing
  if (dirX !== 0 || dirY !== 0) {
    state.pathQueue.length = 0;
    state.targetTile = null;
  }

  let moved = false;

  if (dirX !== 0 || dirY !== 0) {
    const len = Math.hypot(dirX, dirY);
    dirX /= len;
    dirY /= len;

    state.player.vx = dirX * PLAYER_SPEED;
    state.player.vy = dirY * PLAYER_SPEED;
    state.player.facing = facingFromVector(dirX, dirY, state.player.facing);

    moved = movePlayerWithCollision(state, state.player.vx * dt, state.player.vy * dt);
  } else if (state.pathQueue.length > 0) {
    const nextTile = state.pathQueue[0];
    const targetPx = tileCenterPx(nextTile.x, nextTile.y);
    const dx = targetPx.x - state.player.x;
    const dy = targetPx.y - state.player.y;
    const dist = Math.hypot(dx, dy);
    const stepMax = PLAYER_SPEED * dt;

    if (dist <= Math.max(1.2, stepMax)) {
      if (!isBoxColliding(targetPx.x, targetPx.y)) {
        state.player.x = targetPx.x;
        state.player.y = targetPx.y;
        moved = true;
      }
      state.pathQueue.shift();
      if (state.pathQueue.length === 0) {
        state.targetTile = null;
        state.player.facing = 'up';
      }
    } else {
      const nx = dx / dist;
      const ny = dy / dist;
      state.player.vx = nx * PLAYER_SPEED;
      state.player.vy = ny * PLAYER_SPEED;
      state.player.facing = facingFromVector(nx, ny, state.player.facing);
      moved = movePlayerWithCollision(state, state.player.vx * dt, state.player.vy * dt);
      if (!moved) {
        // Abort stalled path gracefully
        state.pathQueue.length = 0;
        state.targetTile = null;
      }
    }
  } else {
    state.player.vx = 0;
    state.player.vy = 0;
  }

  state.player.moving = moved;
  if (moved && !state.reducedMotion) {
    state.player.walkPhase += dt * 10;
  } else if (!moved) {
    state.player.walkPhase = 0;
  }

  const prevNearby = state.nearbyZoneId;
  state.nearbyZoneId = findNearbyZone(state.player.x, state.player.y);
  const nearbyChanged = prevNearby !== state.nearbyZoneId;

  if (nearbyChanged && state.nearbyZoneId) {
    const zone = ZONE_MAP[state.nearbyZoneId];
    state.lastAnnouncement = `Near ${zone.label}. Press E or Space to inspect it.`;
  }

  const hasActiveParticles = state.reducedMotion ? false : tickParticles(state, dt);

  return { moved, nearbyChanged, hasActiveParticles };
}

export function stepTileDirection(state: WorldState, dir: Direction): boolean {
  const delta: Record<Direction, TilePoint> = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };
  state.pathQueue.length = 0;
  state.targetTile = null;
  state.player.facing = dir;

  const d = delta[dir];
  const stepDist = TILE_SIZE;
  const moved = movePlayerWithCollision(state, d.x * stepDist, d.y * stepDist);
  const prevNearby = state.nearbyZoneId;
  state.nearbyZoneId = findNearbyZone(state.player.x, state.player.y);

  if (state.nearbyZoneId && prevNearby !== state.nearbyZoneId) {
    const zone = ZONE_MAP[state.nearbyZoneId];
    state.lastAnnouncement = `Near ${zone.label}. Press E or Space to inspect it.`;
  }

  return moved;
}

export function setClickTargetPx(
  state: WorldState,
  targetPxX: number,
  targetPxY: number
): WorldZoneId | null {
  const startTile = pxToTile(state.player.x, state.player.y);
  const clickedTile = pxToTile(targetPxX, targetPxY);
  const clickedZone = getZoneOccupyingTile(clickedTile.x, clickedTile.y);
  const path = findTilePath(startTile.x, startTile.y, clickedTile.x, clickedTile.y);

  if (path.length === 0) {
    return null;
  }

  if (state.reducedMotion) {
    const dest = path[path.length - 1];
    const destPx = tileCenterPx(dest.x, dest.y);
    if (!isBoxColliding(destPx.x, destPx.y)) {
      state.player.x = destPx.x;
      state.player.y = destPx.y;
      state.player.facing = 'up';
    }
    state.pathQueue.length = 0;
    state.targetTile = null;
    state.nearbyZoneId = findNearbyZone(state.player.x, state.player.y);
  } else {
    state.pathQueue = path;
    state.targetTile = path[path.length - 1];
  }

  return clickedZone ? clickedZone.id : null;
}

export type InteractResult = {
  interacted: boolean;
  zoneId: WorldZoneId | null;
  newlySynced: boolean;
};

export function interactWithZone(state: WorldState, zoneId: WorldZoneId): InteractResult {
  const zone = ZONE_MAP[zoneId];
  const wasSynced = state.syncedZones[zoneId];
  state.syncedZones[zoneId] = true;
  state.selectedZoneId = zoneId;

  let count = 0;
  for (let i = 0; i < WORLD_ZONES.length; i++) {
    if (state.syncedZones[WORLD_ZONES[i].id]) {
      count++;
    }
  }
  state.syncedCount = count;
  state.allSynced = count === WORLD_ZONES.length;

  const newlySynced = !wasSynced;
  const center = tileCenterPx(
    zone.tileX + Math.floor(zone.widthTiles / 2),
    zone.tileY + zone.heightTiles - 1
  );
  spawnSyncParticles(state, center.x, center.y, zone.id === 'lab-karya' ? 'accent' : 'signal');

  state.lastAnnouncement = state.allSynced
    ? `${zone.label} synced (${count} of ${WORLD_ZONES.length}). All station routes are active.`
    : `${zone.label} inspected and synced (${count} of ${WORLD_ZONES.length}).`;

  return { interacted: true, zoneId, newlySynced };
}

export function interactWithNearby(state: WorldState): InteractResult {
  const zoneId = state.nearbyZoneId ?? findNearbyZone(state.player.x, state.player.y);
  if (!zoneId) {
    state.lastAnnouncement = 'No station is near the character. Move closer to Node-01, Web Bus, or Creative Lab.';
    return { interacted: false, zoneId: null, newlySynced: false };
  }
  return interactWithZone(state, zoneId);
}

export function selectZoneById(
  state: WorldState,
  zoneId: WorldZoneId,
  movePlayer = true
): InteractResult {
  const zone = ZONE_MAP[zoneId];
  if (movePlayer) {
    const startTile = pxToTile(state.player.x, state.player.y);
    if (state.reducedMotion) {
      const destPx = tileCenterPx(zone.standX, zone.standY);
      state.player.x = destPx.x;
      state.player.y = destPx.y;
      state.player.facing = 'up';
      state.pathQueue.length = 0;
      state.targetTile = null;
      state.nearbyZoneId = zoneId;
    } else {
      const path = findTilePath(startTile.x, startTile.y, zone.standX, zone.standY);
      state.pathQueue = path;
      state.targetTile = path.length > 0 ? path[path.length - 1] : null;
    }
  }
  return interactWithZone(state, zoneId);
}

export function getSnapshot(state: WorldState): PlayableWorldSnapshot {
  return {
    active: state.active,
    reducedMotion: state.reducedMotion,
    muted: state.muted,
    playerX: Math.round(state.player.x),
    playerY: Math.round(state.player.y),
    facing: state.player.facing,
    moving: state.player.moving,
    nearbyZoneId: state.nearbyZoneId,
    selectedZoneId: state.selectedZoneId,
    syncedZones: {
      'node-01': state.syncedZones['node-01'],
      'bus-web': state.syncedZones['bus-web'],
      'lab-karya': state.syncedZones['lab-karya'],
    },
    syncedCount: state.syncedCount,
    totalZones: WORLD_ZONES.length,
    allSynced: state.allSynced,
    lastAnnouncement: state.lastAnnouncement,
  };
}
