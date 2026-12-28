// Speaking in a browser, with the device's own voices (speechSynthesis).
// Games don't use this file directly: they use voice.js.
//
// Not brought over from Verbal Chess yet: on iPhone and iPad in Safari, a device voice
// and an open microphone don't mix (the speech can go silent or to the earpiece), and
// Verbal Chess lets go of the microphone for each phrase (its App.vue). The store apps
// don't have the problem: there the app speaks.

export function browserCanSpeak() {
  return typeof window.speechSynthesis != "undefined" && typeof SpeechSynthesisUtterance != "undefined"
}

function pickVoice(lang) {
  const voices = speechSynthesis.getVoices().filter((v) => v.lang?.toLowerCase().startsWith(lang))
  // a voice on the device before one that needs the internet
  return voices.find((v) => v.localService && v.default) || voices.find((v) => v.localService) || voices[0] || null
}

// Says text. onStart when the voice starts; onDone once, when it has finished (or
// failed, or after a generous limit if the browser never reports the end, which happens).
export function browserSpeak(text, lang, onStart, onDone) {
  let finished = false
  const done = () => {
    if (finished)
      return
    finished = true
    clearTimeout(limit)
    onDone?.()
  }
  const limit = setTimeout(done, Math.min(30000, 4000 + 150 * text.length))
  if (!browserCanSpeak()) {
    done()
    return
  }
  try {
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = lang
    const voice = pickVoice(lang)
    if (voice)
      utterance.voice = voice
    utterance.onstart = () => onStart?.()
    utterance.onend = done
    utterance.onerror = done
    speechSynthesis.speak(utterance)
  } catch (e) {
    done()
  }
}

export function browserStopSpeaking() {
  if (browserCanSpeak())
    speechSynthesis.cancel()
}
