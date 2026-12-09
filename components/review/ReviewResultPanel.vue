<template>
  <section
    data-testid="review-result-panel"
    class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-5 sm:p-6 space-y-6"
  >
    <!-- ヘッダー: スコア・合否・クォータ -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
      <div class="flex items-center gap-4">
        <div
          class="w-16 h-16 rounded-2xl flex flex-col items-center justify-center border font-extrabold shrink-0"
          :class="[
            evaluation.passed
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
              : 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300',
          ]"
        >
          <span
            data-testid="review-result-score"
            class="text-2xl leading-none"
          >
            {{ evaluation.score }}
          </span>
          <span class="text-[10px] font-semibold mt-0.5">/ 100</span>
        </div>

        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <span
              data-testid="review-result-badge"
              class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold"
              :class="[
                evaluation.passed
                  ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200',
              ]"
            >
              {{ evaluation.passed ? '✓ 合格（クリア記録済み）' : '△ 要改善（要復習に登録）' }}
            </span>
            <span
              v-if="usedMock"
              data-testid="review-result-mock-badge"
              class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              モック採点モード（クォータ非消費）
            </span>
          </div>
          <p class="text-xs text-slate-500 dark:text-slate-400">
            合格基準: 70点以上
          </p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <div
          v-if="remainingQuota !== null && quotaLimit !== null"
          data-testid="review-result-quota"
          class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300"
        >
          今月の残りAI採点枠:
          <span class="font-bold text-slate-900 dark:text-slate-100">{{ remainingQuota }}</span>
          / {{ quotaLimit }} 回
        </div>

        <button
          type="button"
          data-testid="review-result-retry-btn"
          class="px-3.5 py-2 rounded-xl text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800/70 transition-colors cursor-pointer"
          @click="emit('retry')"
        >
          指摘を修正して再挑戦する
        </button>
      </div>
    </div>

    <!-- 総評 -->
    <div class="space-y-1.5">
      <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
        総評
      </h3>
      <p
        data-testid="review-result-summary"
        class="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line"
      >
        {{ evaluation.summary }}
      </p>
    </div>

    <!-- 見抜けた指摘 (matchedIssues) -->
    <div class="space-y-3">
      <div class="flex items-center gap-2">
        <h3 class="text-sm font-bold text-emerald-800 dark:text-emerald-300">
          ✅ 見抜けた指摘
        </h3>
        <span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
          {{ evaluation.matchedIssues.length }}件
        </span>
      </div>

      <div
        v-if="evaluation.matchedIssues.length > 0"
        class="space-y-2.5"
      >
        <article
          v-for="(issue, idx) in evaluation.matchedIssues"
          :key="`matched-${idx}`"
          data-testid="review-matched-issue"
          class="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/60 space-y-1.5"
        >
          <div class="flex flex-wrap items-center gap-2">
            <span
              class="px-2 py-0.5 rounded text-[11px] font-bold"
              :class="severityClass(issue.severity)"
            >
              {{ severityLabel(issue.severity) }}
            </span>
            <h4 class="text-sm font-bold text-slate-900 dark:text-slate-100">
              {{ issue.title }}
            </h4>
            <span
              v-if="issue.file"
              class="text-[11px] font-mono px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
            >
              {{ issue.file }}
            </span>
          </div>
          <p class="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
            {{ issue.explanation }}
          </p>
        </article>
      </div>
      <p
        v-else
        class="text-xs text-slate-500 dark:text-slate-400"
      >
        今回の指摘ではルーブリックに一致する問題点が確認できませんでした。見落とした観点を参考に再挑戦してみてください。
      </p>
    </div>

    <!-- 見落とした指摘 (missedIssues) -->
    <div class="space-y-3">
      <div class="flex items-center gap-2">
        <h3 class="text-sm font-bold text-rose-800 dark:text-rose-300">
          ⚠️ 見落とした指摘・改善ポイント
        </h3>
        <span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300">
          {{ evaluation.missedIssues.length }}件
        </span>
      </div>

      <div
        v-if="evaluation.missedIssues.length > 0"
        class="space-y-2.5"
      >
        <article
          v-for="(issue, idx) in evaluation.missedIssues"
          :key="`missed-${idx}`"
          data-testid="review-missed-issue"
          class="p-4 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-900/60 space-y-1.5"
        >
          <div class="flex flex-wrap items-center gap-2">
            <span
              class="px-2 py-0.5 rounded text-[11px] font-bold"
              :class="severityClass(issue.severity)"
            >
              {{ severityLabel(issue.severity) }}
            </span>
            <h4 class="text-sm font-bold text-slate-900 dark:text-slate-100">
              {{ issue.title }}
            </h4>
            <span
              v-if="issue.file"
              class="text-[11px] font-mono px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
            >
              {{ issue.file }}
            </span>
          </div>
          <p class="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
            {{ issue.explanation }}
          </p>
        </article>
      </div>
      <p
        v-else
        class="text-xs text-emerald-700 dark:text-emerald-400 font-medium"
      >
        主要な指摘観点をすべて網羅できています！
      </p>
    </div>

    <!-- 弱点タグ (weaknessTags) -->
    <div
      v-if="evaluation.weaknessTags.length > 0"
      class="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-2"
    >
      <h3 class="text-xs font-bold text-slate-600 dark:text-slate-400">
        今後意識したいレビュー観点タグ
      </h3>
      <div class="flex flex-wrap gap-1.5">
        <span
          v-for="tag in evaluation.weaknessTags"
          :key="tag"
          data-testid="review-weakness-tag"
          class="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60"
        >
          #{{ tag }}
        </span>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type {
  ReviewEvaluationResult,
  ReviewIssueSeverity,
} from '~/server/utils/ai/types'

interface Props {
  evaluation: ReviewEvaluationResult
  usedMock?: boolean
  remainingQuota?: number | null
  quotaLimit?: number | null
}

withDefaults(defineProps<Props>(), {
  usedMock: false,
  remainingQuota: null,
  quotaLimit: null,
})

const emit = defineEmits<{
  retry: []
}>()

const severityLabel = (severity: ReviewIssueSeverity): string => {
  switch (severity) {
    case 'high':
      return '重要度: 高'
    case 'medium':
      return '重要度: 中'
    default:
      return '重要度: 低'
  }
}

const severityClass = (severity: ReviewIssueSeverity): string => {
  switch (severity) {
    case 'high':
      return 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200'
    case 'medium':
      return 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-200'
    default:
      return 'bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
  }
}
</script>
