<!-- The first screen of a visit, after the first one (the first visit starts on the
     landing page, views/LandingView.vue). -->
<template>
  <div class="screen">
    <div class="spacer"></div>
    <img :src="base + 'icon.svg'" alt="" class="mark" />
    <h1>{{ t("Verbal Games") }}</h1>
    <p>{{ t("Board games you play by talking.") }}</p>
    <StartControls auto @started="emit('started')" />
    <div class="spacer"></div>
    <p class="quiet small">{{ t("Free. No ads. No registration. Open source (MIT license).") }} · {{ version }}</p>
  </div>
</template>

<script setup>
import StartControls from "../components/StartControls.vue"
import { t } from "../text/text.js"

const emit = defineEmits(["started"])
const version = import.meta.env.VITE_APP_VERSION
const base = import.meta.env.BASE_URL
</script>

<style scoped>
.mark { width : 5rem; height : 5rem; }
.small { font-size : 0.9rem; }
.screen { text-align : center; align-items : center; }
</style>
