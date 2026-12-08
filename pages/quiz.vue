<template>
  <div class="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
    <!-- Header Hero Card -->
    <div class="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex items-center gap-3.5">
          <div class="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center text-2xl font-bold shadow-xs">
            🎮
          </div>
          <div>
            <div class="flex items-center gap-2">
              <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                ミニゲーム & 脳トレラウンジ
              </h1>
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100/70 text-indigo-700">
                リフレッシュ
              </span>
            </div>
            <p class="text-xs text-slate-500 mt-1">
              学習の合間の気分転換に！雑学クイズ・スピード暗算・じゃんけんで脳をウォーミングアップ
            </p>
          </div>
        </div>

        <NuxtLink
          to="/"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200/80 transition-colors self-start sm:self-center shrink-0"
        >
          <svg
            class="w-4 h-4"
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
          問題一覧に戻る
        </NuxtLink>
      </div>

      <!-- Mode Selector Tabs -->
      <div class="mt-6 pt-5 border-t border-slate-100">
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            v-for="mode in gameModes"
            :key="mode.id"
            type="button"
            class="flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all duration-200"
            :class="activeMode === mode.id
              ? 'bg-indigo-50/80 border-indigo-300 text-indigo-950 font-bold shadow-xs ring-2 ring-indigo-500/20'
              : 'bg-slate-50/60 hover:bg-slate-100/70 border-slate-200/80 text-slate-600 font-medium'"
            @click="activeMode = mode.id"
          >
            <span class="text-xl shrink-0">{{ mode.icon }}</span>
            <div class="truncate">
              <div
                class="text-xs font-extrabold truncate"
                :class="activeMode === mode.id ? 'text-indigo-900' : 'text-slate-800'"
              >
                {{ mode.title }}
              </div>
              <div class="text-[10px] text-slate-400 truncate">
                {{ mode.subtitle }}
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>

    <!-- Active Game Mode Container Card -->
    <div class="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
      <!-- MODE 1: 💡 4択トリビアクイズ -->
      <div
        v-if="activeMode === 'trivia'"
        class="space-y-6"
      >
        <!-- Category Filter & Shuffle Toolbar -->
        <div class="flex flex-wrap items-center justify-between gap-3 pb-2">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-xs font-bold text-slate-400 mr-1">ジャンル:</span>
            <button
              v-for="cat in categories"
              :key="cat"
              type="button"
              class="px-2.5 py-1 rounded-lg text-xs font-bold transition-all"
              :class="selectedCategory === cat ? 'bg-indigo-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
              @click="setCategory(cat)"
            >
              {{ cat === 'all' ? 'すべて' : cat }}
            </button>
          </div>

          <button
            type="button"
            class="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-indigo-600 transition-colors"
            @click="restartQuiz(true)"
          >
            <svg
              class="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            シャッフル
          </button>
        </div>

        <!-- Question View -->
        <div v-if="!isRoundFinished && currentQuestion">
          <QuestionCard
            :question="currentQuestion"
            :question-index="currentIndex"
            :total-questions="questions.length"
            :user-answer="userAnswer"
            :result="result"
            :is-answered="isAnswered"
            :is-correct="isCorrect"
            :correct-number="correctNumber"
            :wrong-number="wrongNumber"
            :streak="streak"
            @update:answer="userAnswer = $event"
            @check="checkAnswer"
            @next="nextQuestion"
          />
        </div>

        <!-- Round Finished Summary Modal / Card -->
        <div
          v-else-if="isRoundFinished"
          class="py-8 text-center space-y-6 animate-in fade-in zoom-in-95"
        >
          <div class="w-16 h-16 rounded-full bg-amber-50 border-2 border-amber-200 text-amber-500 text-3xl flex items-center justify-center mx-auto shadow-sm">
            🏆
          </div>
          <div>
            <h3 class="text-xl sm:text-2xl font-black text-slate-900">
              全問回答完了！お疲れさまでした！
            </h3>
            <p class="text-xs text-slate-500 mt-1">
              今回のクイズ結果はこちらです
            </p>
          </div>

          <!-- Score Card Stats Grid -->
          <div class="grid grid-cols-3 gap-3 max-w-sm mx-auto">
            <div class="p-4 bg-slate-50 rounded-xl border border-slate-200/80">
              <div class="text-[11px] text-slate-400 font-bold">
                正解数
              </div>
              <div class="text-2xl font-black text-emerald-600">
                {{ correctNumber }}
              </div>
            </div>
            <div class="p-4 bg-slate-50 rounded-xl border border-slate-200/80">
              <div class="text-[11px] text-slate-400 font-bold">
                正解率
              </div>
              <div class="text-2xl font-black text-indigo-600">
                {{ accuracyRate }}%
              </div>
            </div>
            <div class="p-4 bg-slate-50 rounded-xl border border-slate-200/80">
              <div class="text-[11px] text-slate-400 font-bold">
                最大連勝
              </div>
              <div class="text-2xl font-black text-amber-600">
                {{ maxStreak }}連勝
              </div>
            </div>
          </div>

          <div>
            <button
              type="button"
              class="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-md hover:shadow-lg transition-all active:scale-[0.98]"
              @click="restartQuiz(true)"
            >
              <span>もう一度挑戦する</span>
              <svg
                class="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            </button>
          </div>
        </div>

        <div
          v-else
          class="p-12 text-center text-xs text-slate-400"
        >
          問題をロード中…
        </div>
      </div>

      <!-- MODE 2: ⚡ スピード暗算 -->
      <div v-else-if="activeMode === 'calc'">
        <RandomCalc />
      </div>

      <!-- MODE 3: ✊ じゃんけん勝負 -->
      <div v-else-if="activeMode === 'janken'">
        <JankenGame />
      </div>

      <!-- MODE 4: 🤖 AIクイズ -->
      <div v-else-if="activeMode === 'ai'">
        <AIQuestion />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useQuiz } from '~/composables/useQuiz'
import QuestionCard from '~/components/random/QuestionCard.vue'
import RandomCalc from '~/components/random/RandomCalc.vue'
import JankenGame from '~/components/random/JankenGame.vue'
import AIQuestion from '~/components/random/AIQuestion.vue'

type GameModeId = 'trivia' | 'calc' | 'janken' | 'ai'

const gameModes = [
  { id: 'trivia' as GameModeId, title: '💡 4択クイズ', subtitle: '教養・雑学トリビア', icon: '💡' },
  { id: 'calc' as GameModeId, title: '⚡ スピード暗算', subtitle: '計算力・脳トレ', icon: '⚡' },
  { id: 'janken' as GameModeId, title: '✊ じゃんけん', subtitle: 'CPUバトル', icon: '✊' },
  { id: 'ai' as GameModeId, title: '🤖 AIクイズ', subtitle: 'テーマ自動生成', icon: '🤖' },
]

const activeMode = ref<GameModeId>('trivia')

const {
  questions,
  currentIndex,
  currentQuestion,
  userAnswer,
  result,
  isAnswered,
  isCorrect,
  correctNumber,
  wrongNumber,
  streak,
  maxStreak,
  selectedCategory,
  categories,
  accuracyRate,
  isRoundFinished,
  loadQuestions,
  setCategory,
  checkAnswer,
  nextQuestion,
  restartQuiz,
} = useQuiz()

useHead({
  title: 'ミニゲーム & 脳トレラウンジ - CodeTutor',
  meta: [
    { name: 'description', content: 'プログラミング学習の息抜きに！雑学4択クイズ、スピード暗算、じゃんけん、AIクイズ生成で脳のウォーミングアップ。' },
  ],
})

onMounted(() => {
  loadQuestions(true)
})
</script>
