import { AUDIO_CONFIG } from '../config/audioConfig.ts'

export type AudioMode = 'exploration' | 'tour'

export interface AudioStatus {
  isPlaying: boolean
  isMuted: boolean
  volume: number
  mode: AudioMode
  missingAssets: boolean
}

class PortfolioAudioManager {
  private explorationAudio: HTMLAudioElement | null = null
  private tourAudio: HTMLAudioElement | null = null
  private mode: AudioMode = 'exploration'
  private isPlaying = false
  private isMuted = false
  private volume: number = AUDIO_CONFIG.defaultVolume
  private missingAssets = false
  private fadeFrameId: number | null = null
  private listeners = new Set<(status: AudioStatus) => void>()

  private ensureDecks() {
    if (typeof window === 'undefined') return
    if (!this.explorationAudio) {
      this.explorationAudio = new Audio(AUDIO_CONFIG.explorationTrackUrl)
      this.explorationAudio.loop = true
      this.explorationAudio.volume = 0
      this.explorationAudio.addEventListener('error', () => {
        this.missingAssets = true
        this.isPlaying = false
        this.notify()
      })
    }
    if (!this.tourAudio) {
      this.tourAudio = new Audio(AUDIO_CONFIG.tourTrackUrl)
      this.tourAudio.loop = true
      this.tourAudio.volume = 0
      this.tourAudio.addEventListener('error', () => {
        this.missingAssets = true
        this.notify()
      })
    }
  }

  public subscribe(listener: (status: AudioStatus) => void): () => void {
    this.listeners.add(listener)
    listener(this.getStatus())
    return () => {
      this.listeners.delete(listener)
    }
  }

  public getStatus(): AudioStatus {
    return {
      isPlaying: this.isPlaying,
      isMuted: this.isMuted,
      volume: this.volume,
      mode: this.mode,
      missingAssets: this.missingAssets,
    }
  }

  private notify() {
    const snapshot = this.getStatus()
    this.listeners.forEach((fn) => fn(snapshot))
  }

  public async startAfterInteraction(initialMode?: AudioMode) {
    this.ensureDecks()
    if (initialMode) {
      this.mode = initialMode
    }
    const active = this.mode === 'tour' ? this.tourAudio : this.explorationAudio
    if (!active) return

    try {
      active.volume = this.isMuted ? 0 : this.volume
      await active.play()
      this.isPlaying = true
      this.missingAssets = false
    } catch {
      // Missing placeholder file or browser blocked autoplay
      this.missingAssets = true
      this.isPlaying = false
    }
    this.notify()
  }

  public pause() {
    this.explorationAudio?.pause()
    this.tourAudio?.pause()
    this.isPlaying = false
    this.notify()
  }

  public async togglePlay() {
    if (this.isPlaying) {
      this.pause()
    } else {
      await this.startAfterInteraction()
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted
    this.applyImmediateVolumes()
    this.notify()
  }

  public setVolume(nextVolume: number) {
    this.volume = Math.max(0, Math.min(1, nextVolume))
    if (this.volume > 0 && this.isMuted) {
      this.isMuted = false
    }
    this.applyImmediateVolumes()
    this.notify()
  }

  private applyImmediateVolumes() {
    const target = this.isMuted ? 0 : this.volume
    if (this.explorationAudio) {
      this.explorationAudio.volume = this.mode === 'exploration' && this.isPlaying ? target : 0
    }
    if (this.tourAudio) {
      this.tourAudio.volume = this.mode === 'tour' && this.isPlaying ? target : 0
    }
  }

  public async setMode(nextMode: AudioMode) {
    if (this.mode === nextMode) return
    const prevMode = this.mode
    this.mode = nextMode
    this.notify()

    if (!this.isPlaying) return
    this.ensureDecks()

    const incoming = nextMode === 'tour' ? this.tourAudio : this.explorationAudio
    const outgoing = prevMode === 'tour' ? this.tourAudio : this.explorationAudio
    if (!incoming || !outgoing) return

    try {
      incoming.volume = 0
      await incoming.play()
    } catch {
      this.missingAssets = true
      this.notify()
      return
    }

    if (this.fadeFrameId !== null) {
      cancelAnimationFrame(this.fadeFrameId)
    }

    const startTime = performance.now()
    const duration = AUDIO_CONFIG.crossfadeDurationMs
    const startOutgoingVol = outgoing.volume

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration)
      const targetVol = this.isMuted ? 0 : this.volume
      incoming.volume = targetVol * progress
      outgoing.volume = startOutgoingVol * (1 - progress)

      if (progress < 1) {
        this.fadeFrameId = requestAnimationFrame(step)
      } else {
        outgoing.pause()
        outgoing.volume = 0
        this.fadeFrameId = null
      }
    }

    this.fadeFrameId = requestAnimationFrame(step)
  }
}

export const audioManager = new PortfolioAudioManager()
