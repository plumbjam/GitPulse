import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { publicCalendarEndpoint } from './src/github/publicCalendarContract'

export default defineConfig(({ mode }) => ({
  // GitHub Pages preparation for https://<user>.github.io/GitPulse/
  base: '/GitPulse/',
  define:
    mode === 'pages'
      ? {
          'import.meta.env.VITE_GITPULSE_ENABLE_AUTH': JSON.stringify('false'),
          'import.meta.env.VITE_GITPULSE_PUBLIC_CALENDAR_URL': JSON.stringify(
            publicCalendarEndpoint(process.env.VITE_GITPULSE_PUBLIC_CALENDAR_URL) ?? '',
          ),
          'import.meta.env.VITE_GITHUB_OAUTH_CLIENT_ID': JSON.stringify(''),
          'import.meta.env.VITE_GITHUB_OAUTH_BROKER_URL': JSON.stringify(''),
        }
      : undefined,
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
}))
