import type { PlayableWorldPalette, TilePoint, WorldZone, WorldZoneId } from './types';

export const TILE_SIZE = 16;
export const GRID_COLS = 20;
export const GRID_ROWS = 11;
export const WORLD_WIDTH = GRID_COLS * TILE_SIZE; // 320
export const WORLD_HEIGHT = GRID_ROWS * TILE_SIZE; // 176
export const CANVAS_WIDTH = 320;
export const CANVAS_HEIGHT = 180;
export const WORLD_OFFSET_Y = 2;

export const PLAYER_HALF_W = 5;
export const PLAYER_HALF_H = 5;
export const PLAYER_SPEED = 74; // logical px per second
export const INTERACT_RADIUS_PX = 22;

export const DEFAULT_PALETTE: PlayableWorldPalette = {
  bg: '#0b0c0e',
  surface: '#13161b',
  surface2: '#1b1f26',
  grid: '#232832',
  ink: '#f2efe9',
  muted: '#a1a6b0',
  accent: '#ff6a2b',
  signal: '#5eead4',
};

export const WORLD_ZONES: readonly WorldZone[] = [
  {
    id: 'node-01',
    code: '01',
    label: 'Node-01',
    strata: 'Layer 02 · Conceptual Topology',
    badge: 'Placeholder',
    tileX: 2,
    tileY: 2,
    widthTiles: 3,
    heightTiles: 2,
    standX: 3,
    standY: 4,
    summary:
      'A conceptual node for service isolation and network boundaries in a home server model, without hardware details, IP addresses, or real services.',
    notes: [
      'Placeholder: real infrastructure details have not been published.',
      'Illustrates network boundaries and workload isolation.',
      'Not connected to a physical server or home network.',
    ],
  },
  {
    id: 'bus-web',
    code: '02',
    label: 'Bus-Web',
    strata: 'Layer 01 · Full-stack Placeholder',
    badge: 'Placeholder',
    tileX: 9,
    tileY: 2,
    widthTiles: 2,
    heightTiles: 2,
    standX: 10,
    standY: 4,
    summary:
      'A terminal for web interface routes and data contracts. It marks the full-stack focus while real projects are being prepared.',
    notes: [
      'Placeholder: project names and real metrics have not been added.',
      'Represents the separation of interfaces, state validation, and routing.',
      'Station labels can be updated when the real project details are ready.',
    ],
  },
  {
    id: 'lab-karya',
    code: '03',
    label: 'Creative Lab',
    strata: 'Layer 03 · Pixel Core',
    badge: 'Experiment',
    tileX: 15,
    tileY: 2,
    widthTiles: 3,
    heightTiles: 2,
    standX: 16,
    standY: 4,
    summary:
      'A lightweight 2D pixel-art simulation on an HTML5 canvas, with free movement on a 320×180 grid, collision detection, and click-to-move paths.',
    notes: [
      'Use WASD or the arrow keys after activating the canvas controls.',
      'Press E or Space near a station to sync it.',
      'Press Escape at any time to return focus to page scrolling.',
    ],
  },
];

export const ZONE_MAP: Record<WorldZoneId, WorldZone> = {
  'node-01': WORLD_ZONES[0],
  'bus-web': WORLD_ZONES[1],
  'lab-karya': WORLD_ZONES[2],
};

// Central signal pad coordinates (walkable floor hub)
export const HUB_CENTER_TILE: TilePoint = { x: 10, y: 6 };

// PCB floor traces connecting each station stand tile to the central signal hub
export const TRACE_PATHS: Record<WorldZoneId, readonly TilePoint[]> = {
  'node-01': [
    { x: 3, y: 4 },
    { x: 3, y: 6 },
    { x: 9, y: 6 },
  ],
  'bus-web': [
    { x: 10, y: 4 },
    { x: 10, y: 6 },
  ],
  'lab-karya': [
    { x: 16, y: 4 },
    { x: 16, y: 6 },
    { x: 11, y: 6 },
  ],
};

// Tile codes: 0 = floor, 1 = perimeter wall, 2 = corner console prop (solid), 3 = station footprint (solid)
const SOLID_DECOR_TILES: readonly TilePoint[] = [
  { x: 1, y: 9 },
  { x: 18, y: 9 },
  { x: 6, y: 2 },
  { x: 13, y: 2 },
];

export const TILE_GRID: readonly number[] = (() => {
  const grid = new Array<number>(GRID_COLS * GRID_ROWS).fill(0);

  for (let y = 0; y < GRID_ROWS; y++) {
    for (let x = 0; x < GRID_COLS; x++) {
      if (x === 0 || y === 0 || x === GRID_COLS - 1 || y === GRID_ROWS - 1) {
        grid[y * GRID_COLS + x] = 1;
      }
    }
  }

  for (const prop of SOLID_DECOR_TILES) {
    grid[prop.y * GRID_COLS + prop.x] = 2;
  }

  for (const zone of WORLD_ZONES) {
    for (let dy = 0; dy < zone.heightTiles; dy++) {
      for (let dx = 0; dx < zone.widthTiles; dx++) {
        const tx = zone.tileX + dx;
        const ty = zone.tileY + dy;
        grid[ty * GRID_COLS + tx] = 3;
      }
    }
  }

  return grid;
})();

export function getTileAt(tx: number, ty: number): number {
  if (tx < 0 || ty < 0 || tx >= GRID_COLS || ty >= GRID_ROWS) {
    return 1;
  }
  return TILE_GRID[ty * GRID_COLS + tx] ?? 1;
}

export function isTileSolid(tx: number, ty: number): boolean {
  return getTileAt(tx, ty) !== 0;
}

export function getZoneOccupyingTile(tx: number, ty: number): WorldZone | null {
  for (const zone of WORLD_ZONES) {
    if (
      tx >= zone.tileX &&
      tx < zone.tileX + zone.widthTiles &&
      ty >= zone.tileY &&
      ty < zone.tileY + zone.heightTiles
    ) {
      return zone;
    }
  }
  return null;
}

export function tileCenterPx(tx: number, ty: number): { x: number; y: number } {
  return {
    x: tx * TILE_SIZE + TILE_SIZE / 2,
    y: ty * TILE_SIZE + TILE_SIZE / 2,
  };
}
