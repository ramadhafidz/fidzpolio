export type Direction = 'up' | 'down' | 'left' | 'right';

export type WorldZoneId = 'node-01' | 'bus-web' | 'lab-karya';

export type PlayableWorldPalette = {
  bg: string;
  surface: string;
  surface2: string;
  grid: string;
  ink: string;
  muted: string;
  accent: string;
  signal: string;
};

export type WorldZone = {
  id: WorldZoneId;
  code: string;
  label: string;
  strata: string;
  badge: string;
  tileX: number;
  tileY: number;
  widthTiles: number;
  heightTiles: number;
  standX: number;
  standY: number;
  summary: string;
  notes: readonly string[];
};

export type InputState = {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
};

export type TilePoint = {
  x: number;
  y: number;
};

export type SparkParticle = {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  tone: 'accent' | 'signal' | 'ink';
};

export type PlayerState = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: Direction;
  walkPhase: number;
  moving: boolean;
};

export type WorldState = {
  tick: number;
  elapsed: number;
  active: boolean;
  reducedMotion: boolean;
  muted: boolean;
  player: PlayerState;
  targetTile: TilePoint | null;
  pathQueue: TilePoint[];
  nearbyZoneId: WorldZoneId | null;
  selectedZoneId: WorldZoneId | null;
  syncedZones: Record<WorldZoneId, boolean>;
  syncedCount: number;
  allSynced: boolean;
  lastAnnouncement: string;
  particles: SparkParticle[];
};

export type PlayableWorldSnapshot = {
  active: boolean;
  reducedMotion: boolean;
  muted: boolean;
  playerX: number;
  playerY: number;
  facing: Direction;
  moving: boolean;
  nearbyZoneId: WorldZoneId | null;
  selectedZoneId: WorldZoneId | null;
  syncedZones: Record<WorldZoneId, boolean>;
  syncedCount: number;
  totalZones: number;
  allSynced: boolean;
  lastAnnouncement: string;
};

export type PlayableWorldOptions = {
  palette?: Partial<PlayableWorldPalette>;
  reducedMotion?: boolean;
  initialFocused?: boolean;
  showControls?: boolean;
  onStateChange?: (snapshot: PlayableWorldSnapshot) => void;
  onZoneSelect?: (zone: WorldZone) => void;
  onActiveChange?: (active: boolean) => void;
};

export type PlayableWorldController = {
  destroy: () => void;
  reset: () => void;
  focus: () => void;
  blur: () => void;
  getState: () => PlayableWorldSnapshot;
  setPalette: (palette?: Partial<PlayableWorldPalette>) => void;
  setMuted: (muted: boolean) => void;
  setInputDirection: (dir: Direction, pressed: boolean) => void;
  stepDirection: (dir: Direction) => void;
  interact: () => void;
  selectZone: (zoneId: WorldZoneId, movePlayer?: boolean) => void;
};
