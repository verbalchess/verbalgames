<!-- Preferences for the whole program: voice or tapping, the landing page again, how to
     write to the author, and what the program is made of. (A game's own preferences,
     its level for one, are in the game.) Language will be here when there is a second one. -->
<template>
  <!-- how to write -->
  <div v-if="section == 'touch'" class="screen">
    <TopLine :title="t('Keep in Touch')" @done="showMain" />
    <VoiceLine />
    <p>{{ t("Verbal Games is new. Tell me what works, what doesn't, and which game you would like next.") }}</p>
    <p class="address">{{ EMAIL }}</p>
    <button class="main" @click="sendEmail">{{ t("Send Email") }}</button>
    <p class="quiet">{{ t("Henry Feldman") }}</p>
  </div>

  <!-- what it is made of -->
  <div v-else-if="section == 'about'" class="screen">
    <TopLine :title="t('About')" @done="showMain" />
    <VoiceLine />
    <p><b>{{ t("Verbal Games") }}</b> {{ version }}</p>
    <p>{{ t("Free. No ads. No registration. Open source (MIT license).") }}
      <a href="https://github.com/verbalchess/verbalgames" target="_blank" rel="noopener">github.com/verbalchess/verbalgames</a></p>
    <p>{{ t("By Henry Feldman, who also made Verbal Chess:") }}
      <a href="https://verbalchess.github.io" target="_blank" rel="noopener">verbalchess.github.io</a></p>
    <h2>{{ t("Made with") }}</h2>
    <p>{{ t("Speech is understood on this device by Vosk (Apache 2.0 license).") }}
      <a href="https://alphacephei.com/vosk/" target="_blank" rel="noopener">alphacephei.com/vosk</a></p>
    <p>{{ t("Backgammon's Medium and Hard levels are played by Grebe, by BackgammonDB (MIT license).") }}
      <a :href="base + 'grebe/LICENSE'" target="_blank" rel="noopener">{{ t("License") }}</a> ·
      <a :href="base + 'grebe/NOTICE.md'" target="_blank" rel="noopener">{{ t("Notices") }}</a></p>
  </div>

  <ChoicesScreen v-else :title="t('Preferences')" :groups="groups" @explain="explain" @done="done">
    <p v-if="voice.problem" class="problem">{{ problemText() }}</p>
    <p class="quiet">{{ t("Language: English. More languages are on the way.") }}</p>
    <div class="stack">
      <button v-for="more in pages" :key="more.label" @click="more.action()">{{ t(more.label) }}</button>
    </div>
  </ChoicesScreen>
</template>

<script setup>
import { computed, onMounted, ref } from "vue"
import ChoicesScreen from "../components/ChoicesScreen.vue"
import TopLine from "../components/TopLine.vue"
import VoiceLine from "../components/VoiceLine.vue"
import { voice, say, stopSpeaking, setUseVoice, canListen } from "../voice/voice.js"
import { problemText } from "../voice/problemText.js"
import { useChoices } from "../voice/useChoices.js"
import { t } from "../text/text.js"

const emit = defineEmits(["done", "landing"])
const EMAIL = "henry@chessvis.com"
const version = import.meta.env.VITE_APP_VERSION
const base = import.meta.env.BASE_URL
const section = ref("main")            // main, touch (Keep in Touch), about

// ---- voice or tapping

const listening = computed(() => voice.status != "touch")
async function useVoice(on) {
  stopSpeaking()
  await setUseVoice(on)
  if (!on)
    say(t("Tap only. I have stopped listening, and I still speak."))
  else if (voice.status == "ready")
    say(t("I'm listening."))
}
const groups = computed(() => [
  { title : "Voice", options : [
    { label : "Use Voice", chosen : listening.value, disabled : !canListen(), action : () => useVoice(true) },
    { label : "Tap Only", chosen : !listening.value, action : () => useVoice(false) },
  ] },
])

// ---- the other pages

const pages = [
  { label : "Show Landing Page", action : () => { stopSpeaking(); emit("landing") } },
  { label : "Keep in Touch", action : () => { section.value = "touch"; say(t("Keep in touch. Tell me what works, what doesn't, and which game you would like next. Say send email, or done.")) } },
  { label : "About", action : () => { section.value = "about"; say(t("About Verbal Games. Free, no ads, no registration, and open source. What it is made with is on the screen. Say done to go back.")) } },
]
function sendEmail() {
  window.location.href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Verbal Games")
}
function showMain() {
  section.value = "main"
  say(t("Preferences."))
}
function explain() {
  say(t("Use voice: I listen for what is on the buttons. Tap only: I stop listening, and still speak. Show landing page is the page you saw the first time. Keep in touch is how to write to me. About says what the program is made with. A game's level is in that game's own preferences."))
}
const done = () => { stopSpeaking(); emit("done") }
const back = (action) => [{ label : "Done", action }, { label : "Back", action }]
useChoices(() => section.value == "touch" ? [{ label : "Send Email", action : sendEmail }, ...back(showMain)]
  : section.value == "about" ? back(showMain)
  : [...groups.value.flatMap((group) => group.options), ...pages,
     { label : "Explain", words : ["explain", "help"], action : explain }, ...back(done)])

onMounted(() => say(t("Preferences. Say what you want, or say done.")))
</script>

<style scoped>
.problem { background : #fde8ea; border-radius : 0.8rem; padding : 0.8rem 1rem; }
.address { font-size : 1.3rem; font-weight : 600; user-select : all; }
a { overflow-wrap : anywhere; }
</style>
