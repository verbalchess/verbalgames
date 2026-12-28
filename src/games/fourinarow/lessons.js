// "How to play" for four in a row (src/learn/useLesson.js). Each step has the columns
// already played, in order (the player's disc first), and for a step where the player
// moves: want(column), with columns counted from 0.

export const STEPS = [
  { moves : [],
    say : "Four in a row is played on a board with seven columns, numbered one to seven from left to right. You and I take turns. Each turn, one of us drops a disc into a column, and it falls to the lowest empty place. The first to get four discs in a line wins." },
  { moves : [],
    say : "Try it. Say four, to drop a disc into the middle column.",
    want : (column) => column == 3,
    hint : "That's another column. Say four, for the middle one.",
    after : "Good. Your disc fell to the bottom of column four." },
  { moves : [3, 3],
    say : "Now I have dropped a disc into the same column. It sits on top of yours: discs stack up." },
  { moves : [1, 1, 2, 2, 3, 6],
    say : "Here you have three discs side by side on the bottom row, in columns two, three and four. A fourth beside them wins. Say one, or five.",
    want : (column) => column == 0 || column == 4,
    hint : "That doesn't make four. Your three are in columns two, three and four: say one, or five.",
    after : "Four in a row, across. That wins the game." },
  { moves : [0, 5, 2, 5, 0, 5],
    say : "A line can also go straight up, or on a diagonal. And you have to stop mine. I have three discs stacked in column six, and one more wins. Block me: say six.",
    want : (column) => column == 5,
    hint : "I would still win in column six. Say six to block me.",
    after : "Blocked. I can't finish that line now." },
  { moves : [],
    say : "The game ends when one of us has four in a line, or when the board is full, which is a draw. While you play you can say undo, to take a move back. Say repeat, to hear me again. And say board, to hear where every disc is." },
  { moves : [],
    say : "One tip. The middle column is the strongest, because more lines pass through it. That's all there is to it." },
]
