import {
  CORNER_PROP_SPRITE,
  drawPixelText,
  drawSpriteGrid,
  getPlayerSprite,
  measurePixelTextWidth,
} from './sprites';
import type { PlayableWorldPalette, TilePoint, WorldState, WorldZone } from './types';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  DEFAULT_PALETTE,
  GRID_COLS,
  GRID_ROWS,
  HUB_CENTER_TILE,
  TILE_SIZE,
  TRACE_PATHS,
  WORLD_OFFSET_Y,
  WORLD_ZONES,
  getTileAt,
  tileCenterPx,
} from './worldData';

export type WorldRenderer = {
  setPalette: (palette?: Partial<PlayableWorldPalette>) => void;
  getPalette: () => PlayableWorldPalette;
  render: (state: WorldState) => void;
  destroy: () => void;
};

function mergePalette(partial?: Partial<PlayableWorldPalette>): PlayableWorldPalette {
  return {
    bg: partial?.bg ?? DEFAULT_PALETTE.bg,
    surface: partial?.surface ?? DEFAULT_PALETTE.surface,
    surface2: partial?.surface2 ?? DEFAULT_PALETTE.surface2,
    grid: partial?.grid ?? DEFAULT_PALETTE.grid,
    ink: partial?.ink ?? DEFAULT_PALETTE.ink,
    muted: partial?.muted ?? DEFAULT_PALETTE.muted,
    accent: partial?.accent ?? DEFAULT_PALETTE.accent,
    signal: partial?.signal ?? DEFAULT_PALETTE.signal,
  };
}

function drawStaticFloorAndWalls(ctx: CanvasRenderingContext2D, palette: PlayableWorldPalette): void {
  // Base canvas fill
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  for (let ty = 0; ty < GRID_ROWS; ty++) {
    for (let tx = 0; tx < GRID_COLS; tx++) {
      const x = tx * TILE_SIZE;
      const y = ty * TILE_SIZE + WORLD_OFFSET_Y;
      const tile = getTileAt(tx, ty);

      if (tile === 1) {
        // Perimeter anodized wall module
        ctx.fillStyle = palette.surface;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = palette.grid;
        ctx.fillRect(x, y, TILE_SIZE, 1);
        ctx.fillRect(x, y + TILE_SIZE - 1, TILE_SIZE, 1);
        ctx.fillRect(x, y, 1, TILE_SIZE);
        // Wall louver / rivet accent
        ctx.fillStyle = palette.surface2;
        ctx.fillRect(x + 3, y + 4, TILE_SIZE - 6, 3);
        ctx.fillRect(x + 3, y + 9, TILE_SIZE - 6, 2);
      } else {
        // Recessed deck plate
        const checker = (tx + ty) % 2 === 0;
        ctx.fillStyle = checker ? palette.bg : '#0f1116';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

        // Crisp 1px plate seam & micro-rivet
        ctx.fillStyle = palette.surface;
        ctx.fillRect(x, y, TILE_SIZE, 1);
        ctx.fillRect(x, y, 1, TILE_SIZE);
        ctx.fillStyle = palette.grid;
        ctx.fillRect(x + 2, y + 2, 1, 1);

        if (tile === 2) {
          drawSpriteGrid(ctx, CORNER_PROP_SPRITE, x, y, palette);
        }
      }
    }
  }
}

function drawTracePolyline(
  ctx: CanvasRenderingContext2D,
  points: readonly TilePoint[],
  color: string,
  packetProgress: number | null,
  packetColor: string
): void {
  if (points.length < 2) return;
  ctx.fillStyle = color;

  let totalLen = 0;
  const segLens: number[] = [];

  for (let i = 0; i < points.length - 1; i++) {
    const a = tileCenterPx(points[i].x, points[i].y);
    const b = tileCenterPx(points[i + 1].x, points[i + 1].y);
    const len = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
    segLens.push(len);
    totalLen += len;

    const minX = Math.min(a.x, b.x);
    const minY = Math.min(a.y, b.y) + WORLD_OFFSET_Y;
    const w = Math.abs(b.x - a.x) + 2;
    const h = Math.abs(b.y - a.y) + 2;
    ctx.fillRect(minX - 1, minY - 1, w, h);
  }

  if (packetProgress !== null && totalLen > 0) {
    let dist = (packetProgress % 1) * totalLen;
    for (let i = 0; i < points.length - 1; i++) {
      const segLen = segLens[i];
      if (dist <= segLen) {
        const t = segLen === 0 ? 0 : dist / segLen;
        const a = tileCenterPx(points[i].x, points[i].y);
        const b = tileCenterPx(points[i + 1].x, points[i + 1].y);
        const px = Math.round(a.x + (b.x - a.x) * t);
        const py = Math.round(a.y + (b.y - a.y) * t) + WORLD_OFFSET_Y;
        ctx.fillStyle = packetColor;
        ctx.fillRect(px - 1, py - 1, 3, 3);
        break;
      }
      dist -= segLen;
    }
  }
}

function drawCentralHub(
  ctx: CanvasRenderingContext2D,
  state: WorldState,
  palette: PlayableWorldPalette
): void {
  const center = tileCenterPx(HUB_CENTER_TILE.x, HUB_CENTER_TILE.y);
  const cx = center.x;
  const cy = center.y + WORLD_OFFSET_Y;

  // Outer recessed octagon/square pad (24x24)
  ctx.fillStyle = palette.surface;
  ctx.fillRect(cx - 12, cy - 12, 24, 24);
  ctx.fillStyle = state.allSynced ? palette.signal : palette.grid;
  ctx.fillRect(cx - 12, cy - 12, 24, 1);
  ctx.fillRect(cx - 12, cy + 11, 24, 1);
  ctx.fillRect(cx - 12, cy - 12, 1, 24);
  ctx.fillRect(cx + 11, cy - 12, 1, 24);

  // Inner dark core plate
  ctx.fillStyle = palette.bg;
  ctx.fillRect(cx - 9, cy - 9, 18, 18);

  // 3 signal segment LEDs on the core floor pad
  const zones: readonly ['node-01', 'bus-web', 'lab-karya'] = ['node-01', 'bus-web', 'lab-karya'];
  for (let i = 0; i < 3; i++) {
    const lit = state.syncedZones[zones[i]];
    ctx.fillStyle = lit ? (i === 2 ? palette.accent : palette.signal) : palette.grid;
    ctx.fillRect(cx - 7 + i * 5, cy - 2, 4, 4);
  }
}

function drawNode01Station(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  synced: boolean,
  pulsePhase: number,
  palette: PlayableWorldPalette
): void {
  // 48x32 dual server rack chassis
  ctx.fillStyle = palette.bg;
  ctx.fillRect(x + 1, y + 1, 46, 30);
  ctx.fillStyle = palette.grid;
  ctx.fillRect(x + 2, y + 2, 44, 28);
  ctx.fillStyle = palette.surface;
  ctx.fillRect(x + 3, y + 3, 42, 26);

  // Left & right rack bays
  for (let bay = 0; bay < 2; bay++) {
    const bx = x + 5 + bay * 20;
    ctx.fillStyle = palette.bg;
    ctx.fillRect(bx, y + 5, 18, 22);

    // 4 1U blade slots per bay
    for (let slot = 0; slot < 4; slot++) {
      const sy = y + 6 + slot * 5;
      ctx.fillStyle = palette.surface2;
      ctx.fillRect(bx + 1, sy, 16, 4);
      // Louver vent pixels
      ctx.fillStyle = palette.grid;
      ctx.fillRect(bx + 2, sy + 1, 9, 2);

      // Status LED
      const ledOn = synced || (pulsePhase + bay + slot) % 4 === 0;
      ctx.fillStyle = synced
        ? slot % 2 === 0
          ? palette.signal
          : palette.accent
        : ledOn
          ? palette.accent
          : palette.muted;
      ctx.fillRect(bx + 14, sy + 1, 2, 2);
    }
  }
}

function drawBusWebStation(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  synced: boolean,
  pulsePhase: number,
  palette: PlayableWorldPalette
): void {
  // 32x32 terminal desk & display
  ctx.fillStyle = palette.bg;
  ctx.fillRect(x + 1, y + 2, 30, 28);
  ctx.fillStyle = palette.grid;
  ctx.fillRect(x + 2, y + 3, 28, 26);
  ctx.fillStyle = palette.surface2;
  ctx.fillRect(x + 3, y + 4, 26, 24);

  // Monitor bezel
  ctx.fillStyle = palette.bg;
  ctx.fillRect(x + 5, y + 5, 22, 14);
  ctx.fillStyle = palette.surface;
  ctx.fillRect(x + 6, y + 6, 20, 12);

  // Code / layout UI bars inside CRT screen
  ctx.fillStyle = synced ? palette.signal : palette.muted;
  ctx.fillRect(x + 8, y + 8, 10, 2);
  ctx.fillStyle = palette.accent;
  ctx.fillRect(x + 8, y + 11, 14, 2);
  ctx.fillStyle = synced ? palette.ink : palette.grid;
  ctx.fillRect(x + 8, y + 14, 7 + (pulsePhase % 2) * 3, 2);

  // Desk apron & mechanical keyboard strip
  ctx.fillStyle = palette.grid;
  ctx.fillRect(x + 4, y + 20, 24, 6);
  ctx.fillStyle = palette.ink;
  ctx.fillRect(x + 7, y + 22, 12, 2);
  ctx.fillStyle = synced ? palette.signal : palette.accent;
  ctx.fillRect(x + 21, y + 22, 4, 2);
}

function drawLabKaryaStation(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  synced: boolean,
  pulsePhase: number,
  palette: PlayableWorldPalette
): void {
  // 48x32 oscilloscope + pixel core rig
  ctx.fillStyle = palette.bg;
  ctx.fillRect(x + 1, y + 2, 46, 28);
  ctx.fillStyle = palette.grid;
  ctx.fillRect(x + 2, y + 3, 44, 26);
  ctx.fillStyle = palette.surface;
  ctx.fillRect(x + 3, y + 4, 42, 24);

  // Left CRT oscilloscope screen
  ctx.fillStyle = palette.bg;
  ctx.fillRect(x + 5, y + 6, 22, 16);
  ctx.fillStyle = palette.surface2;
  ctx.fillRect(x + 6, y + 7, 20, 14);

  // Oscilloscope pixel wave
  ctx.fillStyle = synced ? palette.accent : palette.signal;
  for (let wx = 0; wx < 18; wx++) {
    const waveOffset = Math.round(Math.sin((wx + pulsePhase * 2) * 0.65) * 3);
    ctx.fillRect(x + 7 + wx, y + 14 + waveOffset, 1, 2);
  }

  // Right cartridge dock & beacon
  ctx.fillStyle = palette.surface2;
  ctx.fillRect(x + 29, y + 6, 14, 16);
  ctx.fillStyle = palette.bg;
  ctx.fillRect(x + 31, y + 8, 10, 6);
  ctx.fillStyle = synced ? palette.accent : palette.muted;
  ctx.fillRect(x + 32, y + 9, 8, 4);

  // Rotary dials & buttons
  ctx.fillStyle = palette.ink;
  ctx.fillRect(x + 31, y + 17, 3, 3);
  ctx.fillStyle = palette.signal;
  ctx.fillRect(x + 37, y + 17, 3, 3);

  // Top antenna beacon pixel inside station top edge
  ctx.fillStyle = palette.grid;
  ctx.fillRect(x + 40, y + 1, 2, 2);
  ctx.fillStyle = synced ? palette.accent : palette.muted;
  ctx.fillRect(x + 40, y + 1, 2, 1);
}

function drawZoneBadgeAndHighlight(
  ctx: CanvasRenderingContext2D,
  zone: WorldZone,
  isNearby: boolean,
  isSelected: boolean,
  isSynced: boolean,
  palette: PlayableWorldPalette
): void {
  const x = zone.tileX * TILE_SIZE;
  const y = zone.tileY * TILE_SIZE + WORLD_OFFSET_Y;
  const w = zone.widthTiles * TILE_SIZE;
  const h = zone.heightTiles * TILE_SIZE;

  if (isNearby || isSelected) {
    const bracketColor = isNearby ? palette.accent : palette.signal;
    ctx.fillStyle = bracketColor;
    // 4 crisp corner brackets around station
    ctx.fillRect(x, y, 5, 1);
    ctx.fillRect(x, y, 1, 5);
    ctx.fillRect(x + w - 5, y, 5, 1);
    ctx.fillRect(x + w - 1, y, 1, 5);
    ctx.fillRect(x, y + h - 1, 5, 1);
    ctx.fillRect(x, y + h - 5, 1, 5);
    ctx.fillRect(x + w - 5, y + h - 1, 5, 1);
    ctx.fillRect(x + w - 1, y + h - 5, 1, 5);
  }

  // Station micro-label or [E] INSPECT pill cleanly above station so player stand area stays clear
  const labelText = isNearby ? '[E] INSPECT' : zone.label;
  const textWidth = measurePixelTextWidth(labelText);
  const pillW = textWidth + 6;
  const pillX = Math.round(x + w / 2 - pillW / 2);
  const pillY = Math.max(2, y - 10);

  if (isNearby) {
    ctx.fillStyle = palette.accent;
    ctx.fillRect(pillX, pillY, pillW, 9);
    drawPixelText(ctx, labelText, pillX + 3, pillY + 2, palette.bg);
  } else {
    ctx.fillStyle = palette.bg;
    ctx.fillRect(pillX, pillY, pillW, 9);
    ctx.fillStyle = isSynced ? palette.signal : palette.grid;
    ctx.fillRect(pillX, pillY, pillW, 1);
    ctx.fillRect(pillX, pillY + 8, pillW, 1);
    drawPixelText(ctx, labelText, pillX + 3, pillY + 2, isSynced ? palette.ink : palette.muted);
  }
}

export function createWorldRenderer(
  canvas: HTMLCanvasElement,
  initialPalette?: Partial<PlayableWorldPalette>
): WorldRenderer {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('2D canvas context unavailable for playable world');
  }

  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  ctx.imageSmoothingEnabled = false;

  let palette = mergePalette(initialPalette);
  const staticCanvas = document.createElement('canvas');
  staticCanvas.width = CANVAS_WIDTH;
  staticCanvas.height = CANVAS_HEIGHT;
  const staticCtx = staticCanvas.getContext('2d', { alpha: false });
  if (!staticCtx) {
    throw new Error('Offscreen 2D canvas context unavailable');
  }
  staticCtx.imageSmoothingEnabled = false;
  drawStaticFloorAndWalls(staticCtx, palette);

  return {
    setPalette(nextPalette) {
      palette = mergePalette(nextPalette);
      drawStaticFloorAndWalls(staticCtx, palette);
    },
    getPalette() {
      return palette;
    },
    render(state) {
      ctx.drawImage(staticCanvas, 0, 0);

      const animTick = state.reducedMotion ? 0 : Math.floor(state.elapsed * 3);
      const packetPhase = state.reducedMotion ? null : state.elapsed * 0.45;

      // 1. PCB traces linking stations to central hub
      const zoneIds: readonly ['node-01', 'bus-web', 'lab-karya'] = [
        'node-01',
        'bus-web',
        'lab-karya',
      ];
      for (let i = 0; i < zoneIds.length; i++) {
        const id = zoneIds[i];
        const synced = state.syncedZones[id];
        const litColor = id === 'lab-karya' ? palette.accent : palette.signal;
        drawTracePolyline(
          ctx,
          TRACE_PATHS[id],
          synced ? litColor : palette.grid,
          synced && packetPhase !== null ? packetPhase + i * 0.25 : null,
          palette.ink
        );
      }

      // 2. Central signal pad
      drawCentralHub(ctx, state, palette);

      // 3. Stations
      for (let i = 0; i < WORLD_ZONES.length; i++) {
        const zone = WORLD_ZONES[i];
        const sx = zone.tileX * TILE_SIZE;
        const sy = zone.tileY * TILE_SIZE + WORLD_OFFSET_Y;
        const synced = state.syncedZones[zone.id];

        if (zone.id === 'node-01') {
          drawNode01Station(ctx, sx, sy, synced, animTick, palette);
        } else if (zone.id === 'bus-web') {
          drawBusWebStation(ctx, sx, sy, synced, animTick, palette);
        } else {
          drawLabKaryaStation(ctx, sx, sy, synced, animTick, palette);
        }

        drawZoneBadgeAndHighlight(
          ctx,
          zone,
          state.nearbyZoneId === zone.id,
          state.selectedZoneId === zone.id,
          synced,
          palette
        );
      }

      // 4. Click target waypoint reticle
      if (state.targetTile) {
        const dest = tileCenterPx(state.targetTile.x, state.targetTile.y);
        const rx = dest.x;
        const ry = dest.y + WORLD_OFFSET_Y;
        ctx.fillStyle = palette.signal;
        ctx.fillRect(rx - 4, ry - 4, 2, 1);
        ctx.fillRect(rx + 2, ry - 4, 2, 1);
        ctx.fillRect(rx - 4, ry + 3, 2, 1);
        ctx.fillRect(rx + 2, ry + 3, 2, 1);
      }

      // 5. Player ground shadow & avatar
      const px = Math.round(state.player.x);
      const py = Math.round(state.player.y) + WORLD_OFFSET_Y;
      ctx.fillStyle = palette.bg;
      ctx.fillRect(px - 4, py + 4, 8, 2);

      const walkStep = state.reducedMotion ? 0 : Math.floor(state.player.walkPhase) % 2;
      const bobOffset = !state.reducedMotion && state.player.moving && walkStep === 1 ? -1 : 0;
      const sprite = getPlayerSprite(state.player.facing, walkStep);
      drawSpriteGrid(ctx, sprite, px - 6, py - 8 + bobOffset, palette);

      // 6. Spark particles
      if (!state.reducedMotion) {
        for (let i = 0; i < state.particles.length; i++) {
          const p = state.particles[i];
          if (!p.active) continue;
          ctx.fillStyle =
            p.tone === 'accent'
              ? palette.accent
              : p.tone === 'signal'
                ? palette.signal
                : palette.ink;
          ctx.fillRect(Math.round(p.x), Math.round(p.y) + WORLD_OFFSET_Y, 2, 2);
        }
      }

      // 7. Outer micro telemetry bar & frame line
      const statusText = state.active ? 'CONTROLS ACTIVE' : 'PREVIEW MODE';
      const syncText = `SIGNAL ${state.syncedCount}/${WORLD_ZONES.length}`;
      const rightX = CANVAS_WIDTH - measurePixelTextWidth(syncText) - 5;

      ctx.fillStyle = palette.bg;
      ctx.fillRect(4, CANVAS_HEIGHT - 9, measurePixelTextWidth(statusText) + 4, 7);
      ctx.fillRect(rightX - 2, CANVAS_HEIGHT - 9, measurePixelTextWidth(syncText) + 4, 7);

      drawPixelText(
        ctx,
        statusText,
        6,
        CANVAS_HEIGHT - 8,
        state.active ? palette.accent : palette.muted
      );
      drawPixelText(
        ctx,
        syncText,
        rightX,
        CANVAS_HEIGHT - 8,
        state.allSynced ? palette.signal : palette.ink
      );

      // 1px outer frame accent
      ctx.fillStyle = state.active ? palette.accent : palette.grid;
      ctx.fillRect(0, 0, CANVAS_WIDTH, 1);
      ctx.fillRect(0, CANVAS_HEIGHT - 1, CANVAS_WIDTH, 1);
      ctx.fillRect(0, 0, 1, CANVAS_HEIGHT);
      ctx.fillRect(CANVAS_WIDTH - 1, 0, 1, CANVAS_HEIGHT);
    },
    destroy() {
      staticCanvas.width = 0;
      staticCanvas.height = 0;
    },
  };
}
