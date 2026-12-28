// Explain, while playing Four in a Row (explain/explain.js says how pages are written)
import { SPEAKING, playToolbarPage } from "../../explain/pages.js"

export const PLAY_PAGES = [
  [
    "You and the computer take turns dropping a disc into one of seven columns. A disc falls to the lowest empty place.",
    "The first to get four in a row wins: across, straight up, or on a diagonal.",
    { voice : "Say the number of a column, “~1~” to “~7~”, or tap the column." },
    { touch : "Tap a column, or the number above it." },
    "Your discs are gold. The computer's are red, with a ring.",
  ],
  playToolbarPage("Undo takes back your last move, and the computer's answer to it."),
  SPEAKING,
]
