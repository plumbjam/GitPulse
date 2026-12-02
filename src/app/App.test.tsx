import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useGitPulseStore } from '@/store/useGitPulseStore'
import App from './App'

const initialStoreState = useGitPulseStore.getInitialState()

describe('App', () => {
  beforeEach(() => {
    sessionStorage.clear()
    useGitPulseStore.setState(initialStoreState, true)
  })

  it('starts with a playable labelled demo and keeps sound off until Play', () => {
    render(<App />)
    expect(screen.getByRole('link', { name: 'GitPulse home' })).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Your GitHub activity has a sound.' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Play demo' })).toBeEnabled()
    expect(screen.getByText('Preview trace')).toBeInTheDocument()
    expect(screen.getByText('Demo data')).toBeInTheDocument()
    expect(screen.queryByText('Log in with GitHub')).not.toBeInTheDocument()
    expect(screen.queryByText(/personal access token/i)).not.toBeInTheDocument()
    expect(useGitPulseStore.getState().isAudioPlaying).toBe(false)
  })

  it('puts the playback and lookup before the contribution controls', () => {
    render(<App />)
    const play = screen.getByRole('button', { name: 'Play demo' })
    const lookup = screen.getByRole('textbox', { name: 'GitHub username' })
    const calendar = screen.getByRole('group', { name: 'Contribution days' })
    expect(play.compareDocumentPosition(lookup) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(lookup.compareDocumentPosition(calendar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(
      within(calendar)
        .getAllByRole('button')
        .filter((day) => day.tabIndex === 0),
    ).toHaveLength(1)
  })

  it('maps a clicked contribution grid date to the shared audio playhead', async () => {
    render(<App />)

    await waitFor(() => expect(useGitPulseStore.getState().selectedStartDate).toBeTruthy())
    const loopStartDate = useGitPulseStore.getState().selectedStartDate
    const contributionTiles = screen.getAllByRole('button', { name: /Select contribution day/i })
    const targetTile = contributionTiles.find(
      (tile) => tile.getAttribute('data-date') !== loopStartDate,
    )!
    fireEvent.click(targetTile)
    expect(useGitPulseStore.getState().currentPlayheadDate).toBe(
      targetTile.getAttribute('data-date'),
    )
    expect(useGitPulseStore.getState().selectedStartDate).toBe(loopStartDate)
  }, 10_000)
})
