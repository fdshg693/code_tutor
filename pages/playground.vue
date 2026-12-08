<template>
  <div class="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
    <!-- Header -->
    <div class="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-xl font-bold">
            ⚡
          </div>
          <div>
            <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              JavaScript プレイグラウンド
            </h1>
            <p class="text-xs text-slate-500 mt-0.5">
              隔離サンドボックス環境での安全なJSコード実行・検証
            </p>
          </div>
        </div>
        <NuxtLink
          to="/"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200/80 transition-colors self-start sm:self-center"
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
              d="M15 19l-7-7 7-7"
            />
          </svg>
          問題一覧に戻る
        </NuxtLink>
      </div>

      <!-- Security Notice Banner -->
      <div class="mt-4 p-3.5 bg-indigo-50/60 border border-indigo-200/80 rounded-xl text-xs text-indigo-900 flex items-start gap-2.5">
        <span class="text-base">🔒</span>
        <div>
          <span class="font-bold">セキュリティサンドボックス稼働中:</span>
          <span class="text-indigo-800 ml-1">DOM操作・ネットワークアクセス・機密APIは安全のため無効化されています。</span>
        </div>
      </div>
    </div>

    <!-- Secure JavaScript Editor Card -->
    <div class="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
      <SecureJavaScriptEditor v-model="code" />
    </div>

    <!-- Instructions Card -->
    <div class="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
      <h3 class="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
        <span>📖</span> プレイグラウンドの使い方
      </h3>
      <ul class="text-xs text-slate-600 space-y-1.5 list-disc list-inside mb-6">
        <li>上のエディタにJavaScriptコードを入力してください</li>
        <li><code class="font-mono bg-slate-100 px-1 py-0.5 rounded text-slate-700">console.log()</code> の出力が結果パネルにリアルタイム表示されます</li>
        <li>「安全実行」ボタンでコードを実行します（最大5秒、1分間10回制限）</li>
      </ul>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div class="p-4 bg-slate-50 border border-slate-200/80 rounded-xl">
          <h4 class="font-bold text-emerald-700 mb-2">
            ✓ サポートされている実行例:
          </h4>
          <pre class="font-mono text-[11px] text-slate-700 bg-white p-3 rounded-lg border border-slate-200 overflow-x-auto"><code>console.log("Hello CodeTutor!");

// 配列と集計
const numbers = [1, 2, 3, 4, 5];
const total = numbers.reduce((a, b) => a + b, 0);
console.log("合計:", total);</code></pre>
        </div>

        <div class="p-4 bg-rose-50/50 border border-rose-200/80 rounded-xl">
          <h4 class="font-bold text-rose-700 mb-2">
            ✕ ブロックされる危険な操作:
          </h4>
          <pre class="font-mono text-[11px] text-rose-800 bg-white p-3 rounded-lg border border-rose-200 overflow-x-auto"><code>// 以下のAPIは実行時に遮断されます
fetch('https://example.com');  // 通信
document.body;                 // DOM
window.location;              // ブラウザ</code></pre>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import SecureJavaScriptEditor from '~/components/SecureJavaScriptEditor.vue'

// Safe default code that demonstrates functionality
const code = ref(`// 安全なJavaScriptコードの例
console.log("🔒 セキュア実行環境へようこそ！");

// 基本的な変数と計算
let greeting = "Hello";
let target = "World";
console.log(greeting + " " + target + "!");

// 配列操作の例
let fruits = ["りんご", "バナナ", "オレンジ"];
console.log("果物リスト:", fruits);

fruits.forEach((fruit, index) => {
    console.log(\`\${index + 1}. \${fruit}\`);
});

// オブジェクト操作の例
let person = {
    name: "太郎",
    age: 25,
    city: "東京"
};

console.log("人物情報:", person);
console.log(\`\${person.name}さんは\${person.age}歳で、\${person.city}に住んでいます。\`);

// 数学的計算
let numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
let sum = numbers.reduce((acc, num) => acc + num, 0);
let average = sum / numbers.length;

console.log("数値:", numbers);
console.log("合計:", sum);
console.log("平均:", average);`)

// Set page title
useHead({
  title: '安全なJavaScriptプレイグラウンド - セキュア実行環境',
})
</script>
