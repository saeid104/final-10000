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

  // 1. Gentle Piano continuous melody (8 seconds)
  playGentlePiano() {
    this.stop();
    try {
      const ctx = this.getContext();
      const chords = [
        [523.25, 659.25, 783.99, 1046.5], // C Major
        [587.33, 698.46, 880.0, 1174.66], // D Minor
        [659.25, 783.99, 987.77, 1318.51], // E Minor
        [698.46, 880.0, 1046.5, 1396.91], // F Major
        [783.99, 987.77, 1174.66, 1567.98], // G Major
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
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 1.2);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + idx * 0.14);
            osc.stop(now + idx * 0.14 + 1.3);
            this.currentOscillators.push(osc);
          });
        }, chordIdx * 900);
        this.activeTimeouts.push(timeout);
      });
    } catch (e) {
      console.warn('Audio play failed:', e);
    }
  }

  // 2. Standard Energetic Loud Alarm Beep (7 seconds pulse pattern)
  playStandardLoudAlarm() {
    this.stop();
    try {
      const ctx = this.getContext();
      const pulses = 14;
      for (let i = 0; i < pulses; i++) {
        const timeout = setTimeout(() => {
          const now = ctx.currentTime;
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const gain = ctx.createGain();

          osc1.type = 'square';
          osc1.frequency.setValueAtTime(920, now);

          osc2.type = 'sawtooth';
          osc2.frequency.setValueAtTime(1840, now);

          gain.gain.setValueAtTime(0.28, now);
          gain.gain.setValueAtTime(0, now + 0.18);

          osc1.connect(gain);
          osc2.connect(gain);
          gain.connect(ctx.destination);

          osc1.start(now);
          osc1.stop(now + 0.2);
          osc2.start(now);
          osc2.stop(now + 0.2);

          this.currentOscillators.push(osc1, osc2);
        }, i * 350);
        this.activeTimeouts.push(timeout);
      }
    } catch (e) {
      console.warn('Audio play failed:', e);
    }
  }

  // 3. Morning Zen singing bowl and soft chime (7 seconds)
  playMorningZen() {
    this.stop();
    try {
      const ctx = this.getContext();
      const notes = [
        { freqs: [432, 864], delay: 0 },
        { freqs: [528, 1056], delay: 1800 },
        { freqs: [639, 1278], delay: 3600 },
        { freqs: [432, 864, 1296], delay: 5200 },
      ];

      notes.forEach((item) => {
        const timeout = setTimeout(() => {
          const now = ctx.currentTime;
          item.freqs.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now);
            gain.gain.setValueAtTime(0.01, now);
            gain.gain.linearRampToValueAtTime(0.25 / (idx + 1), now + 0.3);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.5);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 3.8);
            this.currentOscillators.push(osc);
          });
        }, item.delay);
        this.activeTimeouts.push(timeout);
      });
    } catch (e) {
      console.warn('Zen audio failed:', e);
    }
  }

  // 4. Digital Clock Pulse (Classic Electronic Alarm - 7 seconds)
  playDigitalPulse() {
    this.stop();
    try {
      const ctx = this.getContext();
      const beeps = [
        1000, 1000, 1200, 1000, 1000, 1200, 1000, 1000, 1400, 1000, 1000, 1200,
        1000, 1000, 1600,
      ];
      beeps.forEach((freq, i) => {
        const timeout = setTimeout(() => {
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.35, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.17);
          this.currentOscillators.push(osc);
        }, i * 280);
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
      const blasts = [0, 1600, 3200, 4800];
      blasts.forEach((delay) => {
        const timeout = setTimeout(() => {
          const now = ctx.currentTime;
          [349.23, 440, 523.25].forEach((f) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(f, now);
            gain.gain.setValueAtTime(0.01, now);
            gain.gain.linearRampToValueAtTime(0.22, now + 0.25);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 1.3);
            this.currentOscillators.push(osc);
          });
        }, delay);
        this.activeTimeouts.push(timeout);
      });
    } catch (e) {
      console.warn('Horn failed:', e);
    }
  }

  // 6. Marimba warm rhythmic melody (7 seconds)
  playMarimba() {
    this.stop();
    try {
      const ctx = this.getContext();
      const melody = [
        587.33, 659.25, 783.99, 880, 783.99, 659.25, 880, 1046.5,
        587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1046.5,
      ];
      melody.forEach((freq, idx) => {
        const timeout = setTimeout(() => {
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.35, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.5);
          this.currentOscillators.push(osc);
        }, idx * 260);
        this.activeTimeouts.push(timeout);
      });
    } catch (e) {
      console.warn('Marimba failed:', e);
    }
  }

  // 7. Flute Melodic Birds (Nature Wakeup)
  playFluteMelody() {
    this.stop();
    try {
      const ctx = this.getContext();
      const notes = [
        880, 987.77, 1046.5, 1318.51, 1174.66, 1046.5, 880,
        1046.5, 1318.51, 1567.98, 1760, 1567.98, 1318.51, 1046.5,
      ];
      notes.forEach((freq, idx) => {
        const timeout = setTimeout(() => {
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.01, now);
          gain.gain.linearRampToValueAtTime(0.28, now + 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.52);
          this.currentOscillators.push(osc);
        }, idx * 300);
        this.activeTimeouts.push(timeout);
      });
    } catch (e) {
      console.warn('Flute failed:', e);
    }
  }

  // 8. Morning Songbirds (Acoustic Nature Awakening)
  playMorningBirds() {
    this.stop();
    try {
      const ctx = this.getContext();
      // Chirps & bird song flutter frequencies
      const chirps = [
        { freq: 2093, duration: 0.12, time: 0 },
        { freq: 2637, duration: 0.14, time: 140 },
        { freq: 3135, duration: 0.18, time: 300 },
        { freq: 2637, duration: 0.10, time: 550 },
        { freq: 2093, duration: 0.22, time: 800 },
        // Second phrase
        { freq: 2349, duration: 0.12, time: 1300 },
        { freq: 2793, duration: 0.14, time: 1450 },
        { freq: 3520, duration: 0.25, time: 1650 },
        { freq: 2793, duration: 0.15, time: 2000 },
        // Harmony chord finish
        { freq: 1760, duration: 0.40, time: 2300 },
        { freq: 2093, duration: 0.50, time: 2450 },
      ];

      chirps.forEach((c) => {
        const timeout = setTimeout(() => {
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(c.freq, now);
          osc.frequency.exponentialRampToValueAtTime(c.freq * 1.15, now + c.duration * 0.5);
          osc.frequency.exponentialRampToValueAtTime(c.freq * 0.95, now + c.duration);
          
          gain.gain.setValueAtTime(0.01, now);
          gain.gain.linearRampToValueAtTime(0.22, now + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.001, now + c.duration);
          
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + c.duration + 0.05);
          this.currentOscillators.push(osc);
        }, c.time);
        this.activeTimeouts.push(timeout);
      });
    } catch (e) {
      console.warn('Morning birds sound failed:', e);
    }
  }

  // 9. Soft Bell & Wind Chimes (ناقوس ملایم بیدارباش)
  playSoftBellChime() {
    this.stop();
    try {
      const ctx = this.getContext();
      const bellPitches = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      
      bellPitches.forEach((freq, idx) => {
        const timeout = setTimeout(() => {
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const oscHarmonic = ctx.createOscillator();
          const gain = ctx.createGain();
          
          osc.type = 'sine';
          oscHarmonic.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          oscHarmonic.frequency.setValueAtTime(freq * 2.756, now); // Metallic overtone

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.25, now + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.0005, now + 1.6);

          osc.connect(gain);
          oscHarmonic.connect(gain);
          gain.connect(ctx.destination);

          osc.start(now);
          oscHarmonic.start(now);
          osc.stop(now + 1.65);
          oscHarmonic.stop(now + 1.65);

          this.currentOscillators.push(osc, oscHarmonic);
        }, idx * 420);
        this.activeTimeouts.push(timeout);
      });
    } catch (e) {
      console.warn('Soft bell chime failed:', e);
    }
  }

  triggerVibration() {
    try {
      if (typeof window !== 'undefined' && 'navigator' in window && 'vibrate' in navigator) {
        // Pattern: vibrate, pause, vibrate, pause...
        navigator.vibrate([400, 200, 400, 200, 600, 300, 800, 400, 800]);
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
      case 'digital_bell':
        this.playDigitalPulse();
        break;
      case 'factory_horn_soft':
        this.playFactoryHorn();
        break;
      case 'marimba_loop':
      case 'marimba':
        this.playMarimba();
        break;
      case 'flute_melody':
        this.playFluteMelody();
        break;
      case 'morning_birds':
        this.playMorningBirds();
        break;
      case 'soft_bell_chime':
        this.playSoftBellChime();
        break;
      case 'gentle_piano':
      case 'gentle_piano_continuous':
      default:
        this.playGentlePiano();
        break;
    }
  }
}

export const soundSynth = new SoundSynthesizer();
