import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Mic, MicOff, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { getPawnBoardPoint } from './game/boardLayout';
import { chooseAIMove } from './game/ludoAI';
import {
  advanceTurn,
  applyDiceRoll,
  applyMove,
  createInitialGame,
  getActivePlayer,
  getEffectivePawnOwnerIndex,
  rollDiceValue,
} from './game/ludoEngine';
import { soundEngine } from './game/sound';
import { useVoiceDice } from './game/useVoiceDice';
import {
  loadLifetimeStats,
  loadPreferences,
  recordCompletedGame,
  savePreferences,
} from './game/storage';
import {
  AppScreen,
  BoardTheme,
  COLOR_THEMES,
  GameState,
  LifetimeStats,
  PlayerState,
  UserPreferences,
} from './game/types';
import { Dice } from './components/Dice';
import { PauseModal, VictoryModal } from './components/GameModals';
import { HouseCrest, RoyalCrownEmblem, SmallDieIcon } from './components/IconGlyphs';
import { BurstEffect, LudoBoard, MovingPawnOverride } from './components/LudoBoard';
import { PlayerCard } from './components/PlayerCard';
import { RulesModal } from './components/RulesModal';
import { TitleScreen } from './components/TitleScreen';

function buildPreviewGame(prefs: UserPreferences): GameState {
  const g = createInitialGame({
    playerCount: prefs.mode === 'team_play' ? 4 : prefs.playerCount,
    mode: prefs.mode,
    teamPlayLocal: prefs.teamPlayLocal,
    difficulty: prefs.difficulty,
    autoMoveSingle: prefs.autoMoveSingle,
  });
  // Place one pawn of each active player on the track so the preview board looks alive
  g.players.forEach((p, idx) => {
    p.pawns[0].progress = idx === 0 ? 4 : idx === 1 ? 8 : idx === 2 ? 2 : 11;
    if (idx === 0) p.pawns[1].progress = 0;
  });
  return g;
}

export default function App() {
  const initialPrefs = useMemo(() => loadPreferences(), []);
  const [prefs, setPrefs] = useState<UserPreferences>(initialPrefs);
  const [stats, setStats] = useState<LifetimeStats>(() => loadLifetimeStats());
  const [screen, setScreen] = useState<AppScreen>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'playing';
    }
    return 'title';
  });

  const [game, setGame] = useState<GameState>(() =>
    createInitialGame({
      playerCount: initialPrefs.mode === 'team_play' ? 4 : initialPrefs.playerCount,
      mode: initialPrefs.mode,
      teamPlayLocal: initialPrefs.teamPlayLocal,
      difficulty: initialPrefs.difficulty,
      autoMoveSingle: initialPrefs.autoMoveSingle,
    })
  );

  const [rulesOpen, setRulesOpen] = useState(false);
  const [rollingAnim, setRollingAnim] = useState(false);
  const [displayDiceValue, setDisplayDiceValue] = useState<number | null>(null);
  const [movingOverride, setMovingOverride] = useState<MovingPawnOverride | null>(null);
  const [bursts, setBursts] = useState<BurstEffect[]>([]);

  // Timer bookkeeping so restart/menu always cleans up cleanly
  const timersRef = useRef<number[]>([]);
  const gameRef = useRef<GameState>(game);
  const screenRef = useRef<AppScreen>(screen);
  const prefsRef = useRef<UserPreferences>(prefs);
  const statsRef = useRef<LifetimeStats>(stats);

  gameRef.current = game;
  screenRef.current = screen;
  prefsRef.current = prefs;
  statsRef.current = stats;

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  // Sync audio & haptic preferences to sound engine
  useEffect(() => {
    soundEngine.setMuted(prefs.muted);
    soundEngine.setVolume(prefs.soundVolume);
    soundEngine.setHapticsEnabled(prefs.hapticsEnabled);
  }, [prefs.muted, prefs.soundVolume, prefs.hapticsEnabled]);

  // Mirror screen state onto document.body.dataset.state for shell & testability
  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  // Apply selected baize table theme to root element
  useEffect(() => {
    document.documentElement.dataset.tableTheme = prefs.boardTheme;
  }, [prefs.boardTheme]);

  const spawnBurst = useCallback((x: number, y: number, color: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setBursts((prev) => [...prev, { id, x, y, color }]);
    schedule(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 560);
  }, [schedule]);

  const updatePrefs = useCallback((patch: Partial<UserPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePreferences(next);
      return next;
    });
  }, []);

  const handleStartNewGame = useCallback(() => {
    clearAllTimers();
    const p = prefsRef.current;
    const fresh = createInitialGame({
      playerCount: p.mode === 'team_play' ? 4 : p.playerCount,
      mode: p.mode,
      teamPlayLocal: p.teamPlayLocal,
      difficulty: p.difficulty,
      autoMoveSingle: p.autoMoveSingle,
    });
    setRulesOpen(false);
    setRollingAnim(false);
    setDisplayDiceValue(null);
    setMovingOverride(null);
    setBursts([]);
    setGame(fresh);
    setScreen('playing');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, [clearAllTimers]);

  const handleMainMenu = useCallback(() => {
    clearAllTimers();
    setRollingAnim(false);
    setMovingOverride(null);
    setBursts([]);
    setScreen('title');
  }, [clearAllTimers]);

  const handleToggleMute = useCallback(() => {
    updatePrefs({ muted: !prefsRef.current.muted });
  }, [updatePrefs]);

  const handleToggleAutoMove = useCallback(() => {
    const nextVal = !prefsRef.current.autoMoveSingle;
    updatePrefs({ autoMoveSingle: nextVal });
    setGame((prev) => ({
      ...prev,
      config: { ...prev.config, autoMoveSingle: nextVal },
    }));
  }, [updatePrefs]);

  const handleChangeBoardTheme = useCallback(
    (boardTheme: BoardTheme) => {
      updatePrefs({ boardTheme });
    },
    [updatePrefs]
  );

  const handleChangeVolume = useCallback(
    (soundVolume: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(soundVolume)));
      updatePrefs({
        soundVolume: clamped,
        muted: clamped === 0,
      });
    },
    [updatePrefs]
  );

  const handlePreviewVolume = useCallback(() => {
    if (!prefsRef.current.muted && prefsRef.current.soundVolume > 0) {
      soundEngine.playVolumePreview();
    }
  }, []);

  const handleToggleHaptics = useCallback(() => {
    const nextVal = !prefsRef.current.hapticsEnabled;
    updatePrefs({ hapticsEnabled: nextVal });
    soundEngine.setHapticsEnabled(nextVal);
    if (nextVal) {
      soundEngine.playHapticPreview();
    }
  }, [updatePrefs]);

  const handleToggleVoice = useCallback(() => {
    updatePrefs({ voiceControlEnabled: !prefsRef.current.voiceControlEnabled });
  }, [updatePrefs]);

  // Execute step-by-step pawn hopping animation and commit move outcome
  const executeMove = useCallback(
    (pawnId: number) => {
      const current = gameRef.current;
      if (screenRef.current !== 'playing') return;
      if (current.phase !== 'await_move') return;

      const move = current.legalMoves.find((m) => m.pawnId === pawnId);
      if (!move) return;

      const ownerIdx = getEffectivePawnOwnerIndex(current, current.activePlayerIndex);
      const movingOwner = current.players[ownerIdx];
      setGame((prev) => ({ ...prev, phase: 'moving' }));

      const steps = move.steps;
      const stepDuration = 115;

      steps.forEach((stepProgress, idx) => {
        schedule(() => {
          if (screenRef.current !== 'playing') return;
          setMovingOverride({
            color: movingOwner.color,
            pawnId,
            progress: stepProgress,
          });
          soundEngine.playPawnStep(idx);
        }, idx * stepDuration);
      });

      const totalAnimMs = Math.max(120, steps.length * stepDuration + 40);
      schedule(() => {
        if (screenRef.current !== 'playing') return;
        const latest = gameRef.current;
        let outcome;
        try {
          outcome = applyMove(latest, pawnId);
        } catch {
          setMovingOverride(null);
          return;
        }

        const landingPoint = getPawnBoardPoint(
          movingOwner.color,
          pawnId,
          move.toProgress
        );

        if (outcome.captured.length > 0) {
          soundEngine.playCapture();
          spawnBurst(landingPoint.x, landingPoint.y, COLOR_THEMES[movingOwner.color].primary);
        } else if (outcome.move.isFinish) {
          soundEngine.playHomeFinish();
          spawnBurst(landingPoint.x, landingPoint.y, COLOR_THEMES[movingOwner.color].ring);
        } else if (outcome.move.isSafeLanding && !outcome.move.isExitYard) {
          soundEngine.playSafeLand();
        }

        setMovingOverride(null);
        setGame(outcome.state);

        if (outcome.gameOverNow) {
          soundEngine.playVictory();
          const updatedStats = recordCompletedGame(statsRef.current, outcome.state);
          setStats(updatedStats);
          schedule(() => {
            setScreen('gameover');
          }, 520);
          return;
        }

        if (outcome.extraTurn) {
          // Wait briefly before clearing dice display for next bonus roll
          return;
        }

        // Advance to next player after brief beat
        schedule(() => {
          if (screenRef.current !== 'playing') return;
          setGame((prev) => advanceTurn(prev));
          setDisplayDiceValue(null);
        }, 480);
      }, totalAnimMs);
    },
    [schedule, spawnBurst]
  );

  // Perform dice roll animation and apply roll result (supports spoken forcedValue 1..6)
  const rollDice = useCallback(
    (forcedValue?: number) => {
      const current = gameRef.current;
      if (screenRef.current !== 'playing') return;
      if (current.phase !== 'await_roll' || rollingAnim) return;

      const finalValue =
        typeof forcedValue === 'number' && forcedValue >= 1 && forcedValue <= 6
          ? Math.round(forcedValue)
          : rollDiceValue();
      setRollingAnim(true);
      setGame((prev) => ({ ...prev, phase: 'rolling' }));
      soundEngine.playDiceRoll();

      // Flicker random faces while tumbling
      const flickers = [90, 170, 250, 340];
      flickers.forEach((ms) => {
        schedule(() => {
          setDisplayDiceValue(Math.floor(Math.random() * 6) + 1);
        }, ms);
      });

      schedule(() => {
        if (screenRef.current !== 'playing') return;
        setRollingAnim(false);
        setDisplayDiceValue(finalValue);

        const latest = gameRef.current;
        const rolled = applyDiceRoll(latest, finalValue);

        if (rolled.forfeitedByThreeSixes) {
          soundEngine.playForfeit();
        } else if (finalValue === 6) {
          soundEngine.playSixRoll();
        }

        setGame(rolled.state);

        if (rolled.noLegalMoves) {
          schedule(() => {
            if (screenRef.current !== 'playing') return;
            setGame((prev) => advanceTurn(prev));
            setDisplayDiceValue(null);
          }, rolled.forfeitedByThreeSixes ? 1150 : 750);
        }
      }, 460);
    },
    [rollingAnim, schedule]
  );

  const handleRollDice = useCallback(() => {
    rollDice();
  }, [rollDice]);

  // Automatic AI turn driver & single-move convenience
  useEffect(() => {
    if (screen !== 'playing') return;
    const active = getActivePlayer(game);
    if (!active) return;

    if (active.kind === 'ai') {
      if (game.phase === 'await_roll' && !rollingAnim) {
        const id = schedule(() => {
          handleRollDice();
        }, 560);
        return () => window.clearTimeout(id);
      }
      if (game.phase === 'await_move' && game.legalMoves.length > 0) {
        const chosen = chooseAIMove(game, game.config.difficulty);
        if (chosen) {
          const id = schedule(() => {
            executeMove(chosen.pawnId);
          }, 480);
          return () => window.clearTimeout(id);
        }
      }
    } else {
      // Human auto-move if exactly 1 legal move and preference enabled
      if (
        game.phase === 'await_move' &&
        game.legalMoves.length === 1 &&
        game.config.autoMoveSingle
      ) {
        const onlyMove = game.legalMoves[0];
        const id = schedule(() => {
          executeMove(onlyMove.pawnId);
        }, 280);
        return () => window.clearTimeout(id);
      }
    }
  }, [screen, game, rollingAnim, schedule, handleRollDice, executeMove]);

  // Global keyboard shortcuts (Enter/Space on Title, Space/Enter to roll, P/Esc Pause, M Mute, R Restart)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (rulesOpen) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (screen === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleStartNewGame();
        }
        return;
      }

      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        handleToggleMute();
        return;
      }

      if (screen === 'gameover') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleStartNewGame();
        }
        return;
      }

      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        setScreen((prev) => (prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev));
        return;
      }

      if (screen === 'playing') {
        if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          handleStartNewGame();
          return;
        }
        const active = getActivePlayer(gameRef.current);
        if ((e.key === ' ' || e.key === 'Enter') && active.kind === 'human') {
          if (gameRef.current.phase === 'await_roll') {
            e.preventDefault();
            handleRollDice();
          } else if (
            gameRef.current.phase === 'await_move' &&
            gameRef.current.legalMoves.length === 1
          ) {
            e.preventDefault();
            executeMove(gameRef.current.legalMoves[0].pawnId);
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [rulesOpen, screen, handleStartNewGame, handleToggleMute, handleRollDice, executeMove]);

  const previewGame = useMemo(() => buildPreviewGame(prefs), [prefs]);

  const activePlayer = getActivePlayer(game);
  const activeTheme = COLOR_THEMES[activePlayer.color];
  const isHumanTurn = activePlayer.kind === 'human' && screen === 'playing';
  const canHumanRoll = isHumanTurn && game.phase === 'await_roll' && !rollingAnim;
  const canHumanSelectPawn = isHumanTurn && game.phase === 'await_move';

  const voice = useVoiceDice({
    enabled: prefs.voiceControlEnabled && screen === 'playing',
    canAcceptRoll: canHumanRoll,
    onHeardNumber: (spokenVal) => {
      rollDice(spokenVal);
    },
  });

  if (screen === 'title') {
    return (
      <>
        <TitleScreen
          previewGame={previewGame}
          prefs={prefs}
          stats={stats}
          onChangePrefs={updatePrefs}
          onStart={handleStartNewGame}
          onOpenRules={() => setRulesOpen(true)}
        />
        {rulesOpen && <RulesModal onClose={() => setRulesOpen(false)} />}
      </>
    );
  }

  // Arrange players into left/right rails on desktop matching board corners
  const findPlayer = (color: PlayerState['color']) =>
    game.players.find((p) => p.color === color) ?? null;

  const redPlayer = findPlayer('red');
  const greenPlayer = findPlayer('green');
  const yellowPlayer = findPlayer('yellow');
  const bluePlayer = findPlayer('blue');

  const isLeftSideTurn = activePlayer.color === 'red' || activePlayer.color === 'blue';
  const isRightSideTurn = activePlayer.color === 'green' || activePlayer.color === 'yellow';

  let lastLeftRoll: { color: 'red' | 'blue'; value: number } | null = null;
  let lastRightRoll: { color: 'green' | 'yellow'; value: number } | null = null;
  for (let i = game.rollLog.length - 1; i >= 0; i--) {
    const entry = game.rollLog[i];
    if (!lastLeftRoll && (entry.color === 'red' || entry.color === 'blue')) {
      lastLeftRoll = { color: entry.color, value: entry.value };
    } else if (!lastRightRoll && (entry.color === 'green' || entry.color === 'yellow')) {
      lastRightRoll = { color: entry.color, value: entry.value };
    }
    if (lastLeftRoll && lastRightRoll) break;
  }

  const compactPlayers = game.players.filter((_, idx) => idx !== game.activePlayerIndex);

  return (
    <div className="table-surface relative flex flex-col w-full h-[100dvh] overflow-hidden select-none">
      {/* MOBILE & TABLET TOP BAR (hidden on desktop lg+) */}
      <header className="lg:hidden pt-safe flex items-center justify-between px-3 py-1.5 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <RoyalCrownEmblem className="w-7 h-5 shrink-0" />
          <span className="table-heading font-display font-bold text-base tracking-wide whitespace-nowrap">
            Ludo Lord
          </span>
          <span className="table-muted text-xs tabular-nums whitespace-nowrap">
            · Turn {game.turnNumber}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              handleToggleMute();
              e.currentTarget.blur();
            }}
            aria-label={prefs.muted ? 'Unmute sound' : 'Mute sound'}
            style={{ color: 'var(--table-text)' }}
            className="w-10 h-10 rounded-lg flex items-center justify-center hover:bg-black/10 active:bg-black/15 transition-colors"
          >
            {prefs.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              handleStartNewGame();
              e.currentTarget.blur();
            }}
            aria-label="Restart game"
            style={{ color: 'var(--table-text)' }}
            className="w-10 h-10 rounded-lg flex items-center justify-center hover:bg-black/10 active:bg-black/15 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              setScreen('paused');
              e.currentTarget.blur();
            }}
            aria-label="Settings and pause"
            style={{ color: 'var(--table-text)' }}
            className="w-10 h-10 rounded-lg flex items-center justify-center hover:bg-black/10 active:bg-black/15 transition-colors"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* MOBILE & TABLET COMPACT OPPONENTS ROW */}
      <div
        className={`lg:hidden px-2.5 pb-1.5 shrink-0 grid gap-1.5 ${
          compactPlayers.length === 1
            ? 'grid-cols-1 max-w-xs mx-auto w-full'
            : compactPlayers.length === 2
              ? 'grid-cols-2'
              : 'grid-cols-3'
        }`}
      >
        {compactPlayers.map((p) => (
          <PlayerCard key={p.color} player={p} isActive={false} compact />
        ))}
      </div>

      {/* MAIN GAME WORKSPACE: 3-column on Desktop, Centered flex on Mobile/Tablet */}
      <main className="flex-1 min-h-0 w-full max-w-[1440px] mx-auto px-2 sm:px-4 lg:px-6 lg:py-4 flex flex-col lg:grid lg:grid-cols-[248px_minmax(0,1fr)_272px] xl:grid-cols-[270px_minmax(0,1fr)_292px] lg:gap-6 items-center justify-center">
        {/* DESKTOP LEFT RAIL: Brand + Red (top-left) + Left Dice (Red/Blue) + Blue (bottom-left) */}
        <aside className="hidden lg:flex flex-col justify-between h-full py-2 min-h-0">
          <div className="space-y-4">
            {screen !== 'playing' && (
              <>
                {/* Compact Wordmark */}
                <div className="flex items-center gap-2.5 px-1">
                  <RoyalCrownEmblem className="w-9 h-6 shrink-0" />
                  <div>
                    <div className="table-heading font-display font-bold text-lg tracking-wide leading-none">
                      Ludo Lord
                    </div>
                    <div className="table-muted text-[11px] mt-1 tabular-nums">
                      Turn {game.turnNumber} ·{' '}
                      {game.config.mode === 'team_play'
                        ? 'Team Play'
                        : game.config.mode === 'vs_ai'
                          ? `${game.config.difficulty === 'master' ? 'Master' : 'Casual'} AI`
                          : 'Pass & Play'}
                    </div>
                  </div>
                </div>

                {redPlayer && (
                  <PlayerCard
                    player={redPlayer}
                    isActive={activePlayer.color === 'red'}
                  />
                )}
              </>
            )}
          </div>

          {/* Center-Left: Dice Only (Red & Blue) */}
          <div
            className={`${
              isLeftSideTurn ? 'royal-panel-active opacity-100' : 'royal-panel opacity-45'
            } rounded-2xl p-4 flex items-center justify-center self-center transition-opacity duration-200`}
          >
            <Dice
              testId="dice-button-left"
              value={isLeftSideTurn ? (displayDiceValue ?? game.diceValue) : (lastLeftRoll?.value ?? null)}
              rolling={isLeftSideTurn && rollingAnim}
              canRoll={isLeftSideTurn && canHumanRoll}
              activeColor={isLeftSideTurn ? activePlayer.color : (lastLeftRoll?.color ?? 'red')}
              onRoll={handleRollDice}
              size="lg"
            />
          </div>

          <div className="space-y-4">
            {/* Recent roll log */}
            {game.rollLog.length > 0 && (
              <div className="px-1">
                <div className="table-accent text-[11px] font-semibold mb-2">
                  Recent Rolls
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {game.rollLog.slice(-6).map((entry, idx) => (
                    <span
                      key={idx}
                      className="flex items-center gap-1 pr-1.5 rounded bg-[#1A100B]/70 border border-[#D4AD5B]/20"
                      title={`${COLOR_THEMES[entry.color].label}: ${entry.value}${entry.note ? ` (${entry.note})` : ''}`}
                    >
                      <span
                        className="w-1.5 h-5 rounded-l"
                        style={{ backgroundColor: COLOR_THEMES[entry.color].primary }}
                      />
                      <SmallDieIcon value={entry.value} className="w-4 h-4 my-0.5" />
                    </span>
                  ))}
                </div>
              </div>
            )}

            {screen !== 'playing' && bluePlayer && (
              <PlayerCard
                player={bluePlayer}
                isActive={activePlayer.color === 'blue'}
              />
            )}
          </div>
        </aside>

        {/* CENTER BOARD STAGE: Always crisp, square, unclipped */}
        <div className="flex-1 min-h-0 min-w-0 w-full flex items-center justify-center py-1 lg:py-0">
          <div className="w-[min(calc(100vw-16px),calc(100dvh-14.5rem))] h-[min(calc(100vw-16px),calc(100dvh-14.5rem))] lg:w-[min(calc(100dvh-2.5rem),calc(100vw-610px))] lg:h-[min(calc(100dvh-2.5rem),calc(100vw-610px))] xl:w-[min(calc(100dvh-2.5rem),calc(100vw-660px))] xl:h-[min(calc(100dvh-2.5rem),calc(100vw-660px))] max-w-[820px] max-h-[820px] aspect-square shrink-0">
            <LudoBoard
              game={game}
              boardTheme={prefs.boardTheme}
              canInteract={canHumanSelectPawn}
              onSelectPawn={executeMove}
              movingOverride={movingOverride}
              bursts={bursts}
            />
          </div>
        </div>

        {/* DESKTOP RIGHT RAIL: Utility Icons + Green + Right Dice (Green/Yellow) + Yellow */}
        <aside className="hidden lg:flex flex-col justify-between h-full py-2 min-h-0">
          <div className="space-y-4">
            {screen !== 'playing' && (
              <>
                {/* Compact Utility Controls */}
                <div className="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      handleToggleMute();
                      e.currentTarget.blur();
                    }}
                    aria-label={prefs.muted ? 'Unmute sound (M)' : 'Mute sound (M)'}
                    title={prefs.muted ? 'Unmute [M]' : 'Mute [M]'}
                    className="w-10 h-10 rounded-lg royal-panel flex items-center justify-center text-[#E5D7BC] hover:text-[#FCE7A2] transition-colors"
                  >
                    {prefs.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      handleStartNewGame();
                      e.currentTarget.blur();
                    }}
                    aria-label="Restart game (R)"
                    title="Restart [R]"
                    className="w-10 h-10 rounded-lg royal-panel flex items-center justify-center text-[#E5D7BC] hover:text-[#FCE7A2] transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      setScreen('paused');
                      e.currentTarget.blur();
                    }}
                    aria-label="Settings and pause (P or Esc)"
                    title="Settings & Pause [Esc]"
                    className="w-10 h-10 rounded-lg royal-panel flex items-center justify-center text-[#E5D7BC] hover:text-[#FCE7A2] transition-colors"
                  >
                    <Pause className="w-4 h-4" />
                  </button>
                </div>

                {greenPlayer && (
                  <PlayerCard
                    player={greenPlayer}
                    isActive={activePlayer.color === 'green'}
                  />
                )}
              </>
            )}
          </div>

          {/* Center-Right: Dice Only (Green & Yellow) */}
          <div
            className={`${
              isRightSideTurn ? 'royal-panel-active opacity-100' : 'royal-panel opacity-45'
            } rounded-2xl p-4 flex items-center justify-center self-center transition-opacity duration-200`}
          >
            <Dice
              testId="dice-button-right"
              value={isRightSideTurn ? (displayDiceValue ?? game.diceValue) : (lastRightRoll?.value ?? null)}
              rolling={isRightSideTurn && rollingAnim}
              canRoll={isRightSideTurn && canHumanRoll}
              activeColor={
                isRightSideTurn
                  ? activePlayer.color
                  : (lastRightRoll?.color ?? (greenPlayer ? 'green' : 'yellow'))
              }
              onRoll={handleRollDice}
              size="lg"
            />
          </div>

          <div>
            {screen !== 'playing' && yellowPlayer && (
              <PlayerCard
                player={yellowPlayer}
                isActive={activePlayer.color === 'yellow'}
              />
            )}
          </div>
        </aside>
      </main>

      {/* MOBILE & TABLET BOTTOM THUMB-ZONE ACTION BAR */}
      <div className="lg:hidden pb-safe px-2.5 pt-1.5 shrink-0">
        <div className="royal-panel-active rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 max-w-lg mx-auto">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                background: `linear-gradient(145deg, ${activeTheme.mid} 0%, ${activeTheme.primary} 55%, ${activeTheme.dark} 100%)`,
                color: activeTheme.textOnPrimary,
              }}
            >
              <HouseCrest color={activePlayer.color} className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display font-bold text-sm text-[#FBF6EB] truncate">
                  {activePlayer.name}
                </span>
                <span className="text-[11px] text-[#D4AD5B] whitespace-nowrap">
                  {canHumanRoll
                    ? 'Your roll'
                    : canHumanSelectPawn
                      ? 'Tap token'
                      : activePlayer.kind === 'ai'
                        ? activePlayer.name.includes('Bot')
                          ? 'Turn'
                          : 'Bot'
                        : ''}
                </span>
              </div>
              <p
                className="text-xs text-[#DFD2B8] truncate"
                aria-live="polite"
              >
                {game.lastMessage}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleVoice}
              aria-pressed={prefs.voiceControlEnabled}
              aria-label={prefs.voiceControlEnabled ? 'Turn off voice roll' : 'Turn on voice roll'}
              data-testid="voice-toggle-mobile"
              className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
                prefs.voiceControlEnabled
                  ? 'border-[#FCE7A2] bg-[#D4AD5B] text-[#1F130D]'
                  : 'border-white/15 bg-black/25 text-[#DFD2B8]'
              }`}
            >
              {prefs.voiceControlEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            </button>
            {canHumanRoll && (
              <button
                type="button"
                onClick={handleRollDice}
                className="brass-button px-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap"
              >
                Roll
              </button>
            )}
            <Dice
              testId="dice-button-mobile"
              value={displayDiceValue ?? game.diceValue}
              rolling={rollingAnim}
              canRoll={canHumanRoll}
              activeColor={activePlayer.color}
              onRoll={handleRollDice}
              size="md"
            />
          </div>
        </div>
      </div>

      {/* DESKTOP FLOATING VOICE HEARING TOGGLE (keeps sidebars minimal while playing) */}
      <div className="hidden lg:flex fixed bottom-4 right-4 z-30 items-center gap-2">
        {prefs.voiceControlEnabled && (
          <div
            aria-live="polite"
            className="royal-panel rounded-full px-3 py-1.5 text-xs font-medium text-[#FBF6EB] whitespace-nowrap"
          >
            {voice.lastHeard
              ? `Heard: ${voice.lastHeard.value}`
              : voice.status === 'denied'
                ? 'Mic blocked'
                : voice.status === 'unsupported'
                  ? 'Voice unsupported'
                  : canHumanRoll
                    ? 'Say 1–6'
                    : 'Hearing ready'}
          </div>
        )}
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            handleToggleVoice();
            e.currentTarget.blur();
          }}
          aria-pressed={prefs.voiceControlEnabled}
          aria-label={prefs.voiceControlEnabled ? 'Turn off voice roll (hearing)' : 'Turn on voice roll (hearing)'}
          title={prefs.voiceControlEnabled ? 'Voice Roll On — say 1 to 6' : 'Enable Voice Roll (say 1–6)'}
          data-testid="voice-toggle-desktop"
          className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
            prefs.voiceControlEnabled
              ? 'brass-button ring-2 ring-[#FCE7A2]/50'
              : 'royal-panel text-[#DFD2B8] hover:text-[#FCE7A2]'
          }`}
        >
          {prefs.voiceControlEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
        </button>
      </div>

      {/* Modals */}
      {screen === 'paused' && (
        <PauseModal
          prefs={prefs}
          onResume={() => setScreen('playing')}
          onRestart={handleStartNewGame}
          onMainMenu={handleMainMenu}
          onToggleMute={handleToggleMute}
          onChangeVolume={handleChangeVolume}
          onPreviewVolume={handlePreviewVolume}
          onToggleHaptics={handleToggleHaptics}
          onToggleVoice={handleToggleVoice}
          voiceStatus={voice.status}
          voiceSupported={voice.supported}
          onToggleAutoMove={handleToggleAutoMove}
          onChangeBoardTheme={handleChangeBoardTheme}
          onOpenRules={() => setRulesOpen(true)}
        />
      )}

      {screen === 'gameover' && (
        <VictoryModal
          game={game}
          onPlayAgain={handleStartNewGame}
          onMainMenu={handleMainMenu}
        />
      )}

      {rulesOpen && <RulesModal onClose={() => setRulesOpen(false)} />}
    </div>
  );
}
