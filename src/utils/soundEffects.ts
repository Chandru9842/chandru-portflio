/**
 * Sound Effects & Ambient Space Audio Engine using Web Audio API
 * Mobile-safe (iOS Safari + Android Chrome) gesture unlocking, midrange-balanced
 * atmospheric synthesis audible on smartphone speakers, and crisp tactile UI feedback.
 */

class SoundEffectsEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private muted: boolean = false;
  private volume: number = 0.24; // Crisp, audible UI SFX on mobile & desktop

  // Ambient Space Loop Nodes
  private ambientPlaying: boolean = false;
  private pendingAutoResume: boolean = false;
  private ambientMasterGain: GainNode | null = null;
  private ambientOscillators: OscillatorNode[] = [];
  private ambientNoiseSource: AudioBufferSourceNode | null = null;
  private ambientChimeTimer: ReturnType<typeof setInterval> | null = null;
  private ambientVolume: number = 0.22; // Balanced warm loudness audible on phone speakers
  private gestureListenersBound: boolean = false;

  constructor() {
    try {
      const saved = localStorage.getItem('portfolio_sound_muted');
      if (saved !== null) {
        this.muted = saved === 'true';
      }
      const savedAmbient = localStorage.getItem('portfolio_ambient_space');
      // Do NOT claim ambientPlaying=true before an AudioContext is actually running.
      // Instead remember the user's preference and auto-resume cleanly on their first tap/click.
      if (savedAmbient === 'true' && !this.muted) {
        this.pendingAutoResume = true;
      }
    } catch {
      this.muted = false;
    }

    this.bindLifecycleListeners();
  }

  private bindLifecycleListeners(): void {
    if (typeof window === 'undefined' || this.gestureListenersBound) return;
    this.gestureListenersBound = true;

    const handleFirstGesture = () => {
      if (this.pendingAutoResume && !this.muted && !this.ambientPlaying) {
        this.pendingAutoResume = false;
        this.startAmbientSpace();
      } else if (this.ctx && this.isContextPaused(this.ctx)) {
        this.unlockAudioContext(this.ctx);
      }
      if (!this.pendingAutoResume) {
        window.removeEventListener('pointerdown', handleFirstGesture, true);
        window.removeEventListener('touchstart', handleFirstGesture, true);
        window.removeEventListener('click', handleFirstGesture, true);
        window.removeEventListener('keydown', handleFirstGesture, true);
      }
    };

    window.addEventListener('pointerdown', handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('click', handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', handleFirstGesture, { capture: true, passive: true });

    // Resume mobile AudioContext when returning from background / screen lock
    const handleVisibilityResume = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        if (this.ambientPlaying && !this.muted && this.ctx) {
          this.unlockAudioContext(this.ctx);
          this.ensureAmbientGainAudible();
        }
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityResume);
    }
    window.addEventListener('pageshow', handleVisibilityResume);
  }

  private isContextPaused(ctx: AudioContext): boolean {
    const state = ctx.state as string;
    return state === 'suspended' || state === 'interrupted';
  }

  private notifyListeners() {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('ambient-audio-state-changed', {
          detail: {
            muted: this.muted,
            ambientPlaying: this.ambientPlaying,
          },
        })
      );
    }
  }

  /**
   * Standard iOS Safari & Android Chrome Web Audio unlock:
   * resumes suspended/interrupted context and plays a 1-sample silent buffer synchronously
   * inside the active user gesture so mobile hardware audio output engages immediately.
   */
  private unlockAudioContext(ctx: AudioContext): void {
    try {
      if (this.isContextPaused(ctx)) {
        const resumePromise = ctx.resume();
        if (resumePromise && typeof resumePromise.then === 'function') {
          resumePromise
            .then(() => {
              if (this.ambientPlaying && !this.muted) {
                this.ensureAmbientGainAudible();
              }
            })
            .catch(() => {});
        }
      }

      const silentBuffer = ctx.createBuffer(1, 1, Math.max(22050, ctx.sampleRate || 44100));
      const source = ctx.createBufferSource();
      source.buffer = silentBuffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch {
      // Ignore unlock edge cases
    }
  }

  private ensureAmbientGainAudible(): void {
    if (!this.ctx || !this.ambientMasterGain || !this.ambientPlaying || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const currentVal = this.ambientMasterGain.gain.value;
      if (currentVal < this.ambientVolume * 0.5) {
        this.ambientMasterGain.gain.cancelScheduledValues(now);
        this.ambientMasterGain.gain.setValueAtTime(Math.max(0.0001, currentVal), now);
        this.ambientMasterGain.gain.linearRampToValueAtTime(this.ambientVolume, now + 0.8);
      }
    } catch {
      // ignore
    }
  }

  private getOutputNode(ctx: AudioContext): AudioNode {
    if (!this.compressor) {
      try {
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-16, ctx.currentTime);
        comp.knee.setValueAtTime(18, ctx.currentTime);
        comp.ratio.setValueAtTime(4, ctx.currentTime);
        comp.attack.setValueAtTime(0.01, ctx.currentTime);
        comp.release.setValueAtTime(0.2, ctx.currentTime);
        comp.connect(ctx.destination);
        this.compressor = comp;
      } catch {
        return ctx.destination;
      }
    }
    return this.compressor;
  }

  private initContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.compressor = null;
          this.ctx.onstatechange = () => {
            if (this.ctx?.state === 'running' && this.ambientPlaying && !this.muted) {
              this.ensureAmbientGainAudible();
            }
          };
        }
      }
      if (this.ctx) {
        this.unlockAudioContext(this.ctx);
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isAmbientPlaying(): boolean {
    return this.ambientPlaying && !this.muted;
  }

  /**
   * Plays a gentle, bell-like ambient shimmer note in A-minor pentatonic.
   * Midrange frequencies (440–880 Hz) ensure clear, pleasant audibility on phone speakers.
   */
  private triggerAmbientShimmer(): void {
    if (!this.ambientPlaying || this.muted || !this.ctx || !this.ambientMasterGain) return;
    if (this.ctx.state !== 'running') return;

    try {
      const notes = [440.0, 523.25, 587.33, 659.25, 783.99, 880.0]; // A4, C5, D5, E5, G5, A5
      const freq = notes[Math.floor(Math.random() * notes.length)];
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);

      osc.connect(gain);
      gain.connect(this.ambientMasterGain);

      osc.start(now);
      osc.stop(now + 2.7);
    } catch {
      // ignore transient note errors
    }
  }

  /**
   * Starts the ambient space atmospheric music loop.
   * Midrange-rich A-minor9 cosmic pad + slow breathing filter + subtle pentatonic shimmer
   * engineered to sound lush on both desktop speakers and mobile phone speakers.
   */
  public startAmbientSpace(): boolean {
    const ctx = this.initContext();
    if (!ctx) return false;

    this.muted = false;
    this.pendingAutoResume = false;
    try {
      localStorage.setItem('portfolio_sound_muted', 'false');
      localStorage.setItem('portfolio_ambient_space', 'true');
    } catch {
      // ignore
    }

    // If nodes are already active, smoothly restore gain
    if (this.ambientMasterGain && this.ambientOscillators.length > 0) {
      try {
        const now = ctx.currentTime;
        this.ambientMasterGain.gain.cancelScheduledValues(now);
        this.ambientMasterGain.gain.setValueAtTime(
          Math.max(0.0001, this.ambientMasterGain.gain.value),
          now
        );
        this.ambientMasterGain.gain.linearRampToValueAtTime(this.ambientVolume, now + 0.7);
        this.ambientPlaying = true;
        if (!this.ambientChimeTimer) {
          this.ambientChimeTimer = setInterval(() => this.triggerAmbientShimmer(), 3400);
        }
        this.notifyListeners();
        return true;
      } catch {
        this.cleanupAmbientNodes();
      }
    }

    try {
      const now = ctx.currentTime;
      const outputNode = this.getOutputNode(ctx);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.linearRampToValueAtTime(this.ambientVolume, now + 1.1);
      masterGain.connect(outputNode);
      this.ambientMasterGain = masterGain;

      // Warm low-pass filter tuned to midrange (780–1520 Hz) so mobile speakers reproduce the pad clearly
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(1150, now);
      padFilter.Q.setValueAtTime(1.1, now);
      padFilter.connect(masterGain);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.08, now); // Slow cosmic breathing pulse (~12.5s cycle)
      lfoGain.gain.setValueAtTime(370, now); // Sweeps cutoff smoothly between 780Hz and 1520Hz
      lfo.connect(lfoGain);
      lfoGain.connect(padFilter.frequency);
      lfo.start(now);

      // Harmonic A-minor9 chord voiced in phone-audible midrange + gentle low-end body
      const layers: Array<{ freq: number; type: OscillatorType; detune: number; gain: number }> = [
        { freq: 110.0, type: 'sine', detune: 0, gain: 0.22 },       // A2 warm body (headphones/desktop)
        { freq: 220.0, type: 'triangle', detune: -4, gain: 0.26 },  // A3 rich midrange core
        { freq: 329.63, type: 'sine', detune: 5, gain: 0.24 },      // E4 warm fifth (audible on mobile)
        { freq: 440.0, type: 'sine', detune: -6, gain: 0.16 },      // A4 luminous octave
        { freq: 493.88, type: 'sine', detune: 7, gain: 0.11 },      // B4 dreamy 9th overtone
        { freq: 659.25, type: 'sine', detune: -3, gain: 0.06 },     // E5 airy top shimmer
      ];

      const oscList: OscillatorNode[] = [lfo];

      layers.forEach((layer) => {
        const osc = ctx.createOscillator();
        const layerGain = ctx.createGain();
        osc.type = layer.type;
        osc.frequency.setValueAtTime(layer.freq, now);
        osc.detune.setValueAtTime(layer.detune, now);
        layerGain.gain.setValueAtTime(layer.gain, now);
        osc.connect(layerGain);
        layerGain.connect(padFilter);
        osc.start(now);
        oscList.push(osc);
      });

      // Subtle atmospheric air texture in phone-audible band
      const bufferSize = Math.floor(ctx.sampleRate * 2.5);
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.96300 * b1 + white * 0.2965164;
        b2 = 0.57000 * b2 + white * 1.0526913;
        output[i] = (b0 + b1 + b2 + white * 0.1848) * 0.035;
      }

      const noiseNode = ctx.createBufferSource();
      noiseNode.buffer = noiseBuffer;
      noiseNode.loop = true;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(680, now);
      noiseFilter.Q.setValueAtTime(2.4, now);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.06, now);

      noiseNode.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(masterGain);
      noiseNode.start(now);

      this.ambientNoiseSource = noiseNode;
      this.ambientOscillators = oscList;
      this.ambientPlaying = true;

      // Play an immediate gentle opening shimmer note + soft periodic notes
      setTimeout(() => this.triggerAmbientShimmer(), 450);
      if (this.ambientChimeTimer) clearInterval(this.ambientChimeTimer);
      this.ambientChimeTimer = setInterval(() => this.triggerAmbientShimmer(), 3400);

      // Re-verify gain shortly after async resume resolves on iOS/Android
      setTimeout(() => this.ensureAmbientGainAudible(), 250);

      this.notifyListeners();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Smoothly fades out and stops the ambient space audio loop.
   */
  public stopAmbientSpace(): void {
    this.ambientPlaying = false;
    this.pendingAutoResume = false;
    if (this.ambientChimeTimer) {
      clearInterval(this.ambientChimeTimer);
      this.ambientChimeTimer = null;
    }
    try {
      localStorage.setItem('portfolio_ambient_space', 'false');
    } catch {
      // ignore
    }

    if (this.ctx && this.ambientMasterGain) {
      try {
        const now = this.ctx.currentTime;
        this.ambientMasterGain.gain.cancelScheduledValues(now);
        this.ambientMasterGain.gain.setValueAtTime(
          Math.max(0.0001, this.ambientMasterGain.gain.value),
          now
        );
        this.ambientMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.4);
        setTimeout(() => {
          if (!this.ambientPlaying) {
            this.cleanupAmbientNodes();
          }
        }, 450);
      } catch {
        this.cleanupAmbientNodes();
      }
    } else {
      this.cleanupAmbientNodes();
    }
    this.notifyListeners();
  }

  private cleanupAmbientNodes(): void {
    if (this.ambientChimeTimer) {
      clearInterval(this.ambientChimeTimer);
      this.ambientChimeTimer = null;
    }

    this.ambientOscillators.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // ignore
      }
    });
    this.ambientOscillators = [];

    if (this.ambientNoiseSource) {
      try {
        this.ambientNoiseSource.stop();
        this.ambientNoiseSource.disconnect();
      } catch {
        // ignore
      }
      this.ambientNoiseSource = null;
    }

    if (this.ambientMasterGain) {
      try {
        this.ambientMasterGain.disconnect();
      } catch {
        // ignore
      }
      this.ambientMasterGain = null;
    }
  }

  /**
   * Toggles the ambient space loop (and unmutes audio when enabling).
   */
  public toggleAmbientSpace(): boolean {
    if (this.isAmbientPlaying()) {
      this.stopAmbientSpace();
      return false;
    } else {
      const started = this.startAmbientSpace();
      if (started) {
        this.playToggle(true);
      }
      return started;
    }
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem('portfolio_sound_muted', String(this.muted));
    } catch {
      // ignore
    }
    if (this.muted) {
      this.stopAmbientSpace();
    } else {
      this.startAmbientSpace();
      this.playToggle(true);
    }
    this.notifyListeners();
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      localStorage.setItem('portfolio_sound_muted', String(this.muted));
    } catch {
      // ignore
    }
    if (muted) {
      this.stopAmbientSpace();
    }
    this.notifyListeners();
  }

  // --- Audio Generators ---

  /** Subtle micro hover sound */
  public playHover(freq = 1600) {
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx || ctx.state !== 'running') return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.7, now + 0.02);

      gain.gain.setValueAtTime(this.volume * 0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);

      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));

      osc.start(now);
      osc.stop(now + 0.03);
    } catch {
      // silent catch
    }
  }

  /** Tactile high-tech micro click for buttons & links */
  public playClick(freq = 1200) {
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.4, now + 0.045);

      gain.gain.setValueAtTime(this.volume * 0.85, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));

      osc.start(now);
      osc.stop(now + 0.055);
    } catch {
      // silent catch
    }
  }

  /** Soft tactile blip for switching tabs, filter pills */
  public playTab(freq = 880) {
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 1.2, now + 0.05);

      gain.gain.setValueAtTime(this.volume * 0.75, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));

      osc.start(now);
      osc.stop(now + 0.07);
    } catch {
      // silent catch
    }
  }

  /** Mode toggle sound (Showcase / Grid / On / Off) */
  public playToggle(isOn = true) {
    if (this.muted && !isOn) return;
    const ctx = this.initContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();

      osc1.type = 'sine';
      if (isOn) {
        osc1.frequency.setValueAtTime(520, now);
        osc1.frequency.exponentialRampToValueAtTime(980, now + 0.085);
      } else {
        osc1.frequency.setValueAtTime(980, now);
        osc1.frequency.exponentialRampToValueAtTime(520, now + 0.085);
      }

      gain1.gain.setValueAtTime(this.volume * 0.9, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

      osc1.connect(gain1);
      gain1.connect(this.getOutputNode(ctx));

      osc1.start(now);
      osc1.stop(now + 0.105);
    } catch {
      // silent catch
    }
  }

  /** Speed preset change sound: pitch scales with 0.5x, 1.0x, 1.5x, 2.0x */
  public playSpeedChange(multiplier = 1.0) {
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    try {
      const baseFreq = 440;
      const targetFreq = baseFreq * Math.max(0.6, multiplier);
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(targetFreq * 0.8, now);
      osc.frequency.exponentialRampToValueAtTime(targetFreq * 1.25, now + 0.06);

      gain.gain.setValueAtTime(this.volume * 0.75, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));

      osc.start(now);
      osc.stop(now + 0.08);
    } catch {
      // silent catch
    }
  }

  /** Futuristic modal open whoosh */
  public playModalOpen() {
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(840, now + 0.12);

      gain.gain.setValueAtTime(this.volume * 0.65, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));

      osc.start(now);
      osc.stop(now + 0.14);
    } catch {
      // silent catch
    }
  }

  /** Modal close chirp */
  public playModalClose() {
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(740, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.09);

      gain.gain.setValueAtTime(this.volume * 0.55, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));

      osc.start(now);
      osc.stop(now + 0.11);
    } catch {
      // silent catch
    }
  }

  /** Harmonic chime on success/message sent */
  public playSuccess() {
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    try {
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      const now = ctx.currentTime;

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.05);

        gain.gain.setValueAtTime(this.volume * 0.65, now + idx * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.18);

        osc.connect(gain);
        gain.connect(this.getOutputNode(ctx));

        osc.start(now + idx * 0.05);
        osc.stop(now + idx * 0.05 + 0.2);
      });
    } catch {
      // silent catch
    }
  }
}

export const soundFx = new SoundEffectsEngine();
