<!-- The main screen: the list of games, and below it What's New, Preferences (the ones
     for the whole program) and Explain. -->
<template>
  <div class="screen">
    <h1>{{ t("Verbal Games") }}</h1>
    <h2>{{ t("Say what's on a button, or tap it.") }}</h2>
    <VoiceLine />
    <div class="stack">
      <button v-for="game in games" :key="game.label" class="main game" @click="game.action()">
        {{ t(game.label) }}
      </button>
    </div>
    <div class="spacer"></div>
    <div class="row toolbar">
      <button v-for="tool in tools" :key="tool.label" @click="tool.action()">
        {{ t(tool.label) }}<span v-if="tool.badge" class="badge">{{ t("New") }}</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { onMounted } from "vue"
import VoiceLine from "../components/VoiceLine.vue"
import { say, stopSpeaking } from "../voice/voice.js"
import { useChoices } from "../voice/useChoices.js"
import { t } from "../text/text.js"
import { unseenNews } from "../news.js"
import { showExplain } from "../explain/explain.js"
import { MAIN_PAGES } from "../explain/pages.js"

const emit = defineEmits(["open"])
const news = unseenNews().length > 0

const games = [
  { label : "Four in a Row", action : () => emit("open", "fourinarow") },
  { label : "Checkers", action : () => emit("open", "checkers") },
  { label : "Backgammon", action : () => emit("open", "backgammon") },
]
const tools = [
  { label : "What's New", words : ["what's new"], badge : news, action : () => emit("open", "news") },
  { label : "Preferences", action : () => emit("open", "preferences") },
  { label : "Explain", words : ["explain", "help"], action : explain },
]
useChoices(() => [...games, ...tools])

function explain() {
  stopSpeaking()
  showExplain(t("Verbal Games"), MAIN_PAGES)
}

onMounted(() => say(t("Verbal Games. Say: four in a row, checkers, or backgammon.") + (news ? " " + t("There is news.") : "")))
</script>

<style scoped>
.game { font-size : 1.6rem; min-height : 5.5rem; }
.badge { background : var(--red); color : white; border-radius : 0.6rem; font-size : 0.75rem; padding : 0.1rem 0.4rem; margin-left : 0.4rem; vertical-align : 0.1em; }
</style>
