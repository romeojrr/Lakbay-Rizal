import { noiseBuffer, type AudioBus } from './audioEngine';
import type { Player } from './music';
import type { Ambience } from './sceneScore';

// Low-pass cutoff, high-pass cutoff, relative volume, swell period and depth.
const BEDS: Record<Ambience, readonly [number, number, number, number, number]> = {
  rain: [1950, 340, 0.047, 7, 0.12],
  shore: [850, 100, 0.058, 5.8, 0.66],
  river: [1500, 220, 0.043, 4, 0.24],
  wind: [530, 90, 0.046, 9, 0.46],
  train: [450, 120, 0.032, 0.68, 0.38],
  fire: [1150, 150, 0.022, 2.7, 0.28],
  street: [570, 210, 0.031, 8.7, 0.28],
};

export function playAmbience(bus: AudioBus, kind: Ambience, volume: number): Player {
  const { context } = bus;
  const [high, low, level, period, depth] = BEDS[kind];
  const source = context.createBufferSource();
  source.buffer = noiseBuffer(context);
  source.playbackRate.value = 0.8;
  source.loop = true;
  const lowpass = context.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = high;
  lowpass.Q.value = 0.3;
  const highpass = context.createBiquadFilter();
  highpass.type = 'highpass';
  highpass.frequency.value = low;
  highpass.Q.value = 0.3;

  const swell = context.createGain();
  swell.gain.value = 1 - depth / 2;
  const pulse = context.createOscillator();
  pulse.frequency.value = 1 / period;
  const modulation = context.createGain();
  modulation.gain.value = depth / 2;
  pulse.connect(modulation).connect(swell.gain);

  const gain = context.createGain();
  gain.gain.value = 0;
  source.connect(lowpass).connect(highpass).connect(swell).connect(gain).connect(bus.out);
  const start = context.currentTime;
  source.start(start);
  pulse.start(start);
  gain.gain.setTargetAtTime(level * volume, start, 0.45);

  return {
    stop: () => {
      const now = context.currentTime;
      gain.gain.setTargetAtTime(0, now, 0.16);
      source.stop(now + 0.9);
      pulse.stop(now + 0.9);
      source.onended = () => gain.disconnect();
    },
    setVolume: (value) => gain.gain.setTargetAtTime(level * value, context.currentTime, 0.15),
  };
}
