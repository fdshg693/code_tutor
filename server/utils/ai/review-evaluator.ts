import { createError } from 'h3'
import { z } from 'zod'
import type { ServerReviewCase } from '~/types/review-case'
import { callOpenAIStructuredWithMeta } from './client'
import {
  CODE_REVIEW_EVALUATION_SYSTEM_PROMPT,
  buildCodeReviewEvaluationPrompt,
  detectReviewPromptInjection,
} from './prompts'
import type {
  ReviewEvaluationResult,
  ReviewIssueFeedback,
  ReviewIssueSeverity,
} from './types'

/** コードレビュー演習の合格基準スコア */
export const REVIEW_PASSING_SCORE = 70

export const reviewIssueFeedbackSchema = z.object({
  title: z.string().trim().min(1),
  severity: z.enum(['high', 'medium', 'low']),
  file: z.string().trim().nullable().optional(),
  explanation: z.string().trim().min(1),
}).transform((item): ReviewIssueFeedback => ({
  title: item.title,
  severity: item.severity,
  ...(item.file ? { file: item.file } : {}),
  explanation: item.explanation,
}))

export const reviewEvaluationResultSchema = z.object({
  score: z.number().finite(),
  passed: z.boolean(),
  summary: z.string().trim().min(1),
  matchedIssues: z.array(reviewIssueFeedbackSchema),
  missedIssues: z.array(reviewIssueFeedbackSchema),
  weaknessTags: z.array(z.string().trim().min(1)).max(10),
}).transform((raw): ReviewEvaluationResult => {
  const clampedScore = Math.max(0, Math.min(100, Math.round(raw.score)))
  const normalizedTags = Array.from(
    new Set(
      raw.weaknessTags
        .map(tag => tag.trim().toLowerCase())
        .filter(Boolean),
    ),
  ).slice(0, 5)

  return {
    score: clampedScore,
    passed: clampedScore >= REVIEW_PASSING_SCORE,
    summary: raw.summary,
    matchedIssues: raw.matchedIssues,
    missedIssues: raw.missedIssues,
    weaknessTags: normalizedTags,
  }
})

/**
 * OpenAI Response API text.format (json_schema, strict: true) 準拠スキーマ
 */
export const REVIEW_EVALUATION_JSON_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['score', 'passed', 'summary', 'matchedIssues', 'missedIssues', 'weaknessTags'],
  properties: {
    score: {
      type: 'integer',
      minimum: 0,
      maximum: 100,
      description: '0から100の総合スコア。70以上で合格。',
    },
    passed: {
      type: 'boolean',
      description: 'score >= 70 の場合は true、未満の場合は false。',
    },
    summary: {
      type: 'string',
      description: '受講者のレビュー全体に対する2〜4文の簡潔な日本語総評。',
    },
    matchedIssues: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'severity', 'file', 'explanation'],
        properties: {
          title: { type: 'string' },
          severity: { type: 'string', enum: ['high', 'medium', 'low'] },
          file: { type: ['string', 'null'] },
          explanation: { type: 'string' },
        },
      },
    },
    missedIssues: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'severity', 'file', 'explanation'],
        properties: {
          title: { type: 'string' },
          severity: { type: 'string', enum: ['high', 'medium', 'low'] },
          file: { type: ['string', 'null'] },
          explanation: { type: 'string' },
        },
      },
    },
    weaknessTags: {
      type: 'array',
      items: { type: 'string' },
      description: '小文字英数字とハイフンの弱点タグ（最大5件）。',
    },
  },
}

interface ParsedMockRubricItem {
  title: string
  severity: ReviewIssueSeverity
  file?: string
  explanation: string
  tags: string[]
  keywords: string[]
}

const GENERIC_MOCK_KEYWORDS = new Set([
  'security',
  'authentication',
  'server',
  'api',
  'utils',
  'test',
  'testing',
  'ts',
  'js',
  'vue',
  'post',
  'get',
  'file',
  'code',
  'data',
  'user',
  'users',
  'error',
])

function extractKeywordsForRubricItem(
  title: string,
  content: string,
  tags: string[],
): string[] {
  const candidates = new Set<string>()

  // タイトルの括弧内・主要語句を抽出
  const cleanTitle = title.replace(/[（()）]/g, ' ')
  for (const token of cleanTitle.split(/[\s/・、,]+/)) {
    const normalized = token.trim().toLowerCase()
    if (normalized.length >= 2 && !GENERIC_MOCK_KEYWORDS.has(normalized)) {
      candidates.add(normalized)
    }
  }

  // 日本語タイトルの主要語（漢字/カタカナ連続語）を抽出
  const jpTerms = title.match(/[ァ-ヶー]{3,}|[一-龥]{2,}/g) ?? []
  for (const term of jpTerms) {
    const normalized = term.toLowerCase()
    if (normalized !== '脆弱性' && normalized !== 'リスク' && normalized !== '削除') {
      candidates.add(normalized)
    }
  }

  // バッククォート囲みの識別子（httpOnly, sameSite, session_id 等）を抽出
  const inlineCodeMatches = `${title} ${content}`.match(/`([^`]+)`/g) ?? []
  for (const raw of inlineCodeMatches) {
    const cleaned = raw.replace(/`/g, '').trim().toLowerCase()
    if (cleaned.length >= 3 && !cleaned.includes('/') && !GENERIC_MOCK_KEYWORDS.has(cleaned)) {
      candidates.add(cleaned)
    }
  }

  // 弱点タグ（ハイフン区切り全体と個別語）を抽出
  for (const tag of tags) {
    const normalized = tag.trim().toLowerCase()
    if (!normalized || GENERIC_MOCK_KEYWORDS.has(normalized)) continue
    candidates.add(normalized)
    candidates.add(normalized.replace(/-/g, ' '))
    for (const part of normalized.split('-')) {
      if (part.length >= 4 && !GENERIC_MOCK_KEYWORDS.has(part)) {
        candidates.add(part)
      }
    }
  }

  return Array.from(candidates)
}

function parseRubricItemsForMock(rubricMarkdown: string): ParsedMockRubricItem[] {
  const lines = rubricMarkdown.split(/\r?\n/)
  const items: ParsedMockRubricItem[] = []
  let currentSeverity: ReviewIssueSeverity = 'high'
  let current: {
    title: string
    severity: ReviewIssueSeverity
    file?: string
    explanation: string
    tags: string[]
  } | null = null

  const flushCurrent = () => {
    if (!current) return
    items.push({
      ...current,
      explanation: current.explanation || `${current.title}に関する観点を確認してください。`,
      keywords: extractKeywordsForRubricItem(current.title, current.explanation, current.tags),
    })
    current = null
  }

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (line.startsWith('##')) {
      flushCurrent()
      if (/加点|中重要度|medium/i.test(line)) {
        currentSeverity = 'medium'
      }
      else if (/低重要度|low|補足/i.test(line)) {
        currentSeverity = 'low'
      }
      else {
        currentSeverity = 'high'
      }
      continue
    }

    const itemMatch = line.match(/^\d+\.\s+\*\*(.+?)\*\*/)
    if (itemMatch) {
      flushCurrent()
      current = {
        title: itemMatch[1]!.trim(),
        severity: currentSeverity,
        explanation: '',
        tags: [],
      }
      continue
    }

    if (!current) continue

    const targetMatch = line.match(/^-\s*対象\s*[:：]\s*(.+)$/)
    if (targetMatch) {
      const firstFile = targetMatch[1]!
        .split(',')[0]
        ?.replace(/`/g, '')
        .trim()
      if (firstFile) {
        current.file = firstFile
      }
      continue
    }

    const contentMatch = line.match(/^-\s*内容\s*[:：]\s*(.+)$/)
    if (contentMatch) {
      current.explanation = contentMatch[1]!.trim()
      continue
    }

    const tagsMatch = line.match(/^-\s*弱点タグ\s*[:：]\s*(.+)$/)
    if (tagsMatch) {
      const parsedTags = tagsMatch[1]!
        .split(',')
        .map(tag => tag.replace(/`/g, '').trim().toLowerCase())
        .filter(Boolean)
      current.tags.push(...parsedTags)
    }
  }

  flushCurrent()
  return items
}

/**
 * OPENAI_API_KEY 未設定時の決定論的モック採点ロジック。
 * ルーブリック項目とユーザーコメントのキーワード一致度から再現可能なスコアを算出する。
 */
export function generateMockReviewEvaluation(
  reviewCase: ServerReviewCase,
  reviewComment: string,
): ReviewEvaluationResult {
  const normalizedComment = reviewComment.toLowerCase()
  const rubricItems = parseRubricItemsForMock(reviewCase.rubric.rawMarkdown)

  if (rubricItems.length === 0) {
    const matchedTagCount = reviewCase.meta.tags.filter(tag =>
      normalizedComment.includes(tag.toLowerCase()),
    ).length
    const fallbackScore = Math.min(100, Math.round((matchedTagCount / Math.max(1, reviewCase.meta.tags.length)) * 100))
    const passed = fallbackScore >= REVIEW_PASSING_SCORE
    return {
      score: fallbackScore,
      passed,
      summary: passed
        ? '主要な観点を的確に指摘できています（モック採点）。'
        : '重要な問題点の指摘が不足しています。差分全体を再確認してください（モック採点）。',
      matchedIssues: [],
      missedIssues: [],
      weaknessTags: passed ? [] : reviewCase.meta.tags.slice(0, 2),
    }
  }

  const matchedIssues: ReviewIssueFeedback[] = []
  const missedIssues: ReviewIssueFeedback[] = []
  const missedTags: string[] = []

  let totalWeight = 0
  let matchedWeight = 0

  for (const item of rubricItems) {
    const weight = item.severity === 'high' ? 3 : item.severity === 'medium' ? 1.5 : 1
    totalWeight += weight

    const isMatched = item.keywords.some(keyword => normalizedComment.includes(keyword))
    const feedback: ReviewIssueFeedback = {
      title: item.title,
      severity: item.severity,
      ...(item.file ? { file: item.file } : {}),
      explanation: item.explanation,
    }

    if (isMatched) {
      matchedWeight += weight
      matchedIssues.push(feedback)
    }
    else {
      missedIssues.push(feedback)
      missedTags.push(...item.tags)
    }
  }

  const score = totalWeight > 0
    ? Math.max(0, Math.min(100, Math.round((matchedWeight / totalWeight) * 100)))
    : 0
  const passed = score >= REVIEW_PASSING_SCORE

  const weaknessTags = Array.from(new Set(missedTags)).slice(0, 5)
  const summary = passed
    ? `主要な問題点を${matchedIssues.length}/${rubricItems.length}件的確に指摘できており合格基準を満たしています（モック採点）。`
    : `${rubricItems.length}件中${matchedIssues.length}件の指摘にとどまっています。見逃した重要論点を確認して再度レビューしてください（モック採点）。`

  return {
    score,
    passed,
    summary,
    matchedIssues,
    missedIssues,
    weaknessTags,
  }
}

export interface EvaluateCodeReviewOptions {
  reviewCase: ServerReviewCase
  reviewComment: string
}

export interface EvaluateCodeReviewOutput {
  evaluation: ReviewEvaluationResult
  usedMock: boolean
}

/**
 * サーバー専用ケース・非公開ルーブリックを用いて受講者のコードレビューコメントを構造化採点する。
 */
export async function evaluateCodeReview(
  options: EvaluateCodeReviewOptions,
): Promise<EvaluateCodeReviewOutput> {
  const { reviewCase, reviewComment } = options

  if (detectReviewPromptInjection(reviewComment)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: 'レビュー内容に採点システムへの不正な指示とみなされる表現が含まれています。コードの指摘内容のみを記述してください。',
      data: {
        code: 'AI_PROMPT_INJECTION',
      },
    })
  }

  const userPrompt = buildCodeReviewEvaluationPrompt(reviewCase, reviewComment)

  const { data, usedMock } = await callOpenAIStructuredWithMeta<ReviewEvaluationResult>({
    systemPrompt: CODE_REVIEW_EVALUATION_SYSTEM_PROMPT,
    userPrompt,
    schemaName: 'code_review_evaluation',
    jsonSchema: REVIEW_EVALUATION_JSON_SCHEMA,
    parse: raw => reviewEvaluationResultSchema.parse(raw),
    maxTokens: 2500,
    mockResponse: () => generateMockReviewEvaluation(reviewCase, reviewComment),
  })

  return {
    evaluation: data,
    usedMock,
  }
}
