import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref, computed } from 'vue'
import ReviewPage from '~/pages/sql/review.vue'
import type { SqlQuestion } from '~/types/data'
import type { UserMistakeItem } from '~/composables/useUserMistakes'

// Mock vue-router
const mockRouteQuery = ref<Record<string, string>>({})
vi.mock('vue-router', () => ({
  useRoute: () => ({
    query: mockRouteQuery.value,
  }),
}))

// Mock composables
const mockQuestions = ref<SqlQuestion[]>([])
const mockLoadQuestions = vi.fn().mockResolvedValue(undefined)
const mockLoadDatabases = vi.fn().mockResolvedValue(undefined)
const mockSyncProgress = vi.fn().mockResolvedValue(undefined)
const mockIsQuestionAnsweredCorrectly = vi.fn().mockReturnValue(false)
const mockBookmarkedQuestionIds = ref<number[]>([])
const mockSyncBookmarks = vi.fn().mockResolvedValue(undefined)
const mockMistakes = ref<UserMistakeItem[]>([])
const mockSyncMistakes = vi.fn().mockResolvedValue(undefined)

const mockIsCorrect = ref<boolean | null>(null)
const mockLoadQuestion = vi.fn().mockImplementation(async () => {
  mockIsCorrect.value = null
})

vi.mock('~/composables/useSqlQuiz', () => ({
  useSqlQuiz: () => ({
    questions: mockQuestions,
    loadQuestions: mockLoadQuestions,
  }),
}))

vi.mock('~/composables/useSqlDb', () => ({
  useSqlDb: () => ({
    loadDatabases: mockLoadDatabases,
  }),
}))

vi.mock('~/composables/useUserProgress', () => ({
  useUserProgress: () => ({
    isQuestionAnsweredCorrectly: mockIsQuestionAnsweredCorrectly,
    syncProgress: mockSyncProgress,
  }),
}))

vi.mock('~/composables/useUserBookmarks', () => ({
  useUserBookmarks: () => ({
    bookmarkedQuestionIds: mockBookmarkedQuestionIds,
    syncBookmarks: mockSyncBookmarks,
  }),
}))

vi.mock('~/composables/useUserMistakes', () => ({
  useUserMistakes: () => {
    const unresolvedMistakes = computed(() => mockMistakes.value.filter(m => !m.isResolved))
    const resolvedMistakes = computed(() => mockMistakes.value.filter(m => m.isResolved))
    const resolutionRate = computed(() => {
      const total = mockMistakes.value.length
      if (total === 0) return 100
      return Math.round((resolvedMistakes.value.length / total) * 100)
    })
    return {
      mistakes: mockMistakes,
      unresolvedMistakes,
      resolvedMistakes,
      resolutionRate,
      syncMistakes: mockSyncMistakes,
    }
  },
}))

vi.mock('~/composables/useSqlQuestionController', () => ({
  useSqlQuestionController: () => ({
    isCorrect: mockIsCorrect,
    loadQuestion: mockLoadQuestion,
  }),
}))

describe('pages/sql/review.vue (Step 3 Review Dashboard & Practice Workspace)', () => {
  const sampleQuestions: SqlQuestion[] = [
    { id: 1, level: 1, genre: 'SELECT', subgenre: 'BASIC', question: '全ユーザーを取得', answer: 'SELECT * FROM users', DbName: 'users' },
    { id: 2, level: 2, genre: 'JOIN', subgenre: 'INNER', question: '注文とユーザーを結合', answer: 'SELECT * FROM orders', DbName: 'orders' },
    { id: 3, level: 3, genre: 'GROUP BY', subgenre: 'HAVING', question: '部門別の平均給与を算出', answer: 'SELECT dept FROM emp', DbName: 'emp' },
    { id: 4, level: 1, genre: 'INSERT', subgenre: 'SINGLE', question: '新規ユーザーを登録', answer: 'INSERT INTO users VALUES (1)', DbName: 'users' },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
    mockRouteQuery.value = {}
    mockQuestions.value = [...sampleQuestions]
    mockBookmarkedQuestionIds.value = [2, 4]
    mockMistakes.value = [
      { questionId: 1, mistakeCount: 3, lastFailedAt: '2026-09-17T00:00:00Z', isResolved: false, genre: 'SELECT', level: 1 },
      { questionId: 2, mistakeCount: 1, lastFailedAt: '2026-09-17T01:00:00Z', isResolved: false, genre: 'JOIN', level: 2 },
      { questionId: 3, mistakeCount: 2, lastFailedAt: '2026-09-16T00:00:00Z', isResolved: true, resolvedAt: '2026-09-17T02:00:00Z', genre: 'GROUP BY', level: 3 },
    ]
    mockIsCorrect.value = null
    mockIsQuestionAnsweredCorrectly.mockImplementation((id: number) => id === 3)
  })

  const mountPage = () => {
    return mount(ReviewPage, {
      global: {
        stubs: {
          NuxtLink: {
            template: '<a :href="to" :class="$attrs.class"><slot /></a>',
            props: ['to'],
          },
          QuestionCard: {
            template: '<div class="stubbed-question-card" :data-qid="question.id" :data-completed="isCompleted">{{ question.question }}</div>',
            props: ['question', 'isCompleted'],
          },
          SqlWorkspace: {
            template: `
              <div data-testid="stubbed-sql-workspace" :data-hide-navigation="hideNavigation" :data-qid="currentQuestion?.id">
                <slot name="header-extra" />
              </div>
            `,
            props: ['controller', 'index', 'questionsLength', 'hideNavigation', 'currentQuestion'],
          },
        },
      },
    })
  }

  it('renders hero statistics summary with bookmarks, unresolved, resolved, and resolution rate', async () => {
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.text()).toContain('弱点克服 & ブックマーク復習ラウンジ')
    expect(wrapper.text()).toContain('📌 ブックマーク')
    expect(wrapper.text()).toContain('⚠️ 要復習')
    expect(wrapper.text()).toContain('✅ 克服済み')
    expect(wrapper.text()).toContain('🎯 克服率')
    // 1 resolved out of 3 total mistakes = 33%
    expect(wrapper.text()).toContain('33%')
  })

  it('switches tabs and displays genre and mistake counts on cards', async () => {
    const wrapper = mountPage()
    await flushPromises()

    // Default tab: unresolved (id 1 and 2)
    let cards = wrapper.findAll('.stubbed-question-card')
    expect(cards).toHaveLength(2)
    expect(wrapper.text()).toContain('SELECT')
    expect(wrapper.text()).toContain('失敗 3回')
    expect(wrapper.text()).toContain('JOIN')
    expect(wrapper.text()).toContain('失敗 1回')

    // Switch to bookmarks tab (id 2 and 4)
    const buttons = wrapper.findAll('button')
    const bookmarkTabBtn = buttons.find(b => b.text().includes('📌 ブックマーク'))
    await bookmarkTabBtn?.trigger('click')

    cards = wrapper.findAll('.stubbed-question-card')
    expect(cards).toHaveLength(2)
    expect(cards.map(c => c.attributes('data-qid'))).toEqual(['2', '4'])
    expect(wrapper.text()).toContain('INSERT')

    // Switch to resolved tab (id 3)
    const resolvedTabBtn = buttons.find(b => b.text().includes('✅ 克服済み'))
    await resolvedTabBtn?.trigger('click')

    cards = wrapper.findAll('.stubbed-question-card')
    expect(cards).toHaveLength(1)
    expect(cards.at(0)?.attributes('data-qid')).toBe('3')
    expect(wrapper.text()).toContain('GROUP BY')
    expect(wrapper.text()).toContain('失敗 2回')
  })

  it('disables practice start buttons and shows guidance when target lists are empty', async () => {
    mockMistakes.value = []
    mockBookmarkedQuestionIds.value = []

    const wrapper = mountPage()
    await flushPromises()

    const mistakesStartBtn = wrapper.findAll('button').find(b => b.text().includes('弱点克服シャッフル特訓'))
    const bookmarksStartBtn = wrapper.findAll('button').find(b => b.text().includes('ブックマーク集中特訓'))

    expect(mistakesStartBtn?.attributes('disabled')).toBeDefined()
    expect(bookmarksStartBtn?.attributes('disabled')).toBeDefined()
    expect(wrapper.text()).toContain('未克服の問題はありません')
    expect(wrapper.text()).toContain('ブックマークされた問題はありません')
    expect(wrapper.text()).toContain('100%')
  })

  it('starts mistakes practice mode with hideNavigation=true, allows advancing when 1 unresolved remains, and shows completion banner when all resolved', async () => {
    // Fix random to always pick index 0
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0)

    try {
      const wrapper = mountPage()
      await flushPromises()

      const mistakesStartBtn = wrapper.findAll('button').find(b => b.text().includes('弱点克服シャッフル特訓'))
      await mistakesStartBtn?.trigger('click')
      await flushPromises()

      // Practice workspace is mounted with hideNavigation=true and first unresolved question (id 1)
      const workspace = wrapper.find('[data-testid="stubbed-sql-workspace"]')
      expect(workspace.exists()).toBe(true)
      expect(workspace.attributes('data-hide-navigation')).toBe('true')
      expect(workspace.attributes('data-qid')).toBe('1')
      expect(mockLoadQuestion).toHaveBeenCalledWith(sampleQuestions[0])
      expect(wrapper.find('[data-testid="practice-remaining-count"]').text()).toBe('2問')

      // Simulate solving question 1 correctly: markResolved updates mistakes & isCorrect becomes true
      mockMistakes.value = mockMistakes.value.map(m =>
        m.questionId === 1 ? { ...m, isResolved: true, resolvedAt: '2026-09-17T03:00:00Z' } : m,
      )
      mockIsCorrect.value = true
      await flushPromises()

      // Remaining count drops to 1, next button MUST still be enabled (question 2 is still unresolved!)
      expect(wrapper.find('[data-testid="practice-remaining-count"]').text()).toBe('1問')
      const nextBtn = wrapper.find('[data-testid="next-practice-btn"]')
      expect(nextBtn.attributes('disabled')).toBeUndefined()
      expect(wrapper.find('[data-testid="practice-correct-next-banner"]').exists()).toBe(true)

      // Advance to next question (id 2) -> loadQuestion resets state
      await nextBtn.trigger('click')
      await flushPromises()
      expect(mockLoadQuestion).toHaveBeenCalledWith(sampleQuestions[1])
      expect(wrapper.find('[data-testid="stubbed-sql-workspace"]').attributes('data-qid')).toBe('2')

      // Solve the last remaining question (id 2)
      mockIsCorrect.value = true
      await flushPromises()
      mockMistakes.value = mockMistakes.value.map(m =>
        m.questionId === 2 ? { ...m, isResolved: true, resolvedAt: '2026-09-17T03:05:00Z' } : m,
      )
      await flushPromises()

      // Completion celebration banner appears!
      const completedBanner = wrapper.find('[data-testid="practice-completed-banner"]')
      expect(completedBanner.exists()).toBe(true)
      expect(completedBanner.text()).toContain('すべての弱点問題を克服しました！')
      expect(completedBanner.text()).toContain('2問')

      // Click return to list button -> returns to dashboard
      const backBtn = completedBanner.findAll('button').find(b => b.text().includes('復習一覧へ戻る'))
      await backBtn?.trigger('click')
      await flushPromises()

      expect(wrapper.find('[data-testid="practice-completed-banner"]').exists()).toBe(false)
      expect(wrapper.find('[data-testid="stubbed-sql-workspace"]').exists()).toBe(false)
      expect(wrapper.text()).toContain('要復習の問題はありません！')
    }
    finally {
      randomSpy.mockRestore()
    }
  })

  it('supports bookmarks practice mode completion and restart', async () => {
    mockBookmarkedQuestionIds.value = [4]
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0)

    try {
      const wrapper = mountPage()
      await flushPromises()

      const bookmarksStartBtn = wrapper.findAll('button').find(b => b.text().includes('ブックマーク集中特訓'))
      await bookmarksStartBtn?.trigger('click')
      await flushPromises()

      expect(wrapper.find('[data-testid="stubbed-sql-workspace"]').attributes('data-qid')).toBe('4')
      expect(wrapper.find('[data-testid="practice-remaining-count"]').text()).toBe('1問')

      // Solve bookmarked question 4 -> triggers bookmarks completion banner
      mockIsCorrect.value = true
      await flushPromises()

      const completedBanner = wrapper.find('[data-testid="practice-completed-banner"]')
      expect(completedBanner.exists()).toBe(true)
      expect(completedBanner.text()).toContain('ブックマーク特訓を完走しました！')

      // Restart bookmarks practice
      const restartBtn = completedBanner.findAll('button').find(b => b.text().includes('もう一度シャッフル特訓する'))
      await restartBtn?.trigger('click')
      await flushPromises()

      expect(wrapper.find('[data-testid="stubbed-sql-workspace"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="practice-remaining-count"]').text()).toBe('1問')
    }
    finally {
      randomSpy.mockRestore()
    }
  })

  it('respects query parameters for initial tab selection', async () => {
    mockRouteQuery.value = { tab: 'bookmarks' }
    const wrapper = mountPage()
    await flushPromises()

    const cards = wrapper.findAll('.stubbed-question-card')
    expect(cards).toHaveLength(2)
    expect(cards.map(c => c.attributes('data-qid'))).toEqual(['2', '4'])
  })
})
