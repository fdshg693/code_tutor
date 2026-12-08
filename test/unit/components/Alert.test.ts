import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import Alert from '~/components/ui/Alert.vue'

describe('Alert Component', () => {
  it('should render message correctly', () => {
    const wrapper = mount(Alert, {
      props: {
        message: 'これはテストメッセージです',
      },
    })
    expect(wrapper.text()).toContain('これはテストメッセージです')
  })

  it('should render title when provided', () => {
    const wrapper = mount(Alert, {
      props: {
        title: '警告タイトル',
        message: '警告本文',
      },
    })
    expect(wrapper.find('h4').text()).toBe('警告タイトル')
    expect(wrapper.text()).toContain('警告本文')
  })

  it('should apply appropriate classes based on variant', () => {
    const errorAlert = mount(Alert, {
      props: { variant: 'error', message: 'エラー' },
    })
    expect(errorAlert.classes()).toContain('bg-rose-50/80')

    const successAlert = mount(Alert, {
      props: { variant: 'success', message: '成功' },
    })
    expect(successAlert.classes()).toContain('bg-emerald-50/80')

    const warningAlert = mount(Alert, {
      props: { variant: 'warning', message: '注意' },
    })
    expect(warningAlert.classes()).toContain('bg-amber-50/80')
  })

  it('should render default slot content', () => {
    const wrapper = mount(Alert, {
      slots: {
        default: '<span class="custom-content">スロットコンテンツ</span>',
      },
    })
    expect(wrapper.find('.custom-content').exists()).toBe(true)
    expect(wrapper.text()).toContain('スロットコンテンツ')
  })

  it('should emit dismiss event when close button is clicked', async () => {
    const wrapper = mount(Alert, {
      props: {
        dismissible: true,
        message: '閉じられるアラート',
      },
    })
    const closeBtn = wrapper.find('button[aria-label="閉じる"]')
    expect(closeBtn.exists()).toBe(true)
    await closeBtn.trigger('click')
    expect(wrapper.emitted('dismiss')).toBeTruthy()
  })
})
