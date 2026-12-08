import { ref } from 'vue'

export type ThemePreference = 'light' | 'dark' | 'system'

// Shared state across the app
const themePreference = ref<ThemePreference>('system')
const isDark = ref<boolean>(false)
let isInitialized = false

export function useTheme() {
  const updateHtmlClass = (dark: boolean) => {
    if (!import.meta.client) return
    const root = document.documentElement
    if (dark) {
      root.classList.add('dark')
    }
    else {
      root.classList.remove('dark')
    }
  }

  const resolveIsDark = (pref: ThemePreference): boolean => {
    if (!import.meta.client) return false
    if (pref === 'dark') return true
    if (pref === 'light') return false
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  }

  const applyTheme = (pref: ThemePreference) => {
    themePreference.value = pref
    const dark = resolveIsDark(pref)
    isDark.value = dark
    updateHtmlClass(dark)

    if (import.meta.client) {
      try {
        localStorage.setItem('theme', pref)
      }
      catch (e) {
        console.warn('Failed to save theme to localStorage:', e)
      }
    }
  }

  const initTheme = () => {
    if (!import.meta.client || isInitialized) return
    isInitialized = true

    let storedPref: ThemePreference = 'system'
    try {
      const saved = localStorage.getItem('theme') as ThemePreference | null
      if (saved && ['light', 'dark', 'system'].includes(saved)) {
        storedPref = saved
      }
    }
    catch (e) {
      console.warn('Failed to read theme from localStorage:', e)
    }

    applyTheme(storedPref)

    // Watch OS system scheme changes
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleMediaChange = (e: MediaQueryListEvent) => {
      if (themePreference.value === 'system') {
        isDark.value = e.matches
        updateHtmlClass(e.matches)
      }
    }

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleMediaChange)
    }
    else {
      // Fallback for older browsers
      mediaQuery.addListener(handleMediaChange)
    }
  }

  const setTheme = (pref: ThemePreference) => {
    applyTheme(pref)
  }

  const toggleTheme = () => {
    if (isDark.value) {
      setTheme('light')
    }
    else {
      setTheme('dark')
    }
  }

  return {
    themePreference,
    isDark,
    initTheme,
    setTheme,
    toggleTheme,
  }
}
