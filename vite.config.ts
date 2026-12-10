import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { publicCalendarEndpoint, viewerCalendarEndpoint } from './src/github/publicCalendarContract'

export default defineConfig(({ mode }) => {
  const publicUrl =
    mode === 'pages'
      ? publicCalendarEndpoint(process.env.VITE_GITPULSE_PUBLIC_CALENDAR_URL)
      : undefined
  const viewerUrl =
    mode === 'pages'
      ? viewerCalendarEndpoint(process.env.VITE_GITPULSE_VIEWER_CALENDAR_URL)
      : undefined
  const viewerClientId =
    mode === 'pages' ? process.env.VITE_GITPULSE_VIEWER_CLIENT_ID?.trim() : undefined
  if (
    (viewerUrl || viewerClientId) &&
    (!viewerUrl || !publicUrl || !viewerClientId || !/^[A-Za-z\d]{20}$/.test(viewerClientId))
  ) {
    throw new Error(
      'Pages sign-in requires the public calendar URL, viewer calendar URL and public OAuth App client ID.',
    )
  }
  return {
    // GitHub Pages preparation for https://<user>.github.io/GitPulse/
    base: '/GitPulse/',
    define:
      mode === 'pages'
        ? {
            'import.meta.env.VITE_GITPULSE_ENABLE_AUTH': JSON.stringify('false'),
            'import.meta.env.VITE_GITPULSE_PUBLIC_CALENDAR_URL': JSON.stringify(publicUrl ?? ''),
            'import.meta.env.VITE_GITPULSE_VIEWER_CALENDAR_URL': JSON.stringify(viewerUrl ?? ''),
            'import.meta.env.VITE_GITPULSE_VIEWER_CLIENT_ID': JSON.stringify(viewerClientId ?? ''),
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
      // Suites opt into calendar endpoints with vi.stubEnv and a mocked response.
      env: {
        VITE_GITPULSE_PUBLIC_CALENDAR_URL: '',
        VITE_GITPULSE_VIEWER_CALENDAR_URL: '',
        VITE_GITPULSE_VIEWER_CLIENT_ID: '',
      },
    },
  }
})
