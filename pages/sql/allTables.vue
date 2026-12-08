<template>
  <div class="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
    <!-- Header -->
    <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 sm:p-8">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center text-xl font-bold">
            📑
          </div>
          <div>
            <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
              データベーステーブル一覧
            </h1>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              演習で使用するすべてのテーブルスキーマとサンプルレコード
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
    </div>

    <!-- Tables Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <DatabaseTable
        v-for="db in databases"
        :key="db.name"
        :db="db"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import DatabaseTable from '~/components/DatabaseTable.vue'
import type { DatabaseTable as DatabaseTableType } from '~/types/data'
import databasesJson from '@/data/sqlDatabases.json'

const databases = ref<DatabaseTableType[]>([])

onMounted(async () => {
  databases.value = databasesJson as DatabaseTableType[]
})
</script>
