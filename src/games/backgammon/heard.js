// What a backgammon player says, as numbers and the two words "bar" and "off".
// Plain functions, tested in tests/backgammon.test.mjs.
//
//   "thirteen eight"          a checker from 13 to 8
//   "thirteen eight six five" two checkers
//   "thirteen"                the checker on 13 (the program works out or asks which die)
//   "bar"  or  "bar twenty"   in from the bar
//   "six off"  or  "off"      bearing off

import { numbersHeard } from "../../text/numbers.js"

export const BAR_WORD = "bar", OFF_WORD = "off"

// Every way the words can be read: lists of numbers (1 to 24), "bar" and "off".
// [] if a word is none of those.
export function elementsHeard(text, lang = "en") {
  const words = String(text || "").trim().split(/\s+/).filter((w) => w && w != "command")
  // runs of number words, with the two other words between them
  const parts = []
  let run = []
  for (const word of words) {
    if (word == BAR_WORD || word == OFF_WORD) {
      if (run.length) parts.push(run)
      parts.push(word)
      run = []
    }
    else
      run.push(word)
  }
  if (run.length) parts.push(run)
  let readings = [[]]
  for (const part of parts) {
    if (typeof part == "string")
      readings = readings.map((r) => [...r, part])
    else {
      const numbers = numbersHeard(part.join(" "), 24, lang)
      if (numbers.length == 0)
        return []
      readings = readings.flatMap((r) => numbers.map((n) => [...r, ...n]))
    }
  }
  return readings.filter((r) => r.length > 0)
}

// A reading as what the player wants, in order: { from, to }, { from } or { to : "off" }.
// from and to are points, "bar" or "off".
export function wishes(elements) {
  const out = []
  for (let i = 0; i < elements.length; i++) {
    const here = elements[i], next = elements[i + 1]
    if (here == OFF_WORD)
      out.push({ to : OFF_WORD })
    else if (next !== undefined && next != BAR_WORD && (here == BAR_WORD || typeof here == "number")) {
      out.push({ from : here, to : next })
      i++
    }
    else
      out.push({ from : here })
  }
  return out
}
