// Listening in a browser: the Vosk recognizer runs in the page, with a speech model
// the page downloads once. Worked out in Verbal Chess (its App.vue); the reasons for
// the details are there and in micAudioRoute.js and public/recognizer-processor.js.
// Games don't use this file directly: they use voice.js.
//
// Vosk itself (public/vosk.js: vosk-browser 0.0.8 plus setGrammar, as in Verbal Chess)
// is 5.8 MB, so it is loaded here, when listening starts, and not at all in a store app.

import { openMicrophone } from "./micAudioRoute.js"
import { speechModel } from "./speechModels.mjs"

// As a whole address: Vosk loads the model from a worker, where "./" would mean somewhere else
const BASE = new URL(import.meta.env.BASE_URL, document.baseURI).href
const UNKNOWN = "[unk]"

let audioContext = null
let mediaStream = null
let model = null
let recognizer = null
let recognizerNode = null
let micSourceNode = null
let starting = null
let words = ""                 // the words listened for, space-separated
let heardHandler = null
let stoppedWhileHidden = false
let switchedOff = false        // the player chose to tap (Preferences): the microphone is let go

// Vosk must be told the rate the audio really arrives at, which is the AudioContext's.
// Below 16 kHz (a Bluetooth hands-free microphone) recognizer-processor.js raises the
// audio to 16 kHz, and the recognizer is made for that.
function sampleRate() {
  return Math.max(audioContext?.sampleRate || 48000, 16000)
}

// A Bluetooth hands-free microphone is often quiet: recognizer-processor.js raises its level
function micIsHandsFree() {
  if ((audioContext?.sampleRate || 48000) < 16000)
    return true
  const rate = mediaStream?.getAudioTracks()[0]?.getSettings?.().sampleRate
  return rate > 0 && rate < 44100
}

function grammar() {
  return JSON.stringify([words, UNKNOWN])
}

export function browserCanListen() {
  return !!navigator.mediaDevices?.getUserMedia && typeof AudioWorkletNode != "undefined" &&
         typeof WebAssembly != "undefined"
}

function loadVosk() {
  if (typeof window.Vosk != "undefined")
    return Promise.resolve()
  return new Promise((resolve, reject) => {
    const script = document.createElement("script")
    script.src = BASE + "vosk.js?v=" + import.meta.env.VITE_APP_VERSION
    script.onload = resolve
    script.onerror = () => { script.remove(); reject(new Error("vosk.js did not load")) }
    document.head.appendChild(script)
  })
}

// Opens the microphone and loads the speech model. Call it from a tap or a click:
// browsers start audio only then. onStatus gets "microphone", "loading", then "ready".
// Throws an Error whose message is "no_microphone", "blocked" or "model".
export function startBrowserListening(lang, onStatus) {
  if (!starting) {
    starting = start(lang, onStatus)
    starting.catch(() => { starting = null })       // a later tap can try again
  }
  return starting
}

async function start(lang, onStatus) {
  if (!browserCanListen())
    throw new Error("no_microphone")

  // made now, inside the tap
  audioContext = new AudioContext()
  audioContext.onstatechange = resumeAudioSoon

  onStatus?.("microphone")
  try {
    mediaStream = await openMicrophone()
  } catch (e) {
    throw new Error("blocked")
  }

  onStatus?.("loading")
  try {
    const address = BASE + (speechModel(lang) || speechModel("en")).model + ".zip"
    // asked for here first: Vosk itself never reports a model that isn't there
    const there = await fetch(address, { method : "HEAD" })
    if (!there.ok)
      throw new Error("HTTP " + there.status)
    await loadVosk()
    model = await window.Vosk.createModel(address)
  } catch (e) {
    console.error("speech model", e)
    mediaStream.getTracks().forEach((track) => track.stop())
    mediaStream = null
    throw new Error("model")
  }

  await connect()
  document.addEventListener("visibilitychange", visibilityChanged)
  onStatus?.("ready")
}

async function connect() {
  recognizer = new model.KaldiRecognizer(sampleRate(), grammar())
  recognizer.on("result", (message) => heard(message.result?.text))

  await audioContext.audioWorklet.addModule(BASE + "recognizer-processor.js?v=" + import.meta.env.VITE_APP_VERSION)
  recognizerNode = new AudioWorkletNode(audioContext, "recognizer-processor",
    { channelCount : 1, numberOfInputs : 1, numberOfOutputs : 1 })

  const channel = new MessageChannel()              // a fresh pair: a port can be sent only once
  model.registerPort(channel.port1)
  recognizerNode.port.postMessage(
    { action : "init", recognizerId : recognizer.id, handsFree : micIsHandsFree() }, [channel.port2])
  recognizerNode.connect(audioContext.destination)

  micSourceNode = audioContext.createMediaStreamSource(mediaStream)
  micSourceNode.connect(recognizerNode)
  await audioContext.resume().catch(() => {})
}

function heard(text) {
  // "four [unk]" -> "four"
  text = String(text || "").split(" ").filter((w) => w && w != UNKNOWN).join(" ")
  if (text)
    heardHandler?.(text)
}

export function onBrowserHeard(handler) {
  heardHandler = handler
}

// The words to listen for, space-separated. The recognizer hears only these: anything
// else comes out as the nearest of them, or as nothing.
export function browserListen(newWords) {
  words = newWords
  recognizer?.setGrammar(grammar(), sampleRate())
}

// While the program speaks, the microphone is switched off, so it doesn't hear itself
export function setMicrophoneOn(on) {
  mediaStream?.getAudioTracks().forEach((track) => { track.enabled = on })
}

// A hidden page lets go of the microphone, so it isn't left on in a tab nobody is
// looking at, and takes it again when it is shown.
async function visibilityChanged() {
  try {
    if (document.visibilityState == "hidden") {
      if (!mediaStream)
        return
      stoppedWhileHidden = true
      letGo()
    }
    else if (stoppedWhileHidden) {
      stoppedWhileHidden = false
      if (!switchedOff)
        await takeAgain()
    }
  } catch (e) {
    console.error("microphone after the page was hidden", e)
  }
}

function letGo() {
  micSourceNode?.disconnect()
  micSourceNode = null
  mediaStream?.getTracks().forEach((track) => track.stop())
  mediaStream = null
}

async function takeAgain() {
  mediaStream = await openMicrophone()
  await audioContext.resume().catch(() => {})
  micSourceNode = audioContext.createMediaStreamSource(mediaStream)
  micSourceNode.connect(recognizerNode)
}

// The player switches listening off and on in Preferences. Off lets go of the microphone,
// so the browser stops showing it in use; the speech model stays loaded. On throws if
// the microphone can't be opened again.
export function browserStopListening() {
  switchedOff = true
  stoppedWhileHidden = false
  letGo()
}

export async function browserResumeListening() {
  switchedOff = false
  if (!mediaStream && recognizerNode)
    await takeAgain()
}

// iPhone: another sound taking over (a call, Siri) interrupts the page's audio until
// the page is back in sight or gets a tap
function resumeAudioSoon() {
  if (!audioContext || audioContext.state == "running" || audioContext.state == "closed")
    return
  const resume = () => {
    if (audioContext.state != "running" && audioContext.state != "closed")
      audioContext.resume().catch(() => {})
  }
  resume()
  document.addEventListener("pointerdown", resume, { once : true, capture : true })
}
