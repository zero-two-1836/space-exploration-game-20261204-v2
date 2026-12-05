// Sound effects made with the Web Audio API — no audio files, no network.
// Everything is a short oscillator blip, started only after a user gesture.
export function createAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function tone(freq, duration, type, gainValue, slideTo) {
    const audio = ensure();
    if (!audio) return;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, audio.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, audio.currentTime + duration);
    gain.gain.setValueAtTime(gainValue || 0.08, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + duration);
  }
  return {
    unlock() { ensure(); },
    scan() { tone(520, 0.5, 'sine', 0.07, 1040); },
    surveyed() { tone(660, 0.18, 'triangle', 0.09); setTimeout(() => tone(880, 0.28, 'triangle', 0.09), 140); },
    relic() {
      tone(523, 0.16, 'sine', 0.09);
      setTimeout(() => tone(659, 0.16, 'sine', 0.09), 130);
      setTimeout(() => tone(784, 0.3, 'sine', 0.1), 260);
    },
    hit() { tone(140, 0.25, 'sawtooth', 0.12, 60); },
    pickup() { tone(990, 0.12, 'sine', 0.07, 1320); },
    dock() { tone(392, 0.2, 'triangle', 0.08); setTimeout(() => tone(523, 0.3, 'triangle', 0.08), 160); },
    win() {
      [523, 659, 784, 1046].forEach((freq, i) => setTimeout(() => tone(freq, 0.35, 'triangle', 0.09), i * 170));
    },
    lose() { tone(330, 0.7, 'sawtooth', 0.09, 110); },
  };
}
