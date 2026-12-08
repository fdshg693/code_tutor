<!-- components/ui/ThemeToggle.vue -->
<template>
  <div
    ref="dropdownRef"
    class="relative inline-block text-left"
  >
    <!-- Toggle / Trigger Button -->
    <button
      type="button"
      class="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/20 flex items-center justify-center cursor-pointer"
      :aria-label="`テーマ切り替え (現在: ${themeLabel})`"
      :title="`テーマ: ${themeLabel} (クリックで切り替え、長押しまたはメニューで変更)`"
      @click="handleMainClick"
      @contextmenu.prevent="isOpen = !isOpen"
    >
      <!-- Sun Icon (Light Mode) -->
      <svg
        v-if="!isDark"
        class="w-5 h-5 text-amber-500 transition-transform duration-200 rotate-0 hover:rotate-45"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
        />
      </svg>

      <!-- Moon Icon (Dark Mode) -->
      <svg
        v-else
        class="w-5 h-5 text-indigo-400 transition-transform duration-200 -rotate-12 hover:rotate-0"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
        />
      </svg>
    </button>

    <!-- Theme Selection Dropdown (Optional for picking System) -->
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 translate-y-1 scale-95"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 translate-y-1 scale-95"
    >
      <div
        v-if="isOpen"
        class="absolute right-0 top-full mt-2 w-36 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200/80 dark:border-slate-800 py-1.5 z-50 origin-top-right text-xs"
      >
        <button
          type="button"
          class="w-full flex items-center gap-2 px-3 py-2 text-left transition-colors"
          :class="themePreference === 'light' ? 'text-indigo-600 dark:text-indigo-400 font-bold bg-indigo-50/70 dark:bg-indigo-950/50' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'"
          @click="selectTheme('light')"
        >
          <span>☀️</span>
          <span>ライト</span>
        </button>

        <button
          type="button"
          class="w-full flex items-center gap-2 px-3 py-2 text-left transition-colors"
          :class="themePreference === 'dark' ? 'text-indigo-600 dark:text-indigo-400 font-bold bg-indigo-50/70 dark:bg-indigo-950/50' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'"
          @click="selectTheme('dark')"
        >
          <span>🌙</span>
          <span>ダーク</span>
        </button>

        <button
          type="button"
          class="w-full flex items-center gap-2 px-3 py-2 text-left transition-colors"
          :class="themePreference === 'system' ? 'text-indigo-600 dark:text-indigo-400 font-bold bg-indigo-50/70 dark:bg-indigo-950/50' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'"
          @click="selectTheme('system')"
        >
          <span>💻</span>
          <span>システム連動</span>
        </button>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useTheme, type ThemePreference } from '~/composables/useTheme'

const { themePreference, isDark, setTheme, toggleTheme } = useTheme()
const isOpen = ref(false)
const dropdownRef = ref<HTMLElement | null>(null)

const themeLabel = computed(() => {
  if (themePreference.value === 'system') {
    return isDark.value ? 'システム (ダーク)' : 'システム (ライト)'
  }
  return isDark.value ? 'ダーク' : 'ライト'
})

const handleMainClick = () => {
  toggleTheme()
}

const selectTheme = (pref: ThemePreference) => {
  setTheme(pref)
  isOpen.value = false
}

const handleOutsideClick = (e: MouseEvent) => {
  if (dropdownRef.value && !dropdownRef.value.contains(e.target as Node)) {
    isOpen.value = false
  }
}

onMounted(() => document.addEventListener('click', handleOutsideClick))
onBeforeUnmount(() => document.removeEventListener('click', handleOutsideClick))
</script>
