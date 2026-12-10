<template>
  <aside
    data-testid="guest-trial-banner"
    class="rounded-2xl bg-gradient-to-r from-indigo-50 via-sky-50 to-emerald-50/70 dark:from-indigo-950/60 dark:via-slate-900 dark:to-emerald-950/40 border border-indigo-200/80 dark:border-indigo-800/60 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
  >
    <div class="space-y-1">
      <div class="flex flex-wrap items-center gap-2">
        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
          ログイン不要・無料体験中
        </span>
        <span class="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
          PR 差分の確認とレビュー記述をお試しいただけます
        </span>
      </div>
      <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        入力したレビュー下書きはブラウザに一時保存され、無料登録・ログイン後にそのまま AI 構造化採点と弱点記録へ引き継げます。
      </p>
    </div>

    <div class="flex flex-wrap items-center gap-2 shrink-0">
      <NuxtLink
        :to="registerLink"
        data-testid="guest-trial-banner-register"
        class="inline-flex items-center justify-center px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs transition-colors"
        @click="trackSignupClick('register')"
      >
        無料登録して AI 採点を使う
      </NuxtLink>
      <NuxtLink
        :to="loginLink"
        data-testid="guest-trial-banner-login"
        class="inline-flex items-center justify-center px-3.5 py-2 rounded-xl text-xs font-semibold text-indigo-700 dark:text-indigo-200 bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-700 hover:bg-indigo-50 dark:hover:bg-slate-700 transition-colors"
        @click="trackSignupClick('login')"
      >
        ログイン
      </NuxtLink>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useAnalytics } from '~/composables/useAnalytics'
import { buildAuthLinkWithRedirect } from '~/utils/redirect'

const props = defineProps<{
  redirectPath: string
  caseId?: string
}>()

const { trackFunnelEvent } = useAnalytics()

const registerLink = computed(() => buildAuthLinkWithRedirect('/register', props.redirectPath))
const loginLink = computed(() => buildAuthLinkWithRedirect('/login', props.redirectPath))

const trackSignupClick = (target: 'register' | 'login') => {
  trackFunnelEvent('signup_cta_clicked', {
    cta_location: 'guest_trial_banner',
    target,
    is_guest: true,
    ...(props.caseId ? { case_id: props.caseId } : {}),
  })
}
</script>
