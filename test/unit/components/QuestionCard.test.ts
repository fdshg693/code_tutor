import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import QuestionCard from '~/components/ui/QuestionCard.vue'

describe('QuestionCard.vue (Step 4 UI Component)', () => {
  const defaultQuestion = {
    id: 1,
    level: 1,
    genre: 'SELECT',
    subgenre: 'BASIC',
    question: '全ユーザーの名前と年齢を取得してください。',
    DbName: 'users',
    explanation: 'SELECT name, age FROM users;',
  }

  const mountCard = (props: { question: any, isCompleted?: boolean }) => {
    return mount(QuestionCard, {
      props,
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

  it('renders question ID, title, DB name, and subgenre tag', () => {
    const wrapper = mountCard({ question: defaultQuestion, isCompleted: false })

    expect(wrapper.text()).toContain('#1')
    expect(wrapper.text()).toContain('全ユーザーの名前と年齢を取得してください。')
    expect(wrapper.text()).toContain('users')
    expect(wrapper.text()).toContain('BASIC')
    expect(wrapper.attributes('href')).toBe('/sql/1')
  })

  it('renders correctly for Level 1 (初級)', () => {
    const wrapper = mountCard({ question: { ...defaultQuestion, level: 1 } })
    const badge = wrapper.find('span.font-semibold.border')
    expect(badge.text()).toBe('初級')
    expect(badge.classes()).toContain('text-emerald-700')
  })

  it('renders correctly for Level 2 (中級)', () => {
    const wrapper = mountCard({ question: { ...defaultQuestion, level: 2 } })
    const badge = wrapper.find('span.font-semibold.border')
    expect(badge.text()).toBe('中級')
    expect(badge.classes()).toContain('text-amber-700')
  })

  it('renders correctly for Level 3 (上級)', () => {
    const wrapper = mountCard({ question: { ...defaultQuestion, level: 3 } })
    const badge = wrapper.find('span.font-semibold.border')
    expect(badge.text()).toBe('上級')
    expect(badge.classes()).toContain('text-rose-700')
  })

  it('displays uncompleted status when isCompleted is false', () => {
    const wrapper = mountCard({ question: defaultQuestion, isCompleted: false })
    expect(wrapper.text()).toContain('未着手')
    expect(wrapper.text()).not.toContain('クリア済み')
    expect(wrapper.classes()).toContain('border-slate-200')
  })

  it('displays completed status and custom styling when isCompleted is true', () => {
    const wrapper = mountCard({ question: defaultQuestion, isCompleted: true })
    expect(wrapper.text()).toContain('クリア済み')
    expect(wrapper.classes()).toContain('border-emerald-200/80')
  })

  it('handles question without DbName or subgenre gracefully', () => {
    const wrapper = mountCard({
      question: {
        id: 99,
        question: 'Simple question without optional fields',
      },
    })

    expect(wrapper.text()).toContain('#99')
    expect(wrapper.text()).toContain('Simple question without optional fields')
    expect(wrapper.text()).toContain('初級') // default level 1
  })
})
