// https://nuxt.com/docs/api/configuration/nuxt-config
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
    appUrl: process.env.APP_URL || 'http://localhost:3000',
    // クライアントにも公開するキー（NUXT_PUBLIC_ が自動的に消えます）
    public: {
      apiKey: process.env.NUXT_PUBLIC_API_KEY,
      stripePublishableKey: process.env.NUXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
      enableBilling: process.env.ENABLE_BILLING === 'true',
    },
  },
  // Security headers configuration - relaxed for development
  routeRules: process.env.NODE_ENV === 'production' ? {
    // Apply strict security headers in production only
    '/**': {
      headers: {
        // Content Security Policy - allow Vercel live feedback scripts
        'Content-Security-Policy': 'default-src \'self\'; script-src \'self\' blob: \'unsafe-inline\' \'unsafe-eval\' https://vercel.live; object-src \'none\'; base-uri \'none\'; worker-src blob:; child-src \'self\'; frame-src \'self\'; connect-src \'self\' https://vercel.live; img-src \'self\' data:; style-src \'self\' \'unsafe-inline\'; font-src \'self\'; media-src \'self\'',
        // Permissions Policy - disable all unnecessary features
        'Permissions-Policy': 'geolocation=(), microphone=(), camera=(), clipboard-read=(), clipboard-write=(), usb=(), serial=(), payment=(), accelerometer=(), gyroscope=(), magnetometer=(), fullscreen=(self), screen-wake-lock=()',
        // Other security headers
        'Referrer-Policy': 'no-referrer',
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
  } : {
    // Development mode - more permissive CSP for Vite HMR and Vercel live feedback
    '/**': {
      headers: {
        'Content-Security-Policy': 'default-src \'self\'; script-src \'self\' blob: \'unsafe-inline\' \'unsafe-eval\' https://vercel.live; object-src \'none\'; worker-src blob:; child-src \'self\'; frame-src \'self\'; connect-src \'self\' ws: wss: https://vercel.live; img-src \'self\' data:; style-src \'self\' \'unsafe-inline\'; font-src \'self\'',
        'Permissions-Policy': 'geolocation=(), microphone=(), camera=(), clipboard-read=(), clipboard-write=(), usb=(), serial=(), payment=()',
        'Referrer-Policy': 'no-referrer',
        'X-Content-Type-Options': 'nosniff',
      },
    },
  }, future: {
    compatibilityVersion: 4,
  },
  compatibilityDate: '2025-07-01',
  // Ensure proper static file serving for sandbox
  nitro: {
    publicAssets: [
      {
        baseURL: '/',
        dir: 'public',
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
