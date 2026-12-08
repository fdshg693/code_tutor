<template>
  <div class="space-y-6">
    <!-- 1. Analysis Code Display Section -->
    <div>
      <div class="flex items-center justify-between mb-2">
        <div class="flex items-center gap-2">
          <span class="inline-flex items-center justify-center w-5 h-5 rounded-md bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-xs">
            🔍
          </span>
          <h3 class="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
            分析対象のSQLコード
          </h3>
        </div>
      </div>
      <CodeBlock
        :code="analysisCode"
        language="sql"
        title="対象クエリ / トランザクション"
      />
    </div>

    <!-- 2. User Analysis Input Section -->
    <div class="bg-slate-50/70 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xs">
      <div class="flex items-center justify-between mb-2.5">
        <label
          for="analysis-input"
          class="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5"
        >
          <span>✍️</span> あなたの分析・考察を入力
        </label>
        <span class="text-xs text-slate-400 dark:text-slate-500">
          {{ userAnswer.length }} 文字
        </span>
      </div>

      <textarea
        id="analysis-input"
        v-model="userAnswer"
        :placeholder="getPlaceholderText()"
        :disabled="isAiLoading"
        rows="4"
        class="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans text-xs sm:text-sm leading-relaxed transition-all focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 placeholder:text-slate-400 dark:placeholder:text-slate-500 resize-y min-h-[110px] disabled:opacity-50 disabled:cursor-not-allowed shadow-2xs"
      />

      <!-- Form Action Buttons (Save / Clear) aligned to bottom-right -->
      <div class="flex items-center justify-end gap-2.5 mt-3">
        <!-- Clear Button (Ghost/Secondary) -->
        <button
          :disabled="!userAnswer.trim() || isAiLoading"
          type="button"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50/80 dark:hover:bg-rose-950/40 active:bg-rose-100 dark:active:bg-rose-900/40 transition-colors disabled:opacity-40 disabled:cursor-not-allowed select-none"
          @click="clearAnswer"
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
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
          <span>クリア</span>
        </button>

        <!-- Save Answer Button (Primary) -->
        <button
          :disabled="!userAnswer.trim() || isAiLoading"
          type="button"
          class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-semibold text-xs sm:text-sm text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 shadow-xs shadow-indigo-200 dark:shadow-none transition-all active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed select-none"
          @click="submitAnswer"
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
              d="M5 13l4 4L19 7"
            />
          </svg>
          <span>回答を保存</span>
        </button>
      </div>
    </div>

    <!-- 3. AI Assistant Integration Section -->
    <div class="rounded-2xl border border-purple-200/80 dark:border-purple-900/50 bg-gradient-to-br from-purple-50/50 via-white to-indigo-50/30 dark:from-slate-900 dark:via-purple-950/20 dark:to-indigo-950/20 p-4 sm:p-5 shadow-2xs">
      <div class="flex items-center gap-2 mb-2">
        <div class="w-6 h-6 rounded-lg bg-purple-600 text-white flex items-center justify-center text-xs font-bold">
          ✨
        </div>
        <h4 class="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
          AIアシスタント連携
        </h4>
      </div>
      <p class="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
        AIにSQLコードのボトルネックやロック順序を分析させたり、質問して疑問を解消できます。
      </p>

      <div class="flex flex-wrap items-center gap-3">
        <!-- Start SQL Analysis Button (Primary with Icon) -->
        <button
          :disabled="isAiLoading"
          type="button"
          class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm text-white bg-purple-600 hover:bg-purple-700 active:bg-purple-800 shadow-xs shadow-purple-200 dark:shadow-none transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed select-none"
          @click="analyzeSQL"
        >
          <svg
            v-if="isAiLoading"
            class="animate-spin h-4 w-4 text-white"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              class="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              stroke-width="4"
            />
            <path
              class="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          <span v-else>⚡</span>
          <span>{{ isAiLoading ? 'AI分析を実行中...' : 'SQL分析を開始' }}</span>
        </button>

        <!-- Ask AI Modal Button (Secondary with Icon) -->
        <AiPromptModal
          v-if="!isAiLoading"
          :is-ai-loading="false"
          @ask-ai="$emit('ask-ai', $event)"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import AiPromptModal from '~/components/AiPromptModal.vue'
import CodeBlock from '~/components/ui/CodeBlock.vue'
import { SqlAnalysisGenre } from '~/composables/ai'

const props = defineProps<{
  analysisCode: string
  isAiLoading: boolean
  genre?: SqlAnalysisGenre | string
}>()

const emit = defineEmits<{
  'ask-ai': [prompt: string]
  'submit-answer': [answer: string]
}>()

const userAnswer = ref('')

function getPlaceholderText(): string {
  const genre = props.genre || ''

  switch (genre) {
    case SqlAnalysisGenre.PERFORMANCE:
      return 'パフォーマンスの問題点、インデックスの活用、実行計画の予測、改善案などを分析して入力してください...'
    case SqlAnalysisGenre.TRANSACTION:
      return 'トランザクションの分離レベル、並行性制御、ロック戦略、ACID特性などを分析して入力してください...'
    case SqlAnalysisGenre.DEADLOCK:
      return 'デッドロック発生の可能性、リソースアクセス順序、回避策などを分析して入力してください...'
    default:
      return 'SQLコードの問題点や改善点を分析して入力してください...'
  }
}

function submitAnswer() {
  if (userAnswer.value.trim()) {
    emit('submit-answer', userAnswer.value)
  }
}

function clearAnswer() {
  userAnswer.value = ''
}

function analyzeSQL() {
  const analysisPrompt = 'このSQLコードを詳しく分析してください。'
  emit('ask-ai', analysisPrompt)
}
</script>
