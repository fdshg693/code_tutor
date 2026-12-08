<template>
  <div class="flex items-center justify-between gap-3 py-2">
    <!-- Prev Button -->
    <button
      :disabled="index === 0"
      type="button"
      class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 active:bg-slate-100 dark:active:bg-slate-700 transition-all shadow-2xs dark:shadow-none disabled:opacity-40 disabled:cursor-not-allowed select-none"
      @click="$emit('prev')"
    >
      <svg
        class="w-4 h-4 text-slate-500 dark:text-slate-400"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M15 19l-7-7 7-7"
        />
      </svg>
      <span>前へ</span>
    </button>

    <!-- Progress Indicator -->
    <div class="text-xs font-medium text-slate-500 dark:text-slate-400">
      <span class="font-bold text-slate-800 dark:text-slate-200">{{ index + 1 }}</span>
      <span class="mx-1 text-slate-300 dark:text-slate-600">/</span>
      <span>{{ questionsLength }}</span>
    </div>

    <!-- Next Button -->
    <button
      :disabled="index >= questionsLength - 1"
      type="button"
      class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 active:bg-slate-100 dark:active:bg-slate-700 transition-all shadow-2xs dark:shadow-none disabled:opacity-40 disabled:cursor-not-allowed select-none"
      @click="$emit('next')"
    >
      <span>次へ</span>
      <svg
        class="w-4 h-4 text-slate-500 dark:text-slate-400"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M9 5l7 7-7 7"
        />
      </svg>
    </button>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  index: number
  questionsLength: number
}>()

defineEmits<{
  prev: []
  next: []
}>()
</script>
