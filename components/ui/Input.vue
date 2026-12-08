<template>
  <div class="w-full">
    <label
      v-if="label"
      class="block text-xs font-semibold text-slate-700 mb-1.5"
    >
      {{ label }}
    </label>
    <div class="relative flex items-center">
      <!-- Prepend slot / icon -->
      <div
        v-if="$slots.prepend || icon"
        class="absolute left-3.5 text-slate-400 pointer-events-none flex items-center"
      >
        <slot name="prepend">
          <span>{{ icon }}</span>
        </slot>
      </div>

      <input
        :value="modelValue"
        :type="type"
        :placeholder="placeholder"
        :disabled="disabled"
        :class="[
          'w-full py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors placeholder:text-slate-400 disabled:opacity-50 disabled:bg-slate-100',
          ($slots.prepend || icon) ? 'pl-10' : 'pl-3.5',
          ($slots.append || clearable) ? 'pr-10' : 'pr-3.5',
        ]"
        @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      >

      <!-- Clear button or append slot -->
      <div
        v-if="$slots.append || (clearable && modelValue)"
        class="absolute right-3 text-slate-400 flex items-center"
      >
        <button
          v-if="clearable && modelValue"
          type="button"
          class="p-0.5 rounded-md hover:text-slate-600 hover:bg-slate-200 transition-colors"
          @click="$emit('update:modelValue', '')"
        >
          <svg
            class="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
        <slot
          v-else
          name="append"
        />
      </div>
    </div>
    <p
      v-if="hint"
      class="text-[11px] text-slate-500 mt-1"
    >
      {{ hint }}
    </p>
  </div>
</template>

<script setup lang="ts">
interface Props {
  modelValue?: string | number
  label?: string
  placeholder?: string
  type?: string
  disabled?: boolean
  clearable?: boolean
  icon?: string
  hint?: string
}

withDefaults(defineProps<Props>(), {
  modelValue: '',
  label: '',
  placeholder: '',
  type: 'text',
  disabled: false,
  clearable: false,
  icon: '',
  hint: '',
})

defineEmits<{
  (e: 'update:modelValue', value: string | number): void
}>()
</script>
