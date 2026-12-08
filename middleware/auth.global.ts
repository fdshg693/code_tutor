// middleware/auth.global.ts
export default defineNuxtRouteMiddleware(async (to, from) => {
  // Skip middleware on server side to avoid initialization issues
  if (import.meta.server) return

  const { isLoggedIn, checkAuth } = useAuth()

  // Always check authentication state when navigating
  // This ensures session consistency across all page transitions
  await checkAuth()

  // /profile など保護ルートにアクセスする場合
  if (to.path.startsWith('/profile')) {
    // セッション状態をチェック
    if (!isLoggedIn.value) {
      return navigateTo('/login')
    }
  }
})
