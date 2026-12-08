<template>
  <div class="mb-4">
    <!-- Top Bar: Navigation Breadcrumb & Tools -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <!-- Back Link -->
      <NuxtLink
        to="/"
        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 shadow-2xs dark:shadow-none hover:text-indigo-600 dark:hover:text-indigo-400 transition-all group"
      >
        <svg
          class="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform text-slate-400 dark:text-slate-500 group-hover:text-indigo-600 dark:group-hover:text-indigo-400"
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
        <span>問題一覧へ戻る</span>
      </NuxtLink>

      <!-- Right Action Tools -->
      <div class="flex items-center gap-2">
        <!-- Bookmark Toggle Button -->
        <button
          v-if="currentQA.id"
          type="button"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border shadow-2xs dark:shadow-none transition-all active:scale-95"
          :class="[
            isItemBookmarked
              ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700/80 text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/60'
              : 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-400',
          ]"
          :title="isItemBookmarked ? 'ブックマークを解除' : 'ブックマークに保存'"
          @click="handleToggleBookmark"
        >
          <svg
            class="w-3.5 h-3.5"
            :class="{ 'fill-amber-400 text-amber-500': isItemBookmarked, 'fill-none text-slate-400 dark:text-slate-500': !isItemBookmarked }"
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
          <span>{{ isItemBookmarked ? 'ブックマーク中' : 'ブックマーク' }}</span>
        </button>

        <NuxtLink
          to="/sql/review"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 shadow-2xs dark:shadow-none transition-colors"
          title="ブックマークや苦手問題の復習"
        >
          <span>📝</span>
          <span class="hidden sm:inline">復習モード</span>
        </NuxtLink>

        <NuxtLink
          to="/sql/random"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 shadow-2xs dark:shadow-none transition-colors"
          title="ランダムにSQL問題を出題"
        >
          <span>🎲</span>
          <span class="hidden sm:inline">ランダム問題</span>
        </NuxtLink>

        <NuxtLink
          to="/sql/generator"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/50 hover:bg-purple-100 dark:hover:bg-purple-900/50 active:bg-purple-200 dark:active:bg-purple-800/50 border border-purple-200/80 dark:border-purple-800/60 shadow-2xs dark:shadow-none transition-colors"
          title="AIがオリジナルSQL問題を自動作成"
        >
          <span>✨</span>
          <span>AIで問題生成</span>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useUserBookmarks } from '~/composables/useUserBookmarks'

interface QuestionAnswer {
  id?: number
  genre?: string[]
  subgenre?: string[]
}

const props = defineProps<{
  currentQA: QuestionAnswer
}>()

const { isBookmarked, toggleBookmark } = useUserBookmarks()

const isItemBookmarked = computed(() => {
  if (!props.currentQA.id) return false
  return isBookmarked(props.currentQA.id)
})

function handleToggleBookmark() {
  if (props.currentQA.id) {
    toggleBookmark(props.currentQA.id)
  }
}
</script>
