import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { ref } from 'vue'
import IndexPage from '~/pages/index.vue'
import { registerAnalyticsClient, resetAnalyticsClient } from '~/composables/useAnalytics'

const mockIsLoggedIn = ref(false)
const mockUsername = ref<string | null>(null)
const mockUseSeoMeta = vi.fn()
const mockUseHead = vi.fn()
const mockRuntimeConfig = {
  public: {
    appUrl: 'https://codetutor.example.com/',
    zennBookUrl: '',
    waitlistUrl: '',
  },
}

mockNuxtImport('useRuntimeConfig', () => {
  return () => mockRuntimeConfig
})
mockNuxtImport('useSeoMeta', () => {
  return (...args: unknown[]) => mockUseSeoMeta(...args)
})
mockNuxtImport('useHead', () => {
  return (...args: unknown[]) => mockUseHead(...args)
})
vi.stubGlobal('useRuntimeConfig', () => mockRuntimeConfig)
vi.stubGlobal('useSeoMeta', (...args: unknown[]) => mockUseSeoMeta(...args))
vi.stubGlobal('useHead', (...args: unknown[]) => mockUseHead(...args))

vi.mock('~/composables/useAuth', () => ({
  useAuth: () => ({
    isLoggedIn: mockIsLoggedIn,
    username: mockUsername,
  }),
}))

describe('pages/index.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    resetAnalyticsClient()
    mockIsLoggedIn.value = false
    mockUsername.value = null
    mockRuntimeConfig.public.zennBookUrl = ''
    mockRuntimeConfig.public.waitlistUrl = ''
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

  it('renders pivot landing hero and review cases section with links to /reviews', async () => {
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.text()).toContain('実践型コードレビュー演習プラットフォーム')
    expect(wrapper.text()).toContain('コードレビューの指摘力を')
    expect(wrapper.find('[data-testid="home-cta-reviews"]').attributes('href')).toBe('/reviews')
    expect(wrapper.find('[data-testid="home-review-cases"]').text()).toContain('実践コードレビュー演習ケース')
    expect(wrapper.findAll('[data-testid="home-featured-case"]').length).toBeGreaterThan(0)
    expect(wrapper.text()).not.toContain('SQLクエリを書いて')
    expect(wrapper.text()).not.toContain('AI 問題生成')
  })

  it('displays unauthenticated state and guest trial CTA when logged out', async () => {
    mockIsLoggedIn.value = false
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.find('[data-testid="home-auth-badge"]').text()).toBe('未ログイン')
    const guestCta = wrapper.find('[data-testid="home-cta-guest-trial"]')
    expect(guestCta.exists()).toBe(true)
    expect(guestCta.attributes('href')).toMatch(/^\/reviews\//)
    expect(guestCta.text()).toContain('ログイン不要で無料ケースを体験する')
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

  it('registers SEO meta tags and canonical URL based on runtimeConfig.public.appUrl', async () => {
    mountPage()
    await flushPromises()

    expect(mockUseSeoMeta).toHaveBeenCalledWith(expect.objectContaining({
      title: 'CodeTutor | 実践型コードレビュー演習プラットフォーム',
      ogUrl: 'https://codetutor.example.com/',
      ogImage: 'https://codetutor.example.com/ogp.png',
      twitterCard: 'summary_large_image',
    }))
    expect(mockUseHead).toHaveBeenCalledWith({
      link: [
        { rel: 'canonical', href: 'https://codetutor.example.com/' },
      ],
    })
  })

  it('tracks hero CTA clicks and toggles PaidPackInterestCard based on public URLs', async () => {
    const capture = vi.fn()
    registerAnalyticsClient({ capture })

    mockRuntimeConfig.public.waitlistUrl = 'https://tally.so/r/codetutor'
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.find('[data-testid="paid-pack-interest-card"]').exists()).toBe(true)

    await wrapper.find('[data-testid="home-cta-guest-trial"]').trigger('click')
    expect(capture).toHaveBeenCalledWith('home_cta_clicked', expect.objectContaining({
      cta_location: 'hero_guest_trial',
      is_guest: true,
    }))

    resetAnalyticsClient()
  })
})
