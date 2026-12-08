<template>
  <div class="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8">
    <!-- Header -->
    <div class="text-center max-w-2xl mx-auto">
      <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 mb-3">
        <span>🛠️</span> 初期検証フェーズ
      </span>
      <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
        プラン・AI利用枠のご案内
      </h1>
      <p class="text-sm text-slate-600 dark:text-slate-400 mt-2">
        現在のアプリ内課金ステータスと、ログイン中アカウントのAI利用枠を確認できます。
      </p>
    </div>

    <!-- Billing Paused Notice -->
    <section
      data-testid="billing-paused-notice"
      class="p-6 sm:p-8 bg-white dark:bg-slate-900 border border-amber-200/90 dark:border-amber-800/60 rounded-2xl shadow-xs space-y-4"
    >
      <div class="flex items-start gap-3.5">
        <div class="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200/80 dark:border-amber-800/60 flex items-center justify-center text-lg shrink-0">
          ⏸️
        </div>
        <div class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
            アプリ内課金は現在一時停止中です
          </h2>
          <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            CodeTutor は現在、実践型コードレビュー演習の初期検証フェーズにあるため、アプリ内の有料プラン購入・課金受付を一時停止しています。
          </p>
          <p class="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            今後の有料パック（単発買い切り型を想定）の開放にあたっては、事前に以下の法務・運営情報ページを整備したうえで公開します。
          </p>
        </div>
      </div>

      <div class="pt-4 border-t border-slate-100 dark:border-slate-800">
        <h3 class="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2.5">
          課金開放前に整備予定の法務ページ（4項目）
        </h3>
        <ul class="grid sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-400">
          <li class="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
            <span class="text-amber-500">•</span>
            <span>特定商取引法に基づく表記</span>
          </li>
          <li class="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
            <span class="text-amber-500">•</span>
            <span>利用規約</span>
          </li>
          <li class="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
            <span class="text-amber-500">•</span>
            <span>プライバシーポリシー</span>
          </li>
          <li class="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
            <span class="text-amber-500">•</span>
            <span>お問い合わせ窓口</span>
          </li>
        </ul>
      </div>
    </section>

    <!-- Current AI Quota Meter (Logged-in users) -->
    <section
      v-if="isLoggedIn && subscriptionStatus"
      class="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs space-y-5"
    >
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            現在の利用ステータス
          </h2>
          <p class="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
            {{ subscriptionStatus.hasSubscription ? 'Basicプラン（既存契約）' : 'Freeプラン（初期検証枠）' }}
          </p>
        </div>
        <div
          v-if="subscriptionStatus.subscriptionStatus !== 'none'"
          class="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-200/60 dark:border-slate-700 font-medium self-start sm:self-center"
        >
          ステータス: <span class="font-bold text-slate-800 dark:text-slate-200">{{ getStatusText(subscriptionStatus.subscriptionStatus) }}</span>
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
            <span class="text-slate-400 dark:text-slate-500"> / {{ aiUsageLimit }} 回</span>
            <span class="text-slate-500 dark:text-slate-400 font-normal ml-1.5">
              (残り {{ aiUsageRemaining }} 回)
            </span>
          </div>
        </div>

        <!-- Progress Bar -->
        <div class="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-200/60 dark:border-slate-700">
          <div
            class="h-full rounded-full transition-all duration-300"
            :class="aiUsageRemaining <= 0 ? 'bg-rose-500' : (aiUsageRemaining <= 5 ? 'bg-amber-500' : 'bg-purple-600 dark:bg-purple-500')"
            :style="{ width: `${quotaProgressPercent}%` }"
          />
        </div>

        <div class="flex items-center justify-between mt-2 text-[11px] text-slate-400 dark:text-slate-500">
          <span>利用率: {{ quotaProgressPercent }}%</span>
          <span v-if="formattedResetDate">次回リセット予定: {{ formattedResetDate }}</span>
        </div>
      </div>
    </section>

    <!-- Login prompt for non-authenticated users -->
    <section
      v-if="!isLoggedIn"
      class="text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6"
    >
      <h2 class="text-sm font-bold text-slate-800 dark:text-slate-200 mb-1">
        AI利用枠を確認するにはログインが必要です
      </h2>
      <p class="text-xs text-slate-500 dark:text-slate-400 mb-4">
        ログインすると、当月のAI利用回数と残り利用枠を確認できます。
      </p>
      <NuxtLink
        to="/login"
        class="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-5 py-2.5 rounded-xl shadow-sm shadow-indigo-200 dark:shadow-none transition-colors"
      >
        ログイン画面へ進む
      </NuxtLink>
    </section>

    <!-- Back link -->
    <div class="text-center">
      <NuxtLink
        to="/"
        class="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
      >
        ← トップページへ戻る
      </NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useAuth } from '~/composables/useAuth'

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

definePageMeta({
  title: 'プラン・AI利用枠のご案内',
})

const { isLoggedIn } = useAuth()
const subscriptionStatus = ref<SubscriptionStatus | null>(null)

const aiUsageLimit = computed(() => {
  if (!subscriptionStatus.value) return 50
  return subscriptionStatus.value.aiUsageLimit ?? (subscriptionStatus.value.hasSubscription ? 1000 : 50)
})

const aiUsageRemaining = computed(() => {
  if (!subscriptionStatus.value) return 0
  if (subscriptionStatus.value.aiUsageRemaining !== undefined) {
    return subscriptionStatus.value.aiUsageRemaining
  }
  return Math.max(0, aiUsageLimit.value - (subscriptionStatus.value.aiUsageCount ?? 0))
})

const quotaProgressPercent = computed(() => {
  if (!subscriptionStatus.value) return 0
  const count = subscriptionStatus.value.aiUsageCount ?? 0
  return Math.min(100, Math.round((count / aiUsageLimit.value) * 100))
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

onMounted(() => {
  fetchSubscriptionStatus()
})

watch(() => isLoggedIn.value, (newValue) => {
  if (newValue) {
    fetchSubscriptionStatus()
  }
  else {
    subscriptionStatus.value = null
  }
})
</script>
