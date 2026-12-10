<template>
  <div class="max-w-md mx-auto my-12 sm:my-16 px-4">
    <div class="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8 text-center">
      <!-- 1. Loading State -->
      <div
        v-if="status === 'loading'"
        class="py-8"
      >
        <div class="w-14 h-14 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin mx-auto mb-5" />
        <h1 class="text-xl font-bold text-slate-900 mb-2">
          メールアドレスを検証中...
        </h1>
        <p class="text-sm text-slate-500">
          アカウントの確認を行っています。しばらくお待ちください。
        </p>
      </div>

      <!-- 2. Success State -->
      <div
        v-else-if="status === 'success'"
        class="py-6"
      >
        <div class="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4 shadow-sm shadow-emerald-100">
          <svg
            class="w-8 h-8"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2.5"
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>
        <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mb-2">
          メールアドレスの確認が完了しました！
        </h1>
        <p class="text-sm text-slate-600 mb-6">
          Code Tutor へようこそ。アカウントの本登録が完了し、自動的にログインしました。
        </p>

        <div class="p-4 bg-slate-50 border border-slate-200/80 rounded-xl mb-6 text-xs text-slate-500">
          <span class="font-semibold text-indigo-600">{{ countdown }}秒後</span> に{{ safeRedirect ? '元の画面' : 'ホーム画面' }}へ自動移動します...
        </div>

        <NuxtLink
          :to="redirectTarget"
          data-testid="verify-email-redirect-link"
          class="inline-block w-full bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold py-2.5 px-4 rounded-xl shadow-sm shadow-indigo-200 transition-colors"
        >
          {{ safeRedirect ? '元の画面へ戻る' : '今すぐ演習を始める' }}
        </NuxtLink>
      </div>

      <!-- 3. Error State -->
      <div
        v-else-if="status === 'error'"
        class="py-6"
      >
        <div class="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4 shadow-sm shadow-rose-100">
          <svg
            class="w-8 h-8"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mb-2">
          検証に失敗しました
        </h1>
        <p class="text-sm text-rose-600 font-medium mb-6">
          {{ errorMessage }}
        </p>

        <!-- Resend verification form -->
        <div class="p-5 bg-slate-50 border border-slate-200/80 rounded-2xl text-left mb-6">
          <h2 class="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
            確認メールの再送信
          </h2>
          <p class="text-xs text-slate-500 mb-3">
            ご登録のメールアドレスを入力して再送信ボタンを押してください。
          </p>

          <form
            class="space-y-3"
            @submit.prevent="onResend"
          >
            <input
              v-model="resendEmail"
              type="email"
              required
              class="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              placeholder="user@example.com"
            >

            <div
              v-if="resendSuccessMessage"
              class="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700"
            >
              {{ resendSuccessMessage }}
            </div>

            <div
              v-if="resendErrorMessage"
              class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700"
            >
              {{ resendErrorMessage }}
            </div>

            <button
              type="submit"
              :disabled="isResending || cooldown > 0"
              class="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold py-2 px-3 rounded-xl transition-colors disabled:opacity-50"
            >
              <span v-if="cooldown > 0">{{ cooldown }}秒後に再送信可能</span>
              <span v-else-if="isResending">送信中...</span>
              <span v-else>確認メールを再送信する</span>
            </button>
          </form>
        </div>

        <div class="flex items-center justify-center gap-4 text-xs">
          <NuxtLink
            :to="loginLink"
            class="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
          >
            ログイン画面へ
          </NuxtLink>
          <span class="text-slate-300">|</span>
          <NuxtLink
            :to="registerLink"
            class="font-semibold text-slate-600 hover:text-slate-800 hover:underline"
          >
            新規登録へ
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from '~/composables/useAuth'
import { useAnalytics } from '~/composables/useAnalytics'
import { buildAuthLinkWithRedirect, sanitizeRedirectPath } from '~/utils/redirect'

const route = useRoute()
const router = useRouter()
const { verifyEmail, resendVerification } = useAuth()
const { trackFunnelEvent } = useAnalytics()

const safeRedirect = computed(() => sanitizeRedirectPath(route.query.redirect))
const redirectTarget = computed(() => safeRedirect.value || '/')
const loginLink = computed(() => buildAuthLinkWithRedirect('/login', safeRedirect.value))
const registerLink = computed(() => buildAuthLinkWithRedirect('/register', safeRedirect.value))

const status = ref<'loading' | 'success' | 'error'>('loading')
const errorMessage = ref('検証リンクが無効か、有効期限が切れています。')
const countdown = ref(3)
let timer: ReturnType<typeof setInterval> | null = null

// 再送信ステート
const resendEmail = ref('')
const isResending = ref(false)
const resendSuccessMessage = ref<string | null>(null)
const resendErrorMessage = ref<string | null>(null)
const cooldown = ref(0)
let cooldownTimer: ReturnType<typeof setInterval> | null = null

const startCountdown = () => {
  timer = setInterval(() => {
    countdown.value--
    if (countdown.value <= 0) {
      if (timer) clearInterval(timer)
      router.push(redirectTarget.value)
    }
  }, 1000)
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

const onResend = async () => {
  if (!resendEmail.value) return
  isResending.value = true
  resendSuccessMessage.value = null
  resendErrorMessage.value = null

  try {
    const result = await resendVerification(resendEmail.value, safeRedirect.value ?? undefined)
    if (result.success) {
      resendSuccessMessage.value = result.message || '確認メールを再送信しました。'
      startCooldown(60)
    }
    else {
      resendErrorMessage.value = result.message || '再送信に失敗しました。'
      if (result.remainingSeconds) {
        startCooldown(result.remainingSeconds)
      }
    }
  }
  catch {
    resendErrorMessage.value = '再送信処理中にエラーが発生しました。'
  }
  finally {
    isResending.value = false
  }
}

onMounted(async () => {
  const token = route.query.token as string | undefined

  if (!token) {
    status.value = 'error'
    errorMessage.value = '検証トークンが見つかりません。メール内のリンクを再度ご確認ください。'
    return
  }

  const result = await verifyEmail(token)

  if (result.success) {
    trackFunnelEvent('email_verified', {
      has_redirect: Boolean(safeRedirect.value),
    })
    status.value = 'success'
    startCountdown()
  }
  else {
    status.value = 'error'
    errorMessage.value = result.message || 'メールアドレスの検証に失敗しました。'
  }
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
  if (cooldownTimer) clearInterval(cooldownTimer)
})
</script>
