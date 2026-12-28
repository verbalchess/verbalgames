// Everything the program shows or says goes through t(), with the English as the key,
// as in Verbal Chess. English only for now: a translation is added here, as
// "English phrase" : { es : "...", fr : "...", de : "...", it : "...", pt : "..." },
// with the number words below and the language's speech model (voice/speechModels.mjs).
//
// What the player says is what is written on the buttons, so a translated button is
// also a translated voice command: see spoken().

import { voice } from "../voice/voice.js"
import * as numbers from "./numbers.js"

const PHRASES = {}

const NUMBER_WORDS = {
  en : ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"],
}

// {0}, {1}... in the phrase are replaced by the values
export function t(phrase, ...values) {
  const text = PHRASES[phrase]?.[voice.lang] || phrase
  return text.replace(/\{(\d)\}/g, (all, i) => values[Number(i)] ?? "")
}

export function numberWord(n) {
  return (NUMBER_WORDS[voice.lang] || NUMBER_WORDS.en)[n]
}

// ---- numbers up to 99, said and heard ("twenty two"), in the player's language (numbers.js)

export const numberPhrase = (n) => numbers.numberPhrase(n, voice.lang)
export const numberVocabulary = (max) => numbers.numberVocabulary(max, voice.lang)
export const numbersHeard = (text, max, skip = []) => numbers.numbersHeard(text, max, voice.lang, skip)

// A button's words as the recognizer hears them: "New Game" -> "new game"
export function spoken(label) {
  return t(label).toLowerCase().replace(/[^\p{L}\s]/gu, " ").replace(/\s+/g, " ").trim()
}

// "one, two and three"
export function listOf(items) {
  if (items.length <= 1)
    return items.join("")
  return items.slice(0, -1).join(", ") + " " + t("and") + " " + items[items.length - 1]
}
