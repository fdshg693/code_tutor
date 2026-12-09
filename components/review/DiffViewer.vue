<template>
  <section
    data-testid="diff-viewer"
    class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden"
  >
    <template v-if="file">
      <!-- ファイルヘッダー -->
      <div class="px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/90 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2 min-w-0">
          <span
            data-testid="diff-viewer-filename"
            class="text-xs sm:text-sm font-mono font-bold text-slate-900 dark:text-slate-100 break-all"
          >
            {{ displayPath }}
          </span>
          <span class="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400">
            +{{ file.additions }}
          </span>
          <span class="text-xs font-mono font-semibold text-rose-700 dark:text-rose-400">
            -{{ file.deletions }}
          </span>
        </div>

        <button
          type="button"
          data-testid="diff-viewer-reviewed-btn"
          :aria-pressed="isReviewed"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer shrink-0"
          :class="[
            isReviewed
              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700',
          ]"
          @click="emit('toggleReviewed', file.id)"
        >
          <span>{{ isReviewed ? '✓ 確認済み' : '確認済みにする' }}</span>
        </button>
      </div>

      <!-- 差分本体 -->
      <div
        v-if="file.hunks.length > 0"
        class="overflow-x-auto"
      >
        <table class="w-full border-collapse font-mono text-xs leading-5">
          <tbody
            v-for="(hunk, hunkIndex) in file.hunks"
            :key="`${file.id}-hunk-${hunkIndex}`"
          >
            <!-- ハンクヘッダー -->
            <tr
              data-testid="diff-hunk-header"
              class="bg-sky-50/90 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 border-y border-sky-200/70 dark:border-sky-900/60"
            >
              <td
                colspan="2"
                class="px-2 py-1 text-right select-none text-[11px] text-sky-600/80 dark:text-sky-400/80 border-r border-sky-200/60 dark:border-sky-900/50"
              >
                ...
              </td>
              <td
                colspan="2"
                class="px-3 py-1 whitespace-pre"
              >
                {{ hunk.header }}
              </td>
            </tr>

            <!-- 差分行（XSS防止のため v-html は使用せずテキスト補間のみで描画） -->
            <tr
              v-for="(line, lineIndex) in hunk.lines"
              :key="`${file.id}-${hunkIndex}-${lineIndex}`"
              :data-testid="`diff-line-${line.type}`"
              :class="lineRowClass(line.type)"
            >
              <td
                class="w-11 px-2 py-0.5 text-right select-none text-[11px] border-r border-slate-200/70 dark:border-slate-800"
                :class="lineNumberClass(line.type)"
              >
                {{ line.oldLineNumber ?? '' }}
              </td>
              <td
                class="w-11 px-2 py-0.5 text-right select-none text-[11px] border-r border-slate-200/70 dark:border-slate-800"
                :class="lineNumberClass(line.type)"
              >
                {{ line.newLineNumber ?? '' }}
              </td>
              <td
                class="w-5 px-1.5 py-0.5 text-center select-none font-bold"
                :class="linePrefixClass(line.type)"
              >
                {{ linePrefix(line.type) }}
              </td>
              <td class="px-2 py-0.5 whitespace-pre text-slate-800 dark:text-slate-100">
                {{ line.content }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div
        v-else
        class="p-6 text-center text-xs text-slate-500 dark:text-slate-400"
      >
        このファイルには表示可能な差分ハンクがありません。
      </div>
    </template>

    <div
      v-else
      data-testid="diff-viewer-empty"
      class="p-8 text-center text-sm text-slate-500 dark:text-slate-400"
    >
      左側のリストから確認するファイルを選択してください。
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { DiffLineType, ParsedDiffFile } from '~/types/review-case'

interface Props {
  file: ParsedDiffFile | null
  isReviewed?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  isReviewed: false,
})

const emit = defineEmits<{
  toggleReviewed: [fileId: string]
}>()

const displayPath = computed(() => {
  if (!props.file) return ''
  return props.file.newPath || props.file.oldPath || props.file.fileName
})

const linePrefix = (type: DiffLineType): string => {
  if (type === 'addition') return '+'
  if (type === 'deletion') return '-'
  if (type === 'meta') return '\\'
  return ' '
}

const lineRowClass = (type: DiffLineType): string => {
  switch (type) {
    case 'addition':
      return 'bg-emerald-50/90 dark:bg-emerald-950/35'
    case 'deletion':
      return 'bg-rose-50/90 dark:bg-rose-950/35'
    case 'meta':
      return 'bg-slate-50 dark:bg-slate-800/40 italic text-slate-500 dark:text-slate-400'
    default:
      return 'bg-white dark:bg-slate-900'
  }
}

const lineNumberClass = (type: DiffLineType): string => {
  switch (type) {
    case 'addition':
      return 'bg-emerald-100/70 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
    case 'deletion':
      return 'bg-rose-100/70 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400'
    default:
      return 'bg-slate-50/70 dark:bg-slate-900 text-slate-400 dark:text-slate-500'
  }
}

const linePrefixClass = (type: DiffLineType): string => {
  switch (type) {
    case 'addition':
      return 'text-emerald-700 dark:text-emerald-400'
    case 'deletion':
      return 'text-rose-700 dark:text-rose-400'
    default:
      return 'text-slate-400 dark:text-slate-600'
  }
}
</script>
