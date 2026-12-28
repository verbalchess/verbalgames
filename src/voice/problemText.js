// Why the program isn't listening (voice.problem), in words for the player
import { voice } from "./voice.js"
import { t } from "../text/text.js"

export function problemText() {
  if (voice.problem == "blocked")
    return t("The microphone is blocked for this page. Allow it in your browser's settings, then try again. You can also play by tapping.")
  if (voice.problem == "no_microphone")
    return t("This browser can't listen. You can play by tapping.")
  if (voice.problem == "model")
    return t("The part that understands speech didn't load. Check your internet connection and try again. You can also play by tapping.")
  return ""
}
