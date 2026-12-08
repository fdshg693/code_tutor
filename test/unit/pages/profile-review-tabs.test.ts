import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref, computed } from 'vue'
import ProfilePage from '~/pages/profile.vue'
import type { SqlQuestion } from '~/types/data'
import type { UserMistakeItem } from '~/composables/useUserMistakes'

// Mock vue-router
const mockPush = vi.fn().mockResolvedValue(undefined)
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}))

// Mock composables state
const mockUserProfile = ref<{ username: string, email: string, loginAt: string } | null>(null)
const mockCheckAuth = vi.fn().mockResolvedValue(true)
const mockLogout = vi.fn().mockResolvedValue(undefined)

interface MockCorrectAnswer {
  questionId: number
  answeredAt: string
  genre?: string
  subgenre?: string
  level?: number
}

const mockProgress = ref<{ correctAnswers: MockCorrectAnswer[] } | null>(null)
const mockClearProgress = vi.fn().mockResolvedValue(true)

const mockBookmarkedQuestionIds = ref<number[]>([])
const mockSyncBookmarks = vi.fn().mockResolvedValue(undefined)
const mockResetBookmarksState = vi.fn()

const mockMistakes = ref<UserMistakeItem[]>([])
const mockSyncMistakes = vi.fn().mockResolvedValue(undefined)
const mockResetMistakesState = vi.fn()

const mockQuestions = ref<SqlQuestion[]>([])
const mockLoadQuestions = vi.fn().mockResolvedValue(undefined)

vi.mock('~/composables/useAuth', () => ({
  useAuth: () => ({
    userProfile: mockUserProfile,
    logout: mockLogout,
    checkAuth: mockCheckAuth,
    isLoggedIn: computed(() => !!mockUserProfile.value),
  }),
}))

vi.mock('~/composables/useUserProgress', () => ({
  useUserProgress: () => ({
    progress: mockProgress,
    totalCorrectAnswers: computed(() => mockProgress.value?.correctAnswers.length ?? 0),
    lastActivity: computed(() => mockProgress.value?.correctAnswers[0]?.answeredAt ?? null),
    getProgressByGenre: () => ({
      SELECT: { correct: 1, total: 2 },
    }),
    getProgressByLevel: () => ({
      1: { correct: 1, total: 2 },
    }),
    clearProgress: mockClearProgress,
  }),
}))

vi.mock('~/composables/useUserBookmarks', () => ({
  useUserBookmarks: () => ({
    bookmarkedQuestionIds: computed(() => mockBookmarkedQuestionIds.value),
    bookmarkCount: computed(() => mockBookmarkedQuestionIds.value.length),
    syncBookmarks: mockSyncBookmarks,
    resetBookmarksState: mockResetBookmarksState,
  }),
}))

vi.mock('~/composables/useUserMistakes', () => ({
  useUserMistakes: () => {
    const unresolvedMistakes = computed(() => mockMistakes.value.filter(m => !m.isResolved))
    return {
      mistakes: computed(() => mockMistakes.value),
      unresolvedMistakes,
      unresolvedCount: computed(() => unresolvedMistakes.value.length),
      syncMistakes: mockSyncMistakes,
      resetMistakesState: mockResetMistakesState,
    }
  },
}))

vi.mock('~/composables/useSqlQuiz', () => ({
  useSqlQuiz: () => ({
    questions: mockQuestions,
    loadQuestions: mockLoadQuestions,
  }),
}))

describe('pages/profile.vue (Step 4 Profile Review Tabs Integration)', () => {
  const sampleQuestions: SqlQuestion[] = [
    { id: 1, level: 1, genre: 'SELECT', subgenre: 'BASIC', question: '全ユーザーを取得する', answer: 'SELECT * FROM users', DbName: 'users' },
    { id: 2, level: 2, genre: 'JOIN', subgenre: 'INNER', question: '注文とユーザーを結合する', answer: 'SELECT * FROM orders', DbName: 'orders' },
    { id: 3, level: 3, genre: 'GROUP BY', subgenre: 'HAVING', question: '部門別の平均給与を算出する', answer: 'SELECT dept FROM emp', DbName: 'emp' },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
    mockCheckAuth.mockResolvedValue(true)
    mockUserProfile.value = {
      username: 'テストユーザー',
      email: 'test@example.com',
      loginAt: '2026-09-18T10:00:00Z',
    }
    mockQuestions.value = [...sampleQuestions]
    mockProgress.value = {
      correctAnswers: [
        { questionId: 1, answeredAt: '2026-09-18T09:00:00Z', genre: 'SELECT', subgenre: 'BASIC', level: 1 },
      ],
    }
    mockBookmarkedQuestionIds.value = [2, 3]
    mockMistakes.value = [
      { questionId: 2, mistakeCount: 1, lastFailedAt: '2026-09-17T08:00:00Z', isResolved: false, genre: 'JOIN', subgenre: 'INNER', level: 2 },
      { questionId: 3, mistakeCount: 4, lastFailedAt: '2026-09-18T08:00:00Z', isResolved: false, genre: 'GROUP BY', subgenre: 'HAVING', level: 3 },
      { questionId: 1, mistakeCount: 2, lastFailedAt: '2026-09-16T08:00:00Z', isResolved: true, resolvedAt: '2026-09-18T09:00:00Z', genre: 'SELECT', level: 1 },
    ]
  })

  const mountPage = () => {
    return mount(ProfilePage, {
      global: {
        stubs: {
          NuxtLink: {
            template: '<a :href="to" :class="$attrs.class" :data-testid="$attrs[\'data-testid\']"><slot /></a>',
            props: ['to'],
          },
          ProgressChart: {
            template: '<div class="stubbed-progress-chart" />',
            props: ['progress', 'showChart', 'genreProgress', 'levelProgress'],
          },
        },
      },
    })
  }

  it('マウント時に問題マスタ・ブックマーク・弱点データを同期し、各タブの件数バッジを表示する', async () => {
    const wrapper = mountPage()
    await flushPromises()

    expect(mockCheckAuth).toHaveBeenCalledTimes(1)
    expect(mockLoadQuestions).toHaveBeenCalledTimes(1)
    expect(mockSyncBookmarks).toHaveBeenCalledTimes(1)
    expect(mockSyncMistakes).toHaveBeenCalledTimes(1)

    // 件数バッジ検証
    expect(wrapper.find('[data-testid="profile-tab-cleared-count"]').text()).toBe('1')
    expect(wrapper.find('[data-testid="profile-tab-bookmarks-count"]').text()).toBe('2')
    expect(wrapper.find('[data-testid="profile-tab-mistakes-count"]').text()).toBe('2')

    // デフォルトはクリア履歴タブがアクティブ
    const clearedPanel = wrapper.find('[data-testid="profile-panel-cleared"]')
    expect(clearedPanel.exists()).toBe(true)
    expect(clearedPanel.text()).toContain('#1')
    expect(clearedPanel.text()).toContain('全ユーザーを取得する')
    expect(clearedPanel.text()).toContain('初級')
    expect(clearedPanel.find('a[href="/sql/1"]').exists()).toBe(true)
  })

  it('ブックマークタブへ切り替えるとブックマーク一覧と「まとめて特訓する」リンクが表示される', async () => {
    const wrapper = mountPage()
    await flushPromises()

    await wrapper.find('[data-testid="profile-tab-bookmarks"]').trigger('click')

    const bookmarksPanel = wrapper.find('[data-testid="profile-panel-bookmarks"]')
    expect(bookmarksPanel.exists()).toBe(true)
    expect(bookmarksPanel.text()).toContain('注文とユーザーを結合する')
    expect(bookmarksPanel.text()).toContain('部門別の平均給与を算出する')
    expect(bookmarksPanel.text()).toContain('中級')
    expect(bookmarksPanel.text()).toContain('上級')

    // 各問題への直接演習リンク
    expect(bookmarksPanel.find('a[href="/sql/2"]').exists()).toBe(true)
    expect(bookmarksPanel.find('a[href="/sql/3"]').exists()).toBe(true)

    // まとめて特訓するリンク（/sql/review?mode=bookmarks）
    const trainBtn = wrapper.find('[data-testid="profile-train-bookmarks-btn"]')
    expect(trainBtn.exists()).toBe(true)
    expect(trainBtn.attributes('href')).toBe('/sql/review?mode=bookmarks')
  })

  it('苦手・要復習タブへ切り替えると未克服問題が最終失敗日時の新しい順・失敗回数付きで表示され、特訓リンクが機能する', async () => {
    const wrapper = mountPage()
    await flushPromises()

    await wrapper.find('[data-testid="profile-tab-mistakes"]').trigger('click')

    const mistakesPanel = wrapper.find('[data-testid="profile-panel-mistakes"]')
    expect(mistakesPanel.exists()).toBe(true)
    // 克服済みの問題 #1 は含まれない
    expect(mistakesPanel.find('a[href="/sql/1"]').exists()).toBe(false)

    // 未克服の #3 (新しい) → #2 (古い) の順で表示される
    const links = mistakesPanel.findAll('a[href^="/sql/"]:not([data-testid="profile-train-mistakes-btn"])')
    expect(links.length).toBe(2)
    expect(links[0].attributes('href')).toBe('/sql/3')
    expect(links[0].text()).toContain('失敗 4回')
    expect(links[1].attributes('href')).toBe('/sql/2')
    expect(links[1].text()).toContain('失敗 1回')

    // まとめて特訓するリンク（/sql/review?mode=mistakes）
    const trainBtn = wrapper.find('[data-testid="profile-train-mistakes-btn"]')
    expect(trainBtn.exists()).toBe(true)
    expect(trainBtn.attributes('href')).toBe('/sql/review?mode=mistakes')
  })

  it('問題マスタに存在しない不正な questionId が含まれていてもエラーを起こさずフォールバック表示する', async () => {
    mockBookmarkedQuestionIds.value = [999]
    mockMistakes.value = [
      { questionId: 888, mistakeCount: 2, lastFailedAt: '2026-09-18T00:00:00Z', isResolved: false },
    ]

    const wrapper = mountPage()
    await flushPromises()

    // ブックマークタブ
    await wrapper.find('[data-testid="profile-tab-bookmarks"]').trigger('click')
    const bookmarksPanel = wrapper.find('[data-testid="profile-panel-bookmarks"]')
    expect(bookmarksPanel.text()).toContain('問題 #999')
    expect(bookmarksPanel.find('a[href="/sql/999"]').exists()).toBe(true)

    // 要復習タブ
    await wrapper.find('[data-testid="profile-tab-mistakes"]').trigger('click')
    const mistakesPanel = wrapper.find('[data-testid="profile-panel-mistakes"]')
    expect(mistakesPanel.text()).toContain('問題 #888')
    expect(mistakesPanel.text()).toContain('失敗 2回')
    expect(mistakesPanel.find('a[href="/sql/888"]').exists()).toBe(true)
  })

  it('各タブが0件の場合は Empty State を表示し、特訓ボタンを表示しない', async () => {
    mockProgress.value = { correctAnswers: [] }
    mockBookmarkedQuestionIds.value = []
    mockMistakes.value = []

    const wrapper = mountPage()
    await flushPromises()

    // クリア履歴 Empty State
    expect(wrapper.find('[data-testid="profile-empty-cleared"]').exists()).toBe(true)

    // ブックマーク Empty State
    await wrapper.find('[data-testid="profile-tab-bookmarks"]').trigger('click')
    expect(wrapper.find('[data-testid="profile-empty-bookmarks"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="profile-train-bookmarks-btn"]').exists()).toBe(false)

    // 要復習 Empty State
    await wrapper.find('[data-testid="profile-tab-mistakes"]').trigger('click')
    expect(wrapper.find('[data-testid="profile-empty-mistakes"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="profile-train-mistakes-btn"]').exists()).toBe(false)
  })

  it('未認証時はログイン画面へリダイレクトする', async () => {
    mockCheckAuth.mockResolvedValue(false)
    mountPage()
    await flushPromises()

    expect(mockPush).toHaveBeenCalledWith('/login')
    expect(mockLoadQuestions).not.toHaveBeenCalled()
  })
})
