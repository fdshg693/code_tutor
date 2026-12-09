import OpenAI from 'openai'
import type {
  CallOpenAIOptions,
  CallOpenAIJsonOptions,
  CallOpenAIResult,
  CallOpenAIStructuredOptions,
  CallOpenAIStructuredResult,
} from './types'

/**
 * 本プロジェクトで統一使用する OpenAI モデル ID
 */
export const DEFAULT_OPENAI_MODEL = 'gpt-6-luna'

/**
 * サーバーサイド OpenAI クライアントおよび設定を取得
 */
export function getOpenAIConfig() {
  let apiKey: string
  let model: string

  try {
    const config = useRuntimeConfig()
    apiKey = config.openaiApiKey || process.env.OPENAI_API_KEY || ''
    model = config.openaiModel || process.env.OPENAI_MODEL || DEFAULT_OPENAI_MODEL
  }
  catch {
    // Nuxt context 外での実行用フォールバック
    apiKey = process.env.OPENAI_API_KEY || ''
    model = process.env.OPENAI_MODEL || DEFAULT_OPENAI_MODEL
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
 * OpenAI Response API または同一モデルでの Chat Completions フォールバックを実行し、
 * モック応答が使用されたかどうか（usedMock）も併せて返却する。
 *
 * - APIキー未設定時: モック応答を返却（usedMock: true）
 * - APIキー設定時: 実 API を実行し、成功時のみ usedMock: false で返却。
 *   実 API 失敗時はモックへサイレントフォールバックせずエラーをスローする。
 */
export async function callOpenAIWithMeta(options: CallOpenAIOptions): Promise<CallOpenAIResult> {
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
      return {
        text: mockResponse(userPrompt, context),
        usedMock: true,
      }
    }
    if (typeof mockResponse === 'string') {
      return {
        text: mockResponse,
        usedMock: true,
      }
    }
    return {
      text: 'AIからの応答を取得できませんでした（APIキー未設定）。',
      usedMock: true,
    }
  }

  try {
    // 1. OpenAI Response API を試行
    const response = await client.responses.create({
      model,
      instructions: systemPrompt,
      input: userPrompt,
      max_output_tokens: maxTokens,
    })

    return {
      text: response.output_text || 'AIからの応答を取得できませんでした。',
      usedMock: false,
    }
  }
  catch (responseApiErr: unknown) {
    const errMsg = responseApiErr instanceof Error ? responseApiErr.message : String(responseApiErr)
    console.warn('Response API call failed, attempting fallback to Chat Completions API:', errMsg)

    // 2. 同一モデルで Chat Completions API にフォールバック（他モデルは一切使用しない）
    try {
      const chatResponse = await client.chat.completions.create({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: maxTokens,
      })

      return {
        text: chatResponse.choices[0]?.message?.content || 'AIからの応答を取得できませんでした。',
        usedMock: false,
      }
    }
    catch (chatErr: unknown) {
      console.error('Chat Completions API fallback also failed:', chatErr)
      throw chatErr
    }
  }
}

/**
 * OpenAI Response API または Chat Completions フォールバックを実行
 * APIキー未設定時は自動的にモック応答を返却
 */
export async function callOpenAI(options: CallOpenAIOptions): Promise<string> {
  const result = await callOpenAIWithMeta(options)
  return result.text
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
      return (mockResponse as (prompt: string, ctx?: typeof context) => T)(userPrompt, context)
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
      ? () => JSON.stringify((mockResponse as (prompt: string, ctx?: typeof context) => T)(userPrompt, context))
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

/**
 * OpenAI Response API の text.format (json_schema, strict: true) を用いて
 * スキーマ強制された構造化出力を取得し、サーバー側パーサー（zod 等）で厳密検証する。
 *
 * - モデルは gpt-6-luna 固定（他モデルへのフォールバックなし）
 * - APIキー未設定時のみ mockResponse を parse 検証して usedMock: true で返却
 * - 実 API 失敗・JSON パース失敗・スキーマ検証失敗時はそのままエラーをスロー（モックへフォールバックしない）
 */
export async function callOpenAIStructuredWithMeta<T>(
  options: CallOpenAIStructuredOptions<T>,
): Promise<CallOpenAIStructuredResult<T>> {
  const {
    systemPrompt,
    userPrompt,
    schemaName,
    jsonSchema,
    parse,
    maxTokens = 2500,
    mockResponse,
    context,
  } = options

  const { client, model } = createOpenAIClient()

  // APIキー未設定時はモック応答を返す（クォータ非消費対象）
  if (!client) {
    if (typeof mockResponse === 'function') {
      const generated = (mockResponse as (prompt: string, ctx?: typeof context) => T)(userPrompt, context)
      return {
        data: parse(generated),
        usedMock: true,
      }
    }
    if (mockResponse !== undefined) {
      return {
        data: parse(mockResponse),
        usedMock: true,
      }
    }
    throw new Error('OpenAI APIキーが設定されていません。')
  }

  const response = await client.responses.create({
    model,
    instructions: systemPrompt,
    input: userPrompt,
    max_output_tokens: maxTokens,
    text: {
      format: {
        type: 'json_schema',
        name: schemaName,
        strict: true,
        schema: jsonSchema,
      },
    },
  })

  const rawText = response.output_text?.trim()
  if (!rawText) {
    throw new Error('AIからの構造化応答が空でした。')
  }

  let parsedJson: unknown
  try {
    parsedJson = JSON.parse(rawText)
  }
  catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err)
    throw new Error(`AIの構造化出力のJSONパースに失敗しました: ${errMsg}`, { cause: err })
  }

  const validated = parse(parsedJson)

  return {
    data: validated,
    usedMock: false,
  }
}
