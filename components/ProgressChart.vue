<template>
  <div>
    <!-- Chart Container -->
    <div
      v-if="showChart"
      class="mt-6"
    >
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Genre Progress Chart -->
        <div class="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <h4 class="text-base font-bold text-slate-800 dark:text-slate-100 mb-4">
            ジャンル別進捗
          </h4>
          <div class="w-full h-64">
            <canvas ref="genreChartCanvas" />
          </div>
        </div>

        <!-- Time Progress Chart -->
        <div class="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <h4 class="text-base font-bold text-slate-800 dark:text-slate-100 mb-4">
            日別進捗
          </h4>
          <div class="w-full h-64">
            <canvas ref="timeChartCanvas" />
          </div>
        </div>

        <!-- Level Progress Chart -->
        <div class="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <h4 class="text-base font-bold text-slate-800 dark:text-slate-100 mb-4">
            レベル別進捗
          </h4>
          <div class="w-full h-64">
            <canvas ref="levelChartCanvas" />
          </div>
        </div>

        <!-- Progress Trend Chart -->
        <div class="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <h4 class="text-base font-bold text-slate-800 dark:text-slate-100 mb-4">
            累積進捗グラフ
          </h4>
          <div class="w-full h-64">
            <canvas ref="trendChartCanvas" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick, watch } from 'vue'
import { Chart, registerables, type TooltipItem } from 'chart.js'
import { useTheme } from '~/composables/useTheme'

// Register Chart.js components
Chart.register(...registerables)

const { isDark } = useTheme()

interface ProgressData {
  username: string
  correctAnswers: Array<{
    questionId: number
    answeredAt: string
    genre?: string
    subgenre?: string
    level?: number
  }>
  stats: {
    totalCorrect: number
    lastActivity: string
  }
}

const props = defineProps<{
  progress: ProgressData | null
  showChart: boolean
  genreProgress?: Record<string, { total: number, correct: number }>
  levelProgress?: Record<string, { total: number, correct: number }>
}>()

// Chart canvas refs
const genreChartCanvas = ref<HTMLCanvasElement | null>(null)
const timeChartCanvas = ref<HTMLCanvasElement | null>(null)
const levelChartCanvas = ref<HTMLCanvasElement | null>(null)
const trendChartCanvas = ref<HTMLCanvasElement | null>(null)

// Chart instances
let genreChart: Chart | null = null
let timeChart: Chart | null = null
let levelChart: Chart | null = null
let trendChart: Chart | null = null

// Chart colors
const colors = [
  '#8B5CF6', // purple
  '#06B6D4', // cyan
  '#10B981', // emerald
  '#F59E0B', // amber
  '#EF4444', // red
  '#EC4899', // pink
  '#6366F1', // indigo
  '#84CC16', // lime
]

const getTextColor = () => (isDark.value ? '#94A3B8' : '#64748B')
const getGridColor = () => (isDark.value ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)')

const createGenreChart = () => {
  if (!genreChartCanvas.value || !props.genreProgress) return

  const labels = Object.keys(props.genreProgress)
  const data = labels.map((genre) => {
    const genreData = props.genreProgress![genre]
    return genreData.total > 0 ? (genreData.correct / genreData.total) * 100 : 0
  })

  const config = {
    type: 'doughnut' as const,
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colors.slice(0, labels.length),
        borderWidth: 2,
        borderColor: isDark.value ? '#0F172A' : '#ffffff',
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom' as const,
          labels: {
            color: getTextColor(),
          },
        },
        tooltip: {
          callbacks: {
            label: (context: TooltipItem<'doughnut'>) => {
              const label = context.label || ''
              const percentage = context.parsed.toFixed(1)
              const genreData = props.genreProgress![label]
              return `${label}: ${genreData.correct}/${genreData.total}問 (${percentage}%)`
            },
          },
        },
      },
    },
  }

  genreChart = new Chart(genreChartCanvas.value, config)
}

const createTimeChart = () => {
  if (!timeChartCanvas.value || !props.progress) return

  const answers = props.progress.correctAnswers
  const dailyData = answers.reduce((acc, answer) => {
    const date = new Date(answer.answeredAt).toISOString().split('T')[0]
    acc[date] = (acc[date] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  // Get last 7 days
  const last7Days: string[] = []
  for (let i = 6; i >= 0; i--) {
    const date = new Date()
    date.setDate(date.getDate() - i)
    last7Days.push(date.toISOString().split('T')[0])
  }

  const labels = last7Days.map((date) => {
    const d = new Date(date)
    return `${d.getMonth() + 1}/${d.getDate()}`
  })

  const data = last7Days.map(date => dailyData[date] || 0)

  const config = {
    type: 'line' as const,
    data: {
      labels,
      datasets: [{
        label: '正解数',
        data,
        borderColor: '#8B5CF6',
        backgroundColor: '#8B5CF6',
        tension: 0.3,
        fill: false,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            stepSize: 1,
            color: getTextColor(),
          },
          grid: {
            color: getGridColor(),
          },
        },
        x: {
          ticks: {
            color: getTextColor(),
          },
          grid: {
            color: getGridColor(),
          },
        },
      },
    },
  }

  timeChart = new Chart(timeChartCanvas.value, config)
}

const createLevelChart = () => {
  if (!levelChartCanvas.value || !props.levelProgress) return

  const labels = Object.keys(props.levelProgress).sort()
  const data = labels.map((level) => {
    const levelData = props.levelProgress![level]
    return levelData.correct
  })
  const maxData = labels.map((level) => {
    const levelData = props.levelProgress![level]
    return levelData.total
  })

  const config = {
    type: 'bar' as const,
    data: {
      labels,
      datasets: [{
        label: '正解数',
        data,
        backgroundColor: '#10B981',
        borderColor: '#059669',
        borderWidth: 1,
      }, {
        label: '総問題数',
        data: maxData,
        backgroundColor: isDark.value ? '#334155' : '#E2E8F0',
        borderColor: isDark.value ? '#475569' : '#9CA3AF',
        borderWidth: 1,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          labels: {
            color: getTextColor(),
          },
        },
        tooltip: {
          callbacks: {
            afterLabel: (context: TooltipItem<'bar'>) => {
              const levelData = props.levelProgress![context.label]
              const percentage = levelData.total > 0 ? ((levelData.correct / levelData.total) * 100).toFixed(1) : '0'
              return `進捗率: ${percentage}%`
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            stepSize: 1,
            color: getTextColor(),
          },
          grid: {
            color: getGridColor(),
          },
        },
        x: {
          ticks: {
            color: getTextColor(),
          },
          grid: {
            color: getGridColor(),
          },
        },
      },
    },
  }

  levelChart = new Chart(levelChartCanvas.value, config)
}

const createTrendChart = () => {
  if (!trendChartCanvas.value || !props.progress) return

  const answers = [...props.progress.correctAnswers].sort((a, b) =>
    new Date(a.answeredAt).getTime() - new Date(b.answeredAt).getTime(),
  )

  // Group answers by date and calculate cumulative totals
  const dailyData: Record<string, number> = {}
  let cumulativeCount = 0

  answers.forEach((answer) => {
    const date = new Date(answer.answeredAt).toISOString().split('T')[0]
    if (!dailyData[date]) {
      dailyData[date] = 0
    }
    dailyData[date]++
  })

  // Convert to cumulative data points
  const sortedDates = Object.keys(dailyData).sort()
  const labels: string[] = []
  const data: number[] = []

  sortedDates.forEach((date) => {
    cumulativeCount += dailyData[date]
    const dateObj = new Date(date)
    labels.push(`${dateObj.getMonth() + 1}/${dateObj.getDate()}`)
    data.push(cumulativeCount)
  })

  const config = {
    type: 'line' as const,
    data: {
      labels,
      datasets: [{
        label: '累積正解数',
        data,
        borderColor: '#06B6D4',
        backgroundColor: isDark.value ? 'rgba(6, 182, 212, 0.2)' : 'rgba(6, 182, 212, 0.1)',
        tension: 0.3,
        fill: true,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          callbacks: {
            label: (context: TooltipItem<'line'>) => {
              const date = sortedDates[context.dataIndex]
              const dailyCount = dailyData[date]
              return `累積: ${context.parsed.y}問 (この日: ${dailyCount}問)`
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            stepSize: 1,
            color: getTextColor(),
          },
          grid: {
            color: getGridColor(),
          },
        },
        x: {
          ticks: {
            maxTicksLimit: 10,
            color: getTextColor(),
          },
          grid: {
            color: getGridColor(),
          },
        },
      },
    },
  }

  trendChart = new Chart(trendChartCanvas.value, config)
}

const destroyCharts = () => {
  if (genreChart) {
    genreChart.destroy()
    genreChart = null
  }
  if (timeChart) {
    timeChart.destroy()
    timeChart = null
  }
  if (levelChart) {
    levelChart.destroy()
    levelChart = null
  }
  if (trendChart) {
    trendChart.destroy()
    trendChart = null
  }
}

const createCharts = async () => {
  if (!props.showChart || !props.progress) return

  await nextTick()
  destroyCharts()

  createGenreChart()
  createTimeChart()
  createLevelChart()
  createTrendChart()
}

watch(() => props.showChart, async (newVal) => {
  if (newVal) {
    await createCharts()
  }
  else {
    destroyCharts()
  }
})

watch(() => props.progress, async () => {
  if (props.showChart) {
    await createCharts()
  }
})

watch(isDark, async () => {
  if (props.showChart) {
    await createCharts()
  }
})

onMounted(() => {
  if (props.showChart) {
    createCharts()
  }
})
</script>

<style scoped>
</style>
