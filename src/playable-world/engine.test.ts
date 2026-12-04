import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createWorldState,
  findTilePath,
  getSnapshot,
  interactWithNearby,
  isBoxColliding,
  pxToTile,
  resetWorldState,
  selectZoneById,
  setClickTargetPx,
  stepTileDirection,
  stepWorld,
} from './engine';
import { HUB_CENTER_TILE, TILE_SIZE, WORLD_ZONES, tileCenterPx } from './worldData';
import type { InputState } from './types';

const IDLE_INPUT: InputState = { up: false, down: false, left: false, right: false };

test('initial state spawns at central hub with 0 synced stations', () => {
  const state = createWorldState();
  const snap = getSnapshot(state);
  const expectedSpawn = tileCenterPx(HUB_CENTER_TILE.x, HUB_CENTER_TILE.y);

  assert.equal(snap.active, false);
  assert.equal(snap.playerX, expectedSpawn.x);
  assert.equal(snap.playerY, expectedSpawn.y);
  assert.equal(snap.syncedCount, 0);
  assert.equal(snap.totalZones, 3);
  assert.equal(snap.allSynced, false);
  assert.equal(snap.nearbyZoneId, null);
  assert.equal(snap.selectedZoneId, null);
});

test('player moves with directional input and stops cleanly at perimeter walls', () => {
  const state = createWorldState();
  const startY = state.player.y;

  // Walk down toward bottom wall for multiple steps
  const downInput: InputState = { up: false, down: true, left: false, right: false };
  for (let i = 0; i < 60; i++) {
    stepWorld(state, downInput, 0.03);
  }

  assert.ok(state.player.y > startY, 'player should move downward');
  assert.equal(state.player.facing, 'down');
  assert.equal(isBoxColliding(state.player.x, state.player.y), false, 'player must not overlap solid wall');
});

test('BFS pathfinding navigates around station obstacle to stand tile', () => {
  const state = createWorldState();
  const nodeZone = WORLD_ZONES[0]; // node-01
  const start = pxToTile(state.player.x, state.player.y);

  // Clicking on the solid footprint of Node-01 should resolve to its walkable stand tile
  const path = findTilePath(start.x, start.y, nodeZone.tileX, nodeZone.tileY);
  assert.ok(path.length > 0, 'path to station stand tile should exist');
  const lastStep = path[path.length - 1];
  assert.equal(lastStep.x, nodeZone.standX);
  assert.equal(lastStep.y, nodeZone.standY);

  const clickedZone = setClickTargetPx(
    state,
    nodeZone.tileX * TILE_SIZE + 4,
    nodeZone.tileY * TILE_SIZE + 4
  );
  assert.equal(clickedZone, 'node-01');

  for (let i = 0; i < 180; i++) {
    stepWorld(state, IDLE_INPUT, 0.03);
  }

  assert.equal(state.nearbyZoneId, 'node-01');
  const interactRes = interactWithNearby(state);
  assert.equal(interactRes.interacted, true);
  assert.equal(interactRes.zoneId, 'node-01');
  assert.equal(interactRes.newlySynced, true);
  assert.equal(state.syncedCount, 1);
});

test('syncing all 3 stations updates allSynced and reset restores clean initial state', () => {
  const state = createWorldState({ reducedMotion: true });

  selectZoneById(state, 'node-01', true);
  assert.equal(state.syncedCount, 1);
  assert.equal(state.nearbyZoneId, 'node-01');

  selectZoneById(state, 'bus-web', true);
  assert.equal(state.syncedCount, 2);
  assert.equal(state.nearbyZoneId, 'bus-web');

  selectZoneById(state, 'lab-karya', true);
  assert.equal(state.syncedCount, 3);
  assert.equal(state.allSynced, true);

  // Reduced motion snaps cleanly without spawning active particles
  const anyParticleActive = state.particles.some((p) => p.active);
  assert.equal(anyParticleActive, false);

  resetWorldState(state);
  const snap = getSnapshot(state);
  assert.equal(snap.syncedCount, 0);
  assert.equal(snap.allSynced, false);
  assert.equal(snap.selectedZoneId, null);
  assert.equal(snap.nearbyZoneId, null);
});

test('discrete stepTileDirection moves by tile and detects nearby zone', () => {
  const state = createWorldState();
  // Hub is at (10, 6); Bus-Web stand tile is (10, 4) -> 2 tiles up
  assert.equal(stepTileDirection(state, 'up'), true);
  assert.equal(stepTileDirection(state, 'up'), true);
  assert.equal(state.nearbyZoneId, 'bus-web');
});

test('world zone copy complies with placeholder and typography rules (no em/en dash or banned terms)', () => {
  const banned = ['—', '–', 'TODO', 'example.com', 'Replace with', 'Acme', 'Lorem ipsum'];
  for (const zone of WORLD_ZONES) {
    const combined = [zone.label, zone.strata, zone.badge, zone.summary, ...zone.notes].join(' ');
    for (const token of banned) {
      assert.equal(
        combined.includes(token),
        false,
        `zone ${zone.id} should not include banned token ${token}`
      );
    }
  }
});
