import type { z } from 'zod'
import type {
  DatabaseTableSchema,
  DatabaseListSchema,
  QuestionTypeEnum,
  SqlQuestionSchema,
  SqlQuestionsListSchema,
  RandomQuestionSchema,
  RandomQuestionsListSchema,
  SqlExplanationExampleSchema,
  SqlExplanationItemSchema,
  SqlOverviewExplanationItemSchema,
  SqlOverviewExplanationListSchema,
} from '~/server/schemas/dataSchemas'

// Zod スキーマから TypeScript 型を自動導出
export type DatabaseTable = z.infer<typeof DatabaseTableSchema>
export type DatabaseList = z.infer<typeof DatabaseListSchema>

export type QuestionType = z.infer<typeof QuestionTypeEnum>
export type SqlQuestion = z.infer<typeof SqlQuestionSchema>
export type SqlQuestionsList = z.infer<typeof SqlQuestionsListSchema>

export type RandomQuestion = z.infer<typeof RandomQuestionSchema>
export type RandomQuestionsList = z.infer<typeof RandomQuestionsListSchema>

export type SqlExplanationExample = z.infer<typeof SqlExplanationExampleSchema>
export type SqlExplanationItem = z.infer<typeof SqlExplanationItemSchema>

export type SqlOverviewExplanationItem = z.infer<typeof SqlOverviewExplanationItemSchema>
export type SqlOverviewExplanationList = z.infer<typeof SqlOverviewExplanationListSchema>
