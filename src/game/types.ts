export type PlayerColor = 'red' | 'green' | 'yellow' | 'blue';

export type PlayerKind = 'human' | 'ai';

export type GameMode = 'vs_ai' | 'pass_play' | 'team_play';

export type TeamId = 'team_a' | 'team_b';

export type AIDifficulty = 'casual' | 'master';

export type PlayerCount = 2 | 3 | 4;

export type AppScreen = 'title' | 'playing' | 'paused' | 'gameover';

export type TurnPhase = 'await_roll' | 'rolling' | 'await_move' | 'moving' | 'turn_end';

export interface PawnState {
  /** Unique index within player: 0..3 */
  id: number;
  color: PlayerColor;
  /**
   * Progress along player's path:
   * -1 = inside yard (base)
   * 0..50 = on shared outer track (global index = (startOffset + progress) % 52)
   * 51..55 = on private home column
   * 56 = finished in center home triangle
   */
  progress: number;
}

export interface PlayerConfig {
  color: PlayerColor;
  name: string;
  kind: PlayerKind;
}

export interface PlayerState {
  color: PlayerColor;
  name: string;
  kind: PlayerKind;
  teamId?: TeamId;
  pawns: [PawnState, PawnState, PawnState, PawnState];
  captures: number;
  sixesRolled: number;
  totalRolls: number;
  /** Finish rank (1 = winner, 2 = 2nd, etc.), null if still playing */
  finishRank: number | null;
}

export interface GameConfig {
  playerCount: PlayerCount;
  mode: GameMode;
  difficulty: AIDifficulty;
  autoMoveSingle: boolean;
  /** In team_play mode, whether teammates/opponents are all human local players */
  teamPlayLocal?: boolean;
  /** Whether a player can block or share any safe cell; standard classic always allows safe stacking */
  playerNames?: Partial<Record<PlayerColor, string>>;
}

export interface MoveOption {
  pawnId: number;
  fromProgress: number;
  toProgress: number;
  isExitYard: boolean;
  isFinish: boolean;
  isSafeLanding: boolean;
  captures: Array<{ color: PlayerColor; pawnId: number }>;
  /** Exact step-by-step path of progress values excluding fromProgress */
  steps: number[];
}

export interface MoveOutcome {
  state: GameState;
  move: MoveOption;
  captured: Array<{ color: PlayerColor; pawnId: number }>;
  extraTurn: boolean;
  playerFinishedNow: boolean;
  gameOverNow: boolean;
  eventMessage: string;
}

export interface GameState {
  config: GameConfig;
  players: PlayerState[];
  activePlayerIndex: number;
  phase: TurnPhase;
  diceValue: number | null;
  consecutiveSixes: number;
  legalMoves: MoveOption[];
  turnNumber: number;
  rankings: PlayerColor[];
  lastMessage: string;
  startedAtMs: number;
  winnerColor: PlayerColor | null;
  winnerTeam?: TeamId | null;
  /** In Team Play, which color's pawns are being moved when assisting a teammate */
  activePawnOwnerColor?: PlayerColor;
  /** Last dice roll history (most recent at end) */
  rollLog: Array<{ color: PlayerColor; value: number; note?: string }>;
}

export interface LifetimeStats {
  gamesPlayed: number;
  wins: Record<PlayerColor, number>;
  humanWins: number;
  totalCaptures: number;
  totalSixes: number;
  fastestWinTurns: number | null;
}

export type BoardTheme =
  | 'emerald'
  | 'mahogany'
  | 'obsidian'
  | 'arcade'
  | 'cobalt'
  | 'neon'
  | 'parchment';

export interface BoardThemeInfo {
  id: BoardTheme;
  name: string;
  shortName: string;
  swatchTable: string;
  swatchFrame: string;
  swatchTrim: string;
}

export const BOARD_THEMES: BoardThemeInfo[] = [
  {
    id: 'emerald',
    name: 'Royal Emerald',
    shortName: 'Emerald',
    swatchTable: '#0F3B2B',
    swatchFrame: '#321F15',
    swatchTrim: '#D4AD5B',
  },
  {
    id: 'mahogany',
    name: 'Classic Mahogany',
    shortName: 'Mahogany',
    swatchTable: '#3D1519',
    swatchFrame: '#5C2418',
    swatchTrim: '#D8B168',
  },
  {
    id: 'obsidian',
    name: 'Midnight Obsidian',
    shortName: 'Obsidian',
    swatchTable: '#161A20',
    swatchFrame: '#0D1014',
    swatchTrim: '#B9C1CD',
  },
  {
    id: 'arcade',
    name: 'Vivid Arcade',
    shortName: 'Arcade',
    swatchTable: '#5316A8',
    swatchFrame: '#161224',
    swatchTrim: '#A855F7',
  },
  {
    id: 'cobalt',
    name: 'Royal Cobalt',
    shortName: 'Cobalt',
    swatchTable: '#102C6B',
    swatchFrame: '#0A1A42',
    swatchTrim: '#EAB308',
  },
  {
    id: 'neon',
    name: 'Cosmic Glow',
    shortName: 'Cosmic',
    swatchTable: '#131722',
    swatchFrame: '#1E2538',
    swatchTrim: '#38BDF8',
  },
  {
    id: 'parchment',
    name: 'Ivory Classic',
    shortName: 'Ivory',
    swatchTable: '#FAF2D8',
    swatchFrame: '#E8D9AD',
    swatchTrim: '#C59B38',
  },
];

export interface UserPreferences {
  muted: boolean;
  soundVolume: number;
  hapticsEnabled: boolean;
  voiceControlEnabled: boolean;
  playerCount: PlayerCount;
  mode: GameMode;
  teamPlayLocal: boolean;
  difficulty: AIDifficulty;
  autoMoveSingle: boolean;
  boardTheme: BoardTheme;
}

export const TEAM_LABELS: Record<TeamId, { name: string; short: string; colors: [PlayerColor, PlayerColor] }> = {
  team_a: { name: 'Team Royal', short: 'Team I', colors: ['red', 'yellow'] },
  team_b: { name: 'Team Crest', short: 'Team II', colors: ['green', 'blue'] },
};

export function getTeamForColor(color: PlayerColor): TeamId {
  return color === 'red' || color === 'yellow' ? 'team_a' : 'team_b';
}

export interface ColorTheme {
  id: PlayerColor;
  label: string;
  houseTitle: string;
  primary: string;
  dark: string;
  light: string;
  mid: string;
  textOnPrimary: string;
  ring: string;
}

export const COLOR_THEMES: Record<PlayerColor, ColorTheme> = {
  red: {
    id: 'red',
    label: 'Ruby',
    houseTitle: 'Crimson Court',
    primary: '#C82E3A',
    dark: '#8C1B24',
    mid: '#E04854',
    light: '#F9E4E6',
    textOnPrimary: '#FFFFFF',
    ring: '#FF8A93',
  },
  green: {
    id: 'green',
    label: 'Emerald',
    houseTitle: 'Verdant Keep',
    primary: '#1D7D52',
    dark: '#115235',
    mid: '#2CA06C',
    light: '#E1F3EA',
    textOnPrimary: '#FFFFFF',
    ring: '#7CE0B0',
  },
  yellow: {
    id: 'yellow',
    label: 'Amber',
    houseTitle: 'Golden Spire',
    primary: '#D19415',
    dark: '#8F6308',
    mid: '#E8B032',
    light: '#FBF1D7',
    textOnPrimary: '#1F130D',
    ring: '#FCE08A',
  },
  blue: {
    id: 'blue',
    label: 'Sapphire',
    houseTitle: 'Azure Bastion',
    primary: '#1C5CA6',
    dark: '#113B6C',
    mid: '#3279C9',
    light: '#E1ECF8',
    textOnPrimary: '#FFFFFF',
    ring: '#8AC2FF',
  },
};

export const START_OFFSETS: Record<PlayerColor, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

/** Safe squares on the shared 52-cell outer track (4 start squares + 4 star squares) */
export const SAFE_TRACK_INDICES = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);

export const TRACK_LENGTH = 52;
export const HOME_COLUMN_START = 51;
export const FINISH_PROGRESS = 56;
