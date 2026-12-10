<template>
  <div class="max-w-md mx-auto my-10 sm:my-14 px-4">
    <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 sm:p-8">
      <!-- 1. 送信完了画面 (メール確認案内) -->
      <div
        v-if="isRegistered"
        class="text-center py-2"
      >
        <div class="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-4 border border-indigo-100 dark:border-indigo-900/60 shadow-sm">
          <svg
            class="w-7 h-7"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
            />
          </svg>
        </div>

        <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight mb-2">
          確認メールを送信しました
        </h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mb-6">
          登録を完了するための認証リンクをお送りしました。
        </p>

        <div class="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 rounded-xl text-left mb-6 space-y-2">
          <div class="text-xs text-slate-500 dark:text-slate-400">
            送信先メールアドレス:
          </div>
          <div class="font-mono text-sm font-semibold text-slate-800 dark:text-slate-200 break-all">
            {{ registeredEmail }}
          </div>
          <div class="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/60 dark:border-slate-700">
            メール内の <strong class="text-indigo-600 dark:text-indigo-400">「メールアドレスを認証する」</strong> ボタンをクリックすると、本登録が完了し自動的にログインします。（有効期限: 24時間）
          </div>
        </div>

        <!-- 再送信セクション -->
        <div class="p-4 bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 rounded-xl mb-6 text-left">
          <div class="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            メールが届きませんか？
          </div>
          <p class="text-xs text-slate-500 dark:text-slate-400 mb-3">
            迷惑メールフォルダをご確認いただくか、下記より再送信をお試しください。
          </p>

          <div
            v-if="resendSuccess"
            class="mb-3 p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-xs font-medium text-emerald-700 dark:text-emerald-300"
          >
            ✓ {{ resendSuccess }}
          </div>

          <div
            v-if="resendError"
            class="mb-3 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs font-medium text-rose-700 dark:text-rose-300"
          >
            {{ resendError }}
          </div>

          <button
            type="button"
            :disabled="isResending || cooldown > 0"
            class="w-full bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold py-2 px-3 rounded-lg shadow-sm transition-colors disabled:opacity-50"
            @click="onResendVerification"
          >
            <span v-if="cooldown > 0">{{ cooldown }}秒後に再送信可能</span>
            <span v-else-if="isResending">再送信中...</span>
            <span v-else>確認メールを再送信する</span>
          </button>
        </div>

        <NuxtLink
          :to="loginLink"
          data-testid="register-complete-login-link"
          class="inline-block text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 hover:underline"
        >
          ログイン画面へ戻る
        </NuxtLink>
      </div>

      <!-- 2. 通常登録フォーム -->
      <div v-else>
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
                d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
              />
            </svg>
          </div>
          <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
            新規アカウント作成
          </h1>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
            無料登録でAI構造化採点・全演習ケース・弱点復習を始めましょう
          </p>
        </div>

        <!-- Form -->
        <form
          class="space-y-4"
          @submit.prevent="onSubmit"
        >
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">メールアドレス <span class="text-rose-500">*</span></label>
            <input
              v-model="form.email"
              type="email"
              required
              class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
              placeholder="例: user@example.com"
            >
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">ユーザー名 <span class="text-slate-400 dark:text-slate-500 font-normal">(任意)</span></label>
            <input
              v-model="form.username"
              type="text"
              class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
              placeholder="表示名（未入力時はメールから生成）"
            >
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">パスワード <span class="text-rose-500">*</span></label>
            <input
              v-model="form.password"
              type="password"
              required
              minlength="4"
              class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
              placeholder="4文字以上で入力"
            >
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">パスワード（確認） <span class="text-rose-500">*</span></label>
            <input
              v-model="form.confirmPassword"
              type="password"
              required
              class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
              placeholder="もう一度入力"
            >
          </div>

          <div
            v-if="error"
            class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs font-medium text-rose-700 dark:text-rose-300"
          >
            {{ error }}
          </div>

          <button
            type="submit"
            :disabled="isLoading || !isFormValid"
            class="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold py-2.5 px-4 rounded-xl shadow-sm shadow-indigo-200 dark:shadow-none transition-colors disabled:opacity-50"
          >
            {{ isLoading ? '登録処理中...' : 'アカウントを作成' }}
          </button>
        </form>

        <div class="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
          既にアカウントをお持ちですか？
          <NuxtLink
            :to="loginLink"
            data-testid="register-to-login-link"
            class="font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 hover:underline ml-1"
          >
            ログイン
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, computed, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAuth } from '~/composables/useAuth'
import { useAnalytics } from '~/composables/useAnalytics'
import { buildAuthLinkWithRedirect, sanitizeRedirectPath } from '~/utils/redirect'

const route = useRoute()
const { register, resendVerification } = useAuth()
const { trackFunnelEvent } = useAnalytics()

const safeRedirect = computed(() => sanitizeRedirectPath(route.query.redirect))
const loginLink = computed(() => buildAuthLinkWithRedirect('/login', safeRedirect.value))

const form = reactive({
  email: '',
  username: '',
  password: '',
  confirmPassword: '',
})

const isRegistered = ref(false)
const registeredEmail = ref('')
const error = ref<string | null>(null)
const isLoading = ref(false)

// 再送信関連ステート
const isResending = ref(false)
const resendSuccess = ref<string | null>(null)
const resendError = ref<string | null>(null)
const cooldown = ref(0)
let cooldownTimer: ReturnType<typeof setInterval> | null = null

const isFormValid = computed(() => {
  return form.email
    && form.password
    && form.confirmPassword
    && form.password === form.confirmPassword
    && form.password.length >= 4
})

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

  if (!isFormValid.value) {
    error.value = 'フォームに正しく入力してください'
    return
  }

  if (form.password !== form.confirmPassword) {
    error.value = 'パスワードが一致しません'
    return
  }

  isLoading.value = true

  try {
    const result = await register(
      form.email,
      form.password,
      form.username || undefined,
      safeRedirect.value ?? undefined,
    )

    if (result.success) {
      trackFunnelEvent('register_submitted', {
        has_redirect: Boolean(safeRedirect.value),
      })
      registeredEmail.value = form.email
      isRegistered.value = true
      startCooldown(60)
    }
    else {
      error.value = result.message || '新規登録に失敗しました'
    }
  }
  catch {
    error.value = '新規登録処理中にエラーが発生しました'
  }
  finally {
    isLoading.value = false
  }
}

const onResendVerification = async () => {
  if (!registeredEmail.value) return
  isResending.value = true
  resendSuccess.value = null
  resendError.value = null

  try {
    const result = await resendVerification(registeredEmail.value, safeRedirect.value ?? undefined)
    if (result.success) {
      resendSuccess.value = result.message || '確認メールを再送信しました。'
      startCooldown(60)
    }
    else {
      resendError.value = result.message || '再送信に失敗しました。'
      if (result.remainingSeconds) {
        startCooldown(result.remainingSeconds)
      }
    }
  }
  catch {
    resendError.value = '再送信処理中にエラーが発生しました。'
  }
  finally {
    isResending.value = false
  }
}

onUnmounted(() => {
  if (cooldownTimer) clearInterval(cooldownTimer)
})
</script>
