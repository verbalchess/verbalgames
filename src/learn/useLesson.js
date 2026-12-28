// A game's "how to play" lessons: a list of steps, gone through by voice or by the
// buttons Back, Say, Next and Explain. Shared by every game; each game's screen shows
// the step's position on its own board and tells the lesson what the player tried.
//
// A lesson doesn't talk: each step is shown, to read at the player's own pace, and read
// aloud only when asked (Say). The device's voices are for a move or a few words.
//
// A step is { say, ... } (say: the step's words) with whatever the game needs to set its
// board up, and either
//   nothing more     the program explains, and waits for "next"
//   want, after      the player makes a move: want(move) says whether it is the one
//                    asked for; after is shown when it is, and "next" goes on
//   hint             shown when the move isn't the one asked for (default: the step again)
// A step with keep : true carries on from the board as the last step left it.
//
//   const lesson = useLesson({ steps, show, finished })
//     show(step)     the game sets its board for the step
//     finished()     the last step is done (or Done was said): back to the game's menu
//   lesson.start(), next(), back(), sayStep(), tried(move): true if it was the move wanted
//   lesson.step      the step being shown (a ref)
//   lesson.asking    true while the step waits for the player's move

import { ref, computed } from "vue"
import { voice, say, stopSpeaking, show as write } from "../voice/voice.js"
import { t } from "../text/text.js"

export function useLesson({ steps, show, finished }) {
  const index = ref(-1)
  const done = ref(false)             // the step's move has been made
  const step = computed(() => steps[index.value] || null)
  const asking = computed(() => !!step.value?.want && !done.value)
  let shown = ""                      // the words on the screen now

  function put(text) {
    shown = text
    write(text)
  }
  const onward = (i) => i == steps.length - 1 ? t("Say next to finish.") : t("Say next to go on.")

  function enter(i) {
    stopSpeaking()
    index.value = i
    done.value = false
    show(steps[i])
    put(steps[i].say + (steps[i].want ? "" : " " + onward(i)))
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

  // Say: reads what is shown, when the player asks; asked again, it stops
  function sayStep() {
    if (voice.speaking)
      return stopSpeaking()
    if (shown)
      say(shown)
  }

  function leave() {
    stopSpeaking()
    index.value = -1
    finished()
  }

  // The player made a move. Returns true if it is the one the step asked for; the game
  // then shows it, and the lesson shows the step's "after".
  function tried(move) {
    const now = step.value
    if (!now)
      return false
    if (!now.want || done.value)
      return false                     // nothing to move here: what is shown says how to go on
    if (!now.want(move)) {
      put(now.hint || t("Not that one.") + " " + now.say)
      return false
    }
    done.value = true
    put((now.after || t("Right.")) + " " + onward(index.value))
    return true
  }

  return { step, index, asking, start, next, back, sayStep, tried, leave, count : steps.length }
}
