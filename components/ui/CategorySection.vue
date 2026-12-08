<!-- components/ui/CategorySection.vue -->
<template>
  <section class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm p-6 mb-8 transition-colors">
    <!-- セクションヘッダー (カテゴリ名 & 進捗率) -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-100 dark:border-slate-800">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-base shadow-xs">
          {{ categoryIcon }}
        </div>
        <div>
          <div class="flex items-center gap-2">
            <h3 class="text-lg font-bold text-slate-900 dark:text-white">
              {{ title }}
            </h3>
            <span class="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              全 {{ totalCount }} 問
            </span>
          </div>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {{ categoryDescription }}
          </p>
        </div>
      </div>

      <!-- 進捗バッジ & バー -->
      <div
        v-if="totalCount > 0"
        class="flex items-center gap-3 self-end sm:self-center"
      >
        <div class="text-right">
          <div class="text-xs font-semibold text-slate-700 dark:text-slate-300">
            クリア: <span class="text-emerald-600 dark:text-emerald-400 font-bold">{{ completedCount }}</span> / {{ totalCount }}
          </div>
          <div class="w-28 sm:w-36 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mt-1">
            <div
              class="h-full bg-emerald-500 rounded-full transition-all duration-500"
              :style="{ width: `${progressPercentage}%` }"
            />
          </div>
        </div>
        <span class="text-xs font-bold text-slate-500 dark:text-slate-400 w-8 text-right">{{ progressPercentage }}%</span>
      </div>
    </div>

    <!-- サブジャンル別の展開 -->
    <div class="space-y-6">
      <div
        v-for="(subgenreQuestions, subgenreName) in subgenres"
        :key="subgenreName"
      >
        <!-- サブジャンル名（存在する場合） -->
        <div
          v-if="subgenreName !== ''"
          class="flex items-center gap-2 mb-3"
        >
          <span class="w-1.5 h-3.5 bg-indigo-500 rounded-full" />
          <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {{ subgenreName }}
          </h4>
        </div>

        <!-- 問題カードGrid -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          <QuestionCard
            v-for="q in subgenreQuestions"
            :key="q.id"
            :question="q"
            :is-completed="isCompletedFn(q.id)"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import QuestionCard from '~/components/ui/QuestionCard.vue'

const props = defineProps<{
  title: string
  subgenres: Record<string, any[]>
  isCompletedFn: (id: number | string) => boolean
}>()

const allQuestions = computed(() => {
  return Object.values(props.subgenres).flat()
})

const totalCount = computed(() => allQuestions.value.length)
const completedCount = computed(() => {
  return allQuestions.value.filter(q => props.isCompletedFn(q.id)).length
})
const progressPercentage = computed(() => {
  if (totalCount.value === 0) return 0
  return Math.round((completedCount.value / totalCount.value) * 100)
})

const categoryIcon = computed(() => {
  const t = props.title.toUpperCase()
  if (t.includes('SELECT')) return '🔍'
  if (t.includes('INSERT')) return '➕'
  if (t.includes('UPDATE')) return '✏️'
  if (t.includes('DELETE')) return '🗑️'
  if (t.includes('DEADLOCK') || t.includes('TRANSACTION')) return '🔒'
  if (t.includes('PERFORMANCE') || t.includes('INDEX')) return '⚡'
  return '📊'
})

const categoryDescription = computed(() => {
  const t = props.title.toUpperCase()
  if (t.includes('SELECT')) return 'データの抽出・絞り込み・結合の基本〜応用'
  if (t.includes('INSERT')) return '新しいレコードの挿入と整合性'
  if (t.includes('UPDATE')) return '既存データの更新と条件指定'
  if (t.includes('DELETE')) return '不要データの安全な削除'
  if (t.includes('DEADLOCK')) return '並行処理におけるロックと競合の回避'
  return 'SQL実践演習'
})
</script>
