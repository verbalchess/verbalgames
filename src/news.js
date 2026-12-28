// What's New: short announcements, newest first. Adding one is adding it here; it is
// published with the program. Which ones were seen is kept on the device (saved.js).
//   id      unique, never reused
//   date    "2026-12-28"
//   title, text   plain English, through t() like everything shown or said
//                 (in text, a blank line starts a paragraph)

import { load, store, PROGRAM } from "./saved.js"

export const NEWS = [
  { id : "2026-12-three-games",
    date : "2026-12-28",
    title : "Verbal Games begins with three games",
    text : "Four in a Row, Checkers and Backgammon, each against the computer at three levels.\n\nEvery game has Learn, which teaches it from the start, a step at a time.\n\nThe program remembers where you were: a game you leave is kept, and Play goes back to it." },
]

const seenIds = () => Array.isArray(load(PROGRAM).newsSeen) ? load(PROGRAM).newsSeen : []

export function unseenNews() {
  const seen = seenIds()
  return NEWS.filter((item) => !seen.includes(item.id))
}

export function markNewsSeen() {
  store(PROGRAM, { newsSeen : NEWS.map((item) => item.id) })
}
