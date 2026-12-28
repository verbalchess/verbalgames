// A screen's choices: each is { label, action }. The label is what's on the button and
// what the player says ("Say what's on a button"). While the screen is shown, the voice
// listens for the labels and runs the action of the one it hears.
//
//   useChoices(() => [{ label : "Start", action : start }, ...])
//
// The list is a function so it can change with the screen (a computed works too).
// A choice with words : [...] is listened for under those words instead of its label.

import { onMounted, watch } from "vue"
import { listenFor, matchPhrase } from "./voice.js"
import { spoken } from "../text/text.js"

export function useChoices(getChoices, onNoMatch = null) {
  function phrasesOf(choice) {
    return choice.words || [spoken(choice.label)]
  }
  function listen() {
    const choices = getChoices()
    const phrases = choices.flatMap(phrasesOf)
    listenFor(phrases, (text) => {
      const phrase = matchPhrase(text, phrases)
      const choice = phrase && getChoices().find((c) => phrasesOf(c).includes(phrase))
      if (choice && !choice.disabled)
        choice.action(phrase)
      else
        onNoMatch?.(text)
    })
  }
  onMounted(listen)
  watch(() => getChoices().flatMap(phrasesOf).join("|"), listen)
}
