<template>
  <div class="space-y-6">
    <!-- SQL Editor -->
    <SqlEditor
      v-model="localSql"
      :is-ai-loading="isAiLoading"
      :show-ai-prompt-modal="showAiPromptModal"
      @execute="$emit('execute')"
      @ask-ai="$emit('ask-ai', $event)"
    />

    <!-- SQL Error Display -->
    <div
      v-if="sqlErrorDisplay"
      class="animate-fade-in"
    >
      <Alert
        variant="error"
        title="SQL実行エラー"
        :message="sqlErrorDisplay"
      />
    </div>

    <!-- Results Table -->
    <ResultTable
      :columns="userAnswerColumns"
      :result="result"
    />

    <!-- Answer Check -->
    <div class="pt-4 border-t border-slate-100">
      <AnswerCheck
        :is-correct="isCorrect"
        :current-answer="currentAnswer"
        @check="$emit('check')"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import SqlEditor from '~/components/SqlEditor.vue'
import ResultTable from '~/components/ResultTable.vue'
import AnswerCheck from '~/components/AnswerCheck.vue'
import Alert from '~/components/ui/Alert.vue'

const props = defineProps<{
  sql: string
  isAiLoading: boolean
  showAiPromptModal: boolean
  userAnswerColumns: string[]
  result: Record<string, any>[]
  sqlErrorDisplay: string | null
  isCorrect: boolean | null
  currentAnswer: string
}>()

const emit = defineEmits<{
  'update:sql': [value: string]
  'execute': []
  'ask-ai': [prompt: string]
  'check': []
}>()

const localSql = computed({
  get: () => props.sql,
  set: (value: string) => emit('update:sql', value),
})
</script>
