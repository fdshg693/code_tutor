import { z } from 'zod'

export const REVIEW_CASE_DIFFICULTIES = ['beginner', 'intermediate', 'advanced'] as const
export type ReviewCaseDifficulty = (typeof REVIEW_CASE_DIFFICULTIES)[number]

export type ReviewCaseDifficultyLevel = 1 | 2 | 3

export const reviewCaseMetaSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Case id must be kebab-case'),
  numericId: z.number().int().positive(),
  title: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  difficulty: z.enum(REVIEW_CASE_DIFFICULTIES),
  difficultyLevel: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  language: z.string().trim().min(1),
  category: z.string().trim().min(1),
  tags: z.array(z.string().trim().min(1)).min(1),
  estimatedMinutes: z.number().int().positive(),
  prTitle: z.string().trim().min(1),
  authorAgent: z.string().trim().min(1),
  guestTrial: z.boolean().optional().default(false),
}).strict()

export type ReviewCaseMeta = z.infer<typeof reviewCaseMetaSchema>

export type DiffLineType = 'context' | 'addition' | 'deletion' | 'meta'

export interface ParsedDiffLine {
  type: DiffLineType
  content: string
  oldLineNumber: number | null
  newLineNumber: number | null
}

export interface ParsedDiffHunk {
  header: string
  oldStart: number
  oldLines: number
  newStart: number
  newLines: number
  lines: ParsedDiffLine[]
}

export type DiffFileStatus = 'modified' | 'added' | 'deleted' | 'renamed'

export interface ParsedDiffFile {
  id: string
  fileName: string
  oldPath: string | null
  newPath: string | null
  status: DiffFileStatus
  additions: number
  deletions: number
  hunks: ParsedDiffHunk[]
  rawDiff: string
}

export interface PublicReviewCase {
  meta: ReviewCaseMeta
  commitsMarkdown: string
  diffs: ParsedDiffFile[]
}

export interface ReviewCaseRubric {
  rawMarkdown: string
}

export interface ServerReviewCase extends PublicReviewCase {
  rubric: ReviewCaseRubric
}
