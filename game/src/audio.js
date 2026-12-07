// audio.js — tiny WebAudio synth: no audio files, everything is oscillators.
// Clicks, a lamp whoosh, a door creak, and a quiet ambient pad.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let pad = null;

  const ensure = () => {
    if (ctx) return ctx;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
    return ctx;
  };

  const tone = (freq, dur, type, gain, when = 0, slideTo = null) => {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  };

  const api = {
    unlock() {
      const ac = ensure();
      if (!ac) return;
      if (ac.state === 'suspended') ac.resume();
      if (!pad) {
        // Quiet two-oscillator pad, started once on the first gesture.
        const o1 = ac.createOscillator();
        const o2 = ac.createOscillator();
        const g = ac.createGain();
        o1.type = 'sine'; o1.frequency.value = 110;
        o2.type = 'sine'; o2.frequency.value = 165.5;
        g.gain.value = 0.018;
        o1.connect(g); o2.connect(g); g.connect(ac.destination);
        o1.start(); o2.start();
        pad = { o1, o2, g };
      }
      if (pad) pad.g.gain.value = muted ? 0 : 0.018;
    },
    setMuted(m) {
      muted = m;
      if (pad) pad.g.gain.value = m ? 0 : 0.018;
    },
    play(kind) {
      if (muted) return;
      if (kind === 'click') tone(660, 0.07, 'triangle', 0.08);
      else if (kind === 'take') { tone(520, 0.09, 'triangle', 0.1); tone(780, 0.12, 'triangle', 0.08, 0.08); }
      else if (kind === 'lamp') { tone(220, 0.5, 'sine', 0.12, 0, 880); tone(440, 0.4, 'triangle', 0.06, 0.1, 660); }
      else if (kind === 'door') { tone(90, 0.9, 'sawtooth', 0.07, 0, 55); tone(180, 0.7, 'triangle', 0.05, 0.15, 120); }
      else if (kind === 'start') { tone(392, 0.15, 'triangle', 0.09); tone(523, 0.2, 'triangle', 0.09, 0.12); }
    },
  };
  return api;
}
