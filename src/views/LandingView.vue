<!-- The landing page: what Verbal Games is. Shown on the first visit, where its Start
     button starts the program, and again from Preferences ("Show Landing Page"), where
     it has Done at the top instead. -->
<template>
  <div class="screen landing">
    <TopLine v-if="again" :title="t('Verbal Games')" @done="emit('done')" />
    <VoiceLine v-if="again" />
    <div class="head">
      <img :src="base + 'icon.svg'" alt="" class="mark" />
      <h1 v-if="!again">{{ t("Verbal Games") }}</h1>
      <p class="lead">{{ t("Board games you play by talking.") }}</p>
    </div>

    <div v-if="!again" class="start"><StartControls @started="emit('started')" /></div>

    <h2>{{ t("How it works") }}</h2>
    <ul>
      <li v-for="line in HOW" :key="line">{{ t(line) }}</li>
    </ul>

    <h2>{{ t("The games") }}</h2>
    <div class="cards">
      <div v-for="game in GAMES" :key="game.name" class="card">
        <b>{{ t(game.name) }}</b>
        <span>{{ t(game.line) }}</span>
      </div>
    </div>
    <p>{{ t("Each game has three things: Play, against the computer at three levels. Learn, which teaches the game from the start. Preferences, for the level.") }}</p>

    <h2>{{ t("Free, and private") }}</h2>
    <ul>
      <li>{{ t("Free. No ads. No registration. Open source (MIT license).") }}</li>
      <li>{{ t("What you say stays on this device: the program understands speech by itself, and sends nothing anywhere.") }}</li>
      <li>{{ t("It remembers where you were: a game you leave is kept on this device.") }}</li>
    </ul>

    <p class="quiet">{{ t("An early version: new games and languages are on the way.") }}</p>
    <p class="quiet">{{ t("By Henry Feldman, who also made Verbal Chess:") }}
      <a href="https://verbalchess.github.io" target="_blank" rel="noopener">verbalchess.github.io</a> · {{ version }}</p>
  </div>
</template>

<script setup>
import { onMounted } from "vue"
import TopLine from "../components/TopLine.vue"
import VoiceLine from "../components/VoiceLine.vue"
import StartControls from "../components/StartControls.vue"
import { say, stopSpeaking } from "../voice/voice.js"
import { useChoices } from "../voice/useChoices.js"
import { t } from "../text/text.js"

const props = defineProps({ again : { type : Boolean, default : false } })
const emit = defineEmits(["started", "done"])
const version = import.meta.env.VITE_APP_VERSION
const base = import.meta.env.BASE_URL

const HOW = [
  "Say what's on a button, or tap it. Every button is a voice command.",
  "The program says everything it shows: its moves, the board, the dice.",
  "Hands busy, eyes tired, or a screen that's hard to use: you can still play.",
]
const GAMES = [
  { name : "Four in a Row", line : "Say a column, one to seven." },
  { name : "Checkers", line : "Say two squares: eleven, fifteen." },
  { name : "Backgammon", line : "Say two points: thirteen, eight." },
]

const done = () => { stopSpeaking(); emit("done") }
useChoices(() => props.again ? [{ label : "Done", action : done }, { label : "Back", action : done }] : [])
onMounted(() => {
  if (props.again)
    say(t("Verbal Games: board games you play by talking. This page is for reading. Say done to go back."))
})
</script>

<style scoped>
.landing { gap : 0.8rem; }
.head { text-align : center; }
.mark { width : 4.5rem; height : 4.5rem; }
.lead { font-size : 1.3rem; }
.start { display : flex; flex-direction : column; align-items : center; gap : 0.7rem; text-align : center; margin : 0.4rem 0 0.6rem; }
h2 { margin-top : 0.6rem; }
ul { margin : 0; padding-left : 1.3rem; font-size : 1.1rem; line-height : 1.45; }
li + li { margin-top : 0.3rem; }
.cards { display : grid; grid-template-columns : repeat(auto-fit, minmax(11rem, 1fr)); gap : 0.6rem; }
.card { background : white; border : 1px solid #d9d4c7; border-radius : 0.8rem; padding : 0.8rem 1rem; display : flex; flex-direction : column; gap : 0.2rem; }
.card b { font-size : 1.2rem; }
.card span { color : var(--quiet); }
</style>
