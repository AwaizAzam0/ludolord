import React from 'react';
import { BookOpen, Mic, MicOff } from 'lucide-react';
import {
  AIDifficulty,
  BOARD_THEMES,
  GameMode,
  GameState,
  LifetimeStats,
  PlayerCount,
  UserPreferences,
} from '../game/types';
import { RoyalCrownEmblem } from './IconGlyphs';
import { LudoBoard } from './LudoBoard';

interface TitleScreenProps {
  previewGame: GameState;
  prefs: UserPreferences;
  stats: LifetimeStats;
  onChangePrefs: (patch: Partial<UserPreferences>) => void;
  onStart: () => void;
  onOpenRules: () => void;
}

export function TitleScreen({
  previewGame,
  prefs,
  stats,
  onChangePrefs,
  onStart,
  onOpenRules,
}: TitleScreenProps) {
  const isTeamPlay = prefs.mode === 'team_play';
  const showDifficulty =
    prefs.mode === 'vs_ai' || (isTeamPlay && !prefs.teamPlayLocal);
  const isLightTable = prefs.boardTheme === 'parchment';
  const selectedThemeInfo = BOARD_THEMES.find((t) => t.id === prefs.boardTheme);

  return (
    <main className="table-surface relative flex flex-col w-full h-[100dvh] overflow-y-auto overflow-x-hidden">
      <div className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-5 sm:py-8 lg:py-10 flex flex-col lg:grid lg:grid-cols-[minmax(320px,430px)_1fr] lg:items-center gap-6 lg:gap-12">
        {/* Left: Royal Title Lockup & Match Setup */}
        <section className="flex flex-col items-center lg:items-start text-center lg:text-left order-2 lg:order-1">
          <div className="flex flex-col items-center lg:items-start gap-1.5">
            <RoyalCrownEmblem className="w-12 h-8 sm:w-14 sm:h-10 drop-shadow-[0_4px_10px_rgba(0,0,0,0.35)]" />
            <h1
              className="table-heading font-display font-extrabold tracking-[0.06em] leading-[1.05]"
              style={{
                fontSize: 'clamp(2.25rem, 4.4vw, 3.6rem)',
                textShadow: isLightTable
                  ? '0 2px 6px rgba(140, 101, 37, 0.2)'
                  : '0 4px 16px rgba(0, 0, 0, 0.55)',
              }}
            >
              Ludo Lord
            </h1>
            <p className="table-muted text-sm sm:text-base max-w-sm mt-1">
              Classic royal board game for mobile, tablet, and desktop.
            </p>
          </div>

          {/* Match configuration controls (interactive segmented buttons) */}
          <div className="w-full max-w-sm mt-5 sm:mt-6 space-y-3.5">
            {/* Game mode */}
            <div className="space-y-1.5 text-left">
              <span className="table-accent text-xs font-semibold tracking-wide">
                Mode
              </span>
              <div
                className="grid grid-cols-3 gap-1 p-1 rounded-xl border"
                style={{
                  backgroundColor: 'var(--table-control-bg)',
                  borderColor: 'var(--table-control-border)',
                }}
                role="group"
                aria-label="Game mode"
              >
                {(
                  [
                    { id: 'vs_ai', label: 'vs AI' },
                    { id: 'pass_play', label: 'Pass & Play' },
                    { id: 'team_play', label: 'Team Play' },
                  ] as Array<{ id: GameMode; label: string }>
                ).map((mode) => {
                  const selected = prefs.mode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      data-testid={`mode-${mode.id}`}
                      onClick={() =>
                        onChangePrefs({
                          mode: mode.id,
                          ...(mode.id === 'team_play' ? { playerCount: 4 } : {}),
                        })
                      }
                      aria-pressed={selected}
                      className={`min-h-[40px] px-1 rounded-lg text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap ${
                        selected
                          ? 'bg-[#D4AD5B] text-[#1F130D] shadow-sm'
                          : 'text-[#DFD2B8] hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Player count OR Team Play pairings */}
            {isTeamPlay ? (
              <div className="space-y-1.5 text-left">
                <span className="table-accent text-xs font-semibold tracking-wide">
                  2 vs 2 Roster
                </span>
                <div
                  className="grid grid-cols-2 gap-1 p-1 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--table-control-bg)',
                    borderColor: 'var(--table-control-border)',
                  }}
                  role="group"
                  aria-label="Team roster type"
                >
                  <button
                    type="button"
                    onClick={() => onChangePrefs({ teamPlayLocal: false })}
                    aria-pressed={!prefs.teamPlayLocal}
                    className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      !prefs.teamPlayLocal
                        ? 'bg-[#D4AD5B] text-[#1F130D] shadow-sm'
                        : 'text-[#DFD2B8] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    You + AI vs AI
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangePrefs({ teamPlayLocal: true })}
                    aria-pressed={prefs.teamPlayLocal}
                    className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      prefs.teamPlayLocal
                        ? 'bg-[#D4AD5B] text-[#1F130D] shadow-sm'
                        : 'text-[#DFD2B8] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    4 Local Players
                  </button>
                </div>
                <p className="table-muted text-[11px]">
                  Team I (Ruby &amp; Amber) vs Team II (Emerald &amp; Sapphire)
                </p>
              </div>
            ) : (
              <div className="space-y-1.5 text-left">
                <span className="table-accent text-xs font-semibold tracking-wide">
                  Players
                </span>
                <div
                  className="grid grid-cols-3 gap-1 p-1 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--table-control-bg)',
                    borderColor: 'var(--table-control-border)',
                  }}
                  role="group"
                  aria-label="Number of players"
                >
                  {([2, 3, 4] as PlayerCount[]).map((count) => {
                    const selected = prefs.playerCount === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => onChangePrefs({ playerCount: count })}
                        aria-pressed={selected}
                        className={`min-h-[40px] rounded-lg text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap ${
                          selected
                            ? 'bg-[#D4AD5B] text-[#1F130D] shadow-sm'
                            : 'text-[#DFD2B8] hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        {count} Players
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* AI Difficulty */}
            {showDifficulty && (
              <div className="space-y-1.5 text-left">
                <span className="table-accent text-xs font-semibold tracking-wide">
                  Difficulty
                </span>
                <div
                  className="grid grid-cols-2 gap-1 p-1 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--table-control-bg)',
                    borderColor: 'var(--table-control-border)',
                  }}
                  role="group"
                  aria-label="Computer difficulty"
                >
                  {(
                    [
                      { id: 'casual', label: 'Casual' },
                      { id: 'master', label: 'Master' },
                    ] as Array<{ id: AIDifficulty; label: string }>
                  ).map((diff) => {
                    const selected = prefs.difficulty === diff.id;
                    return (
                      <button
                        key={diff.id}
                        type="button"
                        onClick={() => onChangePrefs({ difficulty: diff.id })}
                        aria-pressed={selected}
                        className={`min-h-[38px] rounded-lg text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap ${
                          selected
                            ? 'bg-[#D4AD5B] text-[#1F130D] shadow-sm'
                            : 'text-[#DFD2B8] hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        {diff.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Board Theme selector (7 themes across 2 compact rows) */}
            <div className="space-y-1.5 text-left">
              <div className="flex items-center justify-between gap-2">
                <span className="table-accent text-xs font-semibold tracking-wide">
                  Table Theme
                </span>
                <span className="table-muted text-[11px] font-medium">
                  {selectedThemeInfo?.name}
                </span>
              </div>
              <div
                className="grid grid-cols-4 gap-1 p-1 rounded-xl border"
                style={{
                  backgroundColor: 'var(--table-control-bg)',
                  borderColor: 'var(--table-control-border)',
                }}
                role="group"
                aria-label="Table theme"
              >
                {BOARD_THEMES.map((theme) => {
                  const selected = prefs.boardTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => onChangePrefs({ boardTheme: theme.id })}
                      aria-pressed={selected}
                      data-testid={`title-theme-${theme.id}`}
                      className={`min-h-[36px] px-1 rounded-lg text-[11px] font-semibold transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
                        selected
                          ? 'bg-[#D4AD5B] text-[#1F130D] shadow-sm'
                          : 'text-[#DFD2B8] hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 border"
                        style={{
                          backgroundColor: theme.swatchTable,
                          borderColor: selected ? '#1F130D' : theme.swatchTrim,
                        }}
                        aria-hidden="true"
                      />
                      <span>{theme.shortName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Voice Roll (Hearing) toggle */}
            <div className="space-y-1.5 text-left">
              <div className="flex items-center justify-between gap-2">
                <span className="table-accent text-xs font-semibold tracking-wide">
                  Voice Roll
                </span>
                <span className="table-muted text-[11px]">
                  Say 1–6 aloud
                </span>
              </div>
              <button
                type="button"
                onClick={() => onChangePrefs({ voiceControlEnabled: !prefs.voiceControlEnabled })}
                role="switch"
                aria-checked={prefs.voiceControlEnabled}
                data-testid="title-voice-toggle"
                className="w-full min-h-[40px] px-3 rounded-xl border flex items-center justify-between text-xs sm:text-[13px] font-semibold transition-colors"
                style={{
                  backgroundColor: 'var(--table-control-bg)',
                  borderColor: prefs.voiceControlEnabled ? '#D4AD5B' : 'var(--table-control-border)',
                  color: '#FBF6EB',
                }}
              >
                <span className="flex items-center gap-2">
                  {prefs.voiceControlEnabled ? (
                    <Mic className="w-4 h-4 text-[#D4AD5B]" aria-hidden="true" />
                  ) : (
                    <MicOff className="w-4 h-4 text-[#C8B99B]" aria-hidden="true" />
                  )}
                  <span>
                    {prefs.voiceControlEnabled ? 'Hearing On (1–6)' : 'Hearing Off'}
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
            </div>

            {/* Primary Start CTA + Rules button */}
            <div className="pt-1 space-y-2">
              <button
                type="button"
                data-start="true"
                onClick={onStart}
                className="brass-button w-full min-h-[52px] rounded-xl font-display font-bold text-lg tracking-wider whitespace-nowrap"
              >
                Play Game
              </button>

              <button
                type="button"
                onClick={onOpenRules}
                data-testid="title-rules-button"
                className="w-full min-h-[42px] rounded-xl border text-sm font-medium text-[#F0D797] hover:brightness-110 transition-all flex items-center justify-center gap-2 whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--table-control-bg)',
                  borderColor: 'var(--table-control-border)',
                }}
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>Rules &amp; Guide</span>
              </button>
            </div>

            {/* Unboxed quiet lifetime stats */}
            {stats.gamesPlayed > 0 && (
              <div className="table-muted flex items-center justify-center lg:justify-start gap-2 text-xs pt-1 tabular-nums flex-wrap">
                <span>{stats.gamesPlayed} played</span>
                <span aria-hidden="true">·</span>
                <span>{stats.humanWins} wins</span>
                <span aria-hidden="true">·</span>
                <span>{stats.totalCaptures} captures</span>
                {stats.fastestWinTurns !== null && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Best {stats.fastestWinTurns} turns</span>
                  </>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Right: Hero Tabletop Board Showcase */}
        <section
          aria-label="Game board preview"
          className="order-1 lg:order-2 flex items-center justify-center w-full"
        >
          <div className="w-full max-w-[270px] sm:max-w-[380px] lg:max-w-[540px] xl:max-w-[600px] aspect-square">
            <LudoBoard
              game={previewGame}
              boardTheme={prefs.boardTheme}
              canInteract={false}
              onSelectPawn={() => {}}
              movingOverride={null}
              bursts={[]}
              interactivePreview
            />
          </div>
        </section>
      </div>

      {/* Flat borderless control hint in bottom safe margin */}
      <footer className="table-muted pb-safe px-4 py-2 text-center text-xs whitespace-nowrap">
        Roll 6 to start · Safe stars protect tokens · Space to roll · Esc to pause
      </footer>
    </main>
  );
}
