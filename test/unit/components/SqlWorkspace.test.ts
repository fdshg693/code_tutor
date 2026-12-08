import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import SqlWorkspace from '~/components/sql/SqlWorkspace.vue'
import { QuestionType } from '~/composables/useSqlQuestionState'
import type { useSqlQuestionController } from '~/composables/useSqlQuestionController'

// Mock child components
vi.mock('~/components/sql/SqlQuestionHeader.vue', () => ({
  default: {
    name: 'SqlQuestionHeader',
    template: '<div data-testid="sql-question-header">Header</div>',
    props: ['currentQA'],
  },
}))

vi.mock('~/components/sql/SqlQuestionContent.vue', () => ({
  default: {
    name: 'SqlQuestionContent',
    template: '<div data-testid="sql-question-content"><button class="prev-btn" @click="$emit(\'prev\')">Prev</button><button class="next-btn" @click="$emit(\'next\')">Next</button><button class="explain-btn" @click="$emit(\'show-explanation\', { genre: \'SELECT\' })">Explain</button></div>',
    props: ['currentQA', 'index', 'questionsLength', 'hideNavigation', 'alreadyAnswered'],
    emits: ['prev', 'next', 'show-explanation'],
  },
}))

vi.mock('~/components/sql/SqlAiAssistant.vue', () => ({
  default: {
    name: 'SqlAiAssistant',
    template: '<div data-testid="sql-ai-assistant">AiAssistant</div>',
    props: ['aiAnswer', 'aiErrorDisplay'],
  },
}))

vi.mock('~/components/sql/SqlExecutionPanel.vue', () => ({
  default: {
    name: 'SqlExecutionPanel',
    template: '<div data-testid="sql-execution-panel"><button class="exec-btn" @click="$emit(\'execute\')">Exec</button><button class="check-btn" @click="$emit(\'check\')">Check</button></div>',
    props: ['sql', 'isAiLoading', 'showAiPromptModal', 'userAnswerColumns', 'result', 'sqlErrorDisplay', 'isCorrect', 'currentAnswer'],
    emits: ['update:sql', 'execute', 'ask-ai', 'check'],
  },
}))

vi.mock('~/components/sql/SqlAnalysisPanel.vue', () => ({
  default: {
    name: 'SqlAnalysisPanel',
    template: '<div data-testid="sql-analysis-panel"><button class="submit-analysis-btn" @click="$emit(\'submit-answer\', \'my answer\')">Submit</button></div>',
    props: ['analysisCode', 'isAiLoading', 'genre'],
    emits: ['ask-ai', 'submit-answer'],
  },
}))

vi.mock('~/components/sql/SqlExplanationModal.vue', () => ({
  default: {
    name: 'SqlExplanationModal',
    template: '<div data-testid="sql-explanation-modal" v-if="isVisible"><button class="close-modal-btn" @click="$emit(\'close\')">Close</button></div>',
    props: ['isVisible', 'genre', 'questionId'],
    emits: ['close'],
  },
}))

describe('SqlWorkspace', () => {
  let mockController: ReturnType<typeof useSqlQuestionController>

  beforeEach(() => {
    mockController = {
      index: ref(1),
      sql: ref('SELECT * FROM users'),
      isCorrect: ref<boolean | null>(null),
      aiErrorDisplay: ref<string | null>(null),
      aiAnswer: ref(''),
      isAiLoading: ref(false),
      sqlErrorDisplay: ref<string | null>(null),
      showAiPromptModal: ref(true),
      userAnswerColumns: ref([]),
      result: ref([]),
      correctResult: ref([]),
      currentQA: ref({
        id: 1,
        question: 'ユーザーを全件取得してください',
        answer: 'SELECT * FROM users',
        type: QuestionType.EXECUTION,
        dbNames: ['users'],
        dbs: [],
        genre: ['SELECT'],
        subgenre: ['BASIC'],
        showRecordsSql: '',
      }),
      showExplanationModal: ref(false),
      explanationGenre: ref(''),
      explanationQuestionId: ref<number | undefined>(undefined),
      currentQuestionAnswered: ref(false),
      executeUserSQL: vi.fn(),
      askAI: vi.fn(),
      checkAnswer: vi.fn(),
      askAnalysisAI: vi.fn(),
      submitAnalysisAnswer: vi.fn(),
      openExplanationModal: vi.fn((data: { questionId?: number, genre: string }) => {
        mockController.showExplanationModal.value = true
        mockController.explanationGenre.value = data.genre
      }),
      closeExplanationModal: vi.fn(() => {
        mockController.showExplanationModal.value = false
      }),
      mapQuestionToCurrentQA: vi.fn(),
      loadQuestion: vi.fn(),
      resetSqlAndAi: vi.fn(),
      setNoQuestion: vi.fn(),
    }
  })

  it('should render main workspace container with #app and default components', () => {
    const wrapper = mount(SqlWorkspace, {
      props: {
        controller: mockController,
        index: 0,
        questionsLength: 5,
      },
    })

    expect(wrapper.find('#app').exists()).toBe(true)
    expect(wrapper.find('[data-testid="sql-question-header"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="sql-question-content"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="sql-ai-assistant"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="sql-execution-panel"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="sql-analysis-panel"]').exists()).toBe(false)
  })

  it('should render SqlAnalysisPanel when currentQA type is analysis', () => {
    mockController.currentQA.value.type = QuestionType.ANALYSIS
    mockController.currentQA.value.analysisCode = 'BEGIN TRANSACTION;'

    const wrapper = mount(SqlWorkspace, {
      props: {
        controller: mockController,
        index: 0,
        questionsLength: 5,
      },
    })

    expect(wrapper.find('[data-testid="sql-execution-panel"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="sql-analysis-panel"]').exists()).toBe(true)
  })

  it('should render header-extra and navigation slots', () => {
    const wrapper = mount(SqlWorkspace, {
      props: {
        controller: mockController,
      },
      slots: {
        'header-extra': '<div data-testid="custom-header-extra">Extra Bar</div>',
        'navigation': '<div data-testid="custom-navigation">Nav Bar</div>',
      },
    })

    expect(wrapper.find('[data-testid="custom-header-extra"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="custom-navigation"]').exists()).toBe(true)
  })

  it('should hide header when hideHeader is true', () => {
    const wrapper = mount(SqlWorkspace, {
      props: {
        controller: mockController,
        hideHeader: true,
      },
    })

    expect(wrapper.find('[data-testid="sql-question-header"]').exists()).toBe(false)
  })

  it('should emit prev, next, and show-explanation events', async () => {
    const wrapper = mount(SqlWorkspace, {
      props: {
        controller: mockController,
      },
    })

    const content = wrapper.findComponent({ name: 'SqlQuestionContent' })

    await content.find('.prev-btn').trigger('click')
    expect(wrapper.emitted('prev')).toBeTruthy()

    await content.find('.next-btn').trigger('click')
    expect(wrapper.emitted('next')).toBeTruthy()

    await content.find('.explain-btn').trigger('click')
    expect(wrapper.emitted('show-explanation')).toBeTruthy()
    expect(mockController.openExplanationModal).toHaveBeenCalledWith({ genre: 'SELECT' })
  })

  it('should delegate execution and check events to controller', async () => {
    const wrapper = mount(SqlWorkspace, {
      props: {
        controller: mockController,
      },
    })

    const execPanel = wrapper.findComponent({ name: 'SqlExecutionPanel' })
    await execPanel.find('.exec-btn').trigger('click')
    expect(mockController.executeUserSQL).toHaveBeenCalled()

    await execPanel.find('.check-btn').trigger('click')
    expect(mockController.checkAnswer).toHaveBeenCalled()
  })

  it('should delegate analysis answer submission to controller', async () => {
    mockController.currentQA.value.type = QuestionType.ANALYSIS

    const wrapper = mount(SqlWorkspace, {
      props: {
        controller: mockController,
      },
    })

    const analysisPanel = wrapper.findComponent({ name: 'SqlAnalysisPanel' })
    await analysisPanel.find('.submit-analysis-btn').trigger('click')
    expect(mockController.submitAnalysisAnswer).toHaveBeenCalledWith('my answer', null)
  })
})
