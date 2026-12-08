import posthog from 'posthog-js'
import { extractUtmParams, registerAnalyticsClient, useAnalytics } from '~/composables/useAnalytics'

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()
  const posthogKey = (config.public.posthogKey || '').trim()

  if (!posthogKey) {
    registerAnalyticsClient(null)
    return
  }

  const posthogHost = (config.public.posthogHost || 'https://us.i.posthog.com').trim()

  posthog.init(posthogKey, {
    api_host: posthogHost,
    persistence: 'memory',
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: false,
    disable_session_recording: true,
    disable_surveys: true,
    advanced_disable_feature_flags: true,
    respect_dnt: true,
  })

  registerAnalyticsClient({
    capture: (eventName, properties) => {
      posthog.capture(eventName, properties)
    },
  })

  const router = useRouter()
  const { trackPageView } = useAnalytics()

  let lastTrackedFullPath: string | null = null

  const sendPageView = (route: { path: string, fullPath: string, query: Record<string, unknown> }) => {
    if (lastTrackedFullPath === route.fullPath) {
      return
    }
    lastTrackedFullPath = route.fullPath

    const utmParams = extractUtmParams(route.query)
    trackPageView(route.path, {
      ...utmParams,
      $current_url: `${window.location.origin}${route.path}`,
    })
  }

  router.isReady().then(() => {
    sendPageView(router.currentRoute.value as { path: string, fullPath: string, query: Record<string, unknown> })
  })

  router.afterEach((to) => {
    sendPageView(to as { path: string, fullPath: string, query: Record<string, unknown> })
  })
})
