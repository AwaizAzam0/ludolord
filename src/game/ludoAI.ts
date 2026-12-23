import {
  countThreateningOpponents,
  getEffectivePawnOwnerIndex,
  getGlobalTrackIndex,
  isSafeGlobalSquare,
} from './ludoEngine';
import { AIDifficulty, GameState, MoveOption } from './types';

/**
 * Scores a legal move for the Master AI policy.
 * Evaluates captures, home entry, escaping immediate threats, safe landings,
 * leaving the yard, advancing furthest progress, and avoiding vulnerable positions.
 */
export function evaluateMoveScore(state: GameState, move: MoveOption): number {
  const player = state.players[getEffectivePawnOwnerIndex(state, state.activePlayerIndex)];
  let score = 0;

  // Finishing a pawn is highest priority (plus grants bonus roll)
  if (move.isFinish) {
    score += 120;
  }

  // Capturing opponent pawns is huge (sets them back and grants bonus roll)
  if (move.captures.length > 0) {
    score += 95 * move.captures.length;
    // Extra bonus if capturing an opponent who is close to their home
    for (const cap of move.captures) {
      const opp = state.players.find((p) => p.color === cap.color);
      const oppPawn = opp?.pawns.find((p) => p.id === cap.pawnId);
      if (oppPawn && oppPawn.progress > 25) {
        score += oppPawn.progress * 0.6;
      }
    }
  }

  // Entering the safe private home column
  if (move.fromProgress <= 50 && move.toProgress >= 51 && !move.isFinish) {
    score += 55;
  }

  // Exiting yard to get more pieces in play
  if (move.isExitYard) {
    const outCount = player.pawns.filter((p) => p.progress >= 0 && p.progress < 56).length;
    score += outCount === 0 ? 110 : 48 - outCount * 6;
  }

  // Escaping immediate danger
  const fromGlobal = getGlobalTrackIndex(player.color, move.fromProgress);
  const toGlobal = getGlobalTrackIndex(player.color, move.toProgress);
  const threatsBefore =
    fromGlobal !== null ? countThreateningOpponents(state, player.color, fromGlobal) : 0;
  const threatsAfter =
    toGlobal !== null ? countThreateningOpponents(state, player.color, toGlobal) : 0;

  if (threatsBefore > 0 && threatsAfter === 0) {
    score += 42 + threatsBefore * 10;
  }
  if (threatsAfter > 0) {
    // Greater penalty for risking a pawn that has traveled far
    const progressRisk = 1 + move.toProgress / 40;
    score -= (22 + threatsAfter * 9) * progressRisk;
  }

  // Landing on a safe star square
  if (move.isSafeLanding && !move.isExitYard && !move.isFinish && move.toProgress <= 50) {
    score += 24;
  }

  // Don't lightly leave a safe square when walking straight into danger
  if (
    fromGlobal !== null &&
    isSafeGlobalSquare(fromGlobal) &&
    threatsAfter > 0 &&
    move.captures.length === 0
  ) {
    score -= 18;
  }

  // Prefer advancing pawns closer to finishing
  score += move.toProgress * 0.45;

  // Prefer moving forward slightly over sitting right on the start square if another piece wants out
  if (move.fromProgress === 0) {
    score += 12;
  }

  return score;
}

/**
 * Picks a legal move for the active AI player according to difficulty policy.
 */
export function chooseAIMove(
  state: GameState,
  difficulty: AIDifficulty,
  rng: () => number = Math.random
): MoveOption | null {
  const moves = state.legalMoves;
  if (moves.length === 0) return null;
  if (moves.length === 1) return moves[0];

  if (difficulty === 'casual') {
    // Casual bot still likes captures, finishes, and leaving yard, with playful noise
    let best = moves[0];
    let bestScore = -Infinity;
    for (const move of moves) {
      let score = evaluateMoveScore(state, move) * 0.35;
      score += rng() * 55;
      if (move.isFinish) score += 40;
      if (move.captures.length > 0) score += 35;
      if (score > bestScore) {
        bestScore = score;
        best = move;
      }
    }
    return best;
  }

  // Master bot picks highest tactical score with tiny tie-breaker noise
  let best = moves[0];
  let bestScore = -Infinity;
  for (const move of moves) {
    const score = evaluateMoveScore(state, move) + rng() * 2;
    if (score > bestScore) {
      bestScore = score;
      best = move;
    }
  }
  return best;
}
