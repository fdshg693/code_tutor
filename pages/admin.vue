<template>
  <div class="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
    <!-- Header & Stats -->
    <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 sm:p-8">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-lg">
            🛡️
          </div>
          <div>
            <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
              管理者ダッシュボード
            </h1>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              システムユーザーとアクセス権限の管理
            </p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <NuxtLink
            to="/"
            class="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 transition-colors"
          >
            ホーム
          </NuxtLink>
          <button
            class="px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors"
            @click="logout"
          >
            ログアウト
          </button>
        </div>
      </div>

      <!-- Stats -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div class="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 p-5 rounded-2xl">
          <h3 class="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
            総ユーザー数
          </h3>
          <p class="text-3xl font-extrabold text-slate-900 dark:text-slate-100">
            {{ users.length }} <span class="text-xs font-normal text-slate-500 dark:text-slate-400">名</span>
          </p>
        </div>
        <div class="bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/60 p-5 rounded-2xl">
          <h3 class="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
            管理者数
          </h3>
          <p class="text-3xl font-extrabold text-indigo-900 dark:text-indigo-200">
            {{ adminCount }} <span class="text-xs font-normal text-indigo-700 dark:text-indigo-300">名</span>
          </p>
        </div>
        <div class="bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 p-5 rounded-2xl">
          <h3 class="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-1">
            一般ユーザー数
          </h3>
          <p class="text-3xl font-extrabold text-emerald-900 dark:text-emerald-200">
            {{ users.length - adminCount }} <span class="text-xs font-normal text-emerald-700 dark:text-emerald-300">名</span>
          </p>
        </div>
      </div>

      <!-- Create User Button -->
      <button
        class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors"
        :class="showCreateForm ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700' : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-200 dark:shadow-none'"
        @click="showCreateForm = !showCreateForm"
      >
        <span>{{ showCreateForm ? '✕' : '＋' }}</span>
        <span>{{ showCreateForm ? '作成フォームを閉じる' : '新規ユーザーを作成' }}</span>
      </button>

      <!-- Create User Form -->
      <div
        v-if="showCreateForm"
        class="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 p-6 rounded-2xl mt-4"
      >
        <h3 class="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">
          新規ユーザー作成
        </h3>
        <form
          class="grid grid-cols-1 md:grid-cols-2 gap-4"
          @submit.prevent="createUser"
        >
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">メールアドレス</label>
            <input
              v-model="newUser.email"
              type="email"
              required
              class="w-full bg-white dark:bg-slate-900 p-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            >
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">ユーザー名</label>
            <input
              v-model="newUser.username"
              type="text"
              required
              class="w-full bg-white dark:bg-slate-900 p-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            >
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">パスワード</label>
            <input
              v-model="newUser.password"
              type="password"
              required
              class="w-full bg-white dark:bg-slate-900 p-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            >
          </div>
          <div class="flex items-center pt-5">
            <label class="flex items-center text-xs text-slate-700 dark:text-slate-300 font-medium cursor-pointer">
              <input
                v-model="newUser.is_admin"
                type="checkbox"
                class="mr-2 rounded text-indigo-600 focus:ring-indigo-500/20"
              >
              管理者権限を付与する
            </label>
          </div>
          <div class="md:col-span-2 pt-2">
            <button
              type="submit"
              :disabled="isCreating"
              class="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-5 py-2.5 rounded-xl shadow-sm shadow-indigo-200 dark:shadow-none transition-colors disabled:opacity-50"
            >
              {{ isCreating ? '作成中...' : 'ユーザーを作成' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Users List -->
    <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 sm:p-8">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
            ユーザー一覧
          </h2>
          <p class="text-xs text-slate-500 dark:text-slate-400">
            登録済みアカウントの照会・権限変更・削除
          </p>
        </div>
        <!-- Search -->
        <div class="relative w-full sm:w-72">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="ユーザー検索（メール、名前）..."
            class="w-full pl-3 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
          >
        </div>
      </div>

      <!-- Users Table -->
      <div class="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
        <table class="w-full table-auto text-left text-xs">
          <thead class="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
            <tr>
              <th class="px-4 py-3">
                ID
              </th>
              <th class="px-4 py-3">
                メール
              </th>
              <th class="px-4 py-3">
                ユーザー名
              </th>
              <th class="px-4 py-3">
                権限
              </th>
              <th class="px-4 py-3">
                作成日
              </th>
              <th class="px-4 py-3 text-right">
                操作
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            <tr
              v-for="user in filteredUsers"
              :key="user.id"
              class="hover:bg-slate-50/60 dark:hover:bg-slate-800/50 transition-colors"
            >
              <td class="px-4 py-3 text-slate-400 dark:text-slate-500 font-mono">
                #{{ user.id }}
              </td>
              <td class="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                {{ user.email }}
              </td>
              <td class="px-4 py-3 text-slate-700 dark:text-slate-300">
                <span v-if="!editingUser || editingUser.id !== user.id">{{ user.username }}</span>
                <input
                  v-else
                  v-model="editingUser.username"
                  class="w-full p-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded text-xs"
                >
              </td>
              <td class="px-4 py-3">
                <span
                  v-if="!editingUser || editingUser.id !== user.id"
                  :class="user.is_admin ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'"
                  class="px-2 py-0.5 rounded-md text-[11px] font-semibold"
                >
                  {{ user.is_admin ? '🛡️ 管理者' : '👤 一般' }}
                </span>
                <label
                  v-else
                  class="flex items-center text-xs text-slate-700 dark:text-slate-300"
                >
                  <input
                    v-model="editingUser.is_admin"
                    type="checkbox"
                    class="mr-1"
                  >
                  管理者
                </label>
              </td>
              <td class="px-4 py-3 text-slate-400 dark:text-slate-500 font-mono">
                {{ formatDate(user.created_at) }}
              </td>
              <td class="px-4 py-3 text-right">
                <div class="flex items-center justify-end gap-1.5">
                  <button
                    v-if="!editingUser || editingUser.id !== user.id"
                    class="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                    @click="startEdit(user)"
                  >
                    編集
                  </button>
                  <template v-else>
                    <button
                      :disabled="isSaving"
                      class="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                      @click="saveUser"
                    >
                      保存
                    </button>
                    <button
                      class="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                      @click="cancelEdit"
                    >
                      取消
                    </button>
                  </template>
                  <button
                    :disabled="isDeleting === user.id"
                    class="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors disabled:opacity-50"
                    @click="deleteUser(user)"
                  >
                    {{ isDeleting === user.id ? '削除中...' : '削除' }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div
        v-if="filteredUsers.length === 0"
        class="text-center py-12 text-xs text-slate-400 dark:text-slate-500"
      >
        {{ searchQuery ? '検索条件に一致するユーザーが見つかりません。' : 'ユーザーが存在しません。' }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '~/composables/useAuth'

// Protect this page with admin middleware
definePageMeta({
  middleware: 'admin',
})

const router = useRouter()
const { logout: authLogout } = useAuth()

// State
const users = ref<any[]>([])
const searchQuery = ref('')
const showCreateForm = ref(false)
const editingUser = ref<any>(null)
const isCreating = ref(false)
const isSaving = ref(false)
const isDeleting = ref<number | null>(null)

const newUser = ref({
  email: '',
  username: '',
  password: '',
  is_admin: false,
})

// Computed
const adminCount = computed(() => users.value.filter(user => user.is_admin).length)

const filteredUsers = computed(() => {
  if (!searchQuery.value) return users.value

  const query = searchQuery.value.toLowerCase()
  return users.value.filter(user =>
    user.email.toLowerCase().includes(query)
    || user.username.toLowerCase().includes(query),
  )
})

// Methods
const loadUsers = async () => {
  try {
    const response = await fetch('/api/admin/users', {
      credentials: 'include',
    })

    if (response.ok) {
      users.value = await response.json()
    }
    else {
      alert('ユーザー一覧の読み込みに失敗しました。')
    }
  }
  catch (error) {
    console.error('Error loading users:', error)
    alert('ユーザー一覧の読み込み中にエラーが発生しました。')
  }
}

const createUser = async () => {
  isCreating.value = true
  try {
    const response = await fetch('/api/admin/users', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(newUser.value),
    })

    if (response.ok) {
      const createdUser = await response.json()
      users.value.unshift(createdUser)

      // Reset form
      newUser.value = {
        email: '',
        username: '',
        password: '',
        is_admin: false,
      }
      showCreateForm.value = false

      alert('ユーザーが正常に作成されました。')
    }
    else {
      const error = await response.json()
      alert(`ユーザー作成に失敗しました: ${error.message}`)
    }
  }
  catch (error) {
    console.error('Error creating user:', error)
    alert('ユーザー作成中にエラーが発生しました。')
  }
  finally {
    isCreating.value = false
  }
}

const startEdit = (user: any) => {
  editingUser.value = { ...user }
}

const cancelEdit = () => {
  editingUser.value = null
}

const saveUser = async () => {
  if (!editingUser.value) return

  isSaving.value = true
  try {
    const response = await fetch(`/api/admin/users/${editingUser.value.id}`, {
      method: 'PUT',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: editingUser.value.username,
        is_admin: editingUser.value.is_admin,
      }),
    })

    if (response.ok) {
      const updatedUser = await response.json()
      const index = users.value.findIndex(u => u.id === updatedUser.id)
      if (index !== -1) {
        users.value[index] = updatedUser
      }
      editingUser.value = null
      alert('ユーザー情報が更新されました。')
    }
    else {
      const error = await response.json()
      alert(`ユーザー更新に失敗しました: ${error.message}`)
    }
  }
  catch (error) {
    console.error('Error updating user:', error)
    alert('ユーザー更新中にエラーが発生しました。')
  }
  finally {
    isSaving.value = false
  }
}

const deleteUser = async (user: any) => {
  if (!confirm(`本当に${user.username}（${user.email}）を削除しますか？この操作は取り消せません。`)) {
    return
  }

  isDeleting.value = user.id
  try {
    const response = await fetch(`/api/admin/users/${user.id}`, {
      method: 'DELETE',
      credentials: 'include',
    })

    if (response.ok) {
      users.value = users.value.filter(u => u.id !== user.id)
      alert('ユーザーが削除されました。')
    }
    else {
      const error = await response.json()
      alert(`ユーザー削除に失敗しました: ${error.message}`)
    }
  }
  catch (error) {
    console.error('Error deleting user:', error)
    alert('ユーザー削除中にエラーが発生しました。')
  }
  finally {
    isDeleting.value = null
  }
}

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString('ja-JP', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const logout = async () => {
  await authLogout()
  await router.push('/login')
}

// Load users on mount
onMounted(() => {
  loadUsers()
})
</script>

<style scoped>
table {
  border-spacing: 0;
}
</style>
