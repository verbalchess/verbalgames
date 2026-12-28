// The Explain pages every game shares, and the ones for the screens that aren't games.
// How a page is written is in explain.js. A game's own page about playing is in the
// game's folder (explainPages.js).

// the last page of most screens: how to speak to the program
export const SPEAKING = [
  { voice : "Say what is written on a button. Every button is a voice command." },
  { voice : "You can say ~command~ first: “~command~ ~Undo~”. It helps where other people are talking." },
  { voice : "The line near the top shows the last thing said to you, and what was heard. A word that was misheard can be seen there." },
  { voice : "On every screen, “~Explain~” brings up pages like these, and “~Done~” goes back." },
  { touch : "You are playing by tapping, and the program isn't listening. To play by voice, choose Use Voice in Preferences, on the main screen." },
  "The program speaks its moves and a few words at a time. Longer things, like these pages, it reads only when you ask: Say.",
]

export const MAIN_PAGES = [
  [
    { voice : "This is the list of games. Say the name of a game, or tap it: “~Four in a Row~”, “~Checkers~”, “~Backgammon~”." },
    { touch : "This is the list of games. Tap a game." },
    "Every game has the same three things: Play, Learn, and its own Preferences.",
    "What's New has the news about Verbal Games. Preferences on this screen is for the whole program.",
    "The program remembers where you were. If you leave in the middle of a game, you come back to it.",
  ],
  SPEAKING,
]

export const PREFERENCES_PAGES = [
  [
    "Voice: with Use Voice, the program listens for what is on the buttons. With Tap Only it stops listening and lets go of the microphone. It still speaks.",
    "Show Landing Page is the page you saw on your first visit.",
    "Keep in Touch is how to write to Henry, who makes Verbal Games. About says what the program is made with.",
    "A game's level is in that game's own Preferences.",
    { voice : "Say: “~Use Voice~”, “~Tap Only~”, “~Show Landing Page~”, “~Keep in Touch~”, “~About~”, “~Done~”." },
  ],
]

export const NEWS_PAGES = [
  [
    "The news about Verbal Games, the newest first. What you haven't seen before is marked New.",
    "Say reads the news aloud. Say it again to stop.",
    { voice : "Say: “~Say~”, “~Done~”." },
  ],
]

// a game's menu; whoStarts: the game has that choice too
export const gameMenuPages = (whoStarts) => [
  [
    "Play starts a game against the computer. If you left a game unfinished, Play goes back to it.",
    "Learn teaches the game from the start, one step at a time. You make the moves it teaches.",
    whoStarts ? "Preferences has the level, and who goes first." : "Preferences has the level.",
    { voice : "Say: “~Play~”, “~Learn~”, “~Preferences~”, “~Done~”." },
  ],
  SPEAKING,
]

export const gamePreferencesPages = (whoStarts) => [
  [
    "The level is how well the computer plays: Easy, Medium or Hard.",
    ...(whoStarts ? ["Who starts: I Go First means you make the first move. You Go First means the computer does."] : []),
    "Your choice is kept for next time. Changing it drops a game you left unfinished: Play then starts a new one.",
    { voice : whoStarts ? "Say the one you want: “~Easy~”, “~Medium~”, “~Hard~”, “~I Go First~”, “~You Go First~”. Then “~Done~”."
                        : "Say the one you want: “~Easy~”, “~Medium~”, “~Hard~”. Then “~Done~”." },
  ],
]

export const LEARN_PAGES = [
  [
    "Learn goes one step at a time. Each step is shown in the line near the top, to read at your own pace. It isn't read aloud unless you ask: Say.",
    "When a step asks for a move, make it, by voice or by tapping. A wrong move does no harm: the step says what it wanted.",
    "Next goes on. Back goes to the step before. Done, at the top, leaves.",
    { voice : "Say: “~Next~”, “~Back~”, “~Say~”, “~Done~”." },
  ],
]

// the toolbar while playing; undo: what Undo takes back in this game
export const playToolbarPage = (undo) => [
  "New Game starts over.",
  undo,
  "Repeat says the last thing again. Board describes the board in words.",
  "Done, at the top, leaves. The game is kept, and Play goes back to it.",
  { voice : "Say: “~New Game~”, “~Undo~”, “~Repeat~”, “~Board~”, “~Done~”." },
]
