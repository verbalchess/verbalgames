// The voice: the one place a game listens and speaks through.
//
// A game says which phrases it wants to hear and what to say, and never knows who does
// the work:
//   in a browser        the page listens (Vosk, browserListen.js) and the device's
//                       voices speak (browserSpeak.js)
//   in a store app      the app listens and speaks, and the page only exchanges messages
//                       with it (nativeBridge.js, the same messages as Verbal Chess)
//
//   startVoice()                 once, from a tap (browsers start audio only from one)
//   setUseVoice(on), wantsVoice()  the player's choice between voice and tapping
//                                (Preferences), kept for the next visit
//   listenFor(phrases, handler)  the phrases this screen understands, in the player's
//                                language; handler(text) gets what was heard
//   say(text)                    says it; the promise resolves when it has been said
//   stopSpeaking()
//   show(text)                   puts it on the line that shows what is said, without
//                                saying it: for anything longer than a few words
//   matchPhrase(text, phrases)   which of the phrases was heard, or null

import { reactive } from "vue"
import { inNativeApp, nativeListen, nativeStopListening, nativeResumeListening, onNativeHeard,
         nativeSpeak, nativeStopSpeaking, nativeSwitchesLanguages, nativeLanguage, onNativeModel,
         deviceLocale } from "./nativeBridge.js"
import { browserCanListen, startBrowserListening, onBrowserHeard, browserListen,
         setMicrophoneOn, browserStopListening, browserResumeListening } from "./browserListen.js"
import { browserSpeak, browserStopSpeaking } from "./browserSpeak.js"
import { speechModel, supportedLanguage, SPEECH_MODELS_URL } from "./speechModels.mjs"
import { load, store, PROGRAM } from "../saved.js"

const IN_APP = inNativeApp()

export const voice = reactive({
  where : IN_APP ? "app" : "browser",
  lang : supportedLanguage(deviceLocale()),
  // off        not started
  // microphone waiting for the player to allow the microphone
  // loading    the speech model is loading (percent, in an app that reports it)
  // ready      listening
  // touch      no listening: the player taps (problem says why)
  status : "off",
  percent : 0,
  problem : "",          // no_microphone, blocked, model
  speaking : false,
  heard : "",            // the last thing heard
  heardCount : 0,
  said : "",             // the last thing said
})

let phrases = []
let handler = null
let switchedOff = false     // was listening, and the player chose to tap (Preferences)

function wordsOf(list) {
  return [...new Set(("command " + list.join(" ")).split(" ").filter((w) => w))].join(" ")
}

function sendWords() {
  if (voice.status != "ready")
    return
  if (IN_APP)
    nativeListen(wordsOf(phrases))
  else
    browserListen(wordsOf(phrases))
}

function heard(text) {
  if (voice.speaking)                 // its own voice, or the end of it
    return
  voice.heard = text
  voice.heardCount++
  handler?.(text)
}

// Turns the voice on. Never throws: with no microphone, voice.status is "touch" and
// the game is played by tapping, with the program still speaking.
export async function startVoice() {
  if (voice.status != "off" && voice.status != "touch")
    return
  voice.problem = ""
  if (IN_APP) {
    onNativeHeard(heard)
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState == "hidden")
        nativeStopListening()
      else if (!switchedOff)
        nativeResumeListening()
    })
    if (nativeSwitchesLanguages())
      await appLanguage()
    else
      voice.status = "ready"
  }
  else {
    onBrowserHeard(heard)
    try {
      await startBrowserListening(voice.lang, (status) => { voice.status = status })
    } catch (e) {
      voice.problem = e.message
      voice.status = "touch"
    }
  }
  sendWords()
}

// The player chose to tap: nothing listens, and the program still speaks
export function playByTouch() {
  if (voice.status == "off")
    voice.status = "touch"
}

// ---- the player's choice between voice and tapping, kept for the next visit

export function wantsVoice() {
  return load(PROGRAM).voice != "no"
}

// Call it from a tap or a click when turning the voice on: browsers open the
// microphone only then. Never throws: voice.problem says why it couldn't listen.
export async function setUseVoice(on) {
  store(PROGRAM, { voice : on ? "yes" : "no" })
  voice.problem = ""
  if (!on) {
    if (voice.status == "ready") {
      switchedOff = true
      if (IN_APP)
        nativeStopListening()
      else
        browserStopListening()
    }
    if (voice.status == "ready" || voice.status == "off")
      voice.status = "touch"
    return
  }
  if (!switchedOff)
    return startVoice()
  try {
    if (IN_APP)
      nativeResumeListening()
    else {
      await browserResumeListening()
      setMicrophoneOn(!voice.speaking)
    }
  } catch (e) {
    voice.problem = "blocked"
    return
  }
  switchedOff = false
  voice.status = "ready"
  sendWords()
}

// An app that downloads speech models is told which one to listen with
function appLanguage() {
  return new Promise((resolve) => {
    const m = speechModel(voice.lang)
    const timer = setTimeout(() => finish("touch", "model"), 120000)
    const finish = (status, problem = "") => {
      clearTimeout(timer)
      voice.status = status
      voice.problem = problem
      resolve()
    }
    onNativeModel((message) => {
      if (message.lang != voice.lang)
        return
      if (message.state == "downloading" || message.state == "loading") {
        voice.status = "loading"
        voice.percent = message.percent || 0
      }
      else if (message.state == "ready")
        finish("ready")
      else if (message.state == "error" || message.state == "missing")
        finish("touch", "model")
    })
    voice.status = "loading"
    nativeLanguage({ lang : voice.lang, model : m.model, url : SPEECH_MODELS_URL + m.model + ".zip",
                     bytes : m.bytes, sha256 : m.sha256, download : true })
  })
}

// The phrases this screen understands (an array, in the player's language), and who
// gets what was heard. A new screen calls it again with its own.
export function listenFor(newPhrases, newHandler) {
  phrases = newPhrases
  handler = newHandler
  sendWords()
}

// "command four" -> "four"; "four four" -> "four"; null if it's none of the phrases.
// ("command" first is allowed everywhere, as in Verbal Chess.)
export function matchPhrase(text, list) {
  let words = String(text || "").trim().split(/\s+/)
  if (words.length > 1 && words[0] == "command")
    words = words.slice(1)
  const said = words.join(" ")
  if (list.includes(said))
    return said
  if (words.every((w) => w == words[0]) && list.includes(words[0]))
    return words[0]
  return null
}

// ---- speaking: one phrase at a time, in the order asked for

const queue = []
let listenAgain = null

function speakNext() {
  if (voice.speaking || queue.length == 0)
    return
  const { text, resolve } = queue.shift()
  voice.speaking = true
  voice.said = text
  clearTimeout(listenAgain)
  const done = () => {
    resolve()
    if (queue.length > 0) {
      voice.speaking = false
      speakNext()
      return
    }
    // a moment more, so the end of its own voice isn't heard as a word
    listenAgain = setTimeout(() => {
      voice.speaking = false
      if (!IN_APP)
        setMicrophoneOn(true)
      speakNext()
    }, IN_APP ? 0 : 250)
  }
  if (IN_APP)
    nativeSpeak(text, voice.lang, "", null, done)       // the app stops listening while it speaks
  else {
    setMicrophoneOn(false)
    browserSpeak(text, voice.lang, null, done)
  }
}

export function say(text) {
  return new Promise((resolve) => {
    queue.push({ text, resolve })
    speakNext()
  })
}

// Shown where what is said is shown (components/VoiceLine.vue), and not said
export function show(text) {
  stopSpeaking()
  voice.said = text
}

// stops what is being said and drops what was waiting
export function stopSpeaking() {
  for (const waiting of queue.splice(0))
    waiting.resolve()
  if (IN_APP)
    nativeStopSpeaking()
  else
    browserStopSpeaking()
}

export function canListen() {
  return IN_APP || browserCanListen()
}

// Development only (vite dev server): hand a screen words as if they had been heard,
// for trying voice commands without a microphone:  window.verbalHeard("four")
if (import.meta.env.DEV)
  window.verbalHeard = (text) => { voice.speaking = false; heard(text) }
