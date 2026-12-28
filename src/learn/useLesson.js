// A game's "how to play" lessons: a list of steps, gone through by voice or by the
// buttons Back, Repeat, Next and Done. Shared by every game; each game's screen shows
// the step's position on its own board and tells the lesson what the player tried.
//
// A step is { say, ... } with whatever the game needs to set its board up, and either
//   nothing more     the program explains, and waits for "next"
//   want, after      the player makes a move: want(move) says whether it is the one
//                    asked for; after is said when it is, and the lesson goes on by itself
//   hint             said when the move isn't the one asked for (default: the step again)
// A step with keep : true carries on from the board as the last step left it.
//
//   const lesson = useLesson({ steps, show, finished })
//     show(step)     the game sets its board for the step
//     finished()     the last step is done (or Done was said): back to the game's first screen
//   lesson.start(), next(), back(), repeat(), tried(move): true if it was the move wanted
//   lesson.step      the step being shown (a ref)
//   lesson.asking    true while the step waits for the player's move

import { ref, computed } from "vue"
import { say, stopSpeaking } from "../voice/voice.js"
import { t } from "../text/text.js"

export function useLesson({ steps, show, finished }) {
  const index = ref(-1)
  const done = ref(false)             // the step's move has been made
  const step = computed(() => steps[index.value] || null)
  const asking = computed(() => !!step.value?.want && !done.value)
  let visit = 0                       // a step left while it was still speaking doesn't go on

  function enter(i) {
    visit++
    stopSpeaking()
    index.value = i
    done.value = false
    show(steps[i])
    say(steps[i].say + (steps[i].want ? "" : " " + (i == steps.length - 1 ? t("Say next to finish.") : t("Say next to go on."))))
  }

  function start() {
    enter(0)
  }

  function next() {
    if (index.value >= steps.length - 1) {
      leave()
      return
    }
    enter(index.value + 1)
  }

  // back to the step before; a step that carries on from another goes back to where that began
  function back() {
    let i = Math.max(0, index.value - 1)
    while (i > 0 && steps[i].keep)
      i--
    enter(i)
  }

  function repeat() {
    if (step.value)
      say(step.value.say)
  }

  function leave() {
    visit++
    stopSpeaking()
    index.value = -1
    finished()
  }

  // The player made a move. Returns true if it is the one the step asked for; the game
  // then shows it. The lesson says the step's "after" and goes on when that has been said.
  function tried(move) {
    const now = step.value
    if (!now)
      return false
    if (!now.want || done.value) {
      say(t("Say next to go on."))
      return false
    }
    if (!now.want(move)) {
      stopSpeaking()
      say(now.hint || t("Not that one.") + " " + now.say)
      return false
    }
    done.value = true
    const thisVisit = visit
    stopSpeaking()
    say(now.after || t("Right.")).then(() => {
      if (thisVisit == visit)
        next()
    })
    return true
  }

  return { step, index, asking, start, next, back, repeat, tried, leave, count : steps.length }
}
