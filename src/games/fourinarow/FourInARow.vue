<!-- Four in a row against the computer: its menu (Play, Learn, Preferences), then
     the game. Everything is said as well as shown, and every button can be spoken. -->
<template>
  <GameMenu v-if="phase == 'menu'" :title="t('Four in a Row')" :summary="summary"
            @play="playGame" @learn="startLesson" @preferences="showPreferences" @explain="explain" @done="emit('done')" />
  <ChoicesScreen v-else-if="phase == 'prefs'" :title="t('Four in a Row')" :groups="prefGroups"
                 @explain="explain" @done="showMenu" />

  <!-- the game -->
  <div v-else class="screen play">
    <TopLine :title="t('Four in a Row')" @done="done" />
    <VoiceLine />
    <div class="board_area">
      <div class="board" :style="{ '--columns' : COLUMNS, '--rows' : ROWS }">
        <button v-for="c in COLUMNS" :key="'n' + c" class="number" :disabled="!canDrop(c - 1)"
                :aria-label="t('Column {0}', c)" @click="playerPlays(c - 1)">{{ c }}</button>
        <template v-for="r in ROWS" :key="'r' + r">
          <div v-for="c in COLUMNS" :key="c + '-' + r" class="cell" @click="playerPlays(c - 1)">
            <div class="hole" :class="holeClass(c - 1, ROWS - r)">
              <!-- the disc just played, on its way down -->
              <div v-if="isFalling(c - 1, ROWS - r)" class="faller" :class="falling.mine ? 'mine' : 'theirs'"
                   :style="{ '--rows' : falling.rows, '--ms' : falling.ms + 'ms' }" @animationend="falling = null"></div>
            </div>
          </div>
        </template>
      </div>
    </div>
    <p v-if="phase == 'learn'" class="quiet key">{{ t("How to play: step {0} of {1}", lesson.index.value + 1, lesson.count) }}</p>
    <p v-else class="quiet key">
      <span class="dot mine"></span>{{ t("You") }}
      <span class="dot theirs"></span>{{ t("Computer") }} ({{ t(LEVEL_LABEL[level]) }})
    </p>
    <div class="row toolbar">
      <button v-for="tool in tools" :key="tool.label" :disabled="tool.disabled" @click="tool.action()">
        {{ t(tool.label) }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue"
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
import { t, numberWord, listOf } from "../../text/text.js"
import { COLUMNS, ROWS, boardFromMoves, canPlay, isFull, lineDirection, lineThrough,
         playerToMove } from "./rules.js"
import { LEVELS, computerMove } from "./computer.js"
import { useLesson } from "../../learn/useLesson.js"
import { STEPS } from "./lessons.js"

const emit = defineEmits(["done"])

const LEVEL_LABEL = { easy : "Easy", medium : "Medium", hard : "Hard" }
const SAVED = "fourinarow"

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
const moves = ref([])                 // the columns played, in order
const winLine = ref(null)             // the four discs, when someone has won
const thinking = ref(false)
let lastSaid = ""
let game = 0                          // a new game or leaving stops an answer still on its way

const board = computed(() => boardFromMoves(moves.value))
const over = computed(() => winLine.value != null || isFull(board.value))
// the player is 1 when starting, otherwise 2
// (in the lessons the player always has the first disc)
const playerNumber = computed(() => playerStarts.value || phase.value == "learn" ? 1 : 2)
const playersTurn = computed(() => phase.value == "learn" ? lesson.asking.value
  : !over.value && !thinking.value && playerToMove(board.value) == playerNumber.value)

function canDrop(column) {
  return playersTurn.value && canPlay(board.value, column)
}

function tell(text) {
  lastSaid = text
  return say(text)
}

function startGame() {
  game++
  stopSpeaking()
  moves.value = []
  winLine.value = null
  thinking.value = false
  phase.value = "play"
  if (playerStarts.value)
    tell(t("Let's play."))
  else
    computerPlays(t("Let's play."))
}

// ---- a game that isn't finished is kept, with whether the player was in it: Play
// goes back to it, and so does coming back to the program (saved.js)

watch([phase, moves], () => {
  if (phase.value == "play")
    store(SAVED, { game : over.value ? null : { moves : moves.value }, playing : !over.value })
  else if (phase.value == "menu")
    store(SAVED, { playing : false })
})

// the moves of the game that was left, or null
function keptGame() {
  const kept = saved().game?.moves
  if (!Array.isArray(kept) || kept.length == 0)
    return null
  let board = boardFromMoves([])
  for (let i = 0; i < kept.length; i++) {
    if (!Number.isInteger(kept[i]) || kept[i] < 0 || kept[i] >= COLUMNS || !canPlay(board, kept[i]))
      return null
    board = boardFromMoves(kept.slice(0, i + 1))
    if (lineThrough(board, kept[i], board[kept[i]].length - 1) || isFull(board))
      return null
  }
  return kept
}

// Play: back to the game that was left, or a new one
function playGame() {
  const kept = keptGame()
  if (!kept)
    return startGame()
  game++
  stopSpeaking()
  moves.value = kept
  winLine.value = null
  thinking.value = false
  phase.value = "play"
  const before = t("Back to your game.")
  if (playerToMove(board.value) == playerNumber.value)
    tell(before + " " + t("Your turn."))
  else
    computerPlays(before)
}

function leave() {
  game++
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

// Drops a disc; returns what to say if that ended the game, otherwise ""
function drop(column, byPlayer) {
  moves.value = [...moves.value, column]
  const row = board.value[column].length - 1
  const line = lineThrough(board.value, column, row)
  if (line) {
    winLine.value = line
    const how = t({ across : "Four in a row, across.", up : "Four in a row, straight up.",
                    diagonal : "Four in a row, on a diagonal." }[lineDirection(line)])
    return how + " " + (byPlayer ? t("You win!") : t("I win.")) + " " + t("Say new game to play again.")
  }
  if (isFull(board.value))
    return t("The board is full. It's a draw.") + " " + t("Say new game to play again.")
  return ""
}

function playerPlays(column) {
  if (phase.value == "learn") {
    // the lesson says whether it is the move it asked for, and then it is shown
    if (canPlay(board.value, column) && lesson.tried(column)) {
      moves.value = [...moves.value, column]
      winLine.value = lineThrough(board.value, column, board.value[column].length - 1)
    }
    return
  }
  if (!playersTurn.value)
    return
  if (!canPlay(board.value, column)) {
    tell(t("Column {0} is full.", numberWord(column + 1)))
    return
  }
  stopSpeaking()
  const ending = drop(column, true)
  if (ending)
    tell(ending)
  else
    computerPlays("")
}

function computerPlays(before) {
  thinking.value = true
  const thisGame = game
  // after a moment: the player's disc lands first, and an instant answer is hard to follow
  setTimeout(() => {
    if (thisGame != game)
      return
    const column = computerMove(board.value, level.value)
    const ending = drop(column, false)
    thinking.value = false
    const played = t("I play {0}.", numberWord(column + 1))
    tell([before, played, ending || (before ? t("Your turn.") : "")].filter((s) => s).join(" "))
  }, 900)
}

// Takes back the player's last move, with the computer's answer to it if there was one
function undo() {
  if (thinking.value)
    return
  const left = moves.value.slice()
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
  moves.value = left
  winLine.value = null
  tell(t("Taken back. Your turn."))
}

function repeat() {
  if (lastSaid)
    say(lastSaid)
}

// The board in words, column by column, from the bottom up
function describeBoard() {
  const empty = []
  const parts = []
  for (let c = 0; c < COLUMNS; c++) {
    const discs = board.value[c]
    if (discs.length == 0)
      empty.push(numberWord(c + 1))
    else
      parts.push(t("Column {0}, from the bottom: {1}.", numberWord(c + 1),
        discs.map((d) => d == playerNumber.value ? t("yours") : t("mine")).join(", ")))
  }
  if (parts.length == 0)
    return t("The board is empty.")
  if (empty.length == 1)
    parts.push(t("Column {0} is empty.", empty[0]))
  else if (empty.length > 1)
    parts.push(t("Columns {0} are empty.", listOf(empty)))
  return parts.join(" ")
}

// Explain: this screen's pages (explain/explain.js)
function explain() {
  stopSpeaking()
  showExplain(t("Four in a Row"), phase.value == "menu" ? gameMenuPages(true) : phase.value == "prefs" ? gamePreferencesPages(true)
    : phase.value == "learn" ? LEARN_PAGES : PLAY_PAGES)
}

// ---- the disc just played is seen falling from the top of its column. Its hole stays
// empty until it lands. The computer's falls a little slower, to be followed. Anything
// else (undo, a new game, a lesson's position) is simply shown.

const STILL = typeof matchMedia == "function" && matchMedia("(prefers-reduced-motion: reduce)").matches
const falling = ref(null)             // { column, row, mine, rows, ms }
const isFalling = (column, row) => falling.value?.column == column && falling.value?.row == row

watch(moves, (now, before) => {
  falling.value = null
  if (STILL || now.length != before.length + 1 || !before.every((column, i) => column == now[i]))
    return
  const column = now[now.length - 1], row = board.value[column].length - 1
  const mine = board.value[column][row] == playerNumber.value
  const rows = ROWS - row                           // from the row of numbers down to its place
  falling.value = { column, row, mine, rows, ms : Math.round((mine ? 150 : 230) * Math.sqrt(rows)) }
})

function holeClass(column, row) {
  if (isFalling(column, row))
    return {}
  const disc = board.value[column][row]
  const last = moves.value.length > 0 && moves.value[moves.value.length - 1] == column &&
               row == board.value[column].length - 1
  return {
    mine : disc && disc == playerNumber.value,
    theirs : disc && disc != playerNumber.value,
    last,
    win : winLine.value?.some(([c, r]) => c == column && r == row),
  }
}

// ---- the "how to play" lessons (learn/useLesson.js)

const lesson = useLesson({
  steps : STEPS.map((step) => ({ ...step, say : t(step.say), hint : step.hint && t(step.hint), after : step.after && t(step.after) })),
  show(step) {
    moves.value = step.moves.slice()
    winLine.value = null
  },
  finished() {
    moves.value = []
    winLine.value = null
    showMenu()
  },
})
function startLesson() {
  game++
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
  { label : "Undo", action : undo, disabled : thinking.value || moves.value.length < (playerStarts.value ? 1 : 2) },
  { label : "Repeat", action : repeat },
  { label : "Board", action : () => say(describeBoard()) },
  EXPLAIN,
])

// ---- the game's menu and its preferences

const summary = computed(() => keptGame() && phase.value == "menu" ? t("Goes back to your game.")
  : t(LEVEL_LABEL[level.value]) + ". " + (playerStarts.value ? t("You go first.") : t("I go first.")))
const prefGroups = computed(() => [
  { title : "Level", options : LEVELS.map((l) => ({ label : LEVEL_LABEL[l], chosen : level.value == l, action : () => setLevel(l) })) },
  { title : "Who starts", options : [
    { label : "I Go First", chosen : playerStarts.value, action : () => setStarts(true) },
    { label : "You Go First", chosen : !playerStarts.value, action : () => setStarts(false) },
  ] },
])
function showMenu() {
  phase.value = "menu"
  say(t("Four in a row. Say play, learn, or preferences."))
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
const playChoices = computed(() => [
  ...tools.value,
  playDone,
  { label : "numbers", words : Array.from({ length : COLUMNS }, (x, i) => numberWord(i + 1)),
    action : (word) => playerPlays(Array.from({ length : COLUMNS }, (x, i) => numberWord(i + 1)).indexOf(word)) },
])
useChoices(() => phase.value == "menu" ? menuChoices : phase.value == "prefs" ? prefsChoices.value : playChoices.value)

// back where the player was: in a game, or at the game's menu
if (saved().playing)
  playGame()
else
  showMenu()

onBeforeUnmount(() => { game++; stopSpeaking() })
</script>

<style scoped>
.play { gap : 0.7rem; }
.board_area { flex : 1; display : flex; align-items : center; justify-content : center; min-height : 0; }
.board {
  width : min(100%, calc((100vh - 20.5rem) * 7 / 7));
  max-width : 34rem;
  display : grid;
  grid-template-columns : repeat(var(--columns), 1fr);
  background : var(--navy);
  border-radius : 1rem;
  padding : 0.4rem;
}
.number {
  border : none; background : none; color : white; font-size : 1.5rem; font-weight : 700;
  min-height : 2.6rem; padding : 0; border-radius : 0.5rem;
}
.number:hover:not(:disabled) { background : var(--navy-light); }
.number:disabled { opacity : 0.45; }
.cell { aspect-ratio : 1; padding : 9%; cursor : pointer; }
.hole { width : 100%; height : 100%; border-radius : 50%; background : var(--paper); position : relative; }
.hole.mine { background : var(--gold); }
.hole.theirs { background : var(--red); }
/* the computer's discs also have a ring, for anyone who can't tell the colours apart */
.hole.theirs::after { content : ""; position : absolute; inset : 22%; border-radius : 50%; border : 3px solid rgba(255, 255, 255, 0.85); }
.hole.last { box-shadow : 0 0 0 3px white; }
.faller {
  position : absolute; inset : 0; border-radius : 50%; z-index : 2; pointer-events : none;
  animation : fall var(--ms) cubic-bezier(0.45, 0, 0.9, 0.55);
}
.faller.mine { background : var(--gold); }
.faller.theirs { background : var(--red); }
.faller.theirs::after { content : ""; position : absolute; inset : 22%; border-radius : 50%; border : 3px solid rgba(255, 255, 255, 0.85); }
/* a hole is 82% of its cell, so a cell is 122% of the disc */
@keyframes fall { from { transform : translateY(calc(var(--rows) * -122%)); } to { transform : none; } }
.hole.win { box-shadow : 0 0 0 5px white, 0 0 0 9px #2a9d4a; }
.key { text-align : center; font-size : 0.95rem; }
.dot { display : inline-block; width : 0.9em; height : 0.9em; border-radius : 50%; margin : 0 0.35em 0 0.9em; vertical-align : -0.08em; }
.dot.mine { background : var(--gold); }
.dot.theirs { background : var(--red); }
</style>
