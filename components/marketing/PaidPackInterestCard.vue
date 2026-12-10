<template>
  <aside
    v-if="hasAnyLink"
    data-testid="paid-pack-interest-card"
    class="rounded-2xl border border-amber-200/80 dark:border-amber-800/60 bg-gradient-to-br from-amber-50/80 via-white to-indigo-50/50 dark:from-amber-950/30 dark:via-slate-900 dark:to-indigo-950/30 shadow-xs"
    :class="compact ? 'p-4 sm:p-5' : 'p-6 sm:p-8'"
  >
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
      <div class="space-y-2 max-w-2xl">
        <div class="flex flex-wrap items-center gap-2">
          <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60">
            有料演習パック（買い切り予定）・先行案内
          </span>
          <span class="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            ※ 現在は検証フェーズのためアプリ内課金は行っていません
          </span>
        </div>

        <h2
          class="font-extrabold text-slate-900 dark:text-slate-100 leading-snug"
          :class="compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'"
        >
          より実践的なテーマ別コードレビュー演習パックにご興味はありますか？
        </h2>

        <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          セキュリティ・非同期競合・DB設計・AI生成コード監査など、実務特化ケースをまとめた買い切りパックおよび解説本を準備中です。公開時の先行案内や Zenn 本の詳細はこちらからご確認いただけます。
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5 shrink-0">
        <a
          v-if="safeWaitlistUrl"
          :href="safeWaitlistUrl"
          target="_blank"
          rel="noopener noreferrer"
          data-testid="paid-pack-waitlist-link"
          class="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs transition-colors"
          @click="handleCtaClick('waitlist')"
        >
          先行案内・事前登録する ↗
        </a>
        <a
          v-if="safeZennBookUrl"
          :href="safeZennBookUrl"
          target="_blank"
          rel="noopener noreferrer"
          data-testid="paid-pack-zenn-link"
          class="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-amber-900 dark:text-amber-200 bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors"
          @click="handleCtaClick('zenn_book')"
        >
          Zenn 解説本を見る ↗
        </a>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useAuth } from '~/composables/useAuth'
import {
  useAnalytics,
  type PaidPackCtaLocation,
  type PaidPackCtaType,
} from '~/composables/useAnalytics'

const props = withDefaults(defineProps<{
  location: PaidPackCtaLocation
  caseId?: string
  compact?: boolean
}>(), {
  caseId: undefined,
  compact: false,
})

const config = useRuntimeConfig()
const { isLoggedIn } = useAuth()
const { trackFunnelEvent } = useAnalytics()

const sanitizeExternalUrl = (raw?: unknown): string | null => {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString()
    }
    return null
  }
  catch {
    return null
  }
}

const safeWaitlistUrl = computed(() => sanitizeExternalUrl(config.public.waitlistUrl))
const safeZennBookUrl = computed(() => sanitizeExternalUrl(config.public.zennBookUrl))
const hasAnyLink = computed(() => Boolean(safeWaitlistUrl.value || safeZennBookUrl.value))

const handleCtaClick = (ctaType: PaidPackCtaType) => {
  trackFunnelEvent('paid_pack_cta_clicked', {
    cta_type: ctaType,
    cta_location: props.location,
    is_guest: !isLoggedIn.value,
    ...(props.caseId ? { case_id: props.caseId } : {}),
  })
}
</script>
