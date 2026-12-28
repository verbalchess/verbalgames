// The languages Verbal Games listens in, and the Vosk speech model for each: the one
// place they are listed. In the same shape as Verbal Chess's speechModels.mjs, and the
// models are the same files, from the same place.
//
// English only for now. To add a language: copy its line from Verbal Chess, and give
// the games' words in that language (src/text/).
//
//   lang      two letters
//   english   the name in English
//   ownName   the name in the language itself
//   bytes, sha256   of the zip (sha256sum)

export const SPEECH_MODELS_URL = "https://github.com/verbalchess/verbalchess.github.io/releases/download/speech-models/"

export const SPEECH_MODELS = [
  { lang : "en", english : "English", ownName : "English", model : "vosk-model-small-en-us-0.15",
    bytes : 41205931, sha256 : "30f26242c4eb449f948e42cb302dd7a686cb29a3423a8367f99ff41780942498" },
]

export function speechModel(lang) {
  return SPEECH_MODELS.find((m) => m.lang == lang) || null
}

// "es-MX", "pt_BR" -> the language if it's listed, otherwise English
export function supportedLanguage(locale) {
  const lang = String(locale || "").toLowerCase().split(/[-_]/)[0]
  return speechModel(lang) ? lang : "en"
}

export function modelMegabytes(lang) {
  return Math.round((speechModel(lang)?.bytes || 0) / 1e6)
}
