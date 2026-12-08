<template>
  <div class="space-y-6">
    <!-- Header & Theme Selector -->
    <div class="space-y-3 pb-4 border-b border-slate-100">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            AIに好きなテーマでクイズを作成してもらう
          </h4>
          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-100 text-violet-700 border border-violet-200/80 shadow-xs">
            ✨ AIリアルタイム生成
          </span>
        </div>
        <span
          v-if="generatedQuestion && !isLoading"
          class="text-xs text-indigo-600 font-bold hidden sm:inline-block"
        >
          生成完了 🎉
        </span>
      </div>

      <!-- Preset Topics -->
      <div class="flex flex-wrap gap-2">
        <button
          v-for="topic in presetTopics"
          :key="topic.name"
          type="button"
          :disabled="isLoading"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border disabled:opacity-50 disabled:cursor-not-allowed"
          :class="selectedTopic === topic.name && !customPrompt ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs' : 'bg-slate-50 hover:bg-indigo-50/60 text-slate-700 border-slate-200'"
          @click="selectTopic(topic.name)"
        >
          <span>{{ topic.icon }}</span>
          <span>{{ topic.name }}</span>
        </button>
      </div>

      <!-- Custom Topic or Prompt input -->
      <div class="flex items-center gap-2 pt-1">
        <div class="relative flex-1">
          <input
            v-model="customPrompt"
            type="text"
            placeholder="自由なテーマを入力（例: ポケモン、量子力学、ギリシャ神話、寿司の歴史）"
            :disabled="isLoading"
            class="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition-all disabled:opacity-50"
            @keyup.enter="generateQuiz"
          >
        </div>
        <button
          :disabled="isLoading"
          type="button"
          class="inline-flex items-center gap-1.5 px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-indigo-200 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
          @click="generateQuiz"
        >
          <svg
            v-if="isLoading"
            class="animate-spin -ml-0.5 w-3.5 h-3.5 text-white"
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
              d="M4 12a8 8 0 018-8v8H4z"
            />
          </svg>
          <span v-else>✨</span>
          <span>{{ isLoading ? 'AIが生成中...' : 'クイズを生成' }}</span>
        </button>
      </div>
    </div>

    <!-- Error Notice -->
    <div
      v-if="errorMessage"
      class="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start justify-between gap-3 animate-in fade-in"
    >
      <div class="flex items-start gap-2">
        <span class="text-base">⚠️</span>
        <div>
          <span class="font-bold">生成エラー: </span>
          <span>{{ errorMessage }}</span>
        </div>
      </div>
      <button
        type="button"
        class="font-bold underline hover:text-rose-950 shrink-0"
        @click="generateQuiz"
      >
        再試行
      </button>
    </div>

    <!-- Loading State -->
    <div
      v-if="isLoading"
      class="py-16 text-center space-y-4 animate-in fade-in"
    >
      <div class="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center text-2xl mx-auto animate-pulse">
        🤖
      </div>
      <div>
        <h4 class="text-sm font-extrabold text-slate-800">
          テーマ「{{ currentThemeDisplay }}」のクイズを作成しています...
        </h4>
        <p class="text-xs text-slate-400 mt-1">
          OpenAI がオリジナルの4択問題と解説をリアルタイムに考えています
        </p>
      </div>
    </div>

    <!-- Generated Quiz Card Display -->
    <div
      v-else-if="generatedQuestion"
      class="space-y-5 animate-in fade-in slide-in-from-bottom-2"
    >
      <!-- Question Category & Prompt Info -->
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <span class="inline-flex items-center gap-1.5 px-3 py-1 bg-violet-50 border border-violet-200 text-violet-700 rounded-full text-xs font-bold shadow-xs">
            <span>✨</span>
            <span>テーマ: {{ generatedQuestion.topic || currentThemeDisplay }}</span>
          </span>
        </div>
        <div class="text-xs font-semibold text-slate-500">
          AI挑戦スコア: <strong class="text-emerald-600">{{ correctCount }}</strong> / {{ totalAnswered }}
        </div>
      </div>

      <!-- Question Title -->
      <div class="p-5 bg-gradient-to-b from-slate-50 to-white rounded-2xl border border-slate-200/80 shadow-xs">
        <h3 class="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
          {{ generatedQuestion.question }}
        </h3>
      </div>

      <!-- Options Grid -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          v-for="(option, index) in generatedQuestion.options"
          :key="index"
          type="button"
          :disabled="isAnswered"
          class="flex items-center justify-between p-4 rounded-xl border-2 text-left transition-all duration-200 font-medium text-xs sm:text-sm"
          :class="getOptionClass(index)"
          @click="selectOption(index)"
        >
          <div class="flex items-center gap-2.5">
            <span
              class="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold"
              :class="getBadgeClass(index)"
            >
              {{ ['A', 'B', 'C', 'D'][index] }}
            </span>
            <span class="font-bold text-slate-800">{{ option }}</span>
          </div>

          <div v-if="isAnswered">
            <span
              v-if="index === generatedQuestion.correctAnswer"
              class="text-emerald-600 font-bold"
            >✓</span>
            <span
              v-else-if="userSelected === index"
              class="text-rose-500 font-bold"
            >✕</span>
          </div>
        </button>
      </div>

      <!-- Result & Explanation Banner -->
      <div
        v-if="isAnswered"
        class="p-5 rounded-2xl border transition-all animate-in fade-in"
        :class="isCorrect ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900' : 'bg-rose-50/80 border-rose-200 text-rose-900'"
      >
        <div class="flex items-start gap-3">
          <div
            class="w-9 h-9 rounded-xl flex items-center justify-center text-lg font-bold shrink-0 shadow-xs"
            :class="isCorrect ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'"
          >
            {{ isCorrect ? '🎉' : '💡' }}
          </div>
          <div class="flex-1 space-y-1">
            <div class="flex items-center justify-between">
              <h5
                class="text-sm font-extrabold"
                :class="isCorrect ? 'text-emerald-800' : 'text-rose-800'"
              >
                {{ isCorrect ? '正解！素晴らしい知識です！' : '残念！不正解です' }}
              </h5>
              <span
                v-if="!isCorrect"
                class="text-xs font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded"
              >
                正解: {{ generatedQuestion.options[generatedQuestion.correctAnswer] }}
              </span>
            </div>
            <p class="text-xs sm:text-sm text-slate-700 leading-relaxed pt-1">
              {{ generatedQuestion.explanation }}
            </p>
          </div>
        </div>

        <div class="mt-4 pt-3 border-t border-slate-200/50 flex justify-end">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg transition-all active:scale-[0.98]"
            @click="generateQuiz"
          >
            <span>同じテーマで次のクイズを生成</span>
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
                d="M13 7l5 5m0 0l-5 5m5-5H6"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div
      v-else
      class="py-12 text-center text-slate-400 space-y-2"
    >
      <div class="text-3xl">
        🤖 💡
      </div>
      <p class="text-xs font-medium">
        上のテーマを選んで「クイズを生成」ボタンを押してください
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

interface AIQuizItem {
  question: string
  options: string[]
  correctAnswer: number
  explanation: string
  topic?: string
}

const presetTopics = [
  { name: '宇宙・天文学', icon: '🚀' },
  { name: '世界遺産・絶景', icon: '🏛️' },
  { name: 'IT・プログラミング', icon: '💻' },
  { name: '映画・エンタメ', icon: '🎬' },
  { name: '生物・動物', icon: '🦁' },
  { name: '日本の歴史', icon: '⚔️' },
]

const selectedTopic = ref('宇宙・天文学')
const customPrompt = ref('')
const isLoading = ref(false)
const errorMessage = ref('')
const generatedQuestion = ref<AIQuizItem | null>(null)
const userSelected = ref<number | null>(null)
const isAnswered = ref(false)
const isCorrect = ref(false)
const correctCount = ref(0)
const totalAnswered = ref(0)

const currentThemeDisplay = computed(() => {
  return customPrompt.value.trim() || selectedTopic.value
})

function selectTopic(topicName: string) {
  selectedTopic.value = topicName
  customPrompt.value = ''
  generateQuiz()
}

async function generateQuiz() {
  const topicToSend = currentThemeDisplay.value
  if (!topicToSend) return

  isLoading.value = true
  errorMessage.value = ''
  userSelected.value = null
  isAnswered.value = false
  isCorrect.value = false

  try {
    const data = await $fetch<{ success?: boolean, quiz?: AIQuizItem, error?: string }>('/api/ai-quiz', {
      method: 'POST',
      body: { topic: topicToSend },
    })

    if (data.error || !data.quiz) {
      errorMessage.value = data.error || 'クイズの生成に失敗しました。'
      return
    }

    generatedQuestion.value = data.quiz
  }
  catch (err: any) {
    console.error('Error fetching AI quiz:', err)
    errorMessage.value = err?.data?.error || err?.message || 'AIクイズの生成中に通信エラーが発生しました。'
  }
  finally {
    isLoading.value = false
  }
}

function selectOption(index: number) {
  if (isAnswered.value || !generatedQuestion.value) return
  userSelected.value = index
  isAnswered.value = true
  totalAnswered.value++

  if (index === generatedQuestion.value.correctAnswer) {
    isCorrect.value = true
    correctCount.value++
  }
  else {
    isCorrect.value = false
  }
}

function getOptionClass(index: number) {
  if (!isAnswered.value) {
    if (userSelected.value === index) {
      return 'border-indigo-600 bg-indigo-50/50 text-indigo-900 shadow-sm'
    }
    return 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50 text-slate-700 bg-white'
  }

  if (generatedQuestion.value && index === generatedQuestion.value.correctAnswer) {
    return 'border-emerald-500 bg-emerald-50/80 text-emerald-950 shadow-sm ring-2 ring-emerald-500/20'
  }
  if (userSelected.value === index && !isCorrect.value) {
    return 'border-rose-400 bg-rose-50/70 text-rose-950'
  }
  return 'border-slate-200 bg-slate-50/40 text-slate-400 opacity-60'
}

function getBadgeClass(index: number) {
  if (!isAnswered.value) {
    return 'bg-slate-100 text-slate-600'
  }
  if (generatedQuestion.value && index === generatedQuestion.value.correctAnswer) {
    return 'bg-emerald-600 text-white'
  }
  if (userSelected.value === index && !isCorrect.value) {
    return 'bg-rose-500 text-white'
  }
  return 'bg-slate-200 text-slate-400'
}

onMounted(() => {
  generateQuiz()
})
</script>
