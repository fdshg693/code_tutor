<template>
  <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
    <!-- ケース未存在時 (HTTP 404) -->
    <section
      v-if="!reviewCase"
      data-testid="review-case-not-found"
      class="max-w-2xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-8 sm:p-10 text-center space-y-4"
    >
      <p class="text-4xl font-extrabold text-slate-300 dark:text-slate-700 font-mono">
        404
      </p>
      <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100">
        演習ケースが見つかりません
      </h1>
      <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        指定されたコードレビュー演習ケース（<span class="font-mono">{{ caseId }}</span>）は存在しないか、移動した可能性があります。
      </p>
      <div class="pt-2">
        <NuxtLink
          to="/reviews"
          class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
        >
          ← 演習ケース一覧へ戻る
        </NuxtLink>
      </div>
    </section>

    <!-- ケース詳細本体 -->
    <template v-else>
      <!-- パンくず & ヘッダー -->
      <section class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-5 sm:p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <NuxtLink
            to="/reviews"
            class="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            ← 演習ケース一覧へ戻る
          </NuxtLink>

          <div class="flex flex-wrap items-center gap-2">
            <span
              v-if="isCleared"
              data-testid="review-detail-cleared-badge"
              class="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300"
            >
              ✓ クリア済
            </span>
            <span
              v-else-if="isNeedReview"
              data-testid="review-detail-mistake-badge"
              class="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300"
            >
              ⚠️ 要復習
            </span>

            <button
              v-if="isLoggedIn"
              type="button"
              data-testid="review-bookmark-toggle"
              :aria-pressed="isCaseBookmarked"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer"
              :class="[
                isCaseBookmarked
                  ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700',
              ]"
              @click="handleToggleBookmark"
            >
              <span>{{ isCaseBookmarked ? '⭐ ブックマーク済' : '☆ ブックマーク' }}</span>
            </button>
          </div>
        </div>

        <div class="space-y-2">
          <div class="flex flex-wrap items-center gap-2">
            <span
              class="px-2 py-0.5 rounded-md text-xs font-bold border"
              :class="difficultyBadgeClass(reviewCase.meta.difficulty)"
            >
              {{ difficultyLabel(reviewCase.meta.difficulty) }}
            </span>
            <span class="px-2 py-0.5 rounded-md text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300">
              {{ reviewCase.meta.category }}
            </span>
            <span class="px-2 py-0.5 rounded-md text-xs font-mono bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {{ reviewCase.meta.language }}
            </span>
            <span class="text-xs text-slate-500 dark:text-slate-400">
              🤖 {{ reviewCase.meta.authorAgent }} / ⏱️ 約{{ reviewCase.meta.estimatedMinutes }}分
            </span>
          </div>

          <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 leading-snug">
            {{ reviewCase.meta.title }}
          </h1>

          <p class="text-xs sm:text-sm font-mono text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 rounded-xl px-3 py-2">
            PR: {{ reviewCase.meta.prTitle }}
          </p>

          <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {{ reviewCase.meta.summary }}
          </p>

          <div class="flex flex-wrap gap-1.5 pt-1">
            <span
              v-for="tag in reviewCase.meta.tags"
              :key="tag"
              class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              #{{ tag }}
            </span>
          </div>
        </div>

        <!-- PR 概要・前提仕様・コミット履歴 (折りたたみ / テキスト補間で安全表示) -->
        <details
          open
          data-testid="review-commits-details"
          class="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40"
        >
          <summary class="px-4 py-3 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 cursor-pointer select-none">
            📋 PR 概要・前提仕様・コミット履歴を確認する
          </summary>
          <div class="px-4 pb-4 pt-1 border-t border-slate-200/70 dark:border-slate-800">
            <pre class="text-xs sm:text-sm font-sans text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed overflow-x-auto">{{ reviewCase.commitsMarkdown }}</pre>
          </div>
        </details>
      </section>

      <!-- モバイル向けファイル切替バー (< lg) -->
      <section class="lg:hidden bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <label
            for="mobile-diff-file-select"
            class="text-xs font-bold text-slate-700 dark:text-slate-200"
          >
            変更ファイル切替（{{ reviewCase.diffs.length }}件）
          </label>
          <span class="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            確認済 {{ reviewedFileIds.length }}/{{ reviewCase.diffs.length }}
          </span>
        </div>
        <select
          id="mobile-diff-file-select"
          v-model="selectedFileId"
          data-testid="mobile-diff-file-select"
          class="w-full px-3 py-2 rounded-xl text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
        >
          <option
            v-for="file in reviewCase.diffs"
            :key="file.id"
            :value="file.id"
          >
            {{ reviewedFileIds.includes(file.id) ? '✓ ' : '' }}{{ file.newPath || file.oldPath || file.fileName }} (+{{ file.additions }} / -{{ file.deletions }})
          </option>
        </select>
      </section>

      <!-- 2ペイン差分チェック UI -->
      <section class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div class="hidden lg:block lg:col-span-4 lg:sticky lg:top-20">
          <DiffFileList
            :files="reviewCase.diffs"
            :selected-file-id="selectedFileId"
            :reviewed-file-ids="reviewedFileIds"
            @select="handleSelectFile"
            @toggle-reviewed="handleToggleFileReviewed"
          />
        </div>

        <div class="lg:col-span-8 min-w-0">
          <DiffViewer
            :file="selectedFile"
            :is-reviewed="selectedFile ? reviewedFileIds.includes(selectedFile.id) : false"
            @toggle-reviewed="handleToggleFileReviewed"
          />
        </div>
      </section>

      <!-- レビュー指摘記述フォーム -->
      <section
        ref="reviewFormRef"
        data-testid="review-comment-section"
        class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-5 sm:p-6 space-y-4"
      >
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              レビュー指摘を記述する
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              どのファイル・処理にどのような問題やリスクがあり、どう修正すべきかを具体的に書いてください。
            </p>
          </div>

          <div
            v-if="isLoggedIn && hasLoadedQuota"
            data-testid="review-form-quota"
            class="text-xs px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 shrink-0"
          >
            残りAI採点枠: <span class="font-bold text-slate-900 dark:text-slate-100">{{ aiUsageRemaining }}</span> / {{ aiUsageLimit }} 回
          </div>
        </div>

        <form
          class="space-y-3"
          @submit.prevent="handleSubmitReview"
        >
          <div>
            <label
              for="review-comment-textarea"
              class="sr-only"
            >
              レビューコメント
            </label>
            <textarea
              id="review-comment-textarea"
              ref="textareaRef"
              v-model="reviewComment"
              data-testid="review-comment-textarea"
              rows="7"
              :maxlength="MAX_COMMENT_LENGTH"
              :disabled="isEvaluating"
              placeholder="例：&#10;1. server/api/login.post.ts: 既存の session_id Cookie をログイン時にそのまま再利用しており、セッション固定攻撃のリスクがあります。ログイン成功時に必ず新しいセッション ID を発行してください。&#10;2. ..."
              class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 disabled:opacity-60"
            />
            <div class="mt-1.5 flex items-center justify-between text-xs">
              <span
                v-if="isOverLimit"
                class="text-rose-600 dark:text-rose-400 font-semibold"
              >
                最大 {{ MAX_COMMENT_LENGTH.toLocaleString() }} 文字以内で入力してください。
              </span>
              <span
                v-else
                class="text-slate-400 dark:text-slate-500"
              >
                箇条書きでファイル名やリスクを明記すると精度の高いフィードバックが得られます。
              </span>
              <span
                data-testid="review-comment-counter"
                class="font-mono font-semibold"
                :class="isOverLimit ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'"
              >
                {{ reviewComment.length }} / {{ MAX_COMMENT_LENGTH }}
              </span>
            </div>
          </div>

          <!-- エラー表示 -->
          <div
            v-if="evaluationError"
            data-testid="review-evaluation-error"
            role="alert"
            class="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 text-xs sm:text-sm text-rose-700 dark:text-rose-300"
          >
            {{ evaluationError }}
          </div>

          <!-- 送信アクション（ログイン時 / 未ログイン時） -->
          <div
            v-if="isLoggedIn"
            class="flex flex-wrap items-center justify-between gap-3 pt-1"
          >
            <p class="text-xs text-slate-500 dark:text-slate-400">
              70点以上でクリア記録、70点未満は「要復習」へ自動登録されます。
            </p>
            <button
              type="submit"
              data-testid="review-submit-btn"
              :disabled="!canSubmit"
              class="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <span v-if="isEvaluating">AI が採点中...</span>
              <span v-else>AI にレビュー採点を依頼する</span>
            </button>
          </div>

          <div
            v-else
            data-testid="review-login-prompt"
            class="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div class="space-y-0.5">
              <p class="text-sm font-bold text-indigo-950 dark:text-indigo-100">
                AI 構造化採点を受けるにはログインが必要です
              </p>
              <p class="text-xs text-indigo-800/80 dark:text-indigo-300">
                アカウント登録（無料）で、スコア・見落とし指摘の解説・弱点復習リストの保存を利用できます。
              </p>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <NuxtLink
                to="/login"
                class="px-4 py-2 rounded-xl text-xs font-bold text-indigo-700 dark:text-indigo-200 bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-700 hover:bg-indigo-50 dark:hover:bg-slate-700 transition-colors"
              >
                ログイン
              </NuxtLink>
              <NuxtLink
                to="/register"
                class="px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
              >
                新規登録
              </NuxtLink>
            </div>
          </div>
        </form>
      </section>

      <!-- AI 構造化採点結果 -->
      <ReviewResultPanel
        v-if="evaluation"
        :evaluation="evaluation"
        :used-mock="usedMock"
        :remaining-quota="hasLoadedQuota ? aiUsageRemaining : null"
        :quota-limit="hasLoadedQuota ? aiUsageLimit : null"
        @retry="handleRetry"
      />
    </template>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { setResponseStatus } from 'h3'
import type { ReviewCaseDifficulty } from '~/types/review-case'
import DiffFileList from '~/components/review/DiffFileList.vue'
import DiffViewer from '~/components/review/DiffViewer.vue'
import ReviewResultPanel from '~/components/review/ReviewResultPanel.vue'
import { useAuth } from '~/composables/useAuth'
import { useReviewCases } from '~/composables/useReviewCases'
import { useReviewEvaluation } from '~/composables/useReviewEvaluation'
import { useAiQuota } from '~/composables/useAiQuota'
import { useUserProgress } from '~/composables/useUserProgress'
import { useUserMistakes } from '~/composables/useUserMistakes'
import { useUserBookmarks } from '~/composables/useUserBookmarks'

const MAX_COMMENT_LENGTH = 2000

const route = useRoute()
const { isLoggedIn } = useAuth()
const { getCaseById } = useReviewCases()
const {
  evaluation,
  isEvaluating,
  error: evaluationError,
  usedMock,
  evaluateReview,
  resetEvaluation,
} = useReviewEvaluation()
const {
  aiUsageLimit,
  aiUsageRemaining,
  hasLoadedQuota,
  fetchQuota,
} = useAiQuota()
const { isQuestionAnsweredCorrectly, syncProgress } = useUserProgress()
const { isUnresolvedMistake, syncMistakes } = useUserMistakes()
const { isBookmarked, toggleBookmark, syncBookmarks } = useUserBookmarks()

const caseId = computed(() => {
  const raw = route.params.id
  return Array.isArray(raw) ? (raw[0] ?? '') : String(raw ?? '')
})

const reviewCase = computed(() => getCaseById(caseId.value) ?? null)

// 存在しないケース ID の場合は SSR で HTTP 404 を返す（Soft 404 防止）
if (import.meta.server && !reviewCase.value) {
  const event = useRequestEvent()
  if (event) {
    setResponseStatus(event, 404)
  }
}

const selectedFileId = ref<string>(reviewCase.value?.diffs[0]?.id ?? '')
const reviewedFileIds = ref<string[]>([])
const reviewComment = ref('')
const reviewFormRef = ref<HTMLElement | null>(null)
const textareaRef = ref<HTMLTextAreaElement | null>(null)

watch(reviewCase, (nextCase) => {
  selectedFileId.value = nextCase?.diffs[0]?.id ?? ''
  reviewedFileIds.value = []
  reviewComment.value = ''
  resetEvaluation()
})

const selectedFile = computed(() => {
  if (!reviewCase.value) return null
  return reviewCase.value.diffs.find(d => d.id === selectedFileId.value) ?? reviewCase.value.diffs[0] ?? null
})

const isCleared = computed(() => {
  if (!reviewCase.value) return false
  return isQuestionAnsweredCorrectly(reviewCase.value.meta.numericId)
})

const isNeedReview = computed(() => {
  if (!reviewCase.value) return false
  return isUnresolvedMistake(reviewCase.value.meta.numericId)
})

const isCaseBookmarked = computed(() => {
  if (!reviewCase.value) return false
  return isBookmarked(reviewCase.value.meta.numericId)
})

const isOverLimit = computed(() => reviewComment.value.length > MAX_COMMENT_LENGTH)

const canSubmit = computed(() => {
  return Boolean(
    reviewCase.value
    && isLoggedIn.value
    && !isEvaluating.value
    && reviewComment.value.trim().length > 0
    && !isOverLimit.value,
  )
})

const handleSelectFile = (fileId: string) => {
  selectedFileId.value = fileId
}

const handleToggleFileReviewed = (fileId: string) => {
  if (reviewedFileIds.value.includes(fileId)) {
    reviewedFileIds.value = reviewedFileIds.value.filter(id => id !== fileId)
  }
  else {
    reviewedFileIds.value = [...reviewedFileIds.value, fileId]
  }
}

const handleToggleBookmark = async () => {
  if (!reviewCase.value || !isLoggedIn.value) return
  await toggleBookmark(reviewCase.value.meta.numericId)
}

const handleSubmitReview = async () => {
  if (!reviewCase.value || !canSubmit.value) return
  await evaluateReview(reviewCase.value.meta.id, reviewComment.value.trim())
}

const handleRetry = () => {
  textareaRef.value?.focus()
  reviewFormRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

const difficultyLabel = (difficulty: ReviewCaseDifficulty): string => {
  switch (difficulty) {
    case 'beginner':
      return '初級'
    case 'intermediate':
      return '中級'
    default:
      return '上級'
  }
}

const difficultyBadgeClass = (difficulty: ReviewCaseDifficulty): string => {
  switch (difficulty) {
    case 'beginner':
      return 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
    case 'intermediate':
      return 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60'
    default:
      return 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60'
  }
}

onMounted(async () => {
  if (isLoggedIn.value) {
    await Promise.allSettled([
      syncProgress(),
      syncMistakes(),
      syncBookmarks(),
      fetchQuota(),
    ])
  }
})

// SEO / OGP メタ設定
const config = useRuntimeConfig()
const appUrl = (config.public.appUrl || 'http://localhost:3000').replace(/\/+$/, '')

const seoTitle = computed(() => {
  if (!reviewCase.value) {
    return '演習ケースが見つかりません | CodeTutor'
  }
  return `${reviewCase.value.meta.title} | コードレビュー演習 | CodeTutor`
})

const seoDescription = computed(() => {
  if (!reviewCase.value) {
    return '指定されたコードレビュー演習ケースは見つかりませんでした。'
  }
  return reviewCase.value.meta.summary
})

const canonicalUrl = computed(() => {
  if (!reviewCase.value) {
    return `${appUrl}/reviews`
  }
  return `${appUrl}/reviews/${reviewCase.value.meta.id}`
})

useSeoMeta({
  title: seoTitle,
  description: seoDescription,
  ogTitle: seoTitle,
  ogDescription: seoDescription,
  ogType: 'article',
  ogUrl: canonicalUrl,
  ogImage: `${appUrl}/ogp.png`,
  twitterCard: 'summary_large_image',
  twitterTitle: seoTitle,
  twitterDescription: seoDescription,
  twitterImage: `${appUrl}/ogp.png`,
  robots: computed(() => (reviewCase.value ? undefined : 'noindex, nofollow')),
})

useHead({
  link: [
    { rel: 'canonical', href: canonicalUrl },
  ],
})
</script>
