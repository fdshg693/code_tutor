<template>
  <div
    v-if="aiAnswer || aiErrorDisplay"
    class="mb-6 space-y-3 animate-fade-in"
  >
    <!-- AI Answer Card -->
    <div
      v-if="aiAnswer"
      class="rounded-2xl border border-purple-200/80 bg-gradient-to-br from-purple-50/70 via-indigo-50/40 to-white p-5 shadow-xs"
    >
      <div class="flex items-center gap-2.5 mb-3 pb-2 border-b border-purple-100/80">
        <div class="w-7 h-7 rounded-lg bg-purple-600 text-white flex items-center justify-center text-xs font-bold shadow-xs">
          🤖
        </div>
        <div>
          <h4 class="text-xs sm:text-sm font-bold text-slate-800">
            AIチューターの解説・回答
          </h4>
        </div>
      </div>
      <div class="text-xs sm:text-sm leading-relaxed text-slate-800 font-normal prose prose-indigo max-w-none">
        <SafeAiResponse :response="aiAnswer" />
      </div>
    </div>

    <!-- AI Error Alert -->
    <Alert
      v-if="aiErrorDisplay"
      variant="error"
      title="AIエラーが発生しました"
      :message="aiErrorDisplay"
    />
  </div>
</template>

<script setup lang="ts">
import SafeAiResponse from '~/components/SafeAiResponse.vue'
import Alert from '~/components/ui/Alert.vue'

defineProps<{
  aiAnswer: string
  aiErrorDisplay: string | null
}>()
</script>
