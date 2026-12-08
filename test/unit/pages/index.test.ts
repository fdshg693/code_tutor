import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import IndexPage from '~/pages/index.vue'

// Mock composables
const mockQuestions = ref<any[]>([])
const mockLoadQuestions = vi.fn().mockImplementation(async () => {})
const mockIsLoggedIn = ref(false)
const mockIsQuestionAnsweredCorrectly = vi.fn().mockReturnValue(false)
const mockLoadProgressFromServer = vi.fn().mockImplementation(async () => {})

vi.mock('~/composables/useSqlQuiz', () => ({
  useSqlQuiz: () => ({
    questions: mockQuestions,
    loadQuestions: mockLoadQuestions,
  }),
}))

vi.mock('~/composables/useAuth', () => ({
  useAuth: () => ({
    isLoggedIn: mockIsLoggedIn,
  }),
}))

vi.mock('~/composables/useUserProgress', () => ({
  useUserProgress: () => ({
    isQuestionAnsweredCorrectly: mockIsQuestionAnsweredCorrectly,
    loadProgressFromServer: mockLoadProgressFromServer,
  }),
}))

describe('pages/index.vue (Step 5 Index Page Redesign)', () => {
  const sampleQuestions = [
    { id: 1, level: 1, genre: 'SELECT', subgenre: 'BASIC', question: '全ユーザーを取得' },
    { id: 2, level: 2, genre: 'SELECT', subgenre: 'JOIN', question: '注文とユーザーを結合' },
    { id: 3, level: 3, genre: 'SELECT', subgenre: 'JOIN', question: '複雑な外部結合' },
    { id: 4, level: 1, genre: 'INSERT', subgenre: 'SINGLE', question: 'ユーザーを新規追加' },
    { id: 5, level: 2, genre: 'DELETE', subgenre: 'CONDITIONAL', question: '退会ユーザーを削除' },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
    mockQuestions.value = [...sampleQuestions]
    mockIsLoggedIn.value = false
    mockIsQuestionAnsweredCorrectly.mockImplementation(() => false)
  })

  const mountPage = () => {
    return mount(IndexPage, {
      global: {
        stubs: {
          NuxtLink: {
            template: '<a :href="to" :class="$attrs.class"><slot /></a>',
            props: ['to'],
          },
          CategorySection: {
            template: `
              <div class="stubbed-category-section" :data-title="title">
                <h4>{{ title }}</h4>
                <div v-for="(sub, subName) in subgenres" :key="subName" class="subgenre-group" :data-subgenre="subName">
                  <span v-for="q in sub" :key="q.id" class="q-item" :data-qid="q.id">{{ q.question }}</span>
                </div>
              </div>
            `,
            props: ['title', 'subgenres', 'isCompletedFn'],
          },
        },
      },
    })
  }

  it('renders hero section with title, CTA buttons, and feature cards', async () => {
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.text()).toContain('SQLクエリを書いて')
    expect(wrapper.text()).toContain('実践スキルを磨こう')
    expect(wrapper.text()).toContain('第1問から始める')
    expect(wrapper.text()).toContain('ランダム出題')

    // Check feature cards
    expect(wrapper.text()).toContain('AI 問題生成')
    expect(wrapper.text()).toContain('テーブル一覧')
    expect(wrapper.text()).toContain('SQL文の説明')
    expect(wrapper.text()).toContain('サブスクリプション')
  })

  it('displays non-logged-in state correctly in progress dashboard', async () => {
    mockIsLoggedIn.value = false
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.text()).toContain('ログインして保存')
    expect(wrapper.text()).not.toContain('ログイン中')
    expect(wrapper.text()).toContain('0%')
    expect(wrapper.text()).toContain('5') // total questions
  })

  it('displays logged-in state and calculates progress correctly', async () => {
    mockIsLoggedIn.value = true
    // Question 1 and 2 are completed (2 out of 5 = 40%)
    mockIsQuestionAnsweredCorrectly.mockImplementation((id: number) => id === 1 || id === 2)

    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.text()).toContain('ログイン中')
    expect(wrapper.text()).toContain('40%')
    expect(wrapper.text()).toContain('2') // completed
    expect(wrapper.text()).toContain('5') // total
  })

  it('groups questions into CategorySection by genre and subgenre', async () => {
    const wrapper = mountPage()
    await flushPromises()

    const sections = wrapper.findAll('.stubbed-category-section')
    expect(sections).toHaveLength(3) // SELECT, INSERT, DELETE

    const titles = sections.map(s => s.attributes('data-title'))
    expect(titles).toContain('SELECT')
    expect(titles).toContain('INSERT')
    expect(titles).toContain('DELETE')
  })

  it('filters questions by keyword search query', async () => {
    const wrapper = mountPage()
    await flushPromises()

    const searchInput = wrapper.find('input[type="text"]')
    await searchInput.setValue('結合')

    const sections = wrapper.findAll('.stubbed-category-section')
    expect(sections).toHaveLength(1)
    expect(sections.at(0)?.attributes('data-title')).toBe('SELECT')

    const qItems = wrapper.findAll('.q-item')
    expect(qItems).toHaveLength(2) // '注文とユーザーを結合', '複雑な外部結合'
  })

  it('filters questions by difficulty level', async () => {
    const wrapper = mountPage()
    await flushPromises()

    const selectElements = wrapper.findAll('select')
    const levelSelect = selectElements.at(0)

    // Select Level 1 (初級)
    await levelSelect?.setValue('1')

    let qItems = wrapper.findAll('.q-item')
    expect(qItems).toHaveLength(2) // id 1 (SELECT) and id 4 (INSERT)

    // Select Level 3+ (上級)
    await levelSelect?.setValue('3')
    qItems = wrapper.findAll('.q-item')
    expect(qItems).toHaveLength(1) // id 3
    expect(qItems.at(0)?.text()).toBe('複雑な外部結合')
  })

  it('filters questions by completion status', async () => {
    mockIsLoggedIn.value = true
    mockIsQuestionAnsweredCorrectly.mockImplementation((id: number) => id === 1 || id === 4)

    const wrapper = mountPage()
    await flushPromises()

    const selectElements = wrapper.findAll('select')
    const statusSelect = selectElements.at(1)

    // Select COMPLETED
    await statusSelect?.setValue('COMPLETED')
    let qItems = wrapper.findAll('.q-item')
    expect(qItems).toHaveLength(2) // id 1, 4

    // Select UNCOMPLETED
    await statusSelect?.setValue('UNCOMPLETED')
    qItems = wrapper.findAll('.q-item')
    expect(qItems).toHaveLength(3) // id 2, 3, 5
  })

  it('shows empty state when no questions match and resets on filter reset button click', async () => {
    const wrapper = mountPage()
    await flushPromises()

    const searchInput = wrapper.find('input[type="text"]')
    await searchInput.setValue('存在しない問題クエリXYZ')

    expect(wrapper.text()).toContain('一致する問題が見つかりませんでした')
    expect(wrapper.find('.stubbed-category-section').exists()).toBe(false)

    // Click reset button
    const resetButton = wrapper.find('button')
    expect(resetButton.text()).toContain('フィルタをリセット')
    await resetButton.trigger('click')

    expect((searchInput.element as HTMLInputElement).value).toBe('')
    expect(wrapper.findAll('.stubbed-category-section').length).toBe(3)
  })

  it('calls loadQuestions on mount', async () => {
    mockIsLoggedIn.value = true
    mountPage()
    await flushPromises()

    expect(mockLoadQuestions).toHaveBeenCalledTimes(1)
  })
})
