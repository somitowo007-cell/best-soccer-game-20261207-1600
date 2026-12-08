// Synthesised sound for Harbour Lights Soccer — no audio files, no network.
// One file, one job: tiny WebAudio bleeps for kicks, whistles and goal cheers.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(g).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  function noise(dur, gain) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    const g = ac.createGain();
    g.gain.value = gain;
    src.buffer = buf;
    src.connect(g).connect(ac.destination);
    src.start();
  }

  return {
    unlock() { ensure(); },
    kick() { tone(160, 0.09, 'sine', 0.25, 60); noise(0.05, 0.12); },
    pass() { tone(300, 0.06, 'triangle', 0.14, 220); },
    bounce() { tone(120, 0.05, 'sine', 0.10, 90); },
    whistle(long) {
      tone(2200, long ? 0.7 : 0.18, 'square', 0.06);
      if (long) setTimeout(() => tone(2200, 0.5, 'square', 0.06), 220);
    },
    goalCheer() {
      noise(1.4, 0.22);
      tone(523, 0.5, 'triangle', 0.12, 784);
      tone(659, 0.5, 'triangle', 0.12, 988);
    },
    toggleMute() { muted = !muted; return muted; },
  };
}
