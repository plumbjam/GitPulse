import { StrictMode, useState } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ViewerCalendar } from '@/github/publicCalendarContract'
import { ViewerCalendarPanel } from './ViewerCalendarPanel'
import { consumeViewerAuthorization, exchangeViewerCalendar } from '@/auth/viewerOAuth'

vi.mock('@/auth/viewerOAuth', () => ({
  beginViewerAuthorization: vi.fn(),
  consumeViewerAuthorization: vi.fn(),
  exchangeViewerCalendar: vi.fn(),
  getViewerEndpoint: () => 'https://broker.example/oauth/github/calendar',
}))

const calendar = { login: 'sports-test', expiresAt: Date.now() + 30_000 } as ViewerCalendar

function Example() {
  const [viewer, setViewer] = useState<ViewerCalendar>()
  return (
    <>
      <ViewerCalendarPanel calendar={viewer} onCalendar={setViewer} />
      <output>{viewer?.login ?? 'Public demo'}</output>
    </>
  )
}

beforeEach(() => {
  history.replaceState(null, '', '/?code=synthetic&state=expected')
  vi.mocked(consumeViewerAuthorization).mockReset().mockReturnValue('synthetic-verifier')
  vi.mocked(exchangeViewerCalendar).mockReset()
})

afterEach(() => history.replaceState(null, '', '/'))

describe('signed-in view', () => {
  it('uses the verified callback once and removes the viewer calendar when returning to public', async () => {
    vi.mocked(exchangeViewerCalendar).mockResolvedValue(calendar)
    render(
      <StrictMode>
        <Example />
      </StrictMode>,
    )
    expect(
      await screen.findByRole('heading', { name: 'Signed in as @sports-test' }),
    ).toBeInTheDocument()
    expect(location.search).toBe('')
    expect(exchangeViewerCalendar).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'Show public view' }))
    expect(screen.getByText('Public demo')).toBeInTheDocument()
    expect(screen.queryByText(/Signed in as/)).not.toBeInTheDocument()
  })

  it('keeps the demo when consent is denied', async () => {
    history.replaceState(null, '', '/?error=access_denied')
    render(<Example />)
    expect(await screen.findByText(/sign-in was cancelled/)).toBeInTheDocument()
    expect(screen.getByText('Public demo')).toBeInTheDocument()
    expect(exchangeViewerCalendar).not.toHaveBeenCalled()
  })

  it('discards an old callback result after returning to public during a lookup', async () => {
    let finish!: (calendar: ViewerCalendar) => void
    vi.mocked(exchangeViewerCalendar).mockReturnValue(
      new Promise((resolve) => {
        finish = resolve
      }),
    )
    render(<Example />)
    fireEvent.click(await screen.findByRole('button', { name: 'Show public view' }))
    await act(async () => finish(calendar))
    expect(screen.getByText('Public demo')).toBeInTheDocument()
    expect(screen.queryByText(/Signed in as/)).not.toBeInTheDocument()
  })

  it('clears an expired signed-in view', async () => {
    vi.mocked(exchangeViewerCalendar).mockResolvedValue({ ...calendar, expiresAt: Date.now() + 40 })
    render(<Example />)
    await waitFor(() => expect(screen.getByText(/signed-in view expired/)).toBeInTheDocument())
    expect(screen.getByText('Public demo')).toBeInTheDocument()
  })
})
