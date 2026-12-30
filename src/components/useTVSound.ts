import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

const muteKey = 'fidzpolio.tvMuted';
const noop = () => () => {};

function readMute() {
  try {
    return localStorage.getItem(muteKey) === 'true';
  } catch {
    return false;
  }
}

// Shape a short burst of noise to match the 360ms picture transition.
function createStatic(context: AudioContext) {
  const rate = 22050;
  const buffer = context.createBuffer(1, Math.round(rate * .36), rate);
  const samples = buffer.getChannelData(0);
  let level = 0;
  let noise = 0;
  for (let i = 0; i < samples.length; i++) {
    const time = i / rate;
    // Uneven reception breaks up the hiss. Soften the high end for small speakers.
    if (i % 120 === 0) level = .06 + Math.random() ** 2 * .15;
    noise += .56 * (Math.random() * 2 - 1 - noise);
    const envelope = Math.min(1, time / .005, (.36 - time) / .22);
    samples[i] = noise * level * envelope;
  }
  return buffer;
}

export function useTVSound() {
  const saved = useSyncExternalStore(noop, readMute, () => false);
  const [preference, setPreference] = useState<boolean>();
  const muted = preference ?? saved;
  const context = useRef<AudioContext | null>(null);
  const source = useRef<AudioBufferSourceNode | null>(null);

  useEffect(() => () => {
    void context.current?.close();
  }, []);

  function toggleMute() {
    if (!muted) source.current?.stop();
    setPreference(!muted);
    try {
      localStorage.setItem(muteKey, String(!muted));
    } catch {
      // The button still works when storage is disabled.
    }
  }

  function playStatic() {
    if (muted || !window.AudioContext) return;
    try {
      const audio = context.current ??= new AudioContext();
      if (audio.state !== 'running') void audio.resume().catch(() => {});
      source.current?.stop();
      const next = audio.createBufferSource();
      next.buffer = createStatic(audio);
      next.connect(audio.destination);
      next.start();
      source.current = next;
    } catch {
      // Channel navigation stays available when the browser blocks audio.
    }
  }

  return { muted, toggleMute, playStatic };
}
