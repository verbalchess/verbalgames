// The computer's move in four in a row.
//
// It looks ahead a number of moves (the level's depth), scoring the positions at the
// end by who has more chances for a line. It is not a perfect player, on purpose: a
// perfect first player always wins this game, which is no fun to play against.
//
//   easy     looks 2 moves ahead (it takes a win and stops one), and one move in three
//            is any move that doesn't lose at once
//   medium   looks 4 moves ahead
//   hard     looks 8 moves ahead

import { COLUMNS, ROWS, TO_WIN, canPlay, copyBoard, discAt, isFull, lineThrough, play,
         playerToMove, takeBack } from "./rules.js"

export const LEVELS = ["easy", "medium", "hard"]
const DEPTH = { easy : 2, medium : 4, hard : 8 }
const RANDOM_MOVES = { easy : 1 / 3, medium : 0, hard : 0 }

const WIN = 100000
// the middle first: it's usually best, and the search goes faster when good moves come first
const ORDER = [3, 2, 4, 1, 5, 0, 6]

// Every place a line of four could be, as lists of [column, row]
const LINES = []
for (let c = 0; c < COLUMNS; c++)
  for (let r = 0; r < ROWS; r++)
    for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      const endColumn = c + dc * (TO_WIN - 1)
      const endRow = r + dr * (TO_WIN - 1)
      if (endColumn < COLUMNS && endRow >= 0 && endRow < ROWS)
        LINES.push([0, 1, 2, 3].map((k) => [c + dc * k, r + dr * k]))
    }

const WORTH = [0, 1, 8, 40]         // a line with 1, 2 or 3 of one player's discs and none of the other's

// How good the position is for player: more for lines still open to them
function score(board, player) {
  let total = 0
  for (const line of LINES) {
    let mine = 0
    let theirs = 0
    for (const [c, r] of line) {
      const disc = discAt(board, c, r)
      if (disc == player)
        mine++
      else if (disc)
        theirs++
    }
    if (theirs == 0)
      total += WORTH[mine]
    else if (mine == 0)
      total -= WORTH[theirs]
  }
  // a disc in the middle column is in more lines
  for (const disc of board[3])
    total += disc == player ? 3 : -3
  return total
}

// The value of the position for the player to move, looking depth moves ahead
function search(board, depth, alpha, beta) {
  if (isFull(board))
    return 0
  if (depth == 0)
    return score(board, playerToMove(board))
  let best = -Infinity
  for (const column of ORDER) {
    if (!canPlay(board, column))
      continue
    const row = play(board, column)
    // a win sooner counts for more than a win later (and a loss later for less)
    const value = lineThrough(board, column, row) ? WIN + depth : -search(board, depth - 1, -beta, -alpha)
    takeBack(board, column)
    if (value > best)
      best = value
    if (best > alpha)
      alpha = best
    if (alpha >= beta)
      break
  }
  return best
}

// Each open column with its value for the player to move
function valuedMoves(board, depth) {
  const work = copyBoard(board)
  const moves = []
  for (const column of ORDER) {
    if (!canPlay(work, column))
      continue
    const row = play(work, column)
    const value = lineThrough(work, column, row) ? WIN + depth : -search(work, depth - 1, -Infinity, Infinity)
    takeBack(work, column)
    moves.push({ column, value })
  }
  return moves
}

// The column (0 to 6) the computer plays. random: a function like Math.random, so
// the tests can fix what it picks.
export function computerMove(board, level = "medium", random = Math.random) {
  const depth = DEPTH[level] || DEPTH.medium
  const moves = valuedMoves(board, depth)
  if (moves.length == 0)
    return null
  if (random() < (RANDOM_MOVES[level] || 0)) {
    // any move that neither misses a win nor hands over one
    const twoAhead = valuedMoves(board, 2)
    const winning = twoAhead.filter((m) => m.value >= WIN)
    const safe = winning.length ? winning : twoAhead.filter((m) => m.value > -WIN)
    const from = safe.length ? safe : twoAhead
    return from[Math.floor(random() * from.length)].column
  }
  const best = Math.max(...moves.map((m) => m.value))
  // among equal moves, one at random, so two games aren't the same
  const equal = moves.filter((m) => m.value == best)
  return equal[Math.floor(random() * equal.length)].column
}
