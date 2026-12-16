/* =========================================================================
   MODULE 01 // PROCEDURAL WEB AUDIO SYNTHESIZER (FuiAudioEngine)
   Pure Web Audio synthesis with zero external sound file URLs.
   ========================================================================= */
export class FuiAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isMuted = false;
    this.isUnlocked = false;
    this.energy = 0.08;
    this.lastSweepSector = -1;
    this.statusEl = document.getElementById('audio-status-text');
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.35;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.isUnlocked) {
      this.isUnlocked = true;
      this.updateStatusLabel();
    }
  }

  canPlay() {
    return Boolean(this.ctx && this.isUnlocked && !this.isMuted && this.ctx.state === 'running');
  }

  boostEnergy(amount = 0.4) {
    this.energy = Math.min(1.0, this.energy + amount);
  }

  updateStatusLabel() {
    if (!this.statusEl) return;
    if (this.isMuted) {
      this.statusEl.textContent = 'SYNTH // MUTED [M]';
    } else if (this.isUnlocked) {
      this.statusEl.textContent = 'SYNTH // ARMED (48KHZ DSP)';
    } else {
      this.statusEl.textContent = 'SYNTH // STANDBY (CLICK TO ARM)';
    }
  }

  setMuted(muted) {
    this.isMuted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.35, this.ctx.currentTime, 0.02);
    }
    this.updateStatusLabel();
  }

  toggleMute() {
    this.unlock();
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  playUiClick() {
    if (!this.canPlay()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1750, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.028);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.032);
    this.boostEnergy(0.28);
  }

  playNodeHover(degree = 3) {
    if (!this.canPlay()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const baseFreq = 920 + Math.min(degree, 8) * 115;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.24, now + 0.045);
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
    this.boostEnergy(0.32);
  }

  playPathTraced(hopCount = 3) {
    if (!this.canPlay()) return;
    const now = this.ctx.currentTime;
    const steps = Math.max(2, Math.min(hopCount + 1, 7));
    const scale = [660, 880, 990, 1180, 1320, 1560, 1760];

    for (let i = 0; i < steps; i++) {
      const t0 = now + i * 0.052;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i === steps - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(scale[i], t0);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.setValueAtTime(i === steps - 1 ? 0.095 : 0.06, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + (i === steps - 1 ? 0.24 : 0.09));
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + (i === steps - 1 ? 0.26 : 0.1));
    }
    this.boostEnergy(0.85);
  }

  playSweepPing(normalizedAngle) {
    if (!this.canPlay()) return;
    const sector = Math.floor(normalizedAngle * 3);
    if (sector === this.lastSweepSector) return;
    this.lastSweepSector = sector;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const freqs = [1180, 1320, 1480];
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqs[sector % 3], now);
    gain.gain.setValueAtTime(0.028, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
    this.boostEnergy(0.22);
  }

  playWindowOpen(pitchScale = 1.0) {
    if (!this.canPlay()) return;
    const now = this.ctx.currentTime;

    const sweep = this.ctx.createOscillator();
    const sweepGain = this.ctx.createGain();
    sweep.type = 'triangle';
    sweep.frequency.setValueAtTime(220 * pitchScale, now);
    sweep.frequency.exponentialRampToValueAtTime(980 * pitchScale, now + 0.16);
    sweepGain.gain.setValueAtTime(0.09, now);
    sweepGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    sweep.connect(sweepGain);
    sweepGain.connect(this.masterGain);
    sweep.start(now);
    sweep.stop(now + 0.19);

    const chime = this.ctx.createOscillator();
    const chimeGain = this.ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(1480 * pitchScale, now + 0.11);
    chimeGain.gain.setValueAtTime(0.0001, now);
    chimeGain.gain.setValueAtTime(0.075, now + 0.11);
    chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    chime.connect(chimeGain);
    chimeGain.connect(this.masterGain);
    chime.start(now + 0.11);
    chime.stop(now + 0.34);

    this.boostEnergy(0.65);
  }

  playWindowClose() {
    if (!this.canPlay()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.12);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
    this.boostEnergy(0.35);
  }

  playStateTransition(stateName) {
    if (!this.canPlay()) return;
    const now = this.ctx.currentTime;

    if (stateName === 'locked') {
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(150, now);
      sub.frequency.exponentialRampToValueAtTime(48, now + 0.22);
      subGain.gain.setValueAtTime(0.24, now);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      sub.connect(subGain);
      subGain.connect(this.masterGain);
      sub.start(now);
      sub.stop(now + 0.26);

      [880, 1320, 1760].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.035);
        g.gain.setValueAtTime(0.075, now + i * 0.035);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.035 + 0.24);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now + i * 0.035);
        osc.stop(now + i * 0.035 + 0.26);
      });
      this.boostEnergy(0.95);
    } else if (stateName === 'alert') {
      [0, 0.14].forEach((offset) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(620, now + offset);
        osc.frequency.linearRampToValueAtTime(460, now + offset + 0.1);
        g.gain.setValueAtTime(0.09, now + offset);
        g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.11);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now + offset);
        osc.stop(now + offset + 0.12);
      });
      this.boostEnergy(1.0);
    } else {
      this.playUiClick();
      this.boostEnergy(0.45);
    }
  }

  updateVisualizer(delta, elapsed, barEls) {
    this.energy = Math.max(0.08, this.energy - delta * 1.4);
    if (!barEls || barEls.length === 0) return;
    barEls.forEach((bar, i) => {
      const wave = Math.sin(elapsed * 9 + i * 1.1) * 0.5 + 0.5;
      const h = 2 + this.energy * (3 + wave * 7);
      bar.style.height = `${h.toFixed(1)}px`;
    });
  }
}
