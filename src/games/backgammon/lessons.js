// "How to play" for backgammon (src/learn/useLesson.js). Each step has the checkers on the
// board ({ mine, theirs }, each side in its own numbering, as rules.js positionFrom takes
// them) and the roll, and for a step where the player moves: want(move), for one checker
// moved with one die. A step with keep : true carries on in the same turn.

import { BAR, OFF } from "./rules.js"

const START = { 24 : 2, 13 : 5, 8 : 3, 6 : 5 }

export const STEPS = [
  { mine : START, theirs : START, roll : null,
    say : "Backgammon is a race. Each of us has fifteen checkers. You win by bringing all of yours home, and then taking them off the board, before I do. The board has twenty four points, the long triangles, numbered one to twenty four. Your checkers travel down the numbers, from twenty four toward one. Mine go the other way." },
  { mine : START, theirs : START, roll : null,
    say : "Points one to six are your home, at the bottom right. At the start you have two checkers on twenty four, five on thirteen, three on eight, and five on six. Say board at any time to hear where everything is." },
  { mine : START, theirs : START, roll : [6, 5],
    say : "Each turn you roll two dice. Each die moves one checker that many points. You rolled six and five. Move a checker from twenty four with the six: say twenty four, eighteen.",
    want : (move) => move.from == 24 && move.to == 18,
    hint : "Not that one. The six takes a checker from twenty four to eighteen. Say twenty four, eighteen.",
    after : "That used the six. The five is left." },
  { keep : true,
    say : "The same checker can use the other die too. Say eighteen, thirteen.",
    want : (move) => move.from == 18 && move.to == 13,
    hint : "Say eighteen, thirteen, to move the same checker five more.",
    after : "Both dice are played, so your turn is over. That checker ran to join the others on thirteen." },
  { mine : START, theirs : START, roll : [3, 3],
    say : "When both dice show the same number, you play it four times. You rolled double three. Say eight, five.",
    want : (move) => move.from == 8 && move.to == 5,
    hint : "Say eight, five, to move a checker three points.",
    after : "That is one of four. In a game you would play three more threes." },
  { mine : START, theirs : START, roll : [5, 3],
    say : "A point with two or more of my checkers on it is closed to you: you can't land there. I have five on nineteen, so with a five your checkers on twenty four can't move. You rolled five and three. Use the five somewhere else: say thirteen, eight.",
    want : (move) => move.from == 13 && move.to == 8,
    hint : "Say thirteen, eight.",
    after : "Good. Two or more of your checkers on a point close it to me in the same way." },
  { mine : START, theirs : { 24 : 2, 13 : 5, 8 : 3, 6 : 4, 5 : 1 }, roll : [4, 2],
    say : "A checker alone on a point can be hit. I have one alone on twenty. You rolled four and two. Hit it: say twenty four, twenty.",
    want : (move) => move.hit,
    hint : "My lone checker is on twenty, four points from your twenty four. Say twenty four, twenty.",
    after : "Hit. My checker goes to the bar, in the middle of the board, and has to start its journey again." },
  { mine : { bar : 1, 24 : 1, 13 : 5, 8 : 3, 6 : 5 }, theirs : START, roll : [4, 3],
    say : "When your checker is hit, it goes to the bar. It must come back in before anything else of yours can move, and it comes in at the far end. A three brings it in on twenty two, and a four on twenty one. You rolled four and three. Say bar, twenty two.",
    want : (move) => move.from == BAR,
    hint : "Your checker on the bar comes in first. Say bar, twenty two.",
    after : "You are back in. If the point you need is closed, that die can't bring you in. If neither die can, you lose your turn." },
  { mine : { 6 : 3, 5 : 3, 4 : 3, 3 : 2, 2 : 2, 1 : 2 }, theirs : { 6 : 5, 5 : 4, 4 : 3, 3 : 3 }, roll : [6, 4],
    say : "When all fifteen of your checkers are home, on points one to six, you start taking them off. A six takes a checker off the six point. You rolled six and four. Say six, off.",
    want : (move) => move.from == 6 && move.to == OFF,
    hint : "Say six, off.",
    after : "One off." },
  { keep : true,
    say : "And the four takes one off the four point. Say four, off.",
    want : (move) => move.from == 4 && move.to == OFF,
    hint : "Say four, off.",
    after : "Two off. The first to take off all fifteen wins." },
  { mine : START, theirs : START, roll : null,
    say : "You must play both dice whenever you can. While you play you can say dice, to hear your roll again, and pips, to hear how far each of us still has to go. You can also say undo, repeat, and board." },
  { mine : START, theirs : START, roll : null,
    say : "Two tips to start with. Keep your checkers in pairs where you can: two on a point are safe, and they block me. And try not to leave a checker alone where I can easily reach it." },
]
