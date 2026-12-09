import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { ref } from 'vue'
import AppHeader from '~/components/ui/AppHeader.vue'

const { mockRuntimeConfig } = vi.hoisted(() => ({
  mockRuntimeConfig: {
    public: {
      enableBilling: false,
    },
  },
}))

mockNuxtImport('useRuntimeConfig', () => {
  return () => mockRuntimeConfig
})

vi.stubGlobal('useRuntimeConfig', () => mockRuntimeConfig)

// Mock vue-router
const mockRoute = ref({ path: '/' })
const mockPush = vi.fn()

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute.value,
  useRouter: () => ({
    push: mockPush,
  }),
}))

// Mock useAuth composable
const mockIsLoggedIn = ref(false)
const mockUsername = ref<string | null>(null)
const mockUserProfile = ref<{ is_admin?: boolean } | null>(null)
const mockLogout = vi.fn()

vi.mock('~/composables/useAuth', () => ({
  useAuth: () => ({
    isLoggedIn: mockIsLoggedIn,
    username: mockUsername,
    userProfile: mockUserProfile,
    logout: mockLogout,
  }),
}))

describe('AppHeader.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.value = { path: '/' }
    mockIsLoggedIn.value = false
    mockUsername.value = null
    mockUserProfile.value = null
    mockRuntimeConfig.public.enableBilling = false
  })

  const mountHeader = () => mount(AppHeader, {
    global: {
      stubs: {
        NuxtLink: {
          template: '<a :href="to"><slot /></a>',
          props: ['to'],
        },
        ThemeToggle: {
          template: '<button type="button" data-testid="theme-toggle" />',
        },
      },
    },
  })

  it('renders branding and auth links when unauthenticated without legacy SQL links', () => {
    const wrapper = mountHeader()

    expect(wrapper.text()).toContain('CodeTutor')
    expect(wrapper.text()).toContain('Code Review')
    expect(wrapper.text()).toContain('ホーム')
    expect(wrapper.text()).toContain('演習ケース')
    expect(wrapper.find('nav a[href="/reviews"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('ログイン')
    expect(wrapper.text()).toContain('新規登録')

    expect(wrapper.text()).not.toContain('SQL Studio')
    expect(wrapper.text()).not.toContain('ランダム問題')
    expect(wrapper.text()).not.toContain('AI問題生成')
    expect(wrapper.text()).not.toContain('資料・解説')
    expect(wrapper.text()).not.toContain('その他ツール')
  })

  it('displays user profile, admin link, and menu when logged in', async () => {
    mockIsLoggedIn.value = true
    mockUsername.value = 'Taro Yamada'
    mockUserProfile.value = { is_admin: true }

    const wrapper = mountHeader()

    expect(wrapper.text()).toContain('Taro Yamada')
    expect(wrapper.text()).toContain('TA')
    expect(wrapper.find('nav a[href="/profile"]').exists()).toBe(true)
    expect(wrapper.find('nav a[href="/admin"]').exists()).toBe(true)

    const userBtn = wrapper.find('button[aria-haspopup="menu"]')
    expect(userBtn.exists()).toBe(true)
    await userBtn.trigger('click')

    expect(wrapper.text()).toContain('管理者画面')
    expect(wrapper.text()).toContain('マイプロフィール')
    expect(wrapper.text()).not.toContain('プラン・利用状況')
    expect(wrapper.find('a[href="/subscription"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('ログアウト')
    expect(wrapper.find('a[href^="/sql/"]').exists()).toBe(false)
  })

  it('shows subscription link when enableBilling is true', async () => {
    mockIsLoggedIn.value = true
    mockUsername.value = 'Taro Yamada'
    mockRuntimeConfig.public.enableBilling = true

    const wrapper = mountHeader()
    const userBtn = wrapper.find('button[aria-haspopup="menu"]')
    await userBtn.trigger('click')

    expect(wrapper.text()).toContain('プラン・利用状況')
    expect(wrapper.find('a[href="/subscription"]').exists()).toBe(true)
  })

  it('toggles mobile drawer menu', async () => {
    const wrapper = mountHeader()

    const hamburgerBtn = wrapper.find('button[aria-label="メニュー"]')
    expect(hamburgerBtn.exists()).toBe(true)
    await hamburgerBtn.trigger('click')

    const drawer = wrapper.find('.md\\:hidden.border-t')
    expect(drawer.exists()).toBe(true)
    expect(drawer.text()).toContain('ホーム')
    expect(drawer.text()).toContain('演習ケース')
    expect(drawer.find('a[href="/reviews"]').exists()).toBe(true)
    expect(drawer.text()).toContain('ログイン')
    expect(drawer.text()).not.toContain('SQL問題一覧')
  })
})
