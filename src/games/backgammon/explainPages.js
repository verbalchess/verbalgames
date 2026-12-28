// Explain, while playing Backgammon (explain/explain.js says how pages are written)
import { SPEAKING, playToolbarPage } from "../../explain/pages.js"

export const PLAY_PAGES = [
  [
    "The points are numbered 1 to 24 from your side. You move from 24 down to 1. Your home is 1 to 6, at the bottom right.",
    "Everything is said in these numbers, the computer's moves too.",
    { voice : "You roll your own dice. When it is your turn, say “~Roll~”, or tap Roll on the board. “shake” works too." },
    { touch : "You roll your own dice. When it is your turn, tap Roll on the board." },
    { voice : "Say the point a checker is on, then the point it goes to: “~13~ ~8~”. One number is enough when it leaves no doubt." },
    { voice : "From the bar, say “~bar~”. To take a checker off, say its point, then “~off~”: “~6~ ~off~”." },
    { voice : "“~Dice~” says your roll again. “~Pips~” says how far each side still has to go." },
    "By hand: tap the point a checker is on, then the point it goes to. The places it can go are marked, with one die or with both. You can also drag the checker there.",
    "To take a checker off, tap it, then Off, at the bottom right. Tapping the chosen checker again lets go of it.",
  ],
  [
    ...playToolbarPage("Undo takes back your last step this turn. With no step made yet, it takes back your whole last turn and the computer's answer. The dice stay as they were rolled."),
    "The dice of a whole game are rolled by your own device when the game starts. Nothing favors either side.",
  ],
  SPEAKING,
]
