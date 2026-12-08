import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import IndexPage from '~/pages/index.vue'

const mockIsLoggedIn = ref(false)
const mockUsername = ref<string | null>(null)

vi.mock('~/composables/useAuth', () => ({
  useAuth: () => ({
    isLoggedIn: mockIsLoggedIn,
    username: mockUsername,
  }),
}))

describe('pages/index.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockIsLoggedIn.value = false
    mockUsername.value = null
  })

  const mountPage = () => {
    return mount(IndexPage, {
      global: {
        stubs: {
          NuxtLink: {
            template: '<a :href="to" :class="$attrs.class"><slot /></a>',
            props: ['to'],
          },
        },
      },
    })
  }

  it('renders pivot landing hero and Phase 1 coming soon notice', async () => {
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.text()).toContain('実践型コードレビュー演習プラットフォーム')
    expect(wrapper.text()).toContain('コードレビューの指摘力を')
    expect(wrapper.find('[data-testid="home-phase1-notice"]').text()).toContain('コードレビュー演習（Phase 1）を公開準備中です')
    expect(wrapper.text()).not.toContain('SQLクエリを書いて')
    expect(wrapper.text()).not.toContain('AI 問題生成')
  })

  it('displays unauthenticated state and auth links when logged out', async () => {
    mockIsLoggedIn.value = false
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.find('[data-testid="home-auth-badge"]').text()).toBe('未ログイン')
    expect(wrapper.find('a[href="/register"]').exists()).toBe(true)
    expect(wrapper.find('a[href="/login"]').exists()).toBe(true)
    expect(wrapper.find('a[href="/profile"]').exists()).toBe(false)
  })

  it('displays logged-in state and profile links when authenticated', async () => {
    mockIsLoggedIn.value = true
    mockUsername.value = 'レビュー太郎'

    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.find('[data-testid="home-auth-badge"]').text()).toBe('ログイン中')
    expect(wrapper.text()).toContain('レビュー太郎')
    expect(wrapper.find('a[href="/profile"]').exists()).toBe(true)
    expect(wrapper.find('a[href="/login"]').exists()).toBe(false)
  })
})
