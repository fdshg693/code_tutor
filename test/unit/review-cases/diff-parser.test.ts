import { describe, expect, it } from 'vitest'
import { parseUnifiedDiff } from '~/utils/review-cases/diff-parser'

describe('parseUnifiedDiff', () => {
  it('parses modified file with additions, deletions, context lines, and line numbers', () => {
    const rawDiff = [
      '--- a/server/api/login.post.ts',
      '+++ b/server/api/login.post.ts',
      '@@ -10,4 +10,5 @@ export default defineEventHandler(async (event) => {',
      '   const user = await findUserByEmail(email)',
      '-  if (!user) return null',
      '+  if (!user) {',
      '+    throw createError({ statusCode: 401 })',
      '+  }',
      '   return user',
      '',
    ].join('\n')

    const parsed = parseUnifiedDiff(rawDiff, '01-login.diff')

    expect(parsed.id).toBe('01-login.diff')
    expect(parsed.fileName).toBe('server/api/login.post.ts')
    expect(parsed.oldPath).toBe('server/api/login.post.ts')
    expect(parsed.newPath).toBe('server/api/login.post.ts')
    expect(parsed.status).toBe('modified')
    expect(parsed.additions).toBe(3)
    expect(parsed.deletions).toBe(1)
    expect(parsed.hunks).toHaveLength(1)

    const lines = parsed.hunks[0]!.lines
    expect(lines).toEqual([
      { type: 'context', content: '  const user = await findUserByEmail(email)', oldLineNumber: 10, newLineNumber: 10 },
      { type: 'deletion', content: '  if (!user) return null', oldLineNumber: 11, newLineNumber: null },
      { type: 'addition', content: '  if (!user) {', oldLineNumber: null, newLineNumber: 11 },
      { type: 'addition', content: '    throw createError({ statusCode: 401 })', oldLineNumber: null, newLineNumber: 12 },
      { type: 'addition', content: '  }', oldLineNumber: null, newLineNumber: 13 },
      { type: 'context', content: '  return user', oldLineNumber: 12, newLineNumber: 14 },
    ])
  })

  it('parses multiple hunks accurately', () => {
    const rawDiff = [
      '--- a/src/example.ts',
      '+++ b/src/example.ts',
      '@@ -1,2 +1,2 @@',
      '-const a = 1',
      '+const a = 2',
      ' const b = 3',
      '@@ -20,2 +20,3 @@',
      ' export function sum() {',
      '+  return a + b',
      ' }',
    ].join('\n')

    const parsed = parseUnifiedDiff(rawDiff, 'multi.diff')

    expect(parsed.hunks).toHaveLength(2)
    expect(parsed.additions).toBe(2)
    expect(parsed.deletions).toBe(1)
    expect(parsed.hunks[1]!.oldStart).toBe(20)
    expect(parsed.hunks[1]!.newStart).toBe(20)
    expect(parsed.hunks[1]!.lines[1]).toEqual({
      type: 'addition',
      content: '  return a + b',
      oldLineNumber: null,
      newLineNumber: 21,
    })
  })

  it('detects added, deleted, and renamed files', () => {
    const added = parseUnifiedDiff(
      [
        '--- /dev/null',
        '+++ b/src/new-file.ts',
        '@@ -0,0 +1,2 @@',
        '+export const created = true',
        '+export const version = 1',
      ].join('\n'),
      'added.diff',
    )
    expect(added.status).toBe('added')
    expect(added.oldPath).toBeNull()
    expect(added.newPath).toBe('src/new-file.ts')
    expect(added.fileName).toBe('src/new-file.ts')
    expect(added.additions).toBe(2)
    expect(added.deletions).toBe(0)

    const deleted = parseUnifiedDiff(
      [
        '--- a/src/old-file.ts',
        '+++ /dev/null',
        '@@ -1,1 +0,0 @@',
        '-export const legacy = true',
      ].join('\n'),
      'deleted.diff',
    )
    expect(deleted.status).toBe('deleted')
    expect(deleted.oldPath).toBe('src/old-file.ts')
    expect(deleted.newPath).toBeNull()
    expect(deleted.fileName).toBe('src/old-file.ts')
    expect(deleted.additions).toBe(0)
    expect(deleted.deletions).toBe(1)

    const renamed = parseUnifiedDiff(
      [
        'rename from src/before.ts',
        'rename to src/after.ts',
        '--- a/src/before.ts',
        '+++ b/src/after.ts',
        '@@ -1 +1 @@',
        '-const x = 1',
        '+const x = 2',
      ].join('\n'),
      'renamed.diff',
    )
    expect(renamed.status).toBe('renamed')
    expect(renamed.oldPath).toBe('src/before.ts')
    expect(renamed.newPath).toBe('src/after.ts')
    expect(renamed.fileName).toBe('src/after.ts')
  })

  it('preserves special characters, CRLF normalization, and no-newline meta lines', () => {
    const rawDiff = [
      '--- a/components/Preview.vue',
      '+++ b/components/Preview.vue',
      '@@ -1,2 +1,2 @@',
      '-<div v-text="input"></div>',
      '+<div v-html="`<script>alert(\'xss\')</script>${input}`"></div>',
      '\\ No newline at end of file',
    ].join('\r\n')

    const parsed = parseUnifiedDiff(rawDiff, 'xss.diff')
    expect(parsed.hunks[0]!.lines[1]?.content).toBe(
      '<div v-html="`<script>alert(\'xss\')</script>${input}`"></div>',
    )
    expect(parsed.hunks[0]!.lines[2]).toEqual({
      type: 'meta',
      content: '\\ No newline at end of file',
      oldLineNumber: null,
      newLineNumber: null,
    })
  })
})
