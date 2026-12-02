import type {
  Chorus,
  Distortion,
  DuoSynth,
  FeedbackDelay,
  Filter,
  Limiter,
  MembraneSynth,
  MonoSynth,
  NoiseSynth,
  Panner,
  PolySynth,
  Reverb,
  Volume,
} from 'tone'
import type { GitPulseAudioMood } from './audio.types'

type ToneModule = typeof import('tone')
export type GitPulseInstrumentRack = {
  master: Volume
  limiter: Limiter
  kick: MembraneSynth
  snare: NoiseSynth
  hats: NoiseSynth
  bass: DuoSynth
  lead: PolySynth<MonoSynth>
  pad: PolySynth
  delay: FeedbackDelay
  reverb: Reverb
  filters: Filter[]
  driveStages: Distortion[]
  chorus: Chorus
  pans: Panner[]
}

export async function createInstrumentRack(
  Tone: ToneModule,
  options: { mood: GitPulseAudioMood; volumeDb: number },
): Promise<GitPulseInstrumentRack> {
  const master = new Tone.Volume(options.volumeDb)
  const limiter = new Tone.Limiter(-3).toDestination()
  master.connect(limiter)

  const kick = new Tone.MembraneSynth({
    pitchDecay: 0.031,
    octaves: 3.45,
    envelope: { attack: 0.002, decay: 0.235, sustain: 0.015, release: 0.075 },
    volume: -5,
  }).connect(master)

  const snare = new Tone.NoiseSynth({
    noise: { type: 'pink' },
    envelope: { attack: 0.002, decay: 0.12, sustain: 0, release: 0.04 },
    volume: -7.5,
  })
  const snareFilter = new Tone.Filter(3150, 'bandpass')
  snareFilter.Q.value = 0.72
  snare.chain(snareFilter, master)

  const hats = new Tone.NoiseSynth({
    noise: { type: 'white' },
    envelope: { attack: 0.002, decay: 0.054, sustain: 0, release: 0.023 },
    volume: -15,
  })
  const hatsFilter = new Tone.Filter(5400, 'highpass')
  const hatsPan = new Tone.Panner(0.3)
  hats.chain(hatsFilter, hatsPan, master)

  const bass = new Tone.DuoSynth({
    harmonicity: 0.5,
    vibratoAmount: 0,
    voice0: {
      oscillator: { type: 'fatsawtooth', count: 3, spread: 16 },
      filter: { type: 'lowpass', Q: 1.15, rolloff: -24 },
      envelope: { attack: 0.008, decay: 0.24, sustain: 0.54, release: 0.15 },
      filterEnvelope: {
        attack: 0.013,
        decay: 0.19,
        sustain: 0.32,
        release: 0.16,
        baseFrequency: 245,
        octaves: 2.05,
      },
    },
    voice1: {
      oscillator: { type: 'sine' },
      filter: { type: 'lowpass', Q: 0.7 },
      envelope: { attack: 0.009, decay: 0.23, sustain: 0.73, release: 0.16 },
      filterEnvelope: { baseFrequency: 160, octaves: 0 },
    },
    volume: -8,
  })
  // Keep the octave-down voice centred. The driven saw carries the bass on small speakers.
  bass.voice1.volume.value = -5
  const bassDrive = new Tone.Distortion({ distortion: 0.36, wet: 0.38, oversample: '2x' })
  const bassCabinet = new Tone.Filter(2200, 'lowpass')
  bass.chain(bassDrive, bassCabinet, master)

  const delay = new Tone.FeedbackDelay('8n.', 0.27)
  delay.wet.value = 0.21
  const reverb = new Tone.Reverb({ decay: 1.68, wet: 0.2, preDelay: 0.024 })
  reverb.connect(master)

  const lead = new Tone.PolySynth(Tone.MonoSynth, {
    oscillator: { type: 'fatsquare8', count: 3, spread: 19 },
    filter: { type: 'lowpass', Q: 1.05, rolloff: -12 },
    envelope: { attack: 0.009, decay: 0.19, sustain: 0.4, release: 0.29 },
    filterEnvelope: {
      attack: 0.01,
      decay: 0.23,
      sustain: 0.27,
      release: 0.25,
      baseFrequency: 690,
      octaves: 2.3,
    },
    volume: -12,
  })
  const leadDrive = new Tone.Distortion({ distortion: 0.26, wet: 0.24, oversample: '2x' })
  const leadPan = new Tone.Panner(-0.12)
  // Both effects already pass a dry signal. A single serial route keeps it at mix level.
  lead.chain(leadDrive, leadPan, delay, reverb)

  const pad = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'fatsawtooth', count: 3, spread: 26 },
    envelope: { attack: 0.072, decay: 0.31, sustain: 0.59, release: 0.35 },
    volume: -18.5,
  })
  const padLowCut = new Tone.Filter(165, 'highpass')
  const padHighCut = new Tone.Filter(2450, 'lowpass')
  const chorus = new Tone.Chorus({
    frequency: 0.72,
    delayTime: 4.2,
    depth: 0.55,
    spread: 180,
    wet: 0.55,
  }).start()
  pad.chain(padLowCut, padHighCut, chorus, reverb)

  // Tone.Reverb starts generation on construction.
  const rack: GitPulseInstrumentRack = {
    master,
    limiter,
    kick,
    snare,
    hats,
    bass,
    lead,
    pad,
    delay,
    reverb,
    filters: [snareFilter, hatsFilter, bassCabinet, padLowCut, padHighCut],
    driveStages: [bassDrive, leadDrive],
    chorus,
    pans: [hatsPan, leadPan],
  }
  try {
    await reverb.ready
    return rack
  } catch (error) {
    disposeInstrumentRack(rack)
    throw error
  }
}

export function setMasterVolume(rack: GitPulseInstrumentRack, volumeDb: number) {
  rack.master.volume.rampTo(volumeDb, 0.05)
}

export function disposeInstrumentRack(rack: GitPulseInstrumentRack) {
  rack.kick.dispose()
  rack.snare.dispose()
  rack.hats.dispose()
  rack.bass.dispose()
  rack.lead.dispose()
  rack.pad.dispose()
  rack.chorus.dispose()
  rack.driveStages.forEach((node) => node.dispose())
  rack.filters.forEach((node) => node.dispose())
  rack.pans.forEach((node) => node.dispose())
  rack.delay.dispose()
  rack.reverb.dispose()
  rack.master.dispose()
  rack.limiter.dispose()
}
