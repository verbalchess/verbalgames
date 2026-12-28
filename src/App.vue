<!-- Which screen is shown. Each screen says what it listens for (voice/useChoices.js).
     The first visit starts on the landing page; later ones on the short start screen.
     After Start the player is back where they were: in a game, or at the list of games. -->
<template>
  <LandingView v-if="screen == 'landing'" @started="started" />
  <StartView v-else-if="screen == 'start'" @started="started" />
  <MenuView v-else-if="screen == 'menu'" @open="(where) => screen = where" />
  <PreferencesView v-else-if="screen == 'preferences'" @done="screen = 'menu'" @landing="screen = 'landing_again'" />
  <LandingView v-else-if="screen == 'landing_again'" again @done="screen = 'preferences'" />
  <WhatsNewView v-else-if="screen == 'news'" @done="screen = 'menu'" />
  <FourInARow v-else-if="screen == 'fourinarow'" @done="screen = 'menu'" />
  <Checkers v-else-if="screen == 'checkers'" @done="screen = 'menu'" />
  <Backgammon v-else-if="screen == 'backgammon'" @done="screen = 'menu'" />
</template>

<script setup>
import { ref, watch } from "vue"
import LandingView from "./views/LandingView.vue"
import StartView from "./views/StartView.vue"
import MenuView from "./views/MenuView.vue"
import PreferencesView from "./views/PreferencesView.vue"
import WhatsNewView from "./views/WhatsNewView.vue"
import FourInARow from "./games/fourinarow/FourInARow.vue"
import Checkers from "./games/checkers/Checkers.vue"
import Backgammon from "./games/backgammon/Backgammon.vue"
import { load, store, PROGRAM } from "./saved.js"

const GAMES = ["fourinarow", "checkers", "backgammon"]
const screen = ref(load(PROGRAM).landingSeen ? "start" : "landing")

function started() {
  store(PROGRAM, { landingSeen : true })
  const place = load(PROGRAM).place
  screen.value = GAMES.includes(place) ? place : "menu"
}

// where the player is, for the next visit: a game (which keeps its own place), or the list
watch(screen, (now) => {
  if (GAMES.includes(now) || now == "menu")
    store(PROGRAM, { place : now })
})
</script>
