<template>
  <div class="w-full">
    <div
      v-if="showLabel || $slots.header"
      class="flex items-center justify-between text-xs mb-1.5"
    >
      <slot name="header">
        <span
          v-if="label"
          class="font-medium text-slate-700"
        >{{ label }}</span>
        <span
          v-if="showPercentage"
          class="font-bold text-slate-500"
        >{{ clampedValue }}%</span>
      </slot>
    </div>
    <div
      class="w-full bg-slate-100 rounded-full overflow-hidden"
      :class="heightClass"
    >
      <div
        class="h-full rounded-full transition-all duration-500 ease-out"
        :class="colorClass"
        :style="{ width: `${clampedValue}%` }"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

export type ProgressColor = 'emerald' | 'indigo' | 'purple' | 'amber' | 'rose'
export type ProgressSize = 'sm' | 'md' | 'lg'

interface Props {
  value: number
  max?: number
  label?: string
  showLabel?: boolean
  showPercentage?: boolean
  color?: ProgressColor
  size?: ProgressSize
}

const props = withDefaults(defineProps<Props>(), {
  max: 100,
  label: '',
  showLabel: false,
  showPercentage: false,
  color: 'emerald',
  size: 'md',
})

const clampedValue = computed(() => {
  if (props.max <= 0) return 0
  const pct = (props.value / props.max) * 100
  return Math.min(100, Math.max(0, Math.round(pct)))
})

const heightClass = computed(() => {
  switch (props.size) {
    case 'sm': return 'h-1.5'
    case 'lg': return 'h-3.5'
    case 'md':
    default: return 'h-2 sm:h-2.5'
  }
})

const colorClass = computed(() => {
  switch (props.color) {
    case 'indigo': return 'bg-indigo-600'
    case 'purple': return 'bg-purple-600'
    case 'amber': return 'bg-amber-500'
    case 'rose': return 'bg-rose-500'
    case 'emerald':
    default: return 'bg-emerald-500'
  }
})
</script>
