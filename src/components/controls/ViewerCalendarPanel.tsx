import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Button } from '@/components/ui/button'
import { parseGitHubOAuthCallback, removeGitHubOAuthCallbackParams } from '@/auth/githubOAuth'
import {
  beginViewerAuthorization,
  consumeViewerAuthorization,
  exchangeViewerCalendar,
  getViewerEndpoint,
} from '@/auth/viewerOAuth'
import type { ViewerCalendar } from '@/github/publicCalendarContract'

type Props = {
  calendar?: ViewerCalendar
  onCalendar: (calendar?: ViewerCalendar) => void
}

export function ViewerCalendarPanel({ calendar, onCalendar }: Props) {
  const request = useRef<AbortController>(undefined)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const endpoint = getViewerEndpoint()
  const clientId = import.meta.env.VITE_GITPULSE_VIEWER_CLIENT_ID

  useEffect(() => {
    const controller = new AbortController()
    request.current = controller
    queueMicrotask(async () => {
      if (controller.signal.aborted) return
      const callback = parseGitHubOAuthCallback(location.search)
      if (callback.type === 'none') return
      history.replaceState(history.state, '', removeGitHubOAuthCallbackParams(location.href))
      const verifier = consumeViewerAuthorization(
        callback.type === 'success' ? callback.state : undefined,
        endpoint,
      )
      if (!endpoint || callback.type !== 'success' || !verifier) {
        setMessage(
          'GitHub sign-in was cancelled or could not be verified. Your public view is still available.',
        )
        return
      }

      setLoading(true)
      try {
        const result = await exchangeViewerCalendar(
          endpoint,
          callback.code,
          verifier,
          controller.signal,
        )
        if (!controller.signal.aborted) onCalendar(result)
      } catch {
        if (!controller.signal.aborted)
          setMessage(
            'The signed-in calendar could not be loaded. Your public view is still available.',
          )
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    })
    const leave = () => {
      controller.abort()
      flushSync(() => {
        onCalendar(undefined)
        setLoading(false)
      })
    }
    window.addEventListener('pagehide', leave)
    return () => {
      controller.abort()
      window.removeEventListener('pagehide', leave)
    }
  }, [endpoint, onCalendar])

  useEffect(() => {
    if (!calendar) return
    const expire = () => {
      if (Date.now() < calendar.expiresAt) return
      onCalendar(undefined)
      setMessage('Your signed-in view expired. Sign in again to see your calendar.')
    }
    const timer = window.setTimeout(expire, Math.max(0, calendar.expiresAt - Date.now()))
    document.addEventListener('visibilitychange', expire)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', expire)
    }
  }, [calendar, onCalendar])

  function showPublic() {
    request.current?.abort()
    consumeViewerAuthorization()
    onCalendar(undefined)
    setLoading(false)
    setMessage('')
  }

  async function signIn() {
    if (!endpoint || !clientId) return
    showPublic()
    setLoading(true)
    try {
      location.assign(await beginViewerAuthorization(endpoint, clientId))
    } catch {
      setMessage('GitHub sign-in could not start. Your public view is still available.')
      setLoading(false)
    }
  }

  const visibleMessage = message || (loading ? 'Loading your GitHub calendar…' : '')
  return (
    <section className="studio-section" aria-labelledby="viewer-calendar-title">
      <div className="section-heading">
        <div>
          <h2 id="viewer-calendar-title">
            {calendar ? 'Signed in as @' + calendar.login : 'Your GitHub calendar'}
          </h2>
          <p>
            {calendar
              ? 'This view includes activity GitHub makes visible to your account.'
              : 'Sign in to play the calendar visible to your account.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {calendar || loading ? (
            <Button type="button" variant="outline" onClick={showPublic}>
              Show public view
            </Button>
          ) : null}
          {calendar || !loading ? (
            <Button type="button" disabled={!endpoint || !clientId} onClick={() => void signIn()}>
              {calendar ? 'Switch GitHub account' : 'Log in with GitHub'}
            </Button>
          ) : null}
        </div>
      </div>
      {visibleMessage ? <p role="status">{visibleMessage}</p> : null}
    </section>
  )
}
