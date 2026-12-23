import { FINISH_PROGRESS, PlayerColor, START_OFFSETS, TRACK_LENGTH } from './types';

export interface GridPoint {
  col: number;
  row: number;
}

/**
 * Exact clockwise 52-square outer track on the classic 15x15 Ludo grid.
 * Red starts at index 0 (col 1, row 6), moving right.
 * Green starts at index 13 (col 8, row 1), moving down.
 * Yellow starts at index 26 (col 13, row 8), moving left.
 * Blue starts at index 39 (col 6, row 13), moving up.
 */
export const OUTER_TRACK: GridPoint[] = [
  // Red arm (moving right) 0..4
  { col: 1, row: 6 },
  { col: 2, row: 6 },
  { col: 3, row: 6 },
  { col: 4, row: 6 },
  { col: 5, row: 6 },
  // Up toward Green 5..10
  { col: 6, row: 5 },
  { col: 6, row: 4 },
  { col: 6, row: 3 },
  { col: 6, row: 2 },
  { col: 6, row: 1 },
  { col: 6, row: 0 },
  // Top turn 11..12
  { col: 7, row: 0 },
  { col: 8, row: 0 },
  // Green arm (moving down) 13..17
  { col: 8, row: 1 },
  { col: 8, row: 2 },
  { col: 8, row: 3 },
  { col: 8, row: 4 },
  { col: 8, row: 5 },
  // Right toward Yellow 18..23
  { col: 9, row: 6 },
  { col: 10, row: 6 },
  { col: 11, row: 6 },
  { col: 12, row: 6 },
  { col: 13, row: 6 },
  { col: 14, row: 6 },
  // Right turn 24..25
  { col: 14, row: 7 },
  { col: 14, row: 8 },
  // Yellow arm (moving left) 26..30
  { col: 13, row: 8 },
  { col: 12, row: 8 },
  { col: 11, row: 8 },
  { col: 10, row: 8 },
  { col: 9, row: 8 },
  // Down toward Blue 31..36
  { col: 8, row: 9 },
  { col: 8, row: 10 },
  { col: 8, row: 11 },
  { col: 8, row: 12 },
  { col: 8, row: 13 },
  { col: 8, row: 14 },
  // Bottom turn 37..38
  { col: 7, row: 14 },
  { col: 6, row: 14 },
  // Blue arm (moving up) 39..43
  { col: 6, row: 13 },
  { col: 6, row: 12 },
  { col: 6, row: 11 },
  { col: 6, row: 10 },
  { col: 6, row: 9 },
  // Left toward Red 44..49
  { col: 5, row: 8 },
  { col: 4, row: 8 },
  { col: 3, row: 8 },
  { col: 2, row: 8 },
  { col: 1, row: 8 },
  { col: 0, row: 8 },
  // Left turn 50..51
  { col: 0, row: 7 },
  { col: 0, row: 6 },
];

/** Five-cell home columns leading into the center finish triangle (progress 51..55). */
export const HOME_COLUMNS: Record<PlayerColor, GridPoint[]> = {
  red: [
    { col: 1, row: 7 },
    { col: 2, row: 7 },
    { col: 3, row: 7 },
    { col: 4, row: 7 },
    { col: 5, row: 7 },
  ],
  green: [
    { col: 7, row: 1 },
    { col: 7, row: 2 },
    { col: 7, row: 3 },
    { col: 7, row: 4 },
    { col: 7, row: 5 },
  ],
  yellow: [
    { col: 13, row: 7 },
    { col: 12, row: 7 },
    { col: 11, row: 7 },
    { col: 10, row: 7 },
    { col: 9, row: 7 },
  ],
  blue: [
    { col: 7, row: 13 },
    { col: 7, row: 12 },
    { col: 7, row: 11 },
    { col: 7, row: 10 },
    { col: 7, row: 9 },
  ],
};

/** Exact floating coordinates inside each 6x6 corner yard for pawns 0..3. */
export const YARD_SLOTS: Record<PlayerColor, GridPoint[]> = {
  red: [
    { col: 1.5, row: 1.5 },
    { col: 3.5, row: 1.5 },
    { col: 1.5, row: 3.5 },
    { col: 3.5, row: 3.5 },
  ],
  green: [
    { col: 10.5, row: 1.5 },
    { col: 12.5, row: 1.5 },
    { col: 10.5, row: 3.5 },
    { col: 12.5, row: 3.5 },
  ],
  yellow: [
    { col: 10.5, row: 10.5 },
    { col: 12.5, row: 10.5 },
    { col: 10.5, row: 12.5 },
    { col: 12.5, row: 12.5 },
  ],
  blue: [
    { col: 1.5, row: 10.5 },
    { col: 3.5, row: 10.5 },
    { col: 1.5, row: 12.5 },
    { col: 3.5, row: 12.5 },
  ],
};

/** Finished token resting spots inside each color's center triangle (progress = 56). */
export const FINISH_SLOTS: Record<PlayerColor, GridPoint[]> = {
  red: [
    { col: 6.32, row: 6.72 },
    { col: 6.32, row: 7.28 },
    { col: 6.66, row: 6.86 },
    { col: 6.66, row: 7.14 },
  ],
  green: [
    { col: 6.72, row: 6.32 },
    { col: 7.28, row: 6.32 },
    { col: 6.86, row: 6.66 },
    { col: 7.14, row: 6.66 },
  ],
  yellow: [
    { col: 7.68, row: 6.72 },
    { col: 7.68, row: 7.28 },
    { col: 7.34, row: 6.86 },
    { col: 7.34, row: 7.14 },
  ],
  blue: [
    { col: 6.72, row: 7.68 },
    { col: 7.28, row: 7.68 },
    { col: 6.86, row: 7.34 },
    { col: 7.14, row: 7.34 },
  ],
};

/** Yard box corners (top-left cell) for SVG rendering */
export const YARD_ORIGINS: Record<PlayerColor, GridPoint> = {
  red: { col: 0, row: 0 },
  green: { col: 9, row: 0 },
  yellow: { col: 9, row: 9 },
  blue: { col: 0, row: 9 },
};

/** Start arrow orientation (degrees, 0 = right) for each house's starting square */
export const START_ARROW_ROTATION: Record<PlayerColor, number> = {
  red: 0,
  green: 90,
  yellow: 180,
  blue: 270,
};

/**
 * Returns the center position in 0..15 SVG board units for a pawn.
 */
export function getPawnBoardPoint(
  color: PlayerColor,
  pawnId: number,
  progress: number
): { x: number; y: number } {
  if (progress < 0) {
    const slot = YARD_SLOTS[color][pawnId] ?? YARD_SLOTS[color][0];
    return { x: slot.col + 0.5, y: slot.row + 0.5 };
  }
  if (progress >= FINISH_PROGRESS) {
    const slot = FINISH_SLOTS[color][pawnId] ?? FINISH_SLOTS[color][0];
    return { x: slot.col + 0.5, y: slot.row + 0.5 };
  }
  if (progress <= 50) {
    const globalIdx = (START_OFFSETS[color] + progress) % TRACK_LENGTH;
    const cell = OUTER_TRACK[globalIdx];
    return { x: cell.col + 0.5, y: cell.row + 0.5 };
  }
  const homeIdx = progress - 51;
  const cell = HOME_COLUMNS[color][homeIdx] ?? HOME_COLUMNS[color][4];
  return { x: cell.col + 0.5, y: cell.row + 0.5 };
}

/**
 * Returns a cell occupancy key so stacked pawns on the same board square can be offset cleanly.
 */
export function getCellKey(color: PlayerColor, progress: number): string {
  if (progress < 0) return `yard-${color}`;
  if (progress >= FINISH_PROGRESS) return `finish-${color}`;
  if (progress <= 50) {
    const globalIdx = (START_OFFSETS[color] + progress) % TRACK_LENGTH;
    return `track-${globalIdx}`;
  }
  return `home-${color}-${progress}`;
}

/**
 * Compute neat visual offsets for multiple tokens sharing a track or home square.
 */
export function getStackOffset(index: number, total: number): { dx: number; dy: number; scale: number } {
  if (total <= 1) return { dx: 0, dy: 0, scale: 1 };
  if (total === 2) {
    return {
      dx: index === 0 ? -0.17 : 0.17,
      dy: index === 0 ? -0.06 : 0.06,
      scale: 0.84,
    };
  }
  if (total === 3) {
    const positions = [
      { dx: -0.19, dy: 0.12 },
      { dx: 0.19, dy: 0.12 },
      { dx: 0, dy: -0.16 },
    ];
    const p = positions[index] ?? { dx: 0, dy: 0 };
    return { ...p, scale: 0.74 };
  }
  const angle = (index / total) * Math.PI * 2 - Math.PI / 4;
  return {
    dx: Math.cos(angle) * 0.21,
    dy: Math.sin(angle) * 0.21,
    scale: 0.68,
  };
}
