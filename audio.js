/* Synthesized Web Audio SFX — zero external assets */
window.SoundFX = (function () {
  let ctx = null;
  let muted = false;

  try {
    muted = localStorage.getItem("atp_muted") === "1";
  } catch (_) {}

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function isMuted() {
    return muted;
  }

  function toggleMute() {
    muted = !muted;
    try {
      localStorage.setItem("atp_muted", muted ? "1" : "0");
    } catch (_) {}
    if (!muted) tick();
    return muted;
  }

  function tone(freq, dur, type, vol, endFreq, delay) {
    const c = ensureCtx();
    if (!c) return;
    const t = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq != null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol || 0.14, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noiseBurst(dur, freq, vol, delay) {
    const c = ensureCtx();
    if (!c) return;
    const t = c.currentTime + (delay || 0);
    const bufSize = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, bufSize, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = c.createBufferSource();
    src.buffer = buf;

    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(freq || 900, t);
    filter.Q.value = 1.2;

    const gain = c.createGain();
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(t);
  }

  function tick() {
    tone(520, 0.04, "sine", 0.05, 360, 0);
  }

  function leverPull() {
    tone(190, 0.11, "square", 0.11, 70, 0);
    noiseBurst(0.07, 1400, 0.12, 0.02);
    tone(320, 0.08, "triangle", 0.09, 220, 0.09);
  }

  function trolleyRoll(durationMs) {
    const count = Math.max(4, Math.floor(durationMs / 145));
    for (let i = 0; i < count; i++) {
      const d = i * 0.145;
      noiseBurst(0.05, 420 + (i % 2) * 140, 0.055, d);
      tone(95 + (i % 2) * 18, 0.045, "triangle", 0.04, 65, d);
    }
  }

  function impact(kind) {
    switch (kind) {
      case "cash":
        tone(988, 0.11, "triangle", 0.14, 988, 0);
        tone(1319, 0.28, "triangle", 0.16, 1319, 0.09);
        break;
      case "shatter":
        noiseBurst(0.28, 3200, 0.18, 0);
        tone(1800, 0.08, "sawtooth", 0.07, 700, 0.02);
        tone(2200, 0.09, "triangle", 0.07, 900, 0.06);
        break;
      case "explosion":
        noiseBurst(0.55, 180, 0.26, 0);
        tone(120, 0.45, "sawtooth", 0.18, 28, 0);
        break;
      case "drift":
        noiseBurst(0.45, 2200, 0.14, 0);
        tone(680, 0.35, "sawtooth", 0.08, 280, 0.05);
        break;
      case "glitch":
        for (let i = 0; i < 4; i++) {
          tone(300 + i * 240, 0.055, "square", 0.07, 150, i * 0.05);
        }
        break;
      case "cute":
        tone(620, 0.12, "sine", 0.11, 880, 0);
        tone(760, 0.18, "sine", 0.09, 440, 0.11);
        break;
      case "safe":
        tone(440, 0.12, "triangle", 0.1, 554, 0);
        tone(659, 0.2, "triangle", 0.1, 659, 0.08);
        break;
      case "splat":
      default:
        noiseBurst(0.14, 520, 0.18, 0);
        tone(240, 0.18, "sawtooth", 0.12, 62, 0);
        break;
    }
  }

  function fanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      tone(n, idx === notes.length - 1 ? 0.55 : 0.16, "triangle", 0.13, n, idx * 0.11);
    });
  }

  function rollTick() {
    tone(700 + Math.random() * 250, 0.035, "square", 0.05, 420, 0);
  }

  return {
    isMuted,
    toggleMute,
    tick,
    leverPull,
    trolleyRoll,
    impact,
    fanfare,
    rollTick,
  };
})();
