export const PUBLIC_CALENDAR_PATH = '/api/public-calendar'
export const GITHUB_LOGIN = /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i
export const PUBLIC_CALENDAR_DAY_MS = 86_400_000
export const GITHUB_CALENDAR_LEVELS = [
  'NONE',
  'FIRST_QUARTILE',
  'SECOND_QUARTILE',
  'THIRD_QUARTILE',
  'FOURTH_QUARTILE',
] as const

export type PublicCalendarDay = {
  date: string
  count: number
  level: (typeof GITHUB_CALENDAR_LEVELS)[number]
}

export type PublicCalendar = {
  login: string
  from: string
  to: string
  observedAt: string
  stale: boolean
  days: PublicCalendarDay[]
}

export function dateKey(timestamp: number) {
  return new Date(timestamp).toISOString().slice(0, 10)
}

export function dateOffset(date: string, days: number) {
  return dateKey(Date.parse(date) + days * PUBLIC_CALENDAR_DAY_MS)
}

export function publicCalendarEndpoint(value: string | undefined, development = false) {
  if (!value?.trim()) return undefined

  const url = new URL(value)
  const local = development && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (
    (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) ||
    (['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && !local) ||
    url.pathname !== PUBLIC_CALENDAR_PATH ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error('Configure a public calendar URL ending in ' + PUBLIC_CALENDAR_PATH + '.')
  }
  return url.href
}
