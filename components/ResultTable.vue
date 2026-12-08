<template>
  <div
    v-if="result && result.length"
    class="mb-6"
  >
    <div class="flex items-center justify-between mb-2">
      <div class="flex items-center gap-2">
        <span class="inline-flex items-center justify-center w-5 h-5 rounded-md bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-xs">
          📋
        </span>
        <h3 class="font-semibold text-purple-700 dark:text-purple-300 text-sm sm:text-base">
          結果
        </h3>
      </div>
      <span class="text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
        {{ result.length }} 件のレコード
      </span>
    </div>

    <div class="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
      <table class="w-full border border-purple-200 dark:border-slate-800 rounded-lg text-left text-xs sm:text-sm border-collapse bg-white dark:bg-slate-900">
        <thead class="bg-gradient-to-r from-indigo-100 to-purple-100 dark:from-slate-800 dark:to-indigo-950/60 text-slate-800 dark:text-slate-200 font-semibold border-b border-indigo-100 dark:border-slate-800">
          <tr>
            <th
              v-for="col in columns"
              :key="col"
              class="px-3.5 py-2.5 border-b border-purple-100 dark:border-slate-800 text-left text-xs font-bold text-indigo-900 dark:text-indigo-300 tracking-wider font-mono uppercase"
            >
              {{ col }}
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
          <tr
            v-for="(row, idx) in result"
            :key="idx"
            class="hover:bg-indigo-50/60 dark:hover:bg-slate-800/60 transition-colors"
          >
            <td
              v-for="col in columns"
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
defineProps<{
  columns: string[]
  result: Record<string, any>[]
}>()
</script>
