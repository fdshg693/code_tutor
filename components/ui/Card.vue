<template>
  <component
    :is="to ? 'NuxtLink' : 'div'"
    :to="to"
    :class="cardClasses"
  >
    <slot name="header" />
    <slot />
    <slot name="footer" />
  </component>
</template>

<script setup lang="ts">
import { computed } from 'vue'

export type CardVariant = 'base' | 'interactive' | 'glass' | 'glass-dark'

interface Props {
  variant?: CardVariant
  to?: string
  padding?: 'none' | 'sm' | 'md' | 'lg'
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'base',
  to: undefined,
  padding: 'md',
})

const cardClasses = computed(() => {
  const paddingMap = {
    none: '',
    sm: 'p-3 sm:p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
  }

  const variantMap: Record<CardVariant, string> = {
    'base': 'card-base',
    'interactive': 'card-interactive',
    'glass': 'card-glass',
    'glass-dark': 'card-glass-dark',
  }

  return [variantMap[props.variant], paddingMap[props.padding]]
})
</script>
