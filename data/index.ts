import type {
  DatabaseTable,
  SqlQuestion,
  RandomQuestion,
  SqlOverviewExplanationItem,
} from '~/types/data'

import sqlDatabasesRaw from './sqlDatabases.json'
import sqlQuestionsRaw from './sqlQuestions.json'
import randomQuestionsRaw from './randomQuestions.json'
import sqlOverviewRaw from './sqlExplanation/sqlExplanation.json'

export const sqlDatabases = sqlDatabasesRaw as readonly DatabaseTable[]
export const sqlQuestions = sqlQuestionsRaw as readonly SqlQuestion[]
export const randomQuestions = randomQuestionsRaw as readonly RandomQuestion[]
export const sqlOverviewExplanations = sqlOverviewRaw as readonly SqlOverviewExplanationItem[]

export type { DatabaseTable, SqlQuestion, RandomQuestion, SqlOverviewExplanationItem }
