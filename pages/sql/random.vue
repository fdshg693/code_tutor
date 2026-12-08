<template>
  <div class="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
    <!-- Loading State -->
    <div
      v-if="isPageLoading"
      class="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-8"
    >
      <div class="flex flex-col items-center justify-center py-16">
        <div class="animate-spin rounded-full h-10 w-10 border-2 border-indigo-600 border-t-transparent mb-4" />
        <p class="text-slate-800 font-semibold text-sm">
          ランダム問題を準備中...
        </p>
        <p class="text-xs text-slate-500 mt-1">
          SQL問題とデータベース情報を読み込んでいます
        </p>
      </div>
    </div>

    <!-- Main Workspace -->
    <SqlWorkspace
      v-else
      :controller="controller"
      :index="0"
      :questions-length="questions.length"
      :hide-navigation="true"
      :current-question="currentQuestion"
    >
      <template #header-extra>
        <!-- Random Refresh Top Bar -->
        <div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div class="flex items-center gap-2">
            <span class="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-50 text-indigo-700 text-sm font-bold">
              🎲
            </span>
            <div>
              <h2 class="text-sm sm:text-base font-bold text-slate-800">
                ランダム演習モード
              </h2>
              <p class="text-xs text-slate-400">
                登録されている問題の中からランダムに出題されます
              </p>
            </div>
          </div>

          <button
            :disabled="isRefreshing || questions.length <= 1"
            type="button"
            class="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 shadow-xs shadow-indigo-200 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed select-none"
            @click="refreshQuestion"
          >
            <svg
              class="w-4 h-4"
              :class="{ 'animate-spin': isRefreshing }"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            <span>{{ isRefreshing ? '選定中...' : '別の問題を出題' }}</span>
          </button>
        </div>
      </template>
    </SqlWorkspace>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

import { useSqlQuiz } from '~/composables/useSqlQuiz'
import { useSqlDb } from '~/composables/useSqlDb'
import { useAuth } from '~/composables/useAuth'
import { useSqlQuestionController } from '~/composables/useSqlQuestionController'
import { useSqlRandomQuestion } from '~/composables/useSqlRandomQuestion'

import SqlWorkspace from '~/components/sql/SqlWorkspace.vue'

// Composables
const { questions, loadQuestions } = useSqlQuiz()
const { loadDatabases } = useSqlDb()
const { isLoggedIn } = useAuth()
const controller = useSqlQuestionController()
const { isRefreshing, pickRandomQuestion, refreshQuestion: refreshRandomQuestion } = useSqlRandomQuestion(questions)

// Loading state
const isPageLoading = ref(true)

const currentQuestion = computed(() => {
  return questions.value.find(q => q.id === controller.index.value) || null
})

async function refreshQuestion() {
  await refreshRandomQuestion(controller.index.value, async (selectedQuestion) => {
    await controller.loadQuestion(selectedQuestion)
  })
}

onMounted(async () => {
  try {
    await Promise.all([loadQuestions(), loadDatabases()])
    const initialQuestion = pickRandomQuestion()
    await controller.loadQuestion(initialQuestion)
  }
  catch (e) {
    console.error('Initialization error:', e)
    controller.setNoQuestion()
  }
  finally {
    isPageLoading.value = false
  }
})
</script>

<style scoped>
</style>
