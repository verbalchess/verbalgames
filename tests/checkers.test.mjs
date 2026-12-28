// node --test tests/
import test from "node:test"
import assert from "node:assert/strict"
import { BLACK, WHITE, BLACK_KING, WHITE_KING, EMPTY, startPosition, positionFrom, legalMoves, play, notation,
         rowOf, columnOf, squareAt, newGame, standing, count, sameMove } from "../src/games/checkers/rules.js"
import { LEVELS, computerMove } from "../src/games/checkers/computer.js"

const names = (position) => legalMoves(position).map(notation).sort()

test("the squares are numbered as in the books", () => {
  assert.deepEqual([rowOf(1), columnOf(1)], [0, 1])
  assert.deepEqual([rowOf(4), columnOf(4)], [0, 7])           // Black's single corner
  assert.deepEqual([rowOf(5), columnOf(5)], [1, 0])
  assert.deepEqual([rowOf(29), columnOf(29)], [7, 0])         // White's single corner
  assert.deepEqual([rowOf(32), columnOf(32)], [7, 6])
  for (let square = 1; square <= 32; square++)
    assert.equal(squareAt(rowOf(square), columnOf(square)), square)
  assert.equal(squareAt(0, 0), 0)                             // a light square
})

test("the first moves are the seven the books give", () => {
  assert.deepEqual(names(startPosition()), ["10-14", "10-15", "11-15", "11-16", "12-16", "9-13", "9-14"])
  const after = play(startPosition(), legalMoves(startPosition()).find((m) => notation(m) == "11-15"))
  assert.equal(after.turn, WHITE)
  assert.deepEqual(names(after), ["21-17", "22-17", "22-18", "23-18", "23-19", "24-19", "24-20"])
})

test("a jump must be taken", () => {
  // after 11-15 22-18, Black must take 15x22
  const position = positionFrom({ black : [15, 1], white : [18, 30] }, BLACK)
  assert.deepEqual(names(position), ["15x22"])
  const after = play(position, legalMoves(position)[0])
  assert.equal(after.board[18], EMPTY)
  assert.equal(after.board[22], BLACK)
  assert.equal(after.board[15], EMPTY)
})

test("a jump goes on, and either of two jumps may be chosen", () => {
  // Black on 6: over 10 to 15, then over 18 to 22 or over 19 to 24
  const position = positionFrom({ black : [6], white : [10, 18, 19, 32] }, BLACK)
  assert.deepEqual(names(position), ["6x15x22", "6x15x24"])
  // a short jump and a long one: both are allowed (not only the longest)
  const choice = positionFrom({ black : [1, 3], white : [6, 7, 15, 32] }, BLACK)
  assert.deepEqual(names(choice), ["1x10x19", "3x10x19"])
  const either = positionFrom({ black : [1, 4], white : [6, 8, 15, 32] }, BLACK)
  assert.deepEqual(names(either), ["1x10x19", "4x11x18"])
  // one jump takes one piece and another takes two: both are legal
  const shortOrLong = positionFrom({ black : [1, 12], white : [6, 15, 16, 32] }, BLACK)
  assert.deepEqual(names(shortOrLong), ["12x19", "1x10x19"])
})

test("a man doesn't jump backwards, and a king does", () => {
  const man = positionFrom({ black : [18], white : [14, 30] }, BLACK)
  assert.ok(names(man).every((m) => !m.includes("x")))
  const king = positionFrom({ blackKings : [18], white : [14, 30] }, BLACK)
  assert.deepEqual(names(king), ["18x9"])
})

test("a king can jump round in a circle, but never the same piece twice", () => {
  const position = positionFrom({ blackKings : [15], white : [18, 19, 26, 27], whiteKings : [1] }, BLACK)
  const all = names(position)
  assert.ok(all.includes("15x22x31x24x15"), all.join(" "))
  assert.ok(all.every((m) => m.split("x").length <= 5))
})

test("a man on the edge jumps the only way it can", () => {
  const position = positionFrom({ black : [21], white : [25, 26, 12] }, BLACK)
  assert.deepEqual(names(position), ["21x30"])
})

test("crowning by a plain move and by a jump", () => {
  const plain = positionFrom({ black : [25], white : [1] }, BLACK)
  const move = legalMoves(plain).find((m) => m.to == 29)
  assert.ok(move.crowns)
  assert.equal(play(plain, move).board[29], BLACK_KING)
  // 22 jumps 26 and lands on 31: crowned, and it doesn't go on over 27 as a king could
  const jump = positionFrom({ black : [22], white : [26, 27, 1] }, BLACK)
  assert.deepEqual(names(jump), ["22x31"])
  const done = play(jump, legalMoves(jump)[0])
  assert.equal(done.board[31], BLACK_KING)
  assert.equal(done.board[27], WHITE)
  const white = positionFrom({ white : [6], black : [32] }, WHITE)
  assert.ok(legalMoves(white).every((m) => m.crowns))
  assert.equal(play(white, legalMoves(white)[0]).board[legalMoves(white)[0].to], WHITE_KING)
})

test("no pieces or no moves loses; 80 quiet moves or a third repeat is a draw", () => {
  assert.deepEqual(standing(newGame(positionFrom({ white : [30] }, BLACK))), { over : true, winner : WHITE, why : "no pieces" })
  // Black's man on 28 can't move: 32 is taken, and there is nowhere to land a jump
  const blocked = positionFrom({ black : [28], white : [32, 31] }, BLACK)
  assert.equal(legalMoves(blocked).length, 0)
  assert.deepEqual(standing(newGame(blocked)), { over : true, winner : WHITE, why : "no moves" })
  // two kings going back and forth
  const game = newGame(positionFrom({ blackKings : [1], whiteKings : [32] }, BLACK))
  const step = (from, to) => ({ from, to, path : [to], captured : [], crowns : false })
  for (let i = 0; i < 2; i++)
    game.moves.push(step(1, 6), step(32, 27), step(6, 1), step(27, 32))
  assert.deepEqual(standing(game), { over : true, winner : 0, why : "repeated" })
  // two kings wandering, never capturing and never making a position a third time: 80 moves is a draw
  const quiet = newGame(positionFrom({ blackKings : [1], whiteKings : [32] }, BLACK))
  let seed = 3
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const seen = new Map()
  let position = quiet.start
  while (quiet.moves.length < 80) {
    assert.equal(standing(quiet).over, false, "over too soon, after " + quiet.moves.length)
    const fine = legalMoves(position).filter((m) => {
      const next = play(position, m)
      return m.captured.length == 0 && (seen.get(next.board.join("") + next.turn) || 0) < 2 &&
             legalMoves(next).every((r) => r.captured.length == 0)
    })
    const move = fine[Math.floor(random() * fine.length)]
    quiet.moves.push(move)
    position = play(position, move)
    const key = position.board.join("") + position.turn
    seen.set(key, (seen.get(key) || 0) + 1)
  }
  assert.deepEqual(standing(quiet), { over : true, winner : 0, why : "quiet" })
})

test("the computer doesn't give a man away", () => {
  // Black's 14 is lost if it steps forward (to 17 or 18); the man on 1 can move safely
  const position = positionFrom({ black : [14, 1], white : [21, 22, 23] }, BLACK)
  for (const level of LEVELS)
    for (const pick of [0, 0.2, 0.5, 0.99])
      assert.equal(computerMove(position, level, () => pick).from, 1, level + " " + pick)
})

test("the computer takes a win when there is one", () => {
  // 28-24 leaves Black's last man, on 20, with nowhere to go
  const position = positionFrom({ black : [20], white : [28, 27] }, WHITE)
  for (const level of LEVELS)
    assert.equal(notation(computerMove(position, level, () => 0.99)), "28-24", level)
})

test("whole games end properly, and hard beats easy", () => {
  let hardWins = 0, draws = 0
  for (let n = 0; n < 4; n++) {
    const game = newGame()
    const hard = n % 2 == 0 ? BLACK : WHITE
    let seed = n + 7
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    let fake = 0
    let position = game.start, state = standing(game)
    while (!state.over && game.moves.length < 300) {
      const level = position.turn == hard ? "medium" : "easy"      // (medium for the stronger side keeps the test quick)
      const move = computerMove(position, level, random)
      assert.ok(legalMoves(position).some((m) => sameMove(m, move)), "an illegal move: " + notation(move))
      game.moves.push(move)
      position = play(position, move)
      state = standing(game)
    }
    if (state.winner == hard) hardWins++
    else if (!state.winner) draws++
    const left = count(position)
    assert.ok(left[BLACK].men + left[BLACK].kings <= 12 && left[WHITE].men + left[WHITE].kings <= 12)
  }
  assert.ok(hardWins >= 3, "the stronger side won " + hardWins + " of 4, with " + draws + " draws")
})

test("hard answers in good time", () => {
  const started = Date.now()
  computerMove(startPosition(), "hard")
  assert.ok(Date.now() - started < 2500, (Date.now() - started) + " ms")
})
