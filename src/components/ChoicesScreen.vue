<!-- A screen of preferences: groups of choices with the chosen one marked.
     groups: [{ title, options : [{ label, chosen, action }] }]. Anything else the screen
     has to say goes in the slot. The screen that uses this listens for the labels. -->
<template>
  <div class="screen">
    <TopLine :title="title" @done="$emit('done')" />
    <VoiceLine />
    <template v-for="group in groups" :key="group.title">
      <h2>{{ t(group.title) }}</h2>
      <div class="row">
        <button v-for="option in group.options" :key="option.label" :class="{ chosen : option.chosen }"
                :aria-pressed="option.chosen" :disabled="option.disabled" @click="option.action()">
          {{ t(option.label) }}
        </button>
      </div>
    </template>
    <slot></slot>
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
defineProps({ title : String, groups : { type : Array, default : () => [] } })
defineEmits(["explain", "done"])
</script>
