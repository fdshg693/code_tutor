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
    <footer class="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 py-8 text-center text-xs text-slate-500 dark:text-slate-400 transition-colors">
      <div class="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div class="flex items-center gap-2">
          <span class="font-bold text-slate-800 dark:text-slate-200">CodeTutor SQL Studio</span>
          <span>- 実践型SQL学習プラットフォーム</span>
        </div>
        <div class="text-slate-400 dark:text-slate-500">
          © 2026 CodeTutor. All rights reserved.
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import AppHeader from '~/components/ui/AppHeader.vue'
</script>
