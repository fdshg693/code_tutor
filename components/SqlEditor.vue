<template>
  <div class="mb-6">
    <div class="flex items-center justify-between mb-2">
      <div class="flex items-center gap-2">
        <span class="inline-flex items-center justify-center w-5 h-5 rounded-md bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs">
          💻
        </span>
        <h3 class="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
          SQLを入力・実行
        </h3>
      </div>
      <span class="text-xs text-slate-400 dark:text-slate-500">Ctrl + Enter でも実行可能</span>
    </div>

    <!-- SQL Textarea -->
    <div class="relative mb-3">
      <textarea
        :value="modelValue"
        rows="5"
        cols="60"
        placeholder="ここにSQLを入力"
        class="w-full p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono text-xs sm:text-sm leading-relaxed transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 placeholder:text-slate-400 dark:placeholder:text-slate-500 resize-y min-h-[120px] shadow-2xs"
        @input="$emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
        @keydown.ctrl.enter.prevent="$emit('execute')"
        @keydown.meta.enter.prevent="$emit('execute')"
      />
    </div>

    <!-- Action Buttons Bar -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <!-- Execute Button (Primary) -->
        <button
          type="button"
          class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 shadow-xs shadow-indigo-200 transition-all active:scale-[0.98] select-none"
          @click="$emit('execute')"
        >
          <svg
            class="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
            />
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span>実行</span>
        </button>

        <!-- AI Question Modal Trigger (Secondary) -->
        <AiPromptModal
          v-if="props.showAiPromptModal !== false"
          :is-ai-loading="isAiLoading"
          @ask-ai="emit('ask-ai', $event)"
        />
      </div>

      <div class="text-xs text-slate-400 dark:text-slate-500">
        {{ modelValue ? `${modelValue.length} 文字` : '' }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import AiPromptModal from '~/components/AiPromptModal.vue'

interface Props {
  modelValue: string
  isAiLoading?: boolean
  showAiPromptModal?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
  isAiLoading: false,
  showAiPromptModal: true,
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'execute': []
  'ask-ai': [prompt: string]
}>()
</script>
