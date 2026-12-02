import type { GitPulseContributionDay } from '@/domain/gitpulse.types'
import type { AudioPatternEvent } from './audio.types'
import { AUDIO_STEPS_PER_BAR } from './moods'

// One harmonic cycle. The calendar determines when each part enters and how hard it hits.
const PROGRESSION = [
  {
    root: 'A2',
    fifth: 'E3',
    chord: ['A3', 'C4', 'E4', 'G4'],
    motif: ['E5', 'C5', 'A4', 'E5'],
    answer: ['A4', 'G4', 'C5', 'G5'],
  },
  {
    root: 'F2',
    fifth: 'C3',
    chord: ['F3', 'A3', 'C4', 'E4'],
    motif: ['E5', 'C5', 'A4', 'C5'],
    answer: ['A4', 'E4', 'C5', 'E5'],
  },
  {
    root: 'C2',
    fifth: 'G2',
    chord: ['C4', 'E4', 'G4', 'B4'],
    motif: ['G5', 'E5', 'B4', 'E5'],
    answer: ['B4', 'G4', 'E5', 'G5'],
  },
  {
    root: 'G2',
    fifth: 'D3',
    chord: ['G3', 'C4', 'D4', 'A4'],
    motif: ['D5', 'A4', 'G4', 'D5'],
    answer: ['A4', 'C5', 'D5', 'G5'],
  },
]

export function arrangeFuturisticDay(
  days: GitPulseContributionDay[],
  index: number,
  firstActiveIndex: number,
  velocity: number,
): AudioPatternEvent[] {
  const { intensity, contributionCount } = days[index]
  if (!intensity) return []

  const position = index - firstActiveIndex
  const beat = position % AUDIO_STEPS_PER_BAR
  const bar = Math.floor(position / AUDIO_STEPS_PER_BAR)
  const harmony = PROGRESSION[bar % PROGRESSION.length]
  const restBefore = !days[index - 1]?.intensity
  const nextIsActive = Boolean(days[index + 1]?.intensity)
  const earlierInBar = days.slice(index - beat, index)
  const backbeat = beat === 1 || beat === 3
  const downbeat = beat === 0 || restBefore
  const kick = intensity >= 2 && (downbeat || !backbeat || intensity === 4)
  const full = intensity === 4
  const events: AudioPatternEvent[] = [
    {
      voice: 'lead',
      notes: harmony.motif[beat],
      offset: 0,
      duration: 0.35,
      velocity: velocity * 0.83,
    },
  ]

  if (kick) {
    events.push({
      voice: 'kick',
      notes: 'G1',
      offset: 0,
      duration: 0.32,
      velocity: velocity * 0.92,
    })
  }
  if (intensity >= 2 || downbeat) {
    events.push({
      voice: 'bass',
      notes: beat === 3 && !downbeat ? harmony.fifth : harmony.root,
      offset: kick ? 0.055 : 0,
      duration: full ? 0.43 : 0.65,
      velocity: velocity * (intensity === 1 ? 0.64 : 0.9),
    })
  }
  if (intensity >= 3 && (backbeat || (full && downbeat))) {
    events.push({
      voice: 'snare',
      offset: backbeat ? 0 : 0.27,
      duration: 0.2,
      velocity: velocity * 0.7,
    })
  }
  if (intensity >= 2) {
    events.push({ voice: 'hats', offset: 0.55, duration: 0.14, velocity: velocity * 0.58 })
  }
  if (intensity >= 2 && !earlierInBar.some((day) => day.intensity >= 2)) {
    events.push({
      voice: 'pad',
      notes: harmony.chord,
      offset: 0,
      duration: nextIsActive ? 1.25 : 0.61,
      velocity: velocity * 0.67,
    })
  }
  if (full) {
    events.push({
      voice: 'bass',
      notes: beat % 2 === 0 ? harmony.fifth : harmony.root,
      offset: 0.55,
      duration: 0.29,
      velocity: velocity * 0.73,
    })
    events.push({
      voice: 'lead',
      notes: harmony.answer[(beat + (contributionCount % 2)) % harmony.answer.length],
      offset: 0.75,
      duration: 0.22,
      velocity: velocity * 0.62,
    })
    if (beat === 3) {
      events.push({ voice: 'hats', offset: 0.82, duration: 0.095, velocity: velocity * 0.38 })
    }
  }

  return events
}
