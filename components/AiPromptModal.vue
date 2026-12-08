<template>
  <div>
    <!-- Trigger Button -->
    <button
      :disabled="isAiLoading"
      type="button"
      class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all select-none shadow-2xs active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
      :class="isAiLoading
        ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
        : 'bg-purple-50 hover:bg-purple-100 active:bg-purple-200 text-purple-700 dark:bg-purple-950/40 dark:hover:bg-purple-900/50 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800/60'"
      @click="openPromptModal"
    >
      <svg
        v-if="isAiLoading"
        class="animate-spin h-4 w-4 text-purple-600 dark:text-purple-400"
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
      <span>{{ isAiLoading ? 'AIに質問中...' : 'AIに質問' }}</span>
    </button>

    <!-- Modal Backdrop & Dialog -->
    <Teleport to="body">
      <div
        v-if="showPromptModal"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs animate-fade-in"
        @click.self="showPromptModal = false"
      >
        <div class="bg-white dark:bg-slate-900 rounded-2xl p-6 w-full max-w-lg shadow-2xl border border-slate-200 dark:border-slate-800 animate-slide-up space-y-4">
          <!-- Modal Header -->
          <div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div class="flex items-center gap-2">
              <div class="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center text-base font-bold">
                ✨
              </div>
              <div>
                <h3 class="text-base font-bold text-slate-800 dark:text-slate-100">
                  AIアシスタントに質問
                </h3>
                <p class="text-xs text-slate-500 dark:text-slate-400">
                  SQLのヒントや構文エラーの原因をAIに尋ねられます
                </p>
              </div>
            </div>
            <button
              class="text-slate-400 hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              @click="showPromptModal = false"
            >
              <svg
                class="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          <!-- AI Quota Indicator Banner -->
          <div
            v-if="isLoggedIn"
            class="p-3.5 rounded-xl border bg-slate-50/80 dark:bg-slate-950/50 transition-all text-xs"
            :class="isQuotaReached
              ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
              : (aiUsageRemaining <= 5 ? 'border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200' : 'border-purple-100 dark:border-purple-900/50 bg-purple-50/40 dark:bg-purple-950/30 text-purple-950 dark:text-purple-200')"
          >
            <div class="flex items-center justify-between font-semibold mb-1.5">
              <div class="flex items-center gap-1.5">
                <span>⚡</span>
                <span>今月の利用可能枠</span>
              </div>
              <div class="font-bold">
                <span :class="isQuotaReached ? 'text-rose-600 dark:text-rose-400 font-extrabold' : 'text-purple-700 dark:text-purple-300'">
                  {{ aiUsageCount }}
                </span>
                <span class="text-slate-400 dark:text-slate-500"> / {{ aiUsageLimit }} 回</span>
                <span
                  class="ml-1 text-[11px] font-normal"
                  :class="isQuotaReached ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-slate-500 dark:text-slate-400'"
                >
                  (残り {{ aiUsageRemaining }} 回)
                </span>
              </div>
            </div>

            <!-- Progress Bar -->
            <div class="w-full bg-slate-200/80 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
              <div
                class="h-full rounded-full transition-all duration-300"
                :class="isQuotaReached ? 'bg-rose-500' : (aiUsageRemaining <= 5 ? 'bg-amber-500' : 'bg-purple-600 dark:bg-purple-500')"
                :style="{ width: `${usagePercentage}%` }"
              />
            </div>

            <!-- Exceeded Warning & Upgrade CTA -->
            <div
              v-if="isQuotaReached"
              class="mt-2.5 pt-2 border-t border-rose-200/80 dark:border-rose-900/60 flex items-center justify-between gap-2"
            >
              <span class="text-[11px] text-rose-700 dark:text-rose-300 leading-tight">
                今月の上限に達しました。Basicプランで月1,000回まで利用可能になります。
              </span>
              <NuxtLink
                to="/subscription"
                class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold shadow-2xs shrink-0 transition-colors"
                @click="showPromptModal = false"
              >
                アップグレード
              </NuxtLink>
            </div>
          </div>

          <!-- Not Logged In Banner -->
          <div
            v-else
            class="p-3.5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-xs flex items-center justify-between gap-2"
          >
            <div class="flex items-center gap-2">
              <span class="text-base">🔒</span>
              <span class="font-medium">AI質問機能の利用にはログインが必要です</span>
            </div>
            <NuxtLink
              to="/login"
              class="inline-flex items-center px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shrink-0 transition-colors shadow-2xs"
              @click="showPromptModal = false"
            >
              ログイン
            </NuxtLink>
          </div>

          <!-- Input Type Selector Tabs -->
          <div class="flex gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-semibold">
            <button
              type="button"
              class="flex-1 py-1.5 rounded-lg transition-all"
              :class="inputType === 'dropdown' ? 'bg-white dark:bg-slate-700 text-purple-700 dark:text-purple-300 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'"
              @click="inputType = 'dropdown'"
            >
              📋 プリセットから選ぶ
            </button>
            <button
              type="button"
              class="flex-1 py-1.5 rounded-lg transition-all"
              :class="inputType === 'text' ? 'bg-white dark:bg-slate-700 text-purple-700 dark:text-purple-300 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'"
              @click="inputType = 'text'"
            >
              ✏️ 自由に質問を入力
            </button>
          </div>

          <!-- Preset Selector -->
          <div
            v-if="inputType === 'dropdown'"
            class="mb-2"
          >
            <AiPromptSelector v-model="customPrompt" />
          </div>

          <!-- Freeform Input -->
          <div
            v-if="inputType === 'text'"
            class="mb-2"
          >
            <AiPromptInput
              ref="promptInputRef"
              v-model="userInput"
              @validation-change="handleValidationChange"
            />
          </div>

          <!-- Modal Footer Actions -->
          <div class="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              class="px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
              @click="showPromptModal = false"
            >
              キャンセル
            </button>
            <button
              :disabled="isSubmitDisabled"
              type="button"
              class="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 active:bg-purple-800 shadow-xs shadow-purple-200 dark:shadow-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              @click="sendPrompt"
            >
              <svg
                v-if="isAiLoading"
                class="animate-spin h-4 w-4 text-white"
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
              <span>{{ isAiLoading ? '送信中...' : '質問を送信' }}</span>
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useAuth } from '~/composables/useAuth'
import { useAiQuota } from '~/composables/useAiQuota'
import AiPromptSelector from './ai/AiPromptSelector.vue'
import AiPromptInput from './ai/AiPromptInput.vue'
import { promptOptions } from './ai/constants/aiPromptOptions'

defineProps<{ isAiLoading?: boolean }>()
const emit = defineEmits<{
  'ask-ai': [prompt: string]
}>()

const { isLoggedIn } = useAuth()
const {
  aiUsageCount,
  aiUsageLimit,
  aiUsageRemaining,
  isAiQuotaExceeded,
  usagePercentage,
  fetchQuota,
} = useAiQuota()

const showPromptModal = ref(false)
const inputType = ref<'dropdown' | 'text'>('dropdown')
const customPrompt = ref(promptOptions[0]?.customPrompt || '')
const userInput = ref('')
const hasInputError = ref(false)
const promptInputRef = ref()

const isQuotaReached = computed(() => {
  return isLoggedIn.value && (isAiQuotaExceeded.value || aiUsageRemaining.value <= 0)
})

const isSubmitDisabled = computed(() => {
  if (!isLoggedIn.value) return true
  if (isQuotaReached.value) return true
  if (hasInputError.value) return true
  return false
})

function handleValidationChange(isValid: boolean) {
  hasInputError.value = !isValid
}

function openPromptModal() {
  showPromptModal.value = true
  hasInputError.value = false
  userInput.value = ''
  if (isLoggedIn.value) {
    fetchQuota()
  }
}

function sendPrompt() {
  if (isSubmitDisabled.value) return

  let promptToSend = ''

  if (inputType.value === 'dropdown') {
    promptToSend = customPrompt.value
  }
  else {
    if (promptInputRef.value && promptInputRef.value.hasError && promptInputRef.value.hasError()) {
      return
    }
    promptToSend = userInput.value.trim()
  }

  if (promptToSend) {
    emit('ask-ai', promptToSend)
    showPromptModal.value = false
  }
}
</script>
