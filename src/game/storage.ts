import { GameState, LifetimeStats, PlayerColor, UserPreferences } from './types';

const STATS_KEY = 'ludo_lord_stats_v1';
const PREFS_KEY = 'ludo_lord_prefs_v1';

export const DEFAULT_STATS: LifetimeStats = {
  gamesPlayed: 0,
  wins: { red: 0, green: 0, yellow: 0, blue: 0 },
  humanWins: 0,
  totalCaptures: 0,
  totalSixes: 0,
  fastestWinTurns: null,
};

export const DEFAULT_PREFS: UserPreferences = {
  muted: false,
  soundVolume: 80,
  hapticsEnabled: true,
  voiceControlEnabled: false,
  playerCount: 4,
  mode: 'vs_ai',
  teamPlayLocal: false,
  difficulty: 'master',
  autoMoveSingle: true,
  boardTheme: 'emerald',
};

export function loadLifetimeStats(): LifetimeStats {
  try {
    const raw = window.localStorage.getItem(STATS_KEY);
    if (!raw) return { ...DEFAULT_STATS, wins: { ...DEFAULT_STATS.wins } };
    const parsed = JSON.parse(raw) as Partial<LifetimeStats>;
    return {
      gamesPlayed: typeof parsed.gamesPlayed === 'number' ? parsed.gamesPlayed : 0,
      wins: {
        red: typeof parsed.wins?.red === 'number' ? parsed.wins.red : 0,
        green: typeof parsed.wins?.green === 'number' ? parsed.wins.green : 0,
        yellow: typeof parsed.wins?.yellow === 'number' ? parsed.wins.yellow : 0,
        blue: typeof parsed.wins?.blue === 'number' ? parsed.wins.blue : 0,
      },
      humanWins: typeof parsed.humanWins === 'number' ? parsed.humanWins : 0,
      totalCaptures: typeof parsed.totalCaptures === 'number' ? parsed.totalCaptures : 0,
      totalSixes: typeof parsed.totalSixes === 'number' ? parsed.totalSixes : 0,
      fastestWinTurns:
        typeof parsed.fastestWinTurns === 'number' ? parsed.fastestWinTurns : null,
    };
  } catch {
    return { ...DEFAULT_STATS, wins: { ...DEFAULT_STATS.wins } };
  }
}

export function saveLifetimeStats(stats: LifetimeStats): void {
  try {
    window.localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function recordCompletedGame(prev: LifetimeStats, game: GameState): LifetimeStats {
  const winnerColor: PlayerColor | null = game.rankings[0] ?? game.winnerColor;
  const winnerPlayer = game.players.find((p) => p.color === winnerColor);
  const humanCaptures = game.players
    .filter((p) => p.kind === 'human')
    .reduce((sum, p) => sum + p.captures, 0);
  const humanSixes = game.players
    .filter((p) => p.kind === 'human')
    .reduce((sum, p) => sum + p.sixesRolled, 0);

  const next: LifetimeStats = {
    gamesPlayed: prev.gamesPlayed + 1,
    wins: { ...prev.wins },
    humanWins:
      prev.humanWins + (winnerPlayer?.kind === 'human' && game.config.mode === 'vs_ai' ? 1 : 0),
    totalCaptures: prev.totalCaptures + humanCaptures,
    totalSixes: prev.totalSixes + humanSixes,
    fastestWinTurns:
      prev.fastestWinTurns === null
        ? game.turnNumber
        : Math.min(prev.fastestWinTurns, game.turnNumber),
  };

  if (winnerColor) {
    next.wins[winnerColor] = (next.wins[winnerColor] ?? 0) + 1;
  }

  saveLifetimeStats(next);
  return next;
}

export function loadPreferences(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_PREFS.muted,
      soundVolume:
        typeof parsed.soundVolume === 'number' && Number.isFinite(parsed.soundVolume)
          ? Math.max(0, Math.min(100, Math.round(parsed.soundVolume)))
          : DEFAULT_PREFS.soundVolume,
      hapticsEnabled:
        typeof parsed.hapticsEnabled === 'boolean'
          ? parsed.hapticsEnabled
          : DEFAULT_PREFS.hapticsEnabled,
      voiceControlEnabled:
        typeof parsed.voiceControlEnabled === 'boolean'
          ? parsed.voiceControlEnabled
          : DEFAULT_PREFS.voiceControlEnabled,
      playerCount:
        parsed.playerCount === 2 || parsed.playerCount === 3 || parsed.playerCount === 4
          ? parsed.playerCount
          : DEFAULT_PREFS.playerCount,
      mode:
        parsed.mode === 'vs_ai' || parsed.mode === 'pass_play' || parsed.mode === 'team_play'
          ? parsed.mode
          : DEFAULT_PREFS.mode,
      teamPlayLocal:
        typeof parsed.teamPlayLocal === 'boolean'
          ? parsed.teamPlayLocal
          : DEFAULT_PREFS.teamPlayLocal,
      difficulty:
        parsed.difficulty === 'casual' || parsed.difficulty === 'master'
          ? parsed.difficulty
          : DEFAULT_PREFS.difficulty,
      autoMoveSingle:
        typeof parsed.autoMoveSingle === 'boolean'
          ? parsed.autoMoveSingle
          : DEFAULT_PREFS.autoMoveSingle,
      boardTheme:
        parsed.boardTheme === 'emerald' ||
        parsed.boardTheme === 'mahogany' ||
        parsed.boardTheme === 'obsidian' ||
        parsed.boardTheme === 'arcade' ||
        parsed.boardTheme === 'cobalt' ||
        parsed.boardTheme === 'neon' ||
        parsed.boardTheme === 'parchment'
          ? parsed.boardTheme
          : DEFAULT_PREFS.boardTheme,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}
