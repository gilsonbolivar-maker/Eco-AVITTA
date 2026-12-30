import type { AmbientSoundPreset } from '../types';

export interface AmbientSoundOption {
  id: AmbientSoundPreset;
  label: string;
  description: string;
}

export const AMBIENT_SOUND_OPTIONS: AmbientSoundOption[] = [
  { id: 'off', label: 'Silêncio', description: 'Sem som de fundo' },
  { id: 'rain', label: 'Chuva leve', description: 'Som suave e constante de chuva' },
  { id: 'brown', label: 'Ruído marrom', description: 'Grave e acolhedor para foco profundo' },
  { id: 'breeze', label: 'Brisa calma', description: 'Sopro macio que isola ruídos externos' },
];

class OfflineAmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private preset: AmbientSoundPreset = 'off';
  private volume = 0.35;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private clearActiveNodes(): void {
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    this.activeNodes = [];
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown'): AudioBuffer {
    const durationSec = 4;
    const length = ctx.sampleRate * durationSec;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 2.8;
      }
    } else {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  public setPreset(nextPreset: AmbientSoundPreset): void {
    this.preset = nextPreset;
    this.clearActiveNodes();

    if (nextPreset === 'off') {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const source = ctx.createBufferSource();
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    const localGain = ctx.createGain();

    if (nextPreset === 'brown') {
      source.buffer = this.createNoiseBuffer(ctx, 'brown');
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      localGain.gain.value = 0.55;
    } else if (nextPreset === 'rain') {
      source.buffer = this.createNoiseBuffer(ctx, 'pink');
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = 0.55;
      localGain.gain.value = 0.7;
    } else {
      // Gentle breeze: low-pass pink noise with slow gentle LFO sweep
      source.buffer = this.createNoiseBuffer(ctx, 'pink');
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      filter.Q.value = 1.2;
      localGain.gain.value = 0.65;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.activeNodes.push(lfo, lfoGain);
    }

    source.connect(filter);
    filter.connect(localGain);
    localGain.connect(this.masterGain);
    source.start();

    this.activeNodes.push(source, filter, localGain);
  }

  public setVolume(nextVolume: number): void {
    this.volume = Math.min(1, Math.max(0, nextVolume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  public getPreset(): AmbientSoundPreset {
    return this.preset;
  }

  public stop(): void {
    this.preset = 'off';
    this.clearActiveNodes();
  }
}

export const ambientAudio = new OfflineAmbientAudioEngine();
