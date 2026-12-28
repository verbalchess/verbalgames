// node --test tests/
import test from "node:test"
import assert from "node:assert/strict"
import { BAR, OFF, startPosition, positionFrom, legalPlays, nextSteps, applyPlay, endTurn, standing, notation,
         pipCount, step, rollDie, rollGame, opposite } from "../src/games/backgammon/rules.js"

const names = (position, roll) => legalPlays(position, roll).map(notation).sort()

test("the start: 167 pips each, and the opening plays the books give", () => {
  const start = startPosition()
  assert.equal(pipCount(start, 0), 167)
  assert.equal(pipCount(start, 1), 167)
  const three_one = names(start, [3, 1])
  assert.ok(three_one.includes("8/5 6/5"), three_one.join(", "))
  assert.ok(names(start, [6, 5]).includes("24/18 18/13"))
  // 6-6: both back checkers run to the 18 point, and two come down to the 7 point
  assert.ok(names(start, [6, 6]).includes("24/18 24/18 13/7 13/7"))
  // 5-5 from the start: nothing can go from the 24 point to the closed 19 point
  assert.ok(names(start, [5, 5]).every((play) => !play.includes("24/19")))
})

test("a point with two of the other side's checkers is closed, and one is hit", () => {
  // their checkers on their 6 point are on our 19 point
  assert.equal(step(startPosition(), 24, 5), null)
  const position = positionFrom({ 24 : 2, 13 : 13 }, { 5 : 1, 6 : 14 })       // a blot on our 20 point
  const hit = step(position, 24, 4)
  assert.deepEqual(hit, { from : 24, to : 20, die : 4, hit : true })
  const after = applyPlay(position, [hit])
  assert.equal(after.men[1][opposite(20)], 0)
  assert.equal(after.men[1][BAR], 1)
  assert.equal(after.men[0][20], 1)
})

test("a checker on the bar must enter first, and a closed board means no move", () => {
  const onBar = positionFrom({ bar : 1, 13 : 14 }, { 6 : 2, 5 : 2, 4 : 2, 12 : 9 })
  assert.deepEqual(names(onBar, [4, 3]).filter((p) => !p.startsWith("bar/")), [])
  assert.ok(names(onBar, [4, 3]).every((p) => p.startsWith("bar/21") || p.startsWith("bar/22")))
  // entering with a 6, 5 or 4 would land on our 19, 20, 21: all closed
  assert.deepEqual(names(onBar, [6, 5]), ["no move"])
  const shut = positionFrom({ bar : 1, 13 : 14 }, { 1 : 2, 2 : 2, 3 : 2, 4 : 2, 5 : 2, 6 : 2, 12 : 3 })
  for (const roll of [[1, 2], [6, 6], [3, 4]])
    assert.deepEqual(legalPlays(shut, roll), [[]])
})

test("both dice must be played when they can be, and the bigger when only one can", () => {
  // only one die can be played, because of where the other would land
  const order = positionFrom({ 10 : 1, off : 14 }, { 18 : 2, 20 : 2, 6 : 11 })   // their 18 is our 7, their 20 is our 5
  // 10 with the 3 lands on 7 (closed); 10 with the 2 lands on 8, then the 3 lands on 5 (closed)
  assert.deepEqual(names(order, [3, 2]), ["10/8"])
  const both = positionFrom({ 10 : 1, off : 14 }, { 18 : 2, 6 : 13 })            // only our 7 is closed
  assert.deepEqual(names(both, [3, 2]), ["10/8 8/5"])
  // either die can be played but not both: it must be the 6
  const bigger = positionFrom({ 13 : 1, off : 14 }, { 21 : 2, 20 : 2, 23 : 2, 6 : 9 })   // ours: 4, 5 and 2 closed
  // 13 with the 6 lands on 7, then the 5 would land on 2 (closed); 13 with the 5 lands on 8, then the 6 on 2 (closed)
  assert.deepEqual(names(bigger, [6, 5]), ["13/7"])
})

test("bearing off: only when all are home, and a bigger die only from the back", () => {
  const notHome = positionFrom({ 7 : 1, 6 : 2, off : 12 }, { 13 : 15 })
  assert.equal(step(notHome, 6, 6), null)
  const home = positionFrom({ 6 : 1, 4 : 2, 2 : 1, off : 11 }, { 13 : 15 })
  assert.deepEqual(step(home, 6, 6), { from : 6, to : OFF, die : 6, hit : false })
  assert.equal(step(home, 4, 6), null)                       // the 6 point has one: that goes first
  assert.equal(step(home, 4, 5), null)                       // a 5 can't bear off from 4 while 6 is held
  assert.ok(step(home, 4, 4))
  const front = positionFrom({ 4 : 2, 2 : 1, off : 12 }, { 13 : 15 })
  assert.ok(step(front, 4, 6))                               // nothing behind the 4 point: the 6 takes one off
  assert.equal(step(front, 2, 6), null)
  assert.deepEqual(names(front, [6, 5]), ["4/off 4/off"])
})

test("doubles are played four times, as far as they go", () => {
  const position = positionFrom({ 6 : 3, off : 12 }, { 13 : 15 })
  assert.deepEqual(names(position, [6, 6]), ["6/off 6/off 6/off"])
  assert.equal(legalPlays(startPosition(), [1, 1]).every((play) => play.length == 4), true)
})

test("the steps offered next are only those that keep to a legal play", () => {
  const both = positionFrom({ 10 : 1, off : 14 }, { 18 : 2, 6 : 13 })
  const plays = legalPlays(both, [3, 2])
  assert.deepEqual(nextSteps(plays, []).map((m) => m.from + "/" + m.to), ["10/8"])      // not 10/7, and not the 3 first
  assert.deepEqual(nextSteps(plays, plays[0].slice(0, 1)).map((m) => m.from + "/" + m.to), ["8/5"])
  assert.deepEqual(nextSteps(plays, plays[0]), [])
})

test("the end: single, gammon and backgammon", () => {
  assert.equal(standing(startPosition()).over, false)
  assert.deepEqual(standing(positionFrom({ off : 15 }, { 6 : 14, off : 1 })), { over : true, winner : 0, kind : "single" })
  assert.deepEqual(standing(positionFrom({ off : 15 }, { 6 : 15 })), { over : true, winner : 0, kind : "gammon" })
  assert.deepEqual(standing(positionFrom({ off : 15 }, { 6 : 14, 20 : 1 })), { over : true, winner : 0, kind : "backgammon" })
  assert.deepEqual(standing(positionFrom({ off : 15 }, { 6 : 14, bar : 1 })), { over : true, winner : 0, kind : "backgammon" })
  assert.deepEqual(standing(positionFrom({ 6 : 15 }, { off : 15 })), { over : true, winner : 1, kind : "gammon" })
})

test("whole games of random legal plays keep fifteen checkers a side and end", () => {
  let seed = 11
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let game = 0; game < 30; game++) {
    const dice = rollGame(600, random)
    let position = startPosition(dice.first[0] > dice.first[1] ? 0 : 1)
    let roll = dice.first, turn = 0
    while (!standing(position).over) {
      const plays = legalPlays(position, roll)
      position = endTurn(applyPlay(position, plays[Math.floor(random() * plays.length)]))
      for (const side of [0, 1])
        assert.equal(position.men[side].reduce((a, b) => a + b, 0), 15)
      for (let point = 1; point <= 24; point++)
        assert.ok(position.men[0][point] == 0 || position.men[1][opposite(point)] == 0, "both sides on a point")
      roll = dice.rolls[turn++]
      assert.ok(turn < 600, "a game that doesn't end")
    }
  }
})

test("the dice are fair, and a game's dice don't change", () => {
  const counts = [0, 0, 0, 0, 0, 0, 0]
  for (let i = 0; i < 60000; i++)
    counts[rollDie()]++
  for (let face = 1; face <= 6; face++)
    assert.ok(counts[face] > 9500 && counts[face] < 10500, face + " came up " + counts[face] + " times in 60,000")
  const game = rollGame()
  assert.notEqual(game.first[0], game.first[1])
  assert.equal(game.rolls.length, 400)
})

// ---- the computer players

import { judge, simplePlay, computerPlay, xgid, playFor } from "../src/games/backgammon/computer.js"
import { loadGrebeNode } from "@backgammondb/grebe/node"

test("the position is written for Grebe as it expects", () => {
  assert.equal(xgid(startPosition(0), [3, 1]), "XGID=-b----E-C---eE---c-e----B-:0:0:1:31:0:0:0:0:10")
  assert.equal(xgid(startPosition(1), [1, 3]), "XGID=-b----E-C---eE---c-e----B-:0:0:1:31:0:0:0:0:10")
  const bars = positionFrom({ bar : 2, 6 : 13 }, { bar : 1, 6 : 14 })
  assert.equal(xgid(bars, [6, 6]).slice(5, 31), "a-----M------------n-----B")
})

test("the simple player makes its point and hits a blot", () => {
  assert.equal(notation(simplePlay(startPosition(), [3, 1], () => 0.99)), "8/5 6/5")
  const blot = positionFrom({ 24 : 2, 13 : 5, 8 : 3, 6 : 5 }, { 24 : 2, 13 : 4, 8 : 3, 6 : 5, 5 : 1 })   // their blot on our 20
  assert.ok(simplePlay(blot, [4, 6], () => 0.99).some((move) => move.hit))
  assert.ok(judge(startPosition(), 0) == judge(startPosition(), 1))
})

test("Grebe's plays are found among ours, and whole games against it end", async () => {
  const grebe = await loadGrebeNode()
  const analyze = async (id, tier) => grebe.analyze(id, { tier })
  // the opening 3-1: everyone's best play
  const opening = await computerPlay(startPosition(), [3, 1], "hard", analyze)
  assert.equal(opening.by, "grebe")
  assert.equal(notation(opening.play), "8/5 6/5")
  // a game: the simple player against Grebe's quick setting. Every one of Grebe's eight
  // plays must be one of ours, at every turn.
  let seed = 5
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  let grebeWins = 0, unmatched = 0, turnsChecked = 0
  for (let game = 0; game < 4; game++) {
    const dice = rollGame(600, random)
    let position = startPosition(game % 2)
    let roll = dice.first, turn = 0
    while (!standing(position).over) {
      const plays = legalPlays(position, roll)
      let play
      if (position.turn == 1) {
        if (plays.length > 1) {
          const answer = grebe.analyze(xgid(position, roll), { tier : "quick" })
          for (const candidate of answer.candidates)
            if (!playFor(position, plays, candidate.move))
              unmatched++
          turnsChecked++
        }
        play = (await computerPlay(position, roll, "medium", analyze, random)).play
      }
      else
        play = simplePlay(position, roll, random, 0)
      assert.ok(plays.some((p) => notation(p) == notation(play)), "not a legal play: " + notation(play))
      position = endTurn(applyPlay(position, play))
      roll = dice.rolls[turn++]
    }
    if (standing(position).winner == 1)
      grebeWins++
  }
  assert.equal(unmatched, 0, unmatched + " of Grebe's plays weren't found, in " + turnsChecked + " turns")
  assert.ok(grebeWins >= 3, "Grebe won " + grebeWins + " of 4 against the simple player")
})

test("without Grebe, every level still plays", async () => {
  for (const level of ["easy", "medium", "hard"]) {
    const answer = await computerPlay(startPosition(), [6, 5], level, null, () => 0.99)
    assert.equal(answer.by, "simple")
    assert.equal(answer.play.length, 2)
  }
  const broken = await computerPlay(startPosition(), [6, 5], "hard", async () => { throw new Error("no engine") }, () => 0.99)
  assert.equal(broken.by, "simple")
})

// ---- what the player says

import { elementsHeard, wishes } from "../src/games/backgammon/heard.js"

test("what is heard becomes checkers to move", () => {
  const first = (text) => wishes(elementsHeard(text)[0])
  assert.deepEqual(first("thirteen eight"), [{ from : 13, to : 8 }])
  assert.deepEqual(first("thirteen eight six five"), [{ from : 13, to : 8 }, { from : 6, to : 5 }])
  assert.deepEqual(first("thirteen"), [{ from : 13 }])
  assert.deepEqual(first("bar"), [{ from : "bar" }])
  assert.deepEqual(first("bar twenty two"), [{ from : "bar", to : 22 }])
  assert.deepEqual(first("six off"), [{ from : 6, to : "off" }])
  assert.deepEqual(first("six off five off"), [{ from : 6, to : "off" }, { from : 5, to : "off" }])
  assert.deepEqual(first("off"), [{ to : "off" }])
  assert.deepEqual(first("twenty four twenty"), [{ from : 24, to : 20 }])
  assert.deepEqual(elementsHeard("twenty four eighteen").map((r) => r.join(",")), ["24,18", "20,4,18"])
  assert.deepEqual(elementsHeard("thirteen banana"), [])
  assert.deepEqual(elementsHeard("twenty five"), [[20, 5]])         // there is no point 25
})
