import type { Sequence } from 'tone'
import type {
  AudioPatternStep,
  GitPulseAudioMood,
  GitPulseAudioPattern,
  SoundRole,
} from './audio.types'
import { gitPulseAudioAnalyser } from './audioAnalyser'
import { AudioVisualTimeline } from './audioVisualTimeline'
import { DEFAULT_AUDIO_VOLUME, FUTURISTIC_DEFAULT_BPM } from './moods'
import { createInstrumentRack, disposeInstrumentRack, setMasterVolume } from './instruments'
import type { GitPulseInstrumentRack } from './instruments'
import { mapVolumePercentToDecibels } from './musicMapping'

type NoteDuration = number | '32n' | '16n' | '8n' | '4n' | '2n'

type ToneModule = typeof import('tone')
type ToneDrawScheduler = {
  schedule?: (callback: () => void, time: number) => void
}
type ToneModuleWithDraw = ToneModule & {
  Draw?: ToneDrawScheduler
}

type PlayOptions = {
  volume: number
  startStepIndex?: number
  loopStartStepIndex?: number
  onStep?: (stepIndex: number, step: AudioPatternStep) => void
}

export class GitPulseAudioEngine {
  private tone?: ToneModule
  private tonePromise?: Promise<ToneModule>
  private instrumentRack?: GitPulseInstrumentRack
  private sequence?: Sequence<AudioPatternStep>
  private currentBpm = FUTURISTIC_DEFAULT_BPM
  private currentVolume = DEFAULT_AUDIO_VOLUME
  private playbackToken = 0
  private readonly visualTimeline = new AudioVisualTimeline(
    () => this.tone?.immediate() ?? performance.now() / 1000,
  )

  getVisualFrame() {
    return this.visualTimeline.getFrame()
  }
  isPaused() {
    return this.visualTimeline.isPaused()
  }
  stopIfPlaying() {
    if (this.visualTimeline.isPlaying()) this.stop()
  }

  async play(pattern: GitPulseAudioPattern, options: PlayOptions) {
    this.pause()
    const playbackToken = this.playbackToken
    this.currentBpm = pattern.bpm
    this.currentVolume = options.volume

    const Tone = await this.loadTone()
    this.assertCurrentPlayback(playbackToken)
    await Tone.start()
    await this.ensureInstrumentRack(pattern.mood, playbackToken)
    this.assertCurrentPlayback(playbackToken)

    this.applyBpm(true)
    this.visualTimeline.start()
    this.applyVolume()
    const offset = this.schedulePattern(
      pattern,
      {
        startStepIndex: options.startStepIndex ?? 0,
        loopStartStepIndex: options.loopStartStepIndex ?? options.startStepIndex ?? 0,
      },
      options.onStep,
      playbackToken,
    )

    Tone.Transport.start(undefined, offset)
  }

  async previewSoundRole(
    soundRole: SoundRole,
    mood: GitPulseAudioMood,
    options?: {
      volume?: number
    },
  ) {
    if (this.isPaused()) throw new Error('Resume playback or press Stop before previewing sounds.')
    const playbackToken = this.playbackToken
    const Tone = await this.loadTone()
    this.assertCurrentPlayback(playbackToken)

    if (options?.volume !== undefined) {
      this.currentVolume = options.volume
    }

    await Tone.start()
    await this.ensureInstrumentRack(mood, playbackToken)
    this.assertCurrentPlayback(playbackToken)
    this.applyVolume()

    this.triggerSoundRole(soundRole, Tone.now(), {
      velocity: 0.62,
      accent: true,
      bassNote: 'A2',
      leadNote: 'E5',
    })
  }

  stop() {
    this.visualTimeline.stop()
    this.haltAudio()
  }

  pause() {
    this.visualTimeline.pause()
    this.haltAudio()
  }

  private haltAudio() {
    this.playbackToken += 1

    if (!this.tone) {
      return
    }

    this.sequence?.stop()
    this.sequence?.dispose()
    this.sequence = undefined

    // Silence scheduled look-ahead notes and effect tails immediately on pause/stop.
    if (this.instrumentRack) this.instrumentRack.master.mute = true

    if (this.instrumentRack) {
      // Disposing cancels instrument-level scheduling too, including delayed PolySynth attacks.
      // Recreate on Play so a quick resume cannot reveal notes from the previous session.
      gitPulseAudioAnalyser.dispose()
      disposeInstrumentRack(this.instrumentRack)
      this.instrumentRack = undefined
    }

    this.tone.Transport.stop()
    this.tone.Transport.cancel(0)
    this.tone.Transport.seconds = 0
  }

  dispose() {
    this.stop()

    if (this.instrumentRack) {
      disposeInstrumentRack(this.instrumentRack)
      this.instrumentRack = undefined
    }

    gitPulseAudioAnalyser.dispose()
  }

  setBpm(bpm: number) {
    this.currentBpm = bpm
    this.applyBpm()
  }

  setVolume(volume: number) {
    this.currentVolume = volume
    this.applyVolume()
  }

  private async loadTone() {
    if (this.tone) {
      return this.tone
    }

    if (!this.tonePromise) {
      this.tonePromise = import('tone').then((tone) => {
        this.tone = tone
        return tone
      })
    }

    return this.tonePromise
  }

  private async ensureInstrumentRack(mood: GitPulseAudioMood, playbackToken: number) {
    const Tone = await this.loadTone()
    this.assertCurrentPlayback(playbackToken)
    if (this.instrumentRack) return

    const rack = await createInstrumentRack(Tone, {
      mood,
      volumeDb: mapVolumePercentToDecibels(this.currentVolume),
    })
    if (playbackToken !== this.playbackToken || this.instrumentRack) {
      disposeInstrumentRack(rack)
      this.assertCurrentPlayback(playbackToken)
      return
    }

    this.instrumentRack = rack
    gitPulseAudioAnalyser.attach(Tone, rack.limiter)
  }

  private assertCurrentPlayback(playbackToken: number) {
    if (playbackToken !== this.playbackToken) throw new Error('Playback was cancelled')
  }

  private schedulePattern(
    pattern: GitPulseAudioPattern,
    position: {
      startStepIndex: number
      loopStartStepIndex: number
    },
    onStep: PlayOptions['onStep'],
    playbackToken: number,
  ) {
    if (!this.tone || !this.instrumentRack) {
      return
    }

    const Tone = this.tone
    const finalStepIndex = Math.max(0, pattern.steps.length - 1)
    const startStepIndex = clampStepIndex(position.startStepIndex, finalStepIndex)
    const loopStartStepIndex = clampStepIndex(position.loopStartStepIndex, finalStepIndex)
    // Calendar positions are quarter-note ticks. They stay on the same day when BPM changes.
    const atDay = (index: number) => `${index * Tone.Transport.PPQ}i`
    Tone.Transport.loop = true
    Tone.Transport.loopStart = atDay(loopStartStepIndex)
    Tone.Transport.loopEnd = atDay(pattern.steps.length)

    this.sequence = new Tone.Sequence(
      (time, step) => {
        if (playbackToken !== this.playbackToken) return
        this.triggerStep(time, step)
        this.scheduleStepCallback(time, step, onStep, playbackToken)
      },
      pattern.steps,
      '4n',
    )
    this.sequence.start(0)
    return atDay(startStepIndex)
  }

  private scheduleStepCallback(
    time: number,
    step: AudioPatternStep,
    onStep: PlayOptions['onStep'],
    playbackToken: number,
  ) {
    if (!this.tone || !onStep) {
      return
    }

    const notify = () => {
      if (playbackToken === this.playbackToken) {
        onStep(step.index, step)
      }
    }

    const draw = (this.tone as ToneModuleWithDraw).Draw

    if (draw?.schedule) {
      draw.schedule(notify, time)
      return
    }

    // Tone.Draw is the intended UI-safe scheduler. The timeout fallback keeps
    // the callback aligned if a Tone build does not expose Draw.
    globalThis.setTimeout(notify, Math.max(0, (time - this.tone.now()) * 1000))
  }

  private triggerStep(time: number, step: AudioPatternStep) {
    if (!this.tone || !this.instrumentRack) {
      return
    }

    if (step.arrangement) {
      const beatDuration = this.tone.Time('4n').toSeconds()
      for (const event of step.arrangement) {
        const attackTime = time + event.offset * beatDuration
        const duration = event.duration * beatDuration
        if ('notes' in event) {
          this.triggerPitched(event.voice, event.notes, duration, attackTime, event.velocity)
        } else {
          this.triggerNoise(event.voice, duration, attackTime, event.velocity)
        }
      }
      return
    }
    if (step.soundRole) {
      this.triggerSoundRole(step.soundRole, time, step)
      return
    }

    this.triggerLegacyStep(time, step)
  }

  private triggerLegacyStep(time: number, step: AudioPatternStep) {
    if (!this.tone || !this.instrumentRack) {
      return
    }

    const eighthNote = this.tone.Time('8n').toSeconds()
    const sixteenthNote = this.tone.Time('16n').toSeconds()
    const leadVelocity = Math.max(0.22, step.velocity * 0.55)
    const hatVelocity = Math.max(0.15, step.velocity * 0.45)
    const accentVelocity = Math.max(0.18, step.velocity * 0.32)

    if (step.kick) {
      this.triggerPitched('kick', 'C1', step.accent ? '8n' : '16n', time, step.velocity)
    }

    if (step.snare) {
      this.triggerNoise(
        'snare',
        step.accent ? '8n' : '16n',
        time + sixteenthNote,
        Math.max(0.2, step.velocity * 0.6),
      )
    }

    if (step.hat) {
      this.triggerNoise('hats', '32n', time + eighthNote, hatVelocity)
    }

    if (step.accent) {
      this.triggerNoise('hats', '32n', time + sixteenthNote, accentVelocity)
      this.triggerNoise('hats', '32n', time + eighthNote + sixteenthNote, accentVelocity)
    }

    if (step.bassNote) {
      this.triggerPitched(
        'bass',
        step.bassNote,
        step.accent ? '8n' : '16n',
        time,
        Math.max(0.22, step.velocity * 0.82),
      )
    }

    if (step.leadNote) {
      this.triggerPitched(
        'lead',
        step.leadNote,
        step.accent ? '2n' : '4n',
        time + sixteenthNote,
        leadVelocity,
      )
    }
  }

  private triggerSoundRole(
    soundRole: SoundRole,
    time: number,
    step: Pick<AudioPatternStep, 'velocity' | 'accent' | 'bassNote' | 'leadNote'>,
  ) {
    if (!this.tone || !this.instrumentRack) {
      return
    }

    const sixteenthNote = this.tone.Time('16n').toSeconds()
    const eighthNote = this.tone.Time('8n').toSeconds()
    const velocity = Math.max(0.18, step.velocity)
    const bassNote = step.bassNote ?? 'A2'
    const leadNote = step.leadNote ?? 'E5'

    switch (soundRole) {
      case 'soft-kick':
        this.triggerPitched('kick', 'C1', '16n', time, velocity * 0.72)
        return
      case 'pulse-blip':
        this.triggerPitched('lead', leadNote, '16n', time, velocity * 0.62)
        return
      case 'muted-pluck':
        this.triggerPitched('lead', 'C5', '16n', time, velocity * 0.5)
        return
      case 'sub-tick':
        this.triggerPitched('bass', 'A1', '16n', time, velocity * 0.52)
        return
      case 'kick-hat':
        this.triggerPitched('kick', 'C1', '16n', time, velocity)
        this.triggerNoise('hats', '32n', time + eighthNote, velocity * 0.44)
        return
      case 'pulse-hat':
        this.triggerPitched('lead', leadNote, '16n', time, velocity * 0.56)
        this.triggerNoise('hats', '32n', time + eighthNote, velocity * 0.46)
        return
      case 'bass-note':
        this.triggerPitched('bass', bassNote, '8n', time, velocity * 0.82)
        return
      case 'pluck-pair':
        this.triggerPitched('lead', 'A4', '16n', time, velocity * 0.52)
        this.triggerPitched('lead', 'E5', '16n', time + sixteenthNote, velocity * 0.48)
        return
      case 'kick-snare-hat':
        this.triggerPitched('kick', 'C1', '16n', time, velocity)
        this.triggerNoise('snare', '16n', time + sixteenthNote, velocity * 0.58)
        this.triggerNoise('hats', '32n', time + eighthNote, velocity * 0.42)
        return
      case 'bass-clap':
        this.triggerPitched('bass', bassNote, '8n', time, velocity * 0.76)
        this.triggerNoise('snare', '16n', time + sixteenthNote, velocity * 0.64)
        return
      case 'lead-accent':
        this.triggerPitched('lead', leadNote, '8n', time, velocity * 0.74)
        this.triggerNoise('hats', '32n', time + eighthNote, velocity * 0.36)
        return
      case 'chord-stab':
        this.triggerPitched('lead', ['A4', 'C5', 'E5'], '8n', time, velocity * 0.56)
        return
      case 'accent-crash':
        this.triggerNoise('snare', '8n', time, velocity * 0.78)
        this.triggerNoise('hats', '16n', time + sixteenthNote, velocity * 0.72)
        this.triggerNoise('hats', '16n', time + eighthNote, velocity * 0.58)
        return
      case 'tom-fill':
        this.triggerPitched('kick', 'C2', '16n', time, velocity * 0.88)
        this.triggerPitched('kick', 'G1', '16n', time + sixteenthNote, velocity * 0.7)
        return
      case 'bright-lead-hit':
        this.triggerPitched('lead', leadNote, '4n', time, velocity * 0.84)
        this.triggerPitched('kick', 'C1', '16n', time, velocity * 0.78)
        return
      case 'glitch-burst':
        this.triggerNoise('hats', '32n', time, velocity * 0.58)
        this.triggerNoise('hats', '32n', time + sixteenthNote / 2, velocity * 0.52)
        this.triggerPitched('lead', 'D5', '16n', time + sixteenthNote, velocity * 0.48)
        return
    }
  }

  private triggerPitched(
    instrument: 'kick' | 'bass' | 'lead' | 'pad',
    notes: string | string[],
    duration: NoteDuration,
    time: number,
    velocity: number,
  ) {
    if (!this.instrumentRack) return
    if (instrument === 'lead' || instrument === 'pad')
      this.instrumentRack[instrument].triggerAttackRelease(notes, duration, time, velocity)
    else
      this.instrumentRack[instrument].triggerAttackRelease(
        Array.isArray(notes) ? notes[0] : notes,
        duration,
        time,
        velocity,
      )
    this.visualTimeline.schedule(time, velocity)
  }

  private triggerNoise(
    instrument: 'snare' | 'hats',
    duration: NoteDuration,
    time: number,
    velocity: number,
  ) {
    if (!this.instrumentRack) return
    this.instrumentRack[instrument].triggerAttackRelease(duration, time, velocity)
    this.visualTimeline.schedule(time, velocity)
  }

  private applyBpm(immediate = false) {
    if (!this.tone) return
    const bpm = this.tone.Transport.bpm
    if (immediate) bpm.value = this.currentBpm
    else bpm.rampTo(this.currentBpm, 0.05)

    const echo = this.instrumentRack?.delay.delayTime
    const dottedEighthSeconds = (60 / this.currentBpm) * 0.75
    if (echo && immediate) echo.value = dottedEighthSeconds
    else echo?.rampTo(dottedEighthSeconds, 0.05)
  }

  private applyVolume() {
    this.visualTimeline.setMuted(this.currentVolume <= 0)
    if (!this.instrumentRack) {
      return
    }

    this.instrumentRack.master.mute = this.currentVolume <= 0 || this.isPaused()
    setMasterVolume(this.instrumentRack, mapVolumePercentToDecibels(this.currentVolume))
  }
}

function clampStepIndex(index: number, maxIndex: number) {
  return Math.min(Math.max(0, maxIndex), Math.max(0, Math.round(index)))
}

export const gitPulseAudioEngine = new GitPulseAudioEngine()
