<!-- layouts/default.vue -->
<template>
  <div class="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans antialiased">
    <!-- グローバル共通ヘッダー -->
    <AppHeader />

    <!-- メインコンテンツエリア -->
    <div class="flex-1">
      <slot />
    </div>

    <!-- 共通フッター -->
    <footer class="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 py-8 text-xs text-slate-500 dark:text-slate-400 transition-colors">
      <div class="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div class="flex flex-col sm:flex-row items-center gap-2 text-center sm:text-left">
          <span class="font-bold text-slate-800 dark:text-slate-200">CodeTutor</span>
          <span>- 実践型コードレビュー演習プラットフォーム</span>
        </div>
        <!--
          Phase 3（有料課金解放）前の法務4ページ設置枠:
          特定商取引法に基づく表記 / 利用規約 / プライバシーポリシー / お問い合わせ
          ※ 初期検証フェーズ（課金一時停止中）はリンク切れ防止のため非表示
        -->
        <div class="flex flex-col sm:flex-row items-center gap-3 text-slate-400 dark:text-slate-500">
          <span>初期検証フェーズ（アプリ内課金一時停止中）</span>
          <span class="hidden sm:inline">•</span>
          <span>© 2026 CodeTutor. All rights reserved.</span>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import AppHeader from '~/components/ui/AppHeader.vue'
</script>
