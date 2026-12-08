<template>
  <div class="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
    <!-- Top Bar: Navigation Breadcrumb -->
    <div class="flex items-center justify-between gap-3">
      <NuxtLink
        to="/"
        class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 shadow-2xs hover:text-indigo-600 dark:hover:text-indigo-400 transition-all group"
      >
        <svg
          class="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M15 19l-7-7 7-7"
          />
        </svg>
        <span>問題一覧へ戻る</span>
      </NuxtLink>

      <div class="flex items-center gap-2">
        <NuxtLink
          to="/profile"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 shadow-2xs transition-colors"
        >
          <span>👤</span>
          <span>マイプロフィール</span>
        </NuxtLink>
      </div>
    </div>

    <!-- 1. Hero & 復習統計ダッシュボード -->
    <section class="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-3xl text-white p-6 sm:p-8 shadow-xl">
      <div class="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-400/30 mb-3 backdrop-blur-xs">
            <span>📝</span>
            弱点克服 & ブックマーク復習ラウンジ
          </span>
          <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-2">
            苦手をつぶして、確実に身につける。
          </h1>
          <p class="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
            間違えた問題やストックしたブックマークを集中特訓。反復演習でSQLスキルを定着させましょう。
          </p>
        </div>

        <!-- 統計サマリーグリッド -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:w-auto shrink-0">
          <!-- ブックマーク数 -->
          <div class="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3.5 text-center min-w-[100px]">
            <div class="text-xl font-extrabold text-amber-300">
              {{ bookmarkedQuestions.length }}
            </div>
            <div class="text-[11px] text-slate-300 mt-0.5">
              📌 ブックマーク
            </div>
          </div>

          <!-- 未克服（要復習）数 -->
          <div class="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3.5 text-center min-w-[100px]">
            <div class="text-xl font-extrabold text-rose-300">
              {{ unresolvedQuestions.length }}
            </div>
            <div class="text-[11px] text-slate-300 mt-0.5">
              ⚠️ 要復習
            </div>
          </div>

          <!-- 克服済み数 -->
          <div class="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3.5 text-center min-w-[100px]">
            <div class="text-xl font-extrabold text-emerald-300">
              {{ resolvedQuestions.length }}
            </div>
            <div class="text-[11px] text-slate-300 mt-0.5">
              ✅ 克服済み
            </div>
          </div>

          <!-- 克服率 -->
          <div class="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3.5 text-center min-w-[100px]">
            <div class="text-xl font-extrabold text-indigo-300">
              {{ resolutionRate }}%
            </div>
            <div class="text-[11px] text-slate-300 mt-0.5">
              🎯 克服率
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 2. 特訓演習モード (Practice Mode) がアクティブな場合 -->
    <div
      v-if="isPracticeMode"
      class="space-y-4"
    >
      <!-- 2a. 特訓完走クリア演出 -->
      <div
        v-if="isPracticeCompleted"
        data-testid="practice-completed-banner"
        class="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200 dark:border-emerald-800/70 shadow-sm p-8 sm:p-10 text-center space-y-5"
      >
        <div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-3xl shadow-xs">
          🎉
        </div>
        <div class="space-y-2">
          <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            {{ practiceModeType === 'mistakes' ? 'すべての弱点問題を克服しました！' : 'ブックマーク特訓を完走しました！' }}
          </h2>
          <p class="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            今回の特訓で
            <span class="font-bold text-emerald-600 dark:text-emerald-400">{{ practiceSessionSolvedCount }}問</span>
            をクリアしました。お疲れさまでした！
          </p>
        </div>

        <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            v-if="practiceModeType === 'bookmarks' && bookmarkedQuestions.length > 0"
            type="button"
            class="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-amber-800 dark:text-amber-200 bg-amber-100 dark:bg-amber-950/60 hover:bg-amber-200 dark:hover:bg-amber-900/60 transition-colors"
            @click="startPractice('bookmarks')"
          >
            <span>⭐</span>
            <span>もう一度シャッフル特訓する</span>
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
            @click="exitPracticeMode"
          >
            <span>復習一覧へ戻る</span>
          </button>
        </div>
      </div>

      <!-- 2b. 演習ワークスペース -->
      <SqlWorkspace
        v-else
        :controller="controller"
        :index="0"
        :questions-length="practiceRemainingCount"
        :hide-navigation="true"
        :current-question="currentPracticeQuestion"
      >
        <template #header-extra>
          <div class="space-y-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-2.5">
                <span
                  class="inline-flex items-center justify-center w-8 h-8 rounded-lg text-sm font-bold"
                  :class="practiceModeType === 'mistakes' ? 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300' : 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'"
                >
                  {{ practiceModeType === 'mistakes' ? '🎯' : '⭐' }}
                </span>
                <div>
                  <h2 class="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
                    {{ practiceModeType === 'mistakes' ? '弱点克服集中特訓モード' : 'ブックマーク集中特訓モード' }}
                  </h2>
                  <p class="text-xs text-slate-500 dark:text-slate-400">
                    残り問題:
                    <span
                      data-testid="practice-remaining-count"
                      class="font-bold text-indigo-600 dark:text-indigo-400"
                    >{{ practiceRemainingCount }}問</span>
                    <span
                      v-if="practiceSessionSolvedCount > 0"
                      class="ml-2 text-emerald-600 dark:text-emerald-400 font-semibold"
                    >
                      （今回クリア: {{ practiceSessionSolvedCount }}問）
                    </span>
                  </p>
                </div>
              </div>

              <div class="flex items-center gap-2">
                <button
                  type="button"
                  class="px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors"
                  @click="exitPracticeMode"
                >
                  一覧に戻る
                </button>
                <button
                  data-testid="next-practice-btn"
                  :disabled="!hasNextPracticeQuestion"
                  type="button"
                  class="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  @click="nextPracticeQuestion"
                >
                  <span>次の問題を出題 ➔</span>
                </button>
              </div>
            </div>

            <!-- 正解時の次問誘導バナー -->
            <div
              v-if="controller.isCorrect.value === true && hasNextPracticeQuestion"
              data-testid="practice-correct-next-banner"
              class="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60"
            >
              <span class="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300">
                {{ practiceModeType === 'mistakes' ? '🎉 正解！この弱点を克服しました！次の未克服問題へ進みましょう。' : '🎉 正解！次のブックマーク問題へ進みましょう。' }}
              </span>
              <button
                type="button"
                class="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shrink-0"
                @click="nextPracticeQuestion"
              >
                <span>次の問題へ進む ➔</span>
              </button>
            </div>
          </div>
        </template>
      </SqlWorkspace>
    </div>

    <!-- 3. 通常の一覧ブラウジングモード -->
    <div
      v-else
      class="space-y-6"
    >
      <!-- クイック特訓アクションバー -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <!-- 弱点克服シャッフル演習ボタン -->
        <button
          :disabled="unresolvedQuestions.length === 0"
          class="group p-5 rounded-2xl border text-left transition-all duration-200 flex items-center justify-between gap-4"
          :class="[
            unresolvedQuestions.length > 0
              ? 'bg-gradient-to-r from-rose-50 to-orange-50 dark:from-rose-950/30 dark:to-orange-950/30 border-rose-200 dark:border-rose-900/50 hover:border-rose-300 dark:hover:border-rose-800 hover:shadow-md cursor-pointer'
              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 opacity-60 cursor-not-allowed',
          ]"
          @click="startPractice('mistakes')"
        >
          <div class="flex items-center gap-3.5">
            <div class="w-11 h-11 rounded-2xl bg-rose-500 text-white flex items-center justify-center text-xl shadow-xs group-hover:scale-105 transition-transform">
              🎯
            </div>
            <div>
              <h3 class="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-200 group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">
                弱点克服シャッフル特訓
              </h3>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {{
                  unresolvedQuestions.length > 0
                    ? `未克服の ${unresolvedQuestions.length} 問からランダムに連続出題`
                    : '未克服の問題はありません'
                }}
              </p>
            </div>
          </div>
          <span
            v-if="unresolvedQuestions.length > 0"
            class="text-rose-600 dark:text-rose-400 font-bold text-xs shrink-0 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform"
          >
            スタート ➔
          </span>
        </button>

        <!-- ブックマーク一括演習ボタン -->
        <button
          :disabled="bookmarkedQuestions.length === 0"
          class="group p-5 rounded-2xl border text-left transition-all duration-200 flex items-center justify-between gap-4"
          :class="[
            bookmarkedQuestions.length > 0
              ? 'bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-950/30 dark:to-yellow-950/30 border-amber-200 dark:border-amber-900/50 hover:border-amber-300 dark:hover:border-amber-800 hover:shadow-md cursor-pointer'
              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 opacity-60 cursor-not-allowed',
          ]"
          @click="startPractice('bookmarks')"
        >
          <div class="flex items-center gap-3.5">
            <div class="w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center text-xl shadow-xs group-hover:scale-105 transition-transform">
              ⭐
            </div>
            <div>
              <h3 class="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-200 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                ブックマーク集中特訓
              </h3>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {{
                  bookmarkedQuestions.length > 0
                    ? `保存した ${bookmarkedQuestions.length} 問からランダムに連続出題`
                    : 'ブックマークされた問題はありません'
                }}
              </p>
            </div>
          </div>
          <span
            v-if="bookmarkedQuestions.length > 0"
            class="text-amber-600 dark:text-amber-400 font-bold text-xs shrink-0 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform"
          >
            スタート ➔
          </span>
        </button>
      </div>

      <!-- タブメニュー -->
      <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-2 shadow-2xs flex flex-wrap gap-2">
        <button
          type="button"
          class="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2"
          :class="[
            activeTab === 'unresolved'
              ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 shadow-2xs border border-rose-200/80 dark:border-rose-900/60'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800',
          ]"
          @click="activeTab = 'unresolved'"
        >
          <span>⚠️ 要復習・苦手問題</span>
          <span
            class="px-2 py-0.5 rounded-full text-xs font-semibold"
            :class="activeTab === 'unresolved' ? 'bg-rose-200 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'"
          >
            {{ unresolvedQuestions.length }}
          </span>
        </button>

        <button
          type="button"
          class="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2"
          :class="[
            activeTab === 'bookmarks'
              ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 shadow-2xs border border-amber-200/80 dark:border-amber-900/60'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800',
          ]"
          @click="activeTab = 'bookmarks'"
        >
          <span>📌 ブックマーク</span>
          <span
            class="px-2 py-0.5 rounded-full text-xs font-semibold"
            :class="activeTab === 'bookmarks' ? 'bg-amber-200 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'"
          >
            {{ bookmarkedQuestions.length }}
          </span>
        </button>

        <button
          type="button"
          class="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2"
          :class="[
            activeTab === 'resolved'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 shadow-2xs border border-emerald-200/80 dark:border-emerald-900/60'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800',
          ]"
          @click="activeTab = 'resolved'"
        >
          <span>✅ 克服済み</span>
          <span
            class="px-2 py-0.5 rounded-full text-xs font-semibold"
            :class="activeTab === 'resolved' ? 'bg-emerald-200 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-200' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'"
          >
            {{ resolvedQuestions.length }}
          </span>
        </button>
      </div>

      <!-- 問題リストグリッド -->
      <div
        v-if="currentDisplayList.length > 0"
        class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        <div
          v-for="q in currentDisplayList"
          :key="q.id"
          class="flex flex-col gap-1.5"
        >
          <QuestionCard
            :question="q"
            :is-completed="isQuestionAnsweredCorrectly(Number(q.id))"
            class="flex-1"
          />
          <div class="flex items-center justify-between px-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span class="inline-flex items-center gap-1 font-medium">
              <span class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                {{ q.genre || 'SQL' }}
              </span>
            </span>
            <span
              v-if="getMistakeInfo(Number(q.id))"
              class="inline-flex items-center gap-1 font-semibold"
              :class="getMistakeInfo(Number(q.id))?.isResolved ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'"
            >
              <span>{{ getMistakeInfo(Number(q.id))?.isResolved ? '✅ 克服済み' : '⚠️ 要復習' }}</span>
              <span>・失敗 {{ getMistakeInfo(Number(q.id))?.mistakeCount }}回</span>
            </span>
          </div>
        </div>
      </div>

      <!-- リストが空の場合の表示 -->
      <div
        v-else
        class="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs p-8"
      >
        <div class="text-4xl mb-3">
          {{ activeTab === 'unresolved' ? '🎉' : activeTab === 'bookmarks' ? '📌' : '🌱' }}
        </div>
        <h3 class="text-base font-bold text-slate-800 dark:text-slate-100">
          {{
            activeTab === 'unresolved'
              ? '要復習の問題はありません！'
              : activeTab === 'bookmarks'
                ? 'ブックマークされた問題はありません'
                : '克服済みの問題はまだありません'
          }}
        </h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
          {{
            activeTab === 'unresolved'
              ? '素晴らしい！間違えた問題はすべて克服されたか、まだ不正解の問題がありません。'
              : activeTab === 'bookmarks'
                ? '問題一覧や演習画面の「⭐」アイコンをクリックすると、ここにお気に入りをストックできます。'
                : '不正解になった問題をもう一度解いて正解すると、克服済みとしてここに記録されます。'
          }}
        </p>
        <NuxtLink
          to="/"
          class="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-xl transition-colors"
        >
          問題一覧を見る ➔
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useSqlQuiz } from '~/composables/useSqlQuiz'
import { useSqlDb } from '~/composables/useSqlDb'
import { useUserProgress } from '~/composables/useUserProgress'
import { useUserBookmarks } from '~/composables/useUserBookmarks'
import { useUserMistakes } from '~/composables/useUserMistakes'
import type { UserMistakeItem } from '~/composables/useUserMistakes'
import { useSqlQuestionController } from '~/composables/useSqlQuestionController'
import QuestionCard from '~/components/ui/QuestionCard.vue'
import SqlWorkspace from '~/components/sql/SqlWorkspace.vue'
import type { SqlQuestion } from '~/types/data'

// Composables
const route = useRoute()
const { questions, loadQuestions } = useSqlQuiz()
const { loadDatabases } = useSqlDb()
const { isQuestionAnsweredCorrectly, syncProgress } = useUserProgress()
const { bookmarkedQuestionIds, syncBookmarks } = useUserBookmarks()
const { mistakes, unresolvedMistakes, resolvedMistakes, resolutionRate, syncMistakes } = useUserMistakes()
const controller = useSqlQuestionController()

// UI 状態
const activeTab = ref<'unresolved' | 'bookmarks' | 'resolved'>('unresolved')
const isPracticeMode = ref(false)
const isPracticeCompleted = ref(false)
const practiceModeType = ref<'mistakes' | 'bookmarks'>('mistakes')
const currentPracticeQuestion = ref<SqlQuestion | null>(null)
const practiceSessionSolvedIds = ref<Set<number>>(new Set())

// 弱点詳細の高速参照マップ
const mistakeMap = computed(() => {
  const map = new Map<number, UserMistakeItem>()
  for (const item of mistakes.value) {
    map.set(item.questionId, item)
  }
  return map
})

function getMistakeInfo(questionId: number): UserMistakeItem | undefined {
  return mistakeMap.value.get(Number(questionId))
}

// 抽出リスト
const bookmarkedQuestions = computed(() => {
  const ids = new Set(bookmarkedQuestionIds.value)
  return questions.value.filter(q => ids.has(Number(q.id)))
})

const unresolvedQuestions = computed(() => {
  const ids = new Set(unresolvedMistakes.value.map(m => m.questionId))
  return questions.value.filter(q => ids.has(Number(q.id)))
})

const resolvedQuestions = computed(() => {
  const ids = new Set(resolvedMistakes.value.map(m => m.questionId))
  return questions.value.filter(q => ids.has(Number(q.id)))
})

// 現在選択中タブのリスト
const currentDisplayList = computed(() => {
  if (activeTab.value === 'bookmarks') return bookmarkedQuestions.value
  if (activeTab.value === 'resolved') return resolvedQuestions.value
  return unresolvedQuestions.value
})

// 特訓モードの残り対象リスト（弱点モードは未克服リストをリアルタイム参照、ブックマークモードは未クリア分を参照）
const practiceRemainingList = computed(() => {
  if (practiceModeType.value === 'mistakes') {
    return unresolvedQuestions.value
  }
  return bookmarkedQuestions.value.filter(q => !practiceSessionSolvedIds.value.has(Number(q.id)))
})

const practiceRemainingCount = computed(() => {
  return practiceRemainingList.value.length
})

const practiceSessionSolvedCount = computed(() => {
  return practiceSessionSolvedIds.value.size
})

// 現在の問題以外に次へ進める問題が残っているか
const hasNextPracticeQuestion = computed(() => {
  return practiceRemainingList.value.some(q => q.id !== currentPracticeQuestion.value?.id)
})

// 特訓中の正解判定および残り問題数を監視し、セッション進捗・完走演出へ遷移
watch(
  [() => controller.isCorrect.value, () => practiceRemainingList.value.length],
  ([isCorrect, remainingLength]) => {
    if (!isPracticeMode.value || isPracticeCompleted.value || isCorrect !== true || !currentPracticeQuestion.value) {
      return
    }
    const solvedId = Number(currentPracticeQuestion.value.id)
    if (!practiceSessionSolvedIds.value.has(solvedId)) {
      const nextSet = new Set(practiceSessionSolvedIds.value)
      nextSet.add(solvedId)
      practiceSessionSolvedIds.value = nextSet
    }
    if (remainingLength === 0 || practiceRemainingList.value.length === 0) {
      isPracticeCompleted.value = true
    }
  },
)

// 特訓モードの開始
async function startPractice(type: 'mistakes' | 'bookmarks') {
  practiceModeType.value = type
  practiceSessionSolvedIds.value = new Set()
  isPracticeCompleted.value = false

  const targetList = type === 'mistakes' ? unresolvedQuestions.value : bookmarkedQuestions.value
  if (targetList.length === 0) return

  // 最初の問題をランダム選択
  const randomIndex = Math.floor(Math.random() * targetList.length)
  const question = targetList[randomIndex]
  if (!question) return

  currentPracticeQuestion.value = question
  await controller.loadQuestion(question)
  isPracticeMode.value = true
}

// 次の特訓問題へ
async function nextPracticeQuestion() {
  const targetList = practiceRemainingList.value
  if (targetList.length === 0) {
    isPracticeCompleted.value = true
    return
  }

  // 現在の問題以外からランダム抽出
  const candidates = targetList.filter(q => q.id !== currentPracticeQuestion.value?.id)
  if (candidates.length === 0) {
    return
  }

  const nextQ = candidates[Math.floor(Math.random() * candidates.length)]
  if (!nextQ) {
    return
  }

  currentPracticeQuestion.value = nextQ
  await controller.loadQuestion(nextQ)
}

function exitPracticeMode() {
  isPracticeMode.value = false
  isPracticeCompleted.value = false
  currentPracticeQuestion.value = null
  practiceSessionSolvedIds.value = new Set()
}

onMounted(async () => {
  await Promise.all([
    loadQuestions(),
    loadDatabases(),
    syncProgress(),
    syncBookmarks(),
    syncMistakes(),
  ])

  // クエリパラメータによる初期タブ・特訓モード起動サポート（/profile 等からの遷移用）
  const tabParam = route?.query?.tab
  if (tabParam === 'unresolved' || tabParam === 'bookmarks' || tabParam === 'resolved') {
    activeTab.value = tabParam
  }

  const modeParam = route?.query?.mode
  if (modeParam === 'mistakes' && unresolvedQuestions.value.length > 0) {
    await startPractice('mistakes')
  }
  else if (modeParam === 'bookmarks' && bookmarkedQuestions.value.length > 0) {
    await startPractice('bookmarks')
  }
})
</script>
