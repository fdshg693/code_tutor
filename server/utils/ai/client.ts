import OpenAI from 'openai'
import type { CallOpenAIOptions, CallOpenAIJsonOptions } from './types'

/**
 * サーバーサイド OpenAI クライアントおよび設定を取得
 */
export function getOpenAIConfig() {
  let apiKey = ''
  let model = 'gpt-5.6-luna'

  try {
    const config = useRuntimeConfig()
    apiKey = config.openaiApiKey || process.env.OPENAI_API_KEY || ''
    model = config.openaiModel || process.env.OPENAI_MODEL || 'gpt-5.6-luna'
  }
  catch {
    // Nuxt context 外での実行用フォールバック
    apiKey = process.env.OPENAI_API_KEY || ''
    model = process.env.OPENAI_MODEL || 'gpt-5.6-luna'
  }

  return {
    apiKey,
    model,
    hasApiKey: Boolean(apiKey && apiKey.trim().length > 0),
  }
}

/**
 * OpenAI クライアントインスタンスを取得（APIキーがない場合は null）
 */
export function createOpenAIClient(): { client: OpenAI | null, model: string } {
  const { apiKey, model, hasApiKey } = getOpenAIConfig()

  if (!hasApiKey) {
    return { client: null, model }
  }

  const client = new OpenAI({ apiKey })
  return { client, model }
}

/**
 * OpenAI Response API または Chat Completions フォールバックを実行
 * APIキー未設定時は自動的にモック応答を返却
 */
export async function callOpenAI(options: CallOpenAIOptions): Promise<string> {
  const {
    systemPrompt,
    userPrompt,
    maxTokens = 2000,
    mockResponse,
    context,
  } = options

  const { client, model } = createOpenAIClient()

  // APIキー未設定時はモック応答を返す
  if (!client) {
    if (typeof mockResponse === 'function') {
      return mockResponse(userPrompt, context)
    }
    if (typeof mockResponse === 'string') {
      return mockResponse
    }
    return 'AIからの応答を取得できませんでした（APIキー未設定）。'
  }

  try {
    // 1. OpenAI Response API を試行
    const response: any = await client.responses.create({
      model,
      instructions: systemPrompt,
      input: userPrompt,
      max_output_tokens: maxTokens,
    })

    return response.output_text || 'AIからの応答を取得できませんでした。'
  }
  catch (responseApiErr: any) {
    console.warn('Response API call failed, attempting fallback to Chat Completions API:', responseApiErr?.message)

    // 2. Chat Completions API にフォールバック
    try {
      const chatModel = model.includes('luna') ? 'gpt-4o-mini' : model
      const chatResponse = await client.chat.completions.create({
        model: chatModel,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: maxTokens,
      })

      return chatResponse.choices[0]?.message?.content || 'AIからの応答を取得できませんでした。'
    }
    catch (chatErr: any) {
      console.error('Chat Completions API fallback also failed:', chatErr)
      // エラー時もモックが指定されていればフォールバック
      if (typeof mockResponse === 'function') {
        return mockResponse(userPrompt, context)
      }
      if (typeof mockResponse === 'string') {
        return mockResponse
      }
      throw chatErr
    }
  }
}

/**
 * 構造化 JSON 出力を行う OpenAI 呼び出し関数
 */
export async function callOpenAIJson<T>(options: CallOpenAIJsonOptions<T>): Promise<T> {
  const {
    systemPrompt,
    userPrompt,
    maxTokens = 2000,
    mockResponse,
    context,
    validate,
  } = options

  const { client } = createOpenAIClient()

  // APIキー未設定時はモック応答を返す
  if (!client) {
    if (typeof mockResponse === 'function') {
      return mockResponse(userPrompt, context)
    }
    if (mockResponse !== undefined) {
      return mockResponse
    }
    throw new Error('OpenAI APIキーが設定されていません。')
  }

  const rawOutput = await callOpenAI({
    systemPrompt,
    userPrompt,
    maxTokens,
    context,
    mockResponse: typeof mockResponse === 'function'
      ? () => JSON.stringify(mockResponse(userPrompt, context))
      : mockResponse ? JSON.stringify(mockResponse) : undefined,
  })

  // JSON 文字列の整形
  let cleanJson = rawOutput.trim()
  if (cleanJson.startsWith('```json')) {
    cleanJson = cleanJson.replace(/^```json\s*/, '').replace(/\s*```$/, '')
  }
  else if (cleanJson.startsWith('```')) {
    cleanJson = cleanJson.replace(/^```\s*/, '').replace(/\s*```$/, '')
  }

  const firstBrace = cleanJson.indexOf('{')
  const lastBrace = cleanJson.lastIndexOf('}')
  if (firstBrace !== -1 && lastBrace !== -1) {
    cleanJson = cleanJson.substring(firstBrace, lastBrace + 1)
  }

  const parsed: T = JSON.parse(cleanJson)

  if (validate) {
    const validationResult = validate(parsed)
    if (validationResult !== true) {
      const errorMsg = typeof validationResult === 'string'
        ? validationResult
        : 'AIの出力したデータ形式が不正です。'
      throw new Error(errorMsg)
    }
  }

  return parsed
}
