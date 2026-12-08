import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { useSecureJavaScriptExecution } from '~/composables/useSecureJavaScriptExecution'

describe('useSecureJavaScriptExecution', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    document.body.innerHTML = ''
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it('should initialize with correct default values', () => {
    const { isReady, isExecuting, results, error } = useSecureJavaScriptExecution()

    expect(isReady.value).toBe(false)
    expect(isExecuting.value).toBe(false)
    expect(results.value).toEqual([])
    expect(error.value).toBe('')
  })

  it('should create iframe and resolve on ready message', async () => {
    const { isReady, initializeSandbox } = useSecureJavaScriptExecution()

    const initPromise = initializeSandbox()

    const iframe = document.querySelector('iframe') as HTMLIFrameElement
    expect(iframe).not.toBeNull()

    // 擬似的に iframe からの ready message を受信
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { type: 'ready' },
        source: iframe.contentWindow as any,
      }),
    )

    await initPromise

    expect(isReady.value).toBe(true)
  })

  it('should clear results when clearResults is called', () => {
    const composable = useSecureJavaScriptExecution()
    const { results, error, clearResults } = composable

    clearResults()

    expect(results.value).toEqual([])
    expect(error.value).toBe('')
  })

  it('should handle sandbox initialization timeout', async () => {
    const { initializeSandbox } = useSecureJavaScriptExecution()

    const initPromise = initializeSandbox()

    // 10秒進めてタイムアウトを発火
    vi.advanceTimersByTime(10001)

    await expect(initPromise).rejects.toThrow('サンドボックスの初期化がタイムアウトしました')
  })

  it('should clean up properly', async () => {
    const { initializeSandbox, cleanup } = useSecureJavaScriptExecution()

    const initPromise = initializeSandbox()
    const iframe = document.querySelector('iframe') as HTMLIFrameElement
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { type: 'ready' },
        source: iframe.contentWindow as any,
      }),
    )
    await initPromise

    cleanup()

    expect(document.querySelector('iframe')).toBeNull()
  })

  it('should prevent concurrent executions', async () => {
    const { initializeSandbox, executeCode, error } = useSecureJavaScriptExecution()

    const initPromise = initializeSandbox()
    const iframe = document.querySelector('iframe') as HTMLIFrameElement
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { type: 'ready' },
        source: iframe.contentWindow as any,
      }),
    )
    await initPromise

    // 初回実行開始（isExecuting = true）
    executeCode('console.log("first")')

    // 実行中にもう一度実行
    await executeCode('console.log("second")')

    expect(error.value).toBe('既に実行中のコードがあります')
  })
})
