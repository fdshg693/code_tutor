<template>
  <div class="max-w-5xl mx-auto px-4 sm:px-6 py-10">
    <!-- Header -->
    <div class="text-center max-w-2xl mx-auto mb-10">
      <span class="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60 mb-3">
        <span>👑</span> 学習プラン
      </span>
      <h1 class="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
        シンプルでわかりやすい料金プラン
      </h1>
      <p class="text-sm text-slate-600 dark:text-slate-400 mt-2">
        全問題の実行・解析は完全無料。AI学習アシスタントをより多く活用したい方向けにお手頃なBasicプランをご用意しています。
      </p>
    </div>

    <!-- Success/Cancel Messages -->
    <div
      v-if="route.query.success"
      class="mb-8 p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 rounded-2xl flex items-center gap-3 text-sm"
    >
      <span class="text-lg">🎉</span>
      <div>
        <p class="font-bold">
          サブスクリプションが正常に開始されました！
        </p>
        <p class="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5">
          Basicプラン（月1,000回のAIアシスタント機能）がご利用いただけます。
        </p>
      </div>
    </div>

    <div
      v-if="route.query.canceled"
      class="mb-8 p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 rounded-2xl flex items-center gap-3 text-sm"
    >
      <span class="text-lg">ℹ️</span>
      <div>
        <p class="font-bold">
          手続きがキャンセルされました。
        </p>
        <p class="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
          いつでも再開いただけます。
        </p>
      </div>
    </div>

    <!-- Current Subscription Status & AI Quota Meter -->
    <div
      v-if="subscriptionStatus"
      class="mb-8 p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs space-y-5"
    >
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex items-center gap-3.5">
          <div
            class="w-11 h-11 rounded-xl flex items-center justify-center font-bold text-xl shadow-xs"
            :class="subscriptionStatus.hasSubscription ? 'bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-emerald-600 dark:text-emerald-400' : 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'"
          >
            {{ subscriptionStatus.hasSubscription ? '✓' : '○' }}
          </div>
          <div>
            <h3 class="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              現在の契約ステータス
            </h3>
            <p class="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              {{ subscriptionStatus.hasSubscription ? 'Basicプラン契約中 (アクティブ)' : 'Freeプラン利用中' }}
            </p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
          <div
            v-if="subscriptionStatus.subscriptionStatus !== 'none'"
            class="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-200/60 dark:border-slate-700 font-medium"
          >
            ステータス: <span class="font-bold text-slate-800 dark:text-slate-200">{{ getStatusText(subscriptionStatus.subscriptionStatus) }}</span>
          </div>
          <button
            v-if="subscriptionStatus.hasCustomerPortal || subscriptionStatus.hasSubscription"
            :disabled="isPortalLoading"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 active:bg-slate-300 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-lg border border-slate-300/80 dark:border-slate-700 transition-colors disabled:opacity-50"
            @click="openCustomerPortal"
          >
            <span v-if="isPortalLoading">処理中...</span>
            <template v-else>
              <svg
                class="w-3.5 h-3.5 text-slate-500 dark:text-slate-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
              <span>契約・支払い方法の管理</span>
            </template>
          </button>
        </div>
      </div>

      <!-- AI Usage Quota Meter Section -->
      <div class="pt-4 border-t border-slate-100 dark:border-slate-800">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
          <div class="flex items-center gap-2">
            <span class="inline-flex items-center justify-center w-5 h-5 rounded-md bg-purple-100 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 text-xs font-bold">
              ⚡
            </span>
            <span class="text-xs font-bold text-slate-800 dark:text-slate-200">
              当月のAIアシスタント利用量
            </span>
          </div>
          <div class="text-xs font-semibold text-slate-700 dark:text-slate-300">
            <span class="text-sm font-extrabold text-purple-600 dark:text-purple-400">{{ subscriptionStatus.aiUsageCount ?? 0 }}</span>
            <span class="text-slate-400 dark:text-slate-500"> / {{ subscriptionStatus.aiUsageLimit ?? (subscriptionStatus.hasSubscription ? 1000 : 50) }} 回</span>
            <span class="text-slate-500 dark:text-slate-400 font-normal ml-1.5">
              (残り {{ subscriptionStatus.aiUsageRemaining ?? Math.max(0, (subscriptionStatus.aiUsageLimit ?? (subscriptionStatus.hasSubscription ? 1000 : 50)) - (subscriptionStatus.aiUsageCount ?? 0)) }} 回)
            </span>
          </div>
        </div>

        <!-- Progress Bar -->
        <div class="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-200/60 dark:border-slate-700">
          <div
            class="h-full rounded-full transition-all duration-300"
            :class="(subscriptionStatus.aiUsageRemaining ?? 1) <= 0 ? 'bg-rose-500' : ((subscriptionStatus.aiUsageRemaining ?? 10) <= 5 ? 'bg-amber-500' : 'bg-purple-600 dark:bg-purple-500')"
            :style="{ width: `${quotaProgressPercent}%` }"
          />
        </div>

        <div class="flex items-center justify-between mt-2 text-[11px] text-slate-400 dark:text-slate-500">
          <span>利用率: {{ quotaProgressPercent }}%</span>
          <span v-if="formattedResetDate">次回リセット予定: {{ formattedResetDate }}</span>
        </div>
      </div>
    </div>

    <!-- Subscription Plans (Free vs Basic) -->
    <div class="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto items-stretch">
      <!-- Free Plan -->
      <div class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm hover:shadow-md transition-all p-7 border border-slate-200/90 dark:border-slate-800 flex flex-col justify-between">
        <div>
          <div class="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
            Free
          </div>
          <h3 class="text-xl font-bold text-slate-800 dark:text-slate-100 mb-2">
            フリープラン
          </h3>
          <div class="flex items-baseline gap-1 my-4">
            <span class="text-3xl font-extrabold text-slate-900 dark:text-slate-100">¥0</span>
            <span class="text-xs text-slate-500 dark:text-slate-400 font-medium">/ 永久無料</span>
          </div>
          <p class="text-xs text-slate-500 dark:text-slate-400 mb-6">
            すべての基本機能と月50回のAIサポートを含む、独学に最適な無料プランです。
          </p>
          <ul class="text-xs text-slate-600 dark:text-slate-300 space-y-3 pt-6 border-t border-slate-100 dark:border-slate-800">
            <li class="flex items-center gap-2.5">
              <svg
                class="w-4 h-4 text-emerald-500 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <span><strong>全SQL問題の解答 & 実行</strong>（無制限）</span>
            </li>
            <li class="flex items-center gap-2.5">
              <svg
                class="w-4 h-4 text-emerald-500 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <span><strong>高度なSQL・デッドロック解析</strong>（無制限）</span>
            </li>
            <li class="flex items-center gap-2.5">
              <svg
                class="w-4 h-4 text-emerald-500 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <span><strong>学習進捗・正解記録の保存</strong>（無制限）</span>
            </li>
            <li class="flex items-center gap-2.5 font-medium text-slate-800 dark:text-slate-200">
              <svg
                class="w-4 h-4 text-indigo-500 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
              <span><strong>AI学習アシスタント: 月50回まで</strong></span>
            </li>
            <li class="flex items-center gap-2.5 text-slate-400 dark:text-slate-500">
              <svg
                class="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <span>コミュニティサポート</span>
            </li>
          </ul>
        </div>
        <div class="mt-8">
          <div
            v-if="isLoggedIn && !subscriptionStatus?.hasSubscription"
            class="w-full text-center py-2.5 px-4 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
          >
            ✓ 現在利用中のプラン
          </div>
          <NuxtLink
            v-else-if="!isLoggedIn"
            to="/register"
            class="block w-full text-center bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-800 dark:text-slate-200 font-semibold py-2.5 px-4 rounded-xl text-xs transition-colors"
          >
            無料で始める
          </NuxtLink>
          <div
            v-else
            class="w-full text-center py-2.5 px-4 rounded-xl text-xs text-slate-400 dark:text-slate-500"
          >
            基本プラン
          </div>
        </div>
      </div>

      <!-- Basic Plan (Highlighted) -->
      <div class="bg-white dark:bg-slate-900 rounded-2xl shadow-xl shadow-indigo-100 dark:shadow-none p-7 border-2 border-indigo-600 dark:border-indigo-500 relative flex flex-col justify-between transform md:-translate-y-1">
        <div class="absolute -top-3 left-1/2 transform -translate-x-1/2">
          <span class="bg-indigo-600 text-white text-[11px] font-bold px-3 py-0.5 rounded-full shadow-sm">おすすめ</span>
        </div>
        <div>
          <div class="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
            Basic
          </div>
          <h3 class="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
            ベーシックプラン
          </h3>
          <div class="flex items-baseline gap-1 my-4">
            <span class="text-3xl font-extrabold text-slate-900 dark:text-slate-100">¥300</span>
            <span class="text-xs text-slate-500 dark:text-slate-400 font-medium">/ 月 (税込)</span>
          </div>
          <p class="text-xs text-slate-500 dark:text-slate-400 mb-6">
            月1,000回のAI質問枠で、疑問を即座に解消しながら学習を加速させたい方向けのプランです。
          </p>
          <ul class="text-xs text-slate-600 dark:text-slate-300 space-y-3 pt-6 border-t border-slate-100 dark:border-slate-800">
            <li class="flex items-center gap-2.5 font-medium text-slate-800 dark:text-slate-200">
              <svg
                class="w-4 h-4 text-emerald-500 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <span><strong>フリープランの全機能</strong>（無制限）</span>
            </li>
            <li class="flex items-center gap-2.5 font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50/70 dark:bg-indigo-950/40 p-2 rounded-lg border border-indigo-100 dark:border-indigo-800/60">
              <svg
                class="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
              <span><strong>AI学習アシスタント: 月1,000回まで</strong></span>
            </li>
            <li class="flex items-center gap-2.5">
              <svg
                class="w-4 h-4 text-emerald-500 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <span><strong>全問題・高度なSQL/デッドロック解析</strong>（無制限）</span>
            </li>
            <li class="flex items-center gap-2.5">
              <svg
                class="w-4 h-4 text-emerald-500 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <span><strong>優先サポート対応</strong></span>
            </li>
          </ul>
        </div>
        <div class="mt-8">
          <button
            :disabled="isLoading || (isLoggedIn && subscriptionStatus?.hasSubscription)"
            class="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 px-4 rounded-xl text-xs shadow-sm shadow-indigo-200 dark:shadow-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            @click="subscribe('price_basic')"
          >
            {{ getButtonText('basic') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Login prompt for non-authenticated users -->
    <div
      v-if="!isLoggedIn"
      class="mt-10 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 max-w-xl mx-auto"
    >
      <h3 class="text-sm font-bold text-slate-800 dark:text-slate-200 mb-1">
        プランを開始するにはログインが必要です
      </h3>
      <p class="text-xs text-slate-500 dark:text-slate-400 mb-4">
        アカウントをお持ちでない方も1分で新規登録できます。
      </p>
      <NuxtLink
        to="/login"
        class="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-5 py-2.5 rounded-xl shadow-sm shadow-indigo-200 dark:shadow-none transition-colors"
      >
        ログイン / 新規登録へ進む
      </NuxtLink>
    </div>

    <!-- Note about test mode -->
    <div class="mt-8 p-4 bg-slate-100 dark:bg-slate-800/60 rounded-xl text-center max-w-xl mx-auto border border-transparent dark:border-slate-700">
      <p class="text-xs text-slate-500 dark:text-slate-400">
        💡 これは学習プラットフォームのテスト決済環境です。テストカードのみが使用されます。
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useAuth } from '~/composables/useAuth'
import { useRoute } from 'vue-router'

interface SubscriptionStatus {
  hasSubscription: boolean
  subscriptionStatus: string
  subscriptionId?: string | null
  subscriptionTier?: string
  currentPeriodEnd?: number | null
  cancelAtPeriodEnd?: boolean
  aiUsageCount?: number
  aiUsageLimit?: number
  aiUsageRemaining?: number
  aiUsageResetAt?: number | null
  isAiQuotaExceeded?: boolean
  hasCustomerPortal?: boolean
}

// Page meta
definePageMeta({
  title: 'サブスクリプション',
})

const route = useRoute()
const { isLoggedIn } = useAuth()

const subscriptionStatus = ref<SubscriptionStatus | null>(null)
const isLoading = ref(false)
const isPortalLoading = ref(false)

const quotaProgressPercent = computed(() => {
  if (!subscriptionStatus.value) return 0
  const limit = subscriptionStatus.value.aiUsageLimit || (subscriptionStatus.value.hasSubscription ? 1000 : 50)
  const count = subscriptionStatus.value.aiUsageCount || 0
  return Math.min(100, Math.round((count / limit) * 100))
})

const formattedResetDate = computed(() => {
  if (!subscriptionStatus.value?.aiUsageResetAt) return ''
  try {
    const date = new Date(subscriptionStatus.value.aiUsageResetAt)
    return date.toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }
  catch {
    return ''
  }
})

// Get subscription status if user is logged in
const fetchSubscriptionStatus = async () => {
  if (!isLoggedIn.value) return

  try {
    const response = await fetch('/api/stripe/subscription-status', {
      credentials: 'include',
    })

    if (response.ok) {
      subscriptionStatus.value = await response.json()
    }
  }
  catch (error) {
    console.error('Failed to fetch subscription status:', error)
  }
}

// Open Customer Portal for billing management & cancellation
const openCustomerPortal = async () => {
  if (!isLoggedIn.value) return

  isPortalLoading.value = true

  try {
    const response = await fetch('/api/stripe/create-portal-session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    })

    if (response.ok) {
      const data = await response.json()
      if (data.url) {
        window.location.href = data.url
      }
    }
    else {
      const error = await response.json()
      alert('ポータルへのアクセスに失敗しました: ' + (error.statusMessage || 'エラーが発生しました'))
    }
  }
  catch (error) {
    console.error('Portal session error:', error)
    alert('エラーが発生しました。しばらく後でもう一度お試しください。')
  }
  finally {
    isPortalLoading.value = false
  }
}

// Subscribe function
const subscribe = async (priceId: string) => {
  if (!isLoggedIn.value) {
    await navigateTo('/login')
    return
  }

  isLoading.value = true

  try {
    const response = await fetch('/api/stripe/create-checkout-session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ priceId }),
    })

    if (response.ok) {
      const data = await response.json()
      // Redirect to Stripe checkout
      window.location.href = data.url
    }
    else {
      const error = await response.json()
      alert('エラーが発生しました: ' + error.statusMessage)
    }
  }
  catch (error) {
    console.error('Subscription error:', error)
    alert('エラーが発生しました。しばらく後でもう一度お試しください。')
  }
  finally {
    isLoading.value = false
  }
}

// Helper functions
const getStatusText = (status: string) => {
  const statusMap: Record<string, string> = {
    active: 'アクティブ',
    canceled: 'キャンセル済み',
    past_due: '支払い遅延',
    incomplete: '不完全',
    trialing: 'トライアル中',
  }
  return statusMap[status] || status
}

const getButtonText = (_plan: string) => {
  if (!isLoggedIn.value) {
    return 'ログインして開始'
  }

  if (isLoading.value) {
    return '処理中...'
  }

  if (subscriptionStatus.value?.hasSubscription) {
    return '契約中 (アクティブ)'
  }

  return 'Basicプランを開始する (¥300/月)'
}

// Load subscription status on mount
onMounted(() => {
  fetchSubscriptionStatus()
})

// Watch for login state changes
watch(() => isLoggedIn.value, (newValue) => {
  if (newValue) {
    fetchSubscriptionStatus()
  }
  else {
    subscriptionStatus.value = null
  }
})
</script>
