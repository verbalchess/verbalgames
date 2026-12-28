// "How to play" for checkers (src/learn/useLesson.js). In the lessons the player has the
// pieces that start on squares 1 to 12, shown at the bottom. Each step has the pieces on
// the board ({ black, white, blackKings, whiteKings }: the player is Black here, as the
// rules call the side that moves first), and for a step where the player moves:
// want(move), with the move as rules.js gives it.

import { notation } from "./rules.js"

const START = { black : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], white : [21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32] }

export const STEPS = [
  { pieces : START,
    say : "Checkers is played on the dark squares of the board. Every dark square has a number, from one to thirty two, and a piece shows the number of the square it is on. Your twelve pieces are at the bottom, on squares one to twelve. Mine are at the top, on twenty one to thirty two." },
  { pieces : START,
    say : "A piece moves one square diagonally forward, to an empty square. To move, say the square the piece is on, then the square it goes to. Try it: say eleven, fifteen.",
    want : (move) => notation(move) == "11-15",
    hint : "That is a move, but not the one I asked for. Say eleven, fifteen.",
    after : "Good. Your piece went from eleven to fifteen." },
  { pieces : { black : [15, 1, 2, 3], white : [18, 30, 31, 32] },
    say : "When one of my pieces is diagonally in front of yours, and the square behind it is empty, you jump over it, and it comes off the board. My piece is on eighteen. Jump it: say fifteen, twenty two.",
    want : (move) => notation(move) == "15x22",
    after : "You jumped my piece and took it. In checkers, when you can jump, you must." },
  { pieces : { black : [6, 1, 2], white : [10, 18, 31, 32] },
    say : "A jump can go on. If your piece lands where it can jump again, it does, in the same move. Here your piece on six can jump two of mine, one after the other. Say six, twenty two.",
    want : (move) => notation(move) == "6x15x22",
    after : "Two pieces in one move." },
  { pieces : { black : [26, 1], white : [13, 14] },
    say : "A piece that reaches the far row becomes a king. Yours on twenty six is one step away. Say twenty six, thirty.",
    want : (move) => move.from == 26 && move.crowns,
    after : "That's a king. It is marked with a K. A king moves and jumps backward as well as forward." },
  { pieces : START,
    say : "You win when I have no pieces left, or no move that I can make. While you play you can say undo, to take a move back. Say repeat, to hear me again. And say board, to hear where every piece is." },
  { pieces : START,
    say : "Two tips. Keep the pieces on your back row at home for as long as you can: they stop me making kings. And when you are a piece ahead, trading pieces helps you." },
]
