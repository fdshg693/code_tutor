<!-- components/ui/QuestionCard.vue -->
<template>
  <NuxtLink
    :to="`/sql/${question.id}`"
    class="btn-sql-question group relative flex flex-col justify-between p-4 bg-white dark:bg-slate-900 rounded-xl border transition-all duration-200 text-left"
    :class="[
      isCompleted
        ? 'border-emerald-200/80 dark:border-emerald-800/80 bg-gradient-to-b from-white to-emerald-50/20 dark:from-slate-900 dark:to-emerald-950/20 hover:border-emerald-400 dark:hover:border-emerald-600 hover:shadow-md'
        : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-500/60 hover:shadow-md hover:-translate-y-0.5',
    ]"
  >
    <!-- カード上部: 難易度バッジ & ステータス & DB & ブックマークボタン -->
    <div>
      <div class="flex items-center justify-between gap-2 mb-2.5">
        <div class="flex items-center gap-1.5 flex-wrap">
          <!-- 難易度バッジ -->
          <span
            class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border"
            :class="difficultyStyle"
          >
            {{ difficultyLabel }}
          </span>

          <!-- 対象DBバッジ -->
          <span
            v-if="question.DbName"
            class="text-[11px] font-mono text-slate-400 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded"
          >
            {{ question.DbName }}
          </span>

          <!-- 弱点・要復習バッジ -->
          <span
            v-if="hasUnresolvedMistake"
            class="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-1.5 py-0.5 rounded"
            title="不正解の履歴があります。復習しましょう！"
          >
            ⚠️ 要復習
          </span>
        </div>

        <!-- ブックマーク★ボタン -->
        <button
          type="button"
          class="p-1 rounded-lg text-slate-400 dark:text-slate-500 hover:text-amber-500 dark:hover:text-amber-400 hover:bg-amber-50/80 dark:hover:bg-amber-950/40 transition-colors shrink-0"
          :class="{ 'text-amber-500!': isItemBookmarked }"
          :title="isItemBookmarked ? 'ブックマークを解除' : 'ブックマークに追加'"
          @click.stop.prevent="handleToggleBookmark"
        >
          <svg
            class="w-4 h-4 transition-transform duration-150 active:scale-125"
            :class="{ 'fill-amber-400 text-amber-500': isItemBookmarked, 'fill-none': !isItemBookmarked }"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
            />
          </svg>
        </button>
      </div>

      <!-- 問題タイトル & 番号 -->
      <h4 class="text-sm sm:text-[15px] font-semibold text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-2 leading-snug">
        <span class="text-slate-400 dark:text-slate-500 font-mono font-normal mr-1">#{{ question.id }}</span>
        {{ question.question }}
      </h4>

      <!-- サブジャンル / 説明 -->
      <p
        v-if="question.subgenre"
        class="mt-1.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1"
      >
        タグ: <span class="font-medium text-slate-600 dark:text-slate-300">{{ question.subgenre }}</span>
      </p>
    </div>

    <!-- カード下部: ステータス表示 -->
    <div class="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
      <!-- 完了ステータス -->
      <div
        v-if="isCompleted"
        class="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium"
      >
        <span class="w-4 h-4 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-[10px]">✓</span>
        <span>クリア済み</span>
      </div>
      <div
        v-else
        class="flex items-center gap-1.5 text-slate-400 dark:text-slate-500 font-medium"
      >
        <span class="w-4 h-4 rounded-full border border-slate-300 dark:border-slate-600 flex items-center justify-center text-[10px]">○</span>
        <span>未着手</span>
      </div>

      <!-- チャレンジ矢印アイコン -->
      <span class="text-slate-400 dark:text-slate-500 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all text-xs font-semibold flex items-center gap-0.5">
        解く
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
            d="M9 5l7 7-7 7"
          />
        </svg>
      </span>
    </div>
  </NuxtLink>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useUserBookmarks } from '~/composables/useUserBookmarks'
import { useUserMistakes } from '~/composables/useUserMistakes'

interface SqlQuestion {
  id: number | string
  level?: number
  genre?: string
  subgenre?: string
  question: string
  DbName?: string
  explanation?: string
}

const props = defineProps<{
  question: SqlQuestion
  isCompleted?: boolean
}>()

const { isBookmarked, toggleBookmark } = useUserBookmarks()
const { isUnresolvedMistake } = useUserMistakes()

const isItemBookmarked = computed(() => isBookmarked(Number(props.question.id)))
const hasUnresolvedMistake = computed(() => isUnresolvedMistake(Number(props.question.id)))

function handleToggleBookmark() {
  toggleBookmark(Number(props.question.id))
}

const difficultyLabel = computed(() => {
  const lvl = props.question.level || 1
  if (lvl <= 1) return '初級'
  if (lvl === 2) return '中級'
  return '上級'
})

const difficultyStyle = computed(() => {
  const lvl = props.question.level || 1
  if (lvl <= 1) return 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
  if (lvl === 2) return 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60'
  return 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60'
})
</script>
