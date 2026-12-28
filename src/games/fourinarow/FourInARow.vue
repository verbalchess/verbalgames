<!-- Four in a row against the computer: first the choices (level, who starts), then
     the game. Everything is said as well as shown, and every button can be spoken. -->
<template>
  <!-- the choices before a game -->
  <div v-if="phase == 'setup'" class="screen">
    <h1>{{ t("Four in a Row") }}</h1>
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
      <div class="board" :style="{ '--columns' : COLUMNS, '--rows' : ROWS }">
        <button v-for="c in COLUMNS" :key="'n' + c" class="number" :disabled="!canDrop(c - 1)"
                :aria-label="t('Column {0}', c)" @click="playerPlays(c - 1)">{{ c }}</button>
        <template v-for="r in ROWS" :key="'r' + r">
          <div v-for="c in COLUMNS" :key="c + '-' + r" class="cell" @click="playerPlays(c - 1)">
            <div class="hole" :class="holeClass(c - 1, ROWS - r)"></div>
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
import { computed, onBeforeUnmount, ref } from "vue"
import VoiceLine from "../../components/VoiceLine.vue"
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
    tell(t("You go first. Say a number from one to seven."))
  else
    computerPlays(t("I go first."))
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
  // after a moment: the player's disc is drawn first, and an instant answer feels odd
  setTimeout(() => {
    if (thisGame != game)
      return
    const column = computerMove(board.value, level.value)
    const ending = drop(column, false)
    thinking.value = false
    const played = t("I play {0}.", numberWord(column + 1))
    tell([before, played, ending || (before ? t("Your turn.") : "")].filter((s) => s).join(" "))
  }, 500)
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

function help() {
  say(t("Say a number from one to seven to drop your disc in that column. You can also say: undo, repeat, board, new game, or done."))
}

function holeClass(column, row) {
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
    phase.value = "setup"
    moves.value = []
    winLine.value = null
    say(t("Four in a row. Say start to play, or learn to hear it again."))
  },
})
function startLesson() {
  game++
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
  { label : "Undo", action : undo, disabled : thinking.value || moves.value.length < (playerStarts.value ? 1 : 2) },
  { label : "Repeat", action : repeat },
  { label : "Board", action : () => say(describeBoard()) },
  { label : "Done", action : () => { phase.value = "setup"; game++; stopSpeaking(); say(t("Four in a row.")) } },
])

const setupChoices = [
  ...LEVELS.map((l) => ({ label : LEVEL_LABEL[l], action : () => setLevel(l) })),
  { label : "I Go First", action : () => setStarts(true) },
  { label : "You Go First", action : () => setStarts(false) },
  { label : "Learn", action : startLesson },
  { label : "Start", action : startGame },
  { label : "Back", action : () => emit("done") },
]
const playChoices = computed(() => [
  ...tools.value,
  ...(phase.value == "learn" ? [] : [{ label : "Help", action : help }]),
  { label : "numbers", words : Array.from({ length : COLUMNS }, (x, i) => numberWord(i + 1)),
    action : (word) => playerPlays(Array.from({ length : COLUMNS }, (x, i) => numberWord(i + 1)).indexOf(word)) },
])
useChoices(() => phase.value == "setup" ? setupChoices : playChoices.value)

say(t("Four in a row. {0}. {1} Say start, or say learn to hear how to play.", t(LEVEL_LABEL[level.value]),
      playerStarts.value ? t("You go first.") : t("I go first.")))

onBeforeUnmount(() => { game++; stopSpeaking() })
</script>

<style scoped>
.play { gap : 0.7rem; }
.board_area { flex : 1; display : flex; align-items : center; justify-content : center; min-height : 0; }
.board {
  width : min(100%, calc((100vh - 17rem) * 7 / 7));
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
.hole.win { box-shadow : 0 0 0 5px white, 0 0 0 9px #2a9d4a; }
.key { text-align : center; font-size : 0.95rem; }
.dot { display : inline-block; width : 0.9em; height : 0.9em; border-radius : 50%; margin : 0 0.35em 0 0.9em; vertical-align : -0.08em; }
.dot.mine { background : var(--gold); }
.dot.theirs { background : var(--red); }
.toolbar button { font-size : 1rem; padding : 0.6rem 0.2rem; }
</style>
