import React from 'react';
import { COLOR_THEMES, PlayerColor } from '../game/types';

interface DiceProps {
  value: number | null;
  rolling: boolean;
  canRoll: boolean;
  activeColor: PlayerColor;
  onRoll: () => void;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  testId?: string;
}

const PIP_COORDS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [27, 27],
    [73, 73],
  ],
  3: [
    [27, 27],
    [50, 50],
    [73, 73],
  ],
  4: [
    [27, 27],
    [73, 27],
    [27, 73],
    [73, 73],
  ],
  5: [
    [27, 27],
    [73, 27],
    [50, 50],
    [27, 73],
    [73, 73],
  ],
  6: [
    [27, 24],
    [73, 24],
    [27, 50],
    [73, 50],
    [27, 76],
    [73, 76],
  ],
};

export function Dice({
  value,
  rolling,
  canRoll,
  activeColor,
  onRoll,
  size = 'lg',
  label,
  testId = 'dice-button',
}: DiceProps) {
  const displayVal = value ?? 6;
  const pips = PIP_COORDS[displayVal] ?? PIP_COORDS[6];
  const theme = COLOR_THEMES[activeColor];

  const dimClass =
    size === 'sm' ? 'w-11 h-11 rounded-lg' : size === 'md' ? 'w-14 h-14 rounded-xl' : 'w-16 h-16 rounded-xl';

  const pipColor = displayVal === 6 || displayVal === 1 ? theme.primary : '#1F130D';

  return (
    <button
      type="button"
      onClick={onRoll}
      disabled={!canRoll || rolling}
      aria-label={
        rolling
          ? 'Rolling die'
          : canRoll
            ? label || `Roll die for ${theme.label}`
            : `Die showing ${displayVal}`
      }
      data-testid={testId}
      data-dice-value={value ?? ''}
      className={`group relative flex items-center justify-center shrink-0 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#F0D797] ${dimClass} ${
        canRoll && !rolling
          ? 'hover:scale-105 active:scale-95 cursor-pointer'
          : 'cursor-default opacity-90'
      }`}
      style={{
        background: 'linear-gradient(145deg, #FFFDF7 0%, #F5EBDA 55%, #E0D0B1 100%)',
        boxShadow: canRoll && !rolling
          ? `0 0 0 2.5px ${theme.ring}, 0 8px 20px rgba(0,0,0,0.42), inset 0 2px 1px rgba(255,255,255,0.9), inset 0 -3px 5px rgba(120,90,45,0.28)`
          : '0 4px 12px rgba(0,0,0,0.35), inset 0 2px 1px rgba(255,255,255,0.75), inset 0 -3px 4px rgba(120,90,45,0.22)',
        border: '1px solid rgba(156,122,50,0.55)',
      }}
    >
      {/* Subtle outer pulse ring when ready to roll */}
      {canRoll && !rolling && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1 rounded-2xl animate-pawn-pulse"
          style={{ border: `2px solid ${theme.ring}` }}
        />
      )}

      <svg
        viewBox="0 0 100 100"
        className={`w-full h-full ${rolling ? 'animate-dice-tumble' : ''}`}
        aria-hidden="true"
      >
        {pips.map(([cx, cy], i) => (
          <g key={i}>
            <circle cx={cx} cy={cy + 1.5} r={displayVal === 1 ? 13 : 9.5} fill="rgba(255,255,255,0.55)" />
            <circle cx={cx} cy={cy} r={displayVal === 1 ? 12.5 : 9.2} fill={pipColor} />
            <circle cx={cx - 2.2} cy={cy - 2.2} r={displayVal === 1 ? 2.5 : 1.7} fill="rgba(255,255,255,0.22)" />
          </g>
        ))}
      </svg>
    </button>
  );
}
