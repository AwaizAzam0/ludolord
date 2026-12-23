import {
  COLOR_THEMES,
  FINISH_PROGRESS,
  GameConfig,
  GameState,
  MoveOption,
  MoveOutcome,
  PawnState,
  PlayerColor,
  PlayerCount,
  PlayerState,
  SAFE_TRACK_INDICES,
  START_OFFSETS,
  TEAM_LABELS,
  TRACK_LENGTH,
  TeamId,
  getTeamForColor,
} from './types';

export function getColorsForCount(count: PlayerCount): PlayerColor[] {
  if (count === 2) return ['red', 'yellow']; // Opposite corners for fair 1v1
  if (count === 3) return ['red', 'green', 'yellow'];
  return ['red', 'green', 'yellow', 'blue'];
}

export function getGlobalTrackIndex(color: PlayerColor, progress: number): number | null {
  if (progress < 0 || progress > 50) return null;
  return (START_OFFSETS[color] + progress) % TRACK_LENGTH;
}

export function isSafeGlobalSquare(globalIndex: number): boolean {
  return SAFE_TRACK_INDICES.has(globalIndex);
}

export function areTeammates(
  state: GameState,
  colorA: PlayerColor,
  colorB: PlayerColor
): boolean {
  if (state.config.mode !== 'team_play') return false;
  if (colorA === colorB) return true;
  const pA = state.players.find((p) => p.color === colorA);
  const pB = state.players.find((p) => p.color === colorB);
  return Boolean(pA?.teamId && pB?.teamId && pA.teamId === pB.teamId);
}

export function getTeammate(state: GameState, player: PlayerState): PlayerState | null {
  if (state.config.mode !== 'team_play' || !player.teamId) return null;
  return (
    state.players.find((p) => p.color !== player.color && p.teamId === player.teamId) ?? null
  );
}

/**
 * Returns the player whose pawns should move during the given player's turn.
 * In Team Play, a player who already finished all 4 pawns rolls & moves their teammate's pawns.
 */
export function getEffectivePawnOwnerIndex(state: GameState, playerIndex: number): number {
  const player = state.players[playerIndex];
  if (!player) return playerIndex;
  if (state.config.mode === 'team_play' && player.finishRank !== null) {
    const mate = getTeammate(state, player);
    if (mate && mate.finishRank === null) {
      return state.players.findIndex((p) => p.color === mate.color);
    }
  }
  return playerIndex;
}

export function createInitialGame(config: GameConfig, nowMs: number = Date.now()): GameState {
  const effectiveCount: PlayerCount = config.mode === 'team_play' ? 4 : config.playerCount;
  const colors = getColorsForCount(effectiveCount);
  const players: PlayerState[] = colors.map((color, idx) => {
    const isTeamMode = config.mode === 'team_play';
    const isHuman =
      config.mode === 'pass_play'
        ? true
        : isTeamMode
          ? config.teamPlayLocal
            ? true
            : idx === 0
          : idx === 0;
    const defaultName =
      config.mode === 'pass_play' || (isTeamMode && config.teamPlayLocal)
        ? `${COLOR_THEMES[color].label}`
        : idx === 0
          ? 'You'
          : `${COLOR_THEMES[color].label} Bot`;
    const pawns: [PawnState, PawnState, PawnState, PawnState] = [
      { id: 0, color, progress: -1 },
      { id: 1, color, progress: -1 },
      { id: 2, color, progress: -1 },
      { id: 3, color, progress: -1 },
    ];
    return {
      color,
      name: config.playerNames?.[color]?.trim() || defaultName,
      kind: isHuman ? 'human' : 'ai',
      teamId: isTeamMode ? getTeamForColor(color) : undefined,
      pawns,
      captures: 0,
      sixesRolled: 0,
      totalRolls: 0,
      finishRank: null,
    };
  });

  return {
    config: { ...config, playerCount: effectiveCount },
    players,
    activePlayerIndex: 0,
    phase: 'await_roll',
    diceValue: null,
    consecutiveSixes: 0,
    legalMoves: [],
    turnNumber: 1,
    rankings: [],
    lastMessage: `${players[0].name} — roll to begin`,
    startedAtMs: nowMs,
    winnerColor: null,
    winnerTeam: null,
    activePawnOwnerColor: players[0].color,
    rollLog: [],
  };
}

export function getActivePlayer(state: GameState): PlayerState {
  return state.players[state.activePlayerIndex];
}

export function hasPlayerFinished(player: PlayerState): boolean {
  return player.pawns.every((p) => p.progress === FINISH_PROGRESS);
}

export function countFinishedPawns(player: PlayerState): number {
  return player.pawns.filter((p) => p.progress === FINISH_PROGRESS).length;
}

export function countActivePawns(player: PlayerState): number {
  return player.pawns.filter((p) => p.progress >= 0 && p.progress < FINISH_PROGRESS).length;
}

export function getTeamFinishedCount(state: GameState, teamId: TeamId): number {
  return state.players
    .filter((p) => p.teamId === teamId)
    .reduce((sum, p) => sum + countFinishedPawns(p), 0);
}

export function getPlayerProgressScore(player: PlayerState): number {
  return player.pawns.reduce((sum, pawn) => {
    if (pawn.progress < 0) return sum;
    return sum + pawn.progress + 1;
  }, 0);
}

/**
 * Computes all legal moves for the given player (or their teammate if assisting in Team Play) and die roll.
 */
export function getLegalMoves(
  state: GameState,
  playerIndex: number,
  diceValue: number
): MoveOption[] {
  if (diceValue < 1 || diceValue > 6) return [];
  const ownerIndex = getEffectivePawnOwnerIndex(state, playerIndex);
  const player = state.players[ownerIndex];
  if (!player || player.finishRank !== null) return [];

  const moves: MoveOption[] = [];

  for (const pawn of player.pawns) {
    if (pawn.progress === FINISH_PROGRESS) continue;

    if (pawn.progress === -1) {
      if (diceValue !== 6) continue;
      const toProgress = 0;
      const globalIdx = getGlobalTrackIndex(player.color, toProgress)!;
      const captures = findCapturesAtGlobal(state, player.color, globalIdx);
      moves.push({
        pawnId: pawn.id,
        fromProgress: -1,
        toProgress,
        isExitYard: true,
        isFinish: false,
        isSafeLanding: isSafeGlobalSquare(globalIdx),
        captures,
        steps: [0],
      });
      continue;
    }

    const toProgress = pawn.progress + diceValue;
    // Exact roll required to enter center home triangle
    if (toProgress > FINISH_PROGRESS) continue;

    const steps: number[] = [];
    for (let s = pawn.progress + 1; s <= toProgress; s++) {
      steps.push(s);
    }

    const globalIdx = getGlobalTrackIndex(player.color, toProgress);
    const isSafeLanding =
      toProgress >= 51 || (globalIdx !== null && isSafeGlobalSquare(globalIdx));
    const captures =
      globalIdx !== null ? findCapturesAtGlobal(state, player.color, globalIdx) : [];

    moves.push({
      pawnId: pawn.id,
      fromProgress: pawn.progress,
      toProgress,
      isExitYard: false,
      isFinish: toProgress === FINISH_PROGRESS,
      isSafeLanding,
      captures,
      steps,
    });
  }

  return moves;
}

function findCapturesAtGlobal(
  state: GameState,
  movingColor: PlayerColor,
  globalIndex: number
): Array<{ color: PlayerColor; pawnId: number }> {
  if (isSafeGlobalSquare(globalIndex)) return [];
  const found: Array<{ color: PlayerColor; pawnId: number }> = [];
  for (const opponent of state.players) {
    if (opponent.color === movingColor) continue;
    // Teammates never capture one another in Team Play
    if (areTeammates(state, movingColor, opponent.color)) continue;
    for (const opPawn of opponent.pawns) {
      if (getGlobalTrackIndex(opponent.color, opPawn.progress) === globalIndex) {
        found.push({ color: opponent.color, pawnId: opPawn.id });
      }
    }
  }
  return found;
}

export function getNextActivePlayerIndex(state: GameState, fromIndex: number): number {
  const n = state.players.length;
  for (let offset = 1; offset <= n; offset++) {
    const candidate = (fromIndex + offset) % n;
    if (state.config.mode === 'team_play') {
      const p = state.players[candidate];
      const mate = getTeammate(state, p);
      // In Team Play, a finished player still takes turns to assist their unfinished teammate
      if (p.finishRank === null || (mate && mate.finishRank === null)) {
        return candidate;
      }
    } else if (state.players[candidate].finishRank === null) {
      return candidate;
    }
  }
  return fromIndex;
}

export function rollDiceValue(rng: () => number = Math.random): number {
  return Math.floor(rng() * 6) + 1;
}

/**
 * Applies a dice roll to the current game state.
 * Handles the classic 3-consecutive-6s forfeit rule and computing legal moves.
 */
export function applyDiceRoll(
  state: GameState,
  diceValue: number
): {
  state: GameState;
  forfeitedByThreeSixes: boolean;
  noLegalMoves: boolean;
} {
  const active = getActivePlayer(state);
  const ownerIdx = getEffectivePawnOwnerIndex(state, state.activePlayerIndex);
  const owner = state.players[ownerIdx];
  const assisting = owner.color !== active.color;

  const nextPlayers = state.players.map((p, idx) => {
    if (idx !== state.activePlayerIndex) return p;
    return {
      ...p,
      totalRolls: p.totalRolls + 1,
      sixesRolled: diceValue === 6 ? p.sixesRolled + 1 : p.sixesRolled,
    };
  });

  const nextSixes = diceValue === 6 ? state.consecutiveSixes + 1 : 0;

  if (nextSixes >= 3) {
    const log = [
      ...state.rollLog.slice(-11),
      { color: active.color, value: diceValue, note: '3×6 forfeit' },
    ];
    return {
      state: {
        ...state,
        players: nextPlayers,
        diceValue,
        consecutiveSixes: 0,
        legalMoves: [],
        phase: 'turn_end',
        activePawnOwnerColor: owner.color,
        lastMessage: `${active.name} rolled three 6s — turn forfeited`,
        rollLog: log,
      },
      forfeitedByThreeSixes: true,
      noLegalMoves: true,
    };
  }

  const legalMoves = getLegalMoves(
    { ...state, players: nextPlayers },
    state.activePlayerIndex,
    diceValue
  );

  if (legalMoves.length === 0) {
    const log = [
      ...state.rollLog.slice(-11),
      { color: active.color, value: diceValue, note: 'no move' },
    ];
    const message =
      diceValue === 6
        ? `${active.name} rolled a 6, no legal moves`
        : `${active.name} rolled ${diceValue} — no moves`;
    return {
      state: {
        ...state,
        players: nextPlayers,
        diceValue,
        consecutiveSixes: nextSixes,
        legalMoves: [],
        phase: 'turn_end',
        activePawnOwnerColor: owner.color,
        lastMessage: message,
        rollLog: log,
      },
      forfeitedByThreeSixes: false,
      noLegalMoves: true,
    };
  }

  const log = [...state.rollLog.slice(-11), { color: active.color, value: diceValue }];
  return {
    state: {
      ...state,
      players: nextPlayers,
      diceValue,
      consecutiveSixes: nextSixes,
      legalMoves,
      phase: 'await_move',
      activePawnOwnerColor: owner.color,
      lastMessage:
        active.kind === 'human'
          ? assisting
            ? `${active.name} rolled ${diceValue} — move ${owner.name}'s token`
            : `${active.name} rolled ${diceValue} — select a token`
          : assisting
            ? `${active.name} rolled ${diceValue} for ${owner.name}`
            : `${active.name} rolled ${diceValue}`,
      rollLog: log,
    },
    forfeitedByThreeSixes: false,
    noLegalMoves: false,
  };
}

/**
 * Applies a chosen legal move for the active player (or assisted teammate in Team Play).
 */
export function applyMove(state: GameState, pawnId: number): MoveOutcome {
  const move = state.legalMoves.find((m) => m.pawnId === pawnId);
  if (!move) {
    throw new Error(`Illegal move for pawnId=${pawnId}`);
  }

  const activeIdx = state.activePlayerIndex;
  const ownerIdx = getEffectivePawnOwnerIndex(state, activeIdx);
  const activeName = state.players[activeIdx].name;

  // Clone players & pawns immutably
  const nextPlayers: PlayerState[] = state.players.map((player) => {
    const pawns = player.pawns.map((pawn) => ({ ...pawn })) as [
      PawnState,
      PawnState,
      PawnState,
      PawnState,
    ];
    return { ...player, pawns };
  });

  // Move owner's pawn (equals active player's pawn unless assisting teammate)
  const rollingPlayer = nextPlayers[activeIdx];
  const movingPlayer = nextPlayers[ownerIdx];
  const assisting = ownerIdx !== activeIdx;
  movingPlayer.pawns[move.pawnId].progress = move.toProgress;

  // Apply captures (credit captures to the player who rolled)
  const captured: Array<{ color: PlayerColor; pawnId: number }> = [];
  for (const cap of move.captures) {
    const targetPlayer = nextPlayers.find((p) => p.color === cap.color);
    if (targetPlayer) {
      targetPlayer.pawns[cap.pawnId].progress = -1;
      captured.push(cap);
    }
  }
  rollingPlayer.captures += captured.length;

  // Check if moving owner just finished all 4 pawns
  let nextRankings = [...state.rankings];
  let playerFinishedNow = false;
  let winnerColor = state.winnerColor;
  let winnerTeam: TeamId | null = state.winnerTeam ?? null;

  if (hasPlayerFinished(movingPlayer) && movingPlayer.finishRank === null) {
    playerFinishedNow = true;
    nextRankings.push(movingPlayer.color);
    movingPlayer.finishRank = nextRankings.length;
    if (winnerColor === null) {
      winnerColor = movingPlayer.color;
    }
  }

  // Determine game over condition
  let gameOverNow = false;
  if (state.config.mode === 'team_play') {
    const teamA = nextPlayers.filter((p) => p.teamId === 'team_a');
    const teamB = nextPlayers.filter((p) => p.teamId === 'team_b');
    const teamADone = teamA.every((p) => p.finishRank !== null);
    const teamBDone = teamB.every((p) => p.finishRank !== null);
    if (teamADone || teamBDone) {
      gameOverNow = true;
      winnerTeam = teamADone ? 'team_a' : 'team_b';
      const losers = teamADone ? teamB : teamA;
      for (const p of losers) {
        if (p.finishRank === null) {
          nextRankings.push(p.color);
          p.finishRank = nextRankings.length;
        }
      }
      winnerColor = (teamADone ? teamA[0] : teamB[0]).color;
    }
  } else {
    const unfinishedPlayers = nextPlayers.filter((p) => p.finishRank === null);
    gameOverNow = unfinishedPlayers.length <= 1;
    if (gameOverNow && unfinishedPlayers.length === 1) {
      const lastPlayer = unfinishedPlayers[0];
      nextRankings.push(lastPlayer.color);
      lastPlayer.finishRank = nextRankings.length;
    }
  }

  // Determine bonus turn: rolled a 6, captured opponent, or brought a pawn home
  const rolledSix = state.diceValue === 6;
  const extraTurn =
    !gameOverNow &&
    (!playerFinishedNow || (state.config.mode === 'team_play' && !gameOverNow)) &&
    (rolledSix || captured.length > 0 || move.isFinish);

  let eventMessage = `${activeName} moved`;
  if (gameOverNow && winnerTeam) {
    eventMessage = `${TEAM_LABELS[winnerTeam].name} wins!`;
  } else if (playerFinishedNow && state.config.mode === 'team_play') {
    eventMessage = `${movingPlayer.name} finished — assisting partner!`;
  } else if (playerFinishedNow) {
    eventMessage = `${movingPlayer.name} crowned #${movingPlayer.finishRank}!`;
  } else if (captured.length > 0 && move.isFinish) {
    eventMessage = `${activeName} captured & scored home! Roll again`;
  } else if (captured.length > 0) {
    eventMessage = `${activeName} sent ${captured.length > 1 ? `${captured.length} tokens` : 'a token'} home! Roll again`;
  } else if (move.isFinish) {
    eventMessage = `${activeName} brought ${assisting ? `${movingPlayer.name}'s token` : 'a token'} home! Roll again`;
  } else if (move.isExitYard) {
    eventMessage = `${activeName} entered play! Roll again`;
  } else if (rolledSix) {
    eventMessage = `${activeName} rolled a 6 — roll again`;
  } else if (move.isSafeLanding) {
    eventMessage = `${activeName} reached a safe star`;
  }

  const nextOwnerIdx = getEffectivePawnOwnerIndex(
    { ...state, players: nextPlayers },
    activeIdx
  );

  const nextState: GameState = {
    ...state,
    players: nextPlayers,
    rankings: nextRankings,
    winnerColor,
    winnerTeam,
    legalMoves: [],
    lastMessage: eventMessage,
    activePawnOwnerColor: nextPlayers[nextOwnerIdx]?.color ?? rollingPlayer.color,
    phase: gameOverNow ? 'turn_end' : extraTurn ? 'await_roll' : 'turn_end',
  };

  if (extraTurn) {
    nextState.diceValue = null;
    nextState.phase = 'await_roll';
  }

  return {
    state: nextState,
    move,
    captured,
    extraTurn,
    playerFinishedNow,
    gameOverNow,
    eventMessage,
  };
}

/**
 * Advances to the next active player's turn after a 'turn_end' beat.
 */
export function advanceTurn(state: GameState): GameState {
  if (state.config.mode === 'team_play') {
    const teamADone = state.players
      .filter((p) => p.teamId === 'team_a')
      .every((p) => p.finishRank !== null);
    const teamBDone = state.players
      .filter((p) => p.teamId === 'team_b')
      .every((p) => p.finishRank !== null);
    if (teamADone || teamBDone) return state;
  } else {
    const unfinished = state.players.filter((p) => p.finishRank === null);
    if (unfinished.length <= 1) return state;
  }

  const nextIdx = getNextActivePlayerIndex(state, state.activePlayerIndex);
  const nextTurnNumber =
    nextIdx <= state.activePlayerIndex ? state.turnNumber + 1 : state.turnNumber;
  const nextPlayer = state.players[nextIdx];
  const ownerIdx = getEffectivePawnOwnerIndex(state, nextIdx);
  const ownerPlayer = state.players[ownerIdx];
  const assisting = ownerIdx !== nextIdx;

  return {
    ...state,
    activePlayerIndex: nextIdx,
    activePawnOwnerColor: ownerPlayer.color,
    turnNumber: nextTurnNumber,
    diceValue: null,
    consecutiveSixes: 0,
    legalMoves: [],
    phase: 'await_roll',
    lastMessage: assisting
      ? nextPlayer.name === 'You'
        ? `Your turn (helping ${ownerPlayer.name})`
        : `${nextPlayer.name} helps ${ownerPlayer.name}`
      : nextPlayer.name === 'You'
        ? 'Your turn'
        : `${nextPlayer.name}'s turn`,
  };
}

/**
 * Checks if any opponent pawn (excluding teammates in Team Play) can capture at `globalIndex` within 1..6 steps.
 */
export function countThreateningOpponents(
  state: GameState,
  ownColor: PlayerColor,
  targetGlobalIndex: number
): number {
  if (isSafeGlobalSquare(targetGlobalIndex)) return 0;
  let threats = 0;
  for (const player of state.players) {
    if (player.color === ownColor) continue;
    if (areTeammates(state, ownColor, player.color)) continue;
    for (const pawn of player.pawns) {
      const opGlobal = getGlobalTrackIndex(player.color, pawn.progress);
      if (opGlobal === null) continue;
      const dist = (targetGlobalIndex - opGlobal + TRACK_LENGTH) % TRACK_LENGTH;
      if (dist >= 1 && dist <= 6) {
        threats += 1;
      }
    }
  }
  return threats;
}
