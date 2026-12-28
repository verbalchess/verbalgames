// Backgammon: the rules, and nothing about the screen or the voice.
//
// Each side has 15 checkers and counts the 24 points its own way: a side moves from its
// 24 point down to its 1 point, and its home is points 1 to 6. One side's point p is the
// other side's point 25 - p. For each side:
//
//   men[side][1..24]   how many of its checkers are on each of its points
//   men[side][BAR]     how many are on the bar (BAR is 25: entering with a 3 lands on 22)
//   men[side][OFF]     how many it has borne off (OFF is 0)
//
// A position is { men : [side 0's, side 1's], turn }. Side 0 is the person and side 1
// the computer, but nothing here depends on that.
//
// A step moves one checker with one die: { from, to, die, hit }, in the mover's own
// numbering. A play is the steps of one turn, in order: none when nothing can be moved,
// up to four with doubles.
//
// The rules about using the dice:
//   - a checker on the bar must enter before anything else moves
//   - a point with two or more of the other side's checkers is closed
//   - bearing off starts when all fifteen are home; a die bigger than needed may bear
//     off only the checker furthest back
//   - both dice must be played if that is possible in any way; if only one can be, and
//     either could, it must be the bigger one
//
// The doubling cube is not here: games are single games.

export const BAR = 25, OFF = 0
export const POINTS = 24
export const CHECKERS = 15

export const other = (side) => 1 - side
export const opposite = (point) => 25 - point            // the other side's number for the same point

export function startPosition(turn = 0) {
  const one = () => {
    const men = new Array(26).fill(0)
    men[24] = 2; men[13] = 5; men[8] = 3; men[6] = 5
    return men
  }
  return { men : [one(), one()], turn }
}

// For tests and examples: positionFrom({ 24 : 2, 6 : 5, bar : 1, off : 7 }, { ... }, 0)
export function positionFrom(mine, theirs, turn = 0) {
  const fill = (given) => {
    const men = new Array(26).fill(0)
    for (const [where, count] of Object.entries(given))
      men[where == "bar" ? BAR : where == "off" ? OFF : Number(where)] = count
    return men
  }
  return { men : [fill(mine), fill(theirs)], turn }
}

export function copy(position) {
  return { men : [position.men[0].slice(), position.men[1].slice()], turn : position.turn }
}

export const positionKey = (position) => position.men[0].join(",") + "|" + position.men[1].join(",") + "|" + position.turn

// How far a side still has to go: the sum, over its checkers, of the point each is on
export function pipCount(position, side) {
  let pips = 0
  for (let point = 1; point <= BAR; point++)
    pips += point * position.men[side][point]
  return pips
}

function allHome(men) {
  for (let point = 7; point <= BAR; point++)
    if (men[point] > 0)
      return false
  return true
}

// The step of the side to move from a point with a die, or null if it isn't allowed
export function step(position, from, die) {
  const side = position.turn
  const mine = position.men[side], theirs = position.men[other(side)]
  if (mine[from] == 0)
    return null
  if (mine[BAR] > 0 && from != BAR)
    return null                                    // from the bar first
  const to = from - die
  if (to >= 1) {
    const there = theirs[opposite(to)]
    if (there >= 2)
      return null                                  // closed
    return { from, to, die, hit : there == 1 }
  }
  // bearing off
  if (!allHome(mine))
    return null
  if (to < 0)                                      // a bigger die than needed: only from the furthest back
    for (let point = from + 1; point <= 6; point++)
      if (mine[point] > 0)
        return null
  return { from, to : OFF, die, hit : false }
}

// The position after a step (a new one). The turn doesn't change: see endTurn.
export function applyStep(position, move) {
  const next = copy(position)
  const side = position.turn
  next.men[side][move.from]--
  next.men[side][move.to]++
  if (move.hit) {
    next.men[other(side)][opposite(move.to)]--
    next.men[other(side)][BAR]++
  }
  return next
}

export function applyPlay(position, play) {
  let next = position
  for (const move of play)
    next = applyStep(next, move)
  return next
}

export function endTurn(position) {
  const next = copy(position)
  next.turn = other(position.turn)
  return next
}

// Every sequence of steps that can be made with these dice, in this order, as far as they go
function sequences(position, dice, sofar, found) {
  let moved = false
  if (dice.length > 0) {
    const die = dice[0]
    const tried = new Set()
    for (let from = BAR; from >= 1; from--) {
      if (position.men[position.turn][from] == 0 || tried.has(from))
        continue
      tried.add(from)
      const move = step(position, from, die)
      if (!move)
        continue
      moved = true
      sequences(applyStep(position, move), dice.slice(1), [...sofar, move], found)
    }
  }
  if (!moved)
    found.push(sofar)
}

// The dice of a roll as the list of dice to play: [5, 3], or four of them for doubles
export function diceToPlay(roll) {
  return roll[0] == roll[1] ? [roll[0], roll[0], roll[0], roll[0]] : [roll[0], roll[1]]
}

// Every legal play of the side to move with a roll ([5, 3]). [[]] when nothing can be
// moved. Plays that are the same steps in the same order are given once; two plays may
// still end in the same position by different routes.
export function legalPlays(position, roll) {
  const found = []
  if (roll[0] == roll[1])
    sequences(position, diceToPlay(roll), [], found)
  else {
    sequences(position, [roll[0], roll[1]], [], found)
    sequences(position, [roll[1], roll[0]], [], found)
  }
  const most = Math.max(...found.map((play) => play.length))
  let plays = found.filter((play) => play.length == most)
  // only one die can be played, and either could: it must be the bigger
  if (most == 1 && roll[0] != roll[1]) {
    const bigger = Math.max(roll[0], roll[1])
    if (plays.some((play) => play[0].die == bigger))
      plays = plays.filter((play) => play[0].die == bigger)
  }
  const seen = new Set()
  return plays.filter((play) => {
    const key = play.map((m) => m.from + "/" + m.to).join(" ")
    if (seen.has(key))
      return false
    seen.add(key)
    return true
  })
}

// The steps that may come next, after the steps already made this turn: those that begin
// some legal play. So a step that would waste a die that could have been played isn't offered.
export function nextSteps(plays, made) {
  const next = new Map()
  for (const play of plays) {
    if (play.length <= made.length || !made.every((m, i) => play[i].from == m.from && play[i].to == m.to))
      continue
    const move = play[made.length]
    next.set(move.from + "/" + move.to + "/" + move.die, move)
  }
  return [...next.values()]
}

// { over : false }, or { over : true, winner, kind }: kind is "single", "gammon" (the
// loser has borne off nothing) or "backgammon" (and still has a checker on the bar or in
// the winner's home)
export function standing(position) {
  for (const side of [0, 1]) {
    if (position.men[side][OFF] < CHECKERS)
      continue
    const loser = position.men[other(side)]
    let kind = "single"
    if (loser[OFF] == 0) {
      kind = "gammon"
      for (let point = 19; point <= BAR; point++)
        if (loser[point] > 0)
          kind = "backgammon"
    }
    return { over : true, winner : side, kind }
  }
  return { over : false }
}

// "13/8 6/3", "bar/22", "6/off", with * after a hit: as backgammon books write a play
export function notation(play) {
  if (play.length == 0)
    return "no move"
  const name = (point) => point == BAR ? "bar" : point == OFF ? "off" : String(point)
  return play.map((m) => name(m.from) + "/" + name(m.to) + (m.hit ? "*" : "")).join(" ")
}

// ---- dice

// One die, fair: the browser's own source of randomness, with no value more likely than another
export function rollDie(random = null) {
  if (random)
    return 1 + Math.floor(random() * 6)
  const bytes = new Uint8Array(1)
  for (;;) {
    globalThis.crypto.getRandomValues(bytes)
    if (bytes[0] < 252)                            // 252 is 42 sixes: the rest would favour the low numbers
      return 1 + bytes[0] % 6
  }
}

// The dice of a whole game, rolled before it starts: the opening roll (two different
// dice: a tie is rolled again) and then each turn's roll. Taking a move back and playing
// it differently can't change what is rolled next.
export function rollGame(turns = 400, random = null) {
  let first
  do {
    first = [rollDie(random), rollDie(random)]
  } while (first[0] == first[1])
  const rolls = []
  for (let i = 0; i < turns; i++)
    rolls.push([rollDie(random), rollDie(random)])
  return { first, rolls }
}
