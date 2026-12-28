// The computer's play in backgammon.
//
//   easy     a simple player written here: it counts the race, hits, blots left in
//            reach and points made, one roll ahead, and one play in four is a weaker one
//   medium   Grebe at its Quick setting, choosing among the plays it thinks nearly as good
//   hard     Grebe at its Smart setting: its best play
//
// Grebe (by BackgammonDB, MIT license: https://backgammondb.com) is a strong engine with
// a trained neural network. It is about 8 MB, so it is fetched only when Medium or Hard
// is chosen (grebe.js), and if it can't be had the simple player plays instead.
//
// Games here are single games with no doubling cube, so Grebe's plays are ranked by the
// chance of winning, not by points.

import { BAR, OFF, legalPlays, applyPlay, pipCount, other, opposite, positionKey } from "./rules.js"

export const LEVELS = ["easy", "medium", "hard"]
export const NEEDS_GREBE = { easy : false, medium : true, hard : true }
const TIER = { medium : "quick", hard : "smart" }

// ---- the simple player

// Out of 36 rolls, about how many hit a checker this many points in front of a hitter
// (not allowing for points in between that are closed)
const SHOTS = [0, 11, 12, 14, 15, 15, 17, 6, 6, 5, 3, 2, 3]

// How good a position is for side, when the other side is about to roll
export function judge(position, side) {
  const mine = position.men[side], theirs = position.men[other(side)]
  let value = pipCount(position, other(side)) - pipCount(position, side)
  value += 6 * theirs[BAR]                         // (their lost pips are counted above: this is for the tempo)
  // my blots that can be hit: the bigger the chance and the further they'd be sent back, the worse
  const hitters = []                               // where their checkers are, in my numbering
  for (let point = 1; point <= BAR; point++)
    if (theirs[point] > 0)
      hitters.push(opposite(point))                // (their bar is my point 0: it enters into my home)
  for (let point = 1; point <= 24; point++) {
    if (mine[point] == 1) {
      let shots = 0
      for (const from of hitters) {
        const distance = point - from
        if (distance >= 1 && distance <= 12)
          shots = Math.max(shots, SHOTS[distance])
      }
      value -= (shots / 36) * (25 - point + 10)
    }
    else if (mine[point] >= 2) {
      value += point <= 6 ? 5 : point <= 8 ? 4 : 1.5                    // a point made, home and the bar point most
      if (point >= 4 && point <= 9 && mine[point - 1] >= 2)
        value += 3                                                      // next to another: the start of a prime
      if (mine[point] > 4)
        value -= 2 * (mine[point] - 4)                                  // too many on one point
    }
  }
  return value + 4 * mine[OFF]
}

// The simple player's play: the best position by judge(), or now and then a lesser one
export function simplePlay(position, roll, random = Math.random, mistakes = 0.25) {
  const plays = legalPlays(position, roll)
  if (plays.length == 1)
    return plays[0]
  const side = position.turn
  const seen = new Set()
  const valued = []
  for (const play of plays) {
    const after = applyPlay(position, play)
    const key = positionKey(after)
    if (seen.has(key))
      continue                                     // the same position by another route
    seen.add(key)
    valued.push({ play, value : judge(after, side) })
  }
  valued.sort((a, b) => b.value - a.value)
  if (random() < mistakes && valued.length > 1) {
    const among = valued.slice(1, 5)
    return among[Math.floor(random() * among.length)].play
  }
  return valued[0].play
}

// ---- Grebe

// The position for Grebe, as an XGID: 26 characters from the mover's side (the other
// side's bar, the mover's points 1 to 24, the mover's bar), capitals for the mover's
// checkers and small letters for the other side's, A for one and B for two. Then: the
// cube at 1 in the middle, the mover on roll, the dice, no score, money play.
export function xgid(position, roll) {
  const mine = position.men[position.turn], theirs = position.men[other(position.turn)]
  const letter = (count, base) => String.fromCharCode(base + count - 1)
  let text = theirs[BAR] ? letter(theirs[BAR], 97) : "-"
  for (let point = 1; point <= 24; point++) {
    const them = theirs[opposite(point)]
    text += mine[point] ? letter(mine[point], 65) : them ? letter(them, 97) : "-"
  }
  text += mine[BAR] ? letter(mine[BAR], 65) : "-"
  const dice = Math.max(roll[0], roll[1]) + "" + Math.min(roll[0], roll[1])
  return "XGID=" + text + ":0:0:1:" + dice + ":0:0:0:0:10"
}

// Which of our legal plays one of Grebe's is: Grebe writes one pair per checker
// ([[13, 4]] for 13/8 8/4), so they are matched by the position they end in.
export function playFor(position, plays, grebeMove) {
  const side = position.turn
  const men = position.men[side].slice()
  for (const [from, to] of grebeMove) {
    men[from]--
    men[to]++
  }
  const wanted = men.join(",")
  const same = plays.filter((play) => applyPlay(position, play).men[side].join(",") == wanted)
  if (same.length <= 1)
    return same[0] || null
  // more than one route to it: the one that hits where Grebe's pairs land, and nowhere else
  const lands = new Set(grebeMove.flatMap(([from, to]) => [to]))
  return same.find((play) => play.every((move) => !move.hit || lands.has(move.to))) || same[0]
}

// The play for a level. analyze(xgid, tier) is Grebe (a promise of its answer), or null
// when it isn't there. Resolves to { play, by }: by is "grebe" or "simple".
export async function computerPlay(position, roll, level, analyze = null, random = Math.random) {
  const plays = legalPlays(position, roll)
  if (plays.length == 1)
    return { play : plays[0], by : "rules" }
  if (analyze && NEEDS_GREBE[level]) {
    try {
      const answer = await analyze(xgid(position, roll), TIER[level])
      const ranked = answer.candidates
        .map((candidate) => ({ play : playFor(position, plays, candidate.move), win : candidate.probabilities.win }))
        .filter((candidate) => candidate.play)
        .sort((a, b) => b.win - a.win)
      if (ranked.length > 0) {
        // medium: any play within two chances in a hundred of the best
        const among = level == "medium" ? ranked.filter((c) => c.win >= ranked[0].win - 0.02) : [ranked[0]]
        return { play : among[Math.floor(random() * among.length)].play, by : "grebe" }
      }
    } catch (e) {
      console.error("Grebe", e)
    }
  }
  return { play : simplePlay(position, roll, random, level == "easy" ? 0.25 : 0), by : "simple" }
}
