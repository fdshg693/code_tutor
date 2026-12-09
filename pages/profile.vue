<template>
  <div class="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
    <!-- Header & Profile Summary -->
    <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 sm:p-8">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
            マイプロフィール
          </h1>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
            学習進捗の統計とアカウント設定
          </p>
        </div>
        <div class="flex items-center gap-2">
          <NuxtLink
            to="/"
            class="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 transition-colors"
          >
            ホーム
          </NuxtLink>
          <button
            class="px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors"
            @click="logout"
          >
            ログアウト
          </button>
        </div>
      </div>

      <div
        v-if="userProfile"
        class="grid grid-cols-1 md:grid-cols-3 gap-5"
      >
        <!-- User Info -->
        <div class="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 p-5 rounded-2xl">
          <div class="flex items-center gap-2 mb-3">
            <span class="text-base">👤</span>
            <h3 class="text-sm font-bold text-slate-800 dark:text-slate-100">
              ユーザー情報
            </h3>
          </div>
          <div class="space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <p><span class="font-medium text-slate-400 dark:text-slate-500">ユーザー名:</span> <span class="font-semibold text-slate-800 dark:text-slate-200">{{ userProfile.username }}</span></p>
            <p><span class="font-medium text-slate-400 dark:text-slate-500">メール:</span> <span class="font-semibold text-slate-800 dark:text-slate-200">{{ userProfile.email }}</span></p>
            <p><span class="font-medium text-slate-400 dark:text-slate-500">最終ログイン:</span> {{ formatDate(userProfile.loginAt) }}</p>
          </div>
        </div>

        <!-- Progress Stats -->
        <div class="bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 p-5 rounded-2xl">
          <div class="flex items-center gap-2 mb-3">
            <span class="text-base">📈</span>
            <h3 class="text-sm font-bold text-emerald-900 dark:text-emerald-200">
              進捗サマリー
            </h3>
          </div>
          <div class="space-y-1.5 text-xs text-emerald-800 dark:text-emerald-300">
            <p><span class="font-medium text-emerald-700 dark:text-emerald-400">総クリア数:</span> <span class="text-base font-extrabold text-emerald-900 dark:text-emerald-100">{{ totalCorrectAnswers }}</span> 件</p>
            <div class="flex items-center gap-2 pt-1 border-t border-emerald-200/60 dark:border-emerald-800/50 text-[11px]">
              <span>📌 ブックマーク: <b class="text-amber-800 dark:text-amber-300 font-bold">{{ bookmarkCount }}</b> 件</span>
              <span>⚠️ 要復習: <b class="text-rose-800 dark:text-rose-300 font-bold">{{ unresolvedCount }}</b> 件</span>
            </div>
            <p
              v-if="lastActivity"
              class="text-[11px] text-emerald-700 dark:text-emerald-400 pt-0.5"
            >
              最終活動: {{ formatDate(lastActivity) }}
            </p>
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/60 p-5 rounded-2xl">
          <div class="flex items-center gap-2 mb-3">
            <span class="text-base">⚡</span>
            <h3 class="text-sm font-bold text-indigo-900 dark:text-indigo-200">
              クイック操作
            </h3>
          </div>
          <div class="grid grid-cols-1 gap-2 text-xs">
            <button
              class="bg-white dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800/60 text-indigo-700 dark:text-indigo-300 font-semibold py-2 px-2.5 rounded-xl transition-colors"
              @click="toggleChart"
            >
              {{ showChart ? 'グラフ非表示' : '分析グラフを表示' }}
            </button>
            <button
              :disabled="isResetting"
              class="bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 font-medium py-2 px-2.5 rounded-xl transition-colors disabled:opacity-50"
              @click="resetProgress"
            >
              {{ isResetting ? '初期化中...' : '進捗リセット' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Progress Chart Component -->
    <ProgressChart
      :progress="progress"
      :show-chart="showChart"
      :genre-progress="genreProgress"
      :level-progress="levelProgress"
    />

    <!-- Progress Details -->
    <div
      v-if="progress"
      class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 sm:p-8"
    >
      <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 mb-5">
        ジャンル別学習進捗
      </h2>

      <!-- Genre Progress Grid -->
      <div
        v-if="Object.keys(genreProgress).length > 0"
        class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        <div
          v-for="(stats, genre) in genreProgress"
          :key="genre"
          class="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 p-4 rounded-xl"
        >
          <div class="flex items-center justify-between mb-2">
            <h4 class="font-bold text-sm text-slate-800 dark:text-slate-200">
              {{ genre }}
            </h4>
            <span class="text-xs font-bold text-indigo-600 dark:text-indigo-400">
              {{ stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0 }}%
            </span>
          </div>
          <div class="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mb-2">
            <div
              class="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full"
              :style="{ width: `${stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0}%` }"
            />
          </div>
          <p class="text-xs text-slate-500 dark:text-slate-400">
            クリア: {{ stats.correct }} / {{ stats.total }} 件
          </p>
        </div>
      </div>
      <p
        v-else
        class="text-xs text-slate-400 dark:text-slate-500"
      >
        まだジャンル別の学習データがありません。
      </p>
    </div>

    <!-- Learning History & Review Tabs -->
    <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 sm:p-8">
      <!-- Tab Navigation -->
      <div
        role="tablist"
        aria-label="学習履歴・復習リスト"
        class="flex flex-wrap items-center gap-2 pb-4 mb-5 border-b border-slate-200/80 dark:border-slate-800"
      >
        <button
          type="button"
          role="tab"
          data-testid="profile-tab-cleared"
          :aria-selected="activeTab === 'cleared'"
          class="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer"
          :class="[
            activeTab === 'cleared'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border border-emerald-200/80 dark:border-emerald-800/70 shadow-2xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800',
          ]"
          @click="activeTab = 'cleared'"
        >
          <span>✅ クリア履歴</span>
          <span
            data-testid="profile-tab-cleared-count"
            class="px-2 py-0.5 rounded-full text-xs font-semibold"
            :class="activeTab === 'cleared' ? 'bg-emerald-200/80 dark:bg-emerald-900/70 text-emerald-900 dark:text-emerald-100' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'"
          >
            {{ recentAnswers.length }}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          data-testid="profile-tab-bookmarks"
          :aria-selected="activeTab === 'bookmarks'"
          class="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer"
          :class="[
            activeTab === 'bookmarks'
              ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border border-amber-200/80 dark:border-amber-800/70 shadow-2xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800',
          ]"
          @click="activeTab = 'bookmarks'"
        >
          <span>📌 ブックマーク</span>
          <span
            data-testid="profile-tab-bookmarks-count"
            class="px-2 py-0.5 rounded-full text-xs font-semibold"
            :class="activeTab === 'bookmarks' ? 'bg-amber-200/80 dark:bg-amber-900/70 text-amber-900 dark:text-amber-100' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'"
          >
            {{ bookmarkedItems.length }}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          data-testid="profile-tab-mistakes"
          :aria-selected="activeTab === 'mistakes'"
          class="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer"
          :class="[
            activeTab === 'mistakes'
              ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 border border-rose-200/80 dark:border-rose-800/70 shadow-2xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800',
          ]"
          @click="activeTab = 'mistakes'"
        >
          <span>⚠️ 苦手・要復習</span>
          <span
            data-testid="profile-tab-mistakes-count"
            class="px-2 py-0.5 rounded-full text-xs font-semibold"
            :class="activeTab === 'mistakes' ? 'bg-rose-200/80 dark:bg-rose-900/70 text-rose-900 dark:text-rose-100' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'"
          >
            {{ unresolvedMistakeItems.length }}
          </span>
        </button>
      </div>

      <!-- Tab Panel 1: クリア履歴 -->
      <div
        v-if="activeTab === 'cleared'"
        role="tabpanel"
        data-testid="profile-panel-cleared"
      >
        <div
          v-if="recentAnswers.length > 0"
          class="space-y-2"
        >
          <div
            v-for="answer in recentAnswers"
            :key="`${answer.questionId}-${answer.answeredAt}`"
            data-testid="profile-cleared-item"
            class="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/80 rounded-xl gap-2 text-xs"
          >
            <div class="flex flex-wrap items-center gap-2 min-w-0">
              <span class="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold text-[10px] shrink-0">✓</span>
              <span class="font-bold font-mono text-slate-500 dark:text-slate-400 shrink-0">#{{ answer.questionId }}</span>
              <NuxtLink
                v-if="answer.caseSlug"
                :to="`/reviews/${answer.caseSlug}`"
                data-testid="profile-cleared-link"
                class="font-semibold text-indigo-700 dark:text-indigo-300 hover:underline truncate"
              >
                {{ answer.title }}
              </NuxtLink>
              <span
                v-else
                class="font-semibold text-slate-800 dark:text-slate-100 truncate"
              >
                {{ answer.title }}
              </span>
              <span
                v-if="answer.level"
                class="px-1.5 py-0.5 rounded text-[11px] font-semibold border shrink-0"
                :class="getDifficultyStyle(answer.level)"
              >
                {{ getDifficultyLabel(answer.level) }}
              </span>
              <span
                v-if="answer.genre"
                class="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-medium shrink-0"
              >{{ answer.genre }}</span>
              <span
                v-if="answer.subgenre"
                class="text-slate-500 dark:text-slate-400 shrink-0"
              >/ {{ answer.subgenre }}</span>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <span class="text-slate-400 dark:text-slate-500 font-mono">{{ formatDate(answer.answeredAt) }}</span>
            </div>
          </div>
        </div>
        <div
          v-else
          data-testid="profile-empty-cleared"
          class="text-center py-10 text-xs text-slate-500 dark:text-slate-400"
        >
          <p class="text-2xl mb-2">
            🌱
          </p>
          <p class="font-semibold text-slate-700 dark:text-slate-200 mb-1">
            まだクリア履歴がありません
          </p>
          <p class="mb-3">
            コードレビュー演習で合格（70点以上）したケースがここに記録されます。
          </p>
          <NuxtLink
            to="/reviews"
            class="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
          >
            演習ケースに挑戦する →
          </NuxtLink>
        </div>
      </div>

      <!-- Tab Panel 2: ブックマーク -->
      <div
        v-else-if="activeTab === 'bookmarks'"
        role="tabpanel"
        data-testid="profile-panel-bookmarks"
      >
        <div
          v-if="bookmarkedItems.length > 0"
          class="space-y-2"
        >
          <div
            v-for="item in bookmarkedItems"
            :key="item.questionId"
            data-testid="profile-bookmark-item"
            class="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/80 rounded-xl gap-2 text-xs"
          >
            <div class="flex flex-wrap items-center gap-2 min-w-0">
              <span class="w-5 h-5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center text-[11px] shrink-0">⭐</span>
              <span class="font-bold font-mono text-slate-500 dark:text-slate-400 shrink-0">#{{ item.questionId }}</span>
              <NuxtLink
                v-if="item.caseSlug"
                :to="`/reviews/${item.caseSlug}`"
                data-testid="profile-bookmark-link"
                class="font-semibold text-indigo-700 dark:text-indigo-300 hover:underline truncate"
              >
                {{ item.title }}
              </NuxtLink>
              <span
                v-else
                class="font-semibold text-slate-800 dark:text-slate-100 truncate"
              >
                {{ item.title }}
              </span>
              <span
                v-if="item.level"
                class="px-1.5 py-0.5 rounded text-[11px] font-semibold border shrink-0"
                :class="getDifficultyStyle(item.level)"
              >
                {{ getDifficultyLabel(item.level) }}
              </span>
              <span
                v-if="item.genre"
                class="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-medium shrink-0"
              >{{ item.genre }}</span>
              <span
                v-if="item.subgenre"
                class="text-slate-500 dark:text-slate-400 shrink-0"
              >/ {{ item.subgenre }}</span>
            </div>
          </div>
        </div>
        <div
          v-else
          data-testid="profile-empty-bookmarks"
          class="text-center py-10 text-xs text-slate-500 dark:text-slate-400"
        >
          <p class="text-2xl mb-2">
            📌
          </p>
          <p class="font-semibold text-slate-700 dark:text-slate-200 mb-1">
            まだブックマークはありません
          </p>
          <p>あとで復習したいケースをブックマークするとここに表示されます。</p>
        </div>
      </div>

      <!-- Tab Panel 3: 苦手・要復習 -->
      <div
        v-else
        role="tabpanel"
        data-testid="profile-panel-mistakes"
      >
        <div
          v-if="unresolvedMistakeItems.length > 0"
          class="space-y-2"
        >
          <div
            v-for="item in unresolvedMistakeItems"
            :key="item.questionId"
            data-testid="profile-mistake-item"
            class="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/80 rounded-xl gap-2 text-xs"
          >
            <div class="flex flex-wrap items-center gap-2 min-w-0">
              <span class="w-5 h-5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 flex items-center justify-center text-[11px] shrink-0">⚠️</span>
              <span class="font-bold font-mono text-slate-500 dark:text-slate-400 shrink-0">#{{ item.questionId }}</span>
              <NuxtLink
                v-if="item.caseSlug"
                :to="`/reviews/${item.caseSlug}`"
                data-testid="profile-mistake-link"
                class="font-semibold text-indigo-700 dark:text-indigo-300 hover:underline truncate"
              >
                {{ item.title }}
              </NuxtLink>
              <span
                v-else
                class="font-semibold text-slate-800 dark:text-slate-100 truncate"
              >
                {{ item.title }}
              </span>
              <span
                v-if="item.level"
                class="px-1.5 py-0.5 rounded text-[11px] font-semibold border shrink-0"
                :class="getDifficultyStyle(item.level)"
              >
                {{ getDifficultyLabel(item.level) }}
              </span>
              <span
                v-if="item.genre"
                class="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-medium shrink-0"
              >{{ item.genre }}</span>
              <span
                v-if="item.subgenre"
                class="text-slate-500 dark:text-slate-400 shrink-0"
              >/ {{ item.subgenre }}</span>
            </div>
            <div class="flex items-center gap-2.5 shrink-0">
              <span class="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-bold text-[11px]">
                失敗 {{ item.mistakeCount }}回
              </span>
              <span class="text-slate-400 dark:text-slate-500 font-mono">{{ formatDate(item.lastFailedAt) }}</span>
            </div>
          </div>
        </div>
        <div
          v-else
          data-testid="profile-empty-mistakes"
          class="text-center py-10 text-xs text-slate-500 dark:text-slate-400"
        >
          <p class="text-2xl mb-2">
            🎉
          </p>
          <p class="font-semibold text-slate-700 dark:text-slate-200 mb-1">
            要復習の項目はありません！
          </p>
          <p>素晴らしい！間違えた項目はすべて克服されたか、まだ未克服の記録がありません。</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '~/composables/useAuth'
import { useUserProgress } from '~/composables/useUserProgress'
import { useUserBookmarks } from '~/composables/useUserBookmarks'
import { useUserMistakes } from '~/composables/useUserMistakes'
import { useReviewCases } from '~/composables/useReviewCases'
import ProgressChart from '~/components/ProgressChart.vue'

const router = useRouter()
const { userProfile, logout: authLogout, checkAuth } = useAuth()
const { progress, totalCorrectAnswers, lastActivity, getProgressByGenre, getProgressByLevel, clearProgress } = useUserProgress()
const { bookmarkedQuestionIds, bookmarkCount, syncBookmarks, resetBookmarksState } = useUserBookmarks()
const { unresolvedMistakes, unresolvedCount, syncMistakes, resetMistakesState } = useUserMistakes()
const { getCaseByNumericId } = useReviewCases()

const isResetting = ref(false)
const showChart = ref(false)
const activeTab = ref<'cleared' | 'bookmarks' | 'mistakes'>('cleared')

// Check authentication status and redirect if not logged in
onMounted(async () => {
  const isAuthenticated = await checkAuth()
  if (!isAuthenticated) {
    await router.push('/login')
  }
  else {
    await Promise.all([
      syncBookmarks(),
      syncMistakes(),
    ])
  }
})

const genreProgress = computed(() => getProgressByGenre())
const levelProgress = computed(() => getProgressByLevel())

const resolveItemMeta = (
  questionId: number,
  meta?: { genre?: string, subgenre?: string, level?: number },
) => {
  const numId = Number(questionId)
  const reviewCase = getCaseByNumericId(numId)
  return {
    questionId: numId,
    caseSlug: reviewCase?.meta.id ?? null,
    title: reviewCase?.meta.title ?? `問題 #${numId}`,
    genre: meta?.genre ?? reviewCase?.meta.category,
    subgenre: meta?.subgenre,
    level: meta?.level ?? reviewCase?.meta.difficultyLevel,
  }
}

const recentAnswers = computed(() => {
  if (!progress.value) return []
  return [...progress.value.correctAnswers]
    .sort((a, b) => new Date(b.answeredAt).getTime() - new Date(a.answeredAt).getTime())
    .slice(0, 10)
    .map(answer => ({
      ...resolveItemMeta(answer.questionId, {
        genre: answer.genre,
        subgenre: answer.subgenre,
        level: answer.level,
      }),
      answeredAt: answer.answeredAt,
    }))
})

const bookmarkedItems = computed(() => {
  return bookmarkedQuestionIds.value.map(id => resolveItemMeta(id))
})

const unresolvedMistakeItems = computed(() => {
  return [...unresolvedMistakes.value]
    .sort((a, b) => new Date(b.lastFailedAt).getTime() - new Date(a.lastFailedAt).getTime())
    .map(mistake => ({
      ...resolveItemMeta(mistake.questionId, {
        genre: mistake.genre,
        subgenre: mistake.subgenre,
        level: mistake.level,
      }),
      mistakeCount: mistake.mistakeCount,
      lastFailedAt: mistake.lastFailedAt,
    }))
})

const getDifficultyLabel = (level?: number) => {
  const lvl = level || 1
  if (lvl <= 1) return '初級'
  if (lvl === 2) return '中級'
  return '上級'
}

const getDifficultyStyle = (level?: number) => {
  const lvl = level || 1
  if (lvl <= 1) return 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
  if (lvl === 2) return 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60'
  return 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60'
}

const formatDate = (dateString?: string | null) => {
  if (!dateString) return '-'
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return '-'
  return date.toLocaleString('ja-JP', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const resetProgress = async () => {
  if (!confirm('本当に学習進捗をリセットしますか？この操作は取り消せません。')) {
    return
  }

  isResetting.value = true
  try {
    const success = await clearProgress()
    if (success) {
      resetBookmarksState()
      resetMistakesState()
      alert('学習進捗および復習データがリセットされました。')
    }
    else {
      alert('進捗のリセットに失敗しました。もう一度お試しください。')
    }
  }
  catch (error) {
    console.error('Reset error:', error)
    alert('進捗のリセット中にエラーが発生しました。')
  }
  finally {
    isResetting.value = false
  }
}

const logout = async () => {
  await authLogout()
  await router.push('/login')
}

const toggleChart = () => {
  showChart.value = !showChart.value
}
</script>

<style scoped>
/* Additional styles if needed */
</style>
