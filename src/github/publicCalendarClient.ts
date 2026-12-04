import type {
  GitPulseContributionCalendar,
  GitPulseIdentityDataset,
  GitPulseIdentityRole,
} from '@/domain/gitpulse.types'
import { fetchGitHubIdentityDataset } from './githubClient'
import { getContributionIntensity } from './githubContributionMerge'
import { GitHubClientError } from './githubErrors'
import { normaliseGitHubIdentityDataset } from './githubNormaliser'
import {
  dateOffset,
  GITHUB_CALENDAR_LEVELS,
  GITHUB_LOGIN,
  PUBLIC_CALENDAR_DAY_MS,
  publicCalendarEndpoint,
  type PublicCalendar,
} from './publicCalendarContract'

export async function loadPublicCalendarIdentity(
  username: string,
  role: GitPulseIdentityRole,
  configuredEndpoint: string,
): Promise<GitPulseIdentityDataset> {
  const url = new URL(
    publicCalendarEndpoint(
      configuredEndpoint,
      import.meta.env.DEV || import.meta.env.MODE === 'test',
    )!,
  )
  url.searchParams.set('username', username)

  let result: PublicCalendar
  try {
    const response = await fetch(url, {
      credentials: 'omit',
      cache: 'no-store',
      signal: AbortSignal.timeout(30_000),
    })
    if (response.status === 404) throw new GitHubClientError({ code: 'not_found' })
    if (response.status === 429) {
      const retry = response.headers.get('Retry-After')
      const retryAt = retry && /^\d+$/.test(retry) ? Date.now() + Number(retry) * 1000 : undefined
      throw new GitHubClientError({ code: 'rate_limited', retryAt })
    }
    if (!response.ok) throw new GitHubClientError({ code: 'calendar_unavailable' })
    result = (await response.json()) as PublicCalendar
    const size = (Date.parse(result.to) - Date.parse(result.from)) / PUBLIC_CALENDAR_DAY_MS + 1
    if (
      !GITHUB_LOGIN.test(result.login) ||
      !Number.isFinite(Date.parse(result.observedAt)) ||
      typeof result.stale !== 'boolean' ||
      size < 365 ||
      size > 371 ||
      !Array.isArray(result.days) ||
      result.days.length !== size ||
      result.days.some(
        (day, index) =>
          day.date !== dateOffset(result.from, index) ||
          !Number.isSafeInteger(day.count) ||
          day.count < 0 ||
          !GITHUB_CALENDAR_LEVELS.includes(day.level),
      )
    ) {
      throw new GitHubClientError({ code: 'calendar_unavailable' })
    }
  } catch (error) {
    if (error instanceof GitHubClientError) throw error
    throw new GitHubClientError({ code: 'calendar_unavailable' })
  }

  const calendar: GitPulseContributionCalendar = {
    ...toContributionCalendar(result),
    publicCalendar: { observedAt: result.observedAt, stale: result.stale },
  }

  // Keep the existing repository insights when REST responds promptly.
  let timer: ReturnType<typeof setTimeout> | undefined
  const metadata = await Promise.race([
    fetchGitHubIdentityDataset(result.login),
    new Promise<undefined>((resolve) => {
      timer = setTimeout(resolve, 2500)
    }),
  ]).finally(() => clearTimeout(timer))

  if (metadata?.status === 'success') {
    return {
      ...normaliseGitHubIdentityDataset(metadata.data, role),
      contributionCalendar: calendar,
    }
  }

  return {
    identity: {
      id: 'github:' + result.login.toLowerCase(),
      username: result.login,
      profileUrl: 'https://github.com/' + result.login,
      source: 'github',
      role,
      status: 'success',
    },
    mode: 'live',
    repos: [],
    days: [],
    warnings: ['Repository details are unavailable.'],
    contributionCalendar: calendar,
  }
}

export function toContributionCalendar(
  result: Omit<PublicCalendar, 'stale'>,
): GitPulseContributionCalendar {
  return {
    from: result.from,
    to: result.to,
    totalContributions: result.days.reduce((sum, day) => sum + day.count, 0),
    dataSource: 'graphql',
    sourceUsernames: [result.login],
    days: result.days.map(({ date, count, level }) => ({
      date,
      contributionCount: count,
      intensity: getContributionIntensity(count),
      displayIntensity: GITHUB_CALENDAR_LEVELS.indexOf(level) as 0 | 1 | 2 | 3 | 4,
      sourceUsernames: [result.login],
      perIdentityCounts: { [result.login]: count },
      dataSource: 'graphql',
    })),
  }
}
