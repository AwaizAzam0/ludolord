import React from 'react';
import { BookOpen, Mic, MicOff, Smartphone, Volume2, VolumeX } from 'lucide-react';
import {
  BOARD_THEMES,
  BoardTheme,
  COLOR_THEMES,
  GameState,
  TEAM_LABELS,
  UserPreferences,
} from '../game/types';
import { VoiceStatus } from '../game/useVoiceDice';
import { HouseCrest, RoyalCrownEmblem } from './IconGlyphs';

interface PauseModalProps {
  prefs: UserPreferences;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
  onToggleMute: () => void;
  onChangeVolume: (volume: number) => void;
  onPreviewVolume: () => void;
  onToggleHaptics: () => void;
  onToggleVoice: () => void;
  voiceStatus: VoiceStatus;
  voiceSupported: boolean;
  onToggleAutoMove: () => void;
  onChangeBoardTheme: (theme: BoardTheme) => void;
  onOpenRules: () => void;
}

export function PauseModal({
  prefs,
  onResume,
  onRestart,
  onMainMenu,
  onToggleMute,
  onChangeVolume,
  onPreviewVolume,
  onToggleHaptics,
  onToggleVoice,
  voiceStatus,
  voiceSupported,
  onToggleAutoMove,
  onChangeBoardTheme,
  onOpenRules,
}: PauseModalProps) {
  const effectiveVolume = prefs.muted ? 0 : prefs.soundVolume;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="royal-panel animate-modal-in w-full max-w-sm max-h-[92dvh] overflow-y-auto rounded-2xl p-5 sm:p-6 text-center">
        <h2
          id="pause-title"
          className="font-display font-bold text-2xl tracking-wide text-[#FBF6EB]"
        >
          Settings &amp; Pause
        </h2>
        <p className="text-xs text-[#C8B99B] mt-1">
          Customize your table theme, audio cues, and play options
        </p>

        {/* Board Theme Customizer */}
        <div className="mt-4 text-left">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#D4AD5B] tracking-wide">
              Board Theme
            </span>
            <span className="text-[11px] font-medium text-[#C8B99B]">
              {BOARD_THEMES.find((t) => t.id === prefs.boardTheme)?.name}
            </span>
          </div>
          <div
            className="grid grid-cols-4 gap-1.5 mt-2"
            role="group"
            aria-label="Board theme"
          >
            {BOARD_THEMES.map((theme) => {
              const selected = prefs.boardTheme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onChangeBoardTheme(theme.id)}
                  aria-pressed={selected}
                  data-testid={`theme-option-${theme.id}`}
                  className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl border transition-all min-h-[60px] justify-center ${
                    selected
                      ? 'border-[#FCE7A2] bg-white/12 shadow-sm'
                      : 'border-white/15 bg-black/25 hover:bg-white/5 hover:border-white/30'
                  }`}
                >
                  <span
                    className="w-8 h-5 rounded-md block shadow-inner shrink-0"
                    style={{
                      background: `radial-gradient(circle at 50% 45%, ${theme.swatchTable}, ${theme.swatchFrame})`,
                      border: `2px solid ${theme.swatchTrim}`,
                    }}
                    aria-hidden="true"
                  />
                  <span className="text-[10.5px] font-medium text-[#FBF6EB] leading-tight text-center whitespace-nowrap">
                    {theme.shortName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Settings rows */}
        <div className="mt-4 divide-y divide-[#D4AD5B]/15 border-y border-[#D4AD5B]/15 text-left">
          {/* Sound Effects Mute + Volume Slider */}
          <div className="py-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onToggleMute}
                aria-pressed={!prefs.muted}
                data-testid="settings-mute-toggle"
                className="flex items-center gap-2.5 text-sm text-[#FBF6EB] hover:text-[#F0D797] transition-colors min-h-[28px]"
              >
                {prefs.muted || prefs.soundVolume === 0 ? (
                  <VolumeX className="w-4 h-4 text-[#C8B99B]" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#D4AD5B]" aria-hidden="true" />
                )}
                <span>Sound Effects</span>
              </button>
              <span
                className="text-xs font-semibold text-[#D4AD5B] tabular-nums"
                data-testid="settings-volume-value"
              >
                {prefs.muted ? 'Muted' : `${prefs.soundVolume}%`}
              </span>
            </div>

            <div className="flex items-center gap-3 px-0.5">
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={effectiveVolume}
                onChange={(e) => onChangeVolume(Number(e.target.value))}
                onPointerUp={onPreviewVolume}
                onKeyUp={onPreviewVolume}
                aria-label="Sound effects volume"
                data-testid="settings-volume-slider"
                className="brass-slider w-full"
                style={{
                  background: `linear-gradient(to right, #D4AD5B 0%, #D4AD5B ${effectiveVolume}%, rgba(255,255,255,0.16) ${effectiveVolume}%, rgba(255,255,255,0.16) 100%)`,
                }}
              />
            </div>
          </div>

          {/* Haptic Feedback Toggle */}
          <button
            type="button"
            onClick={onToggleHaptics}
            role="switch"
            aria-checked={prefs.hapticsEnabled}
            data-testid="settings-haptics-toggle"
            className="w-full min-h-[46px] flex items-center justify-between px-1 text-sm text-[#FBF6EB] hover:text-[#F0D797] transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <Smartphone
                className={`w-4 h-4 ${prefs.hapticsEnabled ? 'text-[#D4AD5B]' : 'text-[#C8B99B]'}`}
                aria-hidden="true"
              />
              <span>Haptic Feedback</span>
            </span>
            <span
              className={`relative w-10 h-5 rounded-full transition-colors duration-150 shrink-0 ${
                prefs.hapticsEnabled ? 'bg-[#D4AD5B]' : 'bg-white/15'
              }`}
              aria-hidden="true"
            >
              <span
                className={`absolute left-0 top-0.5 w-4 h-4 rounded-full bg-[#1F130D] shadow-sm transition-transform duration-150 ${
                  prefs.hapticsEnabled ? 'translate-x-[22px]' : 'translate-x-[2px]'
                }`}
              />
            </span>
          </button>

          {/* Voice Dice (Hearing) Toggle */}
          <button
            type="button"
            onClick={onToggleVoice}
            role="switch"
            aria-checked={prefs.voiceControlEnabled}
            data-testid="settings-voice-toggle"
            className="w-full min-h-[52px] flex items-center justify-between px-1 py-1.5 text-sm text-[#FBF6EB] hover:text-[#F0D797] transition-colors text-left"
          >
            <span className="flex items-center gap-2.5 min-w-0 pr-2">
              {prefs.voiceControlEnabled ? (
                <Mic className="w-4 h-4 text-[#D4AD5B] shrink-0" aria-hidden="true" />
              ) : (
                <MicOff className="w-4 h-4 text-[#C8B99B] shrink-0" aria-hidden="true" />
              )}
              <span className="min-w-0">
                <span className="block leading-tight">Voice Roll (Hearing)</span>
                <span className="block text-[11px] text-[#C8B99B] leading-tight mt-0.5">
                  {!voiceSupported
                    ? 'Speech API unavailable in this browser'
                    : voiceStatus === 'denied'
                      ? 'Microphone permission denied'
                      : 'Say "one" to "six" aloud to roll'}
                </span>
              </span>
            </span>
            <span
              className={`relative w-10 h-5 rounded-full transition-colors duration-150 shrink-0 ${
                prefs.voiceControlEnabled ? 'bg-[#D4AD5B]' : 'bg-white/15'
              }`}
              aria-hidden="true"
            >
              <span
                className={`absolute left-0 top-0.5 w-4 h-4 rounded-full bg-[#1F130D] shadow-sm transition-transform duration-150 ${
                  prefs.voiceControlEnabled ? 'translate-x-[22px]' : 'translate-x-[2px]'
                }`}
              />
            </span>
          </button>

          {/* Auto-move Toggle */}
          <button
            type="button"
            onClick={onToggleAutoMove}
            role="switch"
            aria-checked={prefs.autoMoveSingle}
            className="w-full min-h-[46px] flex items-center justify-between px-1 text-sm text-[#FBF6EB] hover:text-[#F0D797] transition-colors"
          >
            <span>Auto-move single option</span>
            <span
              className={`relative w-10 h-5 rounded-full transition-colors duration-150 shrink-0 ${
                prefs.autoMoveSingle ? 'bg-[#D4AD5B]' : 'bg-white/15'
              }`}
              aria-hidden="true"
            >
              <span
                className={`absolute left-0 top-0.5 w-4 h-4 rounded-full bg-[#1F130D] shadow-sm transition-transform duration-150 ${
                  prefs.autoMoveSingle ? 'translate-x-[22px]' : 'translate-x-[2px]'
                }`}
              />
            </span>
          </button>

          {/* Rules & Guide */}
          <button
            type="button"
            onClick={onOpenRules}
            data-testid="pause-rules-button"
            className="w-full min-h-[46px] flex items-center justify-between px-1 text-sm text-[#F0D797] hover:text-[#FCE7A2] transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span>Rules &amp; Guide</span>
            </span>
            <span className="text-xs text-[#C8B99B]">Read</span>
          </button>
        </div>

        {/* Actions */}
        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="brass-button w-full min-h-[48px] rounded-xl font-semibold text-sm whitespace-nowrap"
          >
            Resume Game
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="min-h-[44px] rounded-xl border border-[#D4AD5B]/35 bg-white/5 hover:bg-white/10 text-sm font-medium text-[#FBF6EB] transition-colors whitespace-nowrap"
            >
              Restart
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="min-h-[44px] rounded-xl border border-[#D4AD5B]/35 bg-white/5 hover:bg-white/10 text-sm font-medium text-[#FBF6EB] transition-colors whitespace-nowrap"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface VictoryModalProps {
  game: GameState;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

export function VictoryModal({ game, onPlayAgain, onMainMenu }: VictoryModalProps) {
  const ordered = [...game.players].sort((a, b) => {
    const rankA = a.finishRank ?? 99;
    const rankB = b.finishRank ?? 99;
    return rankA - rankB;
  });

  const winner = ordered[0];
  const winnerTheme = winner ? COLOR_THEMES[winner.color] : COLOR_THEMES.red;
  const winnerTeamInfo =
    game.config.mode === 'team_play' && game.winnerTeam
      ? TEAM_LABELS[game.winnerTeam]
      : null;
  const elapsedSeconds = Math.max(1, Math.round((Date.now() - game.startedAtMs) / 1000));
  const mins = Math.floor(elapsedSeconds / 60);
  const secs = elapsedSeconds % 60;
  const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
    >
      <div className="royal-panel-active animate-modal-in w-full max-w-md rounded-2xl p-6 text-center">
        <div className="flex flex-col items-center">
          <RoyalCrownEmblem className="w-14 h-10 mb-1" />
          <h2
            id="victory-title"
            className="font-display font-bold text-2xl sm:text-3xl tracking-wide text-[#FBF6EB]"
          >
            {winnerTeamInfo
              ? `${winnerTeamInfo.name} Wins!`
              : winner
                ? `${winner.name} Wins!`
                : 'Match Complete'}
          </h2>
          <div className="flex items-center gap-2 mt-1 text-xs text-[#D7C8AC] tabular-nums">
            <span>
              {winnerTeamInfo
                ? `${COLOR_THEMES[winnerTeamInfo.colors[0]].label} & ${COLOR_THEMES[winnerTeamInfo.colors[1]].label}`
                : `${winnerTheme.label} House`}
            </span>
            <span aria-hidden="true">·</span>
            <span>{game.turnNumber} turns</span>
            <span aria-hidden="true">·</span>
            <span>{timeStr}</span>
          </div>
        </div>

        {/* Ranked Standings */}
        <div className="mt-5 divide-y divide-[#D4AD5B]/15 border-y border-[#D4AD5B]/20 text-left">
          {ordered.map((player, idx) => {
            const theme = COLOR_THEMES[player.color];
            return (
              <div
                key={player.color}
                className="flex items-center justify-between py-2.5 px-1"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-6 text-center font-display font-bold text-sm tabular-nums ${
                      idx === 0 ? 'text-[#FCE7A2]' : 'text-[#C8B99B]'
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <span
                    className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: theme.primary,
                      color: theme.textOnPrimary,
                    }}
                  >
                    <HouseCrest color={player.color} className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-sm font-semibold text-[#FBF6EB] truncate">
                    {player.name}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs text-[#C8B99B] tabular-nums whitespace-nowrap shrink-0">
                  <span>{player.captures} cap</span>
                  <span aria-hidden="true">·</span>
                  <span>{player.sixesRolled} sixes</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="brass-button w-full min-h-[50px] rounded-xl font-display font-bold text-base tracking-wide whitespace-nowrap"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="w-full min-h-[44px] rounded-xl border border-[#D4AD5B]/35 bg-white/5 hover:bg-white/10 text-sm font-medium text-[#FBF6EB] transition-colors whitespace-nowrap"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
