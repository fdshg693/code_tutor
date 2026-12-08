<template>
  <component
    :is="componentType"
    :to="to"
    :href="href"
    :type="isButton ? (type || 'button') : undefined"
    :disabled="disabled || loading"
    :class="buttonClasses"
  >
    <!-- Loading Spinner -->
    <svg
      v-if="loading"
      class="animate-spin -ml-1 mr-2 h-4 w-4 text-current"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        class="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        stroke-width="4"
      />
      <path
        class="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>

    <!-- Prepend Slot / Icon -->
    <slot name="prepend" />

    <!-- Default Content -->
    <slot />

    <!-- Append Slot / Icon -->
    <slot name="append" />
  </component>
</template>

<script setup lang="ts">
import { computed, resolveComponent } from 'vue'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'accent' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

interface Props {
  variant?: ButtonVariant
  size?: ButtonSize
  to?: string
  href?: string
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  loading?: boolean
  block?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'md',
  to: undefined,
  href: undefined,
  type: 'button',
  disabled: false,
  loading: false,
  block: false,
})

const isNuxtLink = computed(() => !!props.to)
const isAnchor = computed(() => !!props.href)
const isButton = computed(() => !props.to && !props.href)

const componentType = computed(() => {
  if (props.to) return resolveComponent('NuxtLink')
  if (props.href) return 'a'
  return 'button'
})

const buttonClasses = computed(() => {
  const base = 'inline-flex items-center justify-center font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed select-none'

  const sizeClasses: Record<ButtonSize, string> = {
    sm: 'text-xs px-3 py-1.5 rounded-lg gap-1.5',
    md: 'text-sm px-4 py-2 rounded-xl gap-2',
    lg: 'text-base px-5 py-2.5 rounded-xl gap-2.5 font-semibold',
  }

  const variantClasses: Record<ButtonVariant, string> = {
    primary: 'text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 focus:ring-indigo-500/20 shadow-xs shadow-indigo-200 dark:shadow-none',
    secondary: 'text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:bg-slate-300 dark:active:bg-slate-600 focus:ring-slate-400/20',
    outline: 'text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 active:bg-slate-100 dark:active:bg-slate-700 focus:ring-slate-400/20',
    ghost: 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700 focus:ring-slate-400/20',
    accent: 'text-white bg-purple-600 hover:bg-purple-700 active:bg-purple-800 focus:ring-purple-500/20 shadow-xs shadow-purple-200 dark:shadow-none',
    danger: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/40 active:bg-rose-200 dark:active:bg-rose-800/40 focus:ring-rose-500/20',
  }

  const blockClass = props.block ? 'w-full' : ''

  return [base, sizeClasses[props.size], variantClasses[props.variant], blockClass]
})
</script>
