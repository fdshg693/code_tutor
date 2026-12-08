<!-- components/ui/AppHeader.vue -->
<template>
  <header class="sticky top-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex items-center justify-between h-16">
        <!-- 1. 左側: ロゴ & ブランド名 -->
        <div class="flex items-center gap-3">
          <NuxtLink
            to="/"
            class="flex items-center gap-2.5 group"
          >
            <div class="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm shadow-indigo-200 dark:shadow-none group-hover:bg-indigo-700 transition-colors">
              <svg
                class="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4"
                />
              </svg>
            </div>
            <div class="flex flex-col">
              <span class="text-base font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">CodeTutor</span>
              <span class="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 tracking-wider uppercase -mt-0.5">SQL Studio</span>
            </div>
          </NuxtLink>
        </div>

        <!-- 2. 中央: デスクトップ用ナビゲーション -->
        <nav class="hidden md:flex items-center gap-1 lg:gap-2">
          <!-- メインリンク -->
          <NuxtLink
            to="/"
            class="px-3 py-2 rounded-lg text-sm font-medium transition-colors"
            :class="route.path === '/' ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 font-semibold' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'"
          >
            問題一覧
          </NuxtLink>

          <NuxtLink
            to="/sql/random"
            class="px-3 py-2 rounded-lg text-sm font-medium transition-colors"
            :class="route.path.startsWith('/sql/random') ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 font-semibold' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'"
          >
            ランダム問題
          </NuxtLink>

          <NuxtLink
            to="/sql/review"
            class="px-3 py-2 rounded-lg text-sm font-medium transition-colors"
            :class="route.path.startsWith('/sql/review') ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 font-semibold' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'"
          >
            復習
          </NuxtLink>

          <NuxtLink
            to="/sql/generator"
            class="px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5"
            :class="route.path.startsWith('/sql/generator') ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 font-semibold' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'"
          >
            <span class="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            AI問題生成
          </NuxtLink>

          <!-- ドロップダウン: 学習資料 -->
          <div
            ref="referenceMenuRef"
            class="relative"
          >
            <button
              type="button"
              class="px-3 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1 transition-colors"
              :class="{ 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 font-semibold': isReferenceActive }"
              @click="toggleReferenceMenu"
            >
              <span>資料・解説</span>
              <svg
                class="w-4 h-4 transition-transform duration-200"
                :class="{ 'rotate-180': isReferenceOpen }"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>
            <Transition
              enter-active-class="transition duration-150 ease-out"
              enter-from-class="opacity-0 translate-y-1 scale-95"
              enter-to-class="opacity-100 translate-y-0 scale-100"
              leave-active-class="transition duration-100 ease-in"
              leave-from-class="opacity-100 translate-y-0 scale-100"
              leave-to-class="opacity-0 translate-y-1 scale-95"
            >
              <div
                v-if="isReferenceOpen"
                class="absolute left-0 top-full mt-2 w-52 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200/80 dark:border-slate-800 py-1.5 z-50 origin-top-left"
              >
                <NuxtLink
                  to="/sql/allTables"
                  class="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                  @click="isReferenceOpen = false"
                >
                  <svg
                    class="w-4 h-4 text-slate-400 dark:text-slate-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                  テーブル一覧
                </NuxtLink>
                <NuxtLink
                  to="/sql/explanation"
                  class="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                  @click="isReferenceOpen = false"
                >
                  <svg
                    class="w-4 h-4 text-slate-400 dark:text-slate-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                    />
                  </svg>
                  SQL文の説明
                </NuxtLink>
              </div>
            </Transition>
          </div>

          <!-- ドロップダウン: その他ツール -->
          <div
            ref="extraMenuRef"
            class="relative"
          >
            <button
              type="button"
              class="px-3 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1 transition-colors"
              @click="toggleExtraMenu"
            >
              <span>その他ツール</span>
              <svg
                class="w-4 h-4 transition-transform duration-200"
                :class="{ 'rotate-180': isExtraOpen }"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>
            <Transition
              enter-active-class="transition duration-150 ease-out"
              enter-from-class="opacity-0 translate-y-1 scale-95"
              enter-to-class="opacity-100 translate-y-0 scale-100"
              leave-active-class="transition duration-100 ease-in"
              leave-from-class="opacity-100 translate-y-0 scale-100"
              leave-to-class="opacity-0 translate-y-1 scale-95"
            >
              <div
                v-if="isExtraOpen"
                class="absolute left-0 top-full mt-2 w-56 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200/80 dark:border-slate-800 py-1.5 z-50 origin-top-left"
              >
                <NuxtLink
                  to="/quiz"
                  class="block px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                  @click="isExtraOpen = false"
                >
                  ミニゲーム & クイズ
                </NuxtLink>
                <NuxtLink
                  to="/playground"
                  class="block px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                  @click="isExtraOpen = false"
                >
                  JS プレイグラウンド
                </NuxtLink>
              </div>
            </Transition>
          </div>
        </nav>

        <!-- 3. 右側: テーマ切替 & ユーザー情報 & ログイン -->
        <div class="flex items-center gap-2 sm:gap-3">
          <!-- テーマ切り替えボタン -->
          <ThemeToggle />

          <!-- ログイン時 -->
          <div
            v-if="isLoggedIn"
            ref="userMenuRef"
            class="relative"
          >
            <button
              class="flex items-center gap-2 p-1.5 pr-3 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer"
              type="button"
              @click="toggleUserMenu"
            >
              <div class="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white text-xs font-bold shadow-sm">
                {{ userInitials }}
              </div>
              <span class="hidden sm:inline-block text-sm font-medium text-slate-700 dark:text-slate-200 max-w-[120px] truncate">
                {{ username || 'ユーザー' }}
              </span>
              <svg
                class="w-4 h-4 text-slate-400 transition-transform duration-200"
                :class="{ 'rotate-180': isUserMenuOpen }"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>

            <!-- ユーザードロップダウン -->
            <Transition
              enter-active-class="transition duration-150 ease-out"
              enter-from-class="opacity-0 translate-y-1 scale-95"
              enter-to-class="opacity-100 translate-y-0 scale-100"
              leave-active-class="transition duration-100 ease-in"
              leave-from-class="opacity-100 translate-y-0 scale-100"
              leave-to-class="opacity-0 translate-y-1 scale-95"
            >
              <div
                v-if="isUserMenuOpen"
                class="absolute right-0 top-full mt-2 w-60 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200/80 dark:border-slate-800 py-2 z-50 origin-top-right divide-y divide-slate-100 dark:divide-slate-800"
              >
                <div class="px-4 py-2.5">
                  <p class="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                    ログイン中
                  </p>
                  <p class="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">
                    {{ username }}
                  </p>
                </div>
                <div class="py-1">
                  <NuxtLink
                    v-if="userProfile?.is_admin"
                    to="/admin"
                    class="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                    @click="isUserMenuOpen = false"
                  >
                    <span>🛡️</span> <span class="font-medium">管理者画面</span>
                  </NuxtLink>
                  <NuxtLink
                    to="/profile"
                    class="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                    @click="isUserMenuOpen = false"
                  >
                    <span>👤</span> <span class="font-medium">マイプロフィール</span>
                  </NuxtLink>
                  <NuxtLink
                    to="/sql/review"
                    class="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                    @click="isUserMenuOpen = false"
                  >
                    <span>📝</span> <span class="font-medium">復習モード</span>
                  </NuxtLink>
                  <NuxtLink
                    to="/subscription"
                    class="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                    @click="isUserMenuOpen = false"
                  >
                    <span>💳</span> <span class="font-medium">サブスクリプション</span>
                  </NuxtLink>
                </div>
                <div class="pt-1">
                  <button
                    type="button"
                    class="w-full text-left flex items-center gap-2.5 px-4 py-2 text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors font-medium cursor-pointer"
                    @click="handleLogout"
                  >
                    <span>🚪</span> <span>ログアウト</span>
                  </button>
                </div>
              </div>
            </Transition>
          </div>

          <!-- 未ログイン時 -->
          <div
            v-else
            class="flex items-center gap-2"
          >
            <NuxtLink
              to="/login"
              class="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-lg transition-colors"
            >
              ログイン
            </NuxtLink>
            <NuxtLink
              to="/register"
              class="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm shadow-indigo-200 dark:shadow-none transition-colors"
            >
              新規登録
            </NuxtLink>
          </div>

          <!-- モバイル用ハンバーガーボタン -->
          <button
            type="button"
            class="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="メニュー"
            @click="isMobileMenuOpen = !isMobileMenuOpen"
          >
            <svg
              v-if="!isMobileMenuOpen"
              class="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
            <svg
              v-else
              class="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- モバイルドロワーメニュー -->
    <div
      v-if="isMobileMenuOpen"
      class="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 pt-3 pb-6 space-y-2 shadow-lg"
    >
      <NuxtLink
        to="/"
        class="block px-3 py-2 rounded-lg text-base font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        @click="isMobileMenuOpen = false"
      >
        SQL問題一覧
      </NuxtLink>
      <NuxtLink
        to="/sql/random"
        class="block px-3 py-2 rounded-lg text-base font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        @click="isMobileMenuOpen = false"
      >
        ランダム問題
      </NuxtLink>
      <NuxtLink
        to="/sql/review"
        class="block px-3 py-2 rounded-lg text-base font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        @click="isMobileMenuOpen = false"
      >
        復習モード
      </NuxtLink>
      <NuxtLink
        to="/sql/generator"
        class="block px-3 py-2 rounded-lg text-base font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        @click="isMobileMenuOpen = false"
      >
        AI問題生成
      </NuxtLink>
      <div class="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider px-3">
        資料・ツール
      </div>
      <NuxtLink
        to="/sql/allTables"
        class="block px-3 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
        @click="isMobileMenuOpen = false"
      >
        テーブル一覧
      </NuxtLink>
      <NuxtLink
        to="/sql/explanation"
        class="block px-3 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
        @click="isMobileMenuOpen = false"
      >
        SQL文の説明
      </NuxtLink>
      <NuxtLink
        to="/subscription"
        class="block px-3 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
        @click="isMobileMenuOpen = false"
      >
        サブスクリプション
      </NuxtLink>
      <div class="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider px-3">
        その他
      </div>
      <NuxtLink
        to="/quiz"
        class="block px-3 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
        @click="isMobileMenuOpen = false"
      >
        ミニゲーム & クイズ
      </NuxtLink>
      <NuxtLink
        to="/playground"
        class="block px-3 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
        @click="isMobileMenuOpen = false"
      >
        JS プレイグラウンド
      </NuxtLink>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from '~/composables/useAuth'
import ThemeToggle from '~/components/ui/ThemeToggle.vue'

const route = useRoute()
const router = useRouter()
const { isLoggedIn, username, userProfile, logout } = useAuth()

const isReferenceOpen = ref(false)
const isExtraOpen = ref(false)
const isUserMenuOpen = ref(false)
const isMobileMenuOpen = ref(false)

const referenceMenuRef = ref<HTMLElement | null>(null)
const extraMenuRef = ref<HTMLElement | null>(null)
const userMenuRef = ref<HTMLElement | null>(null)

const isReferenceActive = computed(() => {
  return route.path.startsWith('/sql/allTables') || route.path.startsWith('/sql/explanation')
})

const userInitials = computed(() => {
  const name = username.value || ''
  if (!name) return 'U'
  return Array.from(name).slice(0, 2).join('').toUpperCase()
})

const toggleReferenceMenu = () => {
  isReferenceOpen.value = !isReferenceOpen.value
  isExtraOpen.value = false
  isUserMenuOpen.value = false
}

const toggleExtraMenu = () => {
  isExtraOpen.value = !isExtraOpen.value
  isReferenceOpen.value = false
  isUserMenuOpen.value = false
}

const toggleUserMenu = () => {
  isUserMenuOpen.value = !isUserMenuOpen.value
  isReferenceOpen.value = false
  isExtraOpen.value = false
}

const handleLogout = async () => {
  isUserMenuOpen.value = false
  await logout()
  router.push('/login')
}

const handleOutsideClick = (e: MouseEvent) => {
  const target = e.target as Node
  if (referenceMenuRef.value && !referenceMenuRef.value.contains(target)) isReferenceOpen.value = false
  if (extraMenuRef.value && !extraMenuRef.value.contains(target)) isExtraOpen.value = false
  if (userMenuRef.value && !userMenuRef.value.contains(target)) isUserMenuOpen.value = false
}

onMounted(() => document.addEventListener('click', handleOutsideClick))
onBeforeUnmount(() => document.removeEventListener('click', handleOutsideClick))
</script>
