import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import AiPromptSelector from '~/components/ai/AiPromptSelector.vue'
import { promptOptions } from '~/components/ai/constants/aiPromptOptions'

describe('AiPromptSelector', () => {
  it('should render all preset prompt options correctly', () => {
    const wrapper = mount(AiPromptSelector, {
      props: {
        modelValue: promptOptions[0].customPrompt,
      },
    })

    const select = wrapper.find('select')
    expect(select.exists()).toBe(true)

    const options = select.findAll('option')
    expect(options).toHaveLength(promptOptions.length)

    // 全てのプリセット表示名（確認、ヒント、改善など）が正しくレンダリングされていること
    promptOptions.forEach((option, index) => {
      expect(options[index].text()).toBe(option.display)
      expect(options[index].attributes('value')).toBe(option.customPrompt)
    })
  })

  it('should emit update:modelValue when a different prompt is selected', async () => {
    const wrapper = mount(AiPromptSelector, {
      props: {
        modelValue: promptOptions[0].customPrompt,
      },
    })

    const select = wrapper.find('select')
    // 「ヒント」の選択肢（index: 1）を選択
    const hintOption = promptOptions.find(opt => opt.display === 'ヒント')
    expect(hintOption).toBeDefined()

    await select.setValue(hintOption!.customPrompt)

    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted?.[0]).toEqual([hintOption!.customPrompt])
  })

  it('should update internal state when modelValue prop changes', async () => {
    const wrapper = mount(AiPromptSelector, {
      props: {
        modelValue: promptOptions[0].customPrompt,
      },
    })

    const hintOption = promptOptions.find(opt => opt.display === 'ヒント')
    await wrapper.setProps({ modelValue: hintOption!.customPrompt })

    const select = wrapper.find('select')
    expect((select.element as HTMLSelectElement).value).toBe(hintOption!.customPrompt)
  })
})
