import { Buffer } from 'node:buffer'
import { createPrivateKey, sign } from 'node:crypto'
import {
  dateKey,
  dateOffset,
  GITHUB_CALENDAR_LEVELS,
  GITHUB_LOGIN,
  PUBLIC_CALENDAR_DAY_MS,
  VIEWER_CALENDAR_MAX_AGE_MS,
  type PublicCalendar,
  type PublicCalendarDay,
  type ViewerCalendar,
} from '../../src/github/publicCalendarContract'

const API = 'https://api.github.com'
const CALENDAR_FIELDS = `
    login
    contributionsCollection(from: $from, to: $to) {
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
`
const CALENDAR_QUERY = `query PublicCalendar($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) { ${CALENDAR_FIELDS} }
}`
const VIEWER_QUERY = `query ViewerCalendar($from: DateTime!, $to: DateTime!) {
  viewer { ${CALENDAR_FIELDS} }
}`

export type CalendarEnv = {
  PUBLIC_GITHUB_APP_CLIENT_ID?: string
  PUBLIC_GITHUB_APP_INSTALLATION_ID?: string
  PUBLIC_GITHUB_APP_PRIVATE_KEY?: string
}

export type CalendarSnapshot = {
  calendar: Omit<PublicCalendar, 'stale'>
  restricted: boolean
}

type CalendarUser = {
  login: string
  contributionsCollection: {
    restrictedContributionsCount: number
    contributionCalendar: {
      totalContributions: number
      weeks: {
        contributionDays: {
          date: string
          contributionCount: number
          contributionLevel: PublicCalendarDay['level']
        }[]
      }[]
    }
  }
}
type QueryResponse = {
  errors?: { type?: string }[]
  data?: { user?: CalendarUser | null; viewer?: CalendarUser | null }
}

export class CalendarUpstreamError extends Error {
  constructor(
    readonly status: 403 | 404 | 429 | 503,
    readonly retryAt?: number,
  ) {
    super('GitHub calendar unavailable')
  }
}

export function publicWindow(now: number) {
  const to = dateKey(now)
  const coreStart = dateOffset(to, -364)
  const from = dateOffset(coreStart, -new Date(coreStart).getUTCDay())
  return { from, to, coreStart }
}

export async function readViewerCalendar(
  token: string,
  expiresIn?: number,
): Promise<ViewerCalendar> {
  const now = Date.now()
  const { from, to, coreStart } = publicWindow(now)
  async function query(start: string, end: string) {
    const response = await requestCalendar(token, start, end)
    if (response.status === 401) throw new CalendarUpstreamError(403)
    return readCalendarSlice(response, start, end, 'viewer')
  }
  const core = await query(coreStart, to)
  const leading = from < coreStart ? await query(from, dateOffset(coreStart, -1)) : undefined
  if (leading && leading.login !== core.login) throw new CalendarUpstreamError(503)
  return {
    login: core.login,
    from,
    to,
    observedAt: new Date().toISOString(),
    days: [...(leading?.days ?? []), ...core.days],
    expiresAt: now + Math.min(VIEWER_CALENDAR_MAX_AGE_MS, (expiresIn ?? Infinity) * 1000),
  }
}

export class PublicGitHubCalendar {
  private token?: { value: string; expiresAt: number }
  private minting?: Promise<{ value: string; expiresAt: number }>

  constructor(private readonly env: CalendarEnv) {}

  async read(login: string, window: ReturnType<typeof publicWindow>): Promise<CalendarSnapshot> {
    const { from, to, coreStart } = window
    const core = await this.query(login, coreStart, to)
    const leading =
      from < coreStart ? await this.query(login, from, dateOffset(coreStart, -1)) : undefined
    if (leading && leading.login.toLowerCase() !== core.login.toLowerCase()) {
      throw new CalendarUpstreamError(503)
    }

    return {
      calendar: {
        login: core.login,
        from,
        to,
        observedAt: new Date(Date.now()).toISOString(),
        days: [...(leading?.days ?? []), ...core.days],
      },
      restricted: core.restricted || Boolean(leading?.restricted),
    }
  }

  private async query(login: string, from: string, to: string) {
    const token = await this.getToken()
    const response = await requestCalendar(token, from, to, login)
    if (response.status === 401) this.token = undefined
    return readCalendarSlice(response, from, to, 'user')
  }

  private async getToken() {
    if (this.token && this.token.expiresAt > Date.now() + 60_000) return this.token.value
    this.minting ??= this.mint().finally(() => {
      this.minting = undefined
    })
    this.token = await this.minting
    return this.token.value
  }

  private async mint() {
    const {
      PUBLIC_GITHUB_APP_CLIENT_ID: clientId,
      PUBLIC_GITHUB_APP_INSTALLATION_ID: id,
      PUBLIC_GITHUB_APP_PRIVATE_KEY: pem,
    } = this.env
    if (!clientId || !id || !/^\d+$/.test(id) || !pem) throw new CalendarUpstreamError(503)
    const now = Math.floor(Date.now() / 1000)
    const encode = (data: unknown) => Buffer.from(JSON.stringify(data)).toString('base64url')
    const unsigned =
      encode({ alg: 'RS256', typ: 'JWT' }) +
      '.' +
      encode({ iss: clientId, iat: now - 60, exp: now + 480 })
    const signature = sign('RSA-SHA256', Buffer.from(unsigned), createPrivateKey(pem)).toString(
      'base64url',
    )
    const response = await github(
      '/app/installations/' + id + '/access_tokens',
      unsigned + '.' + signature,
      {},
    )
    await checkResponse(response, false)
    const token = (await response.json()) as {
      token?: string
      expires_at?: string
      permissions?: Record<string, string>
    }
    const expiresAt = Date.parse(token.expires_at ?? '')
    if (
      !token.token ||
      !Number.isFinite(expiresAt) ||
      expiresAt <= Date.now() ||
      Object.entries(token.permissions ?? {}).some(
        ([permission, level]) => permission !== 'metadata' || level !== 'read',
      )
    ) {
      throw new CalendarUpstreamError(403)
    }
    const repositoryResponse = await github('/installation/repositories?per_page=1', token.token)
    await checkResponse(repositoryResponse, false)
    const repos = (await repositoryResponse.json()) as {
      total_count?: number
      repositories?: unknown[]
    }
    if (
      repos.total_count !== 0 ||
      !Array.isArray(repos.repositories) ||
      repos.repositories.length !== 0
    ) {
      throw new CalendarUpstreamError(403)
    }
    return { value: token.token, expiresAt }
  }
}

function requestCalendar(token: string, from: string, to: string, login?: string) {
  return github('/graphql', token, {
    query: login ? CALENDAR_QUERY : VIEWER_QUERY,
    variables: { ...(login ? { login } : {}), from: from + 'T00:00:00Z', to: to + 'T23:59:59Z' },
  })
}

async function readCalendarSlice(
  response: Response,
  from: string,
  to: string,
  field: 'user' | 'viewer',
) {
  await checkResponse(response)
  const payload = (await response.json()) as QueryResponse
  if (payload.errors?.length) {
    if (payload.errors.some(({ type }) => type === 'RATE_LIMITED')) {
      throw new CalendarUpstreamError(429, retryTime(response.headers))
    }
    if (payload.errors.some(({ type }) => type === 'FORBIDDEN' || type === 'UNAUTHORIZED')) {
      throw new CalendarUpstreamError(403)
    }
    if (payload.errors.some(({ type }) => type === 'NOT_FOUND'))
      throw new CalendarUpstreamError(404)
    throw new CalendarUpstreamError(503)
  }
  const user = payload.data?.[field]
  if (user === null) throw new CalendarUpstreamError(404)
  if (!user || !GITHUB_LOGIN.test(user.login)) throw new CalendarUpstreamError(503)

  const source = user.contributionsCollection
  const calendar = source.contributionCalendar
  const days = calendar.weeks
    .flatMap((week) =>
      week.contributionDays.map(({ date, contributionCount, contributionLevel }) => ({
        date,
        count: contributionCount,
        level: contributionLevel,
      })),
    )
    .sort((a, b) => a.date.localeCompare(b.date))
  const size = (Date.parse(to) - Date.parse(from)) / PUBLIC_CALENDAR_DAY_MS + 1
  if (
    !Number.isSafeInteger(source.restrictedContributionsCount) ||
    source.restrictedContributionsCount < 0 ||
    days.length !== size ||
    days.some(
      (day, index) =>
        day.date !== dateOffset(from, index) ||
        !Number.isSafeInteger(day.count) ||
        day.count < 0 ||
        !GITHUB_CALENDAR_LEVELS.includes(day.level),
    ) ||
    days.reduce((sum, day) => sum + day.count, 0) !== calendar.totalContributions
  )
    throw new CalendarUpstreamError(503)

  return { login: user.login, days, restricted: source.restrictedContributionsCount > 0 }
}

function github(path: string, token: string, data?: object) {
  return fetch(API + path, {
    method: data ? 'POST' : 'GET',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + token,
      'User-Agent': 'GitPulse-Public-Calendar',
      'X-GitHub-Api-Version': '2026-03-10',
      ...(data ? { 'Content-Type': 'application/json' } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
    redirect: 'manual',
    signal: AbortSignal.timeout(7000),
  })
}

async function checkResponse(response: Response, userQuery = true) {
  if (response.ok) return
  if (
    response.status === 429 ||
    (response.status === 403 &&
      (response.headers.has('retry-after') ||
        response.headers.get('x-ratelimit-remaining') === '0' ||
        /rate limit|abuse detection/i.test(await response.text())))
  ) {
    throw new CalendarUpstreamError(429, retryTime(response.headers))
  }
  if (response.status === 404 && userQuery) throw new CalendarUpstreamError(404)
  if ([401, 403, 404].includes(response.status)) throw new CalendarUpstreamError(403)
  throw new CalendarUpstreamError(503)
}

function retryTime(headers: Headers) {
  const now = Date.now()
  const retry = headers.get('retry-after')
  const retryAt = retry ? (/^\d+$/.test(retry) ? now + Number(retry) * 1000 : Date.parse(retry)) : 0
  const reset =
    headers.get('x-ratelimit-remaining') === '0'
      ? Number(headers.get('x-ratelimit-reset')) * 1000
      : 0
  const until = Math.max(Number.isFinite(retryAt) ? retryAt : 0, Number.isFinite(reset) ? reset : 0)
  return until > now ? until : now + 60_000
}
