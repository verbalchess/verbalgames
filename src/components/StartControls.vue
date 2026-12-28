<!-- Start. Browsers start the microphone and sound only from a tap, so the player
     starts here. In a store app the app listens, and there is nothing to allow.
     Someone who chose to tap (Preferences) starts that way, and can still ask to be heard.
     auto: in a store app, go straight on without a tap. -->
<template>
  <template v-if="voice.status == 'off' || voice.status == 'touch'">
    <p v-if="voice.problem" class="problem">{{ problemText() }}</p>
    <button class="main" @click="byVoice ? start() : touch()">{{ voice.problem ? t("Try Again") : t("Start") }}</button>
    <p v-if="voice.where == 'browser' && !voice.problem && byVoice" class="quiet">
      {{ t("Your browser will ask to use the microphone. The first time, the part that understands speech is downloaded ({0} MB). What you say stays on this device.", megabytes) }}
    </p>
    <button v-if="byVoice" class="link" @click="touch">{{ t("Play without the microphone") }}</button>
    <button v-else-if="canListen()" class="link" @click="start">{{ t("Play with the microphone") }}</button>
  </template>
  <p v-else class="quiet">{{ waitText }}</p>
</template>

<script setup>
import { computed, onMounted, ref } from "vue"
import { voice, startVoice, setUseVoice, wantsVoice, canListen } from "../voice/voice.js"
import { problemText } from "../voice/problemText.js"
import { modelMegabytes } from "../voice/speechModels.mjs"
import { t } from "../text/text.js"

const props = defineProps({ auto : { type : Boolean, default : false } })
const emit = defineEmits(["started"])
const megabytes = modelMegabytes(voice.lang)
// the big button listens, unless the player chose to tap or this browser can't listen
const byVoice = ref(wantsVoice() && canListen())

const waitText = computed(() => {
  if (voice.status == "microphone")
    return t("Waiting for the microphone…")
  if (voice.percent > 0)
    return t("Getting ready to listen… {0}%", voice.percent)
  return t("Getting ready to listen…")
})

async function touch() {
  await setUseVoice(false)
  emit("started")
}

async function start() {
  byVoice.value = true
  await setUseVoice(true)
  if (voice.status == "ready")
    emit("started")
}

// already started (the landing page seen again before the games): nothing to do twice
function already() {
  return voice.status == "ready"
}

onMounted(() => {
  if (already())
    return
  if (!canListen())
    voice.problem = "no_microphone"
  else if (voice.where == "app" && props.auto) {
    if (wantsVoice())
      start()                        // nothing to allow: the app has the microphone
    else
      touch()
  }
})
</script>

<style scoped>
.problem { background : #fde8ea; border-radius : 0.8rem; padding : 0.8rem 1rem; }
button.main { min-width : 14rem; }
</style>
