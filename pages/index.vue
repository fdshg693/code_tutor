<template>
  <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <!-- 1. Hero & 学習進捗ダッシュボード -->
    <section class="relative overflow-hidden bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 rounded-3xl text-white p-6 sm:p-10 mb-8 shadow-xl">
      <div class="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <!-- テキスト案内 -->
        <div class="max-w-xl">
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 mb-4 backdrop-blur-xs">
            <span class="w-2 h-2 rounded-full bg-emerald-400" />
            インタラクティブ SQL 学習プラットフォーム
          </span>
          <h1 class="text-2xl sm:text-4xl font-extrabold tracking-tight text-white mb-3 leading-tight">
            SQLクエリを書いて、<br class="hidden sm:inline">実践スキルを磨こう。
          </h1>
          <p class="text-sm sm:text-base text-indigo-100/80 leading-relaxed mb-6">
            ブラウザ上で即座にクエリを実行・検証。基礎的なSELECTから集計、JOIN、デッドロック解析までステップアップ。
          </p>

          <div class="flex flex-wrap items-center gap-3">
            <NuxtLink
              to="/sql/1"
              class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-indigo-900 font-bold text-sm hover:bg-indigo-50 transition-colors shadow-sm shadow-indigo-950/30"
            >
              <span>🚀 第1問から始める</span>
            </NuxtLink>
            <NuxtLink
              to="/sql/review"
              class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500/30 hover:bg-amber-500/40 border border-amber-400/40 text-amber-100 font-semibold text-sm transition-colors backdrop-blur-xs"
            >
              <span>📝 復習モード</span>
            </NuxtLink>
            <NuxtLink
              to="/sql/random"
              class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-700/60 hover:bg-indigo-700/80 border border-indigo-500/40 text-white font-medium text-sm transition-colors"
            >
              <span>🎲 ランダム出題</span>
            </NuxtLink>
          </div>
        </div>

        <!-- 学習進捗カード -->
        <div class="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-5 sm:p-6 w-full lg:w-80 shrink-0">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-sm font-semibold text-white/90">
              あなたの学習状況
            </h2>
            <span
              v-if="isLoggedIn"
              class="text-xs px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-medium border border-emerald-500/30"
            >
              ログイン中
            </span>
            <NuxtLink
              v-else
              to="/login"
              class="text-xs text-indigo-300 hover:underline"
            >
              ログインして保存
            </NuxtLink>
          </div>

          <!-- 進捗メーター -->
          <div class="mb-4">
            <div class="flex justify-between text-xs font-bold text-indigo-100 mb-1.5">
              <span>総合達成率</span>
              <span>{{ overallProgressPercentage }}%</span>
            </div>
            <div class="w-full h-3 bg-black/30 rounded-full overflow-hidden p-0.5">
              <div
                class="h-full bg-gradient-to-r from-emerald-400 to-teal-300 rounded-full transition-all duration-700 ease-out"
                :style="{ width: `${overallProgressPercentage}%` }"
              />
            </div>
          </div>

          <!-- 統計数値 -->
          <div class="grid grid-cols-2 gap-3 pt-3 border-t border-white/10 text-center">
            <div class="bg-white/5 rounded-xl p-2.5">
              <div class="text-2xl font-extrabold text-white">
                {{ completedQuestionsCount }}
              </div>
              <div class="text-[11px] text-indigo-200">
                クリア済み
              </div>
            </div>
            <div class="bg-white/5 rounded-xl p-2.5">
              <div class="text-2xl font-extrabold text-white">
                {{ questions.length }}
              </div>
              <div class="text-[11px] text-indigo-200">
                総問題数
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 2. 主要機能クイックアクセス (Feature Cards) -->
    <section class="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      <NuxtLink
        to="/sql/generator"
        class="group p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-500/50 hover:shadow-md transition-all duration-200"
      >
        <div class="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center text-xl mb-3 group-hover:scale-110 transition-transform">
          ✨
        </div>
        <h3 class="text-sm font-bold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">AI 問題生成</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">AIがあなた専用のSQL課題を瞬時に作成</p>
      </NuxtLink>

      <NuxtLink
        to="/sql/allTables"
        class="group p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-500/50 hover:shadow-md transition-all duration-200"
      >
        <div class="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center text-xl mb-3 group-hover:scale-110 transition-transform">
          📑
        </div>
        <h3 class="text-sm font-bold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">テーブル一覧</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">演習用データベースのスキーマとサンプル</p>
      </NuxtLink>

      <NuxtLink
        to="/sql/explanation"
        class="group p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-500/50 hover:shadow-md transition-all duration-200"
      >
        <div class="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center text-xl mb-3 group-hover:scale-110 transition-transform">
          💡
        </div>
        <h3 class="text-sm font-bold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">SQL文の説明</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">SELECTやJOINの構文リファレンス解説</p>
      </NuxtLink>

      <NuxtLink
        to="/subscription"
        class="group p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-500/50 hover:shadow-md transition-all duration-200"
      >
        <div class="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xl mb-3 group-hover:scale-110 transition-transform">
          👑
        </div>
        <h3 class="text-sm font-bold text-slate-800 dark:text-slate-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400">サブスクリプション</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">無制限のAIヒント＆高度な演習機能</p>
      </NuxtLink>
    </section>

    <!-- 3. 検索 & フィルタリングツールバー -->
    <section class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 mb-8 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
      <!-- 検索インプット -->
      <div class="relative w-full sm:w-80">
        <svg
          class="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="問題名やキーワードで絞り込み..."
          class="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
        >
      </div>

      <!-- フィルタグループ -->
      <div class="flex items-center gap-2 w-full sm:w-auto justify-end">
        <!-- 難易度フィルタ -->
        <select
          v-model="selectedLevel"
          class="text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="ALL">
            難易度: すべて
          </option>
          <option value="1">
            初級 (Level 1)
          </option>
          <option value="2">
            中級 (Level 2)
          </option>
          <option value="3">
            上級 (Level 3+)
          </option>
        </select>

        <!-- 完了状態フィルタ -->
        <select
          v-model="selectedStatus"
          class="text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="ALL">
            ステータス: すべて
          </option>
          <option value="BOOKMARKED">
            ⭐ ブックマークのみ
          </option>
          <option value="MISTAKES">
            ⚠️ 苦手・要復習のみ
          </option>
          <option value="COMPLETED">
            クリア済みのみ
          </option>
          <option value="UNCOMPLETED">
            未着手のみ
          </option>
        </select>
      </div>
    </section>

    <!-- 4. ジャンル別セクション & 問題カードGrid -->
    <div
      v-if="filteredGroupedQuestionsCount > 0"
      class="space-y-6"
    >
      <CategorySection
        v-for="(subgenres, genreName) in filteredGroupedQuestions"
        :key="genreName"
        :title="genreName"
        :subgenres="subgenres"
        :is-completed-fn="isQuestionCompleted"
      />
    </div>

    <!-- 検索該当なし時 -->
    <div
      v-else
      class="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800"
    >
      <div class="text-4xl mb-3">
        🔍
      </div>
      <h3 class="text-base font-bold text-slate-800 dark:text-slate-200">
        一致する問題が見つかりませんでした
      </h3>
      <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
        検索条件を変更するか、フィルタをクリアしてください。
      </p>
      <button
        class="mt-4 px-4 py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-xl transition-colors"
        @click="clearFilters"
      >
        フィルタをリセット
      </button>
    </div>
  </main>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import CategorySection from '~/components/ui/CategorySection.vue'
import { useSqlQuiz } from '~/composables/useSqlQuiz'
import { useAuth } from '~/composables/useAuth'
import { useUserProgress } from '~/composables/useUserProgress'
import { useUserBookmarks } from '~/composables/useUserBookmarks'
import { useUserMistakes } from '~/composables/useUserMistakes'

// Composables
const { questions, loadQuestions } = useSqlQuiz()
const { isLoggedIn } = useAuth()
const { isQuestionAnsweredCorrectly } = useUserProgress()
const { isBookmarked, syncBookmarks } = useUserBookmarks()
const { isUnresolvedMistake, syncMistakes } = useUserMistakes()

// フィルタ状態
const searchQuery = ref('')
const selectedLevel = ref('ALL')
const selectedStatus = ref('ALL')

const isQuestionCompleted = (id: number | string) => {
  return isLoggedIn.value ? isQuestionAnsweredCorrectly(Number(id)) : false
}

// 完了問題数 & 進捗率
const completedQuestionsCount = computed(() => {
  if (!isLoggedIn.value || questions.value.length === 0) return 0
  return questions.value.filter(q => isQuestionAnsweredCorrectly(q.id)).length
})

const overallProgressPercentage = computed(() => {
  if (questions.value.length === 0) return 0
  return Math.round((completedQuestionsCount.value / questions.value.length) * 100)
})

// 絞り込み & グループ化
const filteredGroupedQuestions = computed(() => {
  const map: Record<string, Record<string, any[]>> = {}

  const filtered = questions.value.filter((q) => {
    // キーワード検索
    if (searchQuery.value.trim()) {
      const query = searchQuery.value.toLowerCase()
      const titleMatch = (q.question || '').toLowerCase().includes(query)
      const genreMatch = (q.genre || '').toLowerCase().includes(query)
      const subgenreMatch = (q.subgenre || '').toLowerCase().includes(query)
      if (!titleMatch && !genreMatch && !subgenreMatch) return false
    }

    // 難易度フィルタ
    if (selectedLevel.value !== 'ALL') {
      const targetLvl = Number(selectedLevel.value)
      if (targetLvl === 3) {
        if ((q.level || 1) < 3) return false
      }
      else {
        if ((q.level || 1) !== targetLvl) return false
      }
    }

    // ステータスフィルタ
    if (selectedStatus.value !== 'ALL') {
      const completed = isQuestionCompleted(q.id)
      if (selectedStatus.value === 'COMPLETED' && !completed) return false
      if (selectedStatus.value === 'UNCOMPLETED' && completed) return false
      if (selectedStatus.value === 'BOOKMARKED' && !isBookmarked(q.id)) return false
      if (selectedStatus.value === 'MISTAKES' && !isUnresolvedMistake(q.id)) return false
    }

    return true
  })

  // ジャンル・サブジャンルへマッピング
  for (const q of filtered) {
    const genre = q.genre || 'その他'
    const subgenre = q.subgenre || ''
    if (!map[genre]) map[genre] = {}
    if (!map[genre][subgenre]) map[genre][subgenre] = []
    map[genre][subgenre].push(q)
  }

  // ソート
  for (const genreGroup of Object.values(map)) {
    for (const subgenreQuestions of Object.values(genreGroup)) {
      subgenreQuestions.sort((a, b) => (a.level || 0) - (b.level || 0))
    }
  }

  return map
})

const filteredGroupedQuestionsCount = computed(() => {
  return Object.keys(filteredGroupedQuestions.value).length
})

const clearFilters = () => {
  searchQuery.value = ''
  selectedLevel.value = 'ALL'
  selectedStatus.value = 'ALL'
}

onMounted(async () => {
  await Promise.all([
    loadQuestions(),
    syncBookmarks(),
    syncMistakes(),
  ])
})
</script>
