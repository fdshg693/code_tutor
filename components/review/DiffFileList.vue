<template>
  <aside
    data-testid="diff-file-list"
    class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden"
  >
    <div class="px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900/80">
      <div class="flex items-center gap-2 min-w-0">
        <span class="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
          変更ファイル
        </span>
        <span class="px-1.5 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
          {{ files.length }}
        </span>
      </div>
      <span
        data-testid="diff-file-reviewed-progress"
        class="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 shrink-0"
      >
        確認済 {{ reviewedCount }}/{{ files.length }}
      </span>
    </div>

    <ul
      role="listbox"
      aria-label="変更ファイル一覧"
      class="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[360px] lg:max-h-[640px] overflow-y-auto"
    >
      <li
        v-for="file in files"
        :key="file.id"
        role="option"
        :aria-selected="file.id === selectedFileId"
      >
        <div
          class="flex items-start gap-2 px-3 py-2.5 transition-colors"
          :class="[
            file.id === selectedFileId
              ? 'bg-indigo-50/90 dark:bg-indigo-950/50 border-l-2 border-indigo-600 dark:border-indigo-400'
              : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 border-l-2 border-transparent',
          ]"
        >
          <button
            type="button"
            data-testid="diff-file-reviewed-toggle"
            :aria-label="`${displayPath(file)} を確認済みにする`"
            :aria-pressed="isFileReviewed(file.id)"
            class="mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            :class="[
              isFileReviewed(file.id)
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-transparent hover:border-emerald-500',
            ]"
            @click.stop="emit('toggleReviewed', file.id)"
          >
            <svg
              class="w-3 h-3"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="3"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </button>

          <button
            type="button"
            data-testid="diff-file-item"
            class="flex-1 min-w-0 text-left cursor-pointer"
            @click="emit('select', file.id)"
          >
            <div class="flex items-center justify-between gap-2">
              <span
                class="text-xs font-mono break-all leading-snug"
                :class="[
                  file.id === selectedFileId
                    ? 'font-bold text-indigo-900 dark:text-indigo-200'
                    : 'font-medium text-slate-700 dark:text-slate-200',
                ]"
              >
                {{ displayPath(file) }}
              </span>
            </div>

            <div class="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
              <span
                class="px-1.5 py-0.2 rounded text-[10px] font-sans font-semibold"
                :class="statusBadgeClass(file.status)"
              >
                {{ statusLabel(file.status) }}
              </span>
              <span class="text-emerald-700 dark:text-emerald-400 font-semibold">
                +{{ file.additions }}
              </span>
              <span class="text-rose-700 dark:text-rose-400 font-semibold">
                -{{ file.deletions }}
              </span>
            </div>
          </button>
        </div>
      </li>
    </ul>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { DiffFileStatus, ParsedDiffFile } from '~/types/review-case'

interface Props {
  files: ParsedDiffFile[]
  selectedFileId: string
  reviewedFileIds: string[]
}

const props = defineProps<Props>()

const emit = defineEmits<{
  select: [fileId: string]
  toggleReviewed: [fileId: string]
}>()

const reviewedSet = computed(() => new Set(props.reviewedFileIds))

const reviewedCount = computed(() => {
  return props.files.filter(file => reviewedSet.value.has(file.id)).length
})

const isFileReviewed = (fileId: string): boolean => {
  return reviewedSet.value.has(fileId)
}

const displayPath = (file: ParsedDiffFile): string => {
  return file.newPath || file.oldPath || file.fileName
}

const statusLabel = (status: DiffFileStatus): string => {
  switch (status) {
    case 'added':
      return '追加'
    case 'deleted':
      return '削除'
    case 'renamed':
      return '移動'
    default:
      return '変更'
  }
}

const statusBadgeClass = (status: DiffFileStatus): string => {
  switch (status) {
    case 'added':
      return 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
    case 'deleted':
      return 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
    case 'renamed':
      return 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300'
    default:
      return 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
  }
}
</script>
