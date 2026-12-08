<template>
  <div class="space-y-6">
    <!-- Header & Stats -->
    <div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
      <div class="flex items-center gap-2">
        <span class="text-xs font-extrabold text-slate-700 bg-slate-100 px-3 py-1 rounded-full">
          総対戦数: {{ totalMatches }} 戦
        </span>
      </div>

      <!-- Streaks & Stats -->
      <div class="flex items-center gap-3 text-xs">
        <div
          v-if="winStreak >= 2"
          class="flex items-center gap-1 px-2.5 py-1 bg-amber-50 border border-amber-200/80 rounded-full text-amber-700 font-bold animate-bounce shadow-xs"
        >
          <span>🔥</span>
          <span>{{ winStreak }} 連勝中!</span>
        </div>
        <div class="flex items-center gap-2 font-semibold">
          <span class="text-emerald-600 font-bold">{{ userScore }}勝</span>
          <span class="text-slate-300">/</span>
          <span class="text-rose-500 font-bold">{{ computerScore }}敗</span>
          <span class="text-slate-300">/</span>
          <span class="text-slate-500">{{ drawScore }}分</span>
          <span class="text-xs text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md font-bold ml-1">
            勝率 {{ winRate }}%
          </span>
        </div>
      </div>
    </div>

    <!-- Battle Arena -->
    <div class="bg-gradient-to-b from-slate-50 to-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs text-center space-y-6">
      <div class="grid grid-cols-3 items-center max-w-sm mx-auto">
        <!-- Player -->
        <div class="flex flex-col items-center gap-2">
          <div
            class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-indigo-50 border-2 border-indigo-200 flex items-center justify-center text-3xl sm:text-4xl shadow-sm transition-transform duration-300"
            :class="{ 'scale-110': isPlaying }"
          >
            {{ userChoice ? handIcons[userChoice] : '👤' }}
          </div>
          <span class="text-xs font-bold text-slate-700">あなた</span>
          <span
            v-if="userChoice"
            class="text-xs font-extrabold text-indigo-600"
          >{{ handLabels[userChoice] }}</span>
        </div>

        <!-- VS Badge -->
        <div class="flex flex-col items-center justify-center">
          <div class="w-10 h-10 rounded-full bg-slate-900 text-white font-black text-xs flex items-center justify-center shadow-md">
            VS
          </div>
        </div>

        <!-- CPU -->
        <div class="flex flex-col items-center gap-2">
          <div
            class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-slate-100 border-2 border-slate-200 flex items-center justify-center text-3xl sm:text-4xl shadow-sm transition-transform duration-300"
            :class="{ 'scale-110': isPlaying }"
          >
            {{ computerChoice ? handIcons[computerChoice] : '🤖' }}
          </div>
          <span class="text-xs font-bold text-slate-700">CPU</span>
          <span
            v-if="computerChoice"
            class="text-xs font-extrabold text-slate-800"
          >{{ handLabels[computerChoice] }}</span>
        </div>
      </div>

      <!-- Result Banner -->
      <div
        v-if="result"
        class="py-3 px-4 rounded-xl border max-w-md mx-auto transition-all animate-in fade-in zoom-in-95"
        :class="resultColorClass"
      >
        <div class="text-base sm:text-lg font-black">
          {{ result }}
        </div>
        <div class="text-xs opacity-80 mt-0.5">
          {{ resultSubtext }}
        </div>
      </div>
      <div
        v-else
        class="text-xs text-slate-400 font-medium"
      >
        下の手を選んで勝負！
      </div>
    </div>

    <!-- Hand Selector Buttons -->
    <div class="space-y-3">
      <div class="text-xs font-bold text-slate-500 text-center uppercase tracking-wider">
        手をタップして勝負
      </div>
      <div class="grid grid-cols-3 gap-3 max-w-md mx-auto">
        <button
          v-for="hand in choices"
          :key="hand"
          type="button"
          class="group flex flex-col items-center justify-center py-4 px-2 bg-white hover:bg-indigo-50/70 border-2 border-slate-200/90 hover:border-indigo-500 text-slate-800 font-bold rounded-2xl shadow-xs hover:shadow-md transition-all active:scale-95"
          @click="play(hand)"
        >
          <span class="text-3xl mb-1.5 group-hover:scale-125 transition-transform duration-200">{{ handIcons[hand] }}</span>
          <span class="text-sm font-extrabold group-hover:text-indigo-600">{{ handLabels[hand] }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'

type Hand = 'rock' | 'scissors' | 'paper'

const choices: readonly Hand[] = ['rock', 'scissors', 'paper'] as const

const handLabels: Record<Hand, string> = {
  rock: 'グー',
  scissors: 'チョキ',
  paper: 'パー',
}

const handIcons: Record<Hand, string> = {
  rock: '✊',
  scissors: '✌️',
  paper: '🖐️',
}

const userChoice = ref<Hand | null>(null)
const computerChoice = ref<Hand | null>(null)
const result = ref<string>('')
const resultSubtext = ref<string>('')
const userScore = ref(0)
const computerScore = ref(0)
const drawScore = ref(0)
const winStreak = ref(0)
const isPlaying = ref(false)

const totalMatches = computed(() => userScore.value + computerScore.value + drawScore.value)

const winRate = computed(() => {
  if (totalMatches.value === 0) return 0
  return Math.round((userScore.value / totalMatches.value) * 100)
})

const resultColorClass = computed(() => {
  if (result.value === 'あなたの勝ち！🎉') {
    return 'bg-emerald-50 border-emerald-200 text-emerald-800'
  }
  if (result.value === 'コンピュータの勝ち…😢') {
    return 'bg-rose-50 border-rose-200 text-rose-800'
  }
  return 'bg-amber-50 border-amber-200 text-amber-800'
})

function play(choice: Hand) {
  isPlaying.value = true
  userChoice.value = choice

  // Pick random CPU hand
  const randomIndex = Math.floor(Math.random() * choices.length)
  const cpuChoice = choices[randomIndex] ?? 'rock'
  computerChoice.value = cpuChoice

  setTimeout(() => {
    isPlaying.value = false
  }, 200)

  // Judge
  if (choice === cpuChoice) {
    result.value = 'あいこ（引き分け）🤝'
    resultSubtext.value = '気が合いますね！もう一回勝負！'
    drawScore.value++
    winStreak.value = 0
  }
  else if (
    (choice === 'rock' && cpuChoice === 'scissors')
    || (choice === 'scissors' && cpuChoice === 'paper')
    || (choice === 'paper' && cpuChoice === 'rock')
  ) {
    result.value = 'あなたの勝ち！🎉'
    resultSubtext.value = '見事な読み勝ちです！'
    userScore.value++
    winStreak.value++
  }
  else {
    result.value = 'コンピュータの勝ち…😢'
    resultSubtext.value = '次は勝てるはず！リベンジしよう'
    computerScore.value++
    winStreak.value = 0
  }
}
</script>
