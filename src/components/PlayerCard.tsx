import React from 'react';
import { countFinishedPawns } from '../game/ludoEngine';
import { COLOR_THEMES, FINISH_PROGRESS, PlayerState, TEAM_LABELS } from '../game/types';
import { HouseCrest } from './IconGlyphs';

interface PlayerCardProps {
  player: PlayerState;
  isActive: boolean;
  compact?: boolean;
  statusText?: string;
}

export function PlayerCard({ player, isActive, compact = false, statusText }: PlayerCardProps) {
  const theme = COLOR_THEMES[player.color];
  const finished = countFinishedPawns(player);
  const teamInfo = player.teamId ? TEAM_LABELS[player.teamId] : null;

  if (compact) {
    return (
      <div
        data-testid={`player-card-${player.color}`}
        data-active={isActive ? 'true' : 'false'}
        className={`rounded-xl px-2.5 py-2 min-w-0 overflow-hidden transition-all duration-200 ${
          isActive ? 'royal-panel-active' : 'royal-panel opacity-90'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="w-5 h-5 rounded-md flex items-center justify-center shrink-0"
            style={{
              background: `linear-gradient(145deg, ${theme.mid} 0%, ${theme.primary} 55%, ${theme.dark} 100%)`,
              color: theme.textOnPrimary,
            }}
          >
            <HouseCrest color={player.color} className="w-3 h-3" />
          </span>
          <span className="font-semibold text-[11px] text-[#FBF6EB] truncate leading-tight">
            {player.name.replace(' Bot', '')}
          </span>
          {player.finishRank !== null && (
            <span className="text-[10px] font-bold text-[#F0D797] tabular-nums shrink-0 ml-auto">
              #{player.finishRank}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between gap-1 mt-1.5">
          <div
            className="flex items-center gap-1"
            aria-label={`${finished} of 4 tokens home`}
          >
            {player.pawns.map((pawn) => {
              const isHome = pawn.progress === FINISH_PROGRESS;
              const onBoard = pawn.progress >= 0 && pawn.progress < FINISH_PROGRESS;
              return (
                <span
                  key={pawn.id}
                  className="w-2 h-2 rounded-full"
                  style={{
                    backgroundColor: isHome ? theme.primary : onBoard ? theme.ring : 'transparent',
                    border: `1.5px solid ${isHome ? theme.ring : onBoard ? theme.primary : 'rgba(240,215,151,0.35)'}`,
                  }}
                />
              );
            })}
          </div>
          <span className="text-[10px] text-[#C8B99B] tabular-nums leading-none">
            {teamInfo ? `${teamInfo.short === 'Team I' ? 'I' : 'II'} · ` : ''}
            {finished}/4
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid={`player-card-${player.color}`}
      data-active={isActive ? 'true' : 'false'}
      className={`rounded-xl px-3.5 py-3 transition-all duration-200 ${
        isActive ? 'royal-panel-active' : 'royal-panel opacity-85'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-8 h-8 flex items-center justify-center rounded-lg shrink-0"
            style={{
              background: `linear-gradient(145deg, ${theme.mid} 0%, ${theme.primary} 55%, ${theme.dark} 100%)`,
              color: theme.textOnPrimary,
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35), 0 2px 6px rgba(0,0,0,0.35)',
            }}
          >
            <HouseCrest color={player.color} className="w-4 h-4" />
          </span>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm text-[#FBF6EB] truncate leading-tight">
                {player.name}
              </span>
              {player.finishRank !== null && (
                <span className="text-[11px] font-bold text-[#F0D797] tabular-nums shrink-0">
                  #{player.finishRank}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[#C8B99B] leading-tight mt-0.5 whitespace-nowrap">
              {teamInfo ? (
                <span className="text-[#E9CFA0] font-medium">{teamInfo.short}</span>
              ) : (
                <span>{player.kind === 'human' ? 'Player' : 'Computer'}</span>
              )}
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{finished}/4 home</span>
              {player.captures > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{player.captures} cap</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* 4 discrete pawn sockets: Hollow = yard, Ring = on board, Filled = home */}
        <div
          className="flex items-center gap-1 shrink-0"
          aria-label={`${finished} of 4 tokens home`}
        >
          {player.pawns.map((pawn) => {
            const isHome = pawn.progress === FINISH_PROGRESS;
            const onBoard = pawn.progress >= 0 && pawn.progress < FINISH_PROGRESS;
            return (
              <span
                key={pawn.id}
                className="w-2.5 h-2.5 rounded-full transition-colors duration-200"
                style={{
                  backgroundColor: isHome ? theme.primary : onBoard ? theme.ring : 'transparent',
                  border: `1.5px solid ${isHome ? theme.ring : onBoard ? theme.primary : 'rgba(240,215,151,0.35)'}`,
                  opacity: isHome ? 1 : onBoard ? 0.95 : 0.6,
                }}
              />
            );
          })}
        </div>
      </div>

      {statusText && (
        <div className="mt-2 pt-2 border-t border-[#D4AD5B]/15 text-[11px] text-[#F0D797] font-medium truncate">
          {statusText}
        </div>
      )}
    </div>
  );
}
