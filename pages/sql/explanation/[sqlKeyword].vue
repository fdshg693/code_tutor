<template>
  <div class="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
    <!-- Header -->
    <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 sm:p-8">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
        <div class="flex items-center gap-2">
          <span class="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60 uppercase">
            {{ keyword }}
          </span>
          <span class="text-xs text-slate-400 dark:text-slate-500">SQLリファレンス</span>
        </div>
        <div class="flex items-center gap-2">
          <NuxtLink
            to="/sql/explanation"
            class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 transition-colors"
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
            解説一覧へ
          </NuxtLink>
          <NuxtLink
            to="/"
            class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
          >
            問題一覧
          </NuxtLink>
        </div>
      </div>

      <div v-if="currentExplanation">
        <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 mb-2">
          {{ currentExplanation.title }}
        </h1>
        <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          {{ currentExplanation.description }}
        </p>
      </div>
    </div>

    <!-- Examples Section -->
    <div v-if="currentExplanation">
      <div class="space-y-6">
        <div
          v-for="(ex, idx) in currentExplanation.examples"
          :key="idx"
          class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 space-y-4"
        >
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <span class="w-6 h-6 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-xs font-bold">{{ idx + 1 }}</span>
              実行サンプル
            </h3>
          </div>

          <!-- Code block with syntax highlighting and copy -->
          <CodeBlock
            :code="ex.example"
            language="sql"
            title="サンプルクエリ"
          />

          <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {{ ex.explanation }}
          </p>

          <!-- Table schema if any -->
          <div
            v-if="ex.DbName"
            class="pt-2"
          >
            <div class="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
              対象テーブル:
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <template
                v-for="dbName in ex.DbName.split(',')"
                :key="dbName.trim()"
              >
                <DatabaseTable
                  v-if="getDbByName(dbName.trim())"
                  :db="getDbByName(dbName.trim())!"
                />
              </template>
            </div>
          </div>

          <!-- Actions -->
          <div class="pt-2 flex items-center gap-3">
            <button
              type="button"
              class="inline-flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl text-xs font-semibold shadow-xs shadow-indigo-200 dark:shadow-none transition-all active:scale-[0.98]"
              @click="executeSql(idx)"
            >
              <span>▶</span>
              <span>SQLを実行して結果を確認</span>
            </button>
          </div>

          <!-- Results -->
          <ResultTable
            v-if="resultRecords[idx]"
            :columns="resultColumns[idx] || []"
            :result="resultRecords[idx]"
          />
        </div>
      </div>
    </div>

    <div
      v-else
      class="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs text-slate-400 dark:text-slate-500"
    >
      該当する解説データが見つかりませんでした。
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'

import DatabaseTable from '~/components/DatabaseTable.vue'
import ResultTable from '~/components/ResultTable.vue'
import CodeBlock from '~/components/ui/CodeBlock.vue'

import { useSqlTableUtils } from '~/composables/useSqlTableUtils'
import type { SqlExplanationItem } from '~/types/data'

import databasesJson from '@/data/sqlDatabases.json'

import { useNuxtApp } from '#app'

// explanationMapをimport.meta.globで一括取得
const modules = import.meta.glob<SqlExplanationItem>('~/data/sqlExplanation/*Explanation.json', { eager: true })
const explanationMap: Record<string, SqlExplanationItem> = {}
for (const path in modules) {
  const key = path.split('/').pop()?.replace('Explanation.json', '').toLowerCase()
  if (key && key !== 'sql') {
    const mod = modules[path]
    const data = mod && typeof mod === 'object' && 'default' in mod ? (mod as any).default : mod
    explanationMap[key] = data as SqlExplanationItem
  }
}

const route = useRoute()
const rawKeyword = route.params.sqlKeyword
const keyword = Array.isArray(rawKeyword) ? rawKeyword[0] : (rawKeyword as string || '')

const nuxt = useNuxtApp()
const $alasql = nuxt.$alasql as typeof import('alasql')

const { createCopyTables, executeSQLWithTablePostfix } = useSqlTableUtils($alasql)
const { loadDatabases, getDatabaseByName } = useSqlDb()

const resultColumns = ref<string[][]>([])
const resultRecords = ref<Record<string, any>[][]>([])

const currentExplanation = computed<SqlExplanationItem | null>(() => {
  if (!keyword) return null
  return explanationMap[keyword.toLowerCase()] ?? null
})

function getDbByName(name: string) {
  return getDatabaseByName(name) || (databasesJson.find((db: any) => db.name === name) as any)
}

function executeSql(explanationIndex: number) {
  const item = currentExplanation.value
  if (!item || !Array.isArray(item.examples) || explanationIndex < 0 || explanationIndex >= item.examples.length) {
    console.error('無効なインデックスまたはデータです。')
    return
  }
  const currentExample = item.examples[explanationIndex]
  if (!currentExample) {
    console.error('無効なインデックスまたはデータです。')
    return
  }
  const currentDb = currentExample.DbName ? getDatabaseByName(currentExample.DbName) : undefined
  const postfix = explanationIndex.toString()
  // テーブルのコピーを作成。また、これによって初期化を行う
  if (currentDb) {
    createCopyTables(postfix, [currentDb])
  }
  try {
    const dbNames = currentDb?.name ? [currentDb.name] : []
    let { result: userRes } = executeSQLWithTablePostfix(currentExample.example, postfix, dbNames)
    if (['insert', 'update', 'delete'].some(action => item.title.toLowerCase().includes(action))) {
      if (currentDb?.name) {
        const selectSql = `SELECT * FROM ${currentDb.name}`;
        ({ result: userRes } = executeSQLWithTablePostfix(selectSql, postfix, [currentDb.name]))
      }
    }
    if (Array.isArray(userRes)) {
      resultRecords.value[explanationIndex] = userRes
      resultColumns.value[explanationIndex] = userRes.length ? Object.keys(userRes[0]) : []
    }
    else {
      resultRecords.value[explanationIndex] = []
      resultColumns.value[explanationIndex] = []
    }
  }
  catch (error) {
    console.error('SQL実行中にエラーが発生しました。', error)
  }
}

onMounted(async () => {
  await loadDatabases()
})
</script>

<style scoped>
</style>
