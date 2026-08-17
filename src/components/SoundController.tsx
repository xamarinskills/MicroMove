import React, { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

// Web Audio API Synthesizer Engine
class SynthEngine {
  private ctx: AudioContext | null = null;
  private padGain: GainNode | null = null;
  private padOsc1: OscillatorNode | null = null;
  private padOsc2: OscillatorNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private isPlayingPad = false;
  private volumeScale = 0.6;

  setVolumeScale(volumePreference: number) {
    this.volumeScale = (volumePreference ?? 60) / 100;
  }

  private getVol(baseGain: number): number {
    return Math.max(0.0001, baseGain * this.volumeScale);
  }

  private init() {
    if (this.ctx) return;
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new AudioContextClass();
  }

  // Loop a warm, ambient wellness pad
  startAmbientPad() {
    this.init();
    if (!this.ctx || this.isPlayingPad) return;
    this.ctx.resume();

    // 1. Create Nodes
    this.padGain = this.ctx.createGain();
    this.filterNode = this.ctx.createBiquadFilter();
    
    this.padOsc1 = this.ctx.createOscillator();
    this.padOsc2 = this.ctx.createOscillator();

    // 2. Configure Oscillators (detuned warm triangle waves)
    this.padOsc1.type = 'triangle';
    this.padOsc1.frequency.setValueAtTime(110, this.ctx.currentTime); // A2
    this.padOsc1.detune.setValueAtTime(-10, this.ctx.currentTime);

    this.padOsc2.type = 'sine';
    this.padOsc2.frequency.setValueAtTime(165, this.ctx.currentTime); // E3 (Fifth)
    this.padOsc2.detune.setValueAtTime(10, this.ctx.currentTime);

    // 3. Configure Lowpass Filter (low, warm cutoff)
    this.filterNode.type = 'lowpass';
    this.filterNode.frequency.setValueAtTime(400, this.ctx.currentTime);
    this.filterNode.Q.setValueAtTime(2.0, this.ctx.currentTime);

    // 4. Connect Graph
    this.padOsc1.connect(this.filterNode);
    this.padOsc2.connect(this.filterNode);
    this.filterNode.connect(this.padGain);
    this.padGain.connect(this.ctx.destination);

    // 5. Fade In Gently
    this.padGain.gain.setValueAtTime(0.001, this.ctx.currentTime);
    this.padGain.gain.linearRampToValueAtTime(this.getVol(0.08), this.ctx.currentTime + 3.0); // background volume

    // 6. Start Oscillators
    this.padOsc1.start();
    this.padOsc2.start();

    // LFO to slowly sweep filter cutoff (create organic movement)
    this.isPlayingPad = true;
    this.modulateFilter();
  }

  private modulateFilter() {
    if (!this.ctx || !this.filterNode || !this.isPlayingPad) return;
    
    // Slow automation of filter cutoff between 250Hz and 600Hz
    const now = this.ctx.currentTime;
    const nextSweep = now + 6.0;
    const targetFreq = 250 + Math.random() * 350;
    
    this.filterNode.frequency.exponentialRampToValueAtTime(targetFreq, nextSweep);
    
    setTimeout(() => {
      this.modulateFilter();
    }, 6000);
  }

  stopAmbientPad() {
    if (!this.ctx || !this.isPlayingPad) return;
    
    const now = this.ctx.currentTime;
    if (this.padGain) {
      this.padGain.gain.cancelScheduledValues(now);
      this.padGain.gain.linearRampToValueAtTime(0.001, now + 1.5); // Fade out over 1.5s
    }

    setTimeout(() => {
      try {
        if (this.padOsc1) this.padOsc1.stop();
        if (this.padOsc2) this.padOsc2.stop();
        this.isPlayingPad = false;
      } catch (e) {
        // Already stopped
      }
    }, 1500);
  }

  // Play a short, organic button click/tap
  playHoverClick() {
    this.init();
    if (!this.ctx) return;
    this.ctx.resume();

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, now); // high pitch
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.05); // decay pitch

    gain.gain.setValueAtTime(this.getVol(0.015), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.06);
  }

  // Play a camera transition sweep (whoosh)
  playWhoosh() {
    this.init();
    if (!this.ctx) return;
    this.ctx.resume();

    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 1.5; // 1.5 seconds
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    // Fill buffer with white noise
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noiseNode = this.ctx.createBufferSource();
    noiseNode.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(80, now);
    filter.frequency.exponentialRampToValueAtTime(600, now + 0.7); // frequency sweeps up
    filter.frequency.exponentialRampToValueAtTime(80, now + 1.5); // and sweeps down

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(this.getVol(0.03), now + 0.5); // swells in
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5); // fades out

    noiseNode.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    noiseNode.start(now);
    noiseNode.stop(now + 1.6);
  }

  // Play a therapeutic goal-completion chime arpeggio
  playSuccessChime() {
    this.init();
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.resume();

    const now = ctx.currentTime;
    const notes = [329.63, 415.30, 493.88, 659.25]; // E4, G#4, B4, E5 (Major chord)

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.15); // stagger notes

      gain.gain.setValueAtTime(this.getVol(0.02), now + idx * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.15 + 1.2); // long ring decay

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + idx * 0.15);
      osc.stop(now + idx * 0.15 + 1.3);
    });
  }

  // Play a deep sub bass vibration on CTA interactions
  playCtaPulse() {
    this.init();
    if (!this.ctx) return;
    this.ctx.resume();

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(70, now); // low frequency G2
    osc.frequency.linearRampToValueAtTime(50, now + 0.8);

    gain.gain.setValueAtTime(this.getVol(0.12), now);
    gain.gain.linearRampToValueAtTime(0.001, now + 0.8);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.9);
  }
}

export const soundEngine = new SynthEngine();

export default function SoundController() {
  const [muted, setMuted] = useState(true);

  const { data: settings } = useQuery<any>({
    queryKey: ['settings'],
    queryFn: () => api.get('/api/settings'),
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (settings?.preferences?.volume !== undefined) {
      soundEngine.setVolumeScale(settings.preferences.volume);
    }
  }, [settings]);

  // Expose synth engine triggers globally so other page elements can call them easily
  useEffect(() => {
    (window as any).microMoveAudio = {
      playHover: () => { if (!muted) soundEngine.playHoverClick(); },
      playWhoosh: () => { if (!muted) soundEngine.playWhoosh(); },
      playChime: () => { if (!muted) soundEngine.playSuccessChime(); },
      playCta: () => { if (!muted) soundEngine.playCtaPulse(); }
    };
  }, [muted]);

  const toggleSound = () => {
    if (muted) {
      soundEngine.startAmbientPad();
      setMuted(false);
    } else {
      soundEngine.stopAmbientPad();
      setMuted(true);
    }
  };

  return (
    <button 
      onClick={toggleSound}
      style={{
        position: 'fixed',
        top: '20px',
        right: '160px', // sit nicely left of the CTA/auth buttons
        zIndex: 1000,
        background: 'rgba(15, 17, 24, 0.75)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '20px',
        padding: '8px 16px',
        color: muted ? '#6B7280' : '#C8F135',
        fontSize: '0.8rem',
        fontWeight: 'bold',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        backdropFilter: 'blur(8px)',
        transition: 'all 0.3s ease'
      }}
    >
      <span>{muted ? '🔇' : '🔊'}</span>
      <span>{muted ? 'Sound Off' : 'Sound On'}</span>
    </button>
  );
}
