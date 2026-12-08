<template>
  <div class="mb-3">
    <select
      v-model="selectedPrompt"
      class="w-full border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
      @change="handleChange"
    >
      <option
        v-for="option in promptOptions"
        :key="option.display"
        :value="option.customPrompt"
      >
        {{ option.display }}
      </option>
    </select>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { promptOptions } from './constants/aiPromptOptions'

const props = defineProps<{
  modelValue: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const selectedPrompt = ref(props.modelValue)

// Watch for external changes to modelValue
watch(() => props.modelValue, (newValue) => {
  selectedPrompt.value = newValue
})

function handleChange() {
  emit('update:modelValue', selectedPrompt.value)
}
</script>
