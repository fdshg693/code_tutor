<template>
  <div class="mb-6 space-y-5">
    <!-- Question Header Card -->
    <div class="border-b border-slate-100 dark:border-slate-800 pb-5">
      <!-- Top meta line: Number & mini navigation -->
      <div class="flex items-center justify-between gap-2 mb-2">
        <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60">
          Q{{ index + 1 }}
        </span>

        <!-- Inline Question Navigation for quick switching -->
        <div
          v-if="!hideNavigation"
          class="flex items-center gap-1"
        >
          <button
            :disabled="index === 0"
            type="button"
            class="p-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition shadow-2xs dark:shadow-none"
            title="前の問題へ"
            @click="$emit('prev')"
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
          </button>
          <span class="text-xs font-mono text-slate-400 dark:text-slate-500 px-1">{{ index + 1 }}/{{ questionsLength }}</span>
          <button
            :disabled="index >= questionsLength - 1"
            type="button"
            class="p-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition shadow-2xs dark:shadow-none"
            title="次の問題へ"
            @click="$emit('next')"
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
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>
        </div>
      </div>

      <!-- Main Question Title -->
      <h2 class="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug tracking-tight mb-3">
        {{ currentQA.question || '問題文を読み込み中...' }}
      </h2>

      <!-- Meta Badges & Explanation Button Row -->
      <div class="flex flex-wrap items-center gap-2">
        <!-- Completed Badge -->
        <span
          v-if="alreadyAnswered"
          class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60"
        >
          <svg
            class="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M5 13l4 4L19 7"
            />
          </svg>
          正解済み
        </span>

        <!-- Genre Badges -->
        <template v-if="genreList.length > 0">
          <span
            v-for="g in genreList"
            :key="g"
            class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800/60"
          >
            <span>🏷️</span>
            {{ g }}
          </span>
        </template>

        <!-- Subgenre Badges -->
        <template v-if="currentQA.subgenre && currentQA.subgenre.length > 0">
          <span
            v-for="sg in currentQA.subgenre"
            :key="sg"
            class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
          >
            {{ sg }}
          </span>
        </template>

        <!-- Explanation Modal Trigger Button -->
        <button
          type="button"
          class="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60 transition-colors shadow-2xs dark:shadow-none"
          @click="showExplanation"
        >
          <span>💡</span>
          <span>解説を見る</span>
        </button>
      </div>
    </div>

    <!-- Database tables section -->
    <div class="space-y-3">
      <div class="flex items-center justify-between">
        <h3 class="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          利用可能なデータベース構造
        </h3>
      </div>

      <!-- No Database Alert -->
      <Alert
        v-if="!currentQA.dbs || currentQA.dbs.length === 0"
        variant="info"
        title="データベーステーブルはありません"
        message="この課題はクエリの分析やトランザクション設計に関する問題です。定義済みテーブルデータは不要です。"
      />

      <!-- Database Tables Display -->
      <div
        v-else
        class="grid grid-cols-1 gap-4"
      >
        <div
          v-for="db in currentQA.dbs"
          :key="db.name"
        >
          <DatabaseTable :db="db" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import DatabaseTable from '~/components/DatabaseTable.vue'
import Alert from '~/components/ui/Alert.vue'

interface Table {
  name: string
  columns: string[]
  rows: Record<string, any>[]
}

interface QuestionAnswer {
  id?: number
  question: string
  dbs?: Table[]
  genre?: string | string[]
  subgenre?: string[]
}

const props = defineProps<{
  currentQA: QuestionAnswer
  index: number
  questionsLength: number
  alreadyAnswered?: boolean
  hideNavigation?: boolean
}>()

const emit = defineEmits<{
  'prev': []
  'next': []
  'show-explanation': [data: { questionId?: number, genre: string }]
}>()

const genreList = computed(() => {
  if (!props.currentQA.genre) return []
  return Array.isArray(props.currentQA.genre) ? props.currentQA.genre : [props.currentQA.genre]
})

function showExplanation() {
  const genre = Array.isArray(props.currentQA.genre)
    ? props.currentQA.genre[0]
    : props.currentQA.genre

  if (genre) {
    emit('show-explanation', {
      questionId: props.currentQA.id,
      genre: genre,
    })
  }
}
</script>
