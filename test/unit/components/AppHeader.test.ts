import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import AppHeader from '~/components/ui/AppHeader.vue'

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
const mockUserProfile = ref<any>(null)
const mockLogout = vi.fn()

vi.mock('~/composables/useAuth', () => ({
  useAuth: () => ({
    isLoggedIn: mockIsLoggedIn,
    username: mockUsername,
    userProfile: mockUserProfile,
    logout: mockLogout,
  }),
}))

describe('AppHeader.vue (Step 3 UI Component)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.value = { path: '/' }
    mockIsLoggedIn.value = false
    mockUsername.value = null
    mockUserProfile.value = null
  })

  it('renders branding and primary links when unauthenticated', () => {
    const wrapper = mount(AppHeader, {
      global: {
        stubs: {
          NuxtLink: {
            template: '<a :href="to"><slot /></a>',
            props: ['to'],
          },
        },
      },
    })

    expect(wrapper.text()).toContain('CodeTutor')
    expect(wrapper.text()).toContain('SQL Studio')
    expect(wrapper.text()).toContain('問題一覧')
    expect(wrapper.text()).toContain('ランダム問題')
    expect(wrapper.text()).toContain('AI問題生成')
    expect(wrapper.text()).toContain('ログイン')
    expect(wrapper.text()).toContain('新規登録')
  })

  it('toggles reference dropdown menu', async () => {
    const wrapper = mount(AppHeader, {
      global: {
        stubs: {
          NuxtLink: {
            template: '<a :href="to"><slot /></a>',
            props: ['to'],
          },
        },
      },
    })

    // Dropdown is initially closed
    expect(wrapper.text()).not.toContain('テーブル一覧')

    // Find and click reference button
    const buttons = wrapper.findAll('button')
    const refButton = buttons.find(b => b.text().includes('資料・解説'))
    expect(refButton).toBeDefined()
    await refButton?.trigger('click')

    // Dropdown should be open
    expect(wrapper.text()).toContain('テーブル一覧')
    expect(wrapper.text()).toContain('SQL文の説明')
  })

  it('toggles extra tools dropdown menu', async () => {
    const wrapper = mount(AppHeader, {
      global: {
        stubs: {
          NuxtLink: {
            template: '<a :href="to"><slot /></a>',
            props: ['to'],
          },
        },
      },
    })

    // Find and click extra tools button
    const buttons = wrapper.findAll('button')
    const extraButton = buttons.find(b => b.text().includes('その他ツール'))
    expect(extraButton).toBeDefined()
    await extraButton?.trigger('click')

    expect(wrapper.text()).toContain('ミニゲーム & クイズ')
    expect(wrapper.text()).toContain('JS プレイグラウンド')
  })

  it('displays user profile and menu when logged in', async () => {
    mockIsLoggedIn.value = true
    mockUsername.value = 'Taro Yamada'
    mockUserProfile.value = { is_admin: true }

    const wrapper = mount(AppHeader, {
      global: {
        stubs: {
          NuxtLink: {
            template: '<a :href="to"><slot /></a>',
            props: ['to'],
          },
        },
      },
    })

    expect(wrapper.text()).toContain('Taro Yamada')
    expect(wrapper.text()).toContain('TA') // initials

    // Click user avatar to open user menu
    const userBtn = wrapper.find('button.rounded-full')
    expect(userBtn.exists()).toBe(true)
    await userBtn.trigger('click')

    expect(wrapper.text()).toContain('管理者画面')
    expect(wrapper.text()).toContain('マイプロフィール')
    expect(wrapper.text()).toContain('サブスクリプション')
    expect(wrapper.text()).toContain('ログアウト')
  })

  it('toggles mobile drawer menu', async () => {
    const wrapper = mount(AppHeader, {
      global: {
        stubs: {
          NuxtLink: {
            template: '<a :href="to"><slot /></a>',
            props: ['to'],
          },
        },
      },
    })

    const hamburgerBtn = wrapper.find('button[aria-label="メニュー"]')
    expect(hamburgerBtn.exists()).toBe(true)
    await hamburgerBtn.trigger('click')

    // Drawer should show navigation items
    expect(wrapper.find('.md\\:hidden.border-t').exists()).toBe(true)
  })
})
