// Explain, while playing Checkers (explain/explain.js says how pages are written)
import { SPEAKING, playToolbarPage } from "../../explain/pages.js"

export const PLAY_PAGES = [
  [
    "Every dark square has a number, 1 to 32. Your pieces are at the bottom.",
    { voice : "Say the square a piece is on, then the square it goes to: “~11~ ~15~”. One number is enough when it leaves no doubt. If it doesn't, you are asked where the piece goes." },
    { touch : "Tap a piece, then the square it goes to." },
    "When you can jump, you must. A jump that goes on over more pieces is one move.",
    { voice : "For a jump that goes on, say the last square, or every square on the way." },
    "A piece that reaches the far row becomes a king, marked K, and moves both ways.",
  ],
  playToolbarPage("Undo takes back your last move, and the computer's answer to it."),
  SPEAKING,
]
