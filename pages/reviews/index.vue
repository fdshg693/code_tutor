<template>
  <main class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
    <!-- ヘッダー -->
    <section class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-6 sm:p-8">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div class="space-y-2 max-w-2xl">
          <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60">
            PR レビュー演習
          </span>
          <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            コードレビュー演習ケース一覧
          </h1>
          <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            AI コーディングエージェントや実務のプルリクエストに潜むバグ・セキュリティ脆弱性・設計上の欠陥を差分から見抜き、指摘力を鍛えましょう。
          </p>
        </div>

        <div class="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 shrink-0">
          <span class="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-semibold text-slate-700 dark:text-slate-200">
            全 {{ cases.length }} ケース
          </span>
          <span
            v-if="isLoggedIn"
            class="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 font-semibold text-emerald-700 dark:text-emerald-300"
          >
            クリア済 {{ clearedCaseCount }} / {{ cases.length }}
          </span>
          <span
            v-else-if="guestTrialCaseCount > 0"
            data-testid="review-list-guest-count"
            class="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 font-semibold text-emerald-700 dark:text-emerald-300"
          >
            ログイン不要で {{ guestTrialCaseCount }} ケース体験可
          </span>
        </div>
      </div>

      <!-- フィルタバー -->
      <div class="mt-6 pt-5 border-t border-slate-200/80 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label
            for="review-filter-category"
            class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
          >
            カテゴリ
          </label>
          <select
            id="review-filter-category"
            v-model="selectedCategory"
            data-testid="review-filter-category"
            class="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          >
            <option value="">
              すべてのカテゴリ
            </option>
            <option
              v-for="category in categories"
              :key="category"
              :value="category"
            >
              {{ formatCategoryLabel(category) }}
            </option>
          </select>
        </div>

        <div>
          <label
            for="review-filter-difficulty"
            class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
          >
            難易度
          </label>
          <select
            id="review-filter-difficulty"
            v-model="selectedDifficulty"
            data-testid="review-filter-difficulty"
            class="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          >
            <option value="">
              すべての難易度
            </option>
            <option value="beginner">
              初級
            </option>
            <option value="intermediate">
              中級
            </option>
            <option value="advanced">
              上級
            </option>
          </select>
        </div>

        <div>
          <label
            for="review-filter-query"
            class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
          >
            キーワード検索
          </label>
          <input
            id="review-filter-query"
            v-model="searchQuery"
            data-testid="review-filter-query"
            type="search"
            placeholder="タイトル・タグ・PR名で絞り込み..."
            class="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          >
        </div>
      </div>
    </section>

    <!-- ケース一覧 -->
    <section
      v-if="filteredCases.length > 0"
      data-testid="review-case-list"
      class="grid grid-cols-1 md:grid-cols-2 gap-4"
    >
      <NuxtLink
        v-for="reviewCase in filteredCases"
        :key="reviewCase.meta.id"
        :to="`/reviews/${reviewCase.meta.id}`"
        data-testid="review-case-card"
        class="group flex flex-col justify-between p-5 sm:p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 hover:shadow-md transition-all"
      >
        <div class="space-y-3">
          <!-- ステータス & 難易度バッジ -->
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <span
                class="px-2 py-0.5 rounded-md text-[11px] font-bold border"
                :class="difficultyBadgeClass(reviewCase.meta.difficulty)"
              >
                {{ difficultyLabel(reviewCase.meta.difficulty) }}
              </span>
              <span class="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300">
                {{ formatCategoryLabel(reviewCase.meta.category) }}
              </span>
              <span class="px-2 py-0.5 rounded-md text-[11px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {{ reviewCase.meta.language }}
              </span>
            </div>

            <!-- 学習状態 / ゲスト体験バッジ -->
            <div class="flex items-center gap-1.5">
              <template v-if="isLoggedIn">
                <span
                  v-if="isQuestionAnsweredCorrectly(reviewCase.meta.numericId)"
                  data-testid="case-badge-cleared"
                  class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300"
                >
                  ✓ クリア済
                </span>
                <span
                  v-else-if="isUnresolvedMistake(reviewCase.meta.numericId)"
                  data-testid="case-badge-mistake"
                  class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300"
                >
                  ⚠️ 要復習
                </span>
                <span
                  v-if="isBookmarked(reviewCase.meta.numericId)"
                  data-testid="case-badge-bookmarked"
                  class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                >
                  ⭐
                </span>
              </template>
              <template v-else>
                <span
                  v-if="reviewCase.meta.guestTrial"
                  data-testid="case-badge-guest-trial"
                  class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300"
                >
                  ログイン不要で体験可
                </span>
                <span
                  v-else
                  data-testid="case-badge-auth-required"
                  class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  🔒 無料登録で閲覧可
                </span>
              </template>
            </div>
          </div>

          <!-- タイトル・概要 -->
          <div class="space-y-1.5">
            <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors leading-snug">
              {{ reviewCase.meta.title }}
            </h2>
            <p class="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
              PR: {{ reviewCase.meta.prTitle }}
            </p>
            <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
              {{ reviewCase.meta.summary }}
            </p>
          </div>
        </div>

        <!-- フッターメタ情報 -->
        <div class="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div class="flex flex-wrap items-center gap-2">
            <span>📄 {{ reviewCase.diffs.length }}ファイル</span>
            <span>•</span>
            <span>⏱️ 約{{ reviewCase.meta.estimatedMinutes }}分</span>
            <span>•</span>
            <span>🤖 {{ reviewCase.meta.authorAgent }}</span>
          </div>
          <span class="font-bold text-indigo-600 dark:text-indigo-400 group-hover:translate-x-0.5 transition-transform">
            レビューする →
          </span>
        </div>
      </NuxtLink>
    </section>

    <!-- 絞り込み結果0件 -->
    <section
      v-else
      data-testid="review-case-empty"
      class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-10 text-center space-y-3"
    >
      <p class="text-2xl">
        🔎
      </p>
      <p class="text-sm font-bold text-slate-800 dark:text-slate-200">
        条件に一致する演習ケースがありません
      </p>
      <p class="text-xs text-slate-500 dark:text-slate-400">
        フィルタ条件を変更するか、リセットして全ケースを表示してください。
      </p>
      <button
        type="button"
        class="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors cursor-pointer"
        @click="resetFilters"
      >
        フィルタをリセット
      </button>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { ReviewCaseDifficulty } from '~/types/review-case'
import { useAuth } from '~/composables/useAuth'
import { useReviewCases } from '~/composables/useReviewCases'
import { useUserProgress } from '~/composables/useUserProgress'
import { useUserMistakes } from '~/composables/useUserMistakes'
import { useUserBookmarks } from '~/composables/useUserBookmarks'

const { isLoggedIn } = useAuth()
const { cases, categories, filterCases } = useReviewCases()
const { isQuestionAnsweredCorrectly, syncProgress } = useUserProgress()
const { isUnresolvedMistake, syncMistakes } = useUserMistakes()
const { isBookmarked, syncBookmarks } = useUserBookmarks()

const selectedCategory = ref('')
const selectedDifficulty = ref<ReviewCaseDifficulty | ''>('')
const searchQuery = ref('')

const filteredCases = computed(() => {
  return filterCases({
    category: selectedCategory.value || undefined,
    difficulty: selectedDifficulty.value || undefined,
    query: searchQuery.value || undefined,
  })
})

const clearedCaseCount = computed(() => {
  return cases.filter(c => isQuestionAnsweredCorrectly(c.meta.numericId)).length
})

const guestTrialCaseCount = computed(() => {
  return cases.filter(c => c.meta.guestTrial).length
})

const resetFilters = () => {
  selectedCategory.value = ''
  selectedDifficulty.value = ''
  searchQuery.value = ''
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

const formatCategoryLabel = (category: string): string => {
  const map: Record<string, string> = {
    security: 'セキュリティ',
    bug: 'バグ・エッジケース',
    concurrency: '競合・非同期',
    performance: 'パフォーマンス・DB',
    architecture: '設計・整合性',
    frontend: 'フロントエンド',
  }
  return map[category.toLowerCase()] ?? category
}

onMounted(async () => {
  if (isLoggedIn.value) {
    await Promise.allSettled([
      syncProgress(),
      syncMistakes(),
      syncBookmarks(),
    ])
  }
})

const config = useRuntimeConfig()
const appUrl = (config.public.appUrl || 'http://localhost:3000').replace(/\/+$/, '')

const pageTitle = 'コードレビュー演習ケース一覧 | CodeTutor'
const pageDescription = 'AI生成コードや実務のプルリクエストに潜む不具合・セキュリティ脆弱性・設計課題を差分から見抜く実践型コードレビュー演習一覧。'

useSeoMeta({
  title: pageTitle,
  description: pageDescription,
  ogTitle: pageTitle,
  ogDescription: pageDescription,
  ogType: 'website',
  ogUrl: `${appUrl}/reviews`,
  ogImage: `${appUrl}/ogp.png`,
  twitterCard: 'summary_large_image',
  twitterTitle: pageTitle,
  twitterDescription: pageDescription,
  twitterImage: `${appUrl}/ogp.png`,
})

useHead({
  link: [
    { rel: 'canonical', href: `${appUrl}/reviews` },
  ],
})
</script>
