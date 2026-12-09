import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import DiffViewer from '~/components/review/DiffViewer.vue'
import type { ParsedDiffFile } from '~/types/review-case'

function createSampleDiffFile(overrides: Partial<ParsedDiffFile> = {}): ParsedDiffFile {
  return {
    id: '01-server-api-login.post.ts.diff',
    fileName: '01-server-api-login.post.ts.diff',
    oldPath: 'server/api/login.post.ts',
    newPath: 'server/api/login.post.ts',
    status: 'modified',
    additions: 2,
    deletions: 1,
    rawDiff: '',
    hunks: [
      {
        header: '@@ -10,3 +10,4 @@ export default defineEventHandler(async (event) => {',
        oldStart: 10,
        oldLines: 3,
        newStart: 10,
        newLines: 4,
        lines: [
          {
            type: 'context',
            content: 'const user = await authenticate(body)',
            oldLineNumber: 10,
            newLineNumber: 10,
          },
          {
            type: 'deletion',
            content: 'const sessionId = createSessionId()',
            oldLineNumber: 11,
            newLineNumber: null,
          },
          {
            type: 'addition',
            content: 'const sessionId = getCookie(event, "session_id") ?? createSessionId()',
            oldLineNumber: null,
            newLineNumber: 11,
          },
          {
            type: 'addition',
            content: 'await upsertSession(sessionId, user.id)',
            oldLineNumber: null,
            newLineNumber: 12,
          },
        ],
      },
    ],
    ...overrides,
  }
}

describe('components/review/DiffViewer.vue', () => {
  it('renders hunk header, context, deletion, and addition lines with line numbers', () => {
    const file = createSampleDiffFile()
    const wrapper = mount(DiffViewer, {
      props: {
        file,
        isReviewed: false,
      },
    })

    expect(wrapper.find('[data-testid="diff-viewer-filename"]').text()).toBe('server/api/login.post.ts')
    expect(wrapper.text()).toContain('+2')
    expect(wrapper.text()).toContain('-1')

    const hunkHeader = wrapper.find('[data-testid="diff-hunk-header"]')
    expect(hunkHeader.exists()).toBe(true)
    expect(hunkHeader.text()).toContain('@@ -10,3 +10,4 @@')

    const contextLines = wrapper.findAll('[data-testid="diff-line-context"]')
    const deletionLines = wrapper.findAll('[data-testid="diff-line-deletion"]')
    const additionLines = wrapper.findAll('[data-testid="diff-line-addition"]')

    expect(contextLines).toHaveLength(1)
    expect(deletionLines).toHaveLength(1)
    expect(additionLines).toHaveLength(2)

    expect(contextLines[0]!.text()).toContain('10')
    expect(contextLines[0]!.text()).toContain('const user = await authenticate(body)')
    expect(deletionLines[0]!.text()).toContain('-')
    expect(deletionLines[0]!.text()).toContain('const sessionId = createSessionId()')
    expect(additionLines[0]!.text()).toContain('+')
    expect(additionLines[0]!.text()).toContain('getCookie(event, "session_id")')
  })

  it('safely escapes XSS payloads as plain text instead of rendering HTML elements', () => {
    const xssScript = '<script>alert(1)</script>'
    const xssImg = '<img src="x" onerror="alert(\'xss\')">'

    const file = createSampleDiffFile({
      newPath: 'components/CommentPreview.vue',
      hunks: [
        {
          header: '@@ -1,2 +1,2 @@ <script>alert("hdr")</script>',
          oldStart: 1,
          oldLines: 2,
          newStart: 1,
          newLines: 2,
          lines: [
            {
              type: 'deletion',
              content: `const safe = "${xssScript}"`,
              oldLineNumber: 1,
              newLineNumber: null,
            },
            {
              type: 'addition',
              content: `el.innerHTML = '${xssImg}'`,
              oldLineNumber: null,
              newLineNumber: 1,
            },
          ],
        },
      ],
    })

    const wrapper = mount(DiffViewer, {
      props: {
        file,
      },
    })

    // DOM 内に script / img タグが生成されていないこと
    expect(wrapper.find('script').exists()).toBe(false)
    expect(wrapper.find('img').exists()).toBe(false)

    // テキストとしてエスケープ表示されていること
    expect(wrapper.text()).toContain(xssScript)
    expect(wrapper.text()).toContain(xssImg)
    expect(wrapper.html()).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(wrapper.html()).toContain('&lt;img src="x" onerror="alert(\'xss\')"&gt;')
  })

  it('emits toggleReviewed with file id when reviewed button is clicked', async () => {
    const file = createSampleDiffFile()
    const wrapper = mount(DiffViewer, {
      props: {
        file,
        isReviewed: false,
      },
    })

    const btn = wrapper.find('[data-testid="diff-viewer-reviewed-btn"]')
    expect(btn.text()).toContain('確認済みにする')
    await btn.trigger('click')

    expect(wrapper.emitted('toggleReviewed')).toEqual([[file.id]])
  })

  it('renders empty state when no file is selected', () => {
    const wrapper = mount(DiffViewer, {
      props: {
        file: null,
      },
    })

    expect(wrapper.find('[data-testid="diff-viewer-empty"]').exists()).toBe(true)
  })
})
