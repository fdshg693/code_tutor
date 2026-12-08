<template>
  <div class="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
    <!-- Loading State -->
    <div
      v-if="isPageLoading"
      class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-8"
    >
      <div class="flex flex-col items-center justify-center py-16">
        <div class="animate-spin rounded-full h-10 w-10 border-2 border-indigo-600 dark:border-indigo-400 border-t-transparent mb-4" />
        <p class="text-slate-800 dark:text-slate-200 font-semibold text-sm">
          データを読み込んでいます...
        </p>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
          SQL問題とデータベース情報を準備中
        </p>
      </div>
    </div>

    <!-- Main Workspace -->
    <SqlWorkspace
      v-else
      :controller="controller"
      :index="currentQuestionIndex"
      :questions-length="questions.length"
      :current-question="currentQuestion"
      @prev="prevQuestion"
      @next="nextQuestion"
    >
      <template #navigation>
        <QuestionNavigation
          :index="currentQuestionIndex"
          :questions-length="questions.length"
          @prev="prevQuestion"
          @next="nextQuestion"
        />
      </template>
    </SqlWorkspace>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'

import { useSqlQuiz } from '~/composables/useSqlQuiz'
import { useSqlDb } from '~/composables/useSqlDb'
import { useAuth } from '~/composables/useAuth'
import { useSqlQuestionController } from '~/composables/useSqlQuestionController'

import SqlWorkspace from '~/components/sql/SqlWorkspace.vue'
import QuestionNavigation from '~/components/QuestionNavigation.vue'

// Composables
const route = useRoute()
const { questions, loadQuestions } = useSqlQuiz()
const { loadDatabases } = useSqlDb()
const { isLoggedIn } = useAuth()
const controller = useSqlQuestionController()

// Loading state
const isPageLoading = ref(true)

// Computed
const currentQuestionIndex = computed(() => {
  if (questions.value.length === 0 || controller.index.value === 0) {
    return 0
  }
  const availableIds = questions.value.map(q => q.id).sort((a, b) => a - b)
  const computedIndex = availableIds.indexOf(controller.index.value)
  return computedIndex >= 0 ? computedIndex : 0
})

const currentQuestion = computed(() => {
  return questions.value.find(q => q.id === controller.index.value) || null
})

// Route & Question sync
function getQuestionIdFromRoute(): number {
  const id = route.params.id
  if (!id || id === '' || (Array.isArray(id) && id.length === 0)) {
    return 1
  }
  const numId = Array.isArray(id) ? Number(id[0]) : Number(id)
  return isNaN(numId) ? 1 : numId
}

async function syncQuestionWithRoute() {
  const targetId = getQuestionIdFromRoute()
  const targetQuestion = questions.value.find(q => q.id === targetId)
  if (targetQuestion) {
    await controller.loadQuestion(targetQuestion)
  }
  else if (questions.value.length > 0) {
    await controller.loadQuestion(questions.value[0])
  }
  else {
    controller.setNoQuestion()
  }
}

// Navigation
function prevQuestion() {
  const currentId = controller.index.value
  const availableIds = questions.value.map(q => q.id).sort((a, b) => a - b)
  const currentIdx = availableIds.indexOf(currentId)
  if (currentIdx > 0) {
    const prevId = availableIds[currentIdx - 1]
    navigateTo(`/sql/${prevId}`)
  }
}

function nextQuestion() {
  const currentId = controller.index.value
  const availableIds = questions.value.map(q => q.id).sort((a, b) => a - b)
  const currentIdx = availableIds.indexOf(currentId)
  if (currentIdx !== -1 && currentIdx < availableIds.length - 1) {
    const nextId = availableIds[currentIdx + 1]
    navigateTo(`/sql/${nextId}`)
  }
}

// Watch route changes
watch(() => route.params.id, async () => {
  if (!isPageLoading.value) {
    await syncQuestionWithRoute()
  }
})

onMounted(async () => {
  try {
    await Promise.all([loadQuestions(), loadDatabases()])
    await syncQuestionWithRoute()
  }
  catch (error) {
    console.error('Error during page initialization:', error)
    controller.setNoQuestion()
  }
  finally {
    isPageLoading.value = false
  }
})
</script>

<style scoped>
</style>
