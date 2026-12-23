import React from 'react';
import { PlayerColor } from '../game/types';

/**
 * Distinct house crest icons so player ownership is never conveyed by hue alone.
 */
export function HouseCrest({
  color,
  className = 'w-4 h-4',
}: {
  color: PlayerColor;
  className?: string;
}) {
  switch (color) {
    case 'red':
      // Royal Crown
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M3 18h18v2H3v-2zm0-11 4.5 4L12 5l4.5 6L21 7l-2 9H5L3 7z" />
        </svg>
      );
    case 'green':
      // Four-point Emerald Star
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2 14.9 9.1 22 12l-7.1 2.9L12 22l-2.9-7.1L2 12l7.1-2.9L12 2z" />
        </svg>
      );
    case 'yellow':
      // Heraldic Shield
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2 4 5.5v6.2c0 5 3.4 9.5 8 10.8 4.6-1.3 8-5.8 8-10.8V5.5L12 2zm0 4.2 3.2 4.3L12 16.5l-3.2-6L12 6.2z" />
        </svg>
      );
    case 'blue':
      // Compass Diamond
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2 20 12l-8 10L4 12 12 2zm0 4.6L7.7 12 12 17.4 16.3 12 12 6.6z" />
        </svg>
      );
  }
}

/**
 * Bespoke Ludo Lord royal crown lockup SVG emblem.
 */
export function RoyalCrownEmblem({ className = 'w-14 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 88 56" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ll-gold" x1="0" y1="0" x2="0" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FCE7A2" />
          <stop offset="50%" stopColor="#D4AD5B" />
          <stop offset="100%" stopColor="#947126" />
        </linearGradient>
      </defs>
      <path
        d="M12 43L6 16L25 29L44 7L63 29L82 16L76 43H12Z"
        fill="url(#ll-gold)"
        stroke="#2B1A12"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <rect
        x="12"
        y="43"
        width="64"
        height="8"
        rx="2"
        fill="url(#ll-gold)"
        stroke="#2B1A12"
        strokeWidth="2.5"
      />
      <circle cx="44" cy="7" r="4" fill="#FCE7A2" stroke="#2B1A12" strokeWidth="2" />
      <circle cx="6" cy="15" r="3.5" fill="#FCE7A2" stroke="#2B1A12" strokeWidth="2" />
      <circle cx="82" cy="15" r="3.5" fill="#FCE7A2" stroke="#2B1A12" strokeWidth="2" />
      {/* Jewels inset in the crown band */}
      <circle cx="28" cy="47" r="2.2" fill="#C82E3A" />
      <circle cx="44" cy="47" r="2.4" fill="#1D7D52" />
      <circle cx="60" cy="47" r="2.2" fill="#1C5CA6" />
    </svg>
  );
}

/**
 * Die dot pip badge inside small UI rows.
 */
export function SmallDieIcon({ value, className = 'w-4 h-4' }: { value: number; className?: string }) {
  const pips: Record<number, Array<[number, number]>> = {
    1: [[12, 12]],
    2: [
      [7, 7],
      [17, 17],
    ],
    3: [
      [7, 7],
      [12, 12],
      [17, 17],
    ],
    4: [
      [7, 7],
      [17, 7],
      [7, 17],
      [17, 17],
    ],
    5: [
      [7, 7],
      [17, 7],
      [12, 12],
      [7, 17],
      [17, 17],
    ],
    6: [
      [7, 6.5],
      [17, 6.5],
      [7, 12],
      [17, 12],
      [7, 17.5],
      [17, 17.5],
    ],
  };

  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="4" fill="#FBF6EB" stroke="#9C7A32" strokeWidth="1.5" />
      {(pips[value] ?? pips[1]).map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r="2" fill={value === 6 ? '#C82E3A' : '#1F130D'} />
      ))}
    </svg>
  );
}
