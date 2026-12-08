<template>
  <div class="space-y-4">
    <!-- Check Button -->
    <div class="flex items-center gap-3">
      <button
        type="button"
        class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 shadow-xs shadow-emerald-200 dark:shadow-none transition-all active:scale-[0.98] select-none"
        @click="$emit('check')"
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
            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <span>解答を確認</span>
      </button>

      <span
        v-if="isCorrect === null"
        class="text-xs text-slate-400 dark:text-slate-500"
      >
        SQLを実行してから解答を確認してください
      </span>
    </div>

    <!-- Result / Feedback -->
    <div
      v-if="isCorrect !== null"
      class="space-y-4 animate-fade-in"
    >
      <!-- Success Feedback -->
      <Alert
        v-if="isCorrect === true"
        variant="success"
        title="正解です！お見事です 🎉"
        message="期待されるクエリ結果と一致しました。次の問題に進んでみましょう。"
      />

      <!-- Failure Feedback -->
      <Alert
        v-else-if="isCorrect === false"
        variant="error"
        title="不正解です"
        message="クエリの出力結果が期待値と異なります。WHERE句の条件やSELECTするカラム、ソート順などを確認してみてください。"
      />

      <!-- Answer Example Section with CodeBlock -->
      <div
        v-if="currentAnswer"
        class="mt-4"
      >
        <div class="flex items-center justify-between mb-2">
          <h4 class="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
            <span>💡</span> 解答例 (SQL)
          </h4>
        </div>
        <CodeBlock
          :code="currentAnswer"
          language="sql"
          title="模範解答"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import Alert from '~/components/ui/Alert.vue'
import CodeBlock from '~/components/ui/CodeBlock.vue'

defineProps<{
  isCorrect: boolean | null
  currentAnswer: string
}>()

defineEmits<{
  check: []
}>()
</script>
