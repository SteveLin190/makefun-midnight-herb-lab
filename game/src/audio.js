// Tiny WebAudio foley: clicks, clunks and a kettle-whistle of success.
// Everything is synthesised in the browser; the game loads no sound files.

let ctx = null;
function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, { type = "sine", dur = 0.12, gain = 0.12, slideTo = null, delay = 0 } = {}) {
  try {
    const ac = audio();
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    /* sound is decoration; never break the game for it */
  }
}

export const sfx = {
  click: () => tone(620, { type: "triangle", dur: 0.06, gain: 0.08 }),
  keypad: (n) => tone(520 + n * 45, { type: "square", dur: 0.07, gain: 0.045 }),
  dial: () => tone(210, { type: "triangle", dur: 0.09, gain: 0.11, slideTo: 150 }),
  denied: () => { tone(180, { type: "sawtooth", dur: 0.16, gain: 0.07 }); tone(150, { type: "sawtooth", dur: 0.2, gain: 0.07, delay: 0.13 }); },
  unlock: () => { tone(392, { dur: 0.12 }); tone(587, { dur: 0.14, delay: 0.1 }); tone(784, { dur: 0.22, delay: 0.2 }); },
  pickup: () => tone(880, { type: "triangle", dur: 0.14, gain: 0.1, slideTo: 1320 }),
  steam: () => tone(1400, { dur: 0.5, gain: 0.05, slideTo: 2400 }),
  escape: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, { dur: 0.34, delay: i * 0.14, gain: 0.12 })),
};
