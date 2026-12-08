<template>
  <div
    v-if="isVisible"
    class="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs flex items-center justify-center z-50 p-4"
    @click="closeModal"
  >
    <div
      class="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-4xl w-full border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto"
      @click.stop
    >
      <!-- Header -->
      <div class="sticky top-0 bg-white dark:bg-slate-900 border-b border-purple-200 dark:border-slate-800 p-6 rounded-t-2xl z-10">
        <div class="flex justify-between items-center">
          <h2 class="text-2xl font-bold text-purple-700 dark:text-purple-300">
            {{ explanationData?.title || '解説' }}
          </h2>
          <button
            class="text-gray-400 hover:text-gray-600 dark:text-slate-400 dark:hover:text-slate-200 text-2xl font-bold transition"
            @click="closeModal"
          >
            ×
          </button>
        </div>
      </div>

      <!-- Content -->
      <div class="p-6">
        <div v-if="explanationData">
          <!-- Description -->
          <div class="mb-6">
            <p class="text-gray-700 dark:text-slate-300 leading-relaxed">
              {{ explanationData.description }}
            </p>
          </div>

          <!-- Examples -->
          <div v-if="explanationData.examples && explanationData.examples.length > 0">
            <h3 class="text-lg font-semibold text-purple-600 dark:text-purple-400 mb-4">
              実例とポイント
            </h3>
            <div class="space-y-6">
              <div
                v-for="(example, index) in explanationData.examples"
                :key="index"
                class="border border-purple-200 dark:border-purple-900/50 rounded-xl p-4 bg-purple-50 dark:bg-purple-950/30"
              >
                <!-- SQL Example -->
                <div class="mb-3">
                  <h4 class="text-sm font-semibold text-purple-600 dark:text-purple-400 mb-2">
                    SQL例:
                  </h4>
                  <pre class="bg-gray-800 dark:bg-slate-950 text-green-400 dark:text-emerald-400 p-3 rounded-lg text-sm overflow-x-auto border border-transparent dark:border-slate-850"><code>{{ example.example }}</code></pre>
                </div>

                <!-- Explanation -->
                <div>
                  <h4 class="text-sm font-semibold text-purple-600 dark:text-purple-400 mb-2">
                    解説:
                  </h4>
                  <p class="text-gray-700 dark:text-slate-300 text-sm leading-relaxed">
                    {{ example.explanation }}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Loading State -->
        <div
          v-else-if="isLoading"
          class="text-center py-8"
        >
          <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mx-auto mb-4" />
          <p class="text-purple-600 dark:text-purple-400">
            解説を読み込んでいます...
          </p>
        </div>

        <!-- Error State -->
        <div
          v-else
          class="text-center py-8"
        >
          <p class="text-red-600 dark:text-rose-400">
            解説の読み込みに失敗しました。
          </p>
        </div>
      </div>

      <!-- Footer -->
      <div class="sticky bottom-0 bg-gray-50 dark:bg-slate-900 border-t border-purple-200 dark:border-slate-800 p-4 rounded-b-2xl">
        <div class="flex justify-end">
          <button
            class="px-6 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:from-purple-600 hover:to-pink-600 transition shadow"
            @click="closeModal"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { SqlAnalysisGenre, SqlGenre } from '~/composables/ai'
import type { SqlExplanationExample, SqlExplanationItem } from '~/types/data'

interface ExplanationData {
  title: string
  description: string
  examples?: SqlExplanationExample[]
  questionId?: number
  genre?: SqlAnalysisGenre | SqlGenre | string
  answer?: string
  hasCustomExplanation?: boolean
}

const props = defineProps<{
  isVisible: boolean
  genre?: SqlAnalysisGenre | SqlGenre | string
  questionId?: number
}>()

const emit = defineEmits<{
  close: []
}>()

const explanationData = ref<ExplanationData | null>(null)
const isLoading = ref(false)

function closeModal() {
  emit('close')
}

async function loadExplanation(questionId?: number, genre?: SqlAnalysisGenre | SqlGenre | string) {
  if (!questionId && !genre) return

  isLoading.value = true
  explanationData.value = null

  try {
    // If questionId is provided, try to fetch question-specific explanation
    if (questionId) {
      try {
        const questionData = await $fetch<any>(`/api/sql-questions/${questionId}`)
        if (questionData && questionData.explanation) {
          explanationData.value = {
            title: `問題 ${questionId} の解説`,
            description: questionData.explanation,
            questionId: questionData.id,
            genre: questionData.genre,
            answer: questionData.answer,
            hasCustomExplanation: true,
          }
          return
        }
      }
      catch (error) {
        console.warn('Question-specific explanation not found, falling back to genre explanation:', error)
      }
    }

    // If no question-specific explanation or if it failed, load genre explanation
    if (genre) {
      await loadGenreExplanation(genre, questionId)
    }
    else {
      // If only questionId was provided and no genre, try to get explanation for the question's genre
      try {
        const questionData = await $fetch<any>(`/api/question-explanation`, {
          params: { questionId },
        })
        if (questionData) {
          explanationData.value = questionData
        }
      }
      catch (error) {
        console.error('Failed to load question explanation:', error)
        explanationData.value = {
          title: `問題 ${questionId} の解説`,
          description: '解説の読み込みに失敗しました。',
        }
      }
    }
  }
  catch (error) {
    console.error('Error loading explanation:', error)
    explanationData.value = {
      title: questionId ? `問題 ${questionId} の解説` : `${genre} の解説`,
      description: '解説の読み込み中にエラーが発生しました。',
    }
  }
  finally {
    isLoading.value = false
  }
}

async function loadGenreExplanation(genre: SqlAnalysisGenre | SqlGenre | string, questionId?: number) {
  // Map genre to explanation file name
  const explanationFileMap: Record<string, string> = {
    [SqlAnalysisGenre.PERFORMANCE]: 'performanceExplanation',
    [SqlAnalysisGenre.TRANSACTION]: 'transactionExplanation',
    [SqlAnalysisGenre.DEADLOCK]: 'deadlockExplanation',
    [SqlGenre.SELECT]: 'selectExplanation',
    [SqlGenre.INSERT]: 'insertExplanation',
    [SqlGenre.UPDATE]: 'updateExplanation',
    [SqlGenre.DELETE]: 'deleteExplanation',
    [SqlGenre.JOIN]: 'joinExplanation',
    [SqlGenre.WHERE]: 'whereExplanation',
    'GROUP_BY': 'groupbyExplanation',
    'GROUP BY': 'groupbyExplanation',
    'ORDER_BY': 'orderbyExplanation',
    'ORDER BY': 'orderbyExplanation',
    [SqlGenre.COUNT]: 'countExplanation',
    [SqlGenre.SUM]: 'sumExplanation',
  }

  const fileName = explanationFileMap[genre.toUpperCase()]
  if (!fileName) {
    explanationData.value = {
      title: questionId ? `問題 ${questionId}: ${genre} の解説` : `${genre} の解説`,
      description: 'この内容の詳細解説は準備中です。',
    }
    return
  }

  // Load explanation data
  const data = await $fetch<any>('/api/explanation', {
    params: { genre },
  })

  if (data.error) {
    explanationData.value = {
      title: data.title || (questionId ? `問題 ${questionId}: ${genre} の解説` : `${genre} の解説`),
      description: data.description || '解説の読み込みに失敗しました。',
    }
  }
  else {
    const item = data as SqlExplanationItem
    // Add question context to genre explanation if questionId is provided
    if (questionId) {
      explanationData.value = {
        ...item,
        title: `問題 ${questionId}: ${item.title}`,
        description: `【問題 ${questionId} の一般的な解説】\n\n${item.description}`,
      }
    }
    else {
      explanationData.value = item
    }
  }
}

// Watch for changes when modal is opened
watch([() => props.isVisible, () => props.questionId, () => props.genre], ([visible, questionId, genre]) => {
  if (visible && (questionId || genre)) {
    loadExplanation(questionId, genre)
  }
})
</script>
