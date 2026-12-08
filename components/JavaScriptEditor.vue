<template>
  <div>
    <h2 class="text-lg font-bold text-purple-700 dark:text-purple-300 mb-2">
      JavaScriptを実行する
    </h2>
    <textarea
      :value="modelValue"
      rows="10"
      cols="60"
      placeholder="ここにJavaScriptコードを入力してください"
      class="w-full border border-purple-200 dark:border-slate-800 rounded-xl p-3 mb-2 font-mono focus:outline-none focus:ring-2 focus:ring-purple-400 transition bg-indigo-50 dark:bg-slate-900 text-indigo-950 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
      @input="$emit('update:modelValue', ($event.target! as HTMLTextAreaElement).value)"
    />
    <div class="flex gap-2 mb-6">
      <button
        class="px-6 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold hover:from-indigo-600 hover:to-purple-600 transition shadow-xs"
        @click="$emit('execute')"
      >
        実行
      </button>
      <button
        class="px-6 py-2 rounded-xl bg-gradient-to-r from-slate-500 to-slate-600 text-white font-bold hover:from-slate-600 hover:to-slate-700 transition shadow-xs"
        @click="$emit('clear')"
      >
        クリア
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ modelValue: string }>()
defineEmits(['update:modelValue', 'execute', 'clear'])
</script>
