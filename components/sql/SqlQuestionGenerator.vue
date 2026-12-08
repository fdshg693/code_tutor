<template>
  <div class="space-y-5">
    <div class="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
      <div class="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 flex items-center justify-center text-base font-bold shadow-2xs">
        🤖
      </div>
      <div>
        <h3 class="text-base font-bold text-slate-800 dark:text-slate-100">
          生成条件の設定
        </h3>
        <p class="text-xs text-slate-400 dark:text-slate-500">
          作成したいSQL問題のジャンルと難易度を指定します
        </p>
      </div>
    </div>

    <div class="space-y-4">
      <!-- Genre Selection -->
      <div>
        <label class="block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          ジャンル <span class="text-rose-500">*</span>
        </label>
        <select
          v-model="selectedGenre"
          class="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
        >
          <option value="">
            ジャンルを選択してください
          </option>
          <option value="SELECT">
            SELECT (基本検索)
          </option>
          <option value="INSERT">
            INSERT (データ挿入)
          </option>
          <option value="UPDATE">
            UPDATE (データ更新)
          </option>
          <option value="DELETE">
            DELETE (データ削除)
          </option>
          <option value="JOIN">
            JOIN (テーブル結合)
          </option>
          <option value="GROUP BY">
            GROUP BY (集計処理)
          </option>
          <option value="ORDER BY">
            ORDER BY (並び替え)
          </option>
          <option value="WHERE">
            WHERE (条件絞り込み)
          </option>
          <option value="PERFORMANCE">
            PERFORMANCE (パフォーマンス分析)
          </option>
          <option value="TRANSACTION">
            TRANSACTION (トランザクション設計)
          </option>
          <option value="DEADLOCK">
            DEADLOCK (デッドロック回避)
          </option>
        </select>
      </div>

      <!-- Level Selection -->
      <div>
        <label class="block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          レベル <span class="text-rose-500">*</span>
        </label>
        <select
          v-model="selectedLevel"
          class="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
        >
          <option value="">
            レベルを選択してください
          </option>
          <option value="1">
            レベル1 (入門・基礎)
          </option>
          <option value="2">
            レベル2 (初級)
          </option>
          <option value="3">
            レベル3 (中級・実践)
          </option>
          <option value="4">
            レベル4 (上級・応用)
          </option>
          <option value="5">
            レベル5 (エキスパート)
          </option>
        </select>
      </div>

      <!-- Database Selection -->
      <div>
        <label class="block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          データベーステーブル (オプション)
        </label>
        <select
          v-model="selectedDb"
          class="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
        >
          <option value="">
            テーブルを自動選択
          </option>
          <option value="users">
            users (ユーザーデータ)
          </option>
          <option value="customers">
            customers (顧客データ)
          </option>
          <option value="products">
            products (商品データ)
          </option>
          <option value="orders">
            orders (注文データ)
          </option>
          <option value="categories">
            categories (カテゴリデータ)
          </option>
        </select>
      </div>

      <!-- Generate Button -->
      <div class="pt-2">
        <button
          :disabled="!selectedGenre || !selectedLevel || isGenerating"
          type="button"
          class="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-xs shadow-indigo-200 dark:shadow-none transition-all active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed select-none"
          @click="generateQuestion"
        >
          <svg
            v-if="isGenerating"
            class="animate-spin h-4 w-4 text-white"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              class="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              stroke-width="4"
            />
            <path
              class="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          <span v-else>✨</span>
          <span>{{ isGenerating ? 'AIが問題を生成中...' : '問題を生成する' }}</span>
        </button>
      </div>

      <!-- Error Display -->
      <Alert
        v-if="error"
        variant="error"
        title="生成エラー"
        :message="error"
      />

      <!-- Generated Question Review / Quick Apply Card -->
      <div
        v-if="generatedQuestion"
        class="rounded-2xl border border-indigo-200 dark:border-indigo-800/80 bg-indigo-50/50 dark:bg-indigo-950/30 p-4 space-y-3 animate-slide-up"
      >
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1">
            <span>🎉</span> 生成成功
          </span>
          <span class="text-xs text-indigo-700 dark:text-indigo-300 bg-indigo-100/80 dark:bg-indigo-900/50 px-2 py-0.5 rounded-md font-semibold">
            {{ generatedQuestion.genre }}
          </span>
        </div>

        <p class="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 leading-snug">
          {{ generatedQuestion.question }}
        </p>

        <div v-if="generatedQuestion.answer">
          <CodeBlock
            :code="generatedQuestion.answer"
            language="sql"
            title="生成された解答SQL"
          />
        </div>

        <button
          type="button"
          class="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-xs shadow-emerald-200 dark:shadow-none transition-all active:scale-[0.99]"
          @click="useGeneratedQuestion"
        >
          <span>この問題を演習パネルに適用する 👉</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { SqlQuestion } from '~/types/data'
import Alert from '~/components/ui/Alert.vue'
import CodeBlock from '~/components/ui/CodeBlock.vue'

// Props and emits
const emit = defineEmits<{
  questionGenerated: [question: SqlQuestion]
}>()

// Reactive data
const selectedGenre = ref('')
const selectedLevel = ref('')
const selectedDb = ref('')
const isGenerating = ref(false)
const error = ref('')
const generatedQuestion = ref<SqlQuestion | null>(null)

// Generate question function
async function generateQuestion() {
  if (!selectedGenre.value || !selectedLevel.value) {
    error.value = 'ジャンルとレベルを選択してください。'
    return
  }

  isGenerating.value = true
  error.value = ''
  generatedQuestion.value = null

  try {
    const { data: response, error: fetchError } = await useFetch('/api/generate-question', {
      method: 'POST',
      body: {
        genre: selectedGenre.value,
        level: parseInt(selectedLevel.value),
        dbName: selectedDb.value,
      },
    })

    if (fetchError.value) {
      error.value = 'SQL問題の生成に失敗しました。'
    }
    else if (response.value && typeof response.value === 'object' && 'error' in response.value && response.value.error) {
      error.value = response.value.error as string
    }
    else if (response.value) {
      generatedQuestion.value = response.value as unknown as SqlQuestion
    }
  }
  catch (err) {
    console.error('Error generating question:', err)
    error.value = 'SQL問題の生成中にエラーが発生しました。'
  }
  finally {
    isGenerating.value = false
  }
}

// Use generated question
function useGeneratedQuestion() {
  if (generatedQuestion.value) {
    emit('questionGenerated', generatedQuestion.value)

    // Reset form
    selectedGenre.value = ''
    selectedLevel.value = ''
    selectedDb.value = ''
    generatedQuestion.value = null
  }
}
</script>

<style scoped>
</style>
