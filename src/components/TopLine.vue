<!-- The top of every screen but the first two: "<Done" on the left, as in Verbal Chess,
     and the screen's name. Done is also a voice command of the screen. -->
<template>
  <div class="top_line">
    <button class="done" @click="$emit('done')">&lt;{{ t("Done") }}</button>
    <h1>{{ title }}</h1>
    <div class="side"></div>
  </div>
</template>

<script setup>
import { t } from "../text/text.js"
defineProps({ title : { type : String, default : "" } })
defineEmits(["done"])
</script>

<style scoped>
.top_line { display : flex; align-items : center; gap : 0.5rem; }
.done { min-height : 2.8rem; padding : 0.4rem 0.9rem; font-size : 1.1rem; flex : 0 0 auto; }
.side { flex : 0 0 auto; width : 5.2rem; }
h1 { flex : 1; margin : 0; text-align : center; font-size : 1.5rem; }
@media (max-width : 26rem) { .side { width : 0; } h1 { text-align : left; padding-left : 0.3rem; } }
</style>
