import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import CategorySection from '~/components/ui/CategorySection.vue'

describe('CategorySection.vue (Step 4 UI Component)', () => {
  const sampleSubgenres = {
    BASIC: [
      { id: 1, level: 1, question: 'SELECT 1' },
      { id: 2, level: 1, question: 'SELECT 2' },
    ],
    JOIN: [
      { id: 3, level: 2, question: 'INNER JOIN' },
      { id: 4, level: 3, question: 'LEFT JOIN' },
    ],
  }

  const mountSection = (props: {
    title: string
    subgenres: Record<string, any[]>
    isCompletedFn: (id: number | string) => boolean
  }) => {
    return mount(CategorySection, {
      props,
      global: {
        stubs: {
          QuestionCard: {
            template: '<div class="stubbed-question-card" :data-id="question.id" :data-completed="isCompleted">{{ question.question }}</div>',
            props: ['question', 'isCompleted'],
          },
        },
      },
    })
  }

  it('renders section title, category icon, description, and total count', () => {
    const wrapper = mountSection({
      title: 'SELECT',
      subgenres: sampleSubgenres,
      isCompletedFn: () => false,
    })

    expect(wrapper.text()).toContain('SELECT')
    expect(wrapper.text()).toContain('🔍')
    expect(wrapper.text()).toContain('データの抽出・絞り込み・結合の基本〜応用')
    expect(wrapper.text()).toContain('全 4 問')
  })

  it('calculates completion statistics and progress percentage correctly', () => {
    // 2 out of 4 completed: id 1 and id 3
    const isCompletedFn = (id: number | string) => id === 1 || id === 3
    const wrapper = mountSection({
      title: 'SELECT',
      subgenres: sampleSubgenres,
      isCompletedFn,
    })

    expect(wrapper.text()).toContain('クリア: 2 / 4')
    expect(wrapper.text()).toContain('50%')

    const cards = wrapper.findAll('.stubbed-question-card')
    expect(cards).toHaveLength(4)
    expect(cards.at(0)?.attributes('data-completed')).toBe('true')
    expect(cards.at(1)?.attributes('data-completed')).toBe('false')
    expect(cards.at(2)?.attributes('data-completed')).toBe('true')
    expect(cards.at(3)?.attributes('data-completed')).toBe('false')
  })

  it('renders appropriate icons for different SQL keywords', () => {
    const checkIcon = (title: string, expectedIcon: string) => {
      const wrapper = mountSection({
        title,
        subgenres: { '': [{ id: 10, question: 'Q' }] },
        isCompletedFn: () => false,
      })
      expect(wrapper.text()).toContain(expectedIcon)
    }

    checkIcon('INSERT', '➕')
    checkIcon('UPDATE', '✏️')
    checkIcon('DELETE', '🗑️')
    checkIcon('DEADLOCK / TRANSACTIONS', '🔒')
    checkIcon('PERFORMANCE TUNING', '⚡')
    checkIcon('OTHER', '📊')
  })

  it('renders subgenre headings when subgenreName is not empty', () => {
    const wrapper = mountSection({
      title: 'SELECT',
      subgenres: sampleSubgenres,
      isCompletedFn: () => false,
    })

    expect(wrapper.text()).toContain('BASIC')
    expect(wrapper.text()).toContain('JOIN')
  })
})
