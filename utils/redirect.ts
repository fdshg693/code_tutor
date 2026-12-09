function hasControlCharacters(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i)
    if (code <= 0x1F || code === 0x7F) {
      return true
    }
  }
  return false
}

/**
 * オープンリダイレクト防止のため、同一オリジン相対パスのみを許可して正規化する。
 * - 先頭が `/` で始まり、`//` やバックスラッシュ、制御文字を含まないこと
 * - URL パーサ上もダミーオリジンから逸脱しないこと
 * - 無効な場合は null を返す
 */
export function sanitizeRedirectPath(raw: unknown): string | null {
  const candidate = Array.isArray(raw) ? raw[0] : raw
  if (typeof candidate !== 'string') {
    return null
  }

  const trimmed = candidate.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return null
  }

  // バックスラッシュや制御文字（改行・タブ・NULL等）を拒否
  if (trimmed.includes('\\') || hasControlCharacters(trimmed)) {
    return null
  }

  try {
    const base = 'http://codetutor.local'
    const parsed = new URL(trimmed, base)
    if (parsed.origin !== base) {
      return null
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  }
  catch {
    return null
  }
}

/**
 * `/login` または `/register` への遷移 URL に、安全な `redirect` クエリを付与する。
 */
export function buildAuthLinkWithRedirect(
  authPath: '/login' | '/register',
  redirectPath?: unknown,
): string {
  const safeRedirect = sanitizeRedirectPath(redirectPath)
  if (!safeRedirect) {
    return authPath
  }
  return `${authPath}?redirect=${encodeURIComponent(safeRedirect)}`
}
