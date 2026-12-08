<template>
  <div class="space-y-6">
    <!-- Header & Difficulty Selector -->
    <div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
      <div class="flex items-center gap-1.5 p-1 bg-slate-100/80 rounded-xl">
        <button
          v-for="mode in difficultyModes"
          :key="mode.id"
          type="button"
          class="px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
          :class="difficulty === mode.id ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'"
          @click="selectDifficulty(mode.id)"
        >
          {{ mode.label }}
        </button>
      </div>

      <!-- Streaks & Stats -->
      <div class="flex items-center gap-3 text-xs">
        <div
          v-if="combo >= 3"
          class="flex items-center gap-1 px-2.5 py-1 bg-amber-50 border border-amber-200/80 rounded-full text-amber-700 font-bold animate-bounce shadow-xs"
        >
          <span>🔥</span>
          <span>{{ combo }} 連続正解!</span>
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

    <!-- Math Question Display Board -->
    <div class="bg-gradient-to-b from-indigo-50/50 via-slate-50 to-white p-8 rounded-2xl border border-indigo-100/70 text-center shadow-xs">
      <div class="text-xs font-bold uppercase tracking-wider text-indigo-600 mb-2">
        問題 #{{ totalAnswered + 1 }}
      </div>
      <div class="text-4xl sm:text-5xl font-black text-slate-900 tracking-wider font-mono py-2 select-none">
        {{ operand1 }} {{ operator }} {{ operand2 }} = ?
      </div>
    </div>

    <!-- Input Form -->
    <div class="space-y-4">
      <div class="flex items-center gap-2 max-w-md mx-auto">
        <div class="relative flex-1">
          <input
            ref="inputRef"
            v-model.number="userAnswer"
            type="number"
            placeholder="答えを入力..."
            :disabled="isAnswered"
            class="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-lg font-bold text-center text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition-all font-mono"
            @keyup.enter="checkAnswer"
          >
        </div>
        <button
          v-if="!isAnswered"
          type="button"
          class="px-6 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-sm shadow-indigo-200 transition-colors"
          @click="checkAnswer"
        >
          回答
        </button>
        <button
          v-else
          type="button"
          class="px-6 py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-bold shadow-sm transition-colors flex items-center gap-1.5"
          @click="nextQuestion"
        >
          <span>次へ</span>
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
              d="M9 5l7 7-7 7"
            />
          </svg>
        </button>
      </div>

      <!-- Quick Numpad for Mobile / Touch -->
      <div class="pt-2">
        <button
          type="button"
          class="text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors mx-auto flex items-center gap-1"
          @click="showNumpad = !showNumpad"
        >
          <span>{{ showNumpad ? '▲ テンキーを隠す' : '▼ 画面テンキーを表示' }}</span>
        </button>

        <div
          v-if="showNumpad"
          class="grid grid-cols-3 gap-2 max-w-xs mx-auto mt-3 animate-in fade-in"
        >
          <button
            v-for="num in [1, 2, 3, 4, 5, 6, 7, 8, 9]"
            :key="num"
            type="button"
            class="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg text-base transition-colors"
            @click="appendNumber(num)"
          >
            {{ num }}
          </button>
          <button
            type="button"
            class="py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg text-xs transition-colors"
            @click="clearInput"
          >
            C
          </button>
          <button
            type="button"
            class="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg text-base transition-colors"
            @click="appendNumber(0)"
          >
            0
          </button>
          <button
            type="button"
            class="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg text-xs transition-colors"
            @click="toggleNegative"
          >
            ±
          </button>
        </div>
      </div>

      <!-- Feedback Banner -->
      <div
        v-if="feedback"
        class="p-4 rounded-xl border flex items-center justify-between transition-all animate-in fade-in slide-in-from-top-1"
        :class="isCorrect ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900' : 'bg-rose-50/80 border-rose-200 text-rose-900'"
      >
        <div class="flex items-center gap-2.5 font-bold text-sm">
          <span>{{ isCorrect ? '🎉' : '❌' }}</span>
          <span>{{ feedback }}</span>
        </div>
        <button
          v-if="isAnswered"
          type="button"
          class="text-xs font-bold underline hover:opacity-80 transition-opacity"
          @click="nextQuestion"
        >
          Enterで次の問題へ
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'

type Difficulty = 'easy' | 'medium' | 'hard'

const difficultyModes = [
  { id: 'easy' as Difficulty, label: '初級 (足し・引き)' },
  { id: 'medium' as Difficulty, label: '中級 (加減・九九)' },
  { id: 'hard' as Difficulty, label: '上級 (四則演算)' },
]

const difficulty = ref<Difficulty>('easy')
const operand1 = ref<number>(0)
const operand2 = ref<number>(0)
const operator = ref<'+' | '-' | '×' | '÷'>('+')
const userAnswer = ref<number | null>(null)
const feedback = ref<string>('')
const isCorrect = ref<boolean>(false)
const isAnswered = ref<boolean>(false)
const correctNumber = ref<number>(0)
const wrongNumber = ref<number>(0)
const combo = ref<number>(0)
const maxCombo = ref<number>(0)
const showNumpad = ref<boolean>(false)
const inputRef = ref<HTMLInputElement | null>(null)

const totalAnswered = computed(() => correctNumber.value + wrongNumber.value)

function selectDifficulty(mode: Difficulty) {
  difficulty.value = mode
  generateQuestion()
}

function generateQuestion(): void {
  isAnswered.value = false
  feedback.value = ''
  userAnswer.value = null

  if (difficulty.value === 'easy') {
    // 1-20 addition / subtraction (non-negative result)
    const op = Math.random() < 0.5 ? '+' : '-'
    operator.value = op
    if (op === '+') {
      operand1.value = Math.floor(Math.random() * 20) + 1
      operand2.value = Math.floor(Math.random() * 20) + 1
    }
    else {
      operand1.value = Math.floor(Math.random() * 30) + 10
      operand2.value = Math.floor(Math.random() * operand1.value) + 1
    }
  }
  else if (difficulty.value === 'medium') {
    // 2-digit add/sub or multiplication table (1-9)
    const r = Math.random()
    if (r < 0.4) {
      operator.value = '×'
      operand1.value = Math.floor(Math.random() * 9) + 2
      operand2.value = Math.floor(Math.random() * 9) + 2
    }
    else if (r < 0.7) {
      operator.value = '+'
      operand1.value = Math.floor(Math.random() * 80) + 10
      operand2.value = Math.floor(Math.random() * 80) + 10
    }
    else {
      operator.value = '-'
      operand1.value = Math.floor(Math.random() * 90) + 20
      operand2.value = Math.floor(Math.random() * operand1.value) + 1
    }
  }
  else {
    // Hard: all 4 operators with bigger numbers
    const ops = ['+', '-', '×', '÷'] as const
    operator.value = ops[Math.floor(Math.random() * ops.length)]
    if (operator.value === '+') {
      operand1.value = Math.floor(Math.random() * 150) + 20
      operand2.value = Math.floor(Math.random() * 150) + 20
    }
    else if (operator.value === '-') {
      operand1.value = Math.floor(Math.random() * 200) + 30
      operand2.value = Math.floor(Math.random() * (operand1.value - 10)) + 1
    }
    else if (operator.value === '×') {
      operand1.value = Math.floor(Math.random() * 20) + 3
      operand2.value = Math.floor(Math.random() * 12) + 2
    }
    else if (operator.value === '÷') {
      operand2.value = Math.floor(Math.random() * 12) + 2
      const quotient = Math.floor(Math.random() * 15) + 2
      operand1.value = operand2.value * quotient
    }
  }

  nextTick(() => {
    inputRef.value?.focus()
  })
}

function calculateAnswer(): number {
  switch (operator.value) {
    case '+': return operand1.value + operand2.value
    case '-': return operand1.value - operand2.value
    case '×': return operand1.value * operand2.value
    case '÷': return operand1.value / operand2.value
  }
}

function checkAnswer() {
  if (isAnswered.value) {
    nextQuestion()
    return
  }

  if (userAnswer.value === null || isNaN(Number(userAnswer.value))) {
    feedback.value = '回答を入力してください'
    return
  }

  const expected = calculateAnswer()
  isAnswered.value = true

  if (Number(userAnswer.value) === expected) {
    feedback.value = '正解！🎉 素晴らしい計算スピードです！'
    isCorrect.value = true
    correctNumber.value++
    combo.value++
    if (combo.value > maxCombo.value) {
      maxCombo.value = combo.value
    }
  }
  else {
    feedback.value = `不正解… 正しい答えは「${expected}」です。`
    isCorrect.value = false
    wrongNumber.value++
    combo.value = 0
  }
}

function appendNumber(n: number) {
  if (isAnswered.value) return
  const current = userAnswer.value === null ? '' : String(userAnswer.value)
  userAnswer.value = Number(current + n)
}

function clearInput() {
  userAnswer.value = null
}

function toggleNegative() {
  if (userAnswer.value !== null) {
    userAnswer.value = -userAnswer.value
  }
}

function nextQuestion(): void {
  generateQuestion()
}

onMounted(generateQuestion)
</script>
