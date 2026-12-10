import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dateOffset } from '@/github/publicCalendarContract'
import { useGitPulseStore } from '@/store/useGitPulseStore'
import App from './App'

const initialState = useGitPulseStore.getInitialState()
const endpoint = 'https://calendar.example/api/public-calendar'
const upstream = vi.fn<typeof fetch>()

beforeEach(() => {
  useGitPulseStore.setState(initialState, true)
  vi.stubEnv('VITE_GITPULSE_PUBLIC_CALENDAR_URL', endpoint)
  upstream.mockReset()
  vi.stubGlobal('fetch', upstream)
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

function addAccount() {
  fireEvent.change(screen.getByRole('textbox', { name: 'GitHub username' }), {
    target: { value: 'alice' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Add account' }))
}

describe('configured public calendars', () => {
  it(
    'uses the verified daily counts when repository details are unavailable',
    { timeout: 12_000 },
    async () => {
      const from = '2025-12-04'
      upstream.mockImplementation(async (input) => {
        if (String(input).startsWith(endpoint))
          return Response.json({
            login: 'alice',
            from,
            to: '2026-12-03',
            observedAt: '2026-12-03T10:00:00Z',
            stale: true,
            days: Array.from({ length: 365 }, (_, index) => ({
              date: dateOffset(from, index),
              count: index === 1 ? 3 : 0,
              level: index === 1 ? 'FOURTH_QUARTILE' : 'NONE',
            })),
          })
        return Response.json({}, { status: 429 })
      })
      render(<App />)
      addAccount()
      expect(await screen.findByText(/Counts can differ slightly/)).toBeInTheDocument()
      expect(screen.getByText(/Last verified/)).toBeInTheDocument()
      const tile = screen.getByRole('button', {
        name: /Select contribution day 05 Dec 2025, 3 contributions/i,
      })
      fireEvent.click(tile)
      expect(useGitPulseStore.getState().currentPlayheadDate).toBe('2025-12-05')
      expect(useGitPulseStore.getState().dataset.contributionCalendar?.days[1]).toMatchObject({
        displayIntensity: 4,
        intensity: 2,
      })
    },
  )

  it('preserves the demo and skips REST estimates if no public calendar is available', async () => {
    upstream.mockResolvedValue(Response.json({}, { status: 503 }))
    render(<App />)
    addAccount()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The public GitHub calendar is unavailable',
    )
    expect(screen.getByRole('button', { name: 'Play demo' })).toBeEnabled()
    expect(screen.queryByText(/Estimated repository activity/)).not.toBeInTheDocument()
    await waitFor(() => expect(upstream).toHaveBeenCalledTimes(1))
  })
})
