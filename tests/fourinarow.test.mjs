// node --test tests/
import test from "node:test"
import assert from "node:assert/strict"
import { boardFromMoves, canPlay, isFull, lineDirection, lineThrough, newBoard, openColumns,
         play, playerToMove } from "../src/games/fourinarow/rules.js"
import { LEVELS, computerMove } from "../src/games/fourinarow/computer.js"

test("discs stack, and the players take turns", () => {
  const board = newBoard()
  assert.equal(playerToMove(board), 1)
  assert.equal(play(board, 3), 0)
  assert.equal(playerToMove(board), 2)
  assert.equal(play(board, 3), 1)
  assert.deepEqual(board[3], [1, 2])
})

test("a full column can't be played", () => {
  const board = boardFromMoves([0, 0, 0, 0, 0, 0])
  assert.equal(canPlay(board, 0), false)
  assert.equal(canPlay(board, 1), true)
  assert.equal(canPlay(board, 7), false)
  assert.deepEqual(openColumns(board), [1, 2, 3, 4, 5, 6])
})

test("four across, up and on both diagonals", () => {
  let board = boardFromMoves([0, 0, 1, 1, 2, 2, 3])
  assert.equal(lineDirection(lineThrough(board, 3, 0)), "across")
  assert.equal(lineThrough(board, 2, 1), null)

  board = boardFromMoves([4, 0, 4, 0, 4, 0, 4])
  assert.equal(lineDirection(lineThrough(board, 4, 3)), "up")

  // 1 at (0,0) (1,1) (2,2) (3,3)
  board = boardFromMoves([0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3])
  assert.deepEqual(lineThrough(board, 3, 3), [[0, 0], [1, 1], [2, 2], [3, 3]])
  assert.equal(lineDirection(lineThrough(board, 3, 3)), "diagonal")

  // the other way: 1 at (6,0) (5,1) (4,2) (3,3)
  board = boardFromMoves([6, 5, 5, 4, 4, 3, 4, 3, 3, 0, 3])
  assert.equal(lineThrough(board, 3, 3).length, 4)
})

test("a line found from a disc in its middle", () => {
  const board = boardFromMoves([0, 0, 1, 1, 3, 3, 2])
  assert.equal(lineThrough(board, 2, 0).length, 4)
})

test("the computer takes a win", () => {
  const board = boardFromMoves([0, 1, 0, 1, 6, 1])          // 2 has three in column 1; 1 to move
  play(board, 6)                                             // now 2 to move
  for (const level of LEVELS)
    assert.equal(computerMove(board, level, () => 0.99), 1, level)
})

test("the computer stops a win", () => {
  const board = boardFromMoves([4, 4, 5, 5, 6])              // 1 has 4,5,6 on the bottom; 2 to move
  for (const level of LEVELS)
    assert.equal(computerMove(board, level, () => 0.99), 3, level)
})

test("easy doesn't hand over a win, even on its random moves", () => {
  const board = boardFromMoves([0, 6, 0, 6, 0])              // 1 has three in column 0
  for (let i = 0; i < 20; i++)
    assert.equal(computerMove(board, "easy", () => i / 20), 0)
})

test("hard beats easy, and every game ends properly", () => {
  let hardWins = 0
  for (let game = 0; game < 6; game++) {
    const board = newBoard()
    const hardPlays = game % 2 == 0 ? 1 : 2
    let seed = game + 1
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    let winner = 0
    while (!winner && !isFull(board)) {
      const player = playerToMove(board)
      const column = computerMove(board, player == hardPlays ? "hard" : "easy", random)
      assert.ok(canPlay(board, column))
      const row = play(board, column)
      if (lineThrough(board, column, row))
        winner = player
    }
    if (winner == hardPlays)
      hardWins++
  }
  assert.ok(hardWins >= 5, "hard won " + hardWins + " of 6")
})

test("hard answers in good time", () => {
  const started = Date.now()
  computerMove(newBoard(), "hard")
  computerMove(boardFromMoves([3, 3, 2, 4]), "hard")
  assert.ok(Date.now() - started < 3000, (Date.now() - started) + " ms")
})
