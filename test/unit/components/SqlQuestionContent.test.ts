import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import SqlQuestionContent from '~/components/sql/SqlQuestionContent.vue'
import DatabaseTable from '~/components/DatabaseTable.vue'
import Alert from '~/components/ui/Alert.vue'

describe('SqlQuestionContent', () => {
  const baseQA = {
    id: 1,
    question: 'ユーザーの名前を取得してください',
    genre: ['SELECT'],
    subgenre: ['BASIC'],
  }

  const mockDbTable = {
    name: 'users',
    columns: ['id', 'name', 'age'],
    rows: [
      { id: 1, name: 'Alice', age: 25 },
      { id: 2, name: 'Bob', age: 30 },
    ],
  }

  it('should render database tables and NOT show no-db alert when dbs are present', () => {
    const wrapper = mount(SqlQuestionContent, {
      props: {
        currentQA: {
          ...baseQA,
          dbs: [mockDbTable],
        },
        index: 0,
        questionsLength: 5,
      },
    })

    // テーブルが表示されていること
    const tables = wrapper.findAllComponents(DatabaseTable)
    expect(tables).toHaveLength(1)
    expect(tables[0]?.props('db')).toEqual(mockDbTable)

    // 「データベーステーブルはありません」というアラートが表示されないこと
    const alert = wrapper.findComponent(Alert)
    expect(alert.exists()).toBe(false)
  })

  it('should render multiple database tables when multiple dbs are present', () => {
    const mockDbCustomers = {
      name: 'customers',
      columns: ['id', 'city'],
      rows: [{ id: 1, city: 'Tokyo' }],
    }

    const wrapper = mount(SqlQuestionContent, {
      props: {
        currentQA: {
          ...baseQA,
          dbs: [mockDbTable, mockDbCustomers],
        },
        index: 0,
        questionsLength: 5,
      },
    })

    const tables = wrapper.findAllComponents(DatabaseTable)
    expect(tables).toHaveLength(2)
    expect(wrapper.findComponent(Alert).exists()).toBe(false)
  })

  it('should show no-db alert when dbs are empty or undefined', () => {
    const wrapper = mount(SqlQuestionContent, {
      props: {
        currentQA: {
          ...baseQA,
          dbs: [],
        },
        index: 0,
        questionsLength: 5,
      },
    })

    // テーブルが表示されないこと
    const tables = wrapper.findAllComponents(DatabaseTable)
    expect(tables).toHaveLength(0)

    // 「データベーステーブルはありません」アラートが表示されること
    const alert = wrapper.findComponent(Alert)
    expect(alert.exists()).toBe(true)
    expect(alert.props('title')).toBe('データベーステーブルはありません')
  })
})
