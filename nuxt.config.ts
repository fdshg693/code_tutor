// https://nuxt.com/docs/api/configuration/nuxt-config
import { readFile } from 'node:fs/promises'

const appUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '')
const defaultPosthogHost = 'https://us.i.posthog.com'
const posthogHost = (process.env.NUXT_PUBLIC_POSTHOG_HOST || defaultPosthogHost).replace(/\/+$/, '')

const resolveOrigin = (rawUrl: string, fallback: string): string => {
  try {
    return new URL(rawUrl).origin
  }
  catch {
    return fallback
  }
}

const posthogOrigin = resolveOrigin(posthogHost, defaultPosthogHost)

const defaultTitle = 'CodeTutor | 実践型コードレビュー演習プラットフォーム'
const defaultDescription = 'AI生成コードや現場のプルリクエストに潜む不具合・セキュリティリスク・設計上の欠陥を見抜く実践型コードレビュー演習プラットフォーム。'
const defaultOgpImage = `${appUrl}/ogp.png`

const noindexHeaders = {
  'X-Robots-Tag': 'noindex, nofollow',
}

const sharedRouteRules = {
  '/ogp.png': {
    headers: {
      'Cross-Origin-Resource-Policy': 'cross-origin',
    },
  },
  '/favicon.ico': {
    headers: {
      'Cross-Origin-Resource-Policy': 'cross-origin',
    },
  },
  '/admin': { headers: noindexHeaders },
  '/admin/**': { headers: noindexHeaders },
  '/profile': { headers: noindexHeaders },
  '/profile/**': { headers: noindexHeaders },
  '/login': { headers: noindexHeaders },
  '/register': { headers: noindexHeaders },
  '/verify-email': { headers: noindexHeaders },
  '/subscription': { headers: noindexHeaders },
}

export default defineNuxtConfig({
  // Nuxt 4 互換性設定

  modules: [
    '@nuxtjs/tailwindcss',
    '@nuxt/eslint',
  ],
  plugins: [
    '~/plugins/global-css.ts',
  ],
  devtools: { enabled: true },
  app: {
    head: {
      htmlAttrs: {
        lang: 'ja',
      },
      title: defaultTitle,
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: defaultDescription },
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: 'CodeTutor' },
        { property: 'og:locale', content: 'ja_JP' },
        { property: 'og:title', content: defaultTitle },
        { property: 'og:description', content: defaultDescription },
        { property: 'og:url', content: `${appUrl}/` },
        { property: 'og:image', content: defaultOgpImage },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: defaultTitle },
        { name: 'twitter:description', content: defaultDescription },
        { name: 'twitter:image', content: defaultOgpImage },
      ],
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
      ],
      script: [
        {
          children: `(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||(t!=='light'&&window.matchMedia('(prefers-color-scheme:dark)').matches);if(d){document.documentElement.classList.add('dark')}}catch(e){}})();`,
        },
      ],
    },
  },
  css: [
    '~/assets/main.css',
  ],
  runtimeConfig: {
    // サーバサイド専用のキー
    openaiApiKey: process.env.OPENAI_API_KEY,
    openaiModel: process.env.OPENAI_MODEL || 'gpt-6-luna',
    stripeSecretKey: process.env.STRIPE_SECRET_KEY,
    stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    stripePriceBasic: process.env.STRIPE_PRICE_BASIC_ID || process.env.STRIPE_PRICE_BASIC || '',
    enableBilling: process.env.ENABLE_BILLING === 'true',
    // Turso database configuration
    tursoUrl: process.env.TURSO_DATABASE_URL,
    tursoAuthToken: process.env.TURSO_AUTH_TOKEN,
    databaseType: process.env.DATABASE_TYPE,
    // Email delivery (Resend) configuration
    resendApiKey: process.env.RESEND_API_KEY,
    emailFrom: process.env.EMAIL_FROM || 'Code Tutor <onboarding@resend.dev>',
    appUrl,
    // クライアントにも公開するキー（NUXT_PUBLIC_ が自動的に消えます）
    public: {
      apiKey: process.env.NUXT_PUBLIC_API_KEY,
      stripePublishableKey: process.env.NUXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
      enableBilling: process.env.ENABLE_BILLING === 'true',
      appUrl,
      posthogKey: process.env.NUXT_PUBLIC_POSTHOG_KEY || '',
      posthogHost,
      zennBookUrl: process.env.NUXT_PUBLIC_ZENN_BOOK_URL || '',
      waitlistUrl: process.env.NUXT_PUBLIC_WAITLIST_URL || '',
    },
  },
  // Security headers configuration - relaxed for development
  routeRules: process.env.NODE_ENV === 'production'
    ? {
        // Apply strict security headers in production only
        '/**': {
          headers: {
            // Content Security Policy - allow Vercel live feedback scripts and PostHog ingestion
            'Content-Security-Policy': `default-src 'self'; script-src 'self' blob: 'unsafe-inline' 'unsafe-eval' https://vercel.live; object-src 'none'; base-uri 'none'; worker-src blob:; child-src 'self'; frame-src 'self'; connect-src 'self' https://vercel.live ${posthogOrigin}; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'; media-src 'self'`,
            // Permissions Policy - disable all unnecessary features
            'Permissions-Policy': 'geolocation=(), microphone=(), camera=(), clipboard-read=(), clipboard-write=(), usb=(), serial=(), payment=(), accelerometer=(), gyroscope=(), magnetometer=(), fullscreen=(self), screen-wake-lock=()',
            // Other security headers
            'Referrer-Policy': 'strict-origin-when-cross-origin',
            'X-Content-Type-Options': 'nosniff',
            'X-Frame-Options': 'SAMEORIGIN',
            'Cross-Origin-Opener-Policy': 'same-origin',
            'Cross-Origin-Resource-Policy': 'same-origin',
            'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
          },
        },
        // Sandbox page - allow same-origin framing for iframe embedding
        '/sandbox.html': {
          headers: {
            'X-Frame-Options': 'SAMEORIGIN',
            'Cross-Origin-Resource-Policy': 'same-origin',
          },
        },
        ...sharedRouteRules,
      }
    : {
        // Development mode - more permissive CSP for Vite HMR, Vercel live feedback, and PostHog ingestion
        '/**': {
          headers: {
            'Content-Security-Policy': `default-src 'self'; script-src 'self' blob: 'unsafe-inline' 'unsafe-eval' https://vercel.live; object-src 'none'; worker-src blob:; child-src 'self'; frame-src 'self'; connect-src 'self' ws: wss: https://vercel.live ${posthogOrigin}; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'`,
            'Permissions-Policy': 'geolocation=(), microphone=(), camera=(), clipboard-read=(), clipboard-write=(), usb=(), serial=(), payment=()',
            'Referrer-Policy': 'strict-origin-when-cross-origin',
            'X-Content-Type-Options': 'nosniff',
          },
        },
        ...sharedRouteRules,
      }, future: {
    compatibilityVersion: 4,
  },
  compatibilityDate: '2025-07-01',
  // Ensure proper static file serving for sandbox and server-only review case assets
  nitro: {
    publicAssets: [
      {
        baseURL: '/',
        dir: 'public',
      },
    ],
    serverAssets: [
      {
        baseName: 'review-cases',
        dir: '../content/review-cases',
      },
    ],
  },
  vite: {
    plugins: [
      {
        // content/review-cases/ 配下の ?raw アセットに process.env.NODE_ENV や import.meta.* が含まれると、
        // Nitro の Rollup replace プラグインが文字列リテラル内を破壊して構文エラーになるため Base64 経由で安全に埋め込む
        name: 'encode-review-case-raw-assets',
        enforce: 'pre',
        async load(id: string) {
          const normalizedId = id.replace(/\\/g, '/')
          if (!normalizedId.includes('/content/review-cases/') || !normalizedId.endsWith('?raw')) {
            return null
          }
          const filePath = id.slice(0, -4)
          const raw = await readFile(filePath, 'utf-8')
          const base64 = Buffer.from(raw, 'utf-8').toString('base64')
          return [
            `const __b64 = ${JSON.stringify(base64)};`,
            `const __bytes = Uint8Array.from(atob(__b64), (c) => c.charCodeAt(0));`,
            `export default new TextDecoder('utf-8').decode(__bytes);`,
          ].join('\n')
        },
      },
    ],
  },
  eslint: {
    config: {
      stylistic: true,
    },
  },
  tailwindcss: {
    exposeConfig: true,
    viewer: true,
    // and more...
  },
})
