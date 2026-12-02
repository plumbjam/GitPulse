import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fixtureAliceRepos, fixtureGitHubUserAlice } from './githubFixtures'
import { createFixtureGitHubIdentityAlice } from './githubFixtures'
import { normaliseGitHubIdentityDataset } from './githubNormaliser'

const profile = 'https://api.github.com/users/alice'
const repositories = `${profile}/repos?per_page=100&sort=pushed`
const fetchMock = vi.fn<typeof fetch>()
let client: typeof import('./githubClient')

beforeEach(async () => {
  vi.resetModules()
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-02T10:00:00Z'))
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  client = await import('./githubClient')
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('GitHub REST lookup budget', () => {
  it('uses two requests for a cold lookup and shares pending and cached work across case variants', async () => {
    fetchMock.mockImplementation(async (url) => {
      if (url === profile) return Response.json(fixtureGitHubUserAlice)
      if (url === repositories) return Response.json(fixtureAliceRepos.map(({ repo }) => repo))
      throw new Error('Unexpected URL: ' + url)
    })

    const results = await Promise.all([
      client.fetchGitHubIdentityDataset(' Alice '),
      client.fetchGitHubIdentityDataset('alice'),
    ])
    expect(results[0]).toMatchObject({
      status: 'success',
      data: {
        repos: [
          { languageStatus: 'skipped' },
          { languageStatus: 'skipped' },
          { languageStatus: 'skipped' },
        ],
      },
    })
    expect(results[0]).toBe(results[1])
    expect(await client.fetchGitHubIdentityDataset('ALICE')).toBe(results[0])
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([profile, repositories])

    vi.advanceTimersByTime(5 * 60 * 1000)
    await client.fetchGitHubIdentityDataset('alice')
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      profile,
      repositories,
      profile,
      repositories,
    ])
  })

  it("backs off all REST lookups until GitHub's primary or secondary retry time", async () => {
    const primaryReset = Date.now() + 90_000
    fetchMock.mockResolvedValueOnce(
      Response.json(
        { message: 'API rate limit exceeded' },
        {
          status: 403,
          headers: {
            'x-ratelimit-remaining': '0',
            'x-ratelimit-reset': String(primaryReset / 1000),
          },
        },
      ),
    )
    expect(await client.fetchGitHubIdentityDataset('alice')).toMatchObject({
      status: 'error',
      error: { code: 'rate_limited', retryAt: primaryReset },
    })
    expect(await client.fetchGitHubIdentityDataset('another-user')).toMatchObject({
      error: { retryAt: primaryReset },
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)

    vi.setSystemTime(primaryReset)
    fetchMock.mockResolvedValueOnce(
      Response.json({}, { status: 429, headers: { 'retry-after': '30' } }),
    )
    expect(await client.fetchGitHubIdentityDataset('alice')).toMatchObject({
      error: { code: 'rate_limited', retryAt: primaryReset + 30_000 },
    })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(await client.fetchGitHubIdentityDataset('alice')).toMatchObject({ status: 'error' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('paces a bounded language sample and reuses its completed details', async () => {
    const repos = Array.from({ length: 9 }, (_, index) => makeRepo(index))
    const startTimes: number[] = []
    fetchMock.mockImplementation(async () => {
      startTimes.push(Date.now())
      return Response.json({ TypeScript: 100 })
    })

    const first = client.fetchGitHubLanguageDetails(repos)
    const duplicate = client.fetchGitHubLanguageDetails(repos)
    await vi.runAllTimersAsync()
    const result = await first
    expect(await duplicate).toEqual(result)
    expect(Object.keys(result.languages)).toHaveLength(6)
    expect(await client.fetchGitHubLanguageDetails(repos)).toEqual(result)
    expect(fetchMock).toHaveBeenCalledTimes(6)
    expect(startTimes.slice(1).every((time, index) => time - startTimes[index] >= 350)).toBe(true)
  })

  it('keeps partial language results and stops the batch when GitHub throttles it', async () => {
    const repos = Array.from({ length: 5 }, (_, index) => makeRepo(index))
    fetchMock
      .mockResolvedValueOnce(Response.json({ message: 'Gone' }, { status: 404 }))
      .mockResolvedValueOnce(Response.json({ Rust: 100 }))
      .mockResolvedValueOnce(Response.json({}, { status: 429, headers: { 'retry-after': '60' } }))

    const batch = client.fetchGitHubLanguageDetails(repos)
    await vi.runAllTimersAsync()
    expect(await batch).toEqual({
      languages: { [repos[1].id]: { Rust: 100 } },
      errorMessage: expect.stringContaining('Try again at'),
    })
    expect(fetchMock).toHaveBeenCalledTimes(3)

    const repeated = client.fetchGitHubLanguageDetails(repos)
    await vi.runAllTimersAsync()
    expect(await repeated).toMatchObject({ errorMessage: expect.stringContaining('rate limit') })
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })
})

function makeRepo(index: number) {
  return {
    ...normaliseGitHubIdentityDataset(createFixtureGitHubIdentityAlice()).repos[0],
    id: `repo:${index}`,
    name: `repo-${index}`,
  }
}
