// Web Audio API Sound Generator & Haptic Feedback for Shift Alarms and Reminders

import { AlarmSoundType } from '../types';

class SoundSynthesizer {
  private ctx: AudioContext | null = null;
  private currentOscillators: OscillatorNode[] = [];
  private activeTimeouts: any[] = [];

  private getContext(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  stop() {
    this.activeTimeouts.forEach((t) => clearTimeout(t));
    this.activeTimeouts = [];
    this.currentOscillators.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch (e) {}
    });
    this.currentOscillators = [];
  }

  // 1. Gentle Piano continuous melody (6 seconds)
  playGentlePiano() {
    this.stop();
    try {
      const ctx = this.getContext();
      const chords = [
        [523.25, 659.25, 783.99, 1046.5], // C Major
        [587.33, 698.46, 880.0, 1174.66], // D Minor
        [659.25, 783.99, 987.77, 1318.51], // E Minor
        [698.46, 880.0, 1046.5, 1396.91], // F Major
        [523.25, 659.25, 783.99, 1046.5], // Final Resolve
      ];

      chords.forEach((chord, chordIdx) => {
        const timeout = setTimeout(() => {
          chord.forEach((freq, idx) => {
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.14);
            gain.gain.setValueAtTime(0, now + idx * 0.14);
            gain.gain.linearRampToValueAtTime(0.2, now + idx * 0.14 + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 1.1);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + idx * 0.14);
            osc.stop(now + idx * 0.14 + 1.2);
            this.currentOscillators.push(osc);
          });
        }, chordIdx * 900);
        this.activeTimeouts.push(timeout);
      });
    } catch (e) {
      console.warn('Audio play failed:', e);
    }
  }

  // 2. Standard Energetic Loud Alarm Beep (5 seconds pulse pattern)
  playStandardLoudAlarm() {
    this.stop();
    try {
      const ctx = this.getContext();
      const pulses = 8;
      for (let i = 0; i < pulses; i++) {
        const timeout = setTimeout(() => {
          const now = ctx.currentTime;
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const gain = ctx.createGain();

          osc1.type = 'square';
          osc1.frequency.setValueAtTime(880, now); // A5

          osc2.type = 'sawtooth';
          osc2.frequency.setValueAtTime(1760, now); // A6

          gain.gain.setValueAtTime(0.25, now);
          gain.gain.setValueAtTime(0, now + 0.18);

          osc1.connect(gain);
          osc2.connect(gain);
          gain.connect(ctx.destination);

          osc1.start(now);
          osc1.stop(now + 0.2);
          osc2.start(now);
          osc2.stop(now + 0.2);

          this.currentOscillators.push(osc1, osc2);
        }, i * 400);
        this.activeTimeouts.push(timeout);
      }
    } catch (e) {
      console.warn('Audio play failed:', e);
    }
  }

  // 3. Morning Zen singing bowl and soft chime
  playMorningZen() {
    this.stop();
    try {
      const ctx = this.getContext();
      const now = ctx.currentTime;
      const freqs = [432, 864, 1296];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.25 / (idx + 1), now + 0.3);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 4.8);
        this.currentOscillators.push(osc);
      });
    } catch (e) {
      console.warn('Zen audio failed:', e);
    }
  }

  // 4. Digital Clock Pulse (Classic Electronic Alarm)
  playDigitalPulse() {
    this.stop();
    try {
      const ctx = this.getContext();
      const beeps = [1000, 1000, 1000, 1200, 1000, 1000, 1000, 1200];
      beeps.forEach((freq, i) => {
        const timeout = setTimeout(() => {
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.3, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.14);
          this.currentOscillators.push(osc);
        }, i * 250);
        this.activeTimeouts.push(timeout);
      });
    } catch (e) {
      console.warn('Digital pulse failed:', e);
    }
  }

  // 5. Factory Shift Acoustic Whistle / Horn
  playFactoryHorn() {
    this.stop();
    try {
      const ctx = this.getContext();
      const now = ctx.currentTime;
      [330, 440, 550].forEach((f) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.4);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 3.0);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 3.2);
        this.currentOscillators.push(osc);
      });
    } catch (e) {
      console.warn('Horn failed:', e);
    }
  }

  // 6. Marimba warm rhythmic melody
  playMarimba() {
    this.stop();
    try {
      const ctx = this.getContext();
      const melody = [587.33, 659.25, 783.99, 880, 783.99, 659.25, 880, 1046.5];
      melody.forEach((freq, idx) => {
        const timeout = setTimeout(() => {
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.3, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.5);
          this.currentOscillators.push(osc);
        }, idx * 280);
        this.activeTimeouts.push(timeout);
      });
    } catch (e) {
      console.warn('Marimba failed:', e);
    }
  }

  triggerVibration() {
    try {
      if (typeof window !== 'undefined' && 'navigator' in window && 'vibrate' in navigator) {
        navigator.vibrate([400, 200, 400, 200, 600, 300, 800]);
      }
    } catch (e) {
      console.warn('Vibration API error:', e);
    }
  }

  playSound(type: AlarmSoundType, vibrate: boolean = false) {
    if (vibrate) {
      this.triggerVibration();
    }
    switch (type) {
      case 'alarm_standard_loud':
        this.playStandardLoudAlarm();
        break;
      case 'morning_zen':
        this.playMorningZen();
        break;
      case 'digital_clock_pulse':
        this.playDigitalPulse();
        break;
      case 'factory_horn_soft':
        this.playFactoryHorn();
        break;
      case 'marimba_loop':
        this.playMarimba();
        break;
      case 'gentle_piano_continuous':
      default:
        this.playGentlePiano();
        break;
    }
  }
}

export const soundSynth = new SoundSynthesizer();
