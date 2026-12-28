// node --test tests/
// Every "how to play" lesson must be possible: its position is legal, and the move it
// asks for is one the rules allow.
import test from "node:test"
import assert from "node:assert/strict"

import { STEPS as FOUR } from "../src/games/fourinarow/lessons.js"
import { boardFromMoves, canPlay, playerToMove } from "../src/games/fourinarow/rules.js"
import { STEPS as CHECKERS } from "../src/games/checkers/lessons.js"
import { positionFrom as checkersPosition, legalMoves, BLACK } from "../src/games/checkers/rules.js"
import { STEPS as BACKGAMMON } from "../src/games/backgammon/lessons.js"
import { positionFrom, legalPlays, nextSteps } from "../src/games/backgammon/rules.js"

test("four in a row: each lesson asks for a column that can be played, on the player's turn", () => {
  for (const [i, step] of FOUR.entries()) {
    const board = boardFromMoves(step.moves)
    assert.equal(playerToMove(board), 1, "step " + (i + 1) + ": it must be the player's turn")
    if (step.want)
      assert.ok([0, 1, 2, 3, 4, 5, 6].some((column) => canPlay(board, column) && step.want(column)), "step " + (i + 1))
  }
})

test("checkers: each lesson asks for a legal move", () => {
  for (const [i, step] of CHECKERS.entries()) {
    const moves = legalMoves(checkersPosition(step.pieces, BLACK))
    assert.ok(moves.length > 0, "step " + (i + 1) + " has no move")
    if (step.want)
      assert.ok(moves.some(step.want), "step " + (i + 1))
  }
})

test("backgammon: fifteen checkers a side, and each lesson asks for a step the dice allow", () => {
  let plays = null, made = []
  for (const [i, step] of BACKGAMMON.entries()) {
    if (!step.keep) {
      const position = positionFrom(step.mine, step.theirs, 0)
      for (const side of [0, 1])
        assert.equal(position.men[side].reduce((a, b) => a + b, 0), 15, "step " + (i + 1) + ", side " + side)
      plays = step.roll ? legalPlays(position, step.roll) : null
      made = []
    }
    if (step.want) {
      const wanted = nextSteps(plays, made).filter(step.want)
      assert.ok(wanted.length > 0, "step " + (i + 1) + " asks for a step that can't be made")
      made = [...made, wanted[0]]
    }
  }
})
