import {
  createGitHubClientErrorMessage,
  GitHubClientError,
  isGitHubClientError,
  toGitHubClientError,
} from './githubErrors'
import type { GitPulseRepo } from '@/domain/gitpulse.types'
import type {
  GitHubIdentityFetchResult,
  GitHubIdentityFetchSuccess,
  GitHubRepoLanguagesResponse,
  GitHubRepoResponse,
  GitHubUserResponse,
} from './github.types'

const GITHUB_API_BASE_URL = 'https://api.github.com'
const GITHUB_ACCEPT_HEADER = 'application/vnd.github+json'
const GITHUB_USERNAME_REGEX = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/
const CACHE_TTL_MS = 5 * 60 * 1000
const MAX_CACHE_ENTRIES = 32
export const MAX_LANGUAGE_REPOS = 6
const LANGUAGE_REQUEST_GAP_MS = 350
const DEFAULT_RETRY_DELAY_MS = 60 * 1000

const lookupCache = createRequestCache<GitHubIdentityFetchSuccess>()
const languageCache = createRequestCache<GitHubRepoLanguagesResponse>()
let languageQueue = Promise.resolve()
let nextLanguageRequestAt = 0
let retryAt = 0

export function normaliseGitHubUsernameInput(username: string) {
  return username.trim()
}

export function getGitHubUsernameKey(username: string) {
  return normaliseGitHubUsernameInput(username).toLowerCase()
}

export function isValidGitHubUsername(username: string) {
  return GITHUB_USERNAME_REGEX.test(normaliseGitHubUsernameInput(username))
}

export async function fetchGitHubIdentityDataset(
  username: string,
): Promise<GitHubIdentityFetchResult> {
  const key = getGitHubUsernameKey(username)
  if (!isValidGitHubUsername(key)) {
    return {
      status: 'error',
      username: key,
      error: new GitHubClientError({ code: 'invalid_username', username: key }),
    }
  }

  try {
    return await lookupCache(key, async () => {
      const user = await fetchGitHubJson<GitHubUserResponse>(`/users/${key}`, key)
      const repos = await fetchGitHubJson<GitHubRepoResponse[]>(
        `/users/${key}/repos?per_page=100&sort=pushed`,
        key,
      )
      return {
        status: 'success',
        username: user.login,
        data: {
          requestedUsername: key,
          user,
          repos: repos.map((repo) => ({ repo, languages: {}, languageStatus: 'skipped' })),
          warnings: [],
          fetchedAt: new Date().toISOString(),
        },
      }
    })
  } catch (error) {
    return { status: 'error', username: key, error: toGitHubClientError(error, key) }
  }
}

export async function fetchGitHubLanguageDetails(repos: GitPulseRepo[]) {
  const languages: Record<string, GitHubRepoLanguagesResponse> = {}
  let errorMessage: string | undefined

  for (const repo of repos.slice(0, MAX_LANGUAGE_REPOS)) {
    const path = `/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}/languages`
    try {
      languages[repo.id] = await languageCache(`${path.toLowerCase()}:${repo.pushedAt}`, () => {
        const request = languageQueue.then(async () => {
          const delay = nextLanguageRequestAt - Date.now()
          if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay))
          try {
            return await fetchGitHubJson<GitHubRepoLanguagesResponse>(path)
          } finally {
            nextLanguageRequestAt = Date.now() + LANGUAGE_REQUEST_GAP_MS
          }
        })
        languageQueue = request.then(
          () => undefined,
          () => undefined,
        )
        return request
      })
    } catch (error) {
      const clientError = toGitHubClientError(error)
      if (clientError.code === 'rate_limited') {
        errorMessage = createGitHubClientErrorMessage(clientError)
        break
      }
      errorMessage = 'Some language details could not be loaded. Try again.'
    }
  }

  return { languages, errorMessage }
}

function createRequestCache<T>() {
  const entries = new Map<string, { request: Promise<T>; expiresAt: number }>()
  return (key: string, load: () => Promise<T>) => {
    const existing = entries.get(key)
    if (existing && existing.expiresAt > Date.now()) return existing.request

    entries.delete(key)
    const entry = { request: load(), expiresAt: Infinity }
    entries.set(key, entry)
    void entry.request.then(
      () => {
        entry.expiresAt = Date.now() + CACHE_TTL_MS
        if (entries.size > MAX_CACHE_ENTRIES) {
          for (const [oldestKey, oldestEntry] of entries) {
            if (oldestEntry.expiresAt === Infinity) continue
            entries.delete(oldestKey)
            if (entries.size <= MAX_CACHE_ENTRIES) break
          }
        }
      },
      () => entries.delete(key),
    )
    return entry.request
  }
}

async function fetchGitHubJson<T>(path: string, username?: string): Promise<T> {
  if (retryAt > Date.now()) {
    throw new GitHubClientError({ code: 'rate_limited', username, retryAt })
  }

  let response: Response
  try {
    response = await fetch(`${GITHUB_API_BASE_URL}${path}`, {
      headers: { Accept: GITHUB_ACCEPT_HEADER },
    })
  } catch {
    throw new GitHubClientError({ code: 'network_error', username })
  }

  const remaining = response.headers.get('x-ratelimit-remaining')
  const resetAt = remaining === '0' ? Number(response.headers.get('x-ratelimit-reset')) * 1000 : 0
  if (Number.isFinite(resetAt)) retryAt = Math.max(retryAt, resetAt)

  if (!response.ok) {
    if (response.status === 404) {
      throw new GitHubClientError({ code: 'not_found', username, status: response.status })
    }

    const responseMessage = await readGitHubErrorMessage(response)
    const retryAfter = response.headers.get('retry-after')
    if (
      response.status === 429 ||
      (response.status === 403 &&
        (remaining === '0' || retryAfter || responseMessage?.toLowerCase().includes('rate limit')))
    ) {
      const now = Date.now()
      const retryAfterAt = retryAfter
        ? /^\d+$/.test(retryAfter)
          ? now + Number(retryAfter) * 1000
          : Date.parse(retryAfter)
        : 0
      const headerRetryAt = Math.max(retryAt, Number.isFinite(retryAfterAt) ? retryAfterAt : 0)
      retryAt = headerRetryAt > now ? headerRetryAt : now + DEFAULT_RETRY_DELAY_MS
      throw new GitHubClientError({
        code: 'rate_limited',
        username,
        status: response.status,
        retryAt,
      })
    }

    throw new GitHubClientError({
      code: 'http_error',
      username,
      status: response.status,
      message:
        responseMessage &&
        responseMessage !== createGitHubClientErrorMessage({ code: 'http_error' })
          ? responseMessage
          : undefined,
    })
  }

  return (await response.json()) as T
}

async function readGitHubErrorMessage(response: Response) {
  try {
    const payload = (await response.json()) as { message?: string }
    return payload.message
  } catch {
    return undefined
  }
}

export { isGitHubClientError }
