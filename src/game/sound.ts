/**
 * Procedural Web Audio API sound effects & haptic feedback engine for Ludo Lord.
 * Wooden dice clatter, ivory token hops, safe star chimes, capture strike,
 * home arrival chord, and victory fanfare.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.8; // 0.0 .. 1.0
  private hapticsEnabled = true;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolume(volumePercent: number): void {
    this.volume = Math.max(0, Math.min(1, volumePercent / 100));
  }

  public getVolume(): number {
    return Math.round(this.volume * 100);
  }

  public setHapticsEnabled(enabled: boolean): void {
    this.hapticsEnabled = enabled;
  }

  public isHapticsEnabled(): boolean {
    return this.hapticsEnabled;
  }

  public triggerHaptic(pattern: number | number[]): void {
    if (!this.hapticsEnabled || typeof navigator === 'undefined') return;
    try {
      if (typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch {
      // Ignore unsupported or blocked vibration calls
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted || this.volume <= 0 || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    endFreq?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const scaled = Math.max(0.0002, volume * this.volume);
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(scaled, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Soft preview chime when adjusting volume slider */
  public playVolumePreview(): void {
    this.playTone(587.33, 0.11, 'triangle', 0.1, 0, 659.25);
    this.triggerHaptic(8);
  }

  /** Crisp haptic confirmation when toggling haptics on */
  public playHapticPreview(): void {
    this.triggerHaptic([14, 24, 18]);
  }

  /** Wooden die clatter across baize felt */
  public playDiceRoll(): void {
    this.triggerHaptic([12, 22, 12]);
    const ctx = this.getContext();
    if (!ctx) return;
    const hits = [0, 0.065, 0.135, 0.21, 0.29, 0.37];
    hits.forEach((delay, idx) => {
      const pitch = 240 + ((idx * 53) % 140) + (Math.random() - 0.5) * 40;
      const vol = 0.06 * (1 - idx * 0.09);
      this.playTone(pitch, 0.055, 'triangle', vol, delay, pitch * 0.62);
    });
  }

  /** Celebratory double chime when rolling a 6 */
  public playSixRoll(): void {
    this.triggerHaptic([18, 30, 26]);
    this.playTone(587.33, 0.14, 'triangle', 0.1, 0);
    this.playTone(880, 0.26, 'sine', 0.11, 0.09);
  }

  /** Crisp ivory pawn tap per step */
  public playPawnStep(stepIndex = 0): void {
    this.triggerHaptic(8);
    const base = 360 + Math.min(stepIndex, 6) * 28;
    const jitter = (Math.random() - 0.5) * 18;
    this.playTone(base + jitter, 0.06, 'sine', 0.09, 0, (base + jitter) * 0.72);
  }

  /** Warm brass bell when landing on a safe star */
  public playSafeLand(): void {
    this.triggerHaptic([12, 18, 12]);
    this.playTone(523.25, 0.22, 'sine', 0.09, 0);
    this.playTone(783.99, 0.32, 'triangle', 0.07, 0.04);
  }

  /** Dramatic low strike + bright ping on capturing an opponent */
  public playCapture(): void {
    this.triggerHaptic([35, 30, 50]);
    this.playTone(220, 0.16, 'sawtooth', 0.09, 0, 95);
    this.playTone(440, 0.14, 'triangle', 0.11, 0.05, 660);
    this.playTone(659.25, 0.24, 'sine', 0.1, 0.12);
  }

  /** Forfeit triple-6 buzzer */
  public playForfeit(): void {
    this.triggerHaptic([40, 40, 40]);
    this.playTone(220, 0.18, 'triangle', 0.1, 0, 175);
    this.playTone(174.61, 0.26, 'triangle', 0.1, 0.15, 130);
  }

  /** Ascending chord when bringing a pawn home */
  public playHomeFinish(): void {
    this.triggerHaptic([20, 25, 30, 25, 45]);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.34, 'triangle', 0.1, i * 0.07);
    });
  }

  /** Royal victory fanfare */
  public playVictory(): void {
    this.triggerHaptic([30, 30, 30, 30, 70]);
    const chord = [
      { f: 392.0, d: 0.14, t: 0 },
      { f: 523.25, d: 0.14, t: 0.12 },
      { f: 659.25, d: 0.18, t: 0.24 },
      { f: 783.99, d: 0.45, t: 0.38 },
      { f: 523.25, d: 0.65, t: 0.42 },
      { f: 1046.5, d: 0.75, t: 0.54 },
    ];
    chord.forEach((note) => {
      this.playTone(note.f, note.d, 'triangle', 0.1, note.t);
    });
  }
}

export const soundEngine = new SoundEngine();
