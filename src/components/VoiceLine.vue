<!-- What the program last said and last heard, and whether it is listening: so the
     game can also be followed with the sound off, and a misheard word can be seen. -->
<template>
  <div class="voice_line" aria-live="polite">
    <div class="said">{{ voice.said || "&nbsp;" }}</div>
    <div class="under">
      <span class="mic" :class="state">{{ stateText }}</span>
      <span v-if="voice.heard" class="heard">{{ t("Heard") }}: “{{ voice.heard }}”</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue"
import { voice } from "../voice/voice.js"
import { t } from "../text/text.js"

const state = computed(() => voice.speaking ? "speaking" : voice.status)
const stateText = computed(() => {
  if (voice.speaking)
    return t("Speaking")
  if (voice.status == "ready")
    return t("Listening")
  if (voice.status == "touch")
    return t("Not listening: tap the buttons")
  return t("Getting ready to listen")
})
</script>

<style scoped>
.voice_line { background : white; border-radius : 0.8rem; padding : 0.8rem 1rem; border : 1px solid #d9d4c7; }
.said { font-size : 1.3rem; font-weight : 600; min-height : 1.6em; line-height : 1.3; }
.under { display : flex; flex-wrap : wrap; gap : 0.3rem 1rem; margin-top : 0.4rem; font-size : 0.95rem; color : var(--quiet); }
.mic::before { content : ""; display : inline-block; width : 0.7em; height : 0.7em; border-radius : 50%; margin-right : 0.4em; background : #b9b9b9; }
.mic.ready::before { background : #2a9d4a; }
.mic.speaking::before { background : var(--gold); }
.mic.touch::before { background : var(--red); }
</style>
