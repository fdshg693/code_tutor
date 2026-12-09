import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref, computed } from 'vue'
import ProfilePage from '~/pages/profile.vue'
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
      SECURITY: { correct: 1, total: 1 },
    }),
    getProgressByLevel: () => ({
      'Level 1': { correct: 1, total: 1 },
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

describe('pages/profile.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockCheckAuth.mockResolvedValue(true)
    mockUserProfile.value = {
      username: 'テストユーザー',
      email: 'test@example.com',
      loginAt: '2026-09-18T10:00:00Z',
    }
    mockProgress.value = {
      correctAnswers: [
        { questionId: 1, answeredAt: '2026-09-18T09:00:00Z', genre: 'SECURITY', subgenre: 'AUTH', level: 1 },
      ],
    }
    mockBookmarkedQuestionIds.value = [2, 3]
    mockMistakes.value = [
      { questionId: 2, mistakeCount: 1, lastFailedAt: '2026-09-17T08:00:00Z', isResolved: false, genre: 'ASYNC', subgenre: 'RACE', level: 2 },
      { questionId: 3, mistakeCount: 4, lastFailedAt: '2026-09-18T08:00:00Z', isResolved: false, genre: 'DESIGN', subgenre: 'N+1', level: 3 },
      { questionId: 1, mistakeCount: 2, lastFailedAt: '2026-09-16T08:00:00Z', isResolved: true, resolvedAt: '2026-09-18T09:00:00Z', genre: 'SECURITY', level: 1 },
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

  it('マウント時にブックマーク・弱点データを同期し、各タブの件数バッジとメタデータを表示する', async () => {
    const wrapper = mountPage()
    await flushPromises()

    expect(mockCheckAuth).toHaveBeenCalledTimes(1)
    expect(mockSyncBookmarks).toHaveBeenCalledTimes(1)
    expect(mockSyncMistakes).toHaveBeenCalledTimes(1)

    expect(wrapper.find('[data-testid="profile-tab-cleared-count"]').text()).toBe('1')
    expect(wrapper.find('[data-testid="profile-tab-bookmarks-count"]').text()).toBe('2')
    expect(wrapper.find('[data-testid="profile-tab-mistakes-count"]').text()).toBe('2')

    const clearedPanel = wrapper.find('[data-testid="profile-panel-cleared"]')
    expect(clearedPanel.exists()).toBe(true)
    expect(clearedPanel.text()).toContain('#1')
    expect(clearedPanel.text()).toContain('ログイン時のセッションローテーション漏れと認証状態の競合')
    expect(clearedPanel.find('a[href="/reviews/001-auth-session-race"]').exists()).toBe(true)
    expect(clearedPanel.text()).toContain('初級')
    expect(clearedPanel.text()).toContain('SECURITY')
    expect(clearedPanel.find('a[href^="/sql/"]').exists()).toBe(false)
  })

  it('ブックマークタブへ切り替えると実ケースはリンク付き・未登録IDはフォールバック表示される', async () => {
    mockBookmarkedQuestionIds.value = [1, 999]
    const wrapper = mountPage()
    await flushPromises()

    await wrapper.find('[data-testid="profile-tab-bookmarks"]').trigger('click')

    const bookmarksPanel = wrapper.find('[data-testid="profile-panel-bookmarks"]')
    expect(bookmarksPanel.exists()).toBe(true)
    expect(bookmarksPanel.find('a[href="/reviews/001-auth-session-race"]').exists()).toBe(true)
    expect(bookmarksPanel.text()).toContain('問題 #999')
    expect(bookmarksPanel.find('a[href^="/sql/"]').exists()).toBe(false)
  })

  it('苦手・要復習タブへ切り替えると未克服項目が最終失敗日時の新しい順・失敗回数付きで表示される', async () => {
    const wrapper = mountPage()
    await flushPromises()

    await wrapper.find('[data-testid="profile-tab-mistakes"]').trigger('click')

    const mistakesPanel = wrapper.find('[data-testid="profile-panel-mistakes"]')
    expect(mistakesPanel.exists()).toBe(true)

    const items = mistakesPanel.findAll('[data-testid="profile-mistake-item"]')
    expect(items).toHaveLength(2)
    expect(items[0]!.text()).toContain('#3')
    expect(items[0]!.text()).toContain('DESIGN')
    expect(items[0]!.text()).toContain('上級')
    expect(items[0]!.text()).toContain('失敗 4回')
    expect(items[1]!.text()).toContain('#2')
    expect(items[1]!.text()).toContain('ASYNC')
    expect(items[1]!.text()).toContain('中級')
    expect(items[1]!.text()).toContain('失敗 1回')
  })

  it('各タブが0件の場合は Empty State を表示する', async () => {
    mockProgress.value = { correctAnswers: [] }
    mockBookmarkedQuestionIds.value = []
    mockMistakes.value = []

    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.find('[data-testid="profile-empty-cleared"]').exists()).toBe(true)

    await wrapper.find('[data-testid="profile-tab-bookmarks"]').trigger('click')
    expect(wrapper.find('[data-testid="profile-empty-bookmarks"]').exists()).toBe(true)

    await wrapper.find('[data-testid="profile-tab-mistakes"]').trigger('click')
    expect(wrapper.find('[data-testid="profile-empty-mistakes"]').exists()).toBe(true)
  })

  it('未認証時はログイン画面へリダイレクトする', async () => {
    mockCheckAuth.mockResolvedValue(false)
    mountPage()
    await flushPromises()

    expect(mockPush).toHaveBeenCalledWith('/login')
    expect(mockSyncBookmarks).not.toHaveBeenCalled()
    expect(mockSyncMistakes).not.toHaveBeenCalled()
  })
})
