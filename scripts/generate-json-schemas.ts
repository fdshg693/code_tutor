import fs from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import {
  DatabaseListSchema,
  SqlQuestionsListSchema,
  RandomQuestionsListSchema,
  SqlExplanationItemSchema,
  SqlOverviewExplanationListSchema,
} from '../server/schemas/dataSchemas'

const schemasDir = path.resolve(process.cwd(), 'schemas')
if (!fs.existsSync(schemasDir)) {
  fs.mkdirSync(schemasDir, { recursive: true })
}

const schemas = [
  {
    fileName: 'sqlDatabases.schema.json',
    schema: DatabaseListSchema,
  },
  {
    fileName: 'sqlQuestions.schema.json',
    schema: SqlQuestionsListSchema,
  },
  {
    fileName: 'randomQuestions.schema.json',
    schema: RandomQuestionsListSchema,
  },
  {
    fileName: 'sqlExplanationItem.schema.json',
    schema: SqlExplanationItemSchema,
  },
  {
    fileName: 'sqlOverviewExplanation.schema.json',
    schema: SqlOverviewExplanationListSchema,
  },
]

for (const { fileName, schema } of schemas) {
  const jsonSchema = z.toJSONSchema(schema)
  const filePath = path.join(schemasDir, fileName)
  fs.writeFileSync(filePath, JSON.stringify(jsonSchema, null, 2), 'utf-8')
  console.log(`Generated: ${fileName}`)
}

console.log('All JSON schemas successfully generated in ./schemas/')
