import { generateKeyPairSync } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dateOffset } from '../../src/github/publicCalendarContract'
import worker from '../src/index'
import { PublicCalendarCache } from '../src/publicCalendarCache'

const key = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({
  type: 'pkcs8',
  format: 'pem',
})
const env = {
  PUBLIC_GITHUB_APP_CLIENT_ID: 'test-client',
  PUBLIC_GITHUB_APP_INSTALLATION_ID: '100',
  PUBLIC_GITHUB_APP_PRIVATE_KEY: key,
  PUBLIC_CALENDAR_ORIGINS: 'https://gitpulse.example',
}
const reference = new Date('2026-12-03T12:00:00Z').getTime()
const url = 'https://calendar.example/api/public-calendar?username='

function setup() {
  const entries = new Map()
  const storage = {
    kv: {
      get: (key: string) => entries.get(key),
      put: (key: string, value: unknown) => entries.set(key, value),
      delete: (key: string) => entries.delete(key),
    },
    setAlarm: vi.fn(async () => undefined),
  }
  const object = new PublicCalendarCache({ storage } as unknown as DurableObjectState, env)
  let restricted = 0
  let failure: 'none' | 'timeout' | 'limit' | 'gone' | 'partial' = 'none'
  let repos = 0
  const graphql = vi.fn()
  const upstream = vi.fn(async (input: string, init?: RequestInit) => {
    if (input.endsWith('/access_tokens')) {
      return Response.json({
        token: 'synthetic',
        expires_at: new Date(Date.now() + 3600_000).toISOString(),
        permissions: {},
      })
    }
    if (input.includes('/installation/repositories'))
      return Response.json({ total_count: repos, repositories: [] })
    graphql()
    if (failure === 'limit')
      return Response.json({}, { status: 429, headers: { 'Retry-After': '120' } })
    if (failure === 'gone') return Response.json({ errors: [{ type: 'NOT_FOUND' }] })
    if (failure === 'timeout') throw new Error('synthetic timeout')
    const {
      variables: { login, from, to },
    } = JSON.parse(String(init?.body))
    const days = []
    for (let date = from.slice(0, 10); date <= to.slice(0, 10); date = dateOffset(date, 1)) {
      days.push({
        date,
        contributionCount: days.length === 0 ? 2 : 0,
        contributionLevel: days.length === 0 ? 'FOURTH_QUARTILE' : 'NONE',
      })
    }
    if (failure === 'partial') days.pop()
    return Response.json({
      data: {
        user: {
          login,
          contributionsCollection: {
            restrictedContributionsCount: restricted,
            contributionCalendar: { totalContributions: 2, weeks: [{ contributionDays: days }] },
          },
        },
      },
    })
  })
  vi.stubGlobal('fetch', upstream)
  return {
    read: (login: string) => object.fetch(new Request(url + login)),
    graphql,
    setRestricted: (value: number) => {
      restricted = value
    },
    setFailure: (value: typeof failure) => {
      failure = value
    },
    setRepositoryCount: (value: number) => {
      repos = value
    },
    expire: () => object.alarm(),
    entries,
    upstream,
  }
}

describe('public calendar Worker', () => {
  beforeEach(() => vi.spyOn(Date, 'now').mockReturnValue(reference))
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('rejects invalid usernames, extra parameters and an untrusted origin without reaching the cache', async () => {
    const idFromName = vi.fn()
    const bindings = {
      ...env,
      PUBLIC_CALENDARS: { idFromName } as unknown as DurableObjectNamespace,
    }
    expect((await worker.fetch(new Request(url + 'bad!'), bindings)).status).toBe(400)
    expect((await worker.fetch(new Request(url + 'alice&from=foo'), bindings)).status).toBe(400)
    expect(
      (
        await worker.fetch(
          new Request(url + 'alice', { headers: { Origin: 'https://invalid.example' } }),
          bindings,
        )
      ).status,
    ).toBe(403)
    expect(idFromName).not.toHaveBeenCalled()
  })

  it('coalesces simultaneous case variants and uses zero upstream calls for a fresh hit', async () => {
    const worker = setup()
    const [one, two] = await Promise.all([worker.read('Alice'), worker.read('alice')])
    const window = await one.json()
    expect(await two.json()).toEqual(window)
    expect(window).toMatchObject({
      login: 'alice',
      from: '2025-11-30',
      to: '2026-12-03',
      stale: false,
    })
    expect(window.days).toHaveLength(369)
    expect(window.days[0]).toEqual({ date: '2025-11-30', count: 2, level: 'FOURTH_QUARTILE' })
    expect(window).not.toHaveProperty('restricted')
    expect(await (await worker.read('alice')).json()).toEqual(window)
    expect(worker.graphql).toHaveBeenCalledTimes(2)
    expect(worker.upstream).toHaveBeenCalledTimes(4)
  })

  it('serves a timestamped stale public-only calendar and backs off without retrying', async () => {
    const worker = setup()
    const fresh = await (await worker.read('alice')).json()
    vi.mocked(Date.now).mockReturnValue(reference + 16 * 60_000)
    worker.setFailure('limit')
    expect(await (await worker.read('alice')).json()).toEqual({ ...fresh, stale: true })
    const missing = await worker.read('bob')
    expect(missing.status).toBe(429)
    expect(missing.headers.get('Retry-After')).toBe('120')
    expect(worker.graphql).toHaveBeenCalledTimes(3)
  })

  it('reserves a shared query budget while continuing to serve warm calendars', async () => {
    const worker = setup()
    for (let index = 0; index < 15; index += 1) {
      expect((await worker.read(`user-${index}`)).status).toBe(200)
    }
    const denied = await worker.read('over-budget')
    expect(denied.status).toBe(429)
    expect(denied.headers.get('Retry-After')).toBe('60')
    expect((await worker.read('user-0')).status).toBe(200)
    expect(worker.graphql).toHaveBeenCalledTimes(30)
    vi.mocked(Date.now).mockReturnValue(reference + 60_000)
    expect((await worker.read('over-budget')).status).toBe(200)
    expect(worker.graphql).toHaveBeenCalledTimes(32)
  })

  it('never serves expired restricted data, then observes refreshed hidden counts', async () => {
    const worker = setup()
    worker.setRestricted(3)
    expect((await worker.read('alice')).status).toBe(200)
    vi.mocked(Date.now).mockReturnValue(reference + 16 * 60_000)
    await worker.expire()
    expect([...worker.entries.keys()].some((key) => key.startsWith('calendar:'))).toBe(false)
    worker.setFailure('timeout')
    expect((await worker.read('alice')).status).toBe(503)
    vi.mocked(Date.now).mockReturnValue(reference + 17 * 60_000)
    worker.setFailure('none')
    worker.setRestricted(0)
    expect(await (await worker.read('alice')).json()).toMatchObject({ stale: false })
  })

  it('invalidates a missing profile and rejects partial calendars and repo-granted credentials', async () => {
    const one = setup()
    await one.read('alice')
    vi.mocked(Date.now).mockReturnValue(reference + 16 * 60_000)
    one.setFailure('gone')
    expect((await one.read('alice')).status).toBe(404)
    expect([...one.entries.keys()].some((key) => key.startsWith('calendar:'))).toBe(false)

    const two = setup()
    two.setFailure('partial')
    expect((await two.read('alice')).status).toBe(503)
    expect([...two.entries.keys()].some((key) => key.startsWith('calendar:'))).toBe(false)

    const three = setup()
    three.setRepositoryCount(1)
    expect((await three.read('alice')).status).toBe(503)
    expect(three.graphql).not.toHaveBeenCalled()
  })
})
