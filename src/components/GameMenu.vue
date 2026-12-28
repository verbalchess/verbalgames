<!-- A game's own menu, the same three for every game: Play, Learn, Preferences.
     The game listens for them (voice/useChoices.js); this only shows them. -->
<template>
  <div class="screen">
    <TopLine :title="title" @done="$emit('done')" />
    <VoiceLine />
    <div class="stack">
      <button class="main big" @click="$emit('play')">{{ t("Play") }}</button>
      <p class="quiet under">{{ summary }}</p>
      <button class="big" @click="$emit('learn')">{{ t("Learn") }}</button>
      <button class="big" @click="$emit('preferences')">{{ t("Preferences") }}</button>
    </div>
    <div class="spacer"></div>
    <div class="row toolbar">
      <button @click="$emit('explain')">{{ t("Explain") }}</button>
    </div>
  </div>
</template>

<script setup>
import TopLine from "./TopLine.vue"
import VoiceLine from "./VoiceLine.vue"
import { t } from "../text/text.js"
// summary: what Play will do, in a line ("Medium. You go first.")
defineProps({ title : String, summary : String })
defineEmits(["play", "learn", "preferences", "explain", "done"])
</script>

<style scoped>
.big { font-size : 1.6rem; min-height : 5rem; }
.under { text-align : center; margin-top : -0.3rem; }
</style>
