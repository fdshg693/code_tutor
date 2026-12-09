import type {
  DiffFileStatus,
  ParsedDiffFile,
  ParsedDiffHunk,
  ParsedDiffLine,
} from '~/types/review-case'

const HUNK_HEADER_REGEX = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(.*)$/

function normalizeDiffPath(rawPath: string): string | null {
  const trimmed = rawPath.trim()
  if (!trimmed || trimmed === '/dev/null') {
    return null
  }
  // Strip optional tab-separated timestamp and git a/ or b/ prefixes
  const pathOnly = trimmed.split('\t')[0] ?? trimmed
  const unquoted = pathOnly.replace(/^"(.*)"$/, '$1')
  if (unquoted.startsWith('a/') || unquoted.startsWith('b/')) {
    return unquoted.slice(2)
  }
  return unquoted
}

function resolveDiffStatus(oldPath: string | null, newPath: string | null): DiffFileStatus {
  if (oldPath === null && newPath !== null) {
    return 'added'
  }
  if (oldPath !== null && newPath === null) {
    return 'deleted'
  }
  if (oldPath !== null && newPath !== null && oldPath !== newPath) {
    return 'renamed'
  }
  return 'modified'
}

export function parseUnifiedDiff(rawDiff: string, id: string): ParsedDiffFile {
  const normalized = rawDiff.replace(/\r\n/g, '\n')
  const withoutTrailingNewline = normalized.endsWith('\n')
    ? normalized.slice(0, -1)
    : normalized
  const rawLines = withoutTrailingNewline.length > 0
    ? withoutTrailingNewline.split('\n')
    : []

  let oldPath: string | null = null
  let newPath: string | null = null
  let additions = 0
  let deletions = 0
  const hunks: ParsedDiffHunk[] = []

  let currentHunk: ParsedDiffHunk | null = null
  let currentOldLine = 0
  let currentNewLine = 0

  for (const line of rawLines) {
    if (!currentHunk) {
      if (line.startsWith('--- ')) {
        oldPath = normalizeDiffPath(line.slice(4))
        continue
      }
      if (line.startsWith('+++ ')) {
        newPath = normalizeDiffPath(line.slice(4))
        continue
      }
      if (line.startsWith('rename from ')) {
        oldPath = normalizeDiffPath(line.slice('rename from '.length))
        continue
      }
      if (line.startsWith('rename to ')) {
        newPath = normalizeDiffPath(line.slice('rename to '.length))
        continue
      }
    }

    const hunkMatch = HUNK_HEADER_REGEX.exec(line)
    if (hunkMatch) {
      const oldStart = Number.parseInt(hunkMatch[1] ?? '0', 10)
      const oldLines = hunkMatch[2] !== undefined ? Number.parseInt(hunkMatch[2], 10) : 1
      const newStart = Number.parseInt(hunkMatch[3] ?? '0', 10)
      const newLines = hunkMatch[4] !== undefined ? Number.parseInt(hunkMatch[4], 10) : 1

      currentHunk = {
        header: line,
        oldStart,
        oldLines,
        newStart,
        newLines,
        lines: [],
      }
      hunks.push(currentHunk)
      currentOldLine = oldStart
      currentNewLine = newStart
      continue
    }

    if (!currentHunk) {
      continue
    }

    let parsedLine: ParsedDiffLine
    if (line.startsWith('+')) {
      additions += 1
      parsedLine = {
        type: 'addition',
        content: line.slice(1),
        oldLineNumber: null,
        newLineNumber: currentNewLine,
      }
      currentNewLine += 1
    }
    else if (line.startsWith('-')) {
      deletions += 1
      parsedLine = {
        type: 'deletion',
        content: line.slice(1),
        oldLineNumber: currentOldLine,
        newLineNumber: null,
      }
      currentOldLine += 1
    }
    else if (line.startsWith('\\')) {
      parsedLine = {
        type: 'meta',
        content: line,
        oldLineNumber: null,
        newLineNumber: null,
      }
    }
    else {
      const content = line.startsWith(' ') ? line.slice(1) : line
      parsedLine = {
        type: 'context',
        content,
        oldLineNumber: currentOldLine,
        newLineNumber: currentNewLine,
      }
      currentOldLine += 1
      currentNewLine += 1
    }

    currentHunk.lines.push(parsedLine)
  }

  const status = resolveDiffStatus(oldPath, newPath)
  const fileName = newPath ?? oldPath ?? id

  return {
    id,
    fileName,
    oldPath,
    newPath,
    status,
    additions,
    deletions,
    hunks,
    rawDiff: normalized,
  }
}
