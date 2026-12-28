// The computer's move in checkers.
//
// It looks ahead a number of moves and judges the positions at the end by counting:
// men, kings (worth a man and a half and a bit), how far the men have come, and who
// holds the back row and the middle. Where a jump is waiting it looks further, since a
// position in the middle of an exchange can't be judged by counting.
//
//   easy     looks 2 moves ahead, and one move in three is any move that doesn't lose a piece at once
//   medium   looks 6 moves ahead
//   hard     looks as far as it can in about a second (10 moves or so, more in an endgame)
//
// It has no opening book and no endgame tables, so a strong tournament player will beat
// it. For that, a dedicated checkers engine would go behind the same computerMove().

import { BLACK, WHITE, BLACK_KING, WHITE_KING, EMPTY, SQUARES, legalMoves, play, rowOf, columnOf,
         otherSide } from "./rules.js"

export const LEVELS = ["easy", "medium", "hard"]
const DEPTH = { easy : 2, medium : 6, hard : 24 }
const TIME = { easy : 0, medium : 0, hard : 900 }          // milliseconds; 0: the depth decides
const RANDOM_MOVES = { easy : 1 / 3, medium : 0, hard : 0 }

const WIN = 1000000
const MAN = 100, KING = 165

// What a man is worth beyond 100 for standing on each square, for Black (who moves
// down the board); White uses the mirror square. Further forward is better, the back row
// is worth keeping while there is something to guard against, and the edges are a bit worse.
const MAN_PLACE = [0]
const KING_PLACE = [0]
for (let square = 1; square <= SQUARES; square++) {
  const row = rowOf(square), column = columnOf(square)
  const middle = column >= 2 && column <= 5
  MAN_PLACE.push(row * 3 + (row == 0 ? 9 : 0) + (middle ? 2 : 0))
  KING_PLACE.push((row >= 2 && row <= 5 && middle) ? 8 : (row == 0 || row == 7 || column == 0 || column == 7) ? -4 : 2)
}
const mirror = (square) => SQUARES + 1 - square

// How good the position is for the side to move
function evaluate(position) {
  const board = position.board
  let black = 0, white = 0, blackPieces = 0, whitePieces = 0
  for (let square = 1; square <= SQUARES; square++) {
    switch (board[square]) {
      case BLACK : black += MAN + MAN_PLACE[square]; blackPieces++; break
      case WHITE : white += MAN + MAN_PLACE[mirror(square)]; whitePieces++; break
      case BLACK_KING : black += KING + KING_PLACE[square]; blackPieces++; break
      case WHITE_KING : white += KING + KING_PLACE[square]; whitePieces++; break
    }
  }
  let value = black - white
  // ahead in pieces: fewer pieces on the board is better, so it trades down when it can
  if (blackPieces != whitePieces)
    value += (blackPieces - whitePieces) * Math.round(240 / (blackPieces + whitePieces))
  return position.turn == BLACK ? value : -value
}

let deadline = 0, outOfTime = false, nodes = 0, clock = Date.now

// The value of the position for the side to move, looking depth moves ahead
function search(position, depth, alpha, beta, ply) {
  if (deadline && (++nodes & 1023) == 0 && clock() > deadline)
    outOfTime = true
  if (outOfTime)
    return 0
  const moves = legalMoves(position)
  if (moves.length == 0)
    return -WIN + ply                             // no move: lost (sooner is worse)
  if (depth <= 0) {
    // a jump is waiting: look on until it's quiet (but not for ever)
    if (moves[0].captured.length == 0 || depth < -12)
      return evaluate(position)
  }
  // the bigger captures first: the search is faster when good moves come first
  if (moves[0].captured.length > 0)
    moves.sort((a, b) => b.captured.length - a.captured.length)
  let best = -Infinity
  for (const move of moves) {
    const value = -search(play(position, move), depth - 1, -beta, -alpha, ply + 1)
    if (value > best)
      best = value
    if (best > alpha)
      alpha = best
    if (alpha >= beta)
      break
  }
  return best
}

// Each legal move with its value for the side to move, the best first. Moves more than
// margin worse than the best only get "no better than this" (enough to rank them last).
// moves: in the order to try them (the best of a shallower look first makes it faster).
// null if the time ran out.
function valuedMoves(position, moves, depth, margin) {
  const valued = []
  let best = -Infinity
  for (const move of moves) {
    const value = -search(play(position, move), depth - 1, -Infinity, -(best - margin - 1), 1)
    if (outOfTime)
      return null
    valued.push({ move, value })
    if (value > best)
      best = value
  }
  return valued.sort((a, b) => b.value - a.value)
}

// The move the computer plays in position (null if it has none).
// random: a function like Math.random, so the tests can fix what it picks.
// now: a clock like Date.now, for the same reason.
export function computerMove(position, level = "medium", random = Math.random, now = Date.now) {
  let moves = legalMoves(position)
  if (moves.length == 0)
    return null
  if (moves.length == 1)
    return moves[0]
  outOfTime = false
  deadline = 0
  clock = now

  if (random() < (RANDOM_MOVES[level] || 0)) {
    // any move that isn't much worse, a couple of moves on, than the best one
    const valued = valuedMoves(position, moves, 2, 60)
    const fine = valued.filter((m) => m.value >= valued[0].value - 60)
    return fine[Math.floor(random() * fine.length)].move
  }

  const limit = TIME[level] || 0
  const deepest = DEPTH[level] || DEPTH.medium
  const tie = level == "hard" ? 0 : 4               // moves this close to the best count as equal
  const started = now()
  let chosen = null
  // with a time limit: deeper and deeper, keeping the last look that was finished
  for (let depth = limit ? 2 : deepest; depth <= deepest; depth += 2) {
    deadline = limit && chosen ? started + limit : 0      // (the first look always finishes)
    const valued = valuedMoves(position, moves, depth, tie)
    if (!valued)
      break
    chosen = valued
    moves = valued.map((m) => m.move)
    if (Math.abs(valued[0].value) > WIN - 1000)     // a forced win or loss: no need to look further
      break
    if (limit && now() - started > limit / 3)       // the next look wouldn't finish in time
      break
  }
  deadline = 0
  // among moves as good as the best, one at random, so two games aren't the same
  // (a forced win: the quickest one, with no choosing)
  const close = Math.abs(chosen[0].value) > WIN - 1000 ? 0 : tie
  const best = chosen.filter((m) => m.value >= chosen[0].value - close)
  return best[Math.floor(random() * best.length)].move
}
