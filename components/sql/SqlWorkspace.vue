<template>
  <div class="space-y-5">
    <!-- Header Area -->
    <slot
      name="header"
      :current-q-a="resolvedQA"
    >
      <SqlQuestionHeader
        v-if="!hideHeader"
        :current-q-a="resolvedQA"
      />
    </slot>

    <!-- Main Workspace Card -->
    <div
      id="app"
      :class="cardClass"
    >
      <!-- Optional Top Extra Slot (e.g. Random Mode Bar, Generated Question Badge) -->
      <slot name="header-extra" />

      <!-- Question Content Area -->
      <SqlQuestionContent
        :current-q-a="resolvedQA"
        :index="index"
        :questions-length="questionsLength"
        :hide-navigation="hideNavigation"
        :already-answered="resolvedAlreadyAnswered"
        @prev="handlePrev"
        @next="handleNext"
        @show-explanation="handleShowExplanation"
      />

      <!-- AI Assistant Answer Area -->
      <SqlAiAssistant
        :ai-answer="activeController.aiAnswer.value"
        :ai-error-display="activeController.aiErrorDisplay.value"
      />

      <!-- SQL Execution Panel (for traditional execution questions) -->
      <SqlExecutionPanel
        v-if="resolvedQA.type === 'execution'"
        v-model:sql="activeController.sql.value"
        :is-ai-loading="activeController.isAiLoading.value"
        :show-ai-prompt-modal="activeController.showAiPromptModal.value"
        :user-answer-columns="activeController.userAnswerColumns.value"
        :result="activeController.result.value"
        :sql-error-display="activeController.sqlErrorDisplay.value"
        :is-correct="activeController.isCorrect.value"
        :current-answer="resolvedQA.answer || ''"
        @execute="handleExecute"
        @ask-ai="handleAskAi"
        @check="handleCheckAnswer"
      />

      <!-- SQL Analysis Panel (for performance/transaction/deadlock analysis questions) -->
      <SqlAnalysisPanel
        v-if="resolvedQA.type === 'analysis'"
        :analysis-code="resolvedQA.analysisCode || ''"
        :is-ai-loading="activeController.isAiLoading.value"
        :genre="resolvedQA.genre?.[0]"
        @ask-ai="handleAskAnalysisAi"
        @submit-answer="handleSubmitAnalysisAnswer"
      />

      <!-- Bottom Navigation / Extra Footer Slot -->
      <div
        v-if="$slots.navigation || $slots.footer"
        class="pt-6 border-t border-slate-100 dark:border-slate-800"
      >
        <slot name="navigation" />
        <slot name="footer" />
      </div>
    </div>

    <!-- Explanation Modal -->
    <SqlExplanationModal
      :is-visible="activeController.showExplanationModal.value"
      :genre="activeController.explanationGenre.value"
      :question-id="activeController.explanationQuestionId.value"
      @close="handleCloseExplanation"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSqlQuestionController } from '~/composables/useSqlQuestionController'
import type { QuestionAnswer } from '~/composables/useSqlQuestionState'
import type { SqlQuestion } from '~/types/data'

import SqlQuestionHeader from '~/components/sql/SqlQuestionHeader.vue'
import SqlQuestionContent from '~/components/sql/SqlQuestionContent.vue'
import SqlExecutionPanel from '~/components/sql/SqlExecutionPanel.vue'
import SqlAnalysisPanel from '~/components/sql/SqlAnalysisPanel.vue'
import SqlAiAssistant from '~/components/sql/SqlAiAssistant.vue'
import SqlExplanationModal from '~/components/sql/SqlExplanationModal.vue'

const props = withDefaults(
  defineProps<{
    controller?: ReturnType<typeof useSqlQuestionController>
    currentQA?: QuestionAnswer
    index?: number
    questionsLength?: number
    alreadyAnswered?: boolean
    hideNavigation?: boolean
    hideHeader?: boolean
    disableProgressRecording?: boolean
    currentQuestion?: SqlQuestion | null
    cardClass?: string
  }>(),
  {
    controller: undefined,
    currentQA: undefined,
    index: 0,
    questionsLength: 1,
    alreadyAnswered: undefined,
    hideNavigation: false,
    hideHeader: false,
    disableProgressRecording: false,
    currentQuestion: null,
    cardClass: 'bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 sm:p-8 space-y-6 transition-colors',
  },
)

const emit = defineEmits<{
  'prev': []
  'next': []
  'show-explanation': [data: { questionId?: number, genre: string }]
}>()

// Use passed controller or initialize a default instance
const internalController = !props.controller
  ? useSqlQuestionController({ disableProgressRecording: props.disableProgressRecording })
  : null

const activeController = computed(() => props.controller ?? internalController!)

// Resolved QA data
const resolvedQA = computed(() => props.currentQA ?? activeController.value.currentQA.value)

// Resolved answered state
const resolvedAlreadyAnswered = computed(() => {
  if (props.alreadyAnswered !== undefined) {
    return props.alreadyAnswered
  }
  return activeController.value.currentQuestionAnswered.value
})

// Event Handlers
function handlePrev() {
  emit('prev')
}

function handleNext() {
  emit('next')
}

function handleShowExplanation(data: { questionId?: number, genre: string }) {
  activeController.value.openExplanationModal(data)
  emit('show-explanation', data)
}

function handleCloseExplanation() {
  activeController.value.closeExplanationModal()
}

function handleExecute() {
  return activeController.value.executeUserSQL(props.currentQuestion)
}

function handleAskAi(prompt: string) {
  return activeController.value.askAI(prompt)
}

function handleCheckAnswer() {
  return activeController.value.checkAnswer(props.currentQuestion)
}

function handleAskAnalysisAi(prompt: string) {
  return activeController.value.askAnalysisAI(prompt)
}

function handleSubmitAnalysisAnswer(userAnswer: string) {
  activeController.value.submitAnalysisAnswer(userAnswer, props.currentQuestion)
}
</script>

<style scoped>
</style>
