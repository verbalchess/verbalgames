<!-- The Explain pages of the screen underneath (explain.js): read at the player's own
     pace, with Next and Back when there is more than one, and Say to hear a page. -->
<template>
  <div class="screen">
    <TopLine :title="explain.title" @done="done" />
    <div class="page">
      <p v-for="(pieces, n) in pieces" :key="page + '-' + n">
        <template v-for="(piece, i) in pieces" :key="i"><b v-if="piece.said">{{ piece.text }}</b><template v-else>{{ piece.text }}</template></template>
      </p>
    </div>
    <p v-if="count > 1" class="quiet where">{{ t("Page {0} of {1}", page + 1, count) }}</p>
    <div class="row toolbar">
      <button v-for="tool in tools" :key="tool.label" :disabled="tool.disabled" @click="tool.action()">{{ t(tool.label) }}</button>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from "vue"
import TopLine from "../components/TopLine.vue"
import { say, stopSpeaking, voice } from "../voice/voice.js"
import { useChoices } from "../voice/useChoices.js"
import { t } from "../text/text.js"
import { explain, closeExplain, piecesOf, plainText } from "./explain.js"

const page = ref(0)
const count = computed(() => explain.pages.length)
const pieces = computed(() => piecesOf(explain.pages[page.value] || []))

function go(to) {
  stopSpeaking()
  page.value = Math.max(0, Math.min(count.value - 1, to))
}
function sayPage() {
  if (voice.speaking)
    return stopSpeaking()
  say(plainText(explain.pages[page.value] || []))
}
function done() {
  stopSpeaking()
  closeExplain()
}
const tools = computed(() => [
  ...(count.value > 1 ? [
    { label : "Next", disabled : page.value >= count.value - 1, action : () => go(page.value + 1) },
    { label : "Back", disabled : page.value == 0, action : () => go(page.value - 1) },
  ] : []),
  { label : "Say", action : sayPage },
])
useChoices(() => [...tools.value, { label : "Done", action : done }], null, true)
stopSpeaking()
onBeforeUnmount(stopSpeaking)
</script>

<style scoped>
.page { flex : 1; overflow-y : auto; background : white; border : 1px solid #d9d4c7; border-radius : 0.8rem; padding : 1rem 1.1rem; display : flex; flex-direction : column; gap : 0.8rem; min-height : 0; }
.page p { font-size : 1.15rem; line-height : 1.5; }
.where { text-align : center; }
.screen { height : 100%; min-height : 0; }
</style>
