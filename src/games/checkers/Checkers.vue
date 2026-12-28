<!-- Checkers against the computer: first the choices (level, who starts), then the game.
     A move is said as two numbers, the square a piece is on and the square it goes to
     ("eleven fifteen"), as checkers books write them. Every dark square shows its number.
     Everything is said as well as shown, and every button can be spoken. -->
<template>
  <!-- the choices before a game -->
  <div v-if="phase == 'setup'" class="screen">
    <h1>{{ t("Checkers") }}</h1>
    <VoiceLine />
    <h2>{{ t("Level") }}</h2>
    <div class="row">
      <button v-for="l in LEVELS" :key="l" :class="{ chosen : level == l }" @click="setLevel(l)">
        {{ t(LEVEL_LABEL[l]) }}
      </button>
    </div>
    <h2>{{ t("Who starts") }}</h2>
    <div class="row">
      <button :class="{ chosen : playerStarts }" @click="setStarts(true)">{{ t("I Go First") }}</button>
      <button :class="{ chosen : !playerStarts }" @click="setStarts(false)">{{ t("You Go First") }}</button>
    </div>
    <div class="spacer"></div>
    <div class="row">
      <button @click="emit('done')">{{ t("Back") }}</button>
      <button @click="startLesson">{{ t("Learn") }}</button>
      <button class="main" @click="startGame">{{ t("Start") }}</button>
    </div>
  </div>

  <!-- the game -->
  <div v-else class="screen play">
    <VoiceLine />
    <div class="board_area">
      <div class="board">
        <template v-for="row in 8" :key="row">
          <div v-for="column in 8" :key="column" class="square" :class="squareClass(shown(row - 1, column - 1))"
               @click="clicked(shown(row - 1, column - 1))">
            <template v-if="shown(row - 1, column - 1)">
              <!-- the square's number is what the player says, so it is on the piece too -->
              <div v-if="pieceOn(shown(row - 1, column - 1))" class="piece" :class="pieceClass(shown(row - 1, column - 1))">
                <span class="on">{{ shown(row - 1, column - 1) }}</span>
                <span v-if="isKing(pieceOn(shown(row - 1, column - 1)))" class="crown" :aria-label="t('king')">K</span>
              </div>
              <span v-else class="number" :class="{ target : isTarget(shown(row - 1, column - 1)) }">{{ shown(row - 1, column - 1) }}</span>
            </template>
          </div>
        </template>
      </div>
    </div>
    <p v-if="phase == 'learn'" class="quiet key">{{ t("How to play: step {0} of {1}", lesson.index.value + 1, lesson.count) }}</p>
    <p v-else class="quiet key">
      <span class="dot mine"></span>{{ t("You") }}
      <span class="dot theirs"></span>{{ t("Computer") }} ({{ t(LEVEL_LABEL[level]) }})
      <span class="kingkey">K = {{ t("king") }}</span>
    </p>
    <div class="row toolbar">
      <button v-for="tool in tools" :key="tool.label" :disabled="tool.disabled" @click="tool.action()">
        {{ t(tool.label) }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from "vue"
import VoiceLine from "../../components/VoiceLine.vue"
import { say, stopSpeaking } from "../../voice/voice.js"
import { useChoices } from "../../voice/useChoices.js"
import { t, listOf, numberPhrase, numberVocabulary, numbersHeard } from "../../text/text.js"
import { BLACK, WHITE, SQUARES, sideOf, isKing, squareAt, legalMoves, play, newGame, positionsOf, standing,
         sameMove } from "./rules.js"
import { LEVELS, computerMove } from "./computer.js"
import { positionFrom } from "./rules.js"
import { useLesson } from "../../learn/useLesson.js"
import { STEPS } from "./lessons.js"

const emit = defineEmits(["done"])

const LEVEL_LABEL = { easy : "Easy", medium : "Medium", hard : "Hard" }
const SAVED = "checkers"
const N = numberPhrase
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1)

// ---- the choices, kept for the next visit

function saved() {
  try { return JSON.parse(localStorage.getItem(SAVED)) || {} } catch (e) { return {} }
}
const level = ref(LEVELS.includes(saved().level) ? saved().level : "medium")
const playerStarts = ref(saved().playerStarts !== false)
function save() {
  try { localStorage.setItem(SAVED, JSON.stringify({ level : level.value, playerStarts : playerStarts.value })) } catch (e) {}
}
function setLevel(l) {
  level.value = l
  save()
  say(t(LEVEL_LABEL[l]) + ".")
}
function setStarts(player) {
  playerStarts.value = player
  save()
  say(player ? t("You go first.") : t("I go first."))
}

// ---- the game

const phase = ref("setup")            // setup, play, learn (the "how to play" lessons)
const game = ref(newGame())
const thinking = ref(false)
const chosen = ref(0)                 // the square of the piece the player has named, waiting for where it goes
let lastSaid = ""
let gameNumber = 0                    // a new game or leaving stops an answer still on its way

// the side that moves first is Black, as the rules have it
// (in the lessons the player always has the pieces that start on 1 to 12)
const playerSide = computed(() => playerStarts.value || phase.value == "learn" ? BLACK : WHITE)
const position = computed(() => { const all = positionsOf(game.value); return all[all.length - 1] })
const state = computed(() => standing(game.value))
const playersTurn = computed(() => (phase.value == "learn" ? lesson.asking.value : !state.value.over && !thinking.value) &&
  position.value.turn == playerSide.value)
const moves = computed(() => playersTurn.value ? legalMoves(position.value) : [])
const lastMove = computed(() => game.value.moves[game.value.moves.length - 1] || null)

function tell(text) {
  lastSaid = text
  return say(text)
}

// "eleven to fifteen", "fifteen to twenty two to twenty nine"
const route = (move) => [move.from, ...move.path].map(N).join(" " + t("to") + " ")
const example = () => moves.value.length ? N(moves.value[0].from) + ", " + N(moves.value[0].to) : ""

function startGame() {
  gameNumber++
  stopSpeaking()
  game.value = newGame()
  thinking.value = false
  chosen.value = 0
  phase.value = "play"
  if (playerStarts.value)
    tell(t("You go first. Your pieces are at the bottom. Say the number of a piece, then the number of the square it goes to. For example: {0}.", example()))
  else
    computerPlays(t("I go first. Your pieces are at the bottom."))
}

// What to say when the game has ended
function ending() {
  const s = state.value
  if (!s.over)
    return ""
  const player = s.winner == playerSide.value
  const why = { "no pieces" : player ? t("I have no pieces left.") : t("You have no pieces left."),
                "no moves" : player ? t("I have no move left.") : t("You have no move left."),
                quiet : t("Forty moves each with no capture and no new king."),
                repeated : t("The same position three times.") }[s.why]
  const result = s.winner == 0 ? t("It's a draw.") : player ? t("You win!") : t("I win.")
  return why + " " + result + " " + t("Say new game to play again.")
}

function playerMoves(move) {
  if (!playersTurn.value)
    return
  if (phase.value == "learn") {
    // the lesson says whether it is the move it asked for, and then it is shown
    chosen.value = 0
    if (lesson.tried(move))
      game.value = { ...game.value, moves : [...game.value.moves, move] }
    return
  }
  stopSpeaking()
  chosen.value = 0
  game.value = { ...game.value, moves : [...game.value.moves, move] }
  if (state.value.over)
    tell(ending())
  else
    computerPlays(move.crowns ? t("You have a king.") : "")
}

function computerPlays(before) {
  thinking.value = true
  const thisGame = gameNumber
  // after a moment: the player's move is drawn first (the hard level thinks for about a second)
  setTimeout(() => {
    if (thisGame != gameNumber)
      return
    const move = computerMove(position.value, level.value)
    game.value = { ...game.value, moves : [...game.value.moves, move] }
    thinking.value = false
    const said = [before,
                  move.captured.length ? t("I jump {0}.", route(move)) : t("I play {0}.", route(move)),
                  move.crowns ? t("That makes a king.") : ""]
    if (state.value.over)
      said.push(ending())
    else if (moves.value[0]?.captured.length)
      said.push(t("You must jump."))
    else if (game.value.moves.length == 1)
      said.push(t("Say the number of a piece, then the number of the square it goes to. For example: {0}.", example()))
    tell(said.filter((s) => s).join(" "))
  }, 350)
}

// ---- what the player said: one number (a piece, or where the chosen piece goes) or
// several (a piece and where it goes; for a jump that goes on, the last square or all of them)

// the legal moves a list of numbers can mean
function movesFor(numbers) {
  const [from, ...rest] = numbers
  return moves.value.filter((m) => m.from == from &&
    ((rest.length == 1 && m.to == rest[0]) || rest.every((square, i) => m.path[i] == square)))
}

function heardNumbers(text) {
  if (!playersTurn.value)
    return
  const readings = numbersHeard(text, SQUARES, [t("to"), "command"])
  if (readings.length == 0)
    return
  // a reading that is a whole move
  for (const numbers of readings) {
    const full = numbers.length == 1 && chosen.value ? [chosen.value, numbers[0]] : numbers
    if (full.length >= 2) {
      const found = movesFor(full)
      if (found.length == 1)
        return playerMoves(found[0])
      if (found.length > 1)
        return tell(t("There is more than one way. Say every square: for example, {0}.", [found[0].from, ...found[0].path].map(N).join(", ")))
    }
  }
  // a reading that is one number: a piece, or the only move that ends there
  for (const numbers of readings) {
    if (numbers.length != 1)
      continue
    const square = numbers[0]
    const from = moves.value.filter((m) => m.from == square)
    if (from.length == 1)
      return playerMoves(from[0])
    if (from.length > 1) {
      chosen.value = square
      const ends = [...new Set(from.map((m) => m.to))].map(N)
      return tell(capital(t("{0}, to where?", N(square))) + " " +
                  capital(ends.slice(0, -1).join(", ") + (ends.length > 1 ? " " + t("or") + " " : "") + ends[ends.length - 1]) + ".")
    }
    const to = moves.value.filter((m) => m.to == square)
    if (to.length == 1 && !chosen.value)
      return playerMoves(to[0])
  }
  // none of it is a move: say why
  const numbers = readings[0]
  const mustJump = moves.value[0]?.captured.length > 0
  const jumps = () => listOf(moves.value.slice(0, 3).map(route))
  const piece = position.value.board[numbers[0]]
  if (numbers.length == 1 && chosen.value)
    tell(capital(t("{0} can't go to {1}.", N(chosen.value), N(numbers[0]))))
  else if (sideOf(piece) != playerSide.value)
    tell(t("You have no piece on {0}.", N(numbers[0])))
  else if (mustJump)
    tell(t("You must jump: {0}.", jumps()))
  else if (numbers.length == 1)
    tell(t("The piece on {0} can't move.", N(numbers[0])))
  else
    tell(capital(t("{0} can't go to {1}.", N(numbers[0]), N(numbers[numbers.length - 1]))))
}

// ---- by tapping: a piece, then where it goes

function clicked(square) {
  if (!square || !playersTurn.value)
    return
  if (chosen.value) {
    const found = moves.value.filter((m) => m.from == chosen.value && m.to == square)
    if (found.length > 0)
      return playerMoves(found[0])
  }
  const from = moves.value.filter((m) => m.from == square)
  if (from.length == 1 && !chosen.value)
    playerMoves(from[0])
  else if (from.length > 0)
    chosen.value = square
  else if (sideOf(position.value.board[square]) == playerSide.value && moves.value[0]?.captured.length)
    tell(t("You must jump: {0}.", listOf(moves.value.slice(0, 3).map(route))))
  else
    chosen.value = 0
}

// Takes back the player's last move, with the computer's answer to it if there was one
function undo() {
  if (thinking.value)
    return
  const left = game.value.moves.slice()
  let playersMoveGone = false
  while (left.length > 0 && !playersMoveGone) {
    // the moves alternate, and the first is the player's when the player starts
    playersMoveGone = ((left.length - 1) % 2 == 0) == playerStarts.value
    left.pop()
  }
  if (!playersMoveGone) {
    tell(t("Nothing to take back."))
    return
  }
  stopSpeaking()
  chosen.value = 0
  game.value = { ...game.value, moves : left }
  tell(t("Taken back. Your turn."))
}

function repeat() {
  if (lastSaid)
    say(lastSaid)
}

// The board in words: where each side's men and kings are
function describeBoard() {
  const where = { mine : { men : [], kings : [] }, theirs : { men : [], kings : [] } }
  for (let square = 1; square <= SQUARES; square++) {
    const piece = position.value.board[square]
    if (piece)
      where[sideOf(piece) == playerSide.value ? "mine" : "theirs"][isKing(piece) ? "kings" : "men"].push(N(square))
  }
  const parts = []
  if (where.mine.men.length) parts.push(t("Your men are on {0}.", listOf(where.mine.men)))
  if (where.mine.kings.length) parts.push(t("Your kings are on {0}.", listOf(where.mine.kings)))
  if (where.theirs.men.length) parts.push(t("My men are on {0}.", listOf(where.theirs.men)))
  if (where.theirs.kings.length) parts.push(t("My kings are on {0}.", listOf(where.theirs.kings)))
  return parts.join(" ")
}

function help() {
  say(t("Say the number of a piece, then the number of the square it goes to. When you can jump, you must. You can also say: undo, repeat, board, new game, or done."))
}

// ---- the board as shown: the player's side is at the bottom

// the square shown in a row and column of the screen (0 for a light square)
function shown(row, column) {
  return playerSide.value == WHITE ? squareAt(row, column) : squareAt(7 - row, 7 - column)
}
const pieceOn = (square) => position.value.board[square]
function pieceClass(square) {
  const piece = pieceOn(square)
  return {
    mine : sideOf(piece) == playerSide.value,
    theirs : sideOf(piece) != playerSide.value,
    king : isKing(piece),
    movable : playersTurn.value && moves.value.some((m) => m.from == square),
    chosen : chosen.value == square,
  }
}
const isTarget = (square) => !!chosen.value && moves.value.some((m) => m.from == chosen.value && m.to == square)
function squareClass(square) {
  if (!square)
    return { light : true }
  const last = lastMove.value
  return { dark : true, last : last && (last.from == square || last.path.includes(square)) }
}

// ---- the "how to play" lessons (learn/useLesson.js)

const lesson = useLesson({
  steps : STEPS.map((step) => ({ ...step, say : t(step.say), hint : step.hint && t(step.hint), after : step.after && t(step.after) })),
  show(step) {
    chosen.value = 0
    game.value = newGame(positionFrom(step.pieces, BLACK))
  },
  finished() {
    phase.value = "setup"
    game.value = newGame()
    say(t("Checkers. Say start to play, or learn to hear it again."))
  },
})
function startLesson() {
  gameNumber++
  thinking.value = false
  phase.value = "learn"
  lesson.start()
}
const lessonTools = [
  { label : "Back", action : () => lesson.back() },
  { label : "Repeat", action : () => lesson.repeat() },
  { label : "Next", action : () => lesson.next() },
  { label : "Done", action : () => lesson.leave() },
]

// ---- the buttons, which are also what the player can say (never more than five)

const tools = computed(() => phase.value == "learn" ? lessonTools : [
  { label : "New Game", action : startGame },
  { label : "Undo", action : undo, disabled : thinking.value || game.value.moves.length < (playerStarts.value ? 1 : 2) },
  { label : "Repeat", action : repeat },
  { label : "Board", action : () => say(describeBoard()) },
  { label : "Done", action : () => { phase.value = "setup"; gameNumber++; stopSpeaking(); say(t("Checkers.")) } },
])

const setupChoices = [
  ...LEVELS.map((l) => ({ label : LEVEL_LABEL[l], action : () => setLevel(l) })),
  { label : "I Go First", action : () => setStarts(true) },
  { label : "You Go First", action : () => setStarts(false) },
  { label : "Learn", action : startLesson },
  { label : "Start", action : startGame },
  { label : "Back", action : () => emit("done") },
]
// the numbers: every word a square's number can have, so any square can be heard and a
// move that isn't legal gets an answer
// (not "to": it sounds like "two", and "twenty two" came out as "twenty to". numbersHeard
// reads a "two" between numbers either way)
const numberWords = numberVocabulary(SQUARES)
const playChoices = computed(() => [
  ...tools.value,
  ...(phase.value == "learn" ? [] : [{ label : "Help", action : help }]),
  { label : "numbers", words : numberWords, action : heardNumbers },
])
useChoices(() => phase.value == "setup" ? setupChoices : playChoices.value, (text) => {
  if (phase.value != "setup")
    heardNumbers(text)
})

say(t("Checkers. {0}. {1} Say start, or say learn to hear how to play.", t(LEVEL_LABEL[level.value]),
      playerStarts.value ? t("You go first.") : t("I go first.")))

onBeforeUnmount(() => { gameNumber++; stopSpeaking() })
</script>

<style scoped>
.play { gap : 0.7rem; }
.board_area { flex : 1; display : flex; align-items : center; justify-content : center; min-height : 0; }
.board {
  width : min(100%, calc(100vh - 17rem));
  max-width : 36rem;
  aspect-ratio : 1;
  display : grid;
  grid-template-columns : repeat(8, 1fr);
  border : 0.4rem solid var(--navy);
  border-radius : 0.6rem;
  overflow : hidden;
}
.square { position : relative; aspect-ratio : 1; }
.square.light { background : #efe6d2; }
.square.dark { background : #5d7a5a; cursor : pointer; }
.square.dark.last { background : #7f9a62; }
.number {
  position : absolute; inset : 0; display : flex; align-items : center; justify-content : center;
  font-size : clamp(0.8rem, 3.6vmin, 1.5rem); font-weight : 700; color : rgba(255, 255, 255, 0.75); line-height : 1;
}
/* where the chosen piece can go */
.number.target { color : var(--navy); }
.number.target::before { content : ""; position : absolute; inset : 16%; border-radius : 50%; background : rgba(255, 255, 255, 0.9); z-index : -1; }
.square { z-index : 0; }
.piece {
  position : absolute; inset : 9%; border-radius : 50%;
  display : flex; align-items : center; justify-content : center;
  box-shadow : 0 2px 0 rgba(0, 0, 0, 0.35);
}
.piece .on { font-size : clamp(0.8rem, 3.8vmin, 1.6rem); font-weight : 800; line-height : 1; z-index : 1; }
.piece.mine { background : var(--gold); color : var(--navy); }
.piece.theirs { background : var(--red); color : white; }
/* the computer's pieces also have a ring, for anyone who can't tell the colours apart */
.piece.theirs::after { content : ""; position : absolute; inset : 9%; border-radius : 50%; border : 2px solid rgba(255, 255, 255, 0.85); }
.piece.movable { box-shadow : 0 2px 0 rgba(0, 0, 0, 0.35), 0 0 0 3px rgba(255, 255, 255, 0.9); }
.piece.chosen { box-shadow : 0 0 0 5px white, 0 0 0 9px var(--navy); }
/* a king: a K on a badge at the corner of the piece */
.crown {
  position : absolute; top : -12%; right : -12%; width : 46%; height : 46%; border-radius : 50%;
  display : flex; align-items : center; justify-content : center; z-index : 2;
  background : var(--navy); color : white; font-weight : 800; font-size : clamp(0.55rem, 2.3vmin, 0.95rem); line-height : 1;
  border : 2px solid white;
}
.key { text-align : center; font-size : 0.95rem; }
.dot { display : inline-block; width : 0.9em; height : 0.9em; border-radius : 50%; margin : 0 0.35em 0 0.9em; vertical-align : -0.08em; }
.dot.mine { background : var(--gold); }
.dot.theirs { background : var(--red); }
.kingkey { margin-left : 0.9em; }
.toolbar button { font-size : 1rem; padding : 0.6rem 0.2rem; }
</style>
