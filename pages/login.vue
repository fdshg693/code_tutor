<template>
  <div class="max-w-md mx-auto my-10 sm:my-14 px-4">
    <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 sm:p-8">
      <!-- Header -->
      <div class="text-center mb-6">
        <div class="w-12 h-12 rounded-2xl bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center text-white mx-auto mb-3 shadow-md shadow-indigo-200 dark:shadow-none">
          <svg
            class="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
            />
          </svg>
        </div>
        <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
          CodeTutorにログイン
        </h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
          SQL学習の進捗を記録・同期しましょう
        </p>
      </div>

      <!-- Form -->
      <form
        class="space-y-4"
        @submit.prevent="onSubmit"
      >
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">メールアドレス</label>
          <input
            v-model="form.email"
            type="email"
            required
            class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
            placeholder="例: user@example.com"
          >
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">パスワード</label>
          <div class="relative">
            <input
              v-model="form.password"
              :type="showPassword ? 'text' : 'password'"
              required
              class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 pr-10 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
              placeholder="パスワードを入力"
            >
            <button
              type="button"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 focus:outline-none"
              :aria-label="showPassword ? 'パスワードを隠す' : 'パスワードを表示する'"
              @click="togglePasswordVisibility"
            >
              <svg
                v-if="!showPassword"
                class="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                />
              </svg>
              <svg
                v-else
                class="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21"
                />
              </svg>
            </button>
          </div>
        </div>

        <div
          v-if="error"
          class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs font-medium text-rose-700 dark:text-rose-300"
        >
          {{ error }}
        </div>

        <!-- 未検証ユーザー向け再送信案内 -->
        <div
          v-if="requiresVerification"
          class="p-3.5 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 rounded-xl space-y-2 text-xs"
        >
          <p class="text-slate-600 dark:text-slate-300">
            確認メールが届いていない場合は、下記より再送信してください。
          </p>

          <div
            v-if="resendSuccess"
            class="p-2 rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 font-medium"
          >
            ✓ {{ resendSuccess }}
          </div>

          <button
            type="button"
            :disabled="isResending || cooldown > 0"
            class="w-full bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold py-1.5 px-3 rounded-lg shadow-sm transition-colors disabled:opacity-50"
            @click="onResendVerification"
          >
            <span v-if="cooldown > 0">{{ cooldown }}秒後に再送信可能</span>
            <span v-else-if="isResending">再送信中...</span>
            <span v-else>確認メールを再送信する</span>
          </button>
        </div>

        <button
          type="submit"
          :disabled="isLoading"
          class="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold py-2.5 px-4 rounded-xl shadow-sm shadow-indigo-200 dark:shadow-none transition-colors disabled:opacity-50"
        >
          {{ isLoading ? 'ログイン中...' : 'ログイン' }}
        </button>
      </form>

      <div class="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
        アカウントをお持ちでない方は
        <NuxtLink
          to="/register"
          class="font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 hover:underline ml-1"
        >
          新規登録
        </NuxtLink>
      </div>

      <div class="mt-6 p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 rounded-xl text-xs text-slate-500 dark:text-slate-400">
        <p class="font-semibold text-slate-700 dark:text-slate-300 mb-1">
          テスト用アカウント:
        </p>
        <div class="flex justify-between">
          <span>メール: <code class="font-mono text-slate-700 dark:text-slate-300">1@gmail.com</code></span>
          <span>パスワード: <code class="font-mono text-slate-700 dark:text-slate-300">1234</code></span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '~/composables/useAuth'

const router = useRouter()
const { login, resendVerification } = useAuth()

const form = reactive({
  email: '',
  password: '',
})
const error = ref<string | null>(null)
const isLoading = ref(false)
const showPassword = ref(false)

// 未検証ハンドリング
const requiresVerification = ref(false)
const unverifiedEmail = ref('')
const isResending = ref(false)
const resendSuccess = ref<string | null>(null)
const cooldown = ref(0)
let cooldownTimer: ReturnType<typeof setInterval> | null = null

const togglePasswordVisibility = () => {
  showPassword.value = !showPassword.value
}

const startCooldown = (seconds: number) => {
  cooldown.value = seconds
  if (cooldownTimer) clearInterval(cooldownTimer)
  cooldownTimer = setInterval(() => {
    cooldown.value--
    if (cooldown.value <= 0 && cooldownTimer) {
      clearInterval(cooldownTimer)
    }
  }, 1000)
}

const onSubmit = async () => {
  error.value = null
  requiresVerification.value = false
  resendSuccess.value = null
  isLoading.value = true

  try {
    const result = await login(form.email, form.password)

    if (result.success) {
      await router.push('/')
    }
    else {
      error.value = result.message || 'ログインに失敗しました'
      if (result.requiresVerification) {
        requiresVerification.value = true
        unverifiedEmail.value = result.email || form.email
      }
    }
  }
  catch {
    error.value = 'ログインに失敗しました'
  }
  finally {
    isLoading.value = false
  }
}

const onResendVerification = async () => {
  if (!unverifiedEmail.value) return
  isResending.value = true
  resendSuccess.value = null

  try {
    const result = await resendVerification(unverifiedEmail.value)
    if (result.success) {
      resendSuccess.value = result.message || '確認メールを再送信しました。'
      startCooldown(60)
    }
    else {
      error.value = result.message || '再送信に失敗しました。'
      if (result.remainingSeconds) {
        startCooldown(result.remainingSeconds)
      }
    }
  }
  catch {
    error.value = '再送信処理中にエラーが発生しました。'
  }
  finally {
    isResending.value = false
  }
}

onUnmounted(() => {
  if (cooldownTimer) clearInterval(cooldownTimer)
})
</script>
