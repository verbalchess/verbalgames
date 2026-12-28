<!-- The list of games. -->
<template>
  <div class="screen">
    <h1>{{ t("Verbal Games") }}</h1>
    <h2>{{ t("Say what's on a button, or tap it.") }}</h2>
    <VoiceLine />
    <div class="stack">
      <button v-for="choice in choices" :key="choice.label" class="main game" @click="choice.action()">
        {{ t(choice.label) }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { onMounted } from "vue"
import VoiceLine from "../components/VoiceLine.vue"
import { say } from "../voice/voice.js"
import { useChoices } from "../voice/useChoices.js"
import { t } from "../text/text.js"

const emit = defineEmits(["open"])

const choices = [
  { label : "Four in a Row", action : () => emit("open", "fourinarow") },
  { label : "Checkers", action : () => emit("open", "checkers") },
  { label : "Backgammon", action : () => emit("open", "backgammon") },
]
useChoices(() => choices)

onMounted(() => say(t("Verbal Games. Say: four in a row, checkers, or backgammon.")))
</script>

<style scoped>
.game { font-size : 1.6rem; min-height : 5.5rem; }
</style>
