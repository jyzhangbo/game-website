/**
 * Gentle, joyful audio synthesizer designed for young children (ages 3-6).
 * Uses soft sine/triangle bell & marimba tones + optional Chinese voice praise.
 */
export class MagicSound {
  private ctx: AudioContext | null = null;
  private muted = false;
  private voiceEnabled = true;
  private lastSpokenAt = 0;
  private birthdayTimers: number[] = [];

  // C major pentatonic notes for bubble pops (always sounds magical & harmonious!)
  private readonly pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
  // 8-key C major scale for Rainbow Xylophone (Do Re Mi Fa Sol La Si Do')
  public readonly scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5];

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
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
  }

  public unlock(): void {
    this.ensureContext();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopBirthdaySong();
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
    return this.muted;
  }

  public isVoiceEnabled(): boolean {
    return this.voiceEnabled;
  }

  public toggleVoice(): boolean {
    this.voiceEnabled = !this.voiceEnabled;
    if (!this.voiceEnabled && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    return this.voiceEnabled;
  }

  /** Warm music-box / celesta note */
  public playNote(freq: number, duration = 0.55, volume = 0.16): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Main warm sine fundamental
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    // Soft bell harmonic an octave above
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.22, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.45);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc1.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.02);
    osc2.stop(now + duration + 0.02);
  }

  /** Cute bubbly pop + random harmonious sparkle chime */
  public playBubblePop(comboIndex = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Quick upward "bloop!"
    const popOsc = ctx.createOscillator();
    const popGain = ctx.createGain();
    popOsc.type = 'sine';
    popOsc.frequency.setValueAtTime(340, now);
    popOsc.frequency.exponentialRampToValueAtTime(760, now + 0.075);
    popGain.gain.setValueAtTime(0.14, now);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    popOsc.connect(popGain);
    popGain.connect(ctx.destination);
    popOsc.start(now);
    popOsc.stop(now + 0.09);

    // Pretty chime note
    const freq = this.pentatonic[comboIndex % this.pentatonic.length];
    this.playNote(freq, 0.42, 0.13);
  }

  /** Rising fairy harp glissando (for rainbow shower, outfit sparkle, song finish) */
  public playMagicSparkle(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((f, idx) => {
      window.setTimeout(() => this.playNote(f, 0.5, 0.11), idx * 55);
    });
  }

  /** Cute eating "nom nom" + happy chime */
  public playYummy(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.12;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320 + i * 90, t);
      osc.frequency.exponentialRampToValueAtTime(520 + i * 120, t + 0.09);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.11);
    }
    window.setTimeout(() => {
      this.playNote(783.99, 0.35, 0.13);
      window.setTimeout(() => this.playNote(1046.5, 0.5, 0.14), 100);
    }, 220);
  }

  /** Soft brush twinkle */
  public playBrushTwinkle(): void {
    const f = this.pentatonic[Math.floor(Math.random() * this.pentatonic.length)] * 1.5;
    this.playNote(f, 0.18, 0.05);
  }

  /** Cute wooden tap / egg crack sound */
  public playEggCrack(stage = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280 + stage * 110, now);
    osc.frequency.exponentialRampToValueAtTime(140 + stage * 60, now + 0.08);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /** Gentle bubbly water splash for pet bath */
  public playWaterSplash(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const base = 420 + Math.random() * 240;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.65, now + 0.06);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /** Stop any currently playing Happy Birthday music-box song */
  public stopBirthdaySong(): void {
    for (const id of this.birthdayTimers) {
      window.clearTimeout(id);
    }
    this.birthdayTimers = [];
  }

  /** Full 4-phrase (25-note) C-major Happy Birthday music-box song with gentle harmony */
  public playHappyBirthdaySong(): void {
    this.stopBirthdaySong();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const G3 = 196.0;
    const F3 = 174.61;
    const C4 = 261.63;
    const G4 = 392.0;
    const A4 = 440.0;
    const B4 = 493.88;
    const C5 = 523.25;
    const D5 = 587.33;
    const E5 = 659.25;
    const F5 = 698.46;
    const G5 = 783.99;

    const beat = 460; // ms per beat (~130 BPM gentle waltz feel)
    const sequence: { f: number; d: number; bass?: number }[] = [
      // 祝 你 生 日 快 乐
      { f: G4, d: 0.72 },
      { f: G4, d: 0.28 },
      { f: A4, d: 1.0, bass: C4 },
      { f: G4, d: 1.0 },
      { f: C5, d: 1.0 },
      { f: B4, d: 2.0, bass: G3 },
      // 祝 你 生 日 快 乐
      { f: G4, d: 0.72 },
      { f: G4, d: 0.28 },
      { f: A4, d: 1.0, bass: G3 },
      { f: G4, d: 1.0 },
      { f: D5, d: 1.0 },
      { f: C5, d: 2.0, bass: C4 },
      // 祝 你 生 日 快 乐 (高潮)
      { f: G4, d: 0.72 },
      { f: G4, d: 0.28 },
      { f: G5, d: 1.0, bass: C4 },
      { f: E5, d: 1.0 },
      { f: C5, d: 1.0, bass: F3 },
      { f: B4, d: 1.0 },
      { f: A4, d: 1.5, bass: F3 },
      // 祝 你 生 日 快 乐 (收尾)
      { f: F5, d: 0.72 },
      { f: F5, d: 0.28 },
      { f: E5, d: 1.0, bass: C4 },
      { f: C5, d: 1.0 },
      { f: D5, d: 1.0, bass: G3 },
      { f: C5, d: 2.5, bass: C4 },
    ];

    let elapsed = 0;
    for (const step of sequence) {
      const delay = Math.round(elapsed);
      const durSec = Math.max(0.22, (step.d * beat) / 1000 * 1.15);
      const timerId = window.setTimeout(() => {
        if (this.muted) return;
        this.playNote(step.f, durSec, 0.14);
        if (step.bass) {
          this.playNote(step.bass, Math.max(0.65, durSec * 1.3), 0.055);
        }
      }, delay);
      this.birthdayTimers.push(timerId);
      elapsed += step.d * beat;
    }

    const cleanupId = window.setTimeout(() => {
      this.birthdayTimers = [];
    }, Math.round(elapsed) + 100);
    this.birthdayTimers.push(cleanupId);
  }

  /** Celebratory short Happy Birthday music-box chime */
  public playBirthdayChime(): void {
    const notes = [0, 0, 1, 0, 3, 2];
    const times = [0, 220, 440, 740, 1040, 1340];
    notes.forEach((n, idx) => {
      window.setTimeout(() => {
        this.playNote(this.scale[n], 0.45, 0.15);
      }, times[idx]);
    });
  }

  /** Gentle encouraging Chinese voice (throttled so it never talks over itself) */
  public praise(phrase: string, force = false): void {
    if (this.muted || !this.voiceEnabled || !('speechSynthesis' in window)) return;
    const now = Date.now();
    if (!force && now - this.lastSpokenAt < 2200) return;
    this.lastSpokenAt = now;

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(phrase);
      utter.lang = 'zh-CN';
      utter.rate = 1.02;
      utter.pitch = 1.28;
      utter.volume = 0.85;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore if browser blocks speechSynthesis
    }
  }
}
