import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { gitPulseAudioEngine } from '@/audio/audioEngine'
import {
  exchangeGitHubOAuthCode,
  getGitHubOAuthRuntimeConfig,
  hasGitHubOAuthConfig,
  parseGitHubOAuthCallback,
  removeGitHubOAuthCallbackParams,
} from '@/auth/githubOAuth'
import { clearOAuthState, validateOAuthState } from '@/auth/oauthState'
import { useAudioPattern } from '@/audio/useAudioPattern'
import { AccountInputPanel } from '@/components/controls/AccountInputPanel'
import { MoodSelector } from '@/components/controls/MoodSelector'
import { InsightPanel } from '@/components/insights/InsightPanel'
import { Header } from '@/components/layout/Header'
import { HeroPanel } from '@/components/layout/HeroPanel'
import { ContributionMediaBar } from '@/components/visualiser/ContributionMediaBar'
import { ContributionSignalGrid } from '@/components/visualiser/ContributionSignalGrid'
import { VisualiserStage } from '@/components/visualiser/VisualiserStage'
import { createEmptyGitPulseDataset } from '@/github/githubMerge'
import { toContributionCalendar } from '@/github/publicCalendarClient'
import type { ViewerCalendar } from '@/github/publicCalendarContract'
import { useGitPulseStore } from '@/store/useGitPulseStore'

const GitHubConnectionPanel =
  import.meta.env.MODE === 'pages'
    ? null
    : lazy(async () => ({
        default: (await import('@/components/controls/GitHubConnectionPanel'))
          .GitHubConnectionPanel,
      }))

const ViewerCalendarPanel = import.meta.env.VITE_GITPULSE_VIEWER_CALENDAR_URL
  ? lazy(async () => ({
      default: (await import('@/components/controls/ViewerCalendarPanel')).ViewerCalendarPanel,
    }))
  : null

export function AppShell() {
  const previewMode = useGitPulseStore((state) => state.previewMode)
  const publicDataset = useGitPulseStore((state) => state.dataset)
  const [viewerCalendar, setViewerCalendar] = useState<ViewerCalendar>()
  const viewerDataset = useMemo(
    () =>
      viewerCalendar && {
        ...createEmptyGitPulseDataset('live'),
        contributionCalendar: toContributionCalendar(viewerCalendar),
      },
    [viewerCalendar],
  )
  const dataset = viewerDataset ?? publicDataset
  const mood = useGitPulseStore((state) => state.mood)
  const tempo = useGitPulseStore((state) => state.tempo)
  const soundMapping = useGitPulseStore((state) => state.soundMappings[state.mood])
  const isAudioPlaying = useGitPulseStore((state) => state.isAudioPlaying)
  const activeAudioDate = useGitPulseStore((state) => state.activeAudioDate)
  const currentPlayheadDate = useGitPulseStore((state) => state.currentPlayheadDate)
  const loadOAuthSessionFromStorage = useGitPulseStore((state) => state.loadOAuthSessionFromStorage)
  const refreshContributionCalendars = useGitPulseStore(
    (state) => state.refreshContributionCalendars,
  )
  const setOAuthError = useGitPulseStore((state) => state.setOAuthError)
  const setOAuthStatus = useGitPulseStore((state) => state.setOAuthStatus)
  const setOAuthToken = useGitPulseStore((state) => state.setOAuthToken)
  const cuePlayheadStep = useGitPulseStore((state) => state.cuePlayheadStep)
  const resetViewerPlayhead = useGitPulseStore((state) => state.setSelectedStartAndPlayhead)
  const contributionCalendar = dataset.contributionCalendar
  const audioPattern = useAudioPattern(dataset, mood, tempo, soundMapping)
  const hasProcessedOAuthCallback = useRef(false)
  const handleViewerCalendar = useCallback(
    (calendar?: ViewerCalendar) => {
      gitPulseAudioEngine.stop()
      resetViewerPlayhead(0)
      setViewerCalendar(calendar)
    },
    [resetViewerPlayhead],
  )

  const handleSelectContributionDate = useCallback(
    (date: string) => {
      const stepIndex = audioPattern?.steps.findIndex((step) => step.date === date) ?? -1

      if (stepIndex < 0) {
        return
      }

      gitPulseAudioEngine.stop()
      cuePlayheadStep(stepIndex, date)
    },
    [audioPattern, cuePlayheadStep],
  )

  useEffect(() => {
    if (!previewMode) loadOAuthSessionFromStorage()
  }, [loadOAuthSessionFromStorage, previewMode])

  useEffect(() => {
    if (previewMode || hasProcessedOAuthCallback.current) {
      return
    }

    const callback = parseGitHubOAuthCallback(globalThis.location.search)

    if (callback.type === 'none') {
      return
    }

    hasProcessedOAuthCallback.current = true

    if (callback.type === 'error') {
      clearOAuthState()
      setOAuthError(
        callback.errorDescription || 'GitHub login was cancelled or could not be completed.',
      )
      const nextPath = removeGitHubOAuthCallbackParams(globalThis.location.href)
      globalThis.history.replaceState({}, document.title, nextPath)
      return
    }

    const successCallback = callback

    async function completeOAuthCallback() {
      try {
        setOAuthStatus('exchanging')

        if (!validateOAuthState(successCallback.state)) {
          setOAuthError('GitHub login could not be verified. Please try again.')
          return
        }

        const oauthConfig = getGitHubOAuthRuntimeConfig()

        if (!hasGitHubOAuthConfig(oauthConfig)) {
          setOAuthError('GitHub OAuth is not configured for this deployment.')
          return
        }

        const session = await exchangeGitHubOAuthCode({
          brokerUrl: oauthConfig.brokerUrl,
          code: successCallback.code,
          redirectUri: oauthConfig.redirectUri,
        })

        setOAuthToken(session.accessToken, {
          scope: session.scope,
          tokenType: session.tokenType,
        })
        await refreshContributionCalendars()
      } catch {
        setOAuthError('GitHub login could not be completed. Please try again.')
      } finally {
        const nextPath = removeGitHubOAuthCallbackParams(globalThis.location.href)
        globalThis.history.replaceState({}, document.title, nextPath)
      }
    }

    void completeOAuthCallback()
  }, [previewMode, refreshContributionCalendars, setOAuthError, setOAuthStatus, setOAuthToken])

  return (
    <main className="studio-shell">
      <Header />
      <ContributionMediaBar
        pattern={audioPattern}
        sourceMode={dataset.mode === 'demo' ? 'demo' : contributionCalendar?.dataSource}
        datasetKey={
          (viewerCalendar ? 'viewer:' + viewerCalendar.login : dataset.mode) +
          dataset.identities
            .filter(({ status }) => status === 'success')
            .map(({ id }) => id)
            .join(',')
        }
        intro={<HeroPanel />}
        visualiser={<VisualiserStage />}
      >
        {viewerCalendar ? null : <AccountInputPanel />}
        {previewMode && ViewerCalendarPanel ? (
          <Suspense fallback={null}>
            <ViewerCalendarPanel calendar={viewerCalendar} onCalendar={handleViewerCalendar} />
          </Suspense>
        ) : null}
        {!previewMode && GitHubConnectionPanel ? (
          <Suspense fallback={null}>
            <GitHubConnectionPanel />
            <MoodSelector />
          </Suspense>
        ) : null}
        <ContributionSignalGrid
          activeDate={isAudioPlaying ? activeAudioDate : undefined}
          calendar={contributionCalendar}
          onSelectDate={handleSelectContributionDate}
          selectedDate={currentPlayheadDate}
          viewerLogin={viewerCalendar?.login}
        />
      </ContributionMediaBar>
      {viewerCalendar ? null : <InsightPanel />}
    </main>
  )
}
