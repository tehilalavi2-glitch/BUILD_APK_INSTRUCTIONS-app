// Procedural zero-dependency Web Audio synthesizer for LIFE WORLD.
// 100% offline: no external MP3/OGG files required.

class GameAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private noteIdx = 0;
  private masterVolume = 0.7;
  private musicVolume = 0.35;
  private muted = false;

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
      this.musicGain.connect(this.masterGain);
      this.applyVolumes();
      this.startAmbientMusic();
    } catch {
      // audio unsupported
    }
  }

  setVolumes(master: number, music: number, muted: boolean) {
    this.masterVolume = master;
    this.musicVolume = music;
    this.muted = muted;
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.masterGain || !this.musicGain || !this.ctx) return;
    const t = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVolume, t, 0.05);
    this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.22, t, 0.08);
  }

  private tone(freq: number, dur: number, type: OscillatorType, gainVal: number, dest?: AudioNode, delay = 0) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    try {
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gainVal, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(dest || this.masterGain);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    } catch {
      // ignore
    }
  }

  private startAmbientMusic() {
    if (this.musicTimer !== null) return;
    // Gentle sunlit marimba/acoustic chord progression
    const notes = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 349.23, 440.0, 392.0, 329.63, 246.94];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.muted || this.musicVolume <= 0.01) return;
      if (this.ctx.state !== 'running') return;
      const f = notes[this.noteIdx % notes.length];
      this.noteIdx += 1;
      this.tone(f, 1.3, 'triangle', 0.22, this.musicGain);
      if (this.noteIdx % 4 === 1) {
        this.tone(f * 0.5, 2.2, 'sine', 0.16, this.musicGain);
      }
    }, 950);
  }

  click() {
    this.unlock();
    this.tone(540, 0.06, 'sine', 0.08);
  }

  cash() {
    this.unlock();
    this.tone(880, 0.12, 'triangle', 0.14);
    this.tone(1318.5, 0.22, 'sine', 0.12, undefined, 0.07);
  }

  door() {
    this.unlock();
    this.tone(330, 0.14, 'triangle', 0.08);
    this.tone(440, 0.18, 'triangle', 0.07, undefined, 0.08);
  }

  bake() {
    this.unlock();
    this.tone(660, 0.1, 'sine', 0.09);
    this.tone(990, 0.25, 'triangle', 0.11, undefined, 0.1);
  }

  water() {
    this.unlock();
    this.tone(520, 0.08, 'sine', 0.07);
    this.tone(690, 0.11, 'sine', 0.06, undefined, 0.05);
  }

  pet() {
    this.unlock();
    this.tone(620, 0.1, 'triangle', 0.09);
    this.tone(780, 0.14, 'sine', 0.08, undefined, 0.09);
  }

  reward() {
    this.unlock();
    this.tone(523.25, 0.12, 'triangle', 0.12, undefined, 0);
    this.tone(659.25, 0.12, 'triangle', 0.12, undefined, 0.08);
    this.tone(783.99, 0.18, 'triangle', 0.14, undefined, 0.16);
    this.tone(1046.5, 0.32, 'sine', 0.14, undefined, 0.24);
  }

  footstep() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    this.tone(110 + Math.random() * 40, 0.05, 'triangle', 0.025);
  }

  dispose() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const gameAudio = new GameAudio();
