<template>
  <div class="relative group rounded-xl border border-slate-700/60 bg-slate-900 text-slate-100 overflow-hidden shadow-sm">
    <!-- Header Bar (if title or copy button is active) -->
    <div class="flex items-center justify-between px-4 py-2 bg-slate-950/60 border-b border-slate-800 text-xs text-slate-400">
      <div class="flex items-center gap-2">
        <span class="inline-block w-2.5 h-2.5 rounded-full bg-slate-700" />
        <span class="font-mono font-medium text-slate-300">{{ title || language.toUpperCase() }}</span>
      </div>
      <button
        type="button"
        class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-all active:scale-95"
        :aria-label="copied ? 'コピー済み' : 'コードをコピー'"
        @click="copyCode"
      >
        <!-- Copied Icon -->
        <template v-if="copied">
          <svg
            class="w-3.5 h-3.5 text-emerald-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M5 13l4 4L19 7"
            />
          </svg>
          <span class="text-emerald-400 font-semibold">コピー完了</span>
        </template>
        <!-- Default Copy Icon -->
        <template v-else>
          <svg
            class="w-3.5 h-3.5 text-slate-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10a2 2 0 00-2 2v3a2 2 0 002 2h10a2 2 0 002-2v-3a2 2 0 00-2-2z"
            />
          </svg>
          <span>コピー</span>
        </template>
      </button>
    </div>

    <!-- Code Content with SQL Highlighting -->
    <div class="p-4 overflow-x-auto font-mono text-sm leading-relaxed whitespace-pre-wrap break-words">
      <div v-html="highlightedSql" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'

interface Props {
  code: string
  language?: string
  title?: string
}

const props = withDefaults(defineProps<Props>(), {
  code: '',
  language: 'sql',
  title: '',
})

const copied = ref(false)
let copyTimeout: any = null

async function copyCode() {
  if (!props.code) return
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(props.code)
    }
    else {
      // Fallback for older / non-https environments
      const textArea = document.createElement('textarea')
      textArea.value = props.code
      textArea.style.position = 'fixed'
      textArea.style.left = '-999999px'
      document.body.appendChild(textArea)
      textArea.focus()
      textArea.select()
      document.execCommand('copy')
      textArea.remove()
    }
    copied.value = true
    if (copyTimeout) clearTimeout(copyTimeout)
    copyTimeout = setTimeout(() => {
      copied.value = false
    }, 2000)
  }
  catch (err) {
    console.error('Failed to copy text: ', err)
  }
}

// SQL Syntax Highlighter Helper
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

const highlightedSql = computed(() => {
  if (!props.code) return ''
  const raw = props.code

  if (props.language.toLowerCase() !== 'sql') {
    return escapeHtml(raw)
  }

  // Tokenize comments, strings, keywords, numbers, operators
  // We use placeholders to prevent regex collision
  const tokens: { placeholder: string, replacement: string }[] = []
  let tokenCount = 0

  function storeToken(html: string): string {
    const placeholder = `___TOKEN_${tokenCount++}___`
    tokens.push({ placeholder, replacement: html })
    return placeholder
  }

  // 1. Comments (-- ... and /* ... */)
  let processed = raw.replace(/(--[^\r\n]*)/g, (match) => {
    return storeToken(`<span class="text-slate-500 italic">${escapeHtml(match)}</span>`)
  })
  processed = processed.replace(/(\/\*[\s\S]*?\*\/)/g, (match) => {
    return storeToken(`<span class="text-slate-500 italic">${escapeHtml(match)}</span>`)
  })

  // 2. String literals ('...' or "...")
  processed = processed.replace(/('(?:''|[^'\\]|\\.)*')/g, (match) => {
    return storeToken(`<span class="text-emerald-400 font-semibold">${escapeHtml(match)}</span>`)
  })
  processed = processed.replace(/("(?:""|[^"\\]|\\.)*")/g, (match) => {
    return storeToken(`<span class="text-emerald-400 font-semibold">${escapeHtml(match)}</span>`)
  })

  // 3. Escape HTML on remaining text
  processed = escapeHtml(processed)

  // 4. SQL Keywords (Reserved words)
  const keywords = [
    'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'UPDATE', 'DELETE', 'SET',
    'JOIN', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'CROSS', 'ON', 'AS',
    'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'OFFSET', 'UNION', 'ALL',
    'BEGIN', 'COMMIT', 'ROLLBACK', 'TRANSACTION', 'WORK', 'START',
    'LOCK', 'TABLE', 'TABLES', 'READ', 'WRITE', 'SHARE', 'EXCLUSIVE', 'MODE',
    'ISOLATION', 'LEVEL', 'REPEATABLE', 'SERIALIZABLE', 'COMMITTED', 'UNCOMMITTED',
    'CREATE', 'DROP', 'ALTER', 'INDEX', 'VIEW', 'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES',
    'AND', 'OR', 'NOT', 'NULL', 'IS', 'IN', 'BETWEEN', 'LIKE', 'EXISTS', 'DISTINCT',
    'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'IF', 'VALUES', 'FOR', 'NOWAIT',
  ]

  // Match keywords preserving word boundaries (case-insensitive)
  // Sort by length descending so multi-word keywords match first
  keywords.sort((a, b) => b.length - a.length)

  for (const kw of keywords) {
    const escapedKw = kw.replace(/\s+/g, '\\s+')
    const regex = new RegExp(`\\b(${escapedKw})\\b`, 'gi')
    processed = processed.replace(regex, (match) => {
      return storeToken(`<span class="text-indigo-400 font-bold">${match.toUpperCase()}</span>`)
    })
  }

  // 5. Common SQL Functions
  const sqlFunctions = [
    'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'COALESCE', 'CONCAT', 'ROUND',
    'NOW', 'CURRENT_TIMESTAMP', 'UPPER', 'LOWER', 'TRIM', 'SUBSTRING', 'LENGTH', 'DATE',
  ]
  for (const fn of sqlFunctions) {
    const regex = new RegExp(`\\b(${fn})\\b(?=\\s*\\()`, 'gi')
    processed = processed.replace(regex, (match) => {
      return storeToken(`<span class="text-amber-300 font-semibold">${match.toUpperCase()}</span>`)
    })
  }

  // 6. Numbers
  processed = processed.replace(/\b(\d+(?:\.\d+)?)\b/g, (match) => {
    return storeToken(`<span class="text-purple-300 font-mono">${match}</span>`)
  })

  // Restore stored tokens
  for (let i = tokens.length - 1; i >= 0; i--) {
    const item = tokens[i]
    if (item) {
      processed = processed.replace(item.placeholder, item.replacement)
    }
  }

  return processed
})
</script>
