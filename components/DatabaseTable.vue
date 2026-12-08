<template>
  <div class="mb-4">
    <!-- Table Header Info -->
    <div class="flex items-center gap-2 mb-2">
      <span class="inline-flex items-center justify-center w-5 h-5 rounded-md bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs">
        📊
      </span>
      <p class="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
        テーブル名: <span class="font-mono text-indigo-700 dark:text-indigo-300 font-bold bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-200/60 dark:border-indigo-800/60">{{ db.name }}</span>
      </p>
    </div>

    <!-- Table Container -->
    <div class="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
      <table class="w-full border border-purple-200 dark:border-slate-800 rounded-lg text-left text-xs sm:text-sm border-collapse bg-white dark:bg-slate-900">
        <thead class="bg-gradient-to-r from-indigo-100 to-purple-100 dark:from-slate-800 dark:to-indigo-950/60 text-slate-800 dark:text-slate-200 font-semibold border-b border-indigo-100 dark:border-slate-800">
          <tr>
            <th
              v-for="col in db.columns"
              :key="col"
              class="px-3.5 py-2.5 border-b border-purple-100 dark:border-slate-800 text-left text-xs font-bold text-indigo-900 dark:text-indigo-300 tracking-wider font-mono uppercase"
            >
              {{ col }}
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
          <tr
            v-for="(row, idx) in (db.rows || [])"
            :key="idx"
            class="hover:bg-indigo-50/60 dark:hover:bg-slate-800/60 transition-colors"
          >
            <td
              v-for="col in db.columns"
              :key="col"
              class="px-3.5 py-2 border-b border-purple-50 dark:border-slate-800/60 font-mono text-xs text-slate-800 dark:text-slate-200"
            >
              {{ row[col] !== null && row[col] !== undefined ? row[col] : '' }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
interface TableData {
  name: string
  columns: string[]
  rows: Record<string, any>[]
}

defineProps<{
  db: TableData
}>()
</script>
