<!-- Checkers against the computer: its menu (Play, Learn, Preferences), then the game.
     A move is said as two numbers, the square a piece is on and the square it goes to
     ("eleven fifteen"), as checkers books write them. Every dark square shows its number.
     Everything is said as well as shown, and every button can be spoken. -->
<template>
  <GameMenu v-if="phase == 'menu'" :title="t('Checkers')" :summary="summary"
            @play="playGame" @learn="startLesson" @preferences="showPreferences" @explain="explain" @done="emit('done')" />
  <ChoicesScreen v-else-if="phase == 'prefs'" :title="t('Checkers')" :groups="prefGroups"
                 @explain="explain" @done="showMenu" />

  <!-- the game -->
  <div v-else class="screen play">
    <TopLine :title="t('Checkers')" @done="done" />
    <VoiceLine />
    <div class="board_area">
      <div class="board">
        <template v-for="row in 8" :key="row">
          <div v-for="column in 8" :key="column" class="square" :class="squareClass(shown(row - 1, column - 1))"
               :data-square="shown(row - 1, column - 1)" @click="clicked(shown(row - 1, column - 1))">
            <template v-if="shown(row - 1, column - 1)">
              <!-- the square's number is what the player says, so it is on the piece too -->
              <div v-if="pieceOn(shown(row - 1, column - 1))" class="piece" :class="pieceClass(shown(row - 1, column - 1))">
                <span class="on">{{ shown(row - 1, column - 1) }}</span>
                <span v-if="isKing(pieceOn(shown(row - 1, column - 1)))" class="crown" :aria-label="t('king')">K</span>
              </div>
              <!-- a piece that is being jumped stays until the jump has passed over it -->
              <div v-else-if="jumped[shown(row - 1, column - 1)]" class="piece" :class="jumped[shown(row - 1, column - 1)]"></div>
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
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue"
import VoiceLine from "../../components/VoiceLine.vue"
import GameMenu from "../../components/GameMenu.vue"
import ChoicesScreen from "../../components/ChoicesScreen.vue"
import TopLine from "../../components/TopLine.vue"
import { load, store } from "../../saved.js"
import { showExplain } from "../../explain/explain.js"
import { gameMenuPages, gamePreferencesPages, LEARN_PAGES } from "../../explain/pages.js"
import { PLAY_PAGES } from "./explainPages.js"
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

const saved = () => load(SAVED)
const level = ref(LEVELS.includes(saved().level) ? saved().level : "medium")
const playerStarts = ref(saved().playerStarts !== false)
function save() {
  // a game that was left was played with the old choices: Play starts a new one
  store(SAVED, { level : level.value, playerStarts : playerStarts.value, game : null })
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

const phase = ref("menu")             // menu, prefs, play, learn (the "how to play" lessons)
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

function startGame() {
  gameNumber++
  stopSpeaking()
  game.value = newGame()
  thinking.value = false
  chosen.value = 0
  phase.value = "play"
  if (playerStarts.value)
    tell(t("Let's play."))
  else
    computerPlays(t("Let's play."))
}

// ---- a game that isn't finished is kept, with whether the player was in it: Play
// goes back to it, and so does coming back to the program (saved.js)

watch([phase, game], () => {
  if (phase.value == "play")
    store(SAVED, { game : state.value.over ? null : { moves : game.value.moves }, playing : !state.value.over })
  else if (phase.value == "menu")
    store(SAVED, { playing : false })
})

// the game that was left, played through again by the rules, or null
function keptGame() {
  const kept = saved().game?.moves
  if (!Array.isArray(kept) || kept.length == 0)
    return null
  try {
    let again = newGame()
    for (const move of kept) {
      const all = positionsOf(again)
      const legal = legalMoves(all[all.length - 1]).find((m) => sameMove(m, move))
      if (!legal)
        return null
      again = { ...again, moves : [...again.moves, legal] }
    }
    return standing(again).over ? null : again
  } catch (e) {
    return null
  }
}

// Play: back to the game that was left, or a new one
function playGame() {
  const kept = keptGame()
  if (!kept)
    return startGame()
  gameNumber++
  stopSpeaking()
  game.value = kept
  thinking.value = false
  chosen.value = 0
  phase.value = "play"
  const before = t("Back to your game.")
  if (position.value.turn == playerSide.value)
    tell(before + " " + t("Your turn.") + (moves.value[0]?.captured.length ? " " + t("You must jump.") : ""))
  else
    computerPlays(before)
}

function leave() {
  gameNumber++
  stopSpeaking()
  showMenu()
}

// Done, at the top of the game and the lessons
function done() {
  if (phase.value == "learn")
    lesson.leave()
  else
    leave()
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
  // after a moment: the player's piece arrives first, and an instant answer is hard to follow
  // (the hard level then thinks for about a second)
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
    tell(said.filter((s) => s).join(" "))
  }, 800)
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

// Explain: this screen's pages (explain/explain.js)
function explain() {
  stopSpeaking()
  showExplain(t("Checkers"), phase.value == "menu" ? gameMenuPages(true) : phase.value == "prefs" ? gamePreferencesPages(true)
    : phase.value == "learn" ? LEARN_PAGES : PLAY_PAGES)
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
  return { dark : true, last : last && (last.from == square || last.path.includes(square)), sliding : sliding.value == square }
}

// ---- the piece just moved is seen sliding to its square, hop by hop for a jump, and
// the pieces it jumps stay until it has passed over them. The computer's piece goes
// slower, to be followed. Anything else (undo, a new game, a lesson's position) is
// simply shown.

const STILL = typeof matchMedia == "function" && matchMedia("(prefers-reduced-motion: reduce)").matches
const MY_HOP_MS = 260, ITS_HOP_MS = 600
const sliding = ref(0)                // the square the moving piece is going to
const jumped = ref({})                // square: the class of a jumped piece still shown
let slide = 0                         // a newer move drops what was still being shown

// where a square is on the screen: its row and column there
function placeOf(square) {
  for (let row = 0; row < 8; row++)
    for (let column = 0; column < 8; column++)
      if (shown(row, column) == square)
        return { row, column }
}

watch(() => game.value.moves, (now, before) => {
  const mine = ++slide
  sliding.value = 0
  jumped.value = {}
  if (STILL || now.length != before.length + 1 || !before.every((move, i) => sameMove(move, now[i])))
    return
  const move = now[now.length - 1]
  const all = positionsOf(game.value)
  const was = all[all.length - 2].board             // the board before the move
  const its = sideOf(was[move.from]) != playerSide.value
  const hop = its ? ITS_HOP_MS : MY_HOP_MS
  const end = placeOf(move.to)
  // a piece is 82% of its square, so a square is 122% of the piece
  const frames = [move.from, ...move.path].map((square) => {
    const at = placeOf(square)
    return { transform : `translate(${(at.column - end.column) * 122}%, ${(at.row - end.row) * 122}%)` }
  })
  jumped.value = Object.fromEntries(move.captured.map((square) =>
    [square, { [sideOf(was[square]) == playerSide.value ? "mine" : "theirs"] : true, king : isKing(was[square]) }]))
  move.captured.forEach((square, i) => setTimeout(() => {
    if (mine == slide)
      jumped.value = { ...jumped.value, [square] : null }
  }, hop * (i + 0.6)))
  sliding.value = move.to
  nextTick(() => {
    const piece = document.querySelector(`.square[data-square="${move.to}"] .piece`)
    const moving = piece?.animate?.(frames, { duration : hop * move.path.length, easing : "ease-in-out" })
    const landed = () => {
      if (mine == slide) {
        sliding.value = 0
        jumped.value = {}
      }
    }
    if (moving)
      moving.finished.then(landed, landed)
    else
      landed()
  })
})

// ---- the "how to play" lessons (learn/useLesson.js)

const lesson = useLesson({
  steps : STEPS.map((step) => ({ ...step, say : t(step.say), hint : step.hint && t(step.hint), after : step.after && t(step.after) })),
  show(step) {
    chosen.value = 0
    game.value = newGame(positionFrom(step.pieces, BLACK))
  },
  finished() {
    game.value = newGame()
    showMenu()
  },
})
function startLesson() {
  gameNumber++
  thinking.value = false
  phase.value = "learn"
  lesson.start()
}
// said as "explain", or "help"
const EXPLAIN = { label : "Explain", words : ["explain", "help"], action : () => explain() }
const lessonTools = [
  { label : "Back", action : () => lesson.back() },
  { label : "Say", action : () => lesson.sayStep() },
  { label : "Next", action : () => lesson.next() },
  EXPLAIN,
]

// ---- the buttons, which are also what the player can say (never more than five)

const tools = computed(() => phase.value == "learn" ? lessonTools : [
  { label : "New Game", action : startGame },
  { label : "Undo", action : undo, disabled : thinking.value || game.value.moves.length < (playerStarts.value ? 1 : 2) },
  { label : "Repeat", action : repeat },
  { label : "Board", action : () => say(describeBoard()) },
  EXPLAIN,
])

// ---- the game's menu and its preferences

const summary = computed(() => keptGame() && phase.value == "menu" ? t("Goes back to your game.")
  : t(LEVEL_LABEL[level.value]) + "." + " " + (playerStarts.value ? t("You go first.") : t("I go first.")))
const prefGroups = computed(() => [
  { title : "Level", options : LEVELS.map((l) => ({ label : LEVEL_LABEL[l], chosen : level.value == l, action : () => setLevel(l) })) },
  { title : "Who starts", options : [
    { label : "I Go First", chosen : playerStarts.value, action : () => setStarts(true) },
    { label : "You Go First", chosen : !playerStarts.value, action : () => setStarts(false) },
  ] },
])
function showMenu() {
  phase.value = "menu"
  say(t("Checkers. Say play, learn, or preferences."))
}
function showPreferences() {
  phase.value = "prefs"
  say(t("Preferences. {0}. {1}", t(LEVEL_LABEL[level.value]),
        playerStarts.value ? t("You go first.") : t("I go first.")))
}
const DONE = (action) => [{ label : "Done", action }, { label : "Back", action }]
const menuChoices = [
  { label : "Play", action : () => playGame() },
  { label : "Learn", action : startLesson },
  { label : "Preferences", action : showPreferences },
  EXPLAIN,
  ...DONE(() => emit("done")),
]
const prefsChoices = computed(() => [...prefGroups.value.flatMap((group) => group.options), EXPLAIN, ...DONE(showMenu)])
const playDone = { label : "Done", action : () => done() }
// the numbers: every word a square's number can have, so any square can be heard and a
// move that isn't legal gets an answer
// (not "to": it sounds like "two", and "twenty two" came out as "twenty to". numbersHeard
// reads a "two" between numbers either way)
const numberWords = numberVocabulary(SQUARES)
const playChoices = computed(() => [
  ...tools.value,
  playDone,
  { label : "numbers", words : numberWords, action : heardNumbers },
])
const playing = () => phase.value == "play" || phase.value == "learn"
useChoices(() => phase.value == "menu" ? menuChoices : phase.value == "prefs" ? prefsChoices.value : playChoices.value, (text) => {
  if (playing())
    heardNumbers(text)
})

// back where the player was: in a game, or at the game's menu
if (saved().playing)
  playGame()
else
  showMenu()

onBeforeUnmount(() => { gameNumber++; stopSpeaking() })
</script>

<style scoped>
.play { gap : 0.7rem; }
.board_area { flex : 1; display : flex; align-items : center; justify-content : center; min-height : 0; }
.board {
  width : min(100%, calc(100vh - 20.5rem));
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
/* the square a piece is sliding to: the piece passes over the others */
.square.sliding { z-index : 5; }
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
</style>
