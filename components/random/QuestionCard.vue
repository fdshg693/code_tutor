<template>
  <div class="space-y-6">
    <!-- Category & Progress Header -->
    <div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
      <div class="flex items-center gap-2">
        <span
          v-if="question.category"
          class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide shadow-xs"
          :class="getCategoryBadgeClass(question.category)"
        >
          <span>{{ getCategoryIcon(question.category) }}</span>
          {{ question.category }}
        </span>
        <span class="text-xs font-semibold text-slate-500">
          第 <span class="text-indigo-600 font-extrabold text-sm">{{ questionIndex + 1 }}</span> / {{ totalQuestions || (questionIndex + 1) }} 問
        </span>
      </div>

      <!-- Streaks & Stats -->
      <div class="flex items-center gap-3 text-xs">
        <div
          v-if="streak && streak > 1"
          class="flex items-center gap-1 px-2.5 py-1 bg-amber-50 border border-amber-200/80 rounded-full text-amber-700 font-bold animate-bounce shadow-xs"
        >
          <span>🔥</span>
          <span>{{ streak }} 連勝中!</span>
        </div>
        <div class="flex items-center gap-2 font-semibold">
          <span class="text-emerald-600 flex items-center gap-1">
            <svg
              class="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.5"
                d="M5 13l4 4L19 7"
              />
            </svg>
            {{ correctNumber }}
          </span>
          <span class="text-slate-300">/</span>
          <span class="text-rose-500 flex items-center gap-1">
            <svg
              class="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.5"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
            {{ wrongNumber }}
          </span>
        </div>
      </div>
    </div>

    <!-- Question Title -->
    <div class="py-2">
      <h3 class="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug tracking-tight">
        {{ question.question }}
      </h3>
    </div>

    <!-- Multiple choice options -->
    <div
      v-if="question.options && question.options.length > 0"
      class="grid grid-cols-1 sm:grid-cols-2 gap-3"
    >
      <button
        v-for="(option, index) in question.options"
        :key="index"
        type="button"
        :disabled="isAnswered"
        class="group relative flex items-center justify-between p-4 rounded-xl border-2 text-left transition-all duration-200 font-medium"
        :class="getOptionClass(index)"
        @click="selectOption(index)"
      >
        <div class="flex items-center gap-3">
          <span
            class="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold transition-colors"
            :class="getOptionBadgeClass(index)"
          >
            {{ ['A', 'B', 'C', 'D'][index] || index + 1 }}
          </span>
          <span class="text-sm font-semibold text-slate-800 group-hover:text-slate-900">
            {{ option }}
          </span>
        </div>

        <!-- Result icon -->
        <div v-if="isAnswered">
          <span
            v-if="index === question.correctAnswer"
            class="text-emerald-600 font-bold text-base"
          >
            ✓
          </span>
          <span
            v-else-if="userAnswer === index"
            class="text-rose-600 font-bold text-base"
          >
            ✕
          </span>
        </div>
      </button>
    </div>

    <!-- Legacy text input fallback -->
    <div
      v-else
      class="space-y-3"
    >
      <div class="flex items-center gap-2">
        <input
          v-model="localAnswerText"
          :disabled="isAnswered"
          placeholder="答えを入力してください"
          class="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
          @keyup.enter="handleTextSubmit"
        >
        <button
          v-if="!isAnswered"
          type="button"
          class="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-sm shadow-indigo-200 transition-colors"
          @click="handleTextSubmit"
        >
          回答
        </button>
      </div>
    </div>

    <!-- Answer Feedback & Explanation Banner -->
    <div
      v-if="isAnswered"
      class="p-4 sm:p-5 rounded-2xl border transition-all animate-in fade-in slide-in-from-top-2"
      :class="isCorrect ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900' : 'bg-rose-50/70 border-rose-200 text-rose-900'"
    >
      <div class="flex items-start gap-3">
        <div
          class="w-9 h-9 rounded-xl flex items-center justify-center text-lg font-bold shrink-0 shadow-xs"
          :class="isCorrect ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'"
        >
          {{ isCorrect ? '🎉' : '💡' }}
        </div>
        <div class="flex-1 space-y-1.5">
          <div class="flex items-center justify-between">
            <h4
              class="text-sm font-extrabold"
              :class="isCorrect ? 'text-emerald-800' : 'text-rose-800'"
            >
              {{ isCorrect ? '正解！素晴らしい！' : '惜しい！不正解です' }}
            </h4>
            <span
              v-if="!isCorrect && question.options && question.correctAnswer !== undefined"
              class="text-xs font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-md"
            >
              正解: {{ question.options[question.correctAnswer] }}
            </span>
          </div>

          <p
            v-if="question.explanation"
            class="text-xs sm:text-sm text-slate-700 leading-relaxed pt-1"
          >
            {{ question.explanation }}
          </p>
        </div>
      </div>

      <!-- Action Button: Next -->
      <div class="mt-4 pt-3 border-t border-slate-200/50 flex justify-end">
        <button
          type="button"
          class="inline-flex items-center gap-2 px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg transition-all active:scale-[0.98]"
          @click="emitNext"
        >
          <span>次の問題へ</span>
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
              d="M13 7l5 5m0 0l-5 5m5-5H6"
            />
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { Question } from '~/composables/useQuiz'

const props = withDefaults(
  defineProps<{
    question: Question
    questionIndex: number
    totalQuestions?: number
    userAnswer?: string | number | null
    result?: string | null
    isAnswered?: boolean
    isCorrect?: boolean | null
    correctNumber?: number
    wrongNumber?: number
    streak?: number
  }>(),
  {
    totalQuestions: 15,
    userAnswer: null,
    result: null,
    isAnswered: false,
    isCorrect: null,
    correctNumber: 0,
    wrongNumber: 0,
    streak: 0,
  },
)

const emit = defineEmits<{
  (e: 'update:answer', val: string | number | null): void
  (e: 'check', answerIndex?: number): void
  (e: 'next'): void
}>()

const localAnswerText = ref('')

function selectOption(index: number) {
  if (props.isAnswered) return
  emit('update:answer', index)
  emit('check', index)
}

function handleTextSubmit() {
  if (!localAnswerText.value.trim() || props.isAnswered) return
  emit('update:answer', localAnswerText.value)
  emit('check')
}

function emitNext() {
  localAnswerText.value = ''
  emit('next')
}

function getOptionClass(index: number) {
  if (!props.isAnswered) {
    if (props.userAnswer === index) {
      return 'border-indigo-600 bg-indigo-50/50 text-indigo-900 shadow-sm'
    }
    return 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50 text-slate-700 bg-white'
  }

  // Answered state
  if (index === props.question.correctAnswer) {
    return 'border-emerald-500 bg-emerald-50/80 text-emerald-950 shadow-sm ring-2 ring-emerald-500/20'
  }
  if (props.userAnswer === index && !props.isCorrect) {
    return 'border-rose-400 bg-rose-50/70 text-rose-950'
  }
  return 'border-slate-200 bg-slate-50/40 text-slate-400 opacity-60'
}

function getOptionBadgeClass(index: number) {
  if (!props.isAnswered) {
    if (props.userAnswer === index) {
      return 'bg-indigo-600 text-white'
    }
    return 'bg-slate-100 text-slate-600 group-hover:bg-indigo-100 group-hover:text-indigo-700'
  }

  if (index === props.question.correctAnswer) {
    return 'bg-emerald-600 text-white'
  }
  if (props.userAnswer === index && !props.isCorrect) {
    return 'bg-rose-500 text-white'
  }
  return 'bg-slate-200 text-slate-400'
}

function getCategoryIcon(category?: string): string {
  switch (category) {
    case '地理': return '🌍'
    case '宇宙・科学': return '🔬'
    case '文学・歴史': return '📜'
    case '美術・芸術': return '🎨'
    case '生物・自然': return '🌿'
    case 'IT・テクノロジー': return '💻'
    case '一般教養': return '💡'
    default: return '✨'
  }
}

function getCategoryBadgeClass(category?: string): string {
  switch (category) {
    case '地理': return 'bg-sky-50 text-sky-700 border border-sky-200/80'
    case '宇宙・科学': return 'bg-violet-50 text-violet-700 border border-violet-200/80'
    case '文学・歴史': return 'bg-amber-50 text-amber-700 border border-amber-200/80'
    case '美術・芸術': return 'bg-fuchsia-50 text-fuchsia-700 border border-fuchsia-200/80'
    case '生物・自然': return 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
    case 'IT・テクノロジー': return 'bg-indigo-50 text-indigo-700 border border-indigo-200/80'
    default: return 'bg-slate-100 text-slate-700 border border-slate-200'
  }
}
</script>
