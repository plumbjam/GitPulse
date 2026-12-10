import { PUBLIC_CALENDAR_PATH, VIEWER_CALENDAR_PATH } from '../../src/github/publicCalendarContract'
import { publicCalendarRoute, type PublicCalendarBindings } from './publicCalendarCache'
import { CalendarUpstreamError, readViewerCalendar } from './publicGitHubCalendar'

export { PublicCalendarCache } from './publicCalendarCache'

type Env = PublicCalendarBindings & {
  GITHUB_CLIENT_ID: string
  GITHUB_CLIENT_SECRET: string
  ALLOWED_ORIGIN?: string
  ALLOWED_REDIRECT_URIS?: string
  GITHUB_VIEWER_CALENDAR_ENABLED?: string
}

type GitHubTokenResponse = {
  access_token?: string
  token_type?: string
  scope?: string
  expires_in?: number
  error?: string
  error_description?: string
}

const EXCHANGE_PATH = '/oauth/github/exchange'
const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token'

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname === PUBLIC_CALENDAR_PATH) return publicCalendarRoute(request, env)
    const origin = request.headers.get('Origin')
    const viewerRequest = url.pathname === VIEWER_CALENDAR_PATH
    const viewerEnabled = env.GITHUB_VIEWER_CALENDAR_ENABLED === 'true'
    if (viewerRequest ? !viewerEnabled : url.pathname !== EXCHANGE_PATH || viewerEnabled) {
      return jsonResponse({ error: 'Not found.' }, 404, env, origin)
    }
    if (
      viewerRequest &&
      (!origin || origin !== env.ALLOWED_ORIGIN || !env.ALLOWED_REDIRECT_URIS?.trim())
    ) {
      return jsonResponse({ error: 'This origin is not allowed.' }, 403, env, origin)
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: buildCorsHeaders(env, origin),
      })
    }

    if (request.method !== 'POST') {
      return jsonResponse({ error: 'Use POST for GitHub OAuth token exchange.' }, 405, env, origin)
    }

    if (!isOriginAllowed(env, origin)) {
      return jsonResponse({ error: 'This origin is not allowed.' }, 403, env, origin)
    }

    if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
      return jsonResponse({ error: 'GitHub OAuth broker is not configured.' }, 500, env, origin)
    }

    const body = await readExchangeRequestBody(request)

    if (!body.code || !body.redirectUri) {
      return jsonResponse({ error: 'Missing OAuth code or redirect URI.' }, 400, env, origin)
    }

    if (!isRedirectUriAllowed(env, body.redirectUri)) {
      return jsonResponse({ error: 'This redirect URI is not allowed.' }, 400, env, origin)
    }
    if (
      viewerRequest &&
      (!/^[A-Za-z0-9._~-]{43,128}$/.test(body.codeVerifier) ||
        !URL.canParse(body.redirectUri) ||
        new URL(body.redirectUri).origin !== origin)
    ) {
      return jsonResponse({ error: 'Invalid GitHub authorization request.' }, 400, env, origin)
    }

    let tokenResponse: GitHubTokenResponse
    try {
      tokenResponse = await exchangeCodeWithGitHub(
        env,
        body.code,
        body.redirectUri,
        viewerRequest ? body.codeVerifier : undefined,
      )
    } catch {
      return jsonResponse(
        { error: 'GitHub OAuth is temporarily unavailable. Please try again.' },
        502,
        env,
        origin,
      )
    }

    if (tokenResponse.error || !tokenResponse.access_token) {
      return jsonResponse(
        {
          error:
            (!viewerRequest && tokenResponse.error_description) ||
            'GitHub did not return a usable access token. Please try again.',
        },
        400,
        env,
        origin,
      )
    }

    if (viewerRequest) {
      const scopes = tokenResponse.scope?.split(/[\s,]+/).filter(Boolean)
      if (
        scopes?.length !== 1 ||
        scopes[0] !== 'read:user' ||
        tokenResponse.token_type?.toLowerCase() !== 'bearer'
      ) {
        return jsonResponse(
          { error: 'GitHub did not grant the required profile permission.' },
          403,
          env,
          origin,
        )
      }
      try {
        const calendar = await readViewerCalendar(
          tokenResponse.access_token,
          tokenResponse.expires_in,
        )
        return jsonResponse(calendar, 200, env, origin)
      } catch (error) {
        const status = error instanceof CalendarUpstreamError ? error.status : 503
        return jsonResponse(
          { error: 'The signed-in GitHub calendar is unavailable.' },
          status,
          env,
          origin,
        )
      }
    }

    return jsonResponse(
      {
        accessToken: tokenResponse.access_token,
        tokenType: tokenResponse.token_type || 'bearer',
        scope: tokenResponse.scope || '',
      },
      200,
      env,
      origin,
    )
  },
}

async function readExchangeRequestBody(request: Request) {
  try {
    const body = (await request.json()) as Partial<{
      code: string
      redirectUri: string
      codeVerifier: string
    }>

    return {
      code: body.code?.trim() ?? '',
      redirectUri: body.redirectUri?.trim() ?? '',
      codeVerifier: body.codeVerifier ?? '',
    }
  } catch {
    return {
      code: '',
      redirectUri: '',
      codeVerifier: '',
    }
  }
}

async function exchangeCodeWithGitHub(
  env: Env,
  code: string,
  redirectUri: string,
  codeVerifier?: string,
) {
  const response = await fetch(GITHUB_TOKEN_URL, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: redirectUri,
      ...(codeVerifier ? { code_verifier: codeVerifier } : {}),
    }),
    redirect: 'manual',
    signal: AbortSignal.timeout(7000),
  })

  if (!response.ok) {
    throw new Error('OAuth upstream request failed')
  }

  try {
    const payload: unknown = await response.json()
    if (!payload || typeof payload !== 'object') {
      throw new Error('Invalid OAuth response')
    }
    return payload as GitHubTokenResponse
  } catch {
    return {
      error: 'invalid_response',
      error_description: 'GitHub returned an unreadable OAuth response.',
    } satisfies GitHubTokenResponse
  }
}

function isOriginAllowed(env: Env, origin: string | null) {
  if (!env.ALLOWED_ORIGIN || !origin) {
    return true
  }

  return origin === env.ALLOWED_ORIGIN
}

function isRedirectUriAllowed(env: Env, redirectUri: string) {
  const allowedRedirectUris = parseCommaSeparatedList(env.ALLOWED_REDIRECT_URIS)

  if (allowedRedirectUris.length) {
    return allowedRedirectUris.includes(redirectUri)
  }

  if (!env.ALLOWED_ORIGIN) {
    return true
  }

  try {
    return new URL(redirectUri).origin === env.ALLOWED_ORIGIN
  } catch {
    return false
  }
}

function buildCorsHeaders(env: Env, origin: string | null) {
  const allowOrigin = isOriginAllowed(env, origin)
    ? origin || env.ALLOWED_ORIGIN || '*'
    : env.ALLOWED_ORIGIN || 'null'

  return {
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Origin': allowOrigin,
    Vary: 'Origin',
    'Cache-Control': 'no-store',
  }
}

function jsonResponse(body: unknown, status: number, env: Env, origin: string | null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...buildCorsHeaders(env, origin),
      'Content-Type': 'application/json; charset=utf-8',
    },
  })
}

function parseCommaSeparatedList(value: string | undefined) {
  return (value ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
}
