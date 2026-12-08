<template>
  <main class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
    <!-- Hero セクション -->
    <section class="relative overflow-hidden bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 rounded-3xl text-white p-6 sm:p-10 shadow-xl">
      <div class="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div class="max-w-2xl">
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 mb-4">
            <span class="w-2 h-2 rounded-full bg-emerald-400" />
            実践型コードレビュー演習プラットフォーム
          </span>
          <h1 class="text-2xl sm:text-4xl font-extrabold tracking-tight text-white mb-3 leading-tight">
            コードレビューの指摘力を、<br class="hidden sm:inline">実践ケースで磨こう。
          </h1>
          <p class="text-sm sm:text-base text-indigo-100/85 leading-relaxed mb-6">
            AI生成コードや現場のプルリクエストに潜む不具合・セキュリティリスク・設計上の欠陥を見抜く演習プラットフォームへ刷新中です。
          </p>

          <div class="flex flex-wrap items-center gap-3">
            <NuxtLink
              v-if="isLoggedIn"
              to="/profile"
              class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-indigo-900 font-bold text-sm hover:bg-indigo-50 transition-colors shadow-sm"
            >
              マイプロフィールを見る
            </NuxtLink>
            <template v-else>
              <NuxtLink
                to="/register"
                class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-indigo-900 font-bold text-sm hover:bg-indigo-50 transition-colors shadow-sm"
              >
                新規登録して始める
              </NuxtLink>
              <NuxtLink
                to="/login"
                class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-700/60 hover:bg-indigo-700/80 border border-indigo-500/40 text-white font-medium text-sm transition-colors"
              >
                ログイン
              </NuxtLink>
            </template>
          </div>
        </div>

        <!-- 認証ステータスカード -->
        <div class="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-5 sm:p-6 w-full lg:w-80 shrink-0">
          <div class="flex items-center justify-between mb-3">
            <h2 class="text-sm font-semibold text-white/90">
              アカウント状態
            </h2>
            <span
              v-if="isLoggedIn"
              data-testid="home-auth-badge"
              class="text-xs px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-medium border border-emerald-500/30"
            >
              ログイン中
            </span>
            <span
              v-else
              data-testid="home-auth-badge"
              class="text-xs px-2 py-0.5 rounded-md bg-slate-500/30 text-indigo-100 font-medium border border-white/20"
            >
              未ログイン
            </span>
          </div>

          <p
            v-if="isLoggedIn"
            class="text-sm text-indigo-100 leading-relaxed mb-4"
          >
            <span class="font-bold text-white">{{ username || 'ユーザー' }}</span> さんとしてログインしています。学習履歴や復習データはプロフィール画面から確認できます。
          </p>
          <p
            v-else
            class="text-sm text-indigo-100/85 leading-relaxed mb-4"
          >
            ログインすると、今後のコードレビュー演習の履歴や弱点復習データをアカウントに保存できます。
          </p>

          <NuxtLink
            :to="isLoggedIn ? '/profile' : '/login'"
            class="block w-full text-center px-4 py-2 rounded-xl text-xs font-bold bg-white/15 hover:bg-white/25 text-white border border-white/20 transition-colors"
          >
            {{ isLoggedIn ? 'プロフィールへ移動' : 'ログイン画面へ' }}
          </NuxtLink>
        </div>
      </div>
    </section>

    <!-- Phase 1 公開準備中アナウンス -->
    <section
      data-testid="home-phase1-notice"
      class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-xs"
    >
      <div class="flex items-start gap-4">
        <div class="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-xl shrink-0">
          🛠️
        </div>
        <div class="space-y-2">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              コードレビュー演習（Phase 1）を公開準備中です
            </h2>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200">
              Coming Soon
            </span>
          </div>
          <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            実務のプルリクエスト形式の差分（Diff）を読み、バグ・セキュリティ脆弱性・設計上の問題を指摘してAIフィードバックを受けられる演習コンテンツを準備しています。公開まで今しばらくお待ちください。
          </p>
        </div>
      </div>
    </section>

    <!-- 提供予定の演習テーマ -->
    <section class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div class="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800">
        <div class="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center text-lg mb-3">
          🔍
        </div>
        <h3 class="text-sm font-bold text-slate-800 dark:text-slate-200">
          バグ・境界値の見抜き
        </h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
          非同期処理の競合、null/undefined 処理漏れ、オフバイワンなど実務で起きやすい欠陥を題材にします。
        </p>
      </div>

      <div class="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800">
        <div class="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center text-lg mb-3">
          🛡️
        </div>
        <h3 class="text-sm font-bold text-slate-800 dark:text-slate-200">
          セキュリティ観点のレビュー
        </h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
          認可漏れ、インジェクション、機密情報露出などの脆弱性をコード差分から発見する訓練を行います。
        </p>
      </div>

      <div class="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800">
        <div class="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-lg mb-3">
          📈
        </div>
        <h3 class="text-sm font-bold text-slate-800 dark:text-slate-200">
          弱点復習と進捗トラッキング
        </h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
          見落としやすい観点を記録し、プロフィール画面で継続的に振り返れる仕組みを提供します。
        </p>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { useAuth } from '~/composables/useAuth'

const { isLoggedIn, username } = useAuth()
const config = useRuntimeConfig()
const appUrl = (config.public.appUrl || 'http://localhost:3000').replace(/\/+$/, '')

const pageTitle = 'CodeTutor | 実践型コードレビュー演習プラットフォーム'
const pageDescription = 'AI生成コードや現場のプルリクエストに潜む不具合・セキュリティリスク・設計上の欠陥を見抜く実践型コードレビュー演習プラットフォーム。'

useSeoMeta({
  title: pageTitle,
  description: pageDescription,
  ogTitle: pageTitle,
  ogDescription: pageDescription,
  ogType: 'website',
  ogUrl: `${appUrl}/`,
  ogImage: `${appUrl}/ogp.png`,
  twitterCard: 'summary_large_image',
  twitterTitle: pageTitle,
  twitterDescription: pageDescription,
  twitterImage: `${appUrl}/ogp.png`,
})

useHead({
  link: [
    { rel: 'canonical', href: `${appUrl}/` },
  ],
})
</script>
