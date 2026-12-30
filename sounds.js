/* Drum sounds, made in the browser. Nothing plays until someone taps, clicks or presses a key. */
const Drums = (() => {
  let ac, out, noise, openHat;

  function ready() {
    if (!ac) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      ac = new Ctx();
      out = ac.createDynamicsCompressor();
      out.threshold.value = -10;
      const loud = ac.createGain();
      loud.gain.value = 2.4;
      out.connect(loud).connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === "suspended") ac.resume();
    return true;
  }
  function fade(peak, length, to = out) {
    const g = ac.createGain(), t = ac.currentTime;
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + length);
    g.connect(to);
    return g;
  }
  function filter(type, frequency, to, q = 0.7) {
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = q;
    f.connect(to);
    return f;
  }
  function tone(type, from, to, slide, peak, length) {
    const o = ac.createOscillator(), t = ac.currentTime;
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + slide);
    o.connect(fade(peak, length));
    o.start(t);
    o.stop(t + length);
  }
  function hiss(type, frequency, peak, length) {
    const s = ac.createBufferSource(), t = ac.currentTime;
    s.buffer = noise;
    s.connect(filter(type, frequency, fade(peak, length)));
    s.start(t, Math.random() * 0.2);
    s.stop(t + length);
  }
  // cymbals: a stack of clashing pitches, with only the bright part let through
  function metal(size, cut, peak, length) {
    const g = fade(peak, length), high = filter("highpass", cut, g), t = ac.currentTime;
    [205.3, 304.4, 369.6, 522.7, 540, 800].forEach((f) => {
      const o = ac.createOscillator();
      o.type = "square";
      o.frequency.value = f * size;
      o.connect(high);
      o.start(t);
      o.stop(t + length);
    });
    return g;
  }
  function choke() {
    if (openHat) openHat.gain.cancelScheduledValues(ac.currentTime), openHat.gain.setTargetAtTime(0, ac.currentTime, 0.012);
    openHat = null;
  }
  const tom = (pitch, length) => (v) => {
    tone("sine", pitch * 1.6, pitch, 0.09, v * 0.9, length);
    tone("triangle", pitch * 2.4, pitch * 1.6, 0.05, v * 0.22, length * 0.4);
    hiss("lowpass", 1800, v * 0.2, 0.04);
  };
  const kit = {
    kick(v) { tone("sine", 165, 50, 0.09, v * 1.3, 0.42); tone("triangle", 340, 90, 0.05, v * 0.45, 0.12); /* audible on phone speakers */ hiss("lowpass", 3200, v * 0.35, 0.018); },
    snare(v) { hiss("highpass", 1400, v * 0.5, 0.19); tone("triangle", 260, 172, 0.07, v * 0.55, 0.13); },
    rim(v) { tone("triangle", 1720, 1650, 0.01, v * 0.5, 0.05); tone("sine", 820, 800, 0.01, v * 0.45, 0.06); hiss("bandpass", 2600, v * 0.3, 0.02); },
    hat(v) { choke(); metal(2, 7000, v * 0.3, 0.09); hiss("highpass", 7500, v * 0.5, 0.07); },
    hatOpen(v) { choke(); openHat = metal(2, 6500, v * 0.22, 0.8); hiss("highpass", 7500, v * 0.24, 0.45); },
    high: tom(175, 0.38),
    mid: tom(128, 0.48),
    floor: tom(82, 0.75),
    crash(v) { metal(1.55, 4200, v * 0.13, 2.1); hiss("highpass", 4800, v * 0.42, 1.5); hiss("bandpass", 2600, v * 0.2, 0.25); },
    ride(v) { metal(2.3, 6000, v * 0.12, 1.8); tone("sine", 3150, 3140, 0.02, v * 0.07, 0.5); hiss("highpass", 7500, v * 0.12, 0.09); },
    bell(v) { [[812, 0.2], [1236, 0.15], [2090, 0.12], [3170, 0.07]].forEach(([f, p]) => tone("sine", f, f * 0.999, 0.02, v * p, 1.3)); metal(2.3, 7000, v * 0.03, 1); },
  };
  return { names: Object.keys(kit), play(name, volume = 0.8) { if (ready()) kit[name](volume); }, state: () => ac && ac.state };
})();
