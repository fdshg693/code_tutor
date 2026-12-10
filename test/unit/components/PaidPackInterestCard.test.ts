import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { ref } from 'vue'
import PaidPackInterestCard from '~/components/marketing/PaidPackInterestCard.vue'
import { registerAnalyticsClient, resetAnalyticsClient } from '~/composables/useAnalytics'

const mockIsLoggedIn = ref(false)
const mockRuntimeConfig = {
  public: {
    zennBookUrl: '',
    waitlistUrl: '',
  },
}

mockNuxtImport('useRuntimeConfig', () => {
  return () => mockRuntimeConfig
})
vi.stubGlobal('useRuntimeConfig', () => mockRuntimeConfig)

vi.mock('~/composables/useAuth', () => ({
  useAuth: () => ({
    isLoggedIn: mockIsLoggedIn,
  }),
}))

describe('components/marketing/PaidPackInterestCard.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    resetAnalyticsClient()
    mockIsLoggedIn.value = false
    mockRuntimeConfig.public.zennBookUrl = ''
    mockRuntimeConfig.public.waitlistUrl = ''
  })

  afterEach(() => {
    resetAnalyticsClient()
  })

  it('hides the card completely when both external URLs are unset', () => {
    const wrapper = mount(PaidPackInterestCard, {
      props: {
        location: 'home_bottom',
      },
    })

    expect(wrapper.find('[data-testid="paid-pack-interest-card"]').exists()).toBe(false)
  })

  it('rejects unsafe URL schemes and hides invalid links', () => {
    mockRuntimeConfig.public.waitlistUrl = 'javascript:alert(1)'
    mockRuntimeConfig.public.zennBookUrl = 'data:text/html,<h1>x</h1>'

    const wrapper = mount(PaidPackInterestCard, {
      props: {
        location: 'home_bottom',
      },
    })

    expect(wrapper.find('[data-testid="paid-pack-interest-card"]').exists()).toBe(false)
  })

  it('renders only configured links and tracks paid_pack_cta_clicked events', async () => {
    const capture = vi.fn()
    registerAnalyticsClient({ capture })

    mockIsLoggedIn.value = true
    mockRuntimeConfig.public.waitlistUrl = 'https://tally.so/r/example'
    mockRuntimeConfig.public.zennBookUrl = 'https://zenn.dev/example/books/review-pack'

    const wrapper = mount(PaidPackInterestCard, {
      props: {
        location: 'review_result',
        caseId: 'case-01-auth-session',
        compact: true,
      },
    })

    const waitlistLink = wrapper.find('[data-testid="paid-pack-waitlist-link"]')
    const zennLink = wrapper.find('[data-testid="paid-pack-zenn-link"]')

    expect(waitlistLink.exists()).toBe(true)
    expect(waitlistLink.attributes('href')).toBe('https://tally.so/r/example')
    expect(waitlistLink.attributes('target')).toBe('_blank')
    expect(waitlistLink.attributes('rel')).toBe('noopener noreferrer')

    expect(zennLink.exists()).toBe(true)
    expect(zennLink.attributes('href')).toBe('https://zenn.dev/example/books/review-pack')

    await waitlistLink.trigger('click')
    await zennLink.trigger('click')

    expect(capture).toHaveBeenNthCalledWith(1, 'paid_pack_cta_clicked', {
      cta_type: 'waitlist',
      cta_location: 'review_result',
      is_guest: false,
      case_id: 'case-01-auth-session',
    })
    expect(capture).toHaveBeenNthCalledWith(2, 'paid_pack_cta_clicked', {
      cta_type: 'zenn_book',
      cta_location: 'review_result',
      is_guest: false,
      case_id: 'case-01-auth-session',
    })
  })

  it('renders only waitlist button when zennBookUrl is unset', () => {
    mockRuntimeConfig.public.waitlistUrl = 'https://tally.so/r/example'

    const wrapper = mount(PaidPackInterestCard, {
      props: {
        location: 'guest_gate',
      },
    })

    expect(wrapper.find('[data-testid="paid-pack-waitlist-link"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="paid-pack-zenn-link"]').exists()).toBe(false)
  })
})
