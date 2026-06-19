/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class AudioSynthesizer {
  private audioCtx: AudioContext | null = null;
  private isMuted: boolean = false;

  constructor() {
    // Lazy loaded to avoid browser media autoplay block warnings
  }

  setMute(mute: boolean) {
    this.isMuted = mute;
    localStorage.setItem('lottery_is_muted', JSON.stringify(mute));
  }

  getMuted(): boolean {
    const saved = localStorage.getItem('lottery_is_muted');
    if (saved) {
      this.isMuted = JSON.parse(saved);
    }
    return this.isMuted;
  }

  private initContext() {
    if (!this.audioCtx) {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtxClass) {
        this.audioCtx = new AudioCtxClass();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  playBeep(frequency: number = 800, duration: number = 0.1, type: OscillatorType = 'sine') {
    if (this.isMuted) return;
    try {
      this.initContext();
      if (!this.audioCtx) return;

      const osc = this.audioCtx.createOscillator();
      const gainNode = this.audioCtx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(frequency, this.audioCtx.currentTime);

      gainNode.gain.setValueAtTime(0.08, this.audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + duration);

      osc.connect(gainNode);
      gainNode.connect(this.audioCtx.destination);

      osc.start();
      osc.stop(this.audioCtx.currentTime + duration);
    } catch (e) {
      console.warn('Audio feedback failed:', e);
    }
  }

  playAdd() {
    // Short energetic double-beep
    this.playBeep(880, 0.05, 'sine');
    setTimeout(() => this.playBeep(1100, 0.05, 'sine'), 50);
  }

  playRemove() {
    // Slide down beep or sawtooth tone
    this.playBeep(440, 0.12, 'triangle');
  }

  playSuccess() {
    // Beautiful chord cascade
    this.playBeep(659.25, 0.08, 'sine'); // E5
    setTimeout(() => this.playBeep(783.99, 0.08, 'sine'), 60); // G5
    setTimeout(() => this.playBeep(987.77, 0.12, 'sine'), 120); // B5
    setTimeout(() => this.playBeep(1318.51, 0.20, 'sine'), 180); // E6
  }

  playError() {
    // Deep buzzy hum
    this.playBeep(180, 0.25, 'sawtooth');
  }
}

export const audioUtils = new AudioSynthesizer();
