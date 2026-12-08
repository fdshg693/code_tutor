<template>
  <div class="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
    <!-- Header -->
    <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 mb-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center text-xl font-bold shadow-xs">
            ✨
          </div>
          <div>
            <h1 class="text-xl font-bold text-slate-900 dark:text-slate-100">
              AI SQL問題ジェネレーター
            </h1>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              AIが好みの難易度・ジャンルに合わせて専用のSQL課題を即座に作成します。
            </p>
          </div>
        </div>
        <NuxtLink
          to="/"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 transition-colors self-start sm:self-center"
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
      <div class="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400 dark:text-slate-500">
        ※ AI生成問題は練習用モードのため、回答結果はプロフィールやデータベースの進捗には記録されません。
      </div>
    </div>

    <!-- Main Content -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Question Generator Panel -->
      <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6">
        <SqlQuestionGenerator
          @question-generated="handleGeneratedQuestion"
        />
      </div>

      <!-- Generated Question Display Panel -->
      <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6">
        <div v-if="hasGeneratedQuestion">
          <SqlWorkspace
            :controller="controller"
            :index="0"
            :questions-length="1"
            :hide-navigation="true"
            :hide-header="true"
            :disable-progress-recording="true"
            card-class="space-y-6"
          >
            <template #header-extra>
              <div class="mb-4">
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900/50">
                  <span>📝</span> 練習用AI生成問題
                </span>
              </div>
            </template>
          </SqlWorkspace>
        </div>

        <div
          v-else
          class="text-center py-16"
        >
          <div class="text-slate-300 dark:text-slate-600 text-5xl mb-3">
            🪄
          </div>
          <h3 class="text-sm font-bold text-slate-700 dark:text-slate-200 mb-1">
            問題がまだ生成されていません
          </h3>
          <p class="text-xs text-slate-400 dark:text-slate-500">
            左側のパネルで条件を選択し、「問題を生成」ボタンをクリックしてください。
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useSqlDb } from '~/composables/useSqlDb'
import { useSqlQuestionController } from '~/composables/useSqlQuestionController'

import SqlQuestionGenerator from '~/components/sql/SqlQuestionGenerator.vue'
import SqlWorkspace from '~/components/sql/SqlWorkspace.vue'

// Composables
const { loadDatabases } = useSqlDb()
const controller = useSqlQuestionController({ disableProgressRecording: true })

// State
const hasGeneratedQuestion = ref(false)

// Question Generation handler
async function handleGeneratedQuestion(question: any) {
  hasGeneratedQuestion.value = true
  await controller.loadQuestion({
    ...question,
    DbName: question.DbName || 'users',
    generated: true,
  })
}

onMounted(async () => {
  await loadDatabases()
})
</script>

<style scoped>
</style>
