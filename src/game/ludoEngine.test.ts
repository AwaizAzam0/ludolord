import test from 'node:test';
import assert from 'node:assert/strict';
import { HOME_COLUMNS, OUTER_TRACK, getPawnBoardPoint } from './boardLayout';
import {
  advanceTurn,
  applyDiceRoll,
  applyMove,
  createInitialGame,
  getColorsForCount,
  getGlobalTrackIndex,
  getLegalMoves,
  isSafeGlobalSquare,
} from './ludoEngine';
import { chooseAIMove } from './ludoAI';
import { FINISH_PROGRESS, SAFE_TRACK_INDICES, START_OFFSETS, TRACK_LENGTH } from './types';
import { parseSpokenDiceValue } from './voiceDice';

test('board outer track forms a continuous 52-cell orthogonal loop', () => {
  assert.equal(OUTER_TRACK.length, TRACK_LENGTH);
  const seen = new Set<string>();
  for (let i = 0; i < TRACK_LENGTH; i++) {
    const a = OUTER_TRACK[i];
    const b = OUTER_TRACK[(i + 1) % TRACK_LENGTH];
    const key = `${a.col},${a.row}`;
    assert.equal(seen.has(key), false, `Duplicate track square at ${key}`);
    seen.add(key);
    const dx = Math.abs(a.col - b.col);
    const dy = Math.abs(a.row - b.row);
    const isInnerCorner = i === 4 || i === 17 || i === 30 || i === 43;
    if (isInnerCorner) {
      assert.equal(dx, 1, `Inner corner ${i}->${i + 1} dx should be 1`);
      assert.equal(dy, 1, `Inner corner ${i}->${i + 1} dy should be 1`);
    } else {
      assert.equal(dx + dy, 1, `Track step ${i}->${(i + 1) % TRACK_LENGTH} is not orthogonal adjacent`);
    }
  }
});

test('each home column connects directly from progress 50 to center finish', () => {
  for (const color of ['red', 'green', 'yellow', 'blue'] as const) {
    const entryGlobal = (START_OFFSETS[color] + 50) % TRACK_LENGTH;
    const entryCell = OUTER_TRACK[entryGlobal];
    const col = HOME_COLUMNS[color];
    assert.equal(col.length, 5);
    const d0 = Math.abs(entryCell.col - col[0].col) + Math.abs(entryCell.row - col[0].row);
    assert.equal(d0, 1, `${color} home column does not attach to progress 50`);
    for (let i = 0; i < col.length - 1; i++) {
      const d = Math.abs(col[i].col - col[i + 1].col) + Math.abs(col[i].row - col[i + 1].row);
      assert.equal(d, 1, `${color} home column step ${i} is not adjacent`);
    }
    const centerPoint = getPawnBoardPoint(color, 0, FINISH_PROGRESS);
    assert.ok(centerPoint.x >= 6 && centerPoint.x <= 9);
    assert.ok(centerPoint.y >= 6 && centerPoint.y <= 9);
  }
});

test('initial player selection matches classic seat counts', () => {
  assert.deepEqual(getColorsForCount(2), ['red', 'yellow']);
  assert.deepEqual(getColorsForCount(3), ['red', 'green', 'yellow']);
  assert.deepEqual(getColorsForCount(4), ['red', 'green', 'yellow', 'blue']);
});

test('pawn in yard requires rolling a 6 to enter play', () => {
  const game = createInitialGame({
    playerCount: 4,
    mode: 'vs_ai',
    difficulty: 'master',
    autoMoveSingle: true,
  });

  for (const roll of [1, 2, 3, 4, 5]) {
    const moves = getLegalMoves(game, 0, roll);
    assert.equal(moves.length, 0);
  }
  const sixMoves = getLegalMoves(game, 0, 6);
  assert.equal(sixMoves.length, 4);
  assert.equal(sixMoves[0].isExitYard, true);
  assert.equal(sixMoves[0].toProgress, 0);
});

test('three consecutive sixes forfeit the turn', () => {
  let state = createInitialGame({
    playerCount: 2,
    mode: 'pass_play',
    difficulty: 'master',
    autoMoveSingle: false,
  });
  state.players[0].pawns[0].progress = 1;

  const r1 = applyDiceRoll(state, 6);
  assert.equal(r1.forfeitedByThreeSixes, false);
  const m1 = applyMove(r1.state, 0);
  assert.equal(m1.extraTurn, true);

  const r2 = applyDiceRoll(m1.state, 6);
  assert.equal(r2.forfeitedByThreeSixes, false);
  const m2 = applyMove(r2.state, 0);
  assert.equal(m2.extraTurn, true);

  const r3 = applyDiceRoll(m2.state, 6);
  assert.equal(r3.forfeitedByThreeSixes, true);
  assert.equal(r3.state.consecutiveSixes, 0);
  assert.equal(r3.state.phase, 'turn_end');
  assert.equal(r3.state.legalMoves.length, 0);
});

test('capture sends opponent back to yard and grants bonus turn on non-safe square', () => {
  const state = createInitialGame({
    playerCount: 2,
    mode: 'pass_play',
    difficulty: 'master',
    autoMoveSingle: false,
  });
  // Place Red at progress 4 (global 4, non-safe)
  // Place Yellow so global index is 7 -> Yellow startOffset=26, progress = (7 - 26 + 52) % 52 = 33
  state.players[0].pawns[0].progress = 4;
  state.players[1].pawns[0].progress = 33;
  assert.equal(getGlobalTrackIndex('yellow', 33), 7);
  assert.equal(isSafeGlobalSquare(7), false);

  const rolled = applyDiceRoll(state, 3);
  assert.equal(rolled.noLegalMoves, false);
  const outcome = applyMove(rolled.state, 0);
  assert.equal(outcome.captured.length, 1);
  assert.equal(outcome.captured[0].color, 'yellow');
  assert.equal(outcome.state.players[1].pawns[0].progress, -1);
  assert.equal(outcome.state.players[0].captures, 1);
  assert.equal(outcome.extraTurn, true);
  assert.equal(outcome.state.activePlayerIndex, 0);
});

test('safe squares protect pawns from capture', () => {
  const state = createInitialGame({
    playerCount: 2,
    mode: 'pass_play',
    difficulty: 'master',
    autoMoveSingle: false,
  });
  // Global index 8 is a safe star square
  assert.equal(SAFE_TRACK_INDICES.has(8), true);
  state.players[0].pawns[0].progress = 5; // +3 -> global 8
  const yellowProgressAt8 = (8 - START_OFFSETS.yellow + TRACK_LENGTH) % TRACK_LENGTH;
  state.players[1].pawns[0].progress = yellowProgressAt8;

  const rolled = applyDiceRoll(state, 3);
  const outcome = applyMove(rolled.state, 0);
  assert.equal(outcome.captured.length, 0);
  assert.equal(outcome.state.players[1].pawns[0].progress, yellowProgressAt8);
  assert.equal(outcome.extraTurn, false);
});

test('exact roll required to finish home column and completing all pawns wins', () => {
  const state = createInitialGame({
    playerCount: 2,
    mode: 'vs_ai',
    difficulty: 'master',
    autoMoveSingle: false,
  });
  state.players[0].pawns[0].progress = FINISH_PROGRESS;
  state.players[0].pawns[1].progress = FINISH_PROGRESS;
  state.players[0].pawns[2].progress = FINISH_PROGRESS;
  state.players[0].pawns[3].progress = 54; // Needs exactly 2 to finish

  // Overshooting by 3 is illegal
  assert.equal(getLegalMoves(state, 0, 3).length, 0);

  // Exact roll 2 wins the game immediately (2-player game ends when 1 finishes)
  const rolled = applyDiceRoll(state, 2);
  const outcome = applyMove(rolled.state, 3);
  assert.equal(outcome.playerFinishedNow, true);
  assert.equal(outcome.gameOverNow, true);
  assert.equal(outcome.state.winnerColor, 'red');
  assert.deepEqual(outcome.state.rankings, ['red', 'yellow']);
});

test('advanceTurn skips players who have already finished', () => {
  const state = createInitialGame({
    playerCount: 3,
    mode: 'pass_play',
    difficulty: 'master',
    autoMoveSingle: false,
  });
  state.players[1].finishRank = 1; // Green already finished
  state.activePlayerIndex = 0; // Red just ended turn
  const next = advanceTurn(state);
  assert.equal(next.activePlayerIndex, 2); // Should skip Green and move to Yellow
});

test('master AI prioritizes capture and finish over ordinary forward move', () => {
  const state = createInitialGame({
    playerCount: 2,
    mode: 'vs_ai',
    difficulty: 'master',
    autoMoveSingle: false,
  });
  // Pawn 0 can finish with roll 2 (54 -> 56)
  state.players[0].pawns[0].progress = 54;
  // Pawn 1 can make plain move (10 -> 12)
  state.players[0].pawns[1].progress = 10;

  const rolled = applyDiceRoll(state, 2);
  const chosen = chooseAIMove(rolled.state, 'master', () => 0.5);
  assert.ok(chosen);
  assert.equal(chosen.pawnId, 0);
  assert.equal(chosen.isFinish, true);

  // Test capture preference
  const capState = createInitialGame({
    playerCount: 2,
    mode: 'vs_ai',
    difficulty: 'master',
    autoMoveSingle: false,
  });
  capState.players[0].pawns[0].progress = 2; // +2 -> global 4 (capture!)
  capState.players[0].pawns[1].progress = 12; // +2 -> global 14 (plain)
  capState.players[1].pawns[0].progress = (4 - START_OFFSETS.yellow + TRACK_LENGTH) % TRACK_LENGTH;

  const capRolled = applyDiceRoll(capState, 2);
  const capChosen = chooseAIMove(capRolled.state, 'master', () => 0.5);
  assert.ok(capChosen);
  assert.equal(capChosen.pawnId, 0);
  assert.equal(capChosen.captures.length, 1);
});

test('team play prevents friendly captures between opposite corner teammates', () => {
  const state = createInitialGame({
    playerCount: 4,
    mode: 'team_play',
    teamPlayLocal: true,
    difficulty: 'master',
    autoMoveSingle: false,
  });
  // Red (index 0, team_a) & Yellow (index 2, team_a) are allies
  assert.equal(state.players[0].teamId, 'team_a');
  assert.equal(state.players[2].teamId, 'team_a');
  assert.equal(state.players[1].teamId, 'team_b');
  assert.equal(state.players[3].teamId, 'team_b');

  // Put Red at progress 4 (+3 -> global 7, non-safe)
  // Put Yellow at global 7 (progress = (7 - 26 + 52) % 52 = 33)
  state.players[0].pawns[0].progress = 4;
  state.players[2].pawns[0].progress = 33;
  assert.equal(getGlobalTrackIndex('yellow', 33), 7);

  const rolled = applyDiceRoll(state, 3);
  const outcome = applyMove(rolled.state, 0);
  assert.equal(outcome.captured.length, 0);
  assert.equal(outcome.state.players[2].pawns[0].progress, 33);
  assert.equal(outcome.extraTurn, false);
});

test('team play lets finished player move teammate pawns and wins only when both finish', () => {
  const state = createInitialGame({
    playerCount: 4,
    mode: 'team_play',
    teamPlayLocal: true,
    difficulty: 'master',
    autoMoveSingle: false,
  });
  // Finish all of Red's pawns and 3 of Yellow's pawns
  state.players[0].pawns.forEach((p) => {
    p.progress = FINISH_PROGRESS;
  });
  state.players[0].finishRank = 1;
  state.players[2].pawns[0].progress = FINISH_PROGRESS;
  state.players[2].pawns[1].progress = FINISH_PROGRESS;
  state.players[2].pawns[2].progress = FINISH_PROGRESS;
  state.players[2].pawns[3].progress = 54; // Needs 2 to finish

  // Active turn belongs to Red (already finished) -> should move Yellow's pawn 3
  state.activePlayerIndex = 0;
  const rolled = applyDiceRoll(state, 2);
  assert.equal(rolled.state.activePawnOwnerColor, 'yellow');
  assert.equal(rolled.state.legalMoves.length, 1);
  assert.equal(rolled.state.legalMoves[0].pawnId, 3);

  const outcome = applyMove(rolled.state, 3);
  assert.equal(outcome.gameOverNow, true);
  assert.equal(outcome.state.winnerTeam, 'team_a');
});

test('parseSpokenDiceValue recognizes digits, number words, phrases, and homophones', () => {
  assert.equal(parseSpokenDiceValue('six'), 6);
  assert.equal(parseSpokenDiceValue('SIX!'), 6);
  assert.equal(parseSpokenDiceValue('6'), 6);
  assert.equal(parseSpokenDiceValue('please roll six'), 6);
  assert.equal(parseSpokenDiceValue('one'), 1);
  assert.equal(parseSpokenDiceValue('2'), 2);
  assert.equal(parseSpokenDiceValue('two'), 2);
  assert.equal(parseSpokenDiceValue('three'), 3);
  assert.equal(parseSpokenDiceValue('four'), 4);
  assert.equal(parseSpokenDiceValue('five'), 5);
  assert.equal(parseSpokenDiceValue('roll to six'), 6);
  assert.equal(parseSpokenDiceValue('for'), 4);
  assert.equal(parseSpokenDiceValue('to'), 2);
  assert.equal(parseSpokenDiceValue('go for it'), null);
  assert.equal(parseSpokenDiceValue('hello board'), null);
});


