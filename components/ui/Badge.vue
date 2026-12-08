<template>
  <span :class="badgeClasses">
    <slot name="icon">
      <span v-if="icon">{{ icon }}</span>
    </slot>
    <slot>{{ label }}</slot>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

export type BadgeVariant = 'beginner' | 'intermediate' | 'advanced' | 'completed' | 'uncompleted' | 'neutral' | 'brand' | 'purple'
export type BadgeSize = 'sm' | 'md' | 'lg'

interface Props {
  variant?: BadgeVariant
  size?: BadgeSize
  label?: string
  icon?: string
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'neutral',
  size: 'md',
  label: '',
  icon: '',
})

const badgeClasses = computed(() => {
  const base = 'inline-flex items-center font-semibold transition-colors'

  // Size classes
  const sizeClasses: Record<BadgeSize, string> = {
    sm: 'text-[10px] px-1.5 py-0.2 rounded',
    md: 'text-xs px-2 py-0.5 rounded-md gap-1',
    lg: 'text-sm px-2.5 py-1 rounded-lg gap-1.5',
  }

  // Variant classes
  const variantClasses: Record<BadgeVariant, string> = {
    beginner: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60',
    intermediate: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60',
    advanced: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/60',
    completed: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60',
    uncompleted: 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700',
    neutral: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700',
    brand: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60',
    purple: 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800/60',
  }

  return [base, sizeClasses[props.size], variantClasses[props.variant]]
})
</script>
