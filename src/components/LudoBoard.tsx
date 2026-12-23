import React, { useMemo, useState } from 'react';
import {
  HOME_COLUMNS,
  OUTER_TRACK,
  START_ARROW_ROTATION,
  YARD_ORIGINS,
  YARD_SLOTS,
  getCellKey,
  getPawnBoardPoint,
  getStackOffset,
} from '../game/boardLayout';
import {
  BoardTheme,
  COLOR_THEMES,
  FINISH_PROGRESS,
  GameState,
  MoveOption,
  PlayerColor,
  SAFE_TRACK_INDICES,
  START_OFFSETS,
} from '../game/types';
import { HouseCrest } from './IconGlyphs';

export interface BurstEffect {
  id: string;
  x: number;
  y: number;
  color: string;
}

export interface MovingPawnOverride {
  color: PlayerColor;
  pawnId: number;
  progress: number;
}

interface LudoBoardProps {
  game: GameState;
  boardTheme?: BoardTheme;
  canInteract: boolean;
  onSelectPawn: (pawnId: number) => void;
  movingOverride: MovingPawnOverride | null;
  bursts: BurstEffect[];
  interactivePreview?: boolean;
}

const ALL_COLORS: PlayerColor[] = ['red', 'green', 'yellow', 'blue'];

interface BoardColorSpec {
  fill: string;
  dark: string;
  light: string;
  ring: string;
  mid: string;
  arrowColor: string;
}

const BOARD_PALETTES: Record<BoardTheme, Record<PlayerColor, BoardColorSpec>> = {
  emerald: {
    red: { fill: '#C82E3A', dark: '#8C1B24', light: '#F9E4E6', ring: '#FF8A93', mid: '#E04854', arrowColor: '#FFFFFF' },
    green: { fill: '#1D7D52', dark: '#115235', light: '#E1F3EA', ring: '#7CE0B0', mid: '#2CA06C', arrowColor: '#FFFFFF' },
    yellow: { fill: '#D19415', dark: '#8F6308', light: '#FBF1D7', ring: '#FCE08A', mid: '#E8B032', arrowColor: '#1F130D' },
    blue: { fill: '#1C5CA6', dark: '#113B6C', light: '#E1ECF8', ring: '#8AC2FF', mid: '#3279C9', arrowColor: '#FFFFFF' },
  },
  mahogany: {
    red: { fill: '#C82E3A', dark: '#8C1B24', light: '#F9E4E6', ring: '#FF8A93', mid: '#E04854', arrowColor: '#FFFFFF' },
    green: { fill: '#1D7D52', dark: '#115235', light: '#E1F3EA', ring: '#7CE0B0', mid: '#2CA06C', arrowColor: '#FFFFFF' },
    yellow: { fill: '#D19415', dark: '#8F6308', light: '#FBF1D7', ring: '#FCE08A', mid: '#E8B032', arrowColor: '#1F130D' },
    blue: { fill: '#1C5CA6', dark: '#113B6C', light: '#E1ECF8', ring: '#8AC2FF', mid: '#3279C9', arrowColor: '#FFFFFF' },
  },
  obsidian: {
    red: { fill: '#C82E3A', dark: '#8C1B24', light: '#F9E4E6', ring: '#FF8A93', mid: '#E04854', arrowColor: '#FFFFFF' },
    green: { fill: '#1D7D52', dark: '#115235', light: '#E1F3EA', ring: '#7CE0B0', mid: '#2CA06C', arrowColor: '#FFFFFF' },
    yellow: { fill: '#D19415', dark: '#8F6308', light: '#FBF1D7', ring: '#FCE08A', mid: '#E8B032', arrowColor: '#1F130D' },
    blue: { fill: '#1C5CA6', dark: '#113B6C', light: '#E1ECF8', ring: '#8AC2FF', mid: '#3279C9', arrowColor: '#FFFFFF' },
  },
  arcade: {
    red: { fill: '#F21B24', dark: '#B00E15', light: '#FFE4E6', ring: '#FCA5A5', mid: '#FF434B', arrowColor: '#FFFFFF' },
    green: { fill: '#0FA942', dark: '#0A742D', light: '#DCFCE7', ring: '#86EFAC', mid: '#22C55E', arrowColor: '#FFFFFF' },
    yellow: { fill: '#FFD400', dark: '#C49F00', light: '#FEF9C3', ring: '#FDE047', mid: '#FFE24A', arrowColor: '#1E293B' },
    blue: { fill: '#0D5EFF', dark: '#083EB0', light: '#DBEAFE', ring: '#93C5FD', mid: '#3B82F6', arrowColor: '#FFFFFF' },
  },
  cobalt: {
    red: { fill: '#D62828', dark: '#991B1B', light: '#FECACA', ring: '#FCA5A5', mid: '#EF4444', arrowColor: '#FFFFFF' },
    green: { fill: '#0D8A4E', dark: '#065F35', light: '#A7F3D0', ring: '#6EE7B7', mid: '#10B981', arrowColor: '#FFFFFF' },
    yellow: { fill: '#D97706', dark: '#92400E', light: '#FDE68A', ring: '#FCD34D', mid: '#F59E0B', arrowColor: '#FFFFFF' },
    blue: { fill: '#1D4ED8', dark: '#1E3A8A', light: '#BFDBFE', ring: '#93C5FD', mid: '#3B82F6', arrowColor: '#FFFFFF' },
  },
  neon: {
    red: { fill: '#EF4444', dark: '#991B1B', light: '#FCA5A5', ring: '#F87171', mid: '#F87171', arrowColor: '#EF4444' },
    green: { fill: '#22C55E', dark: '#15803D', light: '#86EFAC', ring: '#4ADE80', mid: '#4ADE80', arrowColor: '#22C55E' },
    yellow: { fill: '#EAB308', dark: '#A16207', light: '#FDE047', ring: '#FACC15', mid: '#FACC15', arrowColor: '#EAB308' },
    blue: { fill: '#38BDF8', dark: '#0369A1', light: '#BAE6FD', ring: '#7DD3FC', mid: '#38BDF8', arrowColor: '#38BDF8' },
  },
  parchment: {
    red: { fill: '#F93822', dark: '#B91C1C', light: '#FEE2E2', ring: '#FCA5A5', mid: '#FB5644', arrowColor: '#FFFFFF' },
    green: { fill: '#72D115', dark: '#4D940A', light: '#ECFCCB', ring: '#BEF264', mid: '#86E029', arrowColor: '#FFFFFF' },
    yellow: { fill: '#FFCE00', dark: '#B48800', light: '#FEF3C7', ring: '#FDE68A', mid: '#FFD93D', arrowColor: '#FFFFFF' },
    blue: { fill: '#188BFF', dark: '#0C5BB8', light: '#DBEAFE', ring: '#93C5FD', mid: '#42A2FF', arrowColor: '#FFFFFF' },
  },
};

function StarGlyph({
  x,
  y,
  fill = '#9C7A32',
  stroke = 'rgba(31,19,13,0.35)',
  strokeWidth = 0.9,
}: {
  x: number;
  y: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
}) {
  return (
    <g transform={`translate(${x + 0.5}, ${y + 0.5}) scale(0.032)`}>
      <path
        d="M0 -11 L3.2 -3.6 L11 -3.1 L5 2.1 L6.9 9.8 L0 5.7 L-6.9 9.8 L-5 2.1 L-11 -3.1 L-3.2 -3.6 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
    </g>
  );
}

function ArrowGlyph({ x, y, rotation, color }: { x: number; y: number; rotation: number; color: string }) {
  return (
    <g transform={`translate(${x + 0.5}, ${y + 0.5}) rotate(${rotation})`}>
      <path
        d="M-0.22 -0.18 L0.18 0 L-0.22 0.18 L-0.12 0 Z"
        fill={color}
        opacity="0.92"
      />
    </g>
  );
}

function CenterCrownMedallion() {
  return (
    <g>
      <circle cx="7.5" cy="7.5" r="0.54" fill="#FFFFFF" stroke="#EAB308" strokeWidth="0.08" />
      <g transform="translate(7.5, 7.5) scale(0.032)">
        <path
          d="M-8 5 L-9.5 -4 L-4 0 L0 -7 L4 0 L9.5 -4 L8 5 Z"
          fill="#EAB308"
          stroke="#92400E"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <rect x="-8" y="6.2" width="16" height="2.4" rx="1" fill="#D97706" />
      </g>
    </g>
  );
}

function PinGlyph({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]" aria-hidden="true">
      <path
        d="M12 2.5C8.13 2.5 5 5.63 5 9.5c0 4.95 7 12 7 12s7-7.05 7-12c0-3.87-3.13-7-7-7z"
        fill={color}
      />
      <circle cx="12" cy="9.5" r="2.6" fill="#FFFFFF" />
    </svg>
  );
}

export function LudoBoard({
  game,
  boardTheme = 'emerald',
  canInteract,
  onSelectPawn,
  movingOverride,
  bursts,
  interactivePreview = false,
}: LudoBoardProps) {
  const [hoveredPawnId, setHoveredPawnId] = useState<number | null>(null);
  const activePlayer = game.players[game.activePlayerIndex];
  const activeColor = activePlayer?.color;
  const moveOwnerColor = game.activePawnOwnerColor ?? activeColor;
  const palette = BOARD_PALETTES[boardTheme];

  const isArcade = boardTheme === 'arcade';
  const isCobalt = boardTheme === 'cobalt';
  const isNeon = boardTheme === 'neon';
  const isParchment = boardTheme === 'parchment';

  // Map pawnId -> legal move for effective pawn owner (supports Team Play teammate assist)
  const legalMoveMap = useMemo(() => {
    const map = new Map<number, MoveOption>();
    if (!canInteract) return map;
    for (const move of game.legalMoves) {
      map.set(move.pawnId, move);
    }
    return map;
  }, [canInteract, game.legalMoves]);

  // Determine destination cell preview when hovering a movable pawn
  const previewPoint = useMemo(() => {
    if (hoveredPawnId === null || !moveOwnerColor) return null;
    const move = legalMoveMap.get(hoveredPawnId);
    if (!move) return null;
    return getPawnBoardPoint(moveOwnerColor, move.pawnId, move.toProgress);
  }, [hoveredPawnId, moveOwnerColor, legalMoveMap]);

  // Flatten all visible pawns and compute clean stacking offsets per shared square
  const renderedPawns = useMemo(() => {
    const items: Array<{
      key: string;
      color: PlayerColor;
      pawnId: number;
      progress: number;
      playerName: string;
      isMovable: boolean;
      move: MoveOption | null;
      x: number;
      y: number;
      scale: number;
      zIndex: number;
      isMoving: boolean;
    }> = [];

    const byCell = new Map<string, Array<{ color: PlayerColor; pawnId: number; progress: number; playerName: string }>>();

    for (const player of game.players) {
      for (const pawn of player.pawns) {
        const isMoving =
          movingOverride !== null &&
          movingOverride.color === player.color &&
          movingOverride.pawnId === pawn.id;
        const progress = isMoving ? movingOverride.progress : pawn.progress;
        const cellKey =
          progress < 0
            ? `yard-${player.color}-${pawn.id}`
            : progress >= FINISH_PROGRESS
              ? `finish-${player.color}-${pawn.id}`
              : getCellKey(player.color, progress);

        if (!byCell.has(cellKey)) byCell.set(cellKey, []);
        byCell.get(cellKey)!.push({
          color: player.color,
          pawnId: pawn.id,
          progress,
          playerName: player.name,
        });
      }
    }

    for (const group of byCell.values()) {
      group.forEach((entry, idx) => {
        const base = getPawnBoardPoint(entry.color, entry.pawnId, entry.progress);
        const isInYard = entry.progress < 0;
        const isFinished = entry.progress >= FINISH_PROGRESS;
        const offset = isInYard || isFinished
          ? { dx: 0, dy: 0, scale: isFinished ? 0.62 : 1.0 }
          : getStackOffset(idx, group.length);

        const isActiveOwner = entry.color === moveOwnerColor;
        const move = isActiveOwner ? legalMoveMap.get(entry.pawnId) ?? null : null;
        const isMoving =
          movingOverride !== null &&
          movingOverride.color === entry.color &&
          movingOverride.pawnId === entry.pawnId;

        items.push({
          key: `${entry.color}-${entry.pawnId}`,
          color: entry.color,
          pawnId: entry.pawnId,
          progress: entry.progress,
          playerName: entry.playerName,
          isMovable: move !== null,
          move,
          x: base.x + offset.dx,
          y: base.y + offset.dy,
          scale: offset.scale,
          zIndex: isMoving ? 50 : move !== null ? 35 : isFinished ? 12 : 20 + idx,
          isMoving,
        });
      });
    }

    return items;
  }, [game.players, movingOverride, moveOwnerColor, legalMoveMap]);

  // Colors participating in the current match
  const activeSeats = useMemo(
    () => new Set<PlayerColor>(game.players.map((p) => p.color)),
    [game.players]
  );

  // Determine start global index -> color mapping for coloring start cells
  const startCellColor = useMemo(() => {
    const map = new Map<number, PlayerColor>();
    for (const c of ALL_COLORS) {
      map.set(START_OFFSETS[c], c);
    }
    return map;
  }, []);

  const innerSurfaceBg = isNeon
    ? '#1B2130'
    : isParchment
      ? '#FAF0CA'
      : isArcade || isCobalt
        ? '#FFFFFF'
        : '#FBF6EB';

  const getParchmentStarColor = (idx: number): string => {
    if (idx === 8) return palette.green.fill;
    if (idx === 21) return palette.yellow.fill;
    if (idx === 34) return palette.blue.fill;
    return palette.red.fill;
  };

  return (
    <div
      className="board-frame relative aspect-square w-full h-full rounded-[14px] sm:rounded-[18px] p-1.5 sm:p-2.5 select-none"
      data-testid="ludo-board"
      data-board-theme={boardTheme}
    >
      {/* Inner board surface */}
      <div
        className="relative w-full h-full rounded-[8px] sm:rounded-[11px] overflow-hidden shadow-inner"
        style={{ backgroundColor: innerSurfaceBg }}
      >
        <svg
          viewBox="0 0 15 15"
          className="w-full h-full block"
          role="img"
          aria-label="Ludo Lord 15 by 15 royal game board"
        >
          <defs>
            <pattern id="ivoryGrain" width="1" height="1" patternUnits="userSpaceOnUse">
              <rect width="1" height="1" fill="#FBF6EB" />
              <path d="M0 0.5H1 M0.5 0V1" stroke="rgba(156,122,50,0.06)" strokeWidth="0.02" />
            </pattern>
            <radialGradient id="centerGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFDF5" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#000" stopOpacity="0.08" />
            </radialGradient>
            <radialGradient id="neonRedGlow" cx="0%" cy="0%" r="85%">
              <stop offset="0%" stopColor="#EF4444" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#1B2130" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="neonGreenGlow" cx="100%" cy="0%" r="85%">
              <stop offset="0%" stopColor="#22C55E" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#1B2130" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="neonYellowGlow" cx="100%" cy="100%" r="85%">
              <stop offset="0%" stopColor="#EAB308" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#1B2130" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="neonBlueGlow" cx="0%" cy="100%" r="85%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#1B2130" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Board Backing */}
          {isNeon ? (
            <g>
              <rect x="0" y="0" width="15" height="15" fill="#1B2130" />
              <rect x="0" y="0" width="8.5" height="8.5" fill="url(#neonRedGlow)" />
              <rect x="6.5" y="0" width="8.5" height="8.5" fill="url(#neonGreenGlow)" />
              <rect x="6.5" y="6.5" width="8.5" height="8.5" fill="url(#neonYellowGlow)" />
              <rect x="0" y="6.5" width="8.5" height="8.5" fill="url(#neonBlueGlow)" />
            </g>
          ) : isParchment ? (
            <rect x="0" y="0" width="15" height="15" fill="#FAF0CA" />
          ) : isArcade || isCobalt ? (
            <rect x="0" y="0" width="15" height="15" fill="#FFFFFF" />
          ) : (
            <rect x="0" y="0" width="15" height="15" fill="url(#ivoryGrain)" />
          )}

          {/* Outer 52-square shared track */}
          {OUTER_TRACK.map((cell, idx) => {
            const ownerColor = startCellColor.get(idx);
            const isSafe = SAFE_TRACK_INDICES.has(idx);
            const cellPalette = ownerColor ? palette[ownerColor] : null;

            if (isNeon) {
              return (
                <g key={`track-${idx}`}>
                  <circle
                    cx={cell.col + 0.5}
                    cy={cell.row + 0.5}
                    r="0.41"
                    fill={cellPalette ? cellPalette.fill : 'rgba(255,255,255,0.03)'}
                    fillOpacity={cellPalette ? 0.2 : 1}
                    stroke={cellPalette ? cellPalette.fill : 'rgba(255,255,255,0.22)'}
                    strokeWidth={cellPalette ? '0.05' : '0.035'}
                  />
                  {ownerColor && cellPalette && (
                    <ArrowGlyph
                      x={cell.col}
                      y={cell.row}
                      rotation={START_ARROW_ROTATION[ownerColor]}
                      color={cellPalette.arrowColor}
                    />
                  )}
                  {!ownerColor && isSafe && (
                    <StarGlyph
                      x={cell.col}
                      y={cell.row}
                      fill="none"
                      stroke="rgba(255,255,255,0.62)"
                      strokeWidth={1.35}
                    />
                  )}
                </g>
              );
            }

            const defaultFill =
              isArcade || isCobalt || isParchment
                ? '#FFFFFF'
                : idx % 2 === 0
                  ? '#FBF6EB'
                  : '#F3E9D4';
            const borderColor = isParchment
              ? '#E4D3A3'
              : isArcade || isCobalt
                ? '#CBD5E1'
                : '#C9B387';

            return (
              <g key={`track-${idx}`}>
                <rect
                  x={cell.col}
                  y={cell.row}
                  width="1"
                  height="1"
                  fill={cellPalette ? cellPalette.fill : defaultFill}
                  fillOpacity={cellPalette ? (isArcade || isCobalt || isParchment ? 1 : 0.88) : 1}
                  stroke={borderColor}
                  strokeWidth="0.045"
                />
                {ownerColor && cellPalette && (
                  <ArrowGlyph
                    x={cell.col}
                    y={cell.row}
                    rotation={START_ARROW_ROTATION[ownerColor]}
                    color={cellPalette.arrowColor}
                  />
                )}
                {!ownerColor && isSafe && (
                  <StarGlyph
                    x={cell.col}
                    y={cell.row}
                    fill={
                      isArcade
                        ? 'none'
                        : isCobalt
                          ? '#EAB308'
                          : isParchment
                            ? getParchmentStarColor(idx)
                            : '#B88E38'
                    }
                    stroke={
                      isArcade
                        ? '#334155'
                        : isCobalt
                          ? '#854D0E'
                          : isParchment
                            ? 'rgba(0,0,0,0.12)'
                            : 'rgba(31,19,13,0.35)'
                    }
                    strokeWidth={isArcade ? 1.4 : 0.9}
                  />
                )}
              </g>
            );
          })}

          {/* 4 Colored Home Columns */}
          {ALL_COLORS.map((color) => {
            const c = palette[color];
            return HOME_COLUMNS[color].map((cell, idx) => {
              if (isNeon) {
                const stepOpacity = 0.42 + idx * 0.13;
                return (
                  <g key={`home-${color}-${idx}`}>
                    <circle
                      cx={cell.col + 0.5}
                      cy={cell.row + 0.5}
                      r="0.41"
                      fill={c.fill}
                      fillOpacity={stepOpacity}
                      stroke={c.fill}
                      strokeOpacity="0.65"
                      strokeWidth="0.03"
                    />
                  </g>
                );
              }

              return (
                <g key={`home-${color}-${idx}`}>
                  <rect
                    x={cell.col}
                    y={cell.row}
                    width="1"
                    height="1"
                    fill={c.fill}
                    fillOpacity={isArcade || isCobalt || isParchment ? 0.95 : 0.9}
                    stroke={isParchment ? '#FAF0CA' : isArcade || isCobalt ? 'rgba(255,255,255,0.75)' : 'rgba(251,246,235,0.45)'}
                    strokeWidth="0.045"
                  />
                  {!isArcade && !isCobalt && !isParchment && (
                    <circle
                      cx={cell.col + 0.5}
                      cy={cell.row + 0.5}
                      r="0.1"
                      fill={color === 'yellow' ? '#1F130D' : '#FFFFFF'}
                      opacity="0.32"
                    />
                  )}
                </g>
              );
            });
          })}

          {/* 4 Corner Yards */}
          {ALL_COLORS.map((color) => {
            const origin = YARD_ORIGINS[color];
            const c = palette[color];
            const isSeatActive = activeSeats.has(color);
            const isCurrentTurn = !interactivePreview && activeColor === color;

            if (isNeon) {
              return (
                <g key={`yard-${color}`} opacity={isSeatActive ? 1 : 0.36}>
                  {/* Outer halo circle around yard sockets */}
                  <circle
                    cx={origin.col + 3}
                    cy={origin.row + 3}
                    r="2.24"
                    fill="none"
                    stroke={c.fill}
                    strokeOpacity={isCurrentTurn ? 0.9 : 0.38}
                    strokeWidth={isCurrentTurn ? '0.075' : '0.045'}
                  />
                  {/* 4 circular sockets */}
                  {YARD_SLOTS[color].map((slot, sIdx) => (
                    <circle
                      key={`slot-${color}-${sIdx}`}
                      cx={slot.col + 0.5}
                      cy={slot.row + 0.5}
                      r="0.48"
                      fill={c.fill}
                      fillOpacity="0.22"
                      stroke={c.fill}
                      strokeWidth="0.065"
                    />
                  ))}
                </g>
              );
            }

            if (isParchment) {
              return (
                <g key={`yard-${color}`} opacity={isSeatActive ? 1 : 0.42}>
                  {/* Cream corner square */}
                  <rect
                    x={origin.col}
                    y={origin.row}
                    width="6"
                    height="6"
                    fill="#FAF0CA"
                    stroke="#E4D3A3"
                    strokeWidth="0.045"
                  />
                  {/* Large circular colored yard disc */}
                  <circle
                    cx={origin.col + 3}
                    cy={origin.row + 3}
                    r="2.38"
                    fill={c.fill}
                    stroke={isCurrentTurn ? '#2C1A10' : '#FFFFFF'}
                    strokeWidth={isCurrentTurn ? '0.1' : '0.08'}
                  />
                  {/* 4 crisp white sockets */}
                  {YARD_SLOTS[color].map((slot, sIdx) => (
                    <circle
                      key={`slot-${color}-${sIdx}`}
                      cx={slot.col + 0.5}
                      cy={slot.row + 0.5}
                      r="0.54"
                      fill="#FFFFFF"
                      stroke="rgba(0,0,0,0.06)"
                      strokeWidth="0.03"
                    />
                  ))}
                </g>
              );
            }

            if (isArcade) {
              return (
                <g key={`yard-${color}`} opacity={isSeatActive ? 1 : 0.42}>
                  <rect
                    x={origin.col}
                    y={origin.row}
                    width="6"
                    height="6"
                    fill={c.fill}
                    stroke={isCurrentTurn ? '#FACC15' : '#0F172A'}
                    strokeWidth={isCurrentTurn ? '0.14' : '0.05'}
                  />
                  {/* Pure white rounded courtyard */}
                  <rect
                    x={origin.col + 0.88}
                    y={origin.row + 0.88}
                    width="4.24"
                    height="4.24"
                    rx="0.55"
                    fill="#FFFFFF"
                  />
                  {/* 4 bold solid colored pedestals with dark outline */}
                  {YARD_SLOTS[color].map((slot, sIdx) => (
                    <circle
                      key={`slot-${color}-${sIdx}`}
                      cx={slot.col + 0.5}
                      cy={slot.row + 0.5}
                      r="0.52"
                      fill={c.fill}
                      stroke="#0F172A"
                      strokeWidth="0.06"
                    />
                  ))}
                </g>
              );
            }

            if (isCobalt) {
              return (
                <g key={`yard-${color}`} opacity={isSeatActive ? 1 : 0.42}>
                  <rect
                    x={origin.col}
                    y={origin.row}
                    width="6"
                    height="6"
                    fill={c.fill}
                    stroke={isCurrentTurn ? '#FDE047' : 'rgba(255,255,255,0.4)'}
                    strokeWidth={isCurrentTurn ? '0.14' : '0.05'}
                  />
                  {/* White rounded courtyard */}
                  <rect
                    x={origin.col + 0.9}
                    y={origin.row + 0.9}
                    width="4.2"
                    height="4.2"
                    rx="0.5"
                    fill="#FFFFFF"
                    stroke={isCurrentTurn ? '#EAB308' : 'rgba(255,255,255,0.5)'}
                    strokeWidth="0.06"
                  />
                  {/* Soft tinted circular pedestals */}
                  {YARD_SLOTS[color].map((slot, sIdx) => (
                    <g key={`slot-${color}-${sIdx}`}>
                      <circle
                        cx={slot.col + 0.5}
                        cy={slot.row + 0.5}
                        r="0.54"
                        fill={c.light}
                        stroke={c.fill}
                        strokeOpacity="0.65"
                        strokeWidth="0.06"
                      />
                    </g>
                  ))}
                </g>
              );
            }

            // Default Classic Heirloom Yards (emerald, mahogany, obsidian)
            return (
              <g key={`yard-${color}`} opacity={isSeatActive ? 1 : 0.42}>
                <rect
                  x={origin.col}
                  y={origin.row}
                  width="6"
                  height="6"
                  fill={c.fill}
                  stroke={isCurrentTurn ? '#F7E3A1' : c.dark}
                  strokeWidth={isCurrentTurn ? '0.14' : '0.07'}
                />
                <rect
                  x={origin.col + 0.25}
                  y={origin.row + 0.25}
                  width="5.5"
                  height="5.5"
                  rx="0.28"
                  fill="none"
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth="0.045"
                />
                <rect
                  x={origin.col + 0.92}
                  y={origin.row + 0.92}
                  width="4.16"
                  height="4.16"
                  rx="0.45"
                  fill="#FBF6EB"
                  stroke={c.dark}
                  strokeWidth="0.06"
                />
                {YARD_SLOTS[color].map((slot, sIdx) => (
                  <g key={`slot-${color}-${sIdx}`}>
                    <circle
                      cx={slot.col + 0.5}
                      cy={slot.row + 0.5}
                      r="0.54"
                      fill={c.light}
                      stroke={c.fill}
                      strokeWidth="0.065"
                    />
                    <circle
                      cx={slot.col + 0.5}
                      cy={slot.row + 0.5}
                      r="0.33"
                      fill="none"
                      stroke={c.fill}
                      strokeWidth="0.03"
                      opacity="0.45"
                    />
                  </g>
                ))}
                <circle
                  cx={origin.col + 3}
                  cy={origin.row + 3}
                  r="0.26"
                  fill={c.fill}
                  opacity="0.2"
                />
                {isCurrentTurn && (
                  <rect
                    x={origin.col + 0.09}
                    y={origin.row + 0.09}
                    width="5.82"
                    height="5.82"
                    fill="none"
                    stroke="#FCE7A2"
                    strokeWidth="0.08"
                    opacity="0.9"
                  />
                )}
              </g>
            );
          })}

          {/* Center 3x3 Home Sanctuary */}
          {isNeon ? (
            <g>
              <path
                d="M7.5 6.96 L7.67 7.33 L8.04 7.5 L7.67 7.67 L7.5 8.04 L7.33 7.67 L6.96 7.5 L7.33 7.33 Z"
                fill="#64748B"
                opacity="0.72"
              />
            </g>
          ) : (
            <g>
              <rect x="6" y="6" width="3" height="3" fill="#2B1A12" />
              <polygon points="6,6 6,9 7.5,7.5" fill={palette.red.fill} />
              <polygon points="6,6 9,6 7.5,7.5" fill={palette.green.fill} />
              <polygon points="9,6 9,9 7.5,7.5" fill={palette.yellow.fill} />
              <polygon points="6,9 9,9 7.5,7.5" fill={palette.blue.fill} />
              <polygon
                points="6,6 6,9 7.5,7.5"
                fill="none"
                stroke={isArcade || isCobalt || isParchment ? '#FFFFFF' : '#FBF6EB'}
                strokeWidth="0.055"
              />
              <polygon
                points="6,6 9,6 7.5,7.5"
                fill="none"
                stroke={isArcade || isCobalt || isParchment ? '#FFFFFF' : '#FBF6EB'}
                strokeWidth="0.055"
              />
              <polygon
                points="9,6 9,9 7.5,7.5"
                fill="none"
                stroke={isArcade || isCobalt || isParchment ? '#FFFFFF' : '#FBF6EB'}
                strokeWidth="0.055"
              />
              <polygon
                points="6,9 9,9 7.5,7.5"
                fill="none"
                stroke={isArcade || isCobalt || isParchment ? '#FFFFFF' : '#FBF6EB'}
                strokeWidth="0.055"
              />

              {isCobalt && <CenterCrownMedallion />}

              {!isArcade && !isCobalt && !isParchment && (
                <>
                  <rect x="6" y="6" width="3" height="3" fill="url(#centerGlow)" />
                  <circle cx="7.5" cy="7.5" r="0.34" fill="#D4AD5B" stroke="#2B1A12" strokeWidth="0.05" />
                  <circle cx="7.5" cy="7.5" r="0.16" fill="#FCE7A2" />
                </>
              )}
            </g>
          )}

          {/* Outer hairline border */}
          <rect
            x="0.025"
            y="0.025"
            width="14.95"
            height="14.95"
            fill="none"
            stroke={
              isNeon
                ? 'rgba(255,255,255,0.12)'
                : isArcade
                  ? '#0F172A'
                  : isCobalt
                    ? '#EAB308'
                    : isParchment
                      ? '#B8913A'
                      : '#9C7A32'
            }
            strokeWidth="0.06"
          />

          {/* Destination preview ring on hover */}
          {previewPoint && moveOwnerColor && (
            <g transform={`translate(${previewPoint.x}, ${previewPoint.y})`}>
              <circle
                r="0.44"
                fill={palette[moveOwnerColor].ring}
                fillOpacity="0.32"
                stroke={palette[moveOwnerColor].dark}
                strokeWidth="0.06"
                strokeDasharray="0.12 0.08"
              />
            </g>
          )}
        </svg>

        {/* Accessible Interactive Pawn Overlay (positioned by percentages over the 15x15 grid) */}
        <div className="pointer-events-none absolute inset-0">
          {renderedPawns.map((pawn) => {
            const c = palette[pawn.color];
            const theme = COLOR_THEMES[pawn.color];
            const leftPct = (pawn.x / 15) * 100;
            const topPct = (pawn.y / 15) * 100;
            const isFinished = pawn.progress >= FINISH_PROGRESS;
            const locationDesc =
              pawn.progress < 0
                ? 'in yard'
                : isFinished
                  ? 'home'
                  : `square ${pawn.progress + 1}`;
            const actionDesc = pawn.move
              ? pawn.move.isExitYard
                ? ' — click to enter play'
                : pawn.move.captures.length > 0
                  ? ' — click to capture'
                  : pawn.move.isFinish
                    ? ' — click to reach home'
                    : ` — click to move to square ${pawn.move.toProgress + 1}`
              : '';

            return (
              <button
                key={pawn.key}
                type="button"
                disabled={!pawn.isMovable}
                onClick={() => pawn.isMovable && onSelectPawn(pawn.pawnId)}
                onMouseEnter={() => pawn.isMovable && setHoveredPawnId(pawn.pawnId)}
                onMouseLeave={() => setHoveredPawnId(null)}
                onFocus={() => pawn.isMovable && setHoveredPawnId(pawn.pawnId)}
                onBlur={() => setHoveredPawnId(null)}
                aria-label={`${pawn.playerName} ${theme.label} token ${pawn.pawnId + 1}, ${locationDesc}${actionDesc}`}
                data-testid={`pawn-${pawn.color}-${pawn.pawnId}`}
                data-movable={pawn.isMovable ? 'true' : 'false'}
                className={`absolute flex items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-[#FCE7A2] ${
                  pawn.isMovable ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
                }`}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  width: '7.4%',
                  height: '7.4%',
                  zIndex: pawn.zIndex,
                  transform: `translate(-50%, -50%) scale(${pawn.scale})`,
                  transition: pawn.isMoving
                    ? 'left 115ms cubic-bezier(0.22, 1, 0.36, 1), top 115ms cubic-bezier(0.22, 1, 0.36, 1), transform 115ms ease'
                    : 'left 180ms cubic-bezier(0.16, 1, 0.3, 1), top 180ms cubic-bezier(0.16, 1, 0.3, 1), transform 150ms ease',
                }}
              >
                {/* Pulsing selectable halo for legal moves */}
                {pawn.isMovable && (
                  <span
                    aria-hidden="true"
                    className="absolute -inset-[18%] rounded-full animate-pawn-pulse"
                    style={{
                      border: `2.5px solid ${pawn.move?.captures.length ? '#FFFFFF' : isParchment ? '#2C1A10' : '#FCE7A2'}`,
                      boxShadow: `0 0 10px ${c.ring}`,
                    }}
                  />
                )}

                {/* Theme-matched token appearance */}
                {isArcade ? (
                  <span
                    className={`relative flex items-center justify-center w-[84%] h-[84%] rounded-full ${
                      pawn.isMoving ? 'animate-pawn-bounce' : ''
                    }`}
                    style={{
                      backgroundColor: c.fill,
                      border: pawn.isMovable ? '2px solid #FFFFFF' : '1.75px solid #0F172A',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.32)',
                    }}
                  >
                    <span
                      className="w-[54%] h-[54%] rounded-full border border-white/85"
                      style={{ backgroundColor: c.mid }}
                    />
                  </span>
                ) : isNeon ? (
                  <span
                    className={`relative flex items-center justify-center w-[82%] h-[82%] rounded-full ${
                      pawn.isMoving ? 'animate-pawn-bounce' : ''
                    }`}
                    style={{
                      background: `radial-gradient(circle at 35% 30%, #FFFFFF 0%, ${c.light} 28%, ${c.fill} 75%, ${c.dark} 100%)`,
                      border: `2px solid ${pawn.isMovable ? '#FFFFFF' : c.light}`,
                      boxShadow: `0 0 10px ${c.fill}, 0 2px 6px rgba(0,0,0,0.6)`,
                    }}
                  />
                ) : isParchment ? (
                  <span
                    className={`relative flex items-center justify-center w-[86%] h-[86%] rounded-full ${
                      pawn.isMoving ? 'animate-pawn-bounce' : ''
                    }`}
                    style={{
                      backgroundColor: '#FFFFFF',
                      border: pawn.isMovable ? `2px solid #2C1A10` : `1.5px solid ${c.dark}`,
                      boxShadow: '0 2px 5px rgba(44,26,16,0.28)',
                    }}
                  >
                    <PinGlyph color={c.fill} />
                  </span>
                ) : isCobalt ? (
                  <span
                    className={`relative flex items-center justify-center w-[84%] h-[84%] rounded-full ${
                      pawn.isMoving ? 'animate-pawn-bounce' : ''
                    }`}
                    style={{
                      background: `radial-gradient(circle at 34% 28%, ${c.ring} 0%, ${c.mid} 32%, ${c.fill} 68%, ${c.dark} 100%)`,
                      border: pawn.isMovable ? '2px solid #FDE047' : '1.75px solid #FFFFFF',
                      boxShadow: '0 3px 7px rgba(0,0,0,0.42), inset 0 1px 2px rgba(255,255,255,0.4)',
                    }}
                  >
                    <span
                      className="w-[52%] h-[52%] rounded-full border border-white/75 flex items-center justify-center"
                      style={{ backgroundColor: c.fill }}
                    >
                      <span className="w-[45%] h-[45%] rounded-full bg-white/30" />
                    </span>
                  </span>
                ) : (
                  <span
                    className={`relative flex items-center justify-center w-[84%] h-[84%] rounded-full ${
                      pawn.isMoving ? 'animate-pawn-bounce' : ''
                    }`}
                    style={{
                      background: `radial-gradient(circle at 32% 28%, ${theme.ring} 0%, ${theme.mid} 24%, ${theme.primary} 58%, ${theme.dark} 100%)`,
                      border: pawn.isMovable
                        ? '2px solid #FFFDF7'
                        : '1.75px solid rgba(251,246,235,0.92)',
                      boxShadow: pawn.isMovable
                        ? '0 4px 10px rgba(0,0,0,0.48), inset 0 2px 2px rgba(255,255,255,0.45)'
                        : '0 2.5px 5px rgba(0,0,0,0.42), inset 0 1.5px 2px rgba(255,255,255,0.38)',
                      color: theme.textOnPrimary,
                    }}
                  >
                    <HouseCrest color={pawn.color} className="w-[54%] h-[54%] drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)]" />
                  </span>
                )}
              </button>
            );
          })}

          {/* Capture & home finish burst particles */}
          {bursts.map((burst) => {
            const particles = [0, 1, 2, 3, 4, 5, 6, 7];
            return (
              <div
                key={burst.id}
                aria-hidden="true"
                className="pointer-events-none absolute"
                style={{
                  left: `${(burst.x / 15) * 100}%`,
                  top: `${(burst.y / 15) * 100}%`,
                  zIndex: 60,
                }}
              >
                {particles.map((i) => {
                  const angle = (i / particles.length) * Math.PI * 2;
                  const dist = 24 + (i % 2) * 14;
                  const bx = `${Math.cos(angle) * dist}px`;
                  const by = `${Math.sin(angle) * dist}px`;
                  return (
                    <span
                      key={i}
                      className="absolute w-2 h-2 -ml-1 -mt-1 rounded-full animate-burst"
                      style={
                        {
                          backgroundColor: i % 2 === 0 ? '#FCE7A2' : burst.color,
                          '--bx': bx,
                          '--by': by,
                        } as React.CSSProperties
                      }
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
