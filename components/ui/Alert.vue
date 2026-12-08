<template>
  <div
    :class="alertClasses"
    role="alert"
  >
    <!-- Icon -->
    <div class="flex-shrink-0 mt-0.5">
      <slot name="icon">
        <!-- Error Icon -->
        <svg
          v-if="variant === 'error'"
          class="w-5 h-5 text-rose-500"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <!-- Warning Icon -->
        <svg
          v-else-if="variant === 'warning'"
          class="w-5 h-5 text-amber-500"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
        <!-- Success Icon -->
        <svg
          v-else-if="variant === 'success'"
          class="w-5 h-5 text-emerald-500"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <!-- Info Icon (default) -->
        <svg
          v-else
          class="w-5 h-5 text-indigo-500"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </slot>
    </div>

    <!-- Content -->
    <div class="flex-1 min-w-0">
      <h4
        v-if="title"
        class="text-sm font-semibold mb-1"
        :class="titleColorClass"
      >
        {{ title }}
      </h4>
      <div
        class="text-xs sm:text-sm leading-relaxed"
        :class="textColorClass"
      >
        <slot>{{ message }}</slot>
      </div>
      <!-- Actions Slot -->
      <div
        v-if="$slots.actions"
        class="mt-2.5 flex items-center gap-2"
      >
        <slot name="actions" />
      </div>
    </div>

    <!-- Close Button (Optional) -->
    <button
      v-if="dismissible"
      type="button"
      class="flex-shrink-0 text-slate-400 hover:text-slate-600 p-1 -mr-1 -mt-1 rounded-lg hover:bg-slate-200/50 transition-colors"
      aria-label="閉じる"
      @click="$emit('dismiss')"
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
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

export type AlertVariant = 'info' | 'warning' | 'error' | 'success' | 'neutral'

interface Props {
  variant?: AlertVariant
  title?: string
  message?: string
  dismissible?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'info',
  title: '',
  message: '',
  dismissible: false,
})

defineEmits<{
  dismiss: []
}>()

const alertClasses = computed(() => {
  const base = 'flex items-start gap-3 p-4 rounded-xl border transition-all duration-150'

  const variantStyles: Record<AlertVariant, string> = {
    info: 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-200/80 dark:border-indigo-800/60 text-indigo-900 dark:text-indigo-200',
    warning: 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-200/90 dark:border-amber-800/60 text-amber-900 dark:text-amber-200',
    error: 'bg-rose-50/80 dark:bg-rose-950/40 border-rose-200/90 dark:border-rose-800/60 text-rose-900 dark:text-rose-200',
    success: 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-200/90 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200',
    neutral: 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200',
  }

  return [base, variantStyles[props.variant]]
})

const titleColorClass = computed(() => {
  const colors: Record<AlertVariant, string> = {
    info: 'text-indigo-950 dark:text-indigo-100',
    warning: 'text-amber-950 dark:text-amber-100',
    error: 'text-rose-950 dark:text-rose-100',
    success: 'text-emerald-950 dark:text-emerald-100',
    neutral: 'text-slate-900 dark:text-slate-100',
  }
  return colors[props.variant]
})

const textColorClass = computed(() => {
  const colors: Record<AlertVariant, string> = {
    info: 'text-indigo-800 dark:text-indigo-200/90',
    warning: 'text-amber-800 dark:text-amber-200/90',
    error: 'text-rose-800 dark:text-rose-200/90',
    success: 'text-emerald-800 dark:text-emerald-200/90',
    neutral: 'text-slate-600 dark:text-slate-400',
  }
  return colors[props.variant]
})
</script>
