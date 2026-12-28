<!-- The first screen. Browsers start the microphone and sound only from a tap, so the
     player starts here. In a store app the app listens, and there is nothing to allow. -->
<template>
  <div class="screen">
    <div class="spacer"></div>
    <img :src="base + 'icon.svg'" alt="" class="mark" />
    <h1>{{ t("Verbal Games") }}</h1>
    <p>{{ t("Board games you play by talking.") }}</p>
    <p class="quiet small">{{ t("An early version: new games and languages are on the way.") }}</p>

    <template v-if="voice.status == 'off' || voice.status == 'touch'">
      <p v-if="voice.problem" class="problem">{{ problemText }}</p>
      <button class="main" @click="start">{{ voice.problem ? t("Try Again") : t("Start") }}</button>
      <p v-if="voice.where == 'browser' && !voice.problem" class="quiet">
        {{ t("Your browser will ask to use the microphone. The first time, the part that understands speech is downloaded ({0} MB). What you say stays on this device.", megabytes) }}
      </p>
      <button class="link" @click="touch">{{ t("Play without the microphone") }}</button>
    </template>
    <p v-else class="quiet">{{ waitText }}</p>
    <div class="spacer"></div>
    <p class="quiet small">{{ t("Free. No ads. No registration. Open source (MIT license).") }} · {{ version }}</p>
  </div>
</template>

<script setup>
import { computed } from "vue"
import { voice, startVoice, canListen, playByTouch } from "../voice/voice.js"
import { modelMegabytes } from "../voice/speechModels.mjs"
import { t } from "../text/text.js"

const emit = defineEmits(["started"])
const version = import.meta.env.VITE_APP_VERSION
const base = import.meta.env.BASE_URL
const megabytes = modelMegabytes(voice.lang)

const waitText = computed(() => {
  if (voice.status == "microphone")
    return t("Waiting for the microphone…")
  if (voice.percent > 0)
    return t("Getting ready to listen… {0}%", voice.percent)
  return t("Getting ready to listen…")
})

const problemText = computed(() => {
  if (voice.problem == "blocked")
    return t("The microphone is blocked for this page. Allow it in your browser's settings, then try again. You can also play by tapping.")
  if (voice.problem == "no_microphone")
    return t("This browser can't listen. You can play by tapping.")
  return t("The part that understands speech didn't load. Check your internet connection and try again. You can also play by tapping.")
})

function touch() {
  playByTouch()
  emit("started")
}

async function start() {
  await startVoice()
  if (voice.status == "ready")
    emit("started")
}
if (!canListen())
  voice.problem = "no_microphone"
else if (voice.where == "app")
  start()                          // nothing to allow: the app has the microphone
</script>

<style scoped>
.mark { width : 5rem; height : 5rem; }
.problem { background : #fde8ea; border-radius : 0.8rem; padding : 0.8rem 1rem; }
.small { font-size : 0.9rem; }
.screen { text-align : center; align-items : center; }
button.main { min-width : 14rem; }
</style>
