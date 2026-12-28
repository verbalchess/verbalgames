// Explain: a screen's help, as pages to read, the way Verbal Chess does it. Nothing is
// read aloud unless the player asks ("Say"): the device's voices are for a move or a
// few words, not for paragraphs.
//
//   showExplain(title, pages)   pages: [[paragraph, ...], ...]; a screen calls it from
//                               its Explain button
//
// A paragraph is English, the key for its translation like everything else (text.js).
// The words a player can say are written encoded, between tildes, as in Verbal Chess:
//   "~Undo~"   the words on that button, as they are said: "undo" (translated with the button)
//   "~11~"     a number as it is said: "eleven"
// so a page can't disagree with what the program listens for, in any language.
// A paragraph only for players using the voice is { voice : "..." }; only for players
// who tap, { touch : "..." }.

import { reactive } from "vue"
import { voice } from "../voice/voice.js"
import { t, spoken, numberPhrase } from "../text/text.js"

export const explain = reactive({ open : false, title : "", pages : [] })

export function showExplain(title, pages) {
  explain.title = title
  explain.pages = pages
  explain.open = true
}

export function closeExplain() {
  explain.open = false
}

// The paragraphs of a page for this player, each as pieces: { text, said } (said: words to say)
export function piecesOf(page) {
  const tapping = voice.status == "touch"
  return page
    .filter((p) => typeof p == "string" || (tapping ? p.touch : p.voice))
    .map((p) => typeof p == "string" ? p : (p.touch || p.voice))
    .map((p) => t(p).split(/(~[^~]+~)/).filter((piece) => piece).map((piece) => {
      if (!piece.startsWith("~"))
        return { text : piece, said : false }
      const word = piece.slice(1, -1)
      return { text : /^\d+$/.test(word) ? numberPhrase(Number(word)) : spoken(word), said : true }
    }))
}

// a page as plain words, for Say
export function plainText(page) {
  return piecesOf(page).map((pieces) => pieces.map((piece) => piece.text).join("")).join(" ")
}
