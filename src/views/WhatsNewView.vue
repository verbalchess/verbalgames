<!-- What's New: the announcements in news.js, newest first. The ones not seen before
     are marked. Say reads them aloud; nothing long is said without being asked. -->
<template>
  <div class="screen">
    <TopLine :title="t('What\'s New')" @done="done" />
    <VoiceLine />
    <div v-for="item in NEWS" :key="item.id" class="item">
      <h3>{{ t(item.title) }}<span v-if="fresh.includes(item.id)" class="badge">{{ t("New") }}</span></h3>
      <p class="quiet date">{{ dateOf(item) }}</p>
      <p v-for="paragraph in paragraphs(item)" :key="paragraph">{{ paragraph }}</p>
    </div>
    <div class="spacer"></div>
    <div class="row toolbar">
      <button v-for="tool in tools" :key="tool.label" @click="tool.action()">{{ t(tool.label) }}</button>
    </div>
  </div>
</template>

<script setup>
import { onMounted } from "vue"
import TopLine from "../components/TopLine.vue"
import VoiceLine from "../components/VoiceLine.vue"
import { say, stopSpeaking, voice } from "../voice/voice.js"
import { useChoices } from "../voice/useChoices.js"
import { t } from "../text/text.js"
import { NEWS, unseenNews, markNewsSeen } from "../news.js"
import { showExplain } from "../explain/explain.js"
import { NEWS_PAGES } from "../explain/pages.js"

const emit = defineEmits(["done"])
const fresh = unseenNews().map((item) => item.id)
markNewsSeen()

const paragraphs = (item) => t(item.text).split(/\n\s*\n/)
const dateOf = (item) => new Date(item.date + "T12:00:00").toLocaleDateString(voice.lang, { year : "numeric", month : "long", day : "numeric" })

// Say: read aloud, only when asked. What is new to this player, or the latest when all of it was seen.
function sayNews() {
  if (voice.speaking)
    return stopSpeaking()
  const items = fresh.length ? NEWS.filter((item) => fresh.includes(item.id)) : NEWS.slice(0, 1)
  say(items.map((item) => t(item.title) + ". " + paragraphs(item).join(" ")).join(" "))
}
const done = () => { stopSpeaking(); emit("done") }
function explain() {
  stopSpeaking()
  showExplain(t("What's New"), NEWS_PAGES)
}
const tools = [
  { label : "Say", action : sayNews },
  { label : "Explain", words : ["explain", "help"], action : explain },
]
useChoices(() => [...tools, { label : "Done", action : done }, { label : "Back", action : done }])
onMounted(() => say(t("What's new.")))
</script>

<style scoped>
.item { background : white; border : 1px solid #d9d4c7; border-radius : 0.8rem; padding : 0.9rem 1rem; display : flex; flex-direction : column; gap : 0.5rem; }
h3 { margin : 0; font-size : 1.25rem; }
.date { font-size : 0.9rem; }
.badge { background : var(--red); color : white; border-radius : 0.6rem; font-size : 0.75rem; padding : 0.1rem 0.4rem; margin-left : 0.5rem; vertical-align : 0.15em; }
</style>
