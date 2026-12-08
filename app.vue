<template>
  <div>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useAuth } from '~/composables/useAuth'

// Global app initialization
const { checkAuth } = useAuth()

// Check authentication on app start (automatically syncs user progress via useAuth)
onMounted(async () => {
  await checkAuth()
})
</script>
