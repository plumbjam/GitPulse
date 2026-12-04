import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { GitPulseContributionCalendar, GitPulseContributionDay } from '@/domain/gitpulse.types'
import { cn } from '@/lib-utils'
import { formatActivityCount } from './activityLabels'
import { moveTimelineFocus } from './timelineNavigation'

type ContributionSignalGridProps = {
  calendar?: GitPulseContributionCalendar
  activeDate?: string
  selectedDate?: string
  onSelectDate?: (date: string) => void
  viewerLogin?: string
}

const WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

export function ContributionSignalGrid({
  activeDate,
  calendar,
  selectedDate,
  onSelectDate,
  viewerLogin,
}: ContributionSignalGridProps) {
  const scroller = useRef<HTMLDivElement>(null)
  const [focusedDate, setFocusedDate] = useState<string>()
  const helpId = useId()
  const weekColumns = useMemo(() => buildContributionWeekColumns(calendar?.days ?? []), [calendar])
  const entryDate =
    [focusedDate, selectedDate].find((date) => calendar?.days.some((day) => day.date === date)) ??
    calendar?.days[0]?.date

  useEffect(() => {
    if (!activeDate) return
    const container = scroller.current
    const cell = container?.querySelector<HTMLElement>('[data-date="' + activeDate + '"]')
    if (!container || !cell || container.contains(document.activeElement)) return

    const containerRect = container.getBoundingClientRect()
    const cellRect = cell.getBoundingClientRect()
    if (cellRect.left >= containerRect.left && cellRect.right <= containerRect.right) return

    container.scrollTo({
      left:
        container.scrollLeft +
        cellRect.left -
        containerRect.left -
        (container.clientWidth - cellRect.width) / 2,
      behavior: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    })
  }, [activeDate])

  if (!calendar?.days.length) {
    return (
      <section className="studio-section">
        <h2>Contribution signal grid</h2>
        <p className="text-sm text-muted-foreground">
          No activity to play yet. Add a GitHub username or return to the demo.
        </p>
      </section>
    )
  }

  const activeDays = calendar.days.filter((day) => day.contributionCount > 0).length

  return (
    <section className="studio-section" aria-labelledby="contribution-grid-title">
      <div className="section-heading">
        <div>
          <h2 id="contribution-grid-title">Contribution signal grid</h2>
          <p>
            {viewerLogin
              ? `GitHub calendar visible to @${viewerLogin}.`
              : calendar.dataSource === 'demo'
                ? 'Demo activity from two fictional GitHub profiles.'
                : calendar.dataSource === 'approximate'
                  ? 'Estimated repository activity based on recent public repository push dates.'
                  : calendar.dataSource === 'mixed'
                    ? 'Combined GitHub calendar and estimated activity.'
                    : calendar.publicCalendar
                      ? 'GitHub contribution calendar. Counts can differ slightly from the GitHub profile.'
                      : 'GitHub contribution calendar.'}
          </p>
          {calendar.publicCalendar?.stale ? (
            <p role="status">
              Last verified{' '}
              <time dateTime={calendar.publicCalendar.observedAt}>
                {new Date(calendar.publicCalendar.observedAt).toLocaleString()}
              </time>
              . GitHub is temporarily unavailable.
            </p>
          ) : null}
        </div>
        <p className="section-stat">
          <strong>{formatActivityCount(calendar.totalContributions, calendar.dataSource)}</strong> ·{' '}
          <strong>{activeDays}</strong> active days
        </p>
      </div>

      <div
        ref={scroller}
        className="calendar-scroll"
        role="group"
        aria-label="Contribution days"
        aria-describedby={helpId}
        onKeyDown={(event) => moveTimelineFocus(event, 7)}
      >
        <div className="flex min-w-max items-start gap-2">
          <div className="grid grid-rows-7 gap-1 text-[10px] text-muted-foreground">
            {WEEKDAY_LABELS.map((label, index) => (
              <span
                key={index}
                className="flex h-3 items-center justify-center leading-none"
                aria-hidden
              >
                {label}
              </span>
            ))}
          </div>
          <div className="inline-flex gap-1">
            {weekColumns.map((week, index) => (
              <div key={index} className="grid grid-rows-7 gap-1">
                {week.map((day, row) => {
                  if (!day) return <span key={row} className="h-3 w-3" aria-hidden />
                  const className = getContributionCellClassName(
                    day.displayIntensity ?? day.intensity,
                    day.date === activeDate,
                    day.date === selectedDate,
                  )
                  const description = buildContributionTitle(day)
                  return onSelectDate ? (
                    <button
                      key={day.date}
                      type="button"
                      title={description}
                      aria-label={buildContributionSelectionLabel(day)}
                      aria-pressed={day.date === selectedDate}
                      tabIndex={day.date === entryDate ? 0 : -1}
                      data-date={day.date}
                      onFocus={() => setFocusedDate(day.date)}
                      onClick={() => onSelectDate(day.date)}
                      className={className}
                    />
                  ) : (
                    <span
                      key={day.date}
                      role="img"
                      title={description}
                      aria-label={description}
                      data-date={day.date}
                      className={className}
                    />
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="timeline-notes">
        <span>{formatDateRange(calendar.from, calendar.to)}</span>
        <span id={helpId}>Arrow keys to move · Enter to cue</span>
      </div>
    </section>
  )
}

function buildContributionWeekColumns(days: GitPulseContributionDay[]) {
  if (!days.length) {
    return []
  }

  const columns: Array<Array<GitPulseContributionDay | null>> = []
  let currentWeek: Array<GitPulseContributionDay | null> = new Array(7).fill(null)

  for (const day of days) {
    const weekDay = getUtcWeekDay(day.date)

    currentWeek[weekDay] = day

    if (weekDay === 6) {
      columns.push(currentWeek)
      currentWeek = new Array(7).fill(null)
    }
  }

  if (currentWeek.some((day) => day !== null)) {
    columns.push(currentWeek)
  }

  return columns
}

function buildContributionTitle(day: GitPulseContributionDay) {
  const breakdown = Object.entries(day.perIdentityCounts)
    .filter(([, count]) => count > 0)
    .map(([username, count]) => `${username}: ${count}`)
    .join('\n')

  return `${formatSingleDate(day.date)}\n${formatActivityCount(day.contributionCount, day.dataSource)}\n${
    breakdown || 'No activity recorded for this day'
  }`
}

function buildContributionSelectionLabel(day: GitPulseContributionDay) {
  return `Select contribution day ${formatSingleDate(day.date)}, ${formatActivityCount(day.contributionCount, day.dataSource)}`
}

function getContributionCellClassName(intensity: number, isActive = false, isSelected = false) {
  const classNameByIntensity = {
    0: 'border-cyan-400/10 bg-slate-950/80 shadow-[0_0_0_1px_rgba(15,23,42,0.4)]',
    1: 'border-cyan-300/30 bg-cyan-400/25 shadow-[0_0_8px_rgba(34,211,238,0.18)]',
    2: 'border-cyan-200/40 bg-cyan-300/45 shadow-[0_0_10px_rgba(103,232,249,0.2)]',
    3: 'border-violet-300/50 bg-violet-400/60 shadow-[0_0_12px_rgba(167,139,250,0.28)]',
    4: 'border-fuchsia-200/60 bg-fuchsia-400/80 shadow-[0_0_14px_rgba(232,121,249,0.35)]',
  } as const

  return cn(
    'h-3 w-3 appearance-none rounded-[3px] border p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200',
    classNameByIntensity[intensity as keyof typeof classNameByIntensity],
    'transition-[border-color,box-shadow,transform] duration-150',
    isSelected &&
      'border-emerald-200 ring-1 ring-emerald-300/80 ring-offset-1 ring-offset-slate-950',
    isActive &&
      'scale-125 border-cyan-100 shadow-[0_0_12px_rgba(34,211,238,0.75),0_0_24px_rgba(168,85,247,0.45)] motion-safe:animate-pulse',
  )
}

function formatDateRange(from: string, to: string) {
  return `${formatSingleDate(from)} - ${formatSingleDate(to)}`
}

function formatSingleDate(date: string) {
  return DATE_FORMATTER.format(new Date(`${date}T00:00:00.000Z`))
}

function getUtcWeekDay(date: string) {
  return new Date(`${date}T00:00:00.000Z`).getUTCDay()
}
