import {
  PUBLIC_CALENDAR_PATH,
  GITHUB_LOGIN,
  PUBLIC_CALENDAR_DAY_MS,
} from '../../src/github/publicCalendarContract'
import {
  CalendarUpstreamError,
  PublicGitHubCalendar,
  publicWindow,
  type CalendarSnapshot,
  type CalendarEnv,
} from './publicGitHubCalendar'

const FRESH_MS = 15 * 60_000
const MAX_ENTRIES = 256
const MAX_RESERVED_POINTS_PER_MINUTE = 30
const MAX_REFRESHES_IN_FLIGHT = 4
const INDEX_KEY = 'snapshotIndex'
const BUDGET_KEY = 'queryBudget'
const COOLDOWN_KEY = 'upstreamCooldown'

type Expiry = { key: string; expiresAt: number }
type Budget = { minute: number; points: number }
type Cooldown = { status: 429 | 503; until: number }
type Outcome = { snapshot: CalendarSnapshot; stale: boolean } | { status: number; retryAt?: number }

export type PublicCalendarBindings = CalendarEnv & {
  PUBLIC_CALENDARS?: DurableObjectNamespace
  PUBLIC_CALENDAR_ORIGINS?: string
}

export async function publicCalendarRoute(request: Request, env: PublicCalendarBindings) {
  const origin = request.headers.get('Origin')
  const origins = env.PUBLIC_CALENDAR_ORIGINS?.split(',').map((value) => value.trim()) ?? []
  const headers = new Headers({ 'Cache-Control': 'no-store', Vary: 'Origin' })
  if (origin && !origins.includes(origin)) return calendarResponse(403)
  if (origin) headers.set('Access-Control-Allow-Origin', origin)
  if (request.method === 'OPTIONS') {
    headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS')
    return new Response(null, { status: 204, headers })
  }
  if (request.method !== 'GET') return calendarResponse(405, headers)
  const login = getLogin(request)
  if (!login) return calendarResponse(400, headers)
  if (!env.PUBLIC_CALENDARS) return calendarResponse(503, headers)

  // Build a new internal request so browser credentials and arbitrary headers cannot reach the cache or GitHub.
  try {
    const scope = env.PUBLIC_CALENDARS.idFromName('public-calendar-v1')
    const response = await env.PUBLIC_CALENDARS.get(scope).fetch(
      'https://calendar.internal' + PUBLIC_CALENDAR_PATH + '?username=' + login,
    )
    response.headers.forEach((value, key) => headers.set(key, value))
    headers.set('Access-Control-Expose-Headers', 'Retry-After')
    return new Response(response.body, { status: response.status, headers })
  } catch {
    return calendarResponse(503, headers)
  }
}

export class PublicCalendarCache {
  private readonly upstream: PublicGitHubCalendar
  private readonly pending = new Map<string, Promise<Outcome>>()

  constructor(
    private readonly state: DurableObjectState,
    env: CalendarEnv,
  ) {
    this.upstream = new PublicGitHubCalendar(env)
  }

  async fetch(request: Request) {
    const login = getLogin(request)
    if (!login) return calendarResponse(400)
    const now = Date.now()
    const window = publicWindow(now)
    const key = 'calendar:' + login + ':' + window.from + ':' + window.to
    const entry = this.state.storage.kv.get<CalendarSnapshot>(key)

    if (entry && now < Date.parse(entry.calendar.observedAt) + FRESH_MS) {
      return snapshotResponse({ snapshot: entry, stale: false })
    }
    const existing = this.pending.get(key)
    if (existing) return snapshotResponse(await existing)

    const cooldown = this.state.storage.kv.get<Cooldown>(COOLDOWN_KEY)
    if (cooldown && cooldown.until > now) {
      return snapshotResponse(this.recover(entry, cooldown.status, cooldown.until))
    }

    const minute = Math.floor(now / 60_000)
    const budget = this.state.storage.kv.get<Budget>(BUDGET_KEY)
    const used = budget?.minute === minute ? budget.points : 0
    const cost = window.from === window.coreStart ? 1 : 2
    if (this.pending.size >= MAX_REFRESHES_IN_FLIGHT) {
      return snapshotResponse(this.recover(entry, 429, now + 1000))
    }
    if (used + cost > MAX_RESERVED_POINTS_PER_MINUTE) {
      return snapshotResponse(this.recover(entry, 429, (minute + 1) * 60_000))
    }
    this.state.storage.kv.put(BUDGET_KEY, { minute, points: used + cost })
    const requestInFlight = this.refresh(login, window, key, entry).finally(() =>
      this.pending.delete(key),
    )
    this.pending.set(key, requestInFlight)
    return snapshotResponse(await requestInFlight)
  }

  async alarm() {
    await this.prune()
  }

  private async refresh(
    login: string,
    window: ReturnType<typeof publicWindow>,
    key: string,
    entry: CalendarSnapshot | undefined,
  ): Promise<Outcome> {
    let snapshot: CalendarSnapshot
    try {
      snapshot = await this.upstream.read(login, window)
    } catch (error) {
      if (
        error instanceof CalendarUpstreamError &&
        (error.status === 404 || error.status === 403)
      ) {
        this.state.storage.kv.delete(key)
        return { status: error.status === 404 ? 404 : 503 }
      }
      const rateLimited = error instanceof CalendarUpstreamError && error.status === 429
      const current = this.state.storage.kv.get<Cooldown>(COOLDOWN_KEY)
      const until = Math.max(
        current?.until ?? 0,
        (error instanceof CalendarUpstreamError ? error.retryAt : undefined) ?? Date.now() + 30_000,
      )
      const status =
        rateLimited || (current?.status === 429 && current.until > Date.now()) ? 429 : 503
      this.state.storage.kv.put(COOLDOWN_KEY, { status, until })
      return this.recover(entry, status, until)
    }

    const expiry =
      Date.parse(snapshot.calendar.observedAt) +
      (snapshot.restricted ? FRESH_MS : PUBLIC_CALENDAR_DAY_MS)
    const index = this.state.storage.kv.get<Expiry[]>(INDEX_KEY) ?? []
    this.state.storage.kv.put(key, snapshot)
    await this.prune([{ key, expiresAt: expiry }, ...index.filter((item) => item.key !== key)])
    return { snapshot, stale: false }
  }

  private recover(
    entry: CalendarSnapshot | undefined,
    status: 429 | 503,
    retryAt: number,
  ): Outcome {
    if (
      entry &&
      !entry.restricted &&
      Date.now() < Date.parse(entry.calendar.observedAt) + PUBLIC_CALENDAR_DAY_MS
    ) {
      return { snapshot: entry, stale: true }
    }
    return { status, retryAt }
  }

  private async prune(index = this.state.storage.kv.get<Expiry[]>(INDEX_KEY) ?? []) {
    const remaining: Expiry[] = []
    const now = Date.now()
    for (const item of index) {
      if (item.expiresAt <= now || remaining.length >= MAX_ENTRIES) {
        this.state.storage.kv.delete(item.key)
      } else {
        remaining.push(item)
      }
    }
    this.state.storage.kv.put(INDEX_KEY, remaining)
    const next = remaining.reduce((earliest, item) => Math.min(earliest, item.expiresAt), Infinity)
    if (Number.isFinite(next)) await this.state.storage.setAlarm(next)
  }
}

function getLogin(request: Request) {
  const params = new URL(request.url).searchParams
  const login = params.get('username')?.trim().toLowerCase() ?? ''
  return [...params].length === 1 && GITHUB_LOGIN.test(login) ? login : undefined
}

function snapshotResponse(outcome: Outcome) {
  if ('snapshot' in outcome) {
    return Response.json(
      { ...outcome.snapshot.calendar, stale: outcome.stale },
      {
        headers: { 'Cache-Control': 'no-store' },
      },
    )
  }
  const headers = new Headers()
  if (outcome.retryAt)
    headers.set(
      'Retry-After',
      String(Math.max(1, Math.ceil((outcome.retryAt - Date.now()) / 1000))),
    )
  return calendarResponse(outcome.status, headers)
}

function calendarResponse(status: number, headers = new Headers()) {
  headers.set('Cache-Control', 'no-store')
  if (status === 405) headers.set('Allow', 'GET, OPTIONS')
  return Response.json(
    {
      error:
        status === 404
          ? 'GitHub user not found.'
          : status === 429
            ? 'GitHub calendar lookup is temporarily limited.'
            : status === 400
              ? 'Enter a valid GitHub username.'
              : 'The GitHub calendar is unavailable.',
    },
    { status, headers },
  )
}
