import { z } from 'zod'

// 1. sqlDatabases.json スキーマ
export const DatabaseTableSchema = z.object({
  name: z.string().min(1, 'テーブル名は必須です'),
  columns: z.array(z.string().min(1)).min(1, '少なくとも1つのカラムが必要です'),
  rows: z.array(z.record(z.string(), z.any())),
}).superRefine((table, ctx) => {
  // rows 内のすべてのキーが columns に定義されているか検証
  table.rows.forEach((row, rowIndex) => {
    Object.keys(row).forEach((colName) => {
      if (!table.columns.includes(colName)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `テーブル '${table.name}' の行[${rowIndex}] に未定義のカラム '${colName}' が含まれています`,
          path: ['rows', rowIndex, colName],
        })
      }
    })
  })
})

export const DatabaseListSchema = z.array(DatabaseTableSchema)

// 2. sqlQuestions.json スキーマ
export const QuestionTypeEnum = z.enum(['analysis', 'execution', 'multiple-choice'])

export const SqlQuestionSchema = z.object({
  id: z.number().int().positive('IDは正の整数である必要があります'),
  question: z.string().min(1, '問題文は必須です'),
  answer: z.string().optional(),
  analysisCode: z.string().optional(),
  type: QuestionTypeEnum.optional(),
  options: z.array(z.string()).optional(),
  correctAnswer: z.number().int().min(0).optional(),
  showRecordsSql: z.string().optional(),
  DbName: z.string().min(1, 'DbNameは必須です'),
  genre: z.string().optional(),
  subgenre: z.string().optional(),
  level: z.number().int().min(1).max(5).optional(),
  explanation: z.string().optional(),
  difficulty: z.string().optional(),
  estimatedTime: z.number().positive().optional(),
  prerequisites: z.array(z.string()).optional(),
}).superRefine((data, ctx) => {
  // 選択式問題の場合のバリデーション
  if (data.type === 'multiple-choice') {
    if (!data.options || data.options.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `ID ${data.id}: typeが 'multiple-choice' の場合、options 配列は必須です`,
        path: ['options'],
      })
    }
    if (data.correctAnswer === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `ID ${data.id}: typeが 'multiple-choice' の場合、correctAnswer は必須です`,
        path: ['correctAnswer'],
      })
    }
    else if (data.options && (data.correctAnswer < 0 || data.correctAnswer >= data.options.length)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `ID ${data.id}: correctAnswer (${data.correctAnswer}) が options のインデックス範囲外です (0 〜 ${data.options.length - 1})`,
        path: ['correctAnswer'],
      })
    }
  }

  // 穴埋め/分析問題の場合のバリデーション
  if (data.type === 'analysis' && !data.analysisCode) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `ID ${data.id}: typeが 'analysis' の場合、analysisCode は必須です`,
      path: ['analysisCode'],
    })
  }
})

export const SqlQuestionsListSchema = z.array(SqlQuestionSchema)

// 3. randomQuestions.json スキーマ
export const RandomQuestionSchema = z.object({
  id: z.number().int().positive('IDは正の整数である必要があります'),
  question: z.string().min(1, '問題文は必須です'),
  options: z.array(z.string()).min(2, '選択肢は最低2つ必要です'),
  correctAnswer: z.number().int().min(0, 'correctAnswerは0以上の整数である必要があります'),
  category: z.string().optional(),
  explanation: z.string().optional(),
  answer: z.string().optional(),
}).superRefine((data, ctx) => {
  if (data.correctAnswer < 0 || data.correctAnswer >= data.options.length) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `ID ${data.id}: correctAnswer (${data.correctAnswer}) が options の範囲外です (0 〜 ${data.options.length - 1})`,
      path: ['correctAnswer'],
    })
  }
})

export const RandomQuestionsListSchema = z.array(RandomQuestionSchema)

// 4. sqlExplanation/*.json スキーマ
export const SqlExplanationExampleSchema = z.object({
  example: z.string().min(1, 'exampleは必須です'),
  explanation: z.string().min(1, 'explanationは必須です'),
  DbName: z.string().optional(),
})

export const SqlExplanationItemSchema = z.object({
  title: z.string().min(1, 'titleは必須です'),
  description: z.string().min(1, 'descriptionは必須です'),
  examples: z.array(SqlExplanationExampleSchema).min(1, '少なくとも1つのexampleが必要です'),
})

// 5. sqlExplanation/sqlExplanation.json (全体概要リスト) スキーマ
export const SqlOverviewExplanationItemSchema = z.object({
  keyword: z.string().min(1, 'keywordは必須です'),
  title: z.string().min(1, 'titleは必須です'),
  description: z.string().min(1, 'descriptionは必須です'),
})

export const SqlOverviewExplanationListSchema = z.array(SqlOverviewExplanationItemSchema)
