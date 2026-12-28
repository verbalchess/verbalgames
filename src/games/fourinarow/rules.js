// Four in a row: the rules, and nothing about the screen or the voice.
//
// The board is 7 columns by 6 rows. A position is an array of 7 columns, each an
// array of the discs in it from the bottom up: 1 (the first player) or 2.
// Columns are numbered 0 to 6 here, and 1 to 7 for the player.

export const COLUMNS = 7
export const ROWS = 6
export const TO_WIN = 4

export function newBoard() {
  return Array.from({ length : COLUMNS }, () => [])
}

export function copyBoard(board) {
  return board.map((column) => column.slice())
}

export function discCount(board) {
  return board.reduce((sum, column) => sum + column.length, 0)
}

// 1 or 2: whose turn it is
export function playerToMove(board) {
  return discCount(board) % 2 == 0 ? 1 : 2
}

export function canPlay(board, column) {
  return Number.isInteger(column) && column >= 0 && column < COLUMNS && board[column].length < ROWS
}

export function openColumns(board) {
  const open = []
  for (let c = 0; c < COLUMNS; c++)
    if (board[c].length < ROWS)
      open.push(c)
  return open
}

// drops the disc of the player to move, in place; returns the row it landed on (0 = bottom)
export function play(board, column) {
  board[column].push(playerToMove(board))
  return board[column].length - 1
}

export function takeBack(board, column) {
  board[column].pop()
}

export function discAt(board, column, row) {
  if (column < 0 || column >= COLUMNS || row < 0 || row >= ROWS)
    return 0
  return board[column][row] || 0
}

const DIRECTIONS = [[1, 0], [0, 1], [1, 1], [1, -1]]      // across, up, and the two diagonals

// The four (or more) discs in a line through the disc at column, row: a list of
// [column, row], or null. Checked after each move, for the disc just dropped.
export function lineThrough(board, column, row) {
  const player = discAt(board, column, row)
  if (!player)
    return null
  for (const [dc, dr] of DIRECTIONS) {
    const line = [[column, row]]
    for (let k = 1; discAt(board, column + dc * k, row + dr * k) == player; k++)
      line.push([column + dc * k, row + dr * k])
    for (let k = 1; discAt(board, column - dc * k, row - dr * k) == player; k++)
      line.unshift([column - dc * k, row - dr * k])
    if (line.length >= TO_WIN)
      return line
  }
  return null
}

// How the line runs, for saying it: "across", "up" or "diagonal"
export function lineDirection(line) {
  if (line[0][1] == line[1][1])
    return "across"
  if (line[0][0] == line[1][0])
    return "up"
  return "diagonal"
}

export function isFull(board) {
  return discCount(board) == COLUMNS * ROWS
}

// The position after a list of columns played in turn (the game's record)
export function boardFromMoves(moves) {
  const board = newBoard()
  for (const column of moves)
    play(board, column)
  return board
}
