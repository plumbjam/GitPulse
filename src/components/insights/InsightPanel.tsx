import { useState } from 'react'
import type { GitPulseRepo } from '@/domain/gitpulse.types'
import { fetchGitHubLanguageDetails, MAX_LANGUAGE_REPOS } from '@/github/githubClient'
import { buildLanguageStats } from '@/github/githubMerge'
import { Button } from '@/components/ui/button'
import { hasEstimatedActivity } from '@/components/visualiser/activityLabels'
import { useGitPulseStore } from '@/store/useGitPulseStore'
import { Card } from '@/components/ui/card'

export function InsightPanel() {
  const mood = useGitPulseStore((state) => state.mood)
  const dataset = useGitPulseStore((state) => state.dataset)
  const isFetching = useGitPulseStore((state) => state.isFetching)
  const identityErrors = useGitPulseStore((state) => state.identityErrors)
  const failedIdentities = Object.keys(identityErrors).length
  const contributionCalendar = dataset.contributionCalendar
  const isEstimated = hasEstimatedActivity(contributionCalendar?.dataSource)
  const languageSampleKey = dataset.repos
    .slice(0, MAX_LANGUAGE_REPOS)
    .map((repo) => `${repo.id}:${repo.pushedAt}`)
    .join('|')
  const peakContributionDay = contributionCalendar
    ? contributionCalendar.days.reduce(
        (peakDay, day) =>
          !peakDay || day.contributionCount > peakDay.contributionCount ? day : peakDay,
        contributionCalendar.days[0],
      )
    : undefined
  const activeContributionDays =
    contributionCalendar?.days.filter((day) => day.contributionCount > 0).length ?? 0

  const insightRows = [
    { label: 'Mode', value: dataset.mode },
    { label: 'Profile mode', value: dataset.profileMode },
    {
      label: 'Identities merged',
      value: `${dataset.summary.successfulIdentities}/${dataset.summary.successfulIdentities + failedIdentities}`,
    },
    { label: 'Failed identities', value: failedIdentities.toString() },
    { label: 'Total repos', value: dataset.summary.totalRepos.toString() },
    { label: 'Active repos', value: dataset.summary.activeRepos.toString() },
    { label: 'Dormant repos', value: dataset.summary.dormantRepos.toString() },
    { label: 'Total stars', value: dataset.summary.totalStars.toString() },
    { label: 'Total forks', value: dataset.summary.totalForks.toString() },
    {
      label: 'Most recent push',
      value: dataset.summary.mostRecentPushAt
        ? formatDisplayDate(dataset.summary.mostRecentPushAt)
        : 'Awaiting data',
    },
    {
      label: isEstimated ? 'Total activity points' : 'Total contributions',
      value: contributionCalendar
        ? contributionCalendar.totalContributions.toString()
        : 'Awaiting grid',
    },
    {
      label: 'Contribution source',
      value: contributionCalendar ? contributionCalendar.dataSource : 'Awaiting grid',
    },
    {
      label: 'Audio source',
      value: contributionCalendar ? 'Contribution calendar' : 'Approximate activity fallback',
    },
    {
      label: 'Contribution range',
      value: contributionCalendar
        ? `${formatDisplayDate(contributionCalendar.from)} - ${formatDisplayDate(
            contributionCalendar.to,
          )}`
        : 'Awaiting grid',
    },
    {
      label: isEstimated ? 'Peak activity day' : 'Peak contribution day',
      value:
        peakContributionDay && peakContributionDay.contributionCount > 0
          ? `${formatDisplayDate(peakContributionDay.date)} (${peakContributionDay.contributionCount})`
          : 'Awaiting grid',
    },
    {
      label: 'Active days',
      value: contributionCalendar ? activeContributionDays.toString() : 'Awaiting grid',
    },
    { label: 'Activity score', value: dataset.summary.activityScore.toString() },
    { label: 'Audio loop', value: '16 bars' },
    { label: 'Mood', value: mood },
  ]

  return (
    <Card className="space-y-3 border-cyan-300/10 bg-slate-950/45">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-medium">GitPulse profile</h2>
        <p className="text-xs text-muted-foreground">
          {isFetching ? 'Fetching GitHub data...' : 'Dataset summary ready'}
        </p>
      </div>
      {dataset.mode === 'live' && dataset.summary.successfulIdentities > 0 ? (
        <p className="text-xs text-muted-foreground">
          Repository totals cover up to 100 recently pushed public repositories per account.
        </p>
      ) : null}
      <div className="grid grid-cols-1 gap-2 text-sm md:grid-cols-2">
        <RepositoryLanguages
          key={languageSampleKey}
          repos={dataset.repos}
          initialLanguages={dataset.summary.dominantLanguages}
          canLoadDetails={dataset.mode === 'live'}
        />
        {insightRows.map((row) => (
          <div key={row.label} className="rounded-md border border-white/10 p-3">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{row.label}</p>
            <p className="mt-2 break-words capitalize">{row.value}</p>
          </div>
        ))}
      </div>
    </Card>
  )
}

function RepositoryLanguages({
  repos,
  initialLanguages,
  canLoadDetails,
}: {
  repos: GitPulseRepo[]
  initialLanguages: string[]
  canLoadDetails: boolean
}) {
  const [report, setReport] = useState<Awaited<ReturnType<typeof fetchGitHubLanguageDetails>>>()
  const [isLoading, setIsLoading] = useState(false)
  const detailedCount = Object.keys(report?.languages ?? {}).length
  const languages = report
    ? buildLanguageStats(
        repos.map((repo) => ({ ...repo, languages: report.languages[repo.id] ?? repo.languages })),
      )
        .slice(0, 5)
        .map((stat) => stat.name)
    : initialLanguages
  const sampleSize = Math.min(repos.length, MAX_LANGUAGE_REPOS)

  async function loadDetails() {
    if (isLoading) return
    setIsLoading(true)
    try {
      const result = await fetchGitHubLanguageDetails(repos)
      setReport((previous) => ({
        languages: { ...previous?.languages, ...result.languages },
        errorMessage: result.errorMessage,
      }))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-2 rounded-md border border-white/10 p-3">
      <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Dominant languages</p>
      <p className="break-words">{languages.length ? languages.join(', ') : 'Awaiting data'}</p>
      {canLoadDetails && sampleSize > 0 ? (
        <>
          <p className="text-xs text-muted-foreground" role="status">
            {isLoading
              ? 'Loading language details…'
              : detailedCount > 0
                ? `GitHub supplied details for ${detailedCount} of ${sampleSize} recent repositories. Others use their listed primary language.`
                : `Based on listed primary languages. Load details for up to ${sampleSize} recent repositories.`}
          </p>
          {report?.errorMessage && !isLoading ? (
            <p className="text-xs text-amber-200" role="alert">
              {report.errorMessage}
            </p>
          ) : null}
          {detailedCount < sampleSize || report?.errorMessage ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={loadDetails}
              disabled={isLoading}
            >
              {report?.errorMessage ? 'Retry language details' : 'Load language details'}
            </Button>
          ) : null}
        </>
      ) : null}
    </div>
  )
}

function formatDisplayDate(isoDate: string) {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(isoDate))
}
