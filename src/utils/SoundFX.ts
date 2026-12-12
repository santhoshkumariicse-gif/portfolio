// Pure Web Audio API + Asset Audio Engine for SAN AI & The Road of Santhosh
// Synchronized global mute state with cached HTMLAudioElement playback

type MuteListener = (muted: boolean) => void;

class SoundFXEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = true; // Default muted for browser autoplay policy compliance
  private isHighwayActive: boolean = false;
  private masterGain: GainNode | null = null;
  private highwayAmbientAudio: HTMLAudioElement | null = null;
  private whooshAudio: HTMLAudioElement | null = null;
  private chimeAudio: HTMLAudioElement | null = null;
  private listeners = new Set<MuteListener>();

  public subscribe(listener: MuteListener): () => void {
    this.listeners.add(listener);
    listener(this.isMuted);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners() {
    this.listeners.forEach((listener) => listener(this.isMuted));
  }

  private initCtx() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.25, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setHighwayActive(active: boolean) {
    this.isHighwayActive = active;
    if (!active) {
      this.stopHighwayAmbient();
      this.stopEffectAudio();
    } else if (!this.isMuted) {
      this.playHighwayAmbient();
    }
  }

  public setMuted(muted: boolean, startAmbientIfUnmuted = false) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : 0.25, this.ctx.currentTime);
    }
    if (muted) {
      this.stopHighwayAmbient();
      this.stopEffectAudio();
    } else if (startAmbientIfUnmuted || this.isHighwayActive) {
      this.playHighwayAmbient();
    }
    this.notifyListeners();
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  // UI Button Click: crisp high-tech click
  public playClick() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.masterGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1400, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(400, this.ctx.currentTime + 0.04);

    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.04);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.04);
  }

  // Hover Chime: subtle cyber tick
  public playHover() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.masterGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1800, this.ctx.currentTime);

    gain.gain.setValueAtTime(0.04, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.03);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.03);
  }

  // Teleport / Warp Sound: frequency sweep upward
  public playWarp() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.masterGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, this.ctx.currentTime + 0.25);

    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.25);
  }

  // Mode Switch (Cinematic <-> Interactive)
  public playModeSwitch() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.masterGain) return;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(523.25, this.ctx.currentTime);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(659.25, this.ctx.currentTime + 0.06);

    gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.18);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.masterGain);

    osc1.start();
    osc2.start(this.ctx.currentTime + 0.06);
    osc1.stop(this.ctx.currentTime + 0.06);
    osc2.stop(this.ctx.currentTime + 0.18);
  }

  // Contact Beacon Harmonic Chime
  public playBeaconChime() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.masterGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(440, this.ctx.currentTime + 0.4);

    gain.gain.setValueAtTime(0.18, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.4);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.4);
  }

  private getOrCreateAudio(
    existing: HTMLAudioElement | null,
    relativePath: string,
    volume: number,
    loop = false
  ): HTMLAudioElement {
    const baseUrl = import.meta.env.BASE_URL || '/';
    const audio = existing ?? new Audio(`${baseUrl}${relativePath.replace(/^\//, '')}`);
    audio.volume = volume;
    audio.loop = loop;
    return audio;
  }

  // 1. Ambient Highway Loop (ambient_highway_loop.wav)
  public playHighwayAmbient() {
    if (this.isMuted || typeof window === 'undefined') return;

    try {
      this.highwayAmbientAudio = this.getOrCreateAudio(
        this.highwayAmbientAudio,
        'assets/audio/ambient_highway_loop.wav',
        0.28,
        true
      );
      if (this.highwayAmbientAudio.paused) {
        this.highwayAmbientAudio.play().catch(() => {
          // Autoplay policy prevented playback until user interaction
        });
      }
    } catch {
      // Safe fallback
    }
  }

  public stopHighwayAmbient() {
    if (this.highwayAmbientAudio) {
      try {
        this.highwayAmbientAudio.pause();
        this.highwayAmbientAudio.currentTime = 0;
      } catch {
        // Safe catch
      }
    }
  }

  public stopEffectAudio() {
    for (const audio of [this.whooshAudio, this.chimeAudio]) {
      if (audio) {
        try {
          audio.pause();
          audio.currentTime = 0;
        } catch {
          // Safe catch
        }
      }
    }
  }

  // 2. Chapter Transition Whoosh (cached & deduplicated)
  public playChapterWhoosh() {
    if (this.isMuted || typeof window === 'undefined') return;

    try {
      this.whooshAudio = this.getOrCreateAudio(
        this.whooshAudio,
        'assets/audio/chapter_transition_whoosh.wav',
        0.35
      );
      this.whooshAudio.pause();
      this.whooshAudio.currentTime = 0;
      this.whooshAudio.play().catch(() => {
        this.playWarp();
      });
    } catch {
      this.playWarp();
    }
  }

  // 3. Milestone Chime (cached & deduplicated)
  public playMilestoneChime() {
    if (this.isMuted || typeof window === 'undefined') return;

    try {
      this.chimeAudio = this.getOrCreateAudio(
        this.chimeAudio,
        'assets/audio/milestone_chime.wav',
        0.40
      );
      this.chimeAudio.pause();
      this.chimeAudio.currentTime = 0;
      this.chimeAudio.play().catch(() => {
        this.playBeaconChime();
      });
    } catch {
      this.playBeaconChime();
    }
  }
}

export const SoundFX = new SoundFXEngine();
if (typeof window !== 'undefined') {
  (window as any).__SOUND_FX__ = SoundFX;
}
