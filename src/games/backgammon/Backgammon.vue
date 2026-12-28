<!-- Backgammon against the computer: its menu (Play, Learn, Preferences), then the game.
     The points are numbered 1 to 24 from the player's side, as backgammon books number
     them: the player moves from 24 down to 1, and home is 1 to 6, at the bottom right.
     A move is said as the point a checker is on and the point it goes to ("thirteen
     eight"), or just the point when that leaves no doubt. Everything the computer does
     is said in the same numbers. Single games, with no doubling cube.
     By hand: tap a checker's point and then where it goes, or drag it. The dice spin
     when they are rolled, and checkers are seen moving. -->
<template>
  <GameMenu v-if="phase == 'menu'" :title="t('Backgammon')" :summary="summary"
            @play="playGame" @learn="startLesson" @preferences="showPreferences" @explain="explain" @done="emit('done')" />
  <ChoicesScreen v-else-if="phase == 'prefs'" :title="t('Backgammon')" :groups="prefGroups"
                 @explain="explain" @done="showMenu">
    <p class="quiet">{{ t("Medium and Hard are played by Grebe, a strong backgammon engine by BackgammonDB. It is fetched the first time (8 MB).") }}
      <a href="https://backgammondb.com" target="_blank" rel="noopener">backgammondb.com</a></p>
    <p class="quiet">{{ t("The dice are rolled by your own device, and the program's code is public: nothing favors either side.") }}</p>
  </ChoicesScreen>

  <!-- the game -->
  <div v-else class="screen play wide">
    <TopLine :title="t('Backgammon')" @done="done" />
    <VoiceLine />
    <div class="board_area">
      <svg ref="boardElement" class="board" :viewBox="'0 0 ' + W + ' ' + H" role="img" :aria-label="t('The backgammon board')"
           @pointerdown="dragStart" @pointermove="dragMove" @pointerup="dragEnd" @pointercancel="dragStop">
        <rect x="0" y="0" :width="W" :height="H" rx="14" class="frame" />
        <rect :x="LEFT" :y="TOP" :width="6 * PW" :height="H - 2 * TOP" class="felt" />
        <rect :x="RIGHT" :y="TOP" :width="6 * PW" :height="H - 2 * TOP" class="felt" />
        <!-- the points, each with its number -->
        <g v-for="p in 24" :key="p" class="point" :class="{ can : canMoveFrom(p), chosen : pending == p, target : targets.includes(p) }" @click="clicked(p)">
          <polygon :points="triangle(p)" :class="p % 2 ? 'dark' : 'light'" />
          <rect :x="pointX(p)" :y="p >= 13 ? TOP : H / 2" :width="PW" :height="H / 2 - TOP" fill="transparent" />
          <circle v-if="canMoveFrom(p) || targets.includes(p)" :cx="pointX(p) + PW / 2" :cy="p >= 13 ? TOP / 2 : H - TOP / 2" r="15" class="mark" />
          <text :x="pointX(p) + PW / 2" :y="p >= 13 ? TOP / 2 + 7 : H - TOP / 2 + 7" class="number">{{ p }}</text>
          <template v-for="who in [0, 1]" :key="who">
            <g v-for="i in Math.min(countOn(who, p), 5)" :key="who + '-' + i">
              <circle :cx="pointX(p) + PW / 2" :cy="checkerY(p, i - 1)" :r="R" :class="who == 0 ? 'mine' : 'theirs'" />
              <circle v-if="who == 1" :cx="pointX(p) + PW / 2" :cy="checkerY(p, i - 1)" :r="R - 6" class="ring" />
            </g>
            <text v-if="countOn(who, p) > 5" :x="pointX(p) + PW / 2" :y="checkerY(p, 4) + 7" class="many" :class="who == 0 ? 'on_mine' : 'on_theirs'">{{ countOn(who, p) }}</text>
          </template>
          <!-- where the chosen checker can go -->
          <circle v-if="targets.includes(p)" :cx="pointX(p) + PW / 2" :cy="checkerY(p, Math.min(countOn(0, p), 4))" :r="R - 4" class="landing" />
        </g>
        <!-- the bar: the computer's checkers above, the player's below -->
        <g class="point" :class="{ can : canMoveFrom(BAR), chosen : pending == BAR }" @click="clicked(BAR)">
          <rect :x="LEFT + 6 * PW" :y="TOP" :width="BARW" :height="H - 2 * TOP" class="bar" />
          <text :x="LEFT + 6 * PW + BARW / 2" :y="H / 2 + 6" class="barword">{{ t("bar") }}</text>
          <g v-for="i in Math.min(count(0, BAR), 4)" :key="'b0' + i">
            <circle :cx="LEFT + 6 * PW + BARW / 2" :cy="H / 2 + 40 + (i - 1) * 34" :r="R - 3" class="mine" :class="{ lit : pending == BAR && i == 1 }" />
          </g>
          <g v-for="i in Math.min(count(1, BAR), 4)" :key="'b1' + i">
            <circle :cx="LEFT + 6 * PW + BARW / 2" :cy="H / 2 - 40 - (i - 1) * 34" :r="R - 3" class="theirs" />
            <circle :cx="LEFT + 6 * PW + BARW / 2" :cy="H / 2 - 40 - (i - 1) * 34" :r="R - 9" class="ring" />
          </g>
        </g>
        <!-- borne off: the player's is also where a checker is taken off to -->
        <text :x="TRAY" :y="TOP + 30" class="off">{{ t("Off") }}</text>
        <text :x="TRAY" :y="TOP + 62" class="offcount theirs_text">{{ count(1, OFF) }}</text>
        <g class="point" :class="{ target : targets.includes(OFF) }" @click="clicked(OFF)">
          <rect :x="TRAY - 30" :y="H / 2 + 10" width="60" :height="H / 2 - 14" rx="10" class="tray" />
          <text :x="TRAY" :y="H - TOP - 44" class="off">{{ t("Off") }}</text>
          <text :x="TRAY" :y="H - TOP - 12" class="offcount mine_text">{{ count(0, OFF) }}</text>
        </g>
        <!-- the dice of this turn: the player's on the right, the computer's on the left -->
        <g v-for="(die, i) in seenDice" :key="'d' + i" :class="['die', { used : die.used, theirs_die : seenDiceSide == 1 }]">
          <g :class="{ spinning : spinning }">
            <rect :x="diceX + i * 54" :y="H / 2 - 22" width="44" height="44" rx="8" />
            <text :x="diceX + i * 54 + 22" :y="H / 2 + 9">{{ die.value }}</text>
          </g>
        </g>
        <!-- the player's dice wait to be rolled: tap here, or say "roll" -->
        <g v-if="needRoll && !catching && !learning" class="roll_button" role="button" :aria-label="t('Roll')" @click.stop="rollNow">
          <rect :x="RIGHT + 3 * PW - 80" :y="H / 2 - 30" width="160" height="60" rx="14" />
          <text :x="RIGHT + 3 * PW" :y="H / 2 + 10">{{ t("Roll") }}</text>
        </g>
        <!-- a checker on its way: moved by the program, or dragged -->
        <g v-if="flyer" class="flyer">
          <circle :cx="flyer.x" :cy="flyer.y" :r="R" :class="flyer.side == 0 ? 'mine' : 'theirs'" />
          <circle v-if="flyer.side == 1" :cx="flyer.x" :cy="flyer.y" :r="R - 6" class="ring" />
        </g>
      </svg>
    </div>
    <p v-if="phase == 'learn'" class="quiet key">{{ t("How to play: step {0} of {1}", lesson.index.value + 1, lesson.count) }}</p>
    <p v-else class="quiet key">
      <span class="dot mine_dot"></span>{{ t("You") }} · {{ pips(0) }}
      <span class="dot theirs_dot"></span>{{ t("Computer") }} ({{ t(LEVEL_LABEL[level]) }}{{ playedBy == "simple" && NEEDS_GREBE[level] ? ", " + t("simple player") : "" }}) · {{ pips(1) }}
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
import { t, listOf, numberPhrase, numberVocabulary } from "../../text/text.js"
import { voice } from "../../voice/voice.js"
import { BAR, OFF, startPosition, legalPlays, nextSteps, applyStep, applyPlay, endTurn, standing, pipCount,
         diceToPlay, rollGame, opposite } from "./rules.js"
import { LEVELS, NEEDS_GREBE, computerPlay } from "./computer.js"
import { analyze, loadGrebe } from "./grebe.js"
import { elementsHeard, wishes, BAR_WORD, OFF_WORD } from "./heard.js"
import { positionFrom } from "./rules.js"
import { useLesson } from "../../learn/useLesson.js"
import { STEPS } from "./lessons.js"

const emit = defineEmits(["done"])

const LEVEL_LABEL = { easy : "Easy", medium : "Medium", hard : "Hard" }
const SAVED = "backgammon"
const PLAYER = 0, COMPUTER = 1
const N = numberPhrase
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1)

// ---- the choice, kept for the next visit

const saved = () => load(SAVED)
const level = ref(LEVELS.includes(saved().level) ? saved().level : "easy")
function setLevel(l) {
  level.value = l
  // a game that was left was played at the old level: Play starts a new one
  store(SAVED, { level : l, game : null })
  say(t(LEVEL_LABEL[l]) + ".")
}

// ---- the game: the dice of the whole game, rolled at its start, and the turns played

const phase = ref("menu")             // menu, prefs, play, learn (the "how to play" lessons)
const taught = ref(null)              // in a lesson: { position, roll } for the step (roll null: nothing to move)
const dice = ref(rollGame())
const first = ref(PLAYER)             // who won the opening roll
const turns = ref([])                 // the plays made, one per turn (an empty play when nothing could move)
const made = ref([])                  // the player's steps so far this turn
const pending = ref(0)                // the point (or BAR) the player has named, waiting for which die
const thinking = ref(false)
const playedBy = ref("")              // "grebe" or "simple": who is playing the computer's side
let grebeReady = false
let lastSaid = ""
let gameNumber = 0                    // a new game or leaving stops an answer still on its way

// the roll of turn n: the opening roll, then the game's rolls in order
const rollOf = (n) => n == 0 ? dice.value.first : dice.value.rolls[n - 1]
const sideOf = (n) => (first.value + n) % 2

// the position at the start of the current turn
const turnStart = computed(() => {
  if (phase.value == "learn" && taught.value)
    return taught.value.position
  let position = startPosition(first.value)
  for (const play of turns.value)
    position = endTurn(applyPlay(position, play))
  return position
})
// and now, with the player's steps so far
const position = computed(() => applyPlay(turnStart.value, made.value))
const state = computed(() => standing(position.value))
const learning = computed(() => phase.value == "learn")
const roll = computed(() => learning.value ? (taught.value?.roll || [0, 0]) : rollOf(turns.value.length))
const rollSide = computed(() => learning.value ? PLAYER : sideOf(turns.value.length))
const plays = computed(() => state.value.over || (learning.value && !taught.value?.roll) ? [[]] : legalPlays(turnStart.value, roll.value))
// The player rolls their own dice: "roll" (or "shake"), or the Roll button on the board.
// The dice of the whole game are already there (rollGame); rolling shows the next ones.
const opened = ref(false)             // the opening roll has been made
const rolledFor = ref(-1)             // the turn the player has rolled for
const needRoll = computed(() => phase.value == "play" && !state.value.over && !thinking.value &&
  (!opened.value || (rollSide.value == PLAYER && rolledFor.value != turns.value.length)))
const playersTurn = computed(() => learning.value ? lesson.asking.value
  : !state.value.over && !thinking.value && rollSide.value == PLAYER && !needRoll.value)
const options = computed(() => playersTurn.value ? nextSteps(plays.value, made.value) : [])

const pips = (side) => pipCount(position.value, side)

function tell(text) {
  lastSaid = text
  return say(text)
}

// ---- the words for things

const rollWords = (r) => r[0] == r[1] ? t("double {0}", N(r[0])) : t("{0} and {1}", N(Math.max(...r)), N(Math.min(...r)))
// a point as the player counts it, whoever's it is
const playerPoint = (side, point) => side == PLAYER ? point : opposite(point)
function place(side, point) {
  if (point == BAR) return t("the bar")
  if (point == OFF) return t("off")
  return N(playerPoint(side, point))
}
// "thirteen to eight, six to five": one checker's steps in a row are said as one move
function describe(side, play) {
  const moves = []
  for (const move of play) {
    const last = moves[moves.length - 1]
    if (last && last.to == move.from && !last.hit)
      Object.assign(last, { to : move.to, hit : move.hit })
    else
      moves.push({ ...move })
  }
  return listOf(moves.map((m) => m.to == OFF ? t("{0} off", place(side, m.from))
    : m.from == BAR ? t("from the bar to {0}", place(side, m.to))
    : t("{0} to {1}", place(side, m.from), place(side, m.to))))
}
const hitsIn = (play) => play.filter((m) => m.hit).length

// ---- a game

// kept: the game that was left ({ dice, first, turns }), to go on with; otherwise a new one
async function startGame(kept = null) {
  const thisGame = ++gameNumber
  stopSpeaking()
  dice.value = kept ? kept.dice : rollGame()
  first.value = kept ? kept.first : (dice.value.first[0] > dice.value.first[1] ? PLAYER : COMPUTER)
  turns.value = kept ? kept.turns : []
  made.value = []
  pending.value = 0
  thinking.value = false
  playedBy.value = ""
  opened.value = !!kept
  rolledFor.value = -1
  phase.value = "play"
  nextTick(showAsItIs)                // a game gone back to is shown as it stands, not played through again
  let before = kept ? t("Back to your game.") + " " : t("Let's play.") + " "
  if (NEEDS_GREBE[level.value] && !grebeReady) {
    thinking.value = true
    tell(t("Getting the computer player ready."))
    grebeReady = await loadGrebe()
    if (thisGame != gameNumber)
      return
    thinking.value = false
    if (!grebeReady)
      before += t("The strong computer player couldn't be fetched, so a simple one will play.") + " "
  }
  if (kept)
    return advance(before.trim())
  tell(before + t("Your roll."))
}

// The player rolls: the opening roll (a die each), or the dice of their turn
function rollNow() {
  if (!needRoll.value)
    return
  stopSpeaking()
  if (!opened.value) {
    opened.value = true
    showRoll(0)
    if (first.value == PLAYER)
      rolledFor.value = 0                           // the opening roll is the first turn's roll
    const [mine, theirs] = dice.value.first
    advance(t("You rolled {0}, I rolled {1}.", N(mine), N(theirs)) + " " +
            (first.value == PLAYER ? t("You go first.") : t("I go first.")), true)
    return
  }
  rolledFor.value = turns.value.length
  showRoll(turns.value.length)
  advance()
}

// ---- a game that isn't finished is kept, with whether the player was in it: Play
// goes back to it, and so does coming back to the program (saved.js). It is kept as
// its dice and the turns played; the steps of a turn only half played are not kept.

watch([phase, turns], () => {
  if (phase.value == "play")
    store(SAVED, { game : state.value.over ? null : { dice : dice.value, first : first.value, turns : turns.value },
                   playing : !state.value.over })
  else if (phase.value == "menu")
    store(SAVED, { playing : false })
})

// the game that was left, played through again by the rules, or null
function keptGame() {
  const kept = saved().game
  try {
    if (!kept || !Array.isArray(kept.turns) || !Array.isArray(kept.dice.rolls))
      return null
    const dieOk = (d) => Number.isInteger(d) && d >= 1 && d <= 6
    if (![kept.dice.first, ...kept.dice.rolls].every((r) => Array.isArray(r) && r.length == 2 && r.every(dieOk)))
      return null
    if (kept.first !== PLAYER && kept.first !== COMPUTER)
      return null
    let position = startPosition(kept.first)
    const same = (a, b) => JSON.stringify(a.men) == JSON.stringify(b.men)
    for (let n = 0; n < kept.turns.length; n++) {
      const roll = n == 0 ? kept.dice.first : kept.dice.rolls[n - 1]
      const after = applyPlay(position, kept.turns[n])
      if (!legalPlays(position, roll).some((play) => same(applyPlay(position, play), after)))
        return null
      position = endTurn(after)
    }
    return standing(position).over ? null : kept
  } catch (e) {
    return null
  }
}

// Play: back to the game that was left, or a new one
function playGame() {
  startGame(keptGame())
}
function newGameAsked() {
  startGame()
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

function ending() {
  const s = state.value
  const kind = { single : "", gammon : " " + t("A gammon."), backgammon : " " + t("A backgammon.") }[s.kind]
  return (s.winner == PLAYER ? t("All your checkers are off. You win!") : t("All my checkers are off. I win.")) + kind +
         " " + t("Say new game to play again.")
}

// Carries the game on until the player has something to decide, or it is over, and says
// what happened on the way: each roll, the computer's plays, turns where nothing could move.
// opening: the first roll has just been said.
async function advance(before = "", opening = false) {
  const thisGame = gameNumber
  const parts = before ? [before] : []
  for (;;) {
    if (state.value.over) {
      parts.push(ending())
      break
    }
    const side = rollSide.value
    const nothing = plays.value.length == 1 && plays.value[0].length == 0
    if (side == PLAYER) {
      if (rolledFor.value != turns.value.length) {
        parts.push(t("Your roll."))                 // the player rolls: rollNow() carries on from here
        break
      }
      if (!(opening && turns.value.length == 0))
        parts.push(t("You rolled {0}.", rollWords(roll.value)))
      if (nothing) {
        parts.push(t("You can't move."))
        turns.value = [...turns.value, []]
        continue
      }
      if (turnStart.value.men[PLAYER][BAR] > 0)
        parts.push(t("You are on the bar."))
      break
    }
    if (!(opening && turns.value.length == 0)) {
      showRoll(turns.value.length)
      parts.push(t("I rolled {0}.", rollWords(roll.value)))
    }
    if (nothing) {
      parts.push(t("I can't move."))
      turns.value = [...turns.value, []]
      continue
    }
    thinking.value = true
    const answer = await computerPlay(turnStart.value, roll.value, level.value, grebeReady ? analyze : null)
    if (thisGame != gameNumber)
      return
    thinking.value = false
    if (answer.by != "rules")
      playedBy.value = answer.by
    parts.push(t("I play {0}.", describe(COMPUTER, answer.play)))
    const hits = hitsIn(answer.play)
    if (hits)
      parts.push(hits == 1 ? t("That hits your checker.") : t("That hits two of your checkers."))
    turns.value = [...turns.value, answer.play]
  }
  tell(parts.join(" "))
}

// ---- the player's steps

// what is left to play of this roll, in words: "Three left." or "Two more fives."
function leftToPlay() {
  const left = diceToPlay(roll.value)
  for (const move of made.value)
    left.splice(left.indexOf(move.die), 1)
  if (roll.value[0] == roll.value[1])
    return left.length == 1 ? t("One more {0}.", N(left[0])) : t("{0} more.", capital(N(left.length)))
  return capital(t("{0} left.", N(left[0])))
}

// returns false when the step wasn't made
function takeStep(move) {
  pending.value = 0
  // in a lesson, only the step it asked for is made
  if (learning.value && !lesson.tried(move))
    return false
  made.value = [...made.value, move]
  return true
}

// the turn is over when nothing more can be played
function afterSteps(saidSoFar = "") {
  if (learning.value)
    return                                          // (takeStep has told the lesson)
  if (options.value.length > 0 && !state.value.over) {
    tell([saidSoFar, leftToPlay()].filter((s) => s).join(" "))
    return
  }
  const play = made.value
  turns.value = [...turns.value, play]
  made.value = []
  stopSpeaking()
  advance(saidSoFar)
}

// The steps that take one checker from a point to another, by one die or several, among
// the steps allowed now. null if there is no such way.
function routeFrom(from, to, start = position.value, done = made.value, depth = 0) {
  for (const move of nextSteps(plays.value, done).filter((m) => m.from == from)) {
    if (move.to == to)
      return [move]
    if (depth < 3 && move.to != OFF && move.to > to) {
      const rest = routeFrom(move.to, to, applyStep(start, move), [...done, move], depth + 1)
      if (rest)
        return [move, ...rest]
    }
  }
  return null
}

const point = (word) => word == BAR_WORD ? BAR : word == OFF_WORD ? OFF : word

// Does what one reading asks, as far as it can. Returns "" if all of it was done,
// "asked" if it had to ask which die, or what was wrong.
function carryOut(list) {
  for (const wish of list) {
    if (options.value.length == 0)
      return ""                                   // the dice are used up: the rest is ignored
    if (wish.from === undefined) {                // "off"
      const offs = options.value.filter((m) => m.to == OFF)
      const froms = [...new Set(offs.map((m) => m.from))]
      if (froms.length != 1)
        return offs.length ? t("Which checker? Say its point, then off.") : t("You can't take a checker off now.")
      takeStep(offs[0])
      continue
    }
    const from = point(wish.from)
    const fromHere = options.value.filter((m) => m.from == from)
    if (wish.to !== undefined) {
      const route = routeFrom(from, point(wish.to))
      if (!route)
        return why(from, point(wish.to))
      for (const move of route)
        takeStep(move)
      continue
    }
    // one point named: the checker on it
    const ways = [...new Map(fromHere.map((m) => [m.to, m])).values()]
    if (ways.length == 1)
      takeStep(ways[0])
    else if (ways.length > 1) {
      pending.value = from
      tell(capital(t("{0}: with the {1} or the {2}?", place(PLAYER, from), N(ways[0].die), N(ways[1].die))))
      return "asked"
    }
    else
      return why(from)
  }
  return ""
}

// why a checker can't be moved from a point (to another)
function why(from, to) {
  const mine = position.value.men[PLAYER]
  if (mine[BAR] > 0 && from != BAR)
    return t("You are on the bar: that checker comes in first.")
  if (mine[from] == 0)
    return from == BAR ? t("You have no checker on the bar.") : t("You have no checker on {0}.", N(from))
  if (to === undefined)
    return t("The checker on {0} can't move with this roll.", place(PLAYER, from))
  if (to == OFF)
    return t("You can't take a checker off from {0} now.", place(PLAYER, from))
  return capital(t("{0} to {1} can't be played.", place(PLAYER, from), place(PLAYER, to)))
}

function heardMove(text) {
  if (needRoll.value && !learning.value)
    return tell(t("Roll first."))
  if (!playersTurn.value)
    return
  const readings = elementsHeard(text, voice.lang)
  if (readings.length == 0)
    return
  // a point was named and the program asked which die: the answer is a die or where it lands
  if (pending.value && readings.some((r) => r.length == 1 && typeof r[0] == "number")) {
    const number = readings.find((r) => r.length == 1)[0]
    const move = options.value.find((m) => m.from == pending.value && (m.die == number || m.to == number))
    if (move) {
      takeStep(move)
      return afterSteps()
    }
  }
  // the first reading that can be carried out in full; otherwise say what was wrong with the first
  const before = made.value
  let problem = ""
  for (const reading of readings) {
    made.value = before
    pending.value = 0
    const result = carryOut(wishes(reading))
    if (result == "asked")
      return
    if (result == "")
      return afterSteps()
    problem ||= result
  }
  made.value = before
  pending.value = 0
  tell(problem)
}

// ---- by hand: tap the point a checker is on, then where it goes; or drag the checker.
// Where the chosen checker can go is marked, with one die or with several.

function moveTo(from, to) {
  const route = routeFrom(from, to)
  if (!route)
    return false
  for (const move of route) {
    if (!takeStep(move))
      break
  }
  afterSteps()
  return true
}

function clicked(p) {
  if (needRoll.value && !learning.value)
    return tell(t("Roll first."))
  if (justDragged || !playersTurn.value)
    return
  const chosen = pending.value
  if (chosen && p == chosen) {
    pending.value = 0                               // tapped again: not this one
    return
  }
  if (chosen && moveTo(chosen, p))
    return
  if (canMoveFrom(p)) {
    pending.value = p                               // this checker: now where to
    return
  }
  pending.value = 0
  if (p == OFF)
    tell(t("Tap the checker first, then Off."))
  else
    tell(chosen ? why(chosen, p) : why(p))
}

// the points (and OFF) the chosen checker can go to
const targets = computed(() => {
  if (!pending.value || !playersTurn.value)
    return []
  return [OFF, ...Array.from({ length : 24 }, (x, i) => i + 1)].filter((p) => p != pending.value && routeFrom(pending.value, p))
})

// ---- dragging a checker (pointer events: a mouse, a finger, a pen)

const boardElement = ref(null)
const drag = ref(null)                // { from, x, y, moved } while a checker is held
let justDragged = false               // the click that ends a drag isn't a tap

// where on the board a pointer is, in the board's own measures
function boardXY(event) {
  const box = boardElement.value.getBoundingClientRect()
  return { x : (event.clientX - box.left) * W / box.width, y : (event.clientY - box.top) * H / box.height }
}
// the point there, in the player's numbers; BAR, OFF, or -1 for the frame
function pointAt({ x, y }) {
  if (x >= RIGHT + 6 * PW)
    return OFF
  if (x >= LEFT + 6 * PW && x < RIGHT)
    return BAR
  if (x < LEFT || y < 0 || y > H)
    return -1
  const top = y < H / 2
  if (x < LEFT + 6 * PW) {
    const i = Math.floor((x - LEFT) / PW)
    return top ? 13 + i : 12 - i
  }
  const i = Math.floor((x - RIGHT) / PW)
  return top ? 19 + i : 6 - i
}
function dragStart(event) {
  if (!playersTurn.value || (event.pointerType == "mouse" && event.button != 0))
    return
  const at = boardXY(event)
  const from = pointAt(at)
  if (from != -1 && from != OFF && canMoveFrom(from))
    drag.value = { from, x : at.x, y : at.y, startX : at.x, startY : at.y, moved : false }
}
function dragMove(event) {
  const held = drag.value
  if (!held)
    return
  const at = boardXY(event)
  if (!held.moved && Math.hypot(at.x - held.startX, at.y - held.startY) > 12) {
    held.moved = true
    pending.value = held.from                       // its landing places are marked while it is held
    boardElement.value.setPointerCapture?.(event.pointerId)
  }
  held.x = at.x
  held.y = at.y
}
function dragEnd(event) {
  const held = drag.value
  drag.value = null
  if (!held?.moved)
    return                                          // not dragged: the click that follows is a tap
  justDragged = true
  setTimeout(() => { justDragged = false }, 0)
  const to = pointAt(boardXY(event))
  if (to == held.from || to == -1) {
    pending.value = 0
    return
  }
  dropped = true                                    // it is already there: no second trip across the board
  if (!moveTo(held.from, to)) {
    dropped = false
    pending.value = 0
    tell(why(held.from, to))
  }
}
function dragStop() {
  drag.value = null
}

// ---- what the eye follows: checkers move across the board, and dice spin
//
// The game itself changes at once (turns, made). What is drawn catches up: each new
// step is flown from its point to the next, one after another, and each new roll spins
// first. Anything else (undo, a new game, a lesson's next position) is simply shown.

const STILL = typeof matchMedia == "function" && matchMedia("(prefers-reduced-motion: reduce)").matches
// The player's own checkers move briskly: they know where they are going. The computer's
// turn is slow enough to follow: a look at its dice, then one checker at a time.
const FLY_MS = 320, SPIN_MS = 650
const ITS_FLY_MS = 800                // one of the computer's checkers crossing the board
const ITS_LOOK_MS = 700               // after its dice stop, before its first checker
const ITS_BETWEEN_MS = 450            // between its checkers
const shownMen = ref(null)            // the checkers as drawn while catching up; null: as they are
const flying = ref(null)              // { side, x, y }: a checker in the air
const spinning = ref(false)
const diceView = ref(null)            // { side, faces }: the dice as drawn while catching up
const waiting = ref(0)                // rolls still to be shown
let queue = []
let running = false
let showing = 0                       // a new number drops whatever was still being shown
let dropped = false

const seenMen = computed(() => shownMen.value || position.value.men)
const flyer = computed(() => drag.value?.moved ? { side : PLAYER, x : drag.value.x, y : drag.value.y } : flying.value)
// while its checkers are still on their way, the computer's dice stay in sight
const catching = computed(() => spinning.value || waiting.value > 0 || shownMen.value != null)
const lagging = computed(() => diceView.value &&
  (spinning.value || waiting.value > 0 || (shownMen.value != null && diceView.value.side != PLAYER)))
const seenDice = computed(() => lagging.value ? diceView.value.faces.map((value) => ({ value, used : false })) : shownDice.value)
const seenDiceSide = computed(() => lagging.value ? diceView.value.side : rollSide.value)

// every step of the game so far, in order, with whose it is
const allSteps = computed(() => learning.value ? made.value.map((move) => ({ side : PLAYER, turn : 0, move }))
  : [...turns.value.flatMap((play, n) => play.map((move) => ({ side : sideOf(n), turn : n, move }))),
     ...made.value.map((move) => ({ side : PLAYER, turn : turns.value.length, move }))])
const sameStep = (a, b) => a.side == b.side && a.turn == b.turn && a.move.from == b.move.from && a.move.to == b.move.to && a.move.die == b.move.die

function showAsItIs() {
  showing++
  queue = []
  running = false
  shownMen.value = null
  flying.value = null
  spinning.value = false
  waiting.value = 0
}

// where a checker sits: its side's point (or BAR, OFF) and how many are under it
function spot(side, point, under) {
  if (point == BAR)
    return { x : LEFT + 6 * PW + BARW / 2, y : side == PLAYER ? H / 2 + 40 : H / 2 - 40 }
  if (point == OFF)
    return { x : TRAY, y : side == PLAYER ? H - TOP - 30 : TOP + 50 }
  const p = side == PLAYER ? point : opposite(point)
  return { x : pointX(p) + PW / 2, y : checkerY(p, Math.min(under, 4)) }
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function fly(step) {
  const men = shownMen.value, { side, move } = step, other = 1 - side
  const from = spot(side, move.from, men[side][move.from] - 1)
  const to = spot(side, move.to, move.hit ? 0 : men[side][move.to])
  men[side][move.from]--
  const mine = showing, began = performance.now()
  for (;;) {
    const part = Math.min(1, (performance.now() - began) / (side == PLAYER ? FLY_MS : ITS_FLY_MS))
    const eased = part < 0.5 ? 2 * part * part : 1 - 2 * (1 - part) * (1 - part)
    flying.value = { side, x : from.x + (to.x - from.x) * eased, y : from.y + (to.y - from.y) * eased }
    if (part >= 1)
      break
    await new Promise((resolve) => requestAnimationFrame(resolve))
    if (mine != showing)
      return
  }
  flying.value = null
  men[side][move.to]++
  if (move.hit) {
    men[other][opposite(move.to)]--
    men[other][BAR]++
  }
}

async function spin(item) {
  const mine = showing, began = performance.now()
  spinning.value = true
  while (performance.now() - began < SPIN_MS) {
    diceView.value = { side : item.side, faces : item.roll.map(() => 1 + Math.floor(Math.random() * 6)) }
    await pause(70)
    if (mine != showing)
      return
  }
  diceView.value = { side : item.side, faces : diceToPlay(item.roll) }
  spinning.value = false
  waiting.value--
}

async function catchUp() {
  if (running)
    return
  running = true
  const mine = showing
  while (queue.length > 0) {
    const item = queue.shift()
    // the pauses that make the computer's turn easy to follow
    const its = !item.roll && item.side != PLAYER
    if (its)
      await pause(last?.roll ? ITS_LOOK_MS : last && !last.roll && last.side != PLAYER ? ITS_BETWEEN_MS : 0)
    if (mine != showing)
      return
    await (item.roll ? spin(item) : fly(item))
    if (mine != showing)
      return
    last = item
  }
  running = false
  shownMen.value = null
}
let last = null                       // what was shown last: a roll or a step

watch(allSteps, (now, before) => {
  if (now.length == before.length && now.every((step, i) => sameStep(step, before[i])))
    return                                          // the same steps (a turn ended): nothing new to show
  const added = now.length > before.length && before.every((step, i) => sameStep(step, now[i])) ? now.slice(before.length) : null
  if (!added || STILL || dropped) {
    dropped = false
    showAsItIs()
    return
  }
  if (!shownMen.value) {
    // as the board was before these steps: the steps taken back from how it is now
    const men = position.value.men.map((side) => side.slice())
    for (const { side, move } of added.slice().reverse()) {
      men[side][move.to]--
      men[side][move.from]++
      if (move.hit) {
        men[1 - side][BAR]--
        men[1 - side][opposite(move.to)]++
      }
    }
    shownMen.value = men
  }
  queue.push(...added)
  catchUp()
})

// a roll is shown: the dice spin, after any checkers still on their way
function showRoll(n) {
  if (STILL)
    return
  const item = { roll : n == 0 ? dice.value.first : rollOf(n), side : sideOf(n) }
  nextTick(() => {
    queue.push(item)
    waiting.value++
    if (!diceView.value)
      diceView.value = { side : item.side, faces : diceToPlay(item.roll) }
    catchUp()
  })
}

const canMoveFrom = (p) => options.value.some((m) => m.from == p)

// Takes back the player's last step this turn; or, with none made yet, the player's
// whole last turn and the computer's answer. The dice stay as they were rolled.
function undo() {
  if (thinking.value)
    return
  stopSpeaking()
  pending.value = 0
  if (made.value.length > 0) {
    made.value = made.value.slice(0, -1)
    tell(t("Taken back.") + " " + (made.value.length ? leftToPlay() : t("You rolled {0}.", rollWords(roll.value))))
    return
  }
  // back to the player's last turn in which something was played
  let n = turns.value.length - 1
  while (n >= 0 && (sideOf(n) != PLAYER || turns.value[n].length == 0))
    n--
  if (n < 0) {
    tell(t("Nothing to take back."))
    return
  }
  turns.value = turns.value.slice(0, n)
  rolledFor.value = n                               // the dice stay as they were rolled
  tell(t("Taken back.") + " " + t("You rolled {0}.", rollWords(roll.value)))
}

function repeat() {
  if (lastSaid)
    say(lastSaid)
}

// The board in words, all in the player's numbers
function describeBoard() {
  const parts = []
  for (const side of [PLAYER, COMPUTER]) {
    const men = position.value.men[side]
    const on = []
    for (let p = 24; p >= 1; p--) {
      const own = side == PLAYER ? p : opposite(p)
      if (men[own] > 0)
        on.push(t("{0} on {1}", N(men[own]), N(p)))
    }
    if (men[BAR]) on.push(t("{0} on the bar", N(men[BAR])))
    if (men[OFF]) on.push(t("{0} off", N(men[OFF])))
    parts.push((side == PLAYER ? t("Your checkers:") : t("My checkers:")) + " " + listOf(on) + ".")
  }
  return parts.join(" ")
}

const sayDice = () => say(needRoll.value ? t("You haven't rolled yet.") : playersTurn.value ? t("You rolled {0}.", rollWords(roll.value)) + (made.value.length ? " " + leftToPlay() : "") : t("It isn't your turn."))
const sayPips = () => say(t("You have {0} to go, and I have {1}.", pips(PLAYER), pips(COMPUTER)))
// Explain: this screen's pages (explain/explain.js)
function explain() {
  stopSpeaking()
  showExplain(t("Backgammon"), phase.value == "menu" ? gameMenuPages(false) : phase.value == "prefs" ? gamePreferencesPages(false)
    : phase.value == "learn" ? LEARN_PAGES : PLAY_PAGES)
}

// ---- the board as drawn

const W = 760, H = 520, TOP = 34, PW = 50, LEFT = 12, BARW = 44, R = 21
const RIGHT = LEFT + 6 * PW + BARW
const TRAY = RIGHT + 6 * PW + 34
function pointX(p) {
  if (p <= 6) return RIGHT + (6 - p) * PW
  if (p <= 12) return LEFT + (12 - p) * PW
  if (p <= 18) return LEFT + (p - 13) * PW
  return RIGHT + (p - 19) * PW
}
function triangle(p) {
  const x = pointX(p), base = p >= 13 ? TOP : H - TOP, tip = p >= 13 ? TOP + 196 : H - TOP - 196
  return `${x},${base} ${x + PW},${base} ${x + PW / 2},${tip}`
}
const checkerY = (p, i) => p >= 13 ? TOP + R + 1 + i * (2 * R - 3) : H - TOP - R - 1 - i * (2 * R - 3)
// what is drawn: the checkers as the eye has followed them so far (seenMen), less one
// that is being dragged
const count = (side, point) => seenMen.value[side][point] - (drag.value?.moved && side == PLAYER && drag.value.from == point ? 1 : 0)
const countOn = (side, p) => count(side, side == PLAYER ? p : opposite(p))

const shownDice = computed(() => {
  if (state.value.over || (learning.value && !taught.value?.roll) || (!learning.value && needRoll.value))
    return []
  const used = made.value.map((m) => m.die)
  return diceToPlay(roll.value).map((value) => {
    const at = used.indexOf(value)
    if (at >= 0)
      used.splice(at, 1)
    return { value, used : at >= 0 }
  })
})
const diceX = computed(() => (seenDiceSide.value == PLAYER ? RIGHT : LEFT) + 3 * PW - seenDice.value.length * 27 + 5)

// ---- the "how to play" lessons (learn/useLesson.js)

const lesson = useLesson({
  steps : STEPS.map((step) => ({ ...step, say : t(step.say), hint : step.hint && t(step.hint), after : step.after && t(step.after) })),
  show(step) {
    pending.value = 0
    showAsItIs()
    if (step.keep)
      return                                        // the same turn goes on
    made.value = []
    taught.value = { position : positionFrom(step.mine, step.theirs, PLAYER), roll : step.roll }
  },
  finished() {
    taught.value = null
    made.value = []
    showMenu()
  },
})
function startLesson() {
  gameNumber++
  thinking.value = false
  turns.value = []
  made.value = []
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

const tools = computed(() => learning.value ? lessonTools : [
  { label : "New Game", action : newGameAsked },
  { label : "Undo", action : undo, disabled : thinking.value || (made.value.length == 0 && !turns.value.some((play, n) => sideOf(n) == PLAYER && play.length > 0)) },
  { label : "Repeat", action : repeat },
  { label : "Board", action : () => say(describeBoard()) },
  EXPLAIN,
])

// ---- the game's menu and its preferences

const summary = computed(() => keptGame() && phase.value == "menu" ? t("Goes back to your game.")
  : t(LEVEL_LABEL[level.value]) + ".")
const prefGroups = computed(() => [
  { title : "Level", options : LEVELS.map((l) => ({ label : LEVEL_LABEL[l], chosen : level.value == l, action : () => setLevel(l) })) },
])
function showMenu() {
  phase.value = "menu"
  say(t("Backgammon. Say play, learn, or preferences."))
}
function showPreferences() {
  phase.value = "prefs"
  say(t("Preferences. {0}.", t(LEVEL_LABEL[level.value])))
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
// every word a point's number can have, with "bar" and "off"
const moveWords = [...numberVocabulary(24), BAR_WORD, OFF_WORD]
const playChoices = computed(() => [
  ...tools.value,
  playDone,
  ...(learning.value ? [] : [{ label : "Roll", words : ["roll", "shake"], action : () => rollNow() },
                             { label : "Dice", action : sayDice }, { label : "Pips", action : sayPips }]),
  { label : "move", words : moveWords, action : heardMove },
])
useChoices(() => phase.value == "menu" ? menuChoices : phase.value == "prefs" ? prefsChoices.value : playChoices.value, (text) => {
  if (phase.value == "play" || phase.value == "learn")
    heardMove(text)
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
.wide { max-width : 60rem; }
.board_area { flex : 1; display : flex; align-items : center; justify-content : center; min-height : 0; }
.board { width : min(100%, calc((100vh - 20.5rem) * 760 / 520)); height : auto; }
.frame { fill : #5a3a22; }
.felt { fill : #1f5c45; }
.bar { fill : #4a2f1b; }
.barword { fill : rgba(255, 255, 255, 0.55); font-size : 15px; font-weight : 700; text-anchor : middle; }
.point { cursor : pointer; }
.point polygon.light { fill : #e8dcc0; }
.point polygon.dark { fill : #b5651d; }
.number { fill : white; font-size : 20px; font-weight : 700; text-anchor : middle; }
.mark { fill : var(--gold); }
.point.can .number { fill : var(--navy); }
.point.chosen .mark { fill : white; stroke : var(--gold); stroke-width : 4; }
.mine { fill : var(--gold); stroke : #8a5a00; stroke-width : 1.5; }
.theirs { fill : var(--red); stroke : #7a1620; stroke-width : 1.5; }
/* the computer's checkers also have a ring, for anyone who can't tell the colours apart */
.ring { fill : none; stroke : rgba(255, 255, 255, 0.85); stroke-width : 2; }
.many { font-size : 20px; font-weight : 800; text-anchor : middle; }
.on_mine { fill : var(--navy); }
.on_theirs { fill : white; }
.off { fill : rgba(255, 255, 255, 0.7); font-size : 15px; font-weight : 700; text-anchor : middle; }
.offcount { font-size : 30px; font-weight : 800; text-anchor : middle; }
.mine_text { fill : var(--gold); }
.theirs_text { fill : #ff8a93; }
.die rect { fill : white; stroke : var(--navy); stroke-width : 2; }
.die text { fill : var(--navy); font-size : 26px; font-weight : 800; text-anchor : middle; }
.die.theirs_die rect { fill : #ffd9dc; }
.spinning { animation : spin 0.65s linear; transform-box : fill-box; transform-origin : center; }
@keyframes spin { from { transform : rotate(0deg) scale(1.15); } to { transform : rotate(720deg) scale(1); } }
.board { touch-action : none; user-select : none; }
.flyer { pointer-events : none; filter : drop-shadow(0 3px 4px rgba(0, 0, 0, 0.45)); }
.landing { fill : none; stroke : white; stroke-width : 3; stroke-dasharray : 6 5; pointer-events : none; }
.point.target .number { fill : var(--navy); }
.point.target .mark { fill : white; }
.tray { fill : transparent; }
.point.target .tray { fill : rgba(255, 255, 255, 0.18); stroke : white; stroke-width : 3; stroke-dasharray : 6 5; }
.lit { stroke : white; stroke-width : 4; }
.roll_button { cursor : pointer; }
.roll_button rect { fill : var(--gold); stroke : white; stroke-width : 3; }
.roll_button text { fill : var(--navy); font-size : 30px; font-weight : 800; text-anchor : middle; }
.die.used { opacity : 0.35; }
.key { text-align : center; font-size : 0.95rem; }
.dot { display : inline-block; width : 0.9em; height : 0.9em; border-radius : 50%; margin : 0 0.35em 0 0.9em; vertical-align : -0.08em; }
.mine_dot { background : var(--gold); }
.theirs_dot { background : var(--red); }
a { color : inherit; }
</style>
