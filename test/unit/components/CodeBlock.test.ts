import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import CodeBlock from '~/components/ui/CodeBlock.vue'

describe('CodeBlock Component', () => {
  const sqlCode = 'SELECT id, name FROM users WHERE age > 20;'

  it('should render sql code with syntax highlight span tags', () => {
    const wrapper = mount(CodeBlock, {
      props: {
        code: sqlCode,
        language: 'sql',
      },
    })

    // Check keywords highlighting
    expect(wrapper.html()).toContain('SELECT')
    expect(wrapper.html()).toContain('FROM')
    expect(wrapper.html()).toContain('WHERE')
    expect(wrapper.html()).toContain('text-indigo-400')
  })

  it('should render title or language header', () => {
    const wrapper = mount(CodeBlock, {
      props: {
        code: sqlCode,
        title: '分析クエリ',
      },
    })
    expect(wrapper.text()).toContain('分析クエリ')
  })

  it('should have a copy button', async () => {
    const wrapper = mount(CodeBlock, {
      props: {
        code: sqlCode,
      },
    })
    const copyButton = wrapper.find('button')
    expect(copyButton.exists()).toBe(true)
    expect(copyButton.text()).toContain('コピー')
  })
})
