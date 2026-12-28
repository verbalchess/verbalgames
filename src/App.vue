<!-- Which screen is shown. Each screen says what it listens for (voice/useChoices.js). -->
<template>
  <StartView v-if="screen == 'start'" @started="screen = 'menu'" />
  <MenuView v-else-if="screen == 'menu'" @open="(game) => screen = game" />
  <FourInARow v-else-if="screen == 'fourinarow'" @done="screen = 'menu'" />
  <Checkers v-else-if="screen == 'checkers'" @done="screen = 'menu'" />
  <Backgammon v-else-if="screen == 'backgammon'" @done="screen = 'menu'" />
</template>

<script setup>
import { ref } from "vue"
import StartView from "./views/StartView.vue"
import MenuView from "./views/MenuView.vue"
import FourInARow from "./games/fourinarow/FourInARow.vue"
import Checkers from "./games/checkers/Checkers.vue"
import Backgammon from "./games/backgammon/Backgammon.vue"

const screen = ref("start")
</script>
