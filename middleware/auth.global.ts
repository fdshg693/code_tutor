// middleware/auth.global.ts
import { buildAuthLinkWithRedirect } from '~/utils/redirect'

export default defineNuxtRouteMiddleware(async (to) => {
  // Skip middleware on server side to avoid initialization issues
  if (import.meta.server) return

  const { isLoggedIn, hasCheckedAuth, checkAuth } = useAuth()
  const isProtectedRoute = to.path.startsWith('/profile')

  // 公開ルート（/, /reviews, /reviews/[id] 等）では初回起動時の plugins/auth.client.ts の結果を使い、
  // ページ遷移ごとの重複 /api/me 呼び出しを抑える。
  if (!hasCheckedAuth.value) {
    await checkAuth()
  }

  // /profile など保護ルートにアクセスする場合は、未ログイン時に最新セッションを再確認してログインへ誘導
  if (isProtectedRoute) {
    if (!isLoggedIn.value) {
      await checkAuth()
    }
    if (!isLoggedIn.value) {
      return navigateTo(buildAuthLinkWithRedirect('/login', to.fullPath))
    }
  }
})
