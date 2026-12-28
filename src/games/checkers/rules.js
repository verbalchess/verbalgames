// American checkers (English draughts): the rules, and nothing about the screen or the voice.
//
// The 32 dark squares are numbered the way checkers books number them:
//
//        1   2   3   4          Black starts on 1 to 12, at the top here, and moves down.
//      5   6   7   8            White starts on 21 to 32 and moves up.
//        9  10  11  12          Black moves first.
//     13  14  15  16
//       17  18  19  20
//     21  22  23  24
//       25  26  27  28
//     29  30  31  32
//
// A position is { board, turn }: board[1..32] is EMPTY, a man or a king of either side
// (board[0] isn't used), and turn is BLACK or WHITE.
//
// The rules as the American Checker Federation plays them:
//   - a man moves one square diagonally forward; a king one square diagonally either way
//   - a jump must be taken when there is one (any of them: not necessarily the longest)
//   - a jump goes on with the same piece for as long as it can jump again
//   - a man that reaches the far row is crowned, and its move ends there
//   - the side with no move loses (no pieces left, or all of them blocked)
//   - a draw: 40 moves each with no capture and no crowning, or the same position 3 times

export const EMPTY = 0
export const BLACK = 1, WHITE = 2                // a side, and that side's man
export const BLACK_KING = 3, WHITE_KING = 4
export const SQUARES = 32
export const QUIET_MOVES_FOR_A_DRAW = 80         // 40 by each side

export const sideOf = (piece) => piece == EMPTY ? 0 : (piece == BLACK || piece == BLACK_KING ? BLACK : WHITE)
export const isKing = (piece) => piece == BLACK_KING || piece == WHITE_KING
export const otherSide = (side) => side == BLACK ? WHITE : BLACK

// ---- where the squares are: row 0 is the top (Black's back row), column 0 the left

export function rowOf(square) { return Math.floor((square - 1) / 4) }
export function columnOf(square) {
  const row = rowOf(square), k = (square - 1) % 4
  return row % 2 == 0 ? 2 * k + 1 : 2 * k
}
export function squareAt(row, column) {
  if (row < 0 || row > 7 || column < 0 || column > 7 || (row + column) % 2 == 0)
    return 0                                     // off the board, or a light square
  return row * 4 + Math.floor(column / 2) + 1
}

// The four diagonal directions: 0 and 1 go down the board (Black's forward), 2 and 3 up.
const DIRECTIONS = [[1, -1], [1, 1], [-1, -1], [-1, 1]]
// NEXT[square][direction]: the square one step that way, and JUMP: two steps (0: none)
const NEXT = [null], JUMP = [null]
for (let square = 1; square <= SQUARES; square++) {
  const row = rowOf(square), column = columnOf(square)
  NEXT.push(DIRECTIONS.map(([dr, dc]) => squareAt(row + dr, column + dc)))
  JUMP.push(DIRECTIONS.map(([dr, dc]) => squareAt(row + 2 * dr, column + 2 * dc)))
}
function directionsFor(piece) {
  if (piece == BLACK) return [0, 1]
  if (piece == WHITE) return [2, 3]
  return [0, 1, 2, 3]
}
const crownsOn = (piece, square) => (piece == BLACK && square >= 29) || (piece == WHITE && square <= 4)

// ---- positions

export function startPosition() {
  const board = new Array(SQUARES + 1).fill(EMPTY)
  for (let square = 1; square <= 12; square++) board[square] = BLACK
  for (let square = 21; square <= 32; square++) board[square] = WHITE
  return { board, turn : BLACK }
}

// For tests and examples: positionFrom({ black : [1, 2], blackKings : [10], white : [30], whiteKings : [] }, BLACK)
export function positionFrom(pieces, turn) {
  const board = new Array(SQUARES + 1).fill(EMPTY)
  for (const square of pieces.black || []) board[square] = BLACK
  for (const square of pieces.white || []) board[square] = WHITE
  for (const square of pieces.blackKings || []) board[square] = BLACK_KING
  for (const square of pieces.whiteKings || []) board[square] = WHITE_KING
  return { board, turn }
}

export function positionKey(position) {
  return position.board.join("") + position.turn
}

export function count(position) {
  const total = { [BLACK] : { men : 0, kings : 0 }, [WHITE] : { men : 0, kings : 0 } }
  for (let square = 1; square <= SQUARES; square++) {
    const piece = position.board[square]
    if (piece != EMPTY)
      total[sideOf(piece)][isKing(piece) ? "kings" : "men"]++
  }
  return total
}

// ---- moves
//
// A move is { from, to, path, captured, crowns }:
//   path      the squares the piece lands on, in order (one for a plain move, more for a
//             jump that goes on); to is the last of them
//   captured  the squares of the pieces jumped, in order (empty for a plain move)
//   crowns    the piece becomes a king

function jumpsFrom(board, piece, start, from, path, captured, found) {
  const side = sideOf(piece)
  let further = false
  for (const d of directionsFor(piece)) {
    const over = NEXT[from][d], land = JUMP[from][d]
    if (!over || !land)
      continue
    const jumped = board[over]
    if (jumped == EMPTY || sideOf(jumped) == side || captured.includes(over))
      continue
    // the piece's own first square is empty once it has left it
    if (board[land] != EMPTY && land != start)
      continue
    further = true
    const newPath = [...path, land], newCaptured = [...captured, over]
    // crowned: the move ends there
    if (crownsOn(piece, land))
      found.push({ from : start, to : land, path : newPath, captured : newCaptured, crowns : true })
    else
      jumpsFrom(board, piece, start, land, newPath, newCaptured, found)
  }
  if (!further && path.length > 0)
    found.push({ from : start, to : from, path, captured, crowns : false })
}

// Every legal move for the side to move. If there is a jump, only the jumps.
export function legalMoves(position) {
  const { board, turn } = position
  const jumps = []
  for (let square = 1; square <= SQUARES; square++)
    if (sideOf(board[square]) == turn)
      jumpsFrom(board, board[square], square, square, [], [], jumps)
  if (jumps.length > 0)
    return jumps
  const moves = []
  for (let square = 1; square <= SQUARES; square++) {
    const piece = board[square]
    if (sideOf(piece) != turn)
      continue
    for (const d of directionsFor(piece)) {
      const to = NEXT[square][d]
      if (to && board[to] == EMPTY)
        moves.push({ from : square, to, path : [to], captured : [], crowns : crownsOn(piece, to) })
    }
  }
  return moves
}

// The position after the move (a new one: the old one isn't changed)
export function play(position, move) {
  const board = position.board.slice()
  const piece = board[move.from]
  board[move.from] = EMPTY
  for (const square of move.captured)
    board[square] = EMPTY
  board[move.to] = move.crowns ? (piece == BLACK ? BLACK_KING : WHITE_KING) : piece
  return { board, turn : otherSide(position.turn) }
}

export const sameMove = (a, b) => a.from == b.from && a.path.length == b.path.length && a.path.every((s, i) => s == b.path[i])

// "11-15" for a plain move, "15x22x29" for a jump: as checkers books write them
export function notation(move) {
  return move.captured.length == 0 ? move.from + "-" + move.to : [move.from, ...move.path].join("x")
}

// ---- a whole game: the moves played, and how it stands

export function newGame(start = startPosition()) {
  return { start, moves : [] }
}

// The positions of a game, from the start to now
export function positionsOf(game) {
  const positions = [game.start]
  for (const move of game.moves)
    positions.push(play(positions[positions.length - 1], move))
  return positions
}

// How the game stands: { over : false } or { over : true, winner : BLACK | WHITE | 0, why }
// why: "no pieces", "no moves", "quiet" (40 moves each with no capture or crowning), "repeated"
export function standing(game) {
  const positions = positionsOf(game)
  const now = positions[positions.length - 1]
  if (legalMoves(now).length == 0) {
    const left = count(now)[now.turn]
    return { over : true, winner : otherSide(now.turn), why : left.men + left.kings == 0 ? "no pieces" : "no moves" }
  }
  let quiet = 0
  for (let i = game.moves.length - 1; i >= 0 && game.moves[i].captured.length == 0 && !game.moves[i].crowns; i--)
    quiet++
  if (quiet >= QUIET_MOVES_FOR_A_DRAW)
    return { over : true, winner : 0, why : "quiet" }
  const key = positionKey(now)
  if (positions.filter((p) => positionKey(p) == key).length >= 3)
    return { over : true, winner : 0, why : "repeated" }
  return { over : false }
}
