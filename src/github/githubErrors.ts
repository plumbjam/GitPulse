export type GitHubClientErrorCode =
  | 'invalid_username'
  | 'missing_token'
  | 'not_found'
  | 'rate_limited'
  | 'network_error'
  | 'http_error'
  | 'graphql_error'
  | 'calendar_unavailable'

type GitHubClientErrorOptions = {
  code: GitHubClientErrorCode
  message?: string
  username?: string
  status?: number
  retryAt?: number
}

export class GitHubClientError extends Error {
  code: GitHubClientErrorCode
  username?: string
  status?: number
  retryAt?: number

  constructor({ code, message, username, status, retryAt }: GitHubClientErrorOptions) {
    super(message ?? createGitHubClientErrorMessage({ code, username, status, retryAt }))
    this.name = 'GitHubClientError'
    this.code = code
    this.username = username
    this.status = status
    this.retryAt = retryAt
  }
}

export function isGitHubClientError(value: unknown): value is GitHubClientError {
  return value instanceof GitHubClientError
}

export function createGitHubClientErrorMessage(error: {
  code: GitHubClientErrorCode
  username?: string
  status?: number
  retryAt?: number
}) {
  switch (error.code) {
    case 'invalid_username':
      return 'Enter a valid GitHub username.'
    case 'missing_token':
      return 'Add a GitHub token to fetch contribution calendars.'
    case 'not_found':
      return 'User not found.'
    case 'rate_limited':
      return error.retryAt
        ? `GitHub rate limit reached. Try again at ${new Intl.DateTimeFormat(undefined, {
            timeStyle: 'medium',
            dateStyle: 'medium',
          }).format(error.retryAt)}.`
        : 'GitHub rate limit reached. Try again later.'
    case 'network_error':
      return 'Network error while contacting GitHub.'
    case 'calendar_unavailable':
      return 'The public GitHub calendar is unavailable. Try again or play the demo.'
    case 'graphql_error':
      return 'GitHub contribution calendar query failed.'
    case 'http_error':
    default:
      if (error.status) {
        return `GitHub request failed (${error.status}).`
      }

      return 'GitHub request failed.'
  }
}

export function toGitHubClientError(error: unknown, username?: string) {
  if (isGitHubClientError(error)) {
    return error
  }

  return new GitHubClientError({
    code: 'network_error',
    username,
  })
}
