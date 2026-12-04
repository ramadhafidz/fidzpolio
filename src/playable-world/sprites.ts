import type { Direction, PlayableWorldPalette } from './types';

export type SpriteGrid = readonly string[];

// 12x14 player engineer/drone avatar with clear 1px silhouette outline ('B')
const PLAYER_DOWN_0: SpriteGrid = [
  '...BBBBBB...',
  '..BIIIIIIB..',
  '.BIAAAAAAIB.',
  '.BIAAAAAIIB.',
  '.BBIIIIIIBB.',
  '..BEEEEEEB..',
  '.BMAEEEEAMB.',
  '.BMAEEEEAMB.',
  '..BGGGGGGGB.',
  '..BGG..GGB..',
  '..BGG..GGB..',
  '..BBB..BBB..',
];

const PLAYER_DOWN_1: SpriteGrid = [
  '...BBBBBB...',
  '..BIIIIIIB..',
  '.BIAAAAAAIB.',
  '.BIAAAAAIIB.',
  '.BBIIIIIIBB.',
  '..BEEEEEEB..',
  '.BMAEEEEAMB.',
  '.BMAEEEEAMB.',
  '..BGGGGGGGB.',
  '..BGG..GGB..',
  '...BG..BGG..',
  '...BB..BBB..',
];

const PLAYER_UP_0: SpriteGrid = [
  '...BBBBBB...',
  '..BIIIIIIB..',
  '.BIIIIIIIIB.',
  '.BIIIIIIIIB.',
  '.BBEEEEEEBB.',
  '..BGTTTTGB..',
  '.BMGTTTTGMB.',
  '.BMGGGGGGMB.',
  '..BGGGGGGGB.',
  '..BGG..GGB..',
  '..BGG..GGB..',
  '..BBB..BBB..',
];

const PLAYER_UP_1: SpriteGrid = [
  '...BBBBBB...',
  '..BIIIIIIB..',
  '.BIIIIIIIIB.',
  '.BIIIIIIIIB.',
  '.BBEEEEEEBB.',
  '..BGTTTTGB..',
  '.BMGTTTTGMB.',
  '.BMGGGGGGMB.',
  '..BGGGGGGGB.',
  '..BGG..GGB..',
  '..BGG...BG..',
  '..BBB...BB..',
];

const PLAYER_RIGHT_0: SpriteGrid = [
  '...BBBBBB...',
  '..BIIIIIIB..',
  '.BIIIAAAAB..',
  '.BIIIAAAAB..',
  '.BBIIIIIIBB.',
  '..BTEEEEEB..',
  '..BTEEEEAMB.',
  '..BTEEEEAMB.',
  '..BGGGGGGGB.',
  '...BGG.GGB..',
  '...BGG.GGB..',
  '...BBB.BBB..',
];

const PLAYER_RIGHT_1: SpriteGrid = [
  '...BBBBBB...',
  '..BIIIIIIB..',
  '.BIIIAAAAB..',
  '.BIIIAAAAB..',
  '.BBIIIIIIBB.',
  '..BTEEEEEB..',
  '..BTEEEEAMB.',
  '..BTEEEEAMB.',
  '..BGGGGGGGB.',
  '...BGG.GGB..',
  '..BGG...BG..',
  '..BBB...BB..',
];

function flipHorizontal(grid: SpriteGrid): SpriteGrid {
  return grid.map((row) => row.split('').reverse().join(''));
}

const PLAYER_LEFT_0 = flipHorizontal(PLAYER_RIGHT_0);
const PLAYER_LEFT_1 = flipHorizontal(PLAYER_RIGHT_1);

export function getPlayerSprite(facing: Direction, walkStep: number): SpriteGrid {
  const alt = walkStep % 2 === 1;
  switch (facing) {
    case 'up':
      return alt ? PLAYER_UP_1 : PLAYER_UP_0;
    case 'down':
      return alt ? PLAYER_DOWN_1 : PLAYER_DOWN_0;
    case 'right':
      return alt ? PLAYER_RIGHT_1 : PLAYER_RIGHT_0;
    case 'left':
      return alt ? PLAYER_LEFT_1 : PLAYER_LEFT_0;
  }
}

// 16x16 corner junction pillar
export const CORNER_PROP_SPRITE: SpriteGrid = [
  '..BBBBBBBBBBBB..',
  '.BGGGGGGGGGGGGB.',
  '.BGEEEEEEEEEEGB.',
  '.BGEGGGGGGGGEGB.',
  '.BGEGSSMMSSGEGB.',
  '.BGEGSA..ASGEGB.',
  '.BGEGSSSSSSGEGB.',
  '.BGEGGGGGGGGEGB.',
  '.BGEGSSSSSSGEGB.',
  '.BGEGST..TSGEGB.',
  '.BGEGSSSSSSGEGB.',
  '.BGEGGGGGGGGEGB.',
  '.BGEEEEEEEEEEGB.',
  '.BGGGGGGGGGGGGB.',
  '..BBBBBBBBBBBB..',
  '................',
];

// Variable-width 5px tall uppercase pixel bitmap font so labels stay razor-sharp at 320x180
const GLYPHS: Record<string, readonly string[]> = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  B: ['##.', '#.#', '##.', '#.#', '##.'],
  C: ['.##', '#..', '#..', '#..', '.##'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'],
  E: ['###', '#..', '##.', '#..', '###'],
  F: ['###', '#..', '##.', '#..', '#..'],
  G: ['.##', '#..', '#.#', '#.#', '.##'],
  H: ['#.#', '#.#', '###', '#.#', '#.#'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  J: ['..#', '..#', '..#', '#.#', '.#.'],
  K: ['#.#', '#.#', '##.', '#.#', '#.#'],
  L: ['#..', '#..', '#..', '#..', '###'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
  N: ['#..#', '##.#', '#.##', '#..#', '#..#'],
  O: ['.#.', '#.#', '#.#', '#.#', '.#.'],
  P: ['##.', '#.#', '##.', '#..', '#..'],
  Q: ['.#.', '#.#', '#.#', '.##', '..#'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
  S: ['.##', '#..', '.#.', '..#', '##.'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  U: ['#.#', '#.#', '#.#', '#.#', '###'],
  V: ['#.#', '#.#', '#.#', '.#.', '.#.'],
  W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
  X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
  Z: ['###', '..#', '.#.', '#..', '###'],
  '0': ['###', '#.#', '#.#', '#.#', '###'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['##.', '..#', '.#.', '#..', '###'],
  '3': ['##.', '..#', '.#.', '..#', '##.'],
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '##.', '..#', '##.'],
  '6': ['.##', '#..', '###', '#.#', '###'],
  '7': ['###', '..#', '.#.', '.#.', '.#.'],
  '8': ['###', '#.#', '###', '#.#', '###'],
  '9': ['###', '#.#', '###', '..#', '##.'],
  '-': ['...', '...', '###', '...', '...'],
  '/': ['..#', '..#', '.#.', '#..', '#..'],
  ':': ['.', '#', '.', '#', '.'],
  '.': ['.', '.', '.', '.', '#'],
  '[': ['##', '#.', '#.', '#.', '##'],
  ']': ['##', '.#', '.#', '.#', '##'],
  ' ': ['..', '..', '..', '..', '..'],
};

export function measurePixelTextWidth(text: string): number {
  if (!text) return 0;
  const upper = text.toUpperCase();
  let width = 0;
  for (let i = 0; i < upper.length; i++) {
    const glyph = GLYPHS[upper[i]] ?? GLYPHS[' '];
    width += glyph[0].length;
    if (i < upper.length - 1) width += 1;
  }
  return width;
}

export function drawPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  startX: number,
  startY: number,
  color: string
): void {
  const upper = text.toUpperCase();
  ctx.fillStyle = color;
  let cursorX = Math.round(startX);
  const baseY = Math.round(startY);

  for (let i = 0; i < upper.length; i++) {
    const glyph = GLYPHS[upper[i]] ?? GLYPHS[' '];
    const glyphW = glyph[0].length;
    for (let row = 0; row < 5; row++) {
      const line = glyph[row];
      for (let col = 0; col < glyphW; col++) {
        if (line[col] === '#') {
          ctx.fillRect(cursorX + col, baseY + row, 1, 1);
        }
      }
    }
    cursorX += glyphW + 1;
  }
}

export function resolveColorToken(ch: string, palette: PlayableWorldPalette): string | null {
  switch (ch) {
    case 'B':
      return palette.bg;
    case 'S':
      return palette.surface;
    case 'E':
      return palette.surface2;
    case 'G':
      return palette.grid;
    case 'I':
      return palette.ink;
    case 'M':
      return palette.muted;
    case 'A':
      return palette.accent;
    case 'T':
      return palette.signal;
    default:
      return null;
  }
}

export function drawSpriteGrid(
  ctx: CanvasRenderingContext2D,
  grid: SpriteGrid,
  originX: number,
  originY: number,
  palette: PlayableWorldPalette
): void {
  const baseX = Math.round(originX);
  const baseY = Math.round(originY);

  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const color = resolveColorToken(ch, palette);
      if (!color) {
        x++;
        continue;
      }
      // Coalesce horizontal runs of the same color into a single fillRect
      let runEnd = x + 1;
      while (runEnd < row.length && row[runEnd] === ch) {
        runEnd++;
      }
      ctx.fillStyle = color;
      ctx.fillRect(baseX + x, baseY + y, runEnd - x, 1);
      x = runEnd;
    }
  }
}
