// composables/useAuth.ts
import { ref, computed } from 'vue'
import { useUserProgress } from '~/composables/useUserProgress'
import { useUserBookmarks } from '~/composables/useUserBookmarks'
import { useUserMistakes } from '~/composables/useUserMistakes'
import { clearAllReviewDrafts } from '~/utils/review-cases/draft-storage'

export interface UserProfile {
  id?: number
  username: string
  email: string
  loginAt?: string
  is_admin: boolean
}

export interface AuthActionResult {
  success: boolean
  message?: string
  requiresVerification?: boolean
  email?: string
  remainingSeconds?: number
  alreadyVerified?: boolean
}

// Global state that persists across component instances
const globalAuthState = {
  isLoggedIn: ref(false),
  userProfile: ref<UserProfile | null>(null),
  hasCheckedAuth: ref(false),
}

export const useAuth = () => {
  const isLoggedIn = globalAuthState.isLoggedIn
  const userProfile = globalAuthState.userProfile
  const hasCheckedAuth = globalAuthState.hasCheckedAuth
  const username = computed(() => userProfile.value?.username || null)

  // セッション状態をサーバーから取得
  const checkAuth = async (options?: { skipSync?: boolean }) => {
    try {
      // Native fetch を使用してクッキーを確実に送信
      const response = await fetch('/api/me', {
        method: 'GET',
        credentials: 'include',
        headers: {
          Accept: 'application/json',
        },
      })

      if (response.ok) {
        const data = await response.json()
        userProfile.value = data.user
        isLoggedIn.value = true

        // 自動的に進捗・ブックマーク・弱点データを同期
        if (!options?.skipSync) {
          try {
            const { syncProgress } = useUserProgress()
            const { syncBookmarks } = useUserBookmarks()
            const { syncMistakes } = useUserMistakes()
            await Promise.all([
              syncProgress(),
              syncBookmarks(),
              syncMistakes(),
            ])
          }
          catch (err) {
            console.warn('Failed to sync user data during checkAuth:', err)
          }
        }

        return true
      }
      else {
        userProfile.value = null
        isLoggedIn.value = false
        return false
      }
    }
    catch (error) {
      console.error('Authentication error:', error)
      userProfile.value = null
      isLoggedIn.value = false
      return false
    }
    finally {
      hasCheckedAuth.value = true
    }
  }

  // ログイン処理
  const login = async (email: string, password: string): Promise<AuthActionResult> => {
    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        // ログイン成功後、ユーザー情報を取得（同期は直後の強制同期に一本化）
        await checkAuth({ skipSync: true })

        // ログイン後に進捗データ・ブックマーク・弱点データを明示的に強制同期
        try {
          const { syncProgress } = useUserProgress()
          const { syncBookmarks } = useUserBookmarks()
          const { syncMistakes } = useUserMistakes()
          await Promise.all([
            syncProgress(true),
            syncBookmarks(true),
            syncMistakes(true),
          ])
        }
        catch (error) {
          console.warn('Failed to sync user data after login:', error)
        }

        return { success: true }
      }
      else {
        return {
          success: false,
          message: data.message,
          requiresVerification: data.requiresVerification,
          email: data.email || email,
        }
      }
    }
    catch {
      return {
        success: false,
        message: 'ログインに失敗しました',
      }
    }
  }

  // ログアウト処理
  const logout = async () => {
    try {
      await fetch('/api/logout', {
        method: 'POST',
        credentials: 'include',
      })
    }
    catch (error) {
      console.warn('ログアウト API エラー:', error)
    }
    finally {
      // Clear auth state
      userProfile.value = null
      isLoggedIn.value = false

      // Clear user progress, bookmarks, mistakes singleton states, and review drafts
      clearAllReviewDrafts()
      try {
        const { resetProgressState } = useUserProgress()
        const { resetBookmarksState } = useUserBookmarks()
        const { resetMistakesState } = useUserMistakes()
        resetProgressState()
        resetBookmarksState()
        resetMistakesState()
      }
      catch (error) {
        console.warn('Failed to reset user states on logout:', error)
      }
    }
  }

  // 新規登録処理
  const register = async (
    email: string,
    password: string,
    username?: string,
    redirect?: string,
  ): Promise<AuthActionResult> => {
    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ email, password, username, redirect }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        if (data.requiresVerification) {
          return {
            success: true,
            requiresVerification: true,
            email: data.email || email,
            message: data.message,
          }
        }

        // 検証不要環境の場合のフォールバック
        await checkAuth()
        return { success: true, message: data.message }
      }
      else {
        return { success: false, message: data.message }
      }
    }
    catch {
      return {
        success: false,
        message: '新規登録に失敗しました',
      }
    }
  }

  // メールアドレス検証処理
  const verifyEmail = async (token: string): Promise<AuthActionResult> => {
    try {
      const response = await fetch('/api/auth/verify-email', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ token }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        await checkAuth({ skipSync: true })

        try {
          const { syncProgress } = useUserProgress()
          const { syncBookmarks } = useUserBookmarks()
          const { syncMistakes } = useUserMistakes()
          await Promise.all([
            syncProgress(true),
            syncBookmarks(true),
            syncMistakes(true),
          ])
        }
        catch (error) {
          console.warn('Failed to sync user data after email verification:', error)
        }

        return { success: true, message: data.message }
      }
      else {
        return { success: false, message: data.message || 'メールアドレスの検証に失敗しました' }
      }
    }
    catch {
      return {
        success: false,
        message: 'メールアドレスの検証処理中に通信エラーが発生しました',
      }
    }
  }

  // 確認メール再送信処理
  const resendVerification = async (email: string, redirect?: string): Promise<AuthActionResult> => {
    try {
      const response = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ email, redirect }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        return {
          success: true,
          message: data.message,
          alreadyVerified: data.alreadyVerified,
        }
      }
      else {
        return {
          success: false,
          message: data.message || '確認メールの再送信に失敗しました',
          remainingSeconds: data.remainingSeconds,
        }
      }
    }
    catch {
      return {
        success: false,
        message: '確認メールの再送信処理中に通信エラーが発生しました',
      }
    }
  }

  return {
    isLoggedIn,
    userProfile,
    hasCheckedAuth,
    username,
    checkAuth,
    login,
    register,
    verifyEmail,
    resendVerification,
    logout,
  }
}
