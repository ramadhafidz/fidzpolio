export type SoundDriver = {
  setMuted: (muted: boolean) => void;
  isMuted: () => boolean;
  playStep: () => void;
  playSync: (allSynced: boolean) => void;
  playSelect: () => void;
  destroy: () => void;
};

export function createSoundDriver(initialMuted = true): SoundDriver {
  let muted = initialMuted;
  let ctx: AudioContext | null = null;

  const ensureContext = (): AudioContext | null => {
    if (muted || typeof window === 'undefined') return null;
    if (!ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      ctx = new AudioCtor();
    }
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const beep = (freq: number, duration: number, type: OscillatorType, gainPeak: number, delay = 0) => {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  };

  return {
    setMuted(nextMuted) {
      muted = nextMuted;
    },
    isMuted() {
      return muted;
    },
    playStep() {
      beep(190, 0.03, 'triangle', 0.025);
    },
    playSelect() {
      beep(420, 0.06, 'square', 0.03);
    },
    playSync(allSynced) {
      beep(523.25, 0.07, 'square', 0.035, 0);
      beep(659.25, 0.09, 'square', 0.035, 0.055);
      if (allSynced) {
        beep(783.99, 0.14, 'triangle', 0.045, 0.115);
      }
    },
    destroy() {
      if (ctx) {
        void ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}
