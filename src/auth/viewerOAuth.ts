import { buildGitHubAuthorizeUrl, getDefaultOAuthRedirectUri } from './githubOAuth'
import {
  dateOffset,
  GITHUB_CALENDAR_LEVELS,
  GITHUB_LOGIN,
  PUBLIC_CALENDAR_DAY_MS,
  VIEWER_CALENDAR_MAX_AGE_MS,
  viewerCalendarEndpoint,
  type ViewerCalendar,
} from '@/github/publicCalendarContract'

const STORAGE_KEY = 'gitpulse.viewer.authorization'
const MAX_AUTH_AGE_MS = 10 * 60_000

export async function beginViewerAuthorization(endpoint: string, clientId: string) {
  const verifier = randomHex()
  const state = randomHex()
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
  sessionStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ state, verifier, endpoint, expiresAt: Date.now() + MAX_AUTH_AGE_MS }),
  )
  const url = new URL(
    buildGitHubAuthorizeUrl({ clientId, redirectUri: getDefaultOAuthRedirectUri(), state }),
  )
  url.searchParams.set('code_challenge', challenge)
  url.searchParams.set('code_challenge_method', 'S256')
  url.searchParams.set('prompt', 'select_account')
  return url.href
}

function randomHex() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
}

export function consumeViewerAuthorization(state?: string, endpoint?: string) {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    sessionStorage.removeItem(STORAGE_KEY)
    if (!state || !raw) return
    const pending = JSON.parse(raw)
    if (
      pending.state === state &&
      pending.endpoint === endpoint &&
      pending.expiresAt > Date.now() &&
      typeof pending.verifier === 'string' &&
      /^[a-f\d]{64}$/.test(pending.verifier)
    )
      return pending.verifier as string
  } catch {
    // A missing or unreadable transaction cannot complete sign-in.
  }
}

export function getViewerEndpoint() {
  return viewerCalendarEndpoint(
    import.meta.env.VITE_GITPULSE_VIEWER_CALENDAR_URL,
    import.meta.env.DEV,
  )
}

export async function exchangeViewerCalendar(
  endpoint: string,
  code: string,
  codeVerifier: string,
  signal: AbortSignal,
): Promise<ViewerCalendar> {
  const response = await fetch(endpoint, {
    method: 'POST',
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(25_000)]),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, codeVerifier, redirectUri: getDefaultOAuthRedirectUri() }),
  })
  if (!response.ok) throw new Error('GitHub calendar request failed')
  const calendar = (await response.json()) as ViewerCalendar
  const size = (Date.parse(calendar.to) - Date.parse(calendar.from)) / PUBLIC_CALENDAR_DAY_MS + 1
  const expiresAt = Math.min(calendar.expiresAt, Date.now() + VIEWER_CALENDAR_MAX_AGE_MS)
  if (
    !GITHUB_LOGIN.test(calendar.login) ||
    !Number.isFinite(expiresAt) ||
    expiresAt <= Date.now() ||
    !Number.isInteger(size) ||
    size < 365 ||
    size > 371 ||
    !Array.isArray(calendar.days) ||
    calendar.days.length !== size ||
    calendar.days.some(
      (day, index) =>
        day.date !== dateOffset(calendar.from, index) ||
        !Number.isSafeInteger(day.count) ||
        day.count < 0 ||
        !GITHUB_CALENDAR_LEVELS.includes(day.level),
    )
  )
    throw new Error('Invalid signed-in calendar')
  return {
    login: calendar.login,
    from: calendar.from,
    to: calendar.to,
    observedAt: calendar.observedAt,
    days: calendar.days.map(({ date, count, level }) => ({ date, count, level })),
    expiresAt,
  }
}
